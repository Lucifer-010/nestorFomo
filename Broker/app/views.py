import io
import logging
import os
from datetime import timedelta
from decimal import Decimal

import qrcode
import qrcode.image.svg
from django.contrib import messages
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.decorators import login_required
from django.core.cache import cache
from django.core.paginator import Paginator
from django.db import transaction
from django.db.models import Q, Sum
from django.http import Http404, HttpResponse, JsonResponse
from django.shortcuts import redirect, render
from django.utils import timezone
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_POST

from .cache_utils import (
    KEY_DEPOSIT_METHODS,
    KEY_MINING_PLANS,
    KEY_TRADING_PLANS,
    KEY_WITHDRAW_METHODS,
    make_copy_cache_key,
)
from .countries import COUNTRIES
from .forms import (
    ContactForm,
    CopySubscribeForm,
    DepositForm,
    LoginForm,
    MiningSubscribeForm,
    OrderForm,
    ProfileSettingsForm,
    SignupForm,
    TradingPlanSubscribeForm,
    WithdrawForm,
)
from .models import (
    CopySubscription,
    CopyTrader,
    DepositMethod,
    DepositRequest,
    MiningPlan,
    MiningSubscription,
    ReferralReward,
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
from .validators import sanitize_text, validate_decimal_range

logger = logging.getLogger("app")
security_logger = logging.getLogger("app.security")
User = get_user_model()

FAVICON_COLORS = {
    "sage": ("#1c2733", "#d6e6dc", "#3f8f6b"),
    "ocean": ("#14283a", "#d3e6f3", "#2f7fb0"),
    "rose": ("#33242a", "#f4dad4", "#c0566a"),
    "sand": ("#33301f", "#ecdcb6", "#a58a3c"),
}



def _tg_notify(request, title: str, fields: list, admin_path: str = "/admin/") -> None:
    from .telegram_notify import notify_event_telegram
    notify_event_telegram(
        brand_name=os.environ.get("BROKER_NAME", "NovaVest Safe Capital"),
        title=title,
        fields=fields,
        link_url=request.build_absolute_uri(admin_path),
    )


def _safe_next(request, default="dashboard"):
    nxt = request.POST.get("next") or request.GET.get("next") or ""
    if nxt and url_has_allowed_host_and_scheme(nxt, allowed_hosts={request.get_host()}, require_https=request.is_secure()):
        return nxt
    return default

def health(request):
    """Lightweight liveness endpoint for Docker / Dokploy / Traefik healthchecks."""
    return JsonResponse({"status": "ok"})


def _mask_email(email: str) -> str:
    if "@" not in email:
        return email
    local, domain = email.split("@", 1)
    if len(local) <= 2:
        masked = local[0] + "*" * max(1, len(local) - 1)
    else:
        masked = local[0] + "*" * (len(local) - 2) + local[-1]
    return f"{masked}@{domain}"


@ensure_csrf_cookie
def verify_otp(request):
    from django.utils import timezone
    from .models import SignupOTP

    pending_id = request.session.get("pending_signup_id")
    otp_obj = SignupOTP.objects.filter(pk=pending_id, is_verified=False).first() if pending_id else None
    if not otp_obj:
        messages.error(request, "Your signup session has expired. Please start again.")
        return redirect("signup")

    error = None
    if request.method == "POST":
        code = (request.POST.get("otp_code") or "").strip()
        if timezone.now() > otp_obj.expires_at:
            error = "This verification code has expired. Click 'Resend code' to get a new one."
        elif otp_obj.attempts >= 5:
            error = "Too many incorrect attempts. Please click 'Resend code' for a new code."
        elif code != otp_obj.otp_code:
            otp_obj.attempts += 1
            otp_obj.save(update_fields=["attempts"])
            error = "Invalid verification code. Please check your email and try again."
        elif User.objects.filter(email__iexact=otp_obj.email).exists():
            messages.error(request, "An account with this email already exists.")
            return redirect("login")
        else:
            referrer = TraderProfile.objects.filter(referral_code=otp_obj.referral_code).first() if otp_obj.referral_code else None
            with transaction.atomic():
                user = User(
                    username=otp_obj.email,
                    email=otp_obj.email,
                    password=otp_obj.password_hash,
                    first_name=otp_obj.first_name,
                    last_name=otp_obj.last_name,
                )
                user.save()
                profile = TraderProfile.objects.create(
                    user=user,
                    phone=otp_obj.phone,
                    country=otp_obj.country,
                    referred_by=referrer,
                )
                otp_obj.is_verified = True
                otp_obj.save(update_fields=["is_verified"])

            login(request, user)
            next_url = request.session.pop("pending_signup_next", "")
            request.session.pop("pending_signup_id", None)
            request.session.pop("ref_code", None)
            if referrer:
                transaction.on_commit(lambda: award_referral_bonus.delay(referrer.id, profile.id))
                messages.success(request, "Email verified! +$10.00 referral bonus is being credited.")
            else:
                messages.success(request, "Email verified! Welcome to your trading account.")
            logger.info("New user registered via OTP: %s (referred=%s)", user.email, bool(referrer))
            _tg_notify(
                request,
                "New User Signup",
                [
                    ("Client", user.get_full_name() or user.username),
                    ("Email", user.email),
                    ("Country", otp_obj.country),
                    ("Phone", otp_obj.phone),
                    ("Referred", "Yes" if referrer else "No"),
                ],
                "/admin/app/traderprofile/",
            )
            if next_url and url_has_allowed_host_and_scheme(next_url, allowed_hosts={request.get_host()}, require_https=request.is_secure()):
                return redirect(next_url)
            return redirect("dashboard")

    return render(request, "verify_otp.html", {
        "masked_email": _mask_email(otp_obj.email),
        "error": error,
        "slug": "verify-otp",
    })


@require_POST
def resend_signup_otp(request):
    import secrets
    from datetime import timedelta
    from django.utils import timezone
    from .email_service import send_signup_otp_email
    from .models import SignupOTP

    pending_id = request.session.get("pending_signup_id")
    otp_obj = SignupOTP.objects.filter(pk=pending_id, is_verified=False).first() if pending_id else None
    if not otp_obj:
        messages.error(request, "Your signup session has expired. Please start again.")
        return redirect("signup")

    otp_obj.otp_code = f"{secrets.randbelow(900000) + 100000}"
    otp_obj.attempts = 0
    otp_obj.expires_at = timezone.now() + timedelta(minutes=10)
    otp_obj.save(update_fields=["otp_code", "attempts", "expires_at"])

    sent = send_signup_otp_email(
        to_email=otp_obj.email,
        first_name=otp_obj.first_name,
        otp_code=otp_obj.otp_code,
        expires_minutes=10,
    )
    if sent:
        messages.success(request, f"A new verification code was sent to {_mask_email(otp_obj.email)}.")
    else:
        messages.warning(request, "Could not deliver email right now. Please try again shortly.")
    return redirect("verify_otp")


def logout_view(request):
    logout(request)
    messages.info(request, "You have been signed out.")
    return redirect("login")


@login_required
def deposit_qr(request, code):
    """Generate and cache an SVG QR code for an active crypto deposit method's admin address."""
    ensure_deposit_methods()
    method = DepositMethod.objects.filter(code=code.lower(), is_active=True).first()
    if not method or not method.account_value:
        raise Http404("Deposit method not found")

    ckey = f"broker:qr:{method.code}:{method.account_value}"
    svg_bytes = cache.get(ckey)
    if svg_bytes is None:
        qr = qrcode.QRCode(border=2, box_size=8)
        qr.add_data(method.account_value)
        qr.make(fit=True)
        img = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage)
        buf = io.BytesIO()
        img.save(buf)
        svg_bytes = buf.getvalue()
        cache.set(ckey, svg_bytes, timeout=3600)

    resp = HttpResponse(svg_bytes, content_type="image/svg+xml")
    resp["Cache-Control"] = "public, max-age=3600"
    return resp


