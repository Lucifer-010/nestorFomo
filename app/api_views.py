import json
import logging
import os
import secrets
from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.hashers import make_password
from django.core.cache import cache
from django.db import transaction
from django.db.models import Q, Sum
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt, ensure_csrf_cookie

from .cache_utils import (
    KEY_DEPOSIT_METHODS,
    KEY_MINING_PLANS,
    KEY_TRADING_PLANS,
    KEY_WITHDRAW_METHODS,
    make_copy_cache_key,
)
from .countries import COUNTRIES
from .email_service import send_signup_otp_email
from .forms import ContactForm
from .models import (
    CopySubscription,
    CopyTrade,
    CopyTrader,
    DepositMethod,
    DepositRequest,
    MiningPlan,
    MiningSubscription,
    ReferralReward,
    SignupOTP,
    TraderProfile,
    TradingPlan,
    TradingPlanSubscription,
    TradingPlanTrade,
    Transaction,
    UserNotification,
    WithdrawMethod,
)
from .seed import (
    ensure_copy_traders,
    ensure_deposit_methods,
    ensure_mining_plans,
    ensure_trading_plans,
    ensure_withdraw_methods,
)
from .tasks import activate_trading_plan_bot, award_referral_bonus
from .email_service import send_user_action_email
from .telegram_notify import notify_deposit_telegram, notify_event_telegram
from .validators import sanitize_text, validate_decimal_range

logger = logging.getLogger("app")
security_logger = logging.getLogger("app.security")
User = get_user_model()


def _json_body(request):
    if request.body:
        try:
            return json.loads(request.body.decode("utf-8"))
        except Exception:
            pass
    return request.POST.dict() if request.POST else {}


def _serialize_user(user):
    if not user or not user.is_authenticated:
        return None
    profile, _ = TraderProfile.objects.get_or_create(user=user)
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "full_name": user.get_full_name() or user.username,
        "is_staff": user.is_staff,
        "profile": {
            "id": profile.id,
            "phone": profile.phone,
            "country": profile.country,
            "balance": float(profile.balance),
            "referral_code": profile.referral_code,
            "avatar": profile.avatar.url if profile.avatar else None,
            "initials": profile.initials,
        },
    }


def _mask_email(email: str) -> str:
    if "@" not in email:
        return email
    local, domain = email.split("@", 1)
    if len(local) <= 2:
        masked = local[0] + "*" * max(1, len(local) - 1)
    else:
        masked = local[0] + "*" * (len(local) - 2) + local[-1]
    return f"{masked}@{domain}"


def _tg_notify(request, title: str, fields: list, admin_path: str = "/admin/") -> None:
    notify_event_telegram(
        brand_name=os.environ.get("BROKER_NAME", "NovaVest Safe Capital"),
        title=title,
        fields=fields,
        link_url=request.build_absolute_uri(admin_path),
    )


# ---------------- Brand & Config ---------------- #

def api_brand(request):
    name = os.environ.get("BROKER_NAME", "NovaVest Safe Capital")
    return JsonResponse({
        "brand_name": name,
        "tagline": os.environ.get("BROKER_TAGLINE", "Institutional Precision. Global Liquidity."),
        "domain": os.environ.get("BROKER_DOMAIN", f"{name.lower().replace(' ', '')}.com"),
        "address": os.environ.get("BROKER_ADDRESS", "12 Finsbury Square, London EC2A 1AS"),
        "phone": os.environ.get("BROKER_PHONE", "+44 20 7946 0192"),
        "theme": os.environ.get("THEME", "sage"),
        "default_mode": os.environ.get("DEFAULT_MODE", "dark"),
        "countries": COUNTRIES,
    })


@ensure_csrf_cookie
def api_csrf(request):
    return JsonResponse({"csrfToken": get_token(request)})


# ---------------- Auth Endpoints ---------------- #

def api_me(request):
    if not request.user.is_authenticated:
        return JsonResponse({"authenticated": False, "user": None})
    return JsonResponse({"authenticated": True, "user": _serialize_user(request.user)})


def api_login(request):
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)
    data = _json_body(request)
    ident = str(data.get("identifier", "")).strip()
    password = str(data.get("password", "")).strip()

    if not ident or not password:
        return JsonResponse({"ok": False, "error": "Email/username and password are required."}, status=400)

    matched = User.objects.filter(Q(username__iexact=ident) | Q(email__iexact=ident)).first()
    user = authenticate(request, username=matched.username if matched else ident, password=password)
    if user is None:
        security_logger.info("API: Failed login attempt for %s", ident)
        return JsonResponse({"ok": False, "error": "Invalid email or password."}, status=401)

    login(request, user)
    logger.info("API: User logged in: %s", user.email)
    send_user_action_email(
        user,
        subject="Fomo · New Sign-In to Your Account",
        title="New Sign-In Detected",
        message="You successfully signed in to your Fomo trading terminal. If this wasn't you, change your password immediately in Settings.",
        badge="SECURITY",
        tone="info",
        details=[
            ("Account", user.username),
            ("Email", user.email),
            ("IP Address", request.META.get("HTTP_X_FORWARDED_FOR", request.META.get("REMOTE_ADDR", "Unknown")).split(",")[0].strip()),
        ],
        cta_label="Open Dashboard",
    )
    _tg_notify(
        request,
        "User Login",
        [
            ("Client", user.get_full_name() or user.username),
            ("Email", user.email),
        ],
        "/admin/app/traderprofile/",
    )
    return JsonResponse({"ok": True, "user": _serialize_user(user)})


def api_signup(request):
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)
    data = _json_body(request)

    first_name = sanitize_text(str(data.get("first_name", "")).strip(), max_length=60)
    last_name = sanitize_text(str(data.get("last_name", "")).strip(), max_length=60)
    email = str(data.get("email", "")).strip().lower()
    phone = sanitize_text(str(data.get("phone", "")).strip(), max_length=30)
    country = sanitize_text(str(data.get("country", "")).strip(), max_length=80)
    password = str(data.get("password", "")).strip()
    ref_code = sanitize_text(str(data.get("referral_code", "")).strip().upper(), max_length=16)

    if not first_name or not last_name or not email or not password:
        return JsonResponse({"ok": False, "error": "First name, last name, email, and password are required."}, status=400)

    if len(password) < 8:
        return JsonResponse({"ok": False, "error": "Password must be at least 8 characters long."}, status=400)

    if User.objects.filter(email__iexact=email).exists():
        return JsonResponse({"ok": False, "error": "An account with this email already exists."}, status=400)

    referrer = None
    if ref_code:
        referrer = TraderProfile.objects.filter(referral_code=ref_code).first()
        if not referrer:
            return JsonResponse({"ok": False, "error": "Referral code not found."}, status=400)

    # Direct registration without OTP requirement
    with transaction.atomic():
        user = User(
            username=email,
            email=email,
            first_name=first_name,
            last_name=last_name,
        )
        user.set_password(password)
        user.save()

        profile = TraderProfile.objects.create(
            user=user,
            phone=phone,
            country=country,
            referred_by=referrer,
        )

    login(request, user)
    logger.info("New user registered directly: %s (referred=%s)", user.email, bool(referrer))
    send_user_action_email(
        user,
        subject="Welcome to Fomo — Your Trading Account is Ready",
        title="Welcome to Fomo!",
        message="Your account is now active. Explore 600+ Crypto, Stocks, Perpetuals, Options, Commodities, Bonds, and FX markets in one terminal.",
        badge="WELCOME",
        tone="success",
        details=[
            ("Name", user.get_full_name() or user.username),
            ("Email", user.email),
            ("Referral Code", profile.referral_code),
            ("Account Tier", "Tier 1 · Starter"),
        ],
        cta_label="Start Trading Now",
    )

    if referrer:
        transaction.on_commit(lambda: award_referral_bonus.delay(referrer.id, profile.id))

    _tg_notify(
        request,
        "New User Signup",
        [
            ("Client", user.get_full_name() or user.username),
            ("Email", user.email),
            ("Country", country),
            ("Phone", phone),
            ("Referred By", referrer.referral_code if referrer else "None"),
        ],
        "/admin/app/traderprofile/",
    )

    return JsonResponse({
        "ok": True,
        "requires_otp": False,
        "user": _serialize_user(user),
        "message": "Account created successfully.",
    })


def api_verify_otp(request):
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)
    data = _json_body(request)
    otp_code = str(data.get("otp_code", "")).strip()

    pending_id = request.session.get("pending_signup_id")
    otp_obj = None
    if pending_id:
        otp_obj = SignupOTP.objects.filter(id=pending_id, is_verified=False).first()
    if not otp_obj and data.get("email"):
        otp_obj = SignupOTP.objects.filter(email=str(data.get("email")).lower(), is_verified=False).first()

    if not otp_obj:
        return JsonResponse({"ok": False, "error": "No pending signup verification found. Please register again."}, status=400)

    if timezone.now() > otp_obj.expires_at:
        return JsonResponse({"ok": False, "error": "Verification code has expired. Please request a new code."}, status=400)

    if otp_obj.attempts >= 5:
        return JsonResponse({"ok": False, "error": "Too many invalid attempts. Please request a new code."}, status=400)

    if otp_code != otp_obj.otp_code:
        otp_obj.attempts += 1
        otp_obj.save(update_fields=["attempts"])
        return JsonResponse({"ok": False, "error": "Invalid verification code."}, status=400)

    otp_obj.is_verified = True
    otp_obj.save(update_fields=["is_verified"])

    with transaction.atomic():
        base_username = otp_obj.email.split("@")[0].lower()
        clean_user = "".join(ch for ch in base_username if ch.isalnum() or ch in "_-") or "user"
        username = clean_user
        idx = 1
        while User.objects.filter(username__iexact=username).exists():
            username = f"{clean_user}{idx}"
            idx += 1

        user = User.objects.create(
            username=username,
            email=otp_obj.email,
            first_name=otp_obj.first_name,
            last_name=otp_obj.last_name,
            password=otp_obj.password_hash,
        )

        referrer = TraderProfile.objects.filter(referral_code=otp_obj.referral_code).first() if otp_obj.referral_code else None
        profile = TraderProfile.objects.create(
            user=user,
            phone=otp_obj.phone,
            country=otp_obj.country,
            referred_by=referrer,
        )

        if referrer:
            award_referral_bonus.delay(referrer.id, profile.id)

    login(request, user)
    request.session.pop("pending_signup_id", None)

    _tg_notify(
        request,
        "New User Signup (Verified)",
        [
            ("Client", user.get_full_name() or user.username),
            ("Email", user.email),
            ("Country", profile.country or "N/A"),
            ("Referred By", referrer.referral_code if referrer else "None"),
        ],
        "/admin/app/traderprofile/",
    )

    return JsonResponse({"ok": True, "user": _serialize_user(user)})