def favicon(request):
    """SVG favicon that follows THEME / THEME_INK / THEME_ACCENT(_DEEP) from .env."""
    ink, light, deep = FAVICON_COLORS.get(os.environ.get("THEME", "sage"), FAVICON_COLORS["sage"])
    ink = os.environ.get("THEME_INK", ink)
    light = os.environ.get("THEME_ACCENT", light)
    deep = os.environ.get("THEME_ACCENT_DEEP", deep)
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'
        f'<rect width="32" height="32" rx="7" fill="{ink}"/>'
        '<g stroke="#f6f8fb" stroke-width="1.6" stroke-linecap="round"><path d="M9 11v13"/>'
        f'<path d="M16 7v15" stroke="{light}"/><path d="M23 4.5v15" stroke="{deep}"/></g>'
        '<rect x="7" y="15" width="4" height="6" rx="1" fill="#f6f8fb"/>'
        f'<rect x="14" y="10" width="4" height="8" rx="1" fill="{light}"/>'
        f'<rect x="21" y="7.5" width="4" height="7" rx="1" fill="{deep}"/></svg>'
    )
    resp = HttpResponse(svg, content_type="image/svg+xml")
    resp["Cache-Control"] = "public, max-age=3600"
    return resp


PAGES = {
    "": "index.html",
    "about": "about.html",
    "contact": "contact.html",
    "infrastructure": "infrastructure.html",
    "markets": "markets.html",
    "accounts": "accounts.html",
    "pricing": "pricing.html",
    "platforms": "platforms.html",
    "security": "security.html",
    "education": "education.html",
    "faq": "faq.html",
    "careers": "careers.html",
    "partners": "partners.html",
    "terms": "terms.html",
    "privacy": "privacy.html",
    "risk-disclosure": "risk.html",
    "cookies": "cookies.html",
    "aml-policy": "aml.html",
    "login": "login.html",
    "signup": "signup.html",
}