def api_resend_otp(request):
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)
    data = _json_body(request)
    pending_id = request.session.get("pending_signup_id")
    otp_obj = None
    if pending_id:
        otp_obj = SignupOTP.objects.filter(id=pending_id, is_verified=False).first()
    if not otp_obj and data.get("email"):
        otp_obj = SignupOTP.objects.filter(email=str(data.get("email")).lower(), is_verified=False).order_by("-id").first()

    if not otp_obj:
        return JsonResponse({"ok": False, "error": "No pending signup verification found. Please register again."}, status=400)

    otp_code = f"{secrets.randbelow(900000) + 100000}"
    otp_obj.otp_code = otp_code
    otp_obj.attempts = 0
    otp_obj.expires_at = timezone.now() + timedelta(minutes=10)
    otp_obj.save(update_fields=["otp_code", "attempts", "expires_at"])

    send_res = send_signup_otp_email(
        to_email=otp_obj.email,
        first_name=otp_obj.first_name,
        otp_code=otp_code,
        expires_minutes=10,
    )
    ok = bool(send_res)
    err_msg = getattr(send_res, "error", "") if not ok else ""

    if not ok and err_msg:
        # Provide helpful instructions if using Resend testing domain (onboarding@resend.dev)
        if "only send testing emails to your own email address" in err_msg:
            return JsonResponse({
                "ok": False,
                "error": f"Resend Test Account Notice: Testing accounts can only deliver to the account owner's email. {err_msg}",
                "detail": err_msg,
            }, status=400)
        return JsonResponse({"ok": False, "error": f"Email delivery failed: {err_msg}"}, status=400)

    return JsonResponse({"ok": True, "message": f"Verification code resent to {_mask_email(otp_obj.email)}."})


@csrf_exempt
def api_logout(request):
    logout(request)
    response = JsonResponse({"ok": True})
    response.delete_cookie(
        settings.SESSION_COOKIE_NAME,
        domain=getattr(settings, "SESSION_COOKIE_DOMAIN", None) or None,
    )
    return response


# ---------------- Profile & Settings ---------------- #

def api_profile(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    profile, _ = TraderProfile.objects.get_or_create(user=request.user)

    active_trading_subs = list(
        profile.trading_subs.filter(status=TradingPlanSubscription.STATUS_ACTIVE).select_related("plan")
    )
    active_mining_subs = list(
        profile.mining_subs.filter(status=MiningSubscription.STATUS_ACTIVE).select_related("plan")
    )
    active_copies = list(
        profile.copy_subs.filter(is_active=True).select_related("trader")
    )

    total_allocated = sum(s.amount_invested for s in active_trading_subs) + \
                      sum(s.amount_invested for s in active_mining_subs) + \
                      sum(s.allocated_amount for s in active_copies)

    equity = profile.balance + total_allocated

    recent_txs = [
        {
            "id": tx.id,
            "kind": tx.kind,
            "kind_label": tx.get_kind_display(),
            "amount": float(tx.amount),
            "note": tx.note,
            "created_at": tx.created_at.strftime("%b %d, %Y %H:%M"),
        }
        for tx in profile.transactions.all()[:10]
    ]

    pending_deposits = [
        {
            "id": d.id,
            "method": d.method.name,
            "method_code": d.method.code,
            "amount": float(d.amount),
            "reference": d.reference,
            "status": d.status,
            "created_at": d.created_at.strftime("%b %d, %Y %H:%M"),
        }
        for d in profile.deposit_requests.filter(status=DepositRequest.STATUS_PENDING)[:5]
    ]

    return JsonResponse({
        "ok": True,
        "user": _serialize_user(request.user),
        "balance": float(profile.balance),
        "equity": float(equity),
        "total_allocated": float(total_allocated),
        "active_trading_bots": len(active_trading_subs),
        "active_mining_rigs": len(active_mining_subs),
        "active_copy_traders": len(active_copies),
        "recent_transactions": recent_txs,
        "pending_deposits": pending_deposits,
        "unread_notifications": profile.notifications.filter(is_read=False).count(),
    })


def api_profile_update(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)

    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    user = request.user

    data = request.POST if request.POST else _json_body(request)
    first_name = sanitize_text(str(data.get("first_name", user.first_name)).strip(), max_length=60)
    last_name = sanitize_text(str(data.get("last_name", user.last_name)).strip(), max_length=60)
    email = str(data.get("email", user.email)).strip().lower()
    phone = sanitize_text(str(data.get("phone", profile.phone)).strip(), max_length=30)
    country = sanitize_text(str(data.get("country", profile.country)).strip(), max_length=80)

    if email != user.email and User.objects.filter(email__iexact=email).exclude(id=user.id).exists():
        return JsonResponse({"ok": False, "error": "Email is already taken by another account."}, status=400)

    user.first_name = first_name
    user.last_name = last_name
    user.email = email
    user.save(update_fields=["first_name", "last_name", "email"])

    profile.phone = phone
    if country:
        profile.country = country
    if "avatar" in request.FILES:
        profile.avatar = request.FILES["avatar"]
    profile.save()

    return JsonResponse({"ok": True, "user": _serialize_user(user), "message": "Profile updated successfully."})


# ---------------- Notifications ---------------- #

def api_notifications(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    notifs = [
        {
            "id": n.id,
            "kind": n.kind,
            "title": n.title,
            "message": n.message,
            "amount": float(n.amount) if n.amount is not None else None,
            "url": n.url,
            "is_read": n.is_read,
            "created_at": n.created_at.strftime("%b %d, %Y %H:%M"),
        }
        for n in profile.notifications.all()[:25]
    ]
    return JsonResponse({
        "ok": True,
        "unread_count": profile.notifications.filter(is_read=False).count(),
        "notifications": notifs,
    })


def api_notifications_read(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)
    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    profile.notifications.filter(is_read=False).update(is_read=True)
    return JsonResponse({"ok": True, "unread": 0})


# ---------------- Deposits ---------------- #

def api_deposits(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    profile, _ = TraderProfile.objects.get_or_create(user=request.user)

    ensure_deposit_methods()
    methods = [
        {
            "id": m.id,
            "code": m.code,
            "name": m.name,
            "category": m.category,
            "network": m.network,
            "account_label": m.account_label,
            "account_value": m.account_value,
            "wallet_address": m.account_value,
            "instructions": m.instructions,
            "min_amount": float(m.min_amount),
            "icon_url": m.icon_url,
            "qr_url": f"/deposit/qr/{m.code}/" if m.account_value else None,
        }
        for m in DepositMethod.objects.filter(is_active=True).order_by("sort_order", "id")
    ]

    recent_deposits = [
        {
            "id": d.id,
            "method_code": d.method.code,
            "method_name": d.method.name,
            "amount": float(d.amount),
            "reference": d.reference,
            "status": d.status,
            "status_label": d.get_status_display(),
            "created_at": d.created_at.strftime("%b %d, %Y %H:%M"),
        }
        for d in profile.deposit_requests.select_related("method").all()[:15]
    ]

    return JsonResponse({"ok": True, "methods": methods, "recent_deposits": recent_deposits})


def api_deposit_submit(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)

    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    data = _json_body(request)

    method_code = sanitize_text(str(data.get("method", "")).strip(), max_length=16)
    ref = sanitize_text(str(data.get("reference", "")).strip(), max_length=120)

    try:
        amt = validate_decimal_range(data.get("amount", "0"), min_value=Decimal("1.00"), max_value=Decimal("1000000.00"), field_name="amount")
    except Exception as exc:
        return JsonResponse({"ok": False, "error": str(exc)}, status=400)

    method = DepositMethod.objects.filter(code=method_code, is_active=True).first()
    if not method:
        return JsonResponse({"ok": False, "error": "Deposit method is unavailable."}, status=400)

    if amt < method.min_amount:
        return JsonResponse({"ok": False, "error": f"Minimum deposit for {method.name} is ${method.min_amount}."}, status=400)

    req_obj = DepositRequest.objects.create(
        profile=profile,
        method=method,
        amount=amt,
        reference=ref,
    )

    UserNotification.notify(
        profile,
        kind=UserNotification.KIND_DEPOSIT,
        title="Deposit request submitted",
        message=f"${amt:.2f} via {method.name} pending review.",
        amount=amt,
        url="/transactions/",
    )

    notify_deposit_telegram(
        brand_name=os.environ.get("BROKER_NAME", "NovaVest Safe Capital"),
        admin_url=request.build_absolute_uri("/admin/app/depositrequest/"),
        client_name=request.user.get_full_name() or request.user.username,
        client_email=request.user.email,
        amount=f"{amt:.2f}",
        method_name=method.name,
        reference=ref,
    )

    return JsonResponse({
        "ok": True,
        "message": f"Deposit request for ${amt:.2f} via {method.name} submitted successfully.",
        "deposit_id": req_obj.id,
    })


# ---------------- Withdrawals ---------------- #

def api_withdrawals(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    profile, _ = TraderProfile.objects.get_or_create(user=request.user)

    ensure_withdraw_methods()
    methods = [
        {
            "id": m.id,
            "code": m.code,
            "name": m.name,
            "category": m.category,
            "min_amount": float(m.min_amount),
            "max_amount": float(m.max_amount),
            "processing_time": m.processing_time,
            "destination_label": m.destination_label,
            "destination_placeholder": m.destination_placeholder,
            "icon_url": m.icon_url,
        }
        for m in WithdrawMethod.objects.filter(is_active=True).order_by("sort_order", "id")
    ]

    recent_withdrawals = [
        {
            "id": tx.id,
            "amount": abs(float(tx.amount)),
            "note": tx.note,
            "created_at": tx.created_at.strftime("%b %d, %Y %H:%M"),
        }
        for tx in profile.transactions.filter(kind=Transaction.KIND_WITHDRAWAL)[:10]
    ]

    return JsonResponse({
        "ok": True,
        "balance": float(profile.balance),
        "methods": methods,
        "recent_withdrawals": recent_withdrawals,
    })


def api_withdraw_submit(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)

    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    data = _json_body(request)

    method_code = sanitize_text(str(data.get("method", "")).strip(), max_length=16)
    dest = sanitize_text(str(data.get("destination", "")).strip(), max_length=120)

    if not dest:
        return JsonResponse({"ok": False, "error": "Destination wallet address or bank account is required."}, status=400)

    try:
        amt = validate_decimal_range(data.get("amount", "0"), min_value=Decimal("1.00"), max_value=Decimal("1000000.00"), field_name="amount")
    except Exception as exc:
        return JsonResponse({"ok": False, "error": str(exc)}, status=400)

    method_obj = WithdrawMethod.objects.filter(code=method_code, is_active=True).first()
    if WithdrawMethod.objects.filter(is_active=True).exists():
        if not method_obj:
            return JsonResponse({"ok": False, "error": "Selected withdrawal method is not available."}, status=400)
        if amt < method_obj.min_amount:
            return JsonResponse({"ok": False, "error": f"Minimum withdrawal for {method_obj.name} is ${method_obj.min_amount}."}, status=400)
        if amt > method_obj.max_amount:
            return JsonResponse({"ok": False, "error": f"Maximum withdrawal for {method_obj.name} is ${method_obj.max_amount}."}, status=400)

    method_label = method_obj.name if method_obj else method_code.upper()

    with transaction.atomic():
        locked_prof = TraderProfile.objects.select_for_update().get(id=profile.id)
        if locked_prof.balance < amt:
            return JsonResponse({"ok": False, "error": f"Insufficient balance (${locked_prof.balance:.2f} available)."}, status=400)

        locked_prof.balance -= amt
        locked_prof.save(update_fields=["balance"])

        Transaction.objects.create(
            profile=locked_prof,
            kind=Transaction.KIND_WITHDRAWAL,
            amount=-amt,
            note=f"Withdrawal via {method_label} to {dest}",
        )
        UserNotification.notify(
            locked_prof,
            kind=UserNotification.KIND_WITHDRAWAL,
            title="Withdrawal request submitted",
            message=f"${amt:.2f} via {method_label} submitted for review.",
            amount=-amt,
            url="/transactions/",
        )

    _tg_notify(
        request,
        "New Withdrawal Request",
        [
            ("Client", request.user.get_full_name() or request.user.username),
            ("Email", request.user.email),
            ("Amount", f"${amt:.2f}"),
            ("Method", method_label),
            ("Destination", dest),
        ],
        "/admin/app/transaction/",
    )

    return JsonResponse({
        "ok": True,
        "message": f"Withdrawal request for ${amt:.2f} submitted for review.",
        "new_balance": float(locked_prof.balance),
    })


# ---------------- Transactions ---------------- #

def api_transactions(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    profile, _ = TraderProfile.objects.get_or_create(user=request.user)

    kind_filter = request.GET.get("kind", "").strip()
    qs = profile.transactions.all()
    if kind_filter:
        qs = qs.filter(kind=kind_filter)

    txs = [
        {
            "id": tx.id,
            "kind": tx.kind,
            "kind_label": tx.get_kind_display(),
            "amount": float(tx.amount),
            "note": tx.note,
            "created_at": tx.created_at.strftime("%b %d, %Y %H:%M"),
        }
        for tx in qs[:100]
    ]

    return JsonResponse({"ok": True, "transactions": txs})


# ---------------- Trading Plans & Mining Rigs ---------------- #

def api_plans(request):
    ensure_trading_plans()
    ensure_mining_plans()

    trading_plans = [
        {
            "id": p.id,
            "name": p.name,
            "tier": p.tier,
            "strategy": p.strategy,
            "leverage_boost": p.leverage_boost,
            "win_rate_target": float(p.win_rate_target),
            "min_deposit": float(p.min_deposit),
            "max_deposit": float(p.max_deposit),
            "daily_return_pct": float(p.daily_return_pct),
            "duration_days": p.duration_days,
            "features": p.feature_list(),
            "icon_path": p.icon_path,
            "fixed_pnl_usd": float(p.fixed_pnl_usd) if p.fixed_pnl_usd else None,
        }
        for p in TradingPlan.objects.filter(is_active=True).order_by("min_deposit", "id")
    ]

    mining_plans = [
        {
            "id": m.id,
            "name": m.name,
            "asset": m.asset,
            "min_deposit": float(m.min_deposit),
            "max_deposit": float(m.max_deposit),
            "daily_return_pct": float(m.daily_return_pct),
            "duration_days": m.duration_days,
            "hashrate": m.hashrate,
        }
        for m in MiningPlan.objects.filter(is_active=True).order_by("min_deposit", "id")
    ]

    user_trading_subs = []
    user_mining_subs = []
    if request.user.is_authenticated:
        profile, _ = TraderProfile.objects.get_or_create(user=request.user)
        user_trading_subs = [
            {
                "id": s.id,
                "plan_id": s.plan.id,
                "plan_name": s.plan.name,
                "plan_tier": s.plan.tier,
                "amount_invested": float(s.amount_invested),
                "daily_payout": float(s.daily_payout),
                "total_earned": float(s.total_earned),
                "status": s.status,
                "started_at": s.started_at.strftime("%b %d, %Y"),
                "ends_at": s.ends_at.strftime("%b %d, %Y"),
            }
            for s in profile.trading_subs.select_related("plan").all()
        ]
        user_mining_subs = [
            {
                "id": s.id,
                "plan_id": s.plan.id,
                "plan_name": s.plan.name,
                "asset": s.plan.asset,
                "amount_invested": float(s.amount_invested),
                "daily_payout": float(s.daily_payout),
                "total_earned": float(s.total_earned),
                "status": s.status,
                "started_at": s.started_at.strftime("%b %d, %Y"),
                "ends_at": s.ends_at.strftime("%b %d, %Y"),
            }
            for s in profile.mining_subs.select_related("plan").all()
        ]

    return JsonResponse({
        "ok": True,
        "trading_plans": trading_plans,
        "mining_plans": mining_plans,
        "user_trading_subscriptions": user_trading_subs,
        "user_mining_subscriptions": user_mining_subs,
    })


def api_subscribe_trading_plan(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)

    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    data = _json_body(request)
    plan_id = data.get("plan_id")
    plan = TradingPlan.objects.filter(id=plan_id, is_active=True).first()
    if not plan:
        return JsonResponse({"ok": False, "error": "Trading plan not found."}, status=404)

    try:
        amt = validate_decimal_range(
            data.get("amount") if data.get("amount") is not None else plan.min_deposit,
            min_value=plan.min_deposit,
            max_value=plan.max_deposit,
            field_name="amount",
        )
    except Exception as exc:
        return JsonResponse({"ok": False, "error": str(exc)}, status=400)

    with transaction.atomic():
        locked_prof = TraderProfile.objects.select_for_update().get(id=profile.id)
        if locked_prof.balance < amt:
            return JsonResponse({"ok": False, "error": f"Insufficient balance (${locked_prof.balance:.2f} available)."}, status=400)

        locked_prof.balance -= amt
        locked_prof.save(update_fields=["balance"])

        daily = (
            (amt * plan.daily_return_pct / Decimal("100"))
            + (plan.fixed_pnl_usd or Decimal("0.00"))
        ).quantize(Decimal("0.01"))

        sub = TradingPlanSubscription.objects.create(
            profile=locked_prof,
            plan=plan,
            amount_invested=amt,
            daily_payout=daily,
            ends_at=timezone.now() + timedelta(days=plan.duration_days),
        )
        Transaction.objects.create(
            profile=locked_prof,
            kind=Transaction.KIND_PLAN_ALLOCATE,
            amount=-amt,
            note=f"Upgraded to {plan.name} ({plan.tier}) trading bot plan",
        )
        UserNotification.notify(
            locked_prof,
            kind=UserNotification.KIND_PLAN,
            title=f"Trading bot activated · {plan.name}",
            message=f"Allocated ${amt} for {plan.duration_days} days.",
            amount=-amt,
            url="/traderoom/",
        )
        transaction.on_commit(lambda sub_id=sub.id: activate_trading_plan_bot.delay(sub_id))

    _tg_notify(
        request,
        "Trading Plan Purchased",
        [
            ("Client", request.user.get_full_name() or request.user.username),
            ("Email", request.user.email),
            ("Plan", f"{plan.name} ({plan.tier})"),
            ("Amount", f"${amt:.2f}"),
            ("Duration", f"{plan.duration_days} days"),
        ],
        "/admin/app/tradingplansubscription/",
    )

    return JsonResponse({
        "ok": True,
        "message": f"{plan.name} bot activated successfully!",
        "new_balance": float(locked_prof.balance),
        "subscription_id": sub.id,
    })


def api_subscribe_mining_plan(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)

    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    data = _json_body(request)
    plan_id = data.get("plan_id")
    plan = MiningPlan.objects.filter(id=plan_id, is_active=True).first()
    if not plan:
        return JsonResponse({"ok": False, "error": "Mining plan not found."}, status=404)

    try:
        amt = validate_decimal_range(
            data.get("amount") if data.get("amount") is not None else plan.min_deposit,
            min_value=plan.min_deposit,
            max_value=plan.max_deposit,
            field_name="amount",
        )
    except Exception as exc:
        return JsonResponse({"ok": False, "error": str(exc)}, status=400)

    with transaction.atomic():
        locked_prof = TraderProfile.objects.select_for_update().get(id=profile.id)
        if locked_prof.balance < amt:
            return JsonResponse({"ok": False, "error": f"Insufficient balance (${locked_prof.balance:.2f} available)."}, status=400)

        locked_prof.balance -= amt
        locked_prof.save(update_fields=["balance"])

        daily = (amt * plan.daily_return_pct / Decimal("100")).quantize(Decimal("0.01"))
        sub = MiningSubscription.objects.create(
            profile=locked_prof,
            plan=plan,
            amount_invested=amt,
            daily_payout=daily,
            ends_at=timezone.now() + timedelta(days=plan.duration_days),
        )
        Transaction.objects.create(
            profile=locked_prof,
            kind=Transaction.KIND_WITHDRAWAL,
            amount=-amt,
            note=f"Allocated to {plan.name} ({plan.asset}) mining rig",
        )
        UserNotification.notify(
            locked_prof,
            kind=UserNotification.KIND_PLAN,
            title=f"Mining rig activated · {plan.name}",
            message=f"Allocated ${amt} ({plan.daily_return_pct}% daily).",
            amount=-amt,
            url="/mining/",
        )

    _tg_notify(
        request,
        "Mining Plan Purchased",
        [
            ("Client", request.user.get_full_name() or request.user.username),
            ("Email", request.user.email),
            ("Plan", f"{plan.name} ({plan.asset})"),
            ("Amount", f"${amt:.2f}"),
            ("Duration", f"{plan.duration_days} days"),
        ],
        "/admin/app/miningsubscription/",
    )

    return JsonResponse({
        "ok": True,
        "message": f"{plan.name} mining rig activated successfully!",
        "new_balance": float(locked_prof.balance),
        "subscription_id": sub.id,
    })


# ---------------- Copy Trading ---------------- #

def api_copy_traders(request):
    ensure_copy_traders()
    q = sanitize_text(request.GET.get("q", ""), max_length=60)
    qs = CopyTrader.objects.filter(is_active=True).prefetch_related("trades").order_by("rank", "-weekly_pnl_pct", "id")
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(strategy__icontains=q))

    active_sub_map = {}
    if request.user.is_authenticated:
        profile, _ = TraderProfile.objects.get_or_create(user=request.user)
        for sub in CopySubscription.objects.filter(profile=profile, is_active=True):
            active_sub_map[sub.trader_id] = {
                "id": sub.id,
                "allocated_amount": float(sub.allocated_amount),
                "total_pnl": float(sub.total_pnl),
                "started_at": sub.started_at.strftime("%b %d, %Y"),
            }

    traders_list = [
        {
            "id": t.id,
            "name": t.name,
            "handle": t.handle,
            "rank": t.rank,
            "avatar": t.avatar_url,
            "weekly_pnl_pct": float(t.weekly_pnl_pct),
            "roi_pct": float(t.roi_pct),
            "win_rate_pct": float(t.win_rate),
            "daily_return_pct": float(t.daily_return_pct),
            "copiers_count": t.copiers_count,
            "min_allocation": float(t.min_allocation),
            "aum_usd": float(t.aum_usd),
            "strategy": t.strategy,
            "risk_score": t.risk_score,
            "is_copied": t.id in active_sub_map,
            "subscription": active_sub_map.get(t.id),
        }
        for t in qs
    ]

    return JsonResponse({"ok": True, "traders": traders_list, "total": len(traders_list)})


def api_copy_trader_toggle(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)

    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    data = _json_body(request)
    trader_id = data.get("trader_id")

    trader = CopyTrader.objects.filter(id=trader_id, is_active=True).first()
    if not trader:
        return JsonResponse({"ok": False, "error": "Copy trader not found."}, status=404)

    with transaction.atomic():
        locked_prof = TraderProfile.objects.select_for_update().get(id=profile.id)
        locked_trader = CopyTrader.objects.select_for_update().get(id=trader.id)
        sub = CopySubscription.objects.select_for_update().filter(profile=locked_prof, trader=locked_trader).first()

        if sub and sub.is_active:
            # Stop copy trading -> return allocated funds
            returned = sub.allocated_amount
            locked_prof.balance += returned
            locked_prof.save(update_fields=["balance"])

            sub.is_active = False
            sub.allocated_amount = Decimal("0.00")
            sub.save(update_fields=["is_active", "allocated_amount"])

            locked_trader.copiers_count = max(0, locked_trader.copiers_count - 1)
            locked_trader.save(update_fields=["copiers_count"])

            Transaction.objects.create(
                profile=locked_prof,
                kind=Transaction.KIND_COPY_RETURN,
                amount=returned,
                note=f"Stopped copying {locked_trader.name}",
            )

            _tg_notify(
                request,
                "Copy Trading Stopped",
                [
                    ("Client", request.user.get_full_name() or request.user.username),
                    ("Email", request.user.email),
                    ("Trader", locked_trader.name),
                    ("Returned", f"${returned:.2f}"),
                ],
                "/admin/app/copysubscription/",
            )

            return JsonResponse({
                "ok": True,
                "action": "stopped",
                "message": f"Stopped copying {locked_trader.name}. ${returned:.2f} returned to balance.",
                "new_balance": float(locked_prof.balance),
            })
        else:
            # Start copy trading -> allocate funds
            try:
                amt = validate_decimal_range(
                    data.get("amount") if data.get("amount") is not None else locked_trader.min_allocation,
                    min_value=locked_trader.min_allocation,
                    max_value=Decimal("1000000.00"),
                    field_name="amount",
                )
            except Exception as exc:
                return JsonResponse({"ok": False, "error": str(exc)}, status=400)

            if locked_prof.balance < amt:
                return JsonResponse({"ok": False, "error": f"Insufficient balance (${locked_prof.balance:.2f} available)."}, status=400)

            locked_prof.balance -= amt
            locked_prof.save(update_fields=["balance"])

            if sub:
                sub.allocated_amount = amt
                sub.total_pnl = Decimal("0.00")
                sub.days_paid = 0
                sub.duration_days = 180
                sub.last_payout_at = None
                sub.ends_at = timezone.now() + timedelta(days=180)
                sub.is_active = True
                sub.save(update_fields=["allocated_amount", "total_pnl", "days_paid", "duration_days", "last_payout_at", "ends_at", "is_active"])
            else:
                CopySubscription.objects.create(
                    profile=locked_prof,
                    trader=locked_trader,
                    allocated_amount=amt,
                    duration_days=180,
                    ends_at=timezone.now() + timedelta(days=180),
                    is_active=True,
                )

            locked_trader.copiers_count += 1
            locked_trader.save(update_fields=["copiers_count"])

            Transaction.objects.create(
                profile=locked_prof,
                kind=Transaction.KIND_COPY_ALLOCATE,
                amount=-amt,
                note=f"Allocated to copy {locked_trader.name}",
            )

            _tg_notify(
                request,
                "Copy Trading Started",
                [
                    ("Client", request.user.get_full_name() or request.user.username),
                    ("Email", request.user.email),
                    ("Trader", locked_trader.name),
                    ("Amount", f"${amt:.2f}"),
                ],
                "/admin/app/copysubscription/",
            )

            return JsonResponse({
                "ok": True,
                "action": "started",
                "message": f"Now copying {locked_trader.name} with ${amt:.2f}.",
                "new_balance": float(locked_prof.balance),
            })


# ---------------- Trade Room ---------------- #

def api_traderoom_order(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)

    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    data = _json_body(request)

    sym = sanitize_text(str(data.get("symbol", "EUR/USD")).strip(), max_length=16)
    side = sanitize_text(str(data.get("side", "buy")).strip().lower(), max_length=8)
    if side not in ("buy", "sell"):
        side = "buy"

    try:
        volume = validate_decimal_range(data.get("volume", "0.10"), min_value=Decimal("0.01"), max_value=Decimal("100.00"), field_name="volume")
    except Exception as exc:
        return JsonResponse({"ok": False, "error": str(exc)}, status=400)

    raw_margin = data.get("margin_usd")
    try:
        if raw_margin:
            req_margin = validate_decimal_range(raw_margin, min_value=Decimal("1.00"), max_value=Decimal("1000000.00"), field_name="margin")
        else:
            req_margin = max(Decimal("1.00"), (volume * Decimal("100.00")).quantize(Decimal("0.01")))
    except Exception:
        req_margin = max(Decimal("1.00"), (volume * Decimal("100.00")).quantize(Decimal("0.01")))

    with transaction.atomic():
        locked_prof = TraderProfile.objects.select_for_update().get(id=profile.id)
        if locked_prof.balance <= Decimal("0.00") or locked_prof.balance < req_margin:
            return JsonResponse({
                "ok": False,
                "error": f"Insufficient balance (${locked_prof.balance:.2f} available, ${req_margin:.2f} required). Please deposit funds.",
                "balance": float(locked_prof.balance),
            }, status=400)

        locked_prof.balance = (locked_prof.balance - req_margin).quantize(Decimal("0.01"))
        locked_prof.save(update_fields=["balance"])

        Transaction.objects.create(
            profile=locked_prof,
            kind=Transaction.KIND_COPY_ALLOCATE,
            amount=-req_margin,
            note=f"Opened {side.upper()} {volume} {sym} (Margin ${req_margin:.2f})",
        )

    return JsonResponse({
        "ok": True,
        "message": f"Opened {side.upper()} order for {volume} lots of {sym}.",
        "balance": float(locked_prof.balance),
        "margin": float(req_margin),
    })


def api_traderoom_close(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)

    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    data = _json_body(request)

    try:
        margin_usd = validate_decimal_range(data.get("margin_usd", "0"), min_value=Decimal("0.00"), max_value=Decimal("1000000.00"), field_name="margin")
        pnl_usd = validate_decimal_range(data.get("pnl_usd", "0"), min_value=Decimal("-1000000.00"), max_value=Decimal("1000000.00"), field_name="pnl")
        sym = sanitize_text(str(data.get("symbol", "EUR/USD")).strip(), max_length=16)
        side = sanitize_text(str(data.get("side", "buy")).strip().upper(), max_length=8)
        lots = sanitize_text(str(data.get("lots", "0.10")).strip(), max_length=16)
    except Exception as exc:
        return JsonResponse({"ok": False, "error": str(exc)}, status=400)

    with transaction.atomic():
        locked_prof = TraderProfile.objects.select_for_update().get(id=profile.id)
        returned = max(Decimal("0.00"), (margin_usd + pnl_usd).quantize(Decimal("0.01")))
        locked_prof.balance = (locked_prof.balance + returned).quantize(Decimal("0.01"))
        locked_prof.save(update_fields=["balance"])

        Transaction.objects.create(
            profile=locked_prof,
            kind=Transaction.KIND_COPY_PNL,
            amount=pnl_usd.quantize(Decimal("0.01")),
            note=f"Closed {side} {lots} {sym} (P/L {'+' if pnl_usd >= 0 else ''}${pnl_usd:.2f})",
        )

    return JsonResponse({
        "ok": True,
        "message": f"Position closed. Settled ${returned:.2f} to balance.",
        "balance": float(locked_prof.balance),
    })


def api_traderoom_bot_trades(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    profile, _ = TraderProfile.objects.get_or_create(user=request.user)

    trades = [
        {
            "id": t.id,
            "plan_name": t.subscription.plan.name,
            "symbol": t.symbol,
            "side": t.side,
            "volume": float(t.volume),
            "pnl": float(t.pnl_usd),
            "executed_at": t.executed_at.strftime("%b %d, %H:%M"),
        }
        for t in TradingPlanTrade.objects.filter(subscription__profile=profile).select_related("subscription__plan")[:20]
    ]

    return JsonResponse({"ok": True, "bot_trades": trades})


# ---------------- Referrals ---------------- #

def api_referrals(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required"}, status=401)
    profile, _ = TraderProfile.objects.get_or_create(user=request.user)

    referral_link = request.build_absolute_uri(f"/signup/?ref={profile.referral_code}")
    rewards = ReferralReward.objects.filter(referrer=profile).select_related("referee__user").order_by("-created_at")
    total_earned = rewards.aggregate(total=Sum("referrer_bonus"))["total"] or Decimal("0.00")

    friends = [
        {
            "id": r.id,
            "code": r.referee.referral_code,
            "bonus": float(r.referrer_bonus),
            "created_at": r.created_at.strftime("%b %d, %Y"),
        }
        for r in rewards[:25]
    ]

    return JsonResponse({
        "ok": True,
        "referral_code": profile.referral_code,
        "referral_link": referral_link,
        "total_earned": float(total_earned),
        "total_referred": rewards.count(),
        "reward_per_referral": 10.00,
        "friends": friends,
    })


# ---------------- Contact Form ---------------- #

def api_contact(request):
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "POST required"}, status=405)
    data = _json_body(request)
    from .forms import CONTACT_TOPICS
    first_name = data.get("first_name", "")
    last_name = data.get("last_name", "")
    if not first_name and data.get("name"):
        parts = data["name"].strip().split(" ", 1)
        first_name = parts[0]
        last_name = parts[1] if len(parts) > 1 else parts[0]
    topic = data.get("topic") or data.get("subject") or "General question"
    if topic not in dict(CONTACT_TOPICS):
        topic = "General question"

    payload = {
        "first_name": first_name,
        "last_name": last_name or first_name,
        "email": data.get("email", ""),
        "topic": topic,
        "message": data.get("message", ""),
    }
    form = ContactForm(payload)
    if not form.is_valid():
        first_err = next((str(v[0]) for v in form.errors.values() if v), "Invalid input.")
        return JsonResponse({"ok": False, "error": first_err}, status=400)

    clean = form.cleaned_data
    _tg_notify(
        request,
        "New Support / Contact Inquiry",
        [
            ("Name", f"{clean.get('first_name')} {clean.get('last_name')}"),
            ("Email", clean.get("email")),
            ("Topic", clean.get("topic", "General question")),
            ("Message", clean.get("message", "")[:400]),
        ],
        "/admin/",
    )

    return JsonResponse({"ok": True, "message": "Thank you! Your message has been received. Our team will contact you shortly."})