PAGE_FORMS = {
    "contact": ContactForm,
    "login": LoginForm,
    "signup": SignupForm,
}


def page(request, slug=""):
    if slug not in PAGES:
        logger.warning("Unknown page slug requested: %s", slug)
        raise Http404("Page not found")

    ref_param = sanitize_text(request.GET.get("ref", ""), max_length=16).upper()
    if ref_param:
        request.session["ref_code"] = "".join(ch for ch in ref_param if ch.isalnum())

    if request.method == "GET" and slug in ("login", "signup") and request.user.is_authenticated:
        return redirect(_safe_next(request))

    ctx = {
        "slug": slug,
        "countries": COUNTRIES,
        "ref_code": request.session.get("ref_code", ""),
        "next": request.POST.get("next") or request.GET.get("next") or "",
    }
    form_cls = PAGE_FORMS.get(slug)
    if request.method == "POST" and form_cls:
        form = form_cls(request.POST)
        if form.is_valid():
            if slug == "signup":
                data = form.cleaned_data
                if User.objects.filter(email__iexact=data["email"]).exists():
                    form.add_error("email", "An account with this email already exists.")
                    messages.error(request, "An account with this email already exists.")
                    ctx["form"] = form
                    return render(request, PAGES[slug], ctx)

                ref_code = data.get("referral_code") or request.session.get("ref_code", "")
                referrer = TraderProfile.objects.filter(referral_code=ref_code).first() if ref_code else None
                if ref_code and not referrer:
                    form.add_error("referral_code", "Referral code not found.")
                    messages.error(request, "Referral code not found.")
                    ctx["form"] = form
                    return render(request, PAGES[slug], ctx)

                # Direct account creation without OTP
                with transaction.atomic():
                    user = User(
                        username=data["email"].lower(),
                        email=data["email"].lower(),
                        first_name=data["first_name"],
                        last_name=data["last_name"],
                    )
                    user.set_password(data["password"])
                    user.save()

                    profile = TraderProfile.objects.create(
                        user=user,
                        phone=data["phone"],
                        country=data["country"],
                        referred_by=referrer,
                    )

                login(request, user)
                request.session.pop("ref_code", None)
                if referrer:
                    transaction.on_commit(lambda: award_referral_bonus.delay(referrer.id, profile.id))
                    messages.success(request, "Account created! +$10.00 referral bonus is being credited.")
                else:
                    messages.success(request, "Welcome! Your trading account is ready.")
                logger.info("New user registered directly: %s (referred=%s)", user.email, bool(referrer))
                _tg_notify(
                    request,
                    "New User Signup",
                    [
                        ("Client", user.get_full_name() or user.username),
                        ("Email", user.email),
                        ("Country", data["country"]),
                        ("Phone", data["phone"]),
                        ("Referred", "Yes" if referrer else "No"),
                    ],
                    "/admin/app/traderprofile/",
                )
                return redirect(_safe_next(request, "dashboard"))

            if slug == "login":
                data = form.cleaned_data
                ident = data["identifier"]
                matched = User.objects.filter(Q(username__iexact=ident) | Q(email__iexact=ident)).first()
                user = authenticate(request, username=matched.username, password=data["password"]) if matched else None
                if user is None:
                    security_logger.info("Failed login attempt for %s", ident)
                    form.add_error(None, "Invalid email or password.")
                    messages.error(request, "Invalid email or password.")
                    ctx["form"] = form
                    return render(request, PAGES[slug], ctx)
                login(request, user)
                messages.success(request, "Signed in successfully.")
                logger.info("User logged in: %s", user.email)
                _tg_notify(
                    request,
                    "User Login",
                    [
                        ("Client", user.get_full_name() or user.username),
                        ("Email", user.email),
                    ],
                    "/admin/app/traderprofile/",
                )
                return redirect(_safe_next(request))

            data = form.cleaned_data
            logger.info("Valid %s submission received", slug)
            messages.success(request, "Message received. Our support team will reply shortly.")
            ctx["submitted"] = True
            ctx["form"] = form_cls()
        else:
            security_logger.info("Validation failed on %s: %s", slug, list(form.errors.keys()))
            if request.headers.get("X-Requested-With") == "XMLHttpRequest":
                first_err = next((str(v[0]) for v in form.errors.values() if v), "Invalid input.")
                return JsonResponse({"ok": False, "error": first_err}, status=400)
            messages.error(request, "Please fix the highlighted errors.")
            ctx["form"] = form
    elif form_cls:
        ctx["form"] = form_cls()

    if request.method == "GET" and not form_cls and not ref_param:
        theme = os.environ.get("THEME", "sage")
        brand = os.environ.get("BROKER_NAME", "Lumen")
        pkey = f"broker:page:{slug}:{theme}:{brand}"
        html = cache.get(pkey)
        if html is None:
            resp = render(request, PAGES[slug], ctx)
            cache.set(pkey, resp.content, timeout=300)
        else:
            resp = HttpResponse(html)
        resp["Cache-Control"] = "public, max-age=60"
        return resp

    resp = render(request, PAGES[slug], ctx)
    resp["Cache-Control"] = "private, no-store"
    return resp


DASH = {
    "dashboard": "dashboard.html",
    "traderoom": "traderoom.html",
    "deposit": "deposit.html",
    "withdraw": "withdraw.html",
    "transactions": "transactions.html",
    "mining": "mining.html",
    "plans": "plans.html",
    "trading-plans": "plans.html",
    "copy-trading": "copy_trading.html",
    "referrals": "referrals.html",
    "settings": "settings.html",
}

DASH_FORMS = {
    "deposit": DepositForm,
    "withdraw": WithdrawForm,
    "traderoom": OrderForm,
    "mining": MiningSubscribeForm,
    "plans": TradingPlanSubscribeForm,
    "trading-plans": TradingPlanSubscribeForm,
    "copy-trading": CopySubscribeForm,
    "settings": ProfileSettingsForm,
}


def _populate_plans_ctx(ctx, request):
    t_plans = cache.get(KEY_TRADING_PLANS)
    if t_plans is None:
        ensure_trading_plans()
        t_plans = list(TradingPlan.objects.filter(is_active=True))
        cache.set(KEY_TRADING_PLANS, t_plans, timeout=300)
    m_plans = cache.get(KEY_MINING_PLANS)
    if m_plans is None:
        ensure_mining_plans()
        m_plans = list(MiningPlan.objects.filter(is_active=True))
        cache.set(KEY_MINING_PLANS, m_plans, timeout=300)
    ctx["trading_plans"] = t_plans
    ctx["mining_plans"] = m_plans
    req_tab = sanitize_text(request.GET.get("tab", ""), max_length=16).lower()
    ctx["active_tab"] = "mining" if req_tab == "mining" else "trading"


@login_required
@never_cache
def dash(request, slug):
    if slug not in DASH:
        logger.warning("Unknown dashboard slug requested: %s", slug)
        raise Http404("Page not found")

    profile = None
    if request.user.is_authenticated:
        profile, _ = TraderProfile.objects.get_or_create(user=request.user)

    ctx = {
        "slug": slug,
        "profile": profile,
        "user_notifications": list(profile.notifications.all()[:12]) if profile else [],
        "unread_notifications_count": profile.notifications.filter(is_read=False).count() if profile else 0,
    }

    if slug == "deposit":
        methods = cache.get(KEY_DEPOSIT_METHODS)
        if methods is None:
            ensure_deposit_methods()
            methods = list(DepositMethod.objects.filter(is_active=True))
            cache.set(KEY_DEPOSIT_METHODS, methods, timeout=300)
        ctx["methods"] = methods
        ctx["recent_deposits"] = profile.deposit_requests.select_related("method").all()[:10] if profile else []
    elif slug == "mining":
        ctx["mining_subs"] = list(profile.mining_subs.select_related("plan").all()) if profile else []
    elif slug in ("plans", "trading-plans"):
        _populate_plans_ctx(ctx, request)
    elif slug == "traderoom":
        ctx["trading_subs"] = list(profile.trading_subs.select_related("plan").all()) if profile else []
        ctx["bot_trades"] = list(
            TradingPlanTrade.objects.filter(subscription__profile=profile)
            .select_related("subscription__plan")[:15]
        ) if profile else []
    elif slug == "copy-trading":
        ensure_copy_traders()
        q = sanitize_text(request.GET.get("q", ""), max_length=60)
        ckey = make_copy_cache_key("", q)
        traders = cache.get(ckey)
        if traders is None:
            traders_qs = CopyTrader.objects.filter(is_active=True).prefetch_related("trades").order_by("rank", "-weekly_pnl_pct", "id")
            if q:
                traders_qs = traders_qs.filter(Q(name__icontains=q) | Q(strategy__icontains=q))
            traders = list(traders_qs)
            cache.set(ckey, traders, timeout=60)

        paginator = Paginator(traders, 12)
        page_obj = paginator.get_page(request.GET.get("page", 1))
        ctx["page_obj"] = page_obj
        ctx["traders"] = page_obj.object_list
        ctx["total_traders"] = paginator.count
        ctx["q"] = q
        ctx["active_copies"] = (
            CopySubscription.objects.select_related("trader").filter(profile=profile, is_active=True).order_by("-started_at")
            if profile else []
        )
        ctx["copied_ids"] = {s.trader_id for s in ctx["active_copies"]}
    elif slug == "referrals":
        ctx["referral_link"] = (
            request.build_absolute_uri(f"/signup/?ref={profile.referral_code}")
            if profile else request.build_absolute_uri("/signup/?ref=DEMO10")
        )
        ctx["rewards"] = (
            ReferralReward.objects.filter(referrer=profile).select_related("referee__user").order_by("-created_at")
            if profile else []
        )
        ctx["total_earned"] = ctx["rewards"].aggregate(total=Sum("referrer_bonus"))["total"] or 0 if profile else 0

    if slug == "transactions":
        ctx["txs"] = profile.transactions.all()[:50] if profile else []
        ctx["pending_deposits"] = profile.deposit_requests.select_related("method").filter(status=DepositRequest.STATUS_PENDING)[:20] if profile else []
    elif slug == "withdraw":
        ensure_withdraw_methods()
        w_methods = cache.get(KEY_WITHDRAW_METHODS)
        if w_methods is None:
            w_methods = list(WithdrawMethod.objects.filter(is_active=True))
            cache.set(KEY_WITHDRAW_METHODS, w_methods, timeout=300)
        ctx["withdraw_methods"] = w_methods
        ctx["recent_withdrawals"] = profile.transactions.filter(kind=Transaction.KIND_WITHDRAWAL)[:10] if profile else []
    elif slug == "dashboard":
        ctx["recent_txs"] = profile.transactions.all()[:8] if profile else []
        ctx["pending_deposits"] = profile.deposit_requests.select_related("method").filter(status=DepositRequest.STATUS_PENDING)[:5] if profile else []
        ctx["active_copies"] = (
            CopySubscription.objects.select_related("trader").filter(profile=profile, is_active=True).order_by("-started_at")
            if profile else []
        )
        ctx["mining_subs"] = profile.mining_subs.select_related("plan").filter(status=MiningSubscription.STATUS_ACTIVE) if profile else []
        ctx["trading_subs"] = profile.trading_subs.select_related("plan").filter(status=TradingPlanSubscription.STATUS_ACTIVE) if profile else []

    if slug == "traderoom" and request.method == "POST" and request.POST.get("trade_action") == "close":
        try:
            margin_usd = validate_decimal_range(request.POST.get("margin_usd", "0"), min_value=Decimal("0.00"), max_value=Decimal("1000000.00"), field_name="margin")
            pnl_usd = validate_decimal_range(request.POST.get("pnl_usd", "0"), min_value=Decimal("-1000000.00"), max_value=Decimal("1000000.00"), field_name="pnl")
            sym = sanitize_text(request.POST.get("symbol", "EUR/USD"), max_length=16)
            side = sanitize_text(request.POST.get("side", "buy"), max_length=8).upper()
            lots = sanitize_text(request.POST.get("lots", "0.10"), max_length=16)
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
        return JsonResponse({"ok": True, "balance": str(locked_prof.balance)})

    form_cls = DASH_FORMS.get(slug)
    if request.method == "POST" and form_cls:
        form = form_cls(request.POST, request.FILES)
        if form.is_valid():
            data = form.cleaned_data
            if slug == "deposit":
                method = DepositMethod.objects.filter(code=data["method"], is_active=True).first()
                if not method:
                    form.add_error("method", "This deposit method is currently disabled.")
                    messages.error(request, "This deposit method is currently disabled.")
                    ctx["form"] = form
                    return render(request, DASH[slug], ctx)
                if data["amount"] < method.min_amount:
                    form.add_error("amount", f"Minimum for {method.name} is ${method.min_amount}.")
                    messages.error(request, f"Minimum for {method.name} is ${method.min_amount}.")
                    ctx["form"] = form
                    return render(request, DASH[slug], ctx)
                DepositRequest.objects.create(
                    profile=profile,
                    method=method,
                    amount=data["amount"],
                    reference=data.get("reference", ""),
                )
                UserNotification.notify(
                    profile,
                    kind=UserNotification.KIND_DEPOSIT,
                    title="Deposit request submitted",
                    message=f"${data['amount']} via {method.name} pending review.",
                    amount=data["amount"],
                    url="/transactions/",
                )
                from .telegram_notify import notify_deposit_telegram
                notify_deposit_telegram(
                    brand_name=os.environ.get("BROKER_NAME", "NovaVest Safe Capital"),
                    admin_url=request.build_absolute_uri("/admin/app/depositrequest/"),
                    client_name=request.user.get_full_name() or request.user.username,
                    client_email=request.user.email,
                    amount=f"{data['amount']:.2f}",
                    method_name=method.name,
                    reference=data.get("reference", ""),
                )
                ctx["recent_deposits"] = profile.deposit_requests.select_related("method").all()[:10] if profile else []
                messages.success(request, f"Deposit request for ${data['amount']} via {method.name} submitted.")
                ctx["submitted"] = True
                ctx["form"] = form_cls()
                return render(request, DASH[slug], ctx)

            if slug == "mining":
                plan = MiningPlan.objects.filter(id=data["plan_id"], is_active=True).first()
                if not plan:
                    form.add_error(None, "Mining plan not found.")
                    messages.error(request, "Mining plan not found.")
                    ctx["form"] = form
                    return render(request, DASH[slug], ctx)
                amt = data.get("amount") if data.get("amount") is not None else plan.min_deposit
                if amt < plan.min_deposit or amt > plan.max_deposit:
                    form.add_error("amount", f"Amount must be between ${plan.min_deposit} and ${plan.max_deposit}.")
                    messages.error(request, f"Amount must be between ${plan.min_deposit} and ${plan.max_deposit}.")
                    ctx["form"] = form
                    return render(request, DASH[slug], ctx)
                with transaction.atomic():
                    locked_prof = TraderProfile.objects.select_for_update().get(id=profile.id)
                    if locked_prof.balance < amt:
                        messages.error(request, f"Insufficient balance (${locked_prof.balance} available). Deposit funds first.")
                        form.add_error("amount", "Insufficient balance.")
                        ctx["form"] = form
                        return render(request, DASH[slug], ctx)
                    locked_prof.balance -= amt
                    locked_prof.save(update_fields=["balance"])
                    daily = (amt * plan.daily_return_pct / Decimal("100")).quantize(Decimal("0.01"))
                    MiningSubscription.objects.create(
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
                    ctx["profile"] = locked_prof
                    ctx["mining_subs"] = locked_prof.mining_subs.select_related("plan").all()
                messages.success(request, f"{plan.name} rig activated!")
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
                ctx["submitted"] = True
                ctx["form"] = form_cls()
                return render(request, DASH[slug], ctx)

            if slug in ("plans", "trading-plans"):
                plan = TradingPlan.objects.filter(id=data["plan_id"], is_active=True).first()
                if not plan:
                    form.add_error(None, "Trading plan not found.")
                    messages.error(request, "Trading plan not found.")
                    ctx["form"] = form
                    return render(request, DASH[slug], ctx)
                amt = data.get("amount") if data.get("amount") is not None else plan.min_deposit
                if amt < plan.min_deposit or amt > plan.max_deposit:
                    form.add_error("amount", f"Amount must be between ${plan.min_deposit} and ${plan.max_deposit}.")
                    messages.error(request, f"Amount must be between ${plan.min_deposit} and ${plan.max_deposit}.")
                    ctx["form"] = form
                    return render(request, DASH[slug], ctx)
                with transaction.atomic():
                    locked_prof = TraderProfile.objects.select_for_update().get(id=profile.id)
                    if locked_prof.balance < amt:
                        messages.error(request, f"Insufficient balance (${locked_prof.balance} available). Deposit funds first.")
                        form.add_error("amount", "Insufficient balance.")
                        ctx["form"] = form
                        return render(request, DASH[slug], ctx)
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
                    ctx["profile"] = locked_prof
                messages.success(request, f"{plan.name} trading bot activated! View live execution in Trade room.")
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
                ctx["submitted"] = True
                ctx["purchased_kind"] = "trading"
                ctx["form"] = form_cls()
                return render(request, DASH[slug], ctx)

            if slug == "copy-trading":
                trader = CopyTrader.objects.filter(id=data["trader_id"], is_active=True).first()
                if not trader:
                    messages.error(request, "Trader not found.")
                    return redirect("copy-trading")
                if not profile:
                    messages.info(request, "Sign in to allocate funds and copy traders.")
                    return redirect("login")

                with transaction.atomic():
                    locked_prof = TraderProfile.objects.select_for_update().get(id=profile.id)
                    locked_trader = CopyTrader.objects.select_for_update().get(id=trader.id)
                    sub = CopySubscription.objects.select_for_update().filter(profile=locked_prof, trader=locked_trader).first()

                    if sub and sub.is_active:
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
                        messages.info(request, f"Stopped copying {locked_trader.name}. ${returned} returned to balance.")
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
                    else:
                        amt = data.get("amount") if data.get("amount") is not None else locked_trader.min_allocation
                        if amt < locked_trader.min_allocation:
                            messages.error(request, f"Minimum allocation for {locked_trader.name} is ${locked_trader.min_allocation}.")
                            return redirect("copy-trading")
                        if locked_prof.balance < amt:
                            messages.error(request, f"Insufficient balance (${locked_prof.balance} available). Deposit funds first.")
                            return redirect("copy-trading")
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
                        messages.success(request, f"Now copying {locked_trader.name} with ${amt}.")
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
                return redirect("copy-trading")

            if slug == "settings" and profile:
                user = profile.user
                user.first_name = data["first_name"]
                user.last_name = data["last_name"]
                user.email = data["email"]
                user.save(update_fields=["first_name", "last_name", "email"])
                profile.phone = data["phone"]
                if data.get("avatar"):
                    profile.avatar = data["avatar"]
                profile.save()
                ctx["profile"] = profile
                messages.success(request, "Profile settings saved.")
                ctx["submitted"] = True
                ctx["form"] = form_cls()
                return render(request, DASH[slug], ctx)

            logger.info("Valid %s action submitted", slug)
            if slug == "withdraw":
                method_obj = WithdrawMethod.objects.filter(code=data["method"], is_active=True).first()
                if WithdrawMethod.objects.filter(is_active=True).exists():
                    if not method_obj:
                        form.add_error("method", "Selected withdrawal method is not available.")
                        ctx["form"] = form
                        return render(request, DASH[slug], ctx)
                    if data["amount"] < method_obj.min_amount:
                        form.add_error("amount", f"Minimum withdrawal for {method_obj.name} is ${method_obj.min_amount}.")
                        ctx["form"] = form
                        return render(request, DASH[slug], ctx)
                    if data["amount"] > method_obj.max_amount:
                        form.add_error("amount", f"Maximum withdrawal for {method_obj.name} is ${method_obj.max_amount}.")
                        ctx["form"] = form
                        return render(request, DASH[slug], ctx)
                method_label = method_obj.name if method_obj else data["method"].upper()
                with transaction.atomic():
                    locked_prof = TraderProfile.objects.select_for_update().get(id=profile.id)
                    if locked_prof.balance < data["amount"]:
                        messages.error(request, f"Insufficient balance (${locked_prof.balance} available).")
                        form.add_error("amount", "Insufficient balance.")
                        ctx["form"] = form
                        return render(request, DASH[slug], ctx)
                    locked_prof.balance -= data["amount"]
                    locked_prof.save(update_fields=["balance"])
                    Transaction.objects.create(
                        profile=locked_prof,
                        kind=Transaction.KIND_WITHDRAWAL,
                        amount=-data["amount"],
                        note=f"Withdrawal via {method_label} to {data['destination']}",
                    )
                    UserNotification.notify(
                        locked_prof,
                        kind=UserNotification.KIND_WITHDRAWAL,
                        title="Withdrawal request submitted",
                        message=f"${data['amount']} via {method_label} submitted for review.",
                        amount=-data["amount"],
                        url="/transactions/",
                    )
                    ctx["profile"] = locked_prof
                    ctx["recent_withdrawals"] = locked_prof.transactions.filter(kind=Transaction.KIND_WITHDRAWAL)[:10]
                messages.success(request, f"Withdrawal request for ${data['amount']} submitted for review.")
                _tg_notify(
                    request,
                    "New Withdrawal Request",
                    [
                        ("Client", request.user.get_full_name() or request.user.username),
                        ("Email", request.user.email),
                        ("Amount", f"${data['amount']:.2f}"),
                        ("Method", method_label),
                        ("Destination", data["destination"]),
                    ],
                    "/admin/app/transaction/",
                )
            elif slug == "traderoom":
                raw_margin = request.POST.get("margin_usd")
                try:
                    if raw_margin:
                        req_margin = validate_decimal_range(raw_margin, min_value=Decimal("1.00"), max_value=Decimal("1000000.00"), field_name="margin")
                    else:
                        req_margin = max(Decimal("1.00"), (data["volume"] * Decimal("100.00")).quantize(Decimal("0.01")))
                except Exception:
                    req_margin = max(Decimal("1.00"), (data["volume"] * Decimal("100.00")).quantize(Decimal("0.01")))

                is_ajax = request.headers.get("X-Requested-With") == "XMLHttpRequest"
                with transaction.atomic():
                    locked_prof = TraderProfile.objects.select_for_update().get(id=profile.id)
                    if locked_prof.balance <= Decimal("0.00") or locked_prof.balance < req_margin:
                        err_msg = f"Insufficient balance (${locked_prof.balance:.2f} available, ${req_margin:.2f} required). Please deposit funds first."
                        if is_ajax:
                            return JsonResponse({"ok": False, "error": err_msg, "balance": str(locked_prof.balance)}, status=400)
                        messages.error(request, err_msg)
                        form.add_error(None, err_msg)
                        ctx["form"] = form
                        return render(request, DASH[slug], ctx)

                    locked_prof.balance = (locked_prof.balance - req_margin).quantize(Decimal("0.01"))
                    locked_prof.save(update_fields=["balance"])
                    Transaction.objects.create(
                        profile=locked_prof,
                        kind=Transaction.KIND_COPY_ALLOCATE,
                        amount=-req_margin,
                        note=f"Opened {data['side'].upper()} {data['volume']} {data['symbol']} (Margin ${req_margin:.2f})",
                    )
                    ctx["profile"] = locked_prof

                if is_ajax:
                    return JsonResponse({"ok": True, "balance": str(locked_prof.balance), "margin": str(req_margin)})
                messages.success(request, f"{data['side'].title()} order for {data['volume']} lots of {data['symbol']} placed.")
            ctx["submitted"] = True
            ctx["form"] = form_cls()
        else:
            security_logger.info("Validation failed on %s: %s", slug, list(form.errors.keys()))
            if request.headers.get("X-Requested-With") == "XMLHttpRequest":
                first_err = next((str(v[0]) for v in form.errors.values() if v), "Invalid input.")
                return JsonResponse({"ok": False, "error": first_err}, status=400)
            messages.error(request, "Please fix the highlighted errors.")
            ctx["form"] = form
    elif form_cls:
        ctx["form"] = form_cls()

    return render(request, DASH[slug], ctx)


@login_required
def mark_notifications_read(request):
    if request.method != "POST":
        return JsonResponse({"ok": False}, status=405)
    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    profile.notifications.filter(is_read=False).update(is_read=True)
    if request.headers.get("X-Requested-With") == "XMLHttpRequest":
        return JsonResponse({"ok": True, "unread": 0})
    return redirect(request.META.get("HTTP_REFERER") or "dashboard")
