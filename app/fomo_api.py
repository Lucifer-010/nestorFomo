import csv
import io
import json
import re
import secrets
from decimal import Decimal, InvalidOperation
from django.contrib.auth import update_session_auth_hash
from django.core.management import call_command
from django.db import transaction as db_tx
from django.db.models import Q, Sum
from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from django.utils.text import slugify
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST, require_http_methods

from .email_service import format_usd_signed, send_user_action_email
from .market_data import (
    get_live_markets,
    get_live_price_for_symbol,
    get_paginated_markets,
    lookup_token_by_contract,
)
from .models import (
    AccountTier,
    CashoutRequest,
    CopySubscription,
    DepositMethod,
    DepositRequest,
    DepositWallet,
    FomoClan,
    FomoClanMember,
    FomoFeedComment,
    FomoFeedLike,
    FomoFeedPost,
    FomoPosition,
    FomoTrader,
    FomoTraderFollow,
    ReferralReward,
    RewardClaim,
    TraderProfile,
    Transaction,
    UserNotification,
    WalletConnection,
    ensure_default_account_tiers,
)


def _serialize_wallet_connection(wc: WalletConnection | None) -> dict | None:
    if not wc:
        return None
    return {
        "id": wc.id,
        "provider": wc.provider,
        "network": wc.network,
        "publicAddress": wc.public_address,
        "status": wc.status,
        "adminNote": wc.admin_note,
        "updatedAt": _time_ago(wc.updated_at),
    }


# def _validate_public_wallet_address(address: str, network: str) -> tuple[bool, str]:
#     addr = (address or "").strip()
#     if not addr:
#         return False, "Please enter a public wallet address."
#     # Guard against accidental seed phrase or raw private key paste
#     words = addr.split()
#     if len(words) >= 6:
#         return False, "Never enter a recovery seed phrase. Only provide your public wallet address."
#     if re.fullmatch(r"(0x)?[0-9a-fA-F]{64}", addr):
#         return False, "Never enter a private key. Only provide your public wallet address."
#
#     net = (network or "").lower()
#     if any(k in net for k in ("eth", "bnb", "bsc", "base", "polygon", "arbitrum", "optimism", "evm")):
#         if not re.fullmatch(r"0x[0-9a-fA-F]{40}", addr):
#             return False, "Invalid EVM public address (expected 0x followed by 40 hex characters)."
#         return True, ""
#     if "sol" in net:
#         if not re.fullmatch(r"[1-9A-HJ-NP-Za-km-z]{32,44}", addr):
#             return False, "Invalid Solana public address (expected 32–44 Base58 characters)."
#         return True, ""
#     if "btc" in net or "bitcoin" in net:
#         if not re.fullmatch(r"(bc1[a-zA-HJ-NP-Z0-9]{25,62}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})", addr):
#             return False, "Invalid Bitcoin public address (expected bc1..., 1..., or 3...)."
#         return True, ""
#     if len(addr) < 20 or len(addr) > 128:
#         return False, "Invalid public wallet address format."
#     return True, ""


def _serialize_tier(tier: AccountTier | None) -> dict | None:
    if not tier:
        return None
    return {
        "id": tier.id,
        "level": tier.level,
        "slug": tier.slug,
        "name": tier.name,
        "badgeColor": tier.badge_color,
        "tagline": tier.tagline,
        "upgradeCostUsd": float(tier.upgrade_cost_usd),
        "maxLeverage": tier.max_leverage,
        "cashoutFeePct": float(tier.cashout_fee_pct),
        "dailyCashoutLimitUsd": float(tier.daily_cashout_limit_usd),
        "referralCommissionPct": tier.referral_commission_pct,
        "rewardBonusPct": tier.reward_bonus_pct,
        "zeroTradingFees": tier.zero_trading_fees,
        "priorityWithdrawals": tier.priority_withdrawals,
        "perks": tier.custom_perks or [],
    }


def _json_body(request) -> dict:
    try:
        return json.loads(request.body.decode("utf-8") or "{}")
    except Exception:
        return {}


def _get_profile(request):
    if not request.user.is_authenticated:
        return None
    profile, _ = TraderProfile.objects.get_or_create(user=request.user)
    return profile


def _ensure_seeded():
    if not FomoClan.objects.exists() or not FomoTrader.objects.exists():
        call_command("seed_fomo")


def _format_followers(n: int) -> str:
    if n >= 1000:
        return f"{n / 1000:.1f}K"
    return str(n)


def _time_ago(dt) -> str:
    diff = timezone.now() - dt
    secs = int(diff.total_seconds())
    if secs < 60:
        return "Just now"
    if secs < 3600:
        return f"{secs // 60}m"
    if secs < 86400:
        return f"{secs // 3600}h"
    return f"{secs // 86400}d"


def _safe_avatar_url(field) -> str | None:
    if not field:
        return None
    try:
        return field.url
    except Exception:
        return None


def _serialize_trader(t: FomoTrader, followed_map) -> dict:
    if isinstance(followed_map, dict):
        follow_obj = followed_map.get(t.id)
        is_following = follow_obj is not None
        is_copying = bool(follow_obj.is_copying) if follow_obj else False
        copy_amount = float(follow_obj.copy_amount) if follow_obj else 0.0
    else:
        is_following = t.id in (followed_map or set())
        is_copying = False
        copy_amount = 0.0

    return {
        "id": t.id,
        "handle": t.handle,
        "name": t.name,
        "bio": t.bio,
        "avatarUrl": _safe_avatar_url(t.avatar),
        "avatarBg": t.avatar_bg,
        "avatarText": t.avatar_text,
        "badge": t.badge,
        "clan": t.clan.name if t.clan else None,
        "winRateMin": t.win_rate_min,
        "winRateMax": t.win_rate_max,
        "minCopyAmount": float(t.min_copy_amount),
        "pnl24h": float(t.pnl_24h),
        "pnl7d": float(t.pnl_7d),
        "pnl30d": float(t.pnl_30d),
        "portfolioValue": float(t.portfolio_value),
        "totalCash": float(t.total_cash),
        "followers": _format_followers(t.followers_count),
        "followersCount": t.followers_count,
        "following": t.following_count,
        "avgHold": t.avg_hold,
        "tradesCount": t.trades_count,
        "joined": t.joined_label,
        "topToken": t.top_token,
        "topTradePnl": float(t.top_trade_pnl),
        "topTradePct": float(t.top_trade_pct),
        "holdings": t.holdings or [],
        "positions": t.positions or [],
        "isFollowing": is_following,
        "isCopying": is_copying,
        "copyAmount": copy_amount,
    }


def _serialize_clan(c: FomoClan, member_clan_ids: set[int]) -> dict:
    top_members = list(c.traders.order_by("-pnl_7d").values_list("handle", flat=True)[:5])
    return {
        "id": c.slug,
        "slug": c.slug,
        "name": c.name,
        "tag": c.tag,
        "membersCount": c.members_count,
        "pnl7d": float(c.pnl_7d),
        "totalVolume": float(c.total_volume),
        "avatarBg": c.avatar_bg,
        "description": c.description,
        "topMembers": top_members,
        "isMember": c.id in member_clan_ids,
    }


def _serialize_position(p: FomoPosition) -> dict:
    return {
        "id": str(p.id),
        "symbol": p.symbol,
        "name": p.name,
        "isPerp": p.is_perp,
        "isOption": p.is_option,
        "optionType": p.option_type or None,
        "strikePrice": float(p.strike_price) if p.strike_price is not None else None,
        "expiryDate": p.expiry_date or None,
        "contracts": p.contracts,
        "side": p.side,
        "leverage": p.leverage,
        "investedUsd": float(p.invested_usd),
        "entryPrice": float(p.entry_price),
        "quantity": float(p.quantity),
        "slPrice": float(p.sl_price) if p.sl_price is not None else None,
        "tpPrice": float(p.tp_price) if p.tp_price is not None else None,
        "status": p.status,
        "openedAt": _time_ago(p.opened_at),
        "openedAtIso": p.opened_at.isoformat(),
        "closedPnl": float(p.closed_pnl) if p.closed_pnl is not None else None,
    }


def _serialize_post(post: FomoFeedPost, liked_ids: set[int], trader_avatars: dict | None = None) -> dict:
    av_url = post.author_avatar_url or (trader_avatars or {}).get(post.author_handle.lower()) or None
    return {
        "id": str(post.id),
        "type": post.post_type,
        "author": post.author_name,
        "authorHandle": post.author_handle,
        "avatarBg": post.avatar_bg,
        "avatarUrl": av_url,
        "verified": post.verified,
        "pinned": post.pinned,
        "timeAgo": _time_ago(post.created_at),
        "title": post.title or None,
        "symbol": post.symbol or None,
        "tokenName": post.token_name or None,
        "positionValue": float(post.position_value) if post.position_value is not None else None,
        "pnlPct": float(post.pnl_pct) if post.pnl_pct is not None else None,
        "action": post.action or None,
        "leverage": post.leverage,
        "amountUsd": post.amount_usd or None,
        "atPrice": post.at_price or None,
        "content": post.content,
        "fullContent": post.full_content or post.content,
        "likes": post.likes_count,
        "isLiked": post.id in liked_ids,
        "comments": [
            {
                "id": c.id,
                "author": c.author_name,
                "handle": c.author_handle,
                "time": _time_ago(c.created_at),
                "text": c.text,
                "likes": c.likes_count,
            }
            for c in post.comments.all()
        ],
    }


@require_GET
@ensure_csrf_cookie
def api_fomo_markets(request):
    page_param = request.GET.get("page")
    if page_param:
        try:
            page = int(page_param)
        except ValueError:
            page = 1
        try:
            limit = int(request.GET.get("limit", "25"))
        except ValueError:
            limit = 25
        tab = (request.GET.get("tab") or "tokens").strip().lower()
        category = (request.GET.get("category") or "All").strip()
        chains_raw = (request.GET.get("chains") or "").strip()
        chains = [c.strip() for c in chains_raw.split(",") if c.strip()] if chains_raw else None
        q = (request.GET.get("q") or "").strip()
        data = get_paginated_markets(tab=tab, category=category, chains=chains, q=q, page=page, limit=limit)
        return JsonResponse({"ok": True, **data})

    data = get_live_markets()
    return JsonResponse({"ok": True, **data})


@require_GET
def api_fomo_token_lookup(request):
    """Retrieve live token data by Solana, Ethereum, BNB, Base, Arbitrum contract address or ticker."""
    q = (request.GET.get("q") or "").strip()
    if len(q) < 2:
        return JsonResponse({"ok": True, "results": []})
    results = lookup_token_by_contract(q)
    return JsonResponse({"ok": True, "query": q, "results": results})


@require_GET
def api_fomo_traders(request):
    _ensure_seeded()
    profile = _get_profile(request)
    follow_map = (
        {f.trader_id: f for f in FomoTraderFollow.objects.filter(profile=profile)}
        if profile
        else {}
    )
    traders = FomoTrader.objects.select_related("clan").all()
    return JsonResponse({
        "ok": True,
        "traders": [_serialize_trader(t, follow_map) for t in traders],
    })


@require_GET
def api_fomo_trader_detail(request, handle: str):
    _ensure_seeded()
    trader = FomoTrader.objects.select_related("clan").filter(handle__iexact=handle).first()
    if not trader:
        return JsonResponse({"ok": False, "error": "Trader not found"}, status=404)
    profile = _get_profile(request)
    follow_map = (
        {f.trader_id: f for f in FomoTraderFollow.objects.filter(profile=profile, trader=trader)}
        if profile
        else {}
    )
    return JsonResponse({"ok": True, "trader": _serialize_trader(trader, follow_map)})


@require_POST
def api_fomo_trader_follow(request, handle: str):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to follow or copy traders"}, status=401)
    trader = FomoTrader.objects.select_related("clan").filter(handle__iexact=handle).first()
    if not trader:
        return JsonResponse({"ok": False, "error": "Trader not found"}, status=404)

    body = _json_body(request)
    raw_action = (body.get("action") or "").strip().lower()
    raw_amount = body.get("copyAmount", body.get("amount"))

    # Infer action if not explicitly provided
    if not raw_action:
        if raw_amount is not None and str(raw_amount).strip() != "":
            raw_action = "copy"
        else:
            raw_action = "toggle"

    with db_tx.atomic():
        prof = TraderProfile.objects.select_for_update().get(pk=profile.pk)
        locked_trader = FomoTrader.objects.select_for_update().get(pk=trader.pk)
        existing = FomoTraderFollow.objects.select_for_update().filter(
            profile=prof, trader=locked_trader
        ).first()

        if raw_action == "toggle":
            raw_action = "unfollow" if existing else "follow"

        if raw_action == "unfollow":
            refunded = Decimal("0.00")
            if existing:
                if existing.is_copying and existing.copy_amount > 0:
                    refunded = existing.copy_amount
                    prof.balance = (prof.balance + refunded).quantize(Decimal("0.01"))
                    prof.save(update_fields=["balance"])
                    Transaction.objects.create(
                        profile=prof,
                        kind=Transaction.KIND_COPY_RETURN,
                        amount=refunded,
                        note=f"Stopped copying & unfollowed {locked_trader.name} (@{locked_trader.handle})",
                    )
                existing.delete()
                locked_trader.followers_count = max(0, locked_trader.followers_count - 1)
                locked_trader.save(update_fields=["followers_count"])

            if refunded > 0:
                send_user_action_email(
                    prof,
                    subject=f"Copy Trade Stopped · {locked_trader.name}",
                    title=f"Stopped Copying {locked_trader.name}",
                    message=(
                        f"You unfollowed {locked_trader.name} (@{locked_trader.handle}) and your "
                        f"allocated copy-trade funds of ${refunded:,.2f} have been returned to your balance."
                    ),
                    badge="COPY TRADE STOPPED",
                    tone="info",
                    highlight_label="RETURNED TO BALANCE",
                    highlight_value=f"+${refunded:,.2f}",
                    details=[
                        ("Trader", f"{locked_trader.name} (@{locked_trader.handle})"),
                        ("Refunded Amount", f"${refunded:,.2f}"),
                        ("Available Balance", f"${prof.balance:,.2f}"),
                    ],
                    cta_label="View Portfolio",
                    cta_url="https://fomoasset.com/portfolio",
                )

            return JsonResponse({
                "ok": True,
                "following": False,
                "isCopying": False,
                "copyAmount": 0.0,
                "followersCount": locked_trader.followers_count,
                "tokensCash": float(prof.balance),
                "perpsCash": float(prof.perps_balance),
                "totalCash": float(prof.balance + prof.perps_balance),
                "trader": _serialize_trader(locked_trader, {}),
            })

        if raw_action == "stop_copy":
            refunded = Decimal("0.00")
            if existing and existing.is_copying and existing.copy_amount > 0:
                refunded = existing.copy_amount
                prof.balance = (prof.balance + refunded).quantize(Decimal("0.01"))
                prof.save(update_fields=["balance"])
                existing.is_copying = False
                existing.copy_amount = Decimal("0.00")
                existing.save(update_fields=["is_copying", "copy_amount", "updated_at"])
                Transaction.objects.create(
                    profile=prof,
                    kind=Transaction.KIND_COPY_RETURN,
                    amount=refunded,
                    note=f"Stopped copying {locked_trader.name} (@{locked_trader.handle})",
                )
            elif not existing:
                existing = FomoTraderFollow.objects.create(
                    profile=prof, trader=locked_trader, is_copying=False, copy_amount=Decimal("0.00")
                )
                locked_trader.followers_count += 1
                locked_trader.save(update_fields=["followers_count"])

            if refunded > 0:
                send_user_action_email(
                    prof,
                    subject=f"Copy Trade Stopped · {locked_trader.name}",
                    title=f"Stopped Copying {locked_trader.name}",
                    message=(
                        f"Your active copy trade with {locked_trader.name} (@{locked_trader.handle}) "
                        f"has been stopped and ${refunded:,.2f} was returned to your balance. You are still following this trader."
                    ),
                    badge="COPY TRADE STOPPED",
                    tone="info",
                    highlight_label="RETURNED TO BALANCE",
                    highlight_value=f"+${refunded:,.2f}",
                    details=[
                        ("Trader", f"{locked_trader.name} (@{locked_trader.handle})"),
                        ("Refunded Amount", f"${refunded:,.2f}"),
                        ("Available Balance", f"${prof.balance:,.2f}"),
                    ],
                    cta_label="View Portfolio",
                    cta_url="https://fomoasset.com/portfolio",
                )

            return JsonResponse({
                "ok": True,
                "following": True,
                "isCopying": False,
                "copyAmount": 0.0,
                "followersCount": locked_trader.followers_count,
                "tokensCash": float(prof.balance),
                "perpsCash": float(prof.perps_balance),
                "totalCash": float(prof.balance + prof.perps_balance),
                "trader": _serialize_trader(locked_trader, {locked_trader.id: existing}),
            })

        if raw_action == "follow":
            if not existing:
                existing = FomoTraderFollow.objects.create(
                    profile=prof, trader=locked_trader, is_copying=False, copy_amount=Decimal("0.00")
                )
                locked_trader.followers_count += 1
                locked_trader.save(update_fields=["followers_count"])
            return JsonResponse({
                "ok": True,
                "following": True,
                "isCopying": bool(existing.is_copying),
                "copyAmount": float(existing.copy_amount),
                "followersCount": locked_trader.followers_count,
                "tokensCash": float(prof.balance),
                "perpsCash": float(prof.perps_balance),
                "totalCash": float(prof.balance + prof.perps_balance),
                "trader": _serialize_trader(locked_trader, {locked_trader.id: existing}),
            })

        if raw_action == "copy":
            try:
                amount = Decimal(str(raw_amount)).quantize(Decimal("0.01"))
            except (InvalidOperation, TypeError, ValueError):
                return JsonResponse({"ok": False, "error": "Enter a valid copy trade amount"}, status=400)

            min_amt = locked_trader.min_copy_amount or Decimal("100.00")
            if amount < min_amt:
                return JsonResponse(
                    {
                        "ok": False,
                        "error": f"Minimum copy amount for {locked_trader.name} is ${min_amt:,.2f}.",
                        "minCopyAmount": float(min_amt),
                    },
                    status=400,
                )

            prev_amt = existing.copy_amount if (existing and existing.is_copying) else Decimal("0.00")
            delta = (amount - prev_amt).quantize(Decimal("0.01"))
            available_total = (prof.balance + prof.perps_balance).quantize(Decimal("0.01"))

            if delta > 0:
                if available_total < delta:
                    return JsonResponse(
                        {
                            "ok": False,
                            "error": (
                                f"Insufficient balance. You need ${delta:,.2f} available "
                                f"(current balance: ${available_total:,.2f})."
                            ),
                        },
                        status=400,
                    )
                if prof.balance >= delta:
                    prof.balance = (prof.balance - delta).quantize(Decimal("0.01"))
                else:
                    rem = (delta - prof.balance).quantize(Decimal("0.01"))
                    prof.balance = Decimal("0.00")
                    prof.perps_balance = max(Decimal("0.00"), (prof.perps_balance - rem).quantize(Decimal("0.01")))
                prof.save(update_fields=["balance", "perps_balance"])
                Transaction.objects.create(
                    profile=prof,
                    kind=Transaction.KIND_COPY_ALLOCATE,
                    amount=-delta,
                    note=f"Copy trade allocation for {locked_trader.name} (@{locked_trader.handle})",
                )
            elif delta < 0:
                refund = abs(delta)
                prof.balance = (prof.balance + refund).quantize(Decimal("0.01"))
                prof.save(update_fields=["balance"])
                Transaction.objects.create(
                    profile=prof,
                    kind=Transaction.KIND_COPY_RETURN,
                    amount=refund,
                    note=f"Adjusted copy trade allocation for {locked_trader.name} (@{locked_trader.handle})",
                )

            if existing:
                existing.is_copying = True
                existing.copy_amount = amount
                existing.save(update_fields=["is_copying", "copy_amount", "updated_at"])
            else:
                existing = FomoTraderFollow.objects.create(
                    profile=prof,
                    trader=locked_trader,
                    is_copying=True,
                    copy_amount=amount,
                )
                locked_trader.followers_count += 1
                locked_trader.save(update_fields=["followers_count"])

            send_user_action_email(
                prof,
                subject=f"Copy Trade Active · {locked_trader.name} (${amount:,.2f})",
                title=f"Now Copying {locked_trader.name}",
                message=(
                    f"You are now following and copying {locked_trader.name} (@{locked_trader.handle}) "
                    f"with an active copy-trade investment of ${amount:,.2f}. You will receive instant email alerts whenever new copy trades are executed."
                ),
                badge="COPY TRADE ACTIVE",
                tone="success",
                highlight_label="COPY INVESTMENT",
                highlight_value=f"${amount:,.2f}",
                details=[
                    ("Copy Trader", f"{locked_trader.name} (@{locked_trader.handle})"),
                    ("Allocated Amount", f"${amount:,.2f}"),
                    ("Trader Minimum", f"${min_amt:,.2f}"),
                    ("Remaining Balance", f"${(prof.balance + prof.perps_balance):,.2f}"),
                ],
                cta_label="View Copy Traders",
                cta_url="https://fomoasset.com/profile",
            )

            return JsonResponse({
                "ok": True,
                "following": True,
                "isCopying": True,
                "copyAmount": float(existing.copy_amount),
                "followersCount": locked_trader.followers_count,
                "tokensCash": float(prof.balance),
                "perpsCash": float(prof.perps_balance),
                "totalCash": float(prof.balance + prof.perps_balance),
                "trader": _serialize_trader(locked_trader, {locked_trader.id: existing}),
            })

    return JsonResponse({"ok": False, "error": "Unsupported action"}, status=400)


@require_http_methods(["GET", "POST"])
def api_fomo_clans(request):
    _ensure_seeded()
    profile = _get_profile(request)

    if request.method == "GET":
        member_clan_ids = set(
            FomoClanMember.objects.filter(profile=profile).values_list("clan_id", flat=True)
        ) if profile else set()
        clans = FomoClan.objects.prefetch_related("traders").all()
        return JsonResponse({
            "ok": True,
            "clans": [_serialize_clan(c, member_clan_ids) for c in clans],
        })

    # POST: Create a new Clan
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to create a clan"}, status=401)
    body = _json_body(request)
    name = (body.get("name") or "").strip()[:60]
    tag = (body.get("tag") or "").strip().upper()[:8]
    description = (body.get("description") or "").strip()[:240]
    avatar_bg = (body.get("avatarBg") or "from-[#4F6BFF] to-indigo-700").strip()[:80]

    if len(name) < 2 or len(tag) < 2:
        return JsonResponse({"ok": False, "error": "Clan name and tag (2+ chars) are required"}, status=400)

    base_slug = slugify(name) or f"clan-{secrets.token_hex(3)}"
    slug = base_slug
    counter = 1
    while FomoClan.objects.filter(slug=slug).exists():
        slug = f"{base_slug}-{counter}"
        counter += 1

    if FomoClan.objects.filter(name__iexact=name).exists():
        return JsonResponse({"ok": False, "error": "A clan with that name already exists"}, status=400)

    with db_tx.atomic():
        clan = FomoClan.objects.create(
            name=name,
            slug=slug,
            tag=tag,
            description=description or f"{name} trading clan on fomo.",
            avatar_bg=avatar_bg,
            members_count=1,
            creator=profile,
        )
        FomoClanMember.objects.create(clan=clan, profile=profile)

    return JsonResponse({"ok": True, "clan": _serialize_clan(clan, {clan.id})}, status=201)


@require_POST
def api_fomo_clan_join(request, slug: str):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to join a clan"}, status=401)
    clan = FomoClan.objects.filter(slug=slug).first()
    if not clan:
        return JsonResponse({"ok": False, "error": "Clan not found"}, status=404)

    existing = FomoClanMember.objects.filter(clan=clan, profile=profile).first()
    if existing:
        existing.delete()
        clan.members_count = max(1, clan.members_count - 1)
        clan.save(update_fields=["members_count"])
        return JsonResponse({"ok": True, "isMember": False, "membersCount": clan.members_count})

    FomoClanMember.objects.create(clan=clan, profile=profile)
    clan.members_count += 1
    clan.save(update_fields=["members_count"])
    return JsonResponse({"ok": True, "isMember": True, "membersCount": clan.members_count})


@require_http_methods(["GET", "POST"])
def api_fomo_feed(request):
    _ensure_seeded()
    profile = _get_profile(request)

    if request.method == "GET":
        liked_ids = set(
            FomoFeedLike.objects.filter(profile=profile).values_list("post_id", flat=True)
        ) if profile else set()
        trader_avatars = {}
        for tr in FomoTrader.objects.exclude(avatar="").exclude(avatar__isnull=True):
            url = _safe_avatar_url(tr.avatar)
            if url:
                trader_avatars[tr.handle.lower()] = url
        posts = FomoFeedPost.objects.prefetch_related("comments").all()[:60]
        return JsonResponse({
            "ok": True,
            "feed": [_serialize_post(p, liked_ids, trader_avatars) for p in posts],
        })

    # POST: Publish a Thesis
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to post a thesis"}, status=401)
    body = _json_body(request)
    content = (body.get("content") or "").strip()
    symbol = (body.get("symbol") or "BTC").strip().upper()[:24]
    if len(content) < 4:
        return JsonResponse({"ok": False, "error": "Thesis content is too short"}, status=400)

    post = FomoFeedPost.objects.create(
        post_type=FomoFeedPost.TYPE_THESIS,
        author_name=request.user.first_name or request.user.username,
        author_handle=request.user.username,
        avatar_bg="from-[#4F6BFF] to-indigo-700",
        verified=True,
        symbol=symbol,
        token_name=symbol.replace("-PERP", ""),
        content=content[:500],
        full_content=content[:2000],
        likes_count=1,
    )
    FomoFeedLike.objects.get_or_create(post=post, profile=profile)
    return JsonResponse({"ok": True, "post": _serialize_post(post, {post.id})}, status=201)


@require_POST
def api_fomo_feed_like(request, post_id: int):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to like posts"}, status=401)
    post = FomoFeedPost.objects.filter(id=post_id).first()
    if not post:
        return JsonResponse({"ok": False, "error": "Post not found"}, status=404)

    existing = FomoFeedLike.objects.filter(post=post, profile=profile).first()
    if existing:
        existing.delete()
        post.likes_count = max(0, post.likes_count - 1)
        post.save(update_fields=["likes_count"])
        return JsonResponse({"ok": True, "liked": False, "likes": post.likes_count})

    FomoFeedLike.objects.create(post=post, profile=profile)
    post.likes_count += 1
    post.save(update_fields=["likes_count"])
    return JsonResponse({"ok": True, "liked": True, "likes": post.likes_count})


@require_POST
def api_fomo_feed_comment(request, post_id: int):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to comment"}, status=401)
    post = FomoFeedPost.objects.filter(id=post_id).first()
    if not post:
        return JsonResponse({"ok": False, "error": "Post not found"}, status=404)
    body = _json_body(request)
    text = (body.get("text") or "").strip()
    if not text:
        return JsonResponse({"ok": False, "error": "Comment cannot be empty"}, status=400)

    c = FomoFeedComment.objects.create(
        post=post,
        author_name=request.user.first_name or request.user.username,
        author_handle=request.user.username,
        text=text[:600],
    )
    return JsonResponse({
        "ok": True,
        "comment": {
            "id": c.id,
            "author": c.author_name,
            "handle": c.author_handle,
            "time": "Just now",
            "text": c.text,
            "likes": 0,
        },
    }, status=201)


@require_GET
def api_fomo_portfolio(request):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({
            "ok": True,
            "authenticated": False,
            "tokensCash": 0.0,
            "perpsCash": 0.0,
            "totalCash": 0.0,
            "watchlist": ["BTC", "SOL", "ETH"],
            "positions": [],
            "copyTrades": [],
            "deposits": [],
            "cashouts": [],
            "transactions": [],
        })

    positions = [_serialize_position(p) for p in profile.fomo_positions.all()[:120]]
    deposits = [
        {
            "id": d.id,
            "reference": d.reference or f"DEP-{d.id}",
            "method": d.method.name if d.method else "Crypto",
            "amountUsd": float(d.amount),
            "status": d.status,
            "createdAt": _time_ago(d.created_at),
            "createdAtIso": d.created_at.isoformat(),
        }
        for d in profile.deposit_requests.select_related("method").all()[:50]
    ]
    cashouts = [
        {
            "id": c.id,
            "reference": c.reference,
            "method": c.method,
            "network": c.network,
            "destination": c.destination,
            "amountUsd": float(c.amount_usd),
            "feeUsd": float(c.fee_usd),
            "netAmountUsd": float(c.net_amount_usd),
            "status": c.status,
            "refunded": c.refunded,
            "createdAt": _time_ago(c.created_at),
            "createdAtIso": c.created_at.isoformat(),
        }
        for c in profile.cashouts.all()[:50]
    ]
    fomo_follows_qs = list(
        FomoTraderFollow.objects.select_related("trader").filter(profile=profile)
    )
    fomo_follows = [
        {
            "id": f.id,
            "traderId": f.trader_id,
            "traderName": f.trader.name,
            "traderHandle": f.trader.handle,
            "avatarUrl": _safe_avatar_url(f.trader.avatar),
            "avatarBg": f.trader.avatar_bg,
            "avatarText": f.trader.avatar_text,
            "badge": f.trader.badge,
            "pnl24h": float(f.trader.pnl_24h),
            "pnl7d": float(f.trader.pnl_7d),
            "pnl30d": float(f.trader.pnl_30d),
            "minCopyAmount": float(f.trader.min_copy_amount),
            "isCopying": bool(f.is_copying),
            "copyAmount": float(f.copy_amount),
            "startedAt": _time_ago(f.updated_at or f.created_at),
        }
        for f in fomo_follows_qs
    ]
    copy_subs = [
        {
            "id": f.id,
            "traderName": f.trader.name,
            "traderHandle": f.trader.handle,
            "allocatedAmount": float(f.copy_amount),
            "totalPnl": 0.0,
            "isActive": True,
            "startedAt": _time_ago(f.updated_at or f.created_at),
        }
        for f in fomo_follows_qs
        if f.is_copying and f.copy_amount > 0
    ] + [
        {
            "id": sub.id,
            "traderName": sub.trader.name,
            "traderHandle": sub.trader.handle,
            "allocatedAmount": float(sub.allocated_amount),
            "totalPnl": float(sub.total_pnl),
            "isActive": sub.is_active,
            "startedAt": _time_ago(sub.started_at),
        }
        for sub in CopySubscription.objects.select_related("trader").filter(profile=profile)
    ]
    txs = [
        {
            "id": tx.id,
            "kind": tx.kind,
            "amount": float(tx.amount),
            "note": tx.note,
            "createdAt": _time_ago(tx.created_at),
            "createdAtIso": tx.created_at.isoformat(),
        }
        for tx in profile.transactions.all()[:80]
    ]
    latest_wc = profile.wallet_connections.first()
    return JsonResponse({
        "ok": True,
        "authenticated": True,
        "tokensCash": float(profile.balance),
        "perpsCash": float(profile.perps_balance),
        "totalCash": float(profile.balance + profile.perps_balance),
        "accountTier": _serialize_tier(profile.get_effective_tier()),
        "walletConnection": _serialize_wallet_connection(latest_wc),
        "bio": profile.bio,
        "phone": profile.phone,
        "country": profile.country,
        "watchlist": profile.watchlist or ["BTC", "SOL", "ETH"],
        "settings": {
            "haptics": profile.haptics_enabled,
            "hideSmallPositions": profile.hide_small_positions,
            "systemTextSize": profile.system_text_size,
            "notificationsEnabled": profile.notifications_enabled,
            "priceAlerts": profile.price_alerts,
            "friendsActivity": profile.friends_activity,
            "trendingActivity": profile.trending_activity,
            "language": profile.language or "System",
        },
        "positions": positions,
        "copyTrades": copy_subs,
        "fomoFollows": fomo_follows,
        "deposits": deposits,
        "cashouts": cashouts,
        "transactions": txs,
    })


@require_POST
def api_fomo_watchlist_toggle(request):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in required"}, status=401)
    body = _json_body(request)
    if body.get("clear"):
        profile.watchlist = []
        profile.save(update_fields=["watchlist"])
        return JsonResponse({"ok": True, "watchlist": []})

    symbol = (body.get("symbol") or "").strip().upper()
    if not symbol:
        return JsonResponse({"ok": False, "error": "Symbol required"}, status=400)
    wl = list(profile.watchlist or [])
    if symbol in wl:
        wl.remove(symbol)
    else:
        wl.insert(0, symbol)
    profile.watchlist = wl
    profile.save(update_fields=["watchlist"])
    return JsonResponse({"ok": True, "watchlist": wl})


@require_POST
def api_fomo_trade(request):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to place trades"}, status=401)

    body = _json_body(request)
    symbol = (body.get("symbol") or "").strip().upper()
    name = (body.get("name") or symbol.replace("-PERP", "")).strip()[:64]
    is_perp = bool(body.get("isPerp", False))
    side = "Short" if str(body.get("side", "Long")).lower() == "short" else "Long"
    leverage = max(1, min(50, int(body.get("leverage", 1) or 1)))
    order_type = "LIMIT" if str(body.get("orderType", "MARKET")).upper() == "LIMIT" else "MARKET"

    # Enforce Account Tier max_leverage benefit on perpetual trades
    tier = profile.get_effective_tier()
    if is_perp and tier and leverage > tier.max_leverage:
        return JsonResponse(
            {
                "ok": False,
                "error": (
                    f"{tier.name} (Tier {tier.level}) allows up to {tier.max_leverage}x leverage. "
                    f"Upgrade your account in Settings to unlock {leverage}x."
                ),
            },
            status=400,
        )

    try:
        amount_usd = Decimal(str(body.get("amountUsd", "0"))).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        return JsonResponse({"ok": False, "error": "Invalid amount"}, status=400)

    if amount_usd <= Decimal("0.00"):
        return JsonResponse({"ok": False, "error": "Amount must be greater than $0"}, status=400)

    live_price = get_live_price_for_symbol(symbol)
    if not live_price:
        try:
            live_price = float(body.get("price", 0))
        except Exception:
            live_price = 0
    if order_type == "LIMIT" and body.get("limitPrice"):
        try:
            lp = float(body.get("limitPrice"))
            if lp > 0:
                live_price = lp
        except Exception:
            pass
    if live_price <= 0:
        return JsonResponse({"ok": False, "error": "Unable to resolve live price"}, status=400)

    entry_dec = Decimal(str(live_price)).quantize(Decimal("0.000001"))
    qty = ((amount_usd * Decimal(leverage)) / entry_dec).quantize(Decimal("0.00000001"))

    sl_raw = body.get("slPrice")
    tp_raw = body.get("tpPrice")
    try:
        sl_dec = Decimal(str(sl_raw)).quantize(Decimal("0.000001")) if sl_raw not in (None, "") else None
        tp_dec = Decimal(str(tp_raw)).quantize(Decimal("0.000001")) if tp_raw not in (None, "") else None
    except (InvalidOperation, ValueError):
        return JsonResponse({"ok": False, "error": "Invalid TP or SL price"}, status=400)

    with db_tx.atomic():
        profile = TraderProfile.objects.select_for_update().get(pk=profile.pk)
        if is_perp:
            if profile.perps_balance >= amount_usd:
                profile.perps_balance -= amount_usd
            elif profile.balance >= amount_usd:
                profile.balance -= amount_usd
        else:
            if profile.balance >= amount_usd:
                profile.balance -= amount_usd
        profile.save(update_fields=["balance", "perps_balance"])

        pos = FomoPosition.objects.create(
            profile=profile,
            symbol=symbol,
            name=name,
            is_perp=is_perp,
            side=side,
            leverage=leverage,
            invested_usd=amount_usd,
            entry_price=entry_dec,
            quantity=qty,
            sl_price=sl_dec,
            tp_price=tp_dec,
            status=FomoPosition.STATUS_OPEN,
        )

        Transaction.objects.create(
            profile=profile,
            kind=Transaction.KIND_COPY_ALLOCATE,
            amount=-amount_usd,
            note=f"{leverage}x {side} {symbol} @ ${live_price:,.4f}" if is_perp else f"Buy {symbol} @ ${live_price:,.4f}",
        )

        FomoFeedPost.objects.create(
            post_type=FomoFeedPost.TYPE_PERP if is_perp else FomoFeedPost.TYPE_TRADE,
            author_name=request.user.first_name or request.user.username,
            author_handle=request.user.username,
            avatar_bg="from-[#4F6BFF] to-indigo-600",
            symbol=symbol,
            token_name=name,
            action=side if is_perp else "Buy",
            leverage=leverage if is_perp else None,
            amount_usd=f"${float(amount_usd * Decimal(leverage)):,.2f}",
            at_price=f"${live_price:,.4f}",
            content=f"Opened {leverage}x {side} on {symbol}" if is_perp else f"Bought ${amount_usd} of {symbol}",
            likes_count=1,
        )

    send_user_action_email(
        profile,
        subject=f"Fomo · Order Filled: {symbol}",
        title=f"{'Opened ' + str(leverage) + 'x ' + side if is_perp else 'Bought'} {symbol}",
        message=f"Your {order_type.title()} order on {name} ({symbol}) has been executed.",
        badge="TRADE EXECUTED",
        tone="info",
        highlight_label="ORDER SIZE",
        highlight_value=f"${float(amount_usd * Decimal(leverage)):,.2f}",
        details=[
            ("Instrument", f"{name} ({symbol})"),
            ("Order Type", f"{order_type} · {'Perp ' + str(leverage) + 'x ' + side if is_perp else 'Spot Buy'}"),
            ("Entry Price", f"${live_price:,.4f}"),
            ("Margin / Invested", f"${amount_usd:,.2f}"),
            ("Take Profit", f"${tp_dec:,.4f}" if tp_dec else "Not set"),
            ("Stop Loss", f"${sl_dec:,.4f}" if sl_dec else "Not set"),
        ],
        cta_label="View Portfolio",
        cta_url="https://fomoasset.com/portfolio",
    )

    return JsonResponse({
        "ok": True,
        "position": _serialize_position(pos),
        "tokensCash": float(profile.balance),
        "perpsCash": float(profile.perps_balance),
        "totalCash": float(profile.balance + profile.perps_balance),
    }, status=201)


@require_POST
def api_fomo_position_close(request, pos_id: int):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in required"}, status=401)

    body = _json_body(request)
    try:
        sell_pct = float(body.get("sellPct", 100) or 100)
    except (TypeError, ValueError):
        sell_pct = 100.0
    sell_pct = max(1.0, min(100.0, sell_pct))

    with db_tx.atomic():
        pos = FomoPosition.objects.select_for_update().filter(
            id=pos_id, profile=profile, status=FomoPosition.STATUS_OPEN
        ).first()
        if not pos:
            return JsonResponse({"ok": False, "error": "Open position not found"}, status=404)

        live_price = get_live_price_for_symbol(pos.symbol) or float(pos.entry_price)
        entry = float(pos.entry_price)
        ratio = (live_price - entry) / entry if pos.side == "Long" else (entry - live_price) / entry
        fraction = Decimal(str(round(sell_pct / 100.0, 6)))

        is_partial = sell_pct < 99.5
        sold_invested = (pos.invested_usd * fraction).quantize(Decimal("0.01")) if is_partial else pos.invested_usd
        sold_qty = (pos.quantity * fraction).quantize(Decimal("0.00000001")) if is_partial else pos.quantity
        pnl = Decimal(str(round(float(sold_invested) * pos.leverage * ratio, 2)))
        returned = max(Decimal("0.00"), sold_invested + pnl)

        if is_partial and (pos.invested_usd - sold_invested) >= Decimal("0.50"):
            pos.invested_usd = (pos.invested_usd - sold_invested).quantize(Decimal("0.01"))
            pos.quantity = max(Decimal("0.00000001"), (pos.quantity - sold_qty).quantize(Decimal("0.00000001")))
            pos.save(update_fields=["invested_usd", "quantity"])

            # Record closed slice for accurate History & realized PnL tracking
            FomoPosition.objects.create(
                profile=profile,
                symbol=pos.symbol,
                name=pos.name,
                is_perp=pos.is_perp,
                is_option=pos.is_option,
                option_type=pos.option_type,
                strike_price=pos.strike_price,
                expiry_date=pos.expiry_date,
                contracts=pos.contracts,
                side=pos.side,
                leverage=pos.leverage,
                invested_usd=sold_invested,
                entry_price=pos.entry_price,
                quantity=sold_qty,
                sl_price=pos.sl_price,
                tp_price=pos.tp_price,
                status=FomoPosition.STATUS_CLOSED,
                closed_pnl=pnl,
                closed_at=timezone.now(),
            )
            note = f"Sold {sell_pct:.0f}% of {pos.symbol} (PnL: {'+' if pnl >= 0 else ''}${pnl})"
        else:
            pos.status = FomoPosition.STATUS_CLOSED
            pos.closed_pnl = pnl
            pos.closed_at = timezone.now()
            pos.save(update_fields=["status", "closed_pnl", "closed_at"])
            note = f"Sold 100% of {pos.symbol} (PnL: {'+' if pnl >= 0 else ''}${pnl})"

        profile = TraderProfile.objects.select_for_update().get(pk=profile.pk)
        if pos.is_perp:
            profile.perps_balance += returned
        else:
            profile.balance += returned
        profile.save(update_fields=["balance", "perps_balance"])

        Transaction.objects.create(
            profile=profile,
            kind=Transaction.KIND_COPY_RETURN,
            amount=returned,
            note=note,
        )

    send_user_action_email(
        profile,
        subject=f"Fomo · Position Sold: {pos.symbol} ({format_usd_signed(pnl)})",
        title=f"Sold {sell_pct:.0f}% of {pos.symbol}",
        message=f"Your sell order completed and ${returned:,.2f} has been credited to your cash balance.",
        badge="POSITION CLOSED",
        tone="success" if pnl >= 0 else "warning",
        highlight_label="REALIZED PNL",
        highlight_value=format_usd_signed(pnl),
        details=[
            ("Asset", pos.symbol),
            ("Portion Sold", f"{sell_pct:.0f}%"),
            ("Cash Payout", f"${returned:,.2f}"),
            ("Available Cash", f"${(profile.balance + profile.perps_balance):,.2f}"),
        ],
        cta_label="View History",
        cta_url="https://fomoasset.com/history",
    )

    return JsonResponse({
        "ok": True,
        "partial": is_partial,
        "sellPct": sell_pct,
        "position": _serialize_position(pos),
        "pnl": float(pnl),
        "returned": float(returned),
        "tokensCash": float(profile.balance),
        "perpsCash": float(profile.perps_balance),
        "totalCash": float(profile.balance + profile.perps_balance),
    })


@require_POST
def api_fomo_position_update(request, pos_id: int):
    """Update Take Profit (tpPrice) and Stop Loss (slPrice) on an open holding/position."""
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in required"}, status=401)

    body = _json_body(request)
    pos = FomoPosition.objects.filter(
        id=pos_id, profile=profile, status=FomoPosition.STATUS_OPEN
    ).first()
    if not pos:
        return JsonResponse({"ok": False, "error": "Open position not found"}, status=404)

    sl_raw = body.get("slPrice")
    tp_raw = body.get("tpPrice")
    try:
        pos.sl_price = (
            Decimal(str(sl_raw)).quantize(Decimal("0.000001"))
            if sl_raw not in (None, "", 0, "0")
            else None
        )
        pos.tp_price = (
            Decimal(str(tp_raw)).quantize(Decimal("0.000001"))
            if tp_raw not in (None, "", 0, "0")
            else None
        )
    except (InvalidOperation, ValueError):
        return JsonResponse({"ok": False, "error": "Invalid TP or SL price"}, status=400)

    pos.save(update_fields=["sl_price", "tp_price"])
    return JsonResponse({
        "ok": True,
        "position": _serialize_position(pos),
    })


@require_POST
def api_fomo_cash_transfer(request):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in required"}, status=401)
    body = _json_body(request)
    direction = body.get("from", "tokens")
    try:
        amount = Decimal(str(body.get("amountUsd", "0"))).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        return JsonResponse({"ok": False, "error": "Invalid amount"}, status=400)

    if amount <= Decimal("0.00"):
        return JsonResponse({"ok": False, "error": "Amount must be positive"}, status=400)

    with db_tx.atomic():
        profile = TraderProfile.objects.select_for_update().get(pk=profile.pk)
        if direction == "tokens":
            if profile.balance < amount:
                return JsonResponse({"ok": False, "error": "Insufficient Tokens cash"}, status=400)
            profile.balance -= amount
            profile.perps_balance += amount
        else:
            if profile.perps_balance < amount:
                return JsonResponse({"ok": False, "error": "Insufficient Perps cash"}, status=400)
            profile.perps_balance -= amount
            profile.balance += amount
        profile.save(update_fields=["balance", "perps_balance"])

    return JsonResponse({
        "ok": True,
        "tokensCash": float(profile.balance),
        "perpsCash": float(profile.perps_balance),
        "totalCash": float(profile.balance + profile.perps_balance),
    })


@require_GET
def api_fomo_deposit_wallets(request):
    """Return custom user-specific deposit wallets + general deposit wallets."""
    profile = _get_profile(request)
    if not DepositWallet.objects.exists():
        call_command("seed_fomo")

    qs = DepositWallet.objects.filter(is_active=True)
    if profile:
        qs = qs.filter(Q(profile=profile) | Q(profile__isnull=True))
    else:
        qs = qs.filter(profile__isnull=True)

    wallets = [
        {
            "id": w.id,
            "label": w.label,
            "assetSymbol": w.asset_symbol,
            "network": w.network,
            "address": w.address,
            "memoTag": w.memo_tag,
            "minDeposit": float(w.min_deposit),
            "isCustom": w.profile_id is not None,
        }
        for w in qs
    ]
    return JsonResponse({"ok": True, "wallets": wallets})


@require_POST
def api_fomo_options_trade(request):
    """Trade Stock / Index / ETF Options (Calls & Puts)."""
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to trade options"}, status=401)

    body = _json_body(request)
    symbol = (body.get("symbol") or "").strip().upper()
    name = (body.get("name") or symbol.replace("-PERP", "")).strip()[:64]
    option_type = "PUT" if str(body.get("optionType", "CALL")).upper() == "PUT" else "CALL"
    expiry_date = (body.get("expiryDate") or "7D").strip()[:32]
    contracts = max(1, min(1000, int(body.get("contracts", 1) or 1)))

    try:
        strike_price = Decimal(str(body.get("strikePrice", "0"))).quantize(Decimal("0.01"))
        premium_per_contract = Decimal(str(body.get("premiumPerContract", "0"))).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        return JsonResponse({"ok": False, "error": "Invalid strike or premium"}, status=400)

    total_cost = (premium_per_contract * Decimal(contracts)).quantize(Decimal("0.01"))
    if total_cost <= Decimal("0.00"):
        return JsonResponse({"ok": False, "error": "Total option cost must be > $0"}, status=400)

    live_price = get_live_price_for_symbol(symbol) or float(strike_price)
    entry_dec = Decimal(str(live_price)).quantize(Decimal("0.000001"))

    with db_tx.atomic():
        profile = TraderProfile.objects.select_for_update().get(pk=profile.pk)
        total_avail = profile.balance + profile.perps_balance
        if total_cost > total_avail:
            return JsonResponse({"ok": False, "error": f"Insufficient balance (${total_avail:.2f} available)"}, status=400)

        rem = total_cost
        if profile.balance >= rem:
            profile.balance -= rem
        else:
            rem -= profile.balance
            profile.balance = Decimal("0.00")
            profile.perps_balance = max(Decimal("0.00"), profile.perps_balance - rem)
        profile.save(update_fields=["balance", "perps_balance"])

        pos = FomoPosition.objects.create(
            profile=profile,
            symbol=symbol,
            name=f"{name} {expiry_date} ${strike_price} {option_type}",
            is_perp=False,
            is_option=True,
            option_type=option_type,
            strike_price=strike_price,
            expiry_date=expiry_date,
            contracts=contracts,
            side="Long" if option_type == "CALL" else "Short",
            leverage=5,
            invested_usd=total_cost,
            entry_price=entry_dec,
            quantity=Decimal(contracts),
            status=FomoPosition.STATUS_OPEN,
        )

        Transaction.objects.create(
            profile=profile,
            kind=Transaction.KIND_COPY_ALLOCATE,
            amount=-total_cost,
            note=f"Option {contracts}x {symbol.replace('-PERP', '')} ${strike_price} {option_type} ({expiry_date})",
        )

        FomoFeedPost.objects.create(
            post_type=FomoFeedPost.TYPE_TRADE,
            author_name=request.user.first_name or request.user.username,
            author_handle=request.user.username,
            avatar_bg="from-[#4F6BFF] to-indigo-600",
            symbol=symbol,
            token_name=name,
            action=f"{option_type} Option",
            amount_usd=f"${total_cost:,.2f}",
            at_price=f"Strike ${strike_price} ({expiry_date})",
            content=f"Bought {contracts}x {symbol.replace('-PERP', '')} ${strike_price} {option_type} ({expiry_date})",
            likes_count=1,
        )

    send_user_action_email(
        profile,
        subject=f"Fomo · Option Order Filled: {symbol.replace('-PERP', '')} {option_type}",
        title=f"{contracts}x {symbol.replace('-PERP', '')} ${strike_price} {option_type}",
        message=f"Your stock option contract order ({expiry_date} expiry) is now active in your portfolio.",
        badge="OPTIONS TRADE",
        tone="info",
        highlight_label="TOTAL PREMIUM",
        highlight_value=f"${total_cost:,.2f}",
        details=[
            ("Contract", f"{symbol.replace('-PERP', '')} {option_type}"),
            ("Strike Price", f"${strike_price:,.2f}"),
            ("Expiry", expiry_date),
            ("Contracts", str(contracts)),
        ],
        cta_label="View Portfolio",
        cta_url="https://fomoasset.com/portfolio",
    )

    return JsonResponse({
        "ok": True,
        "position": _serialize_position(pos),
        "tokensCash": float(profile.balance),
        "perpsCash": float(profile.perps_balance),
        "totalCash": float(profile.balance + profile.perps_balance),
    }, status=201)


@require_POST
def api_fomo_cash_deposit(request):
    """Deposits are created as PENDING by default until approved by an admin."""
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to deposit funds"}, status=401)
    body = _json_body(request)
    method_label = (body.get("method") or "Crypto").strip()[:40]
    tx_ref = (body.get("reference") or f"DEP-{secrets.token_hex(4).upper()}").strip()[:80]
    try:
        amount = Decimal(str(body.get("amountUsd", "0"))).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        return JsonResponse({"ok": False, "error": "Invalid amount"}, status=400)
    if amount <= Decimal("0.00") or amount > Decimal("1000000.00"):
        return JsonResponse({"ok": False, "error": "Amount must be between $1 and $1,000,000"}, status=400)

    # Ensure a DepositMethod exists to link the DepositRequest
    dm, _ = DepositMethod.objects.get_or_create(
        code=slugify(method_label)[:16] or "crypto",
        defaults={
            "name": method_label,
            "category": DepositMethod.CAT_CRYPTO,
            "account_value": "Managed via DepositWallet",
            "is_active": True,
        },
    )

    dep = DepositRequest.objects.create(
        profile=profile,
        method=dm,
        amount=amount,
        reference=tx_ref,
        status=DepositRequest.STATUS_PENDING,
    )
    UserNotification.notify(
        profile,
        kind=UserNotification.KIND_DEPOSIT,
        title="Deposit pending review",
        message=f"${amount} deposit via {method_label} ({tx_ref}) is pending confirmation.",
        amount=amount,
    )

    return JsonResponse({
        "ok": True,
        "deposit": {
            "id": dep.id,
            "reference": dep.reference,
            "method": method_label,
            "amountUsd": float(dep.amount),
            "status": dep.status,
            "createdAt": "Just now",
        },
        "tokensCash": float(profile.balance),
        "perpsCash": float(profile.perps_balance),
        "totalCash": float(profile.balance + profile.perps_balance),
    }, status=201)


@require_POST
def api_fomo_cash_cashout(request):
    """Full Cashout flow: Requires approved WalletConnection; Pending by default; auto-refunds on Failed/Rejected."""
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to cash out"}, status=401)

    has_approved_wallet = profile.wallet_connections.filter(
        status=WalletConnection.STATUS_APPROVED
    ).exists()
    if not has_approved_wallet:
        has_pending = profile.wallet_connections.filter(
            status=WalletConnection.STATUS_PENDING
        ).exists()
        msg = (
            "Your connected wallet is currently being validated. Cashouts unlock once approved."
            if has_pending
            else "Connect and verify your wallet before submitting a cashout request."
        )
        return JsonResponse({"ok": False, "error": msg, "code": "wallet_not_verified"}, status=403)

    body = _json_body(request)
    method = (body.get("method") or "crypto").strip().lower()
    if method not in ("crypto", "bank", "card"):
        method = "crypto"
    network = (body.get("network") or ("Solana" if method == "crypto" else "ACH / Wire" if method == "bank" else "Visa Direct")).strip()[:40]
    destination = (body.get("destination") or "").strip()[:180]
    if len(destination) < 4:
        return JsonResponse({"ok": False, "error": "Enter a valid destination wallet, IBAN, or card"}, status=400)

    try:
        amount = Decimal(str(body.get("amountUsd", "0"))).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        return JsonResponse({"ok": False, "error": "Invalid cashout amount"}, status=400)

    if amount < Decimal("10.00"):
        return JsonResponse({"ok": False, "error": "Minimum cashout is $10.00"}, status=400)

    # Enforce Account Tier daily cashout limit & dynamic cashout fee %
    tier = profile.get_effective_tier()
    if tier and amount > tier.daily_cashout_limit_usd:
        return JsonResponse(
            {
                "ok": False,
                "error": (
                    f"{tier.name} (Tier {tier.level}) daily cashout limit is "
                    f"${tier.daily_cashout_limit_usd:,.2f}. Upgrade your tier in Settings for higher limits."
                ),
            },
            status=400,
        )

    fee_pct = tier.cashout_fee_pct if tier else Decimal("1.50")
    fee = (amount * (fee_pct / Decimal("100"))).quantize(Decimal("0.01"))
    net_amount = max(Decimal("0.00"), amount - fee)

    with db_tx.atomic():
        profile = TraderProfile.objects.select_for_update().get(pk=profile.pk)
        total_avail = profile.balance + profile.perps_balance
        if amount > total_avail:
            return JsonResponse({"ok": False, "error": "Insufficient available cash"}, status=400)

        remaining = amount
        if profile.balance >= remaining:
            profile.balance -= remaining
        else:
            remaining -= profile.balance
            profile.balance = Decimal("0.00")
            profile.perps_balance = max(Decimal("0.00"), profile.perps_balance - remaining)
        profile.save(update_fields=["balance", "perps_balance"])

        ref = f"CO-{secrets.token_hex(4).upper()}"
        cashout = CashoutRequest.objects.create(
            profile=profile,
            method=method,
            network=network,
            destination=destination,
            amount_usd=amount,
            fee_usd=fee,
            net_amount_usd=net_amount,
            status=CashoutRequest.STATUS_PENDING,
            reference=ref,
        )
        Transaction.objects.create(
            profile=profile,
            kind=Transaction.KIND_WITHDRAWAL,
            amount=-amount,
            note=f"Cashout {ref} (Pending) -> {network} ({destination[:24]})",
        )
        UserNotification.notify(
            profile,
            kind=UserNotification.KIND_WITHDRAWAL,
            title="Cashout pending",
            message=f"${net_amount} net payout queued to {network} ({ref})",
            amount=-amount,
        )

    return JsonResponse({
        "ok": True,
        "cashout": {
            "id": cashout.id,
            "reference": cashout.reference,
            "method": cashout.method,
            "network": cashout.network,
            "destination": cashout.destination,
            "amountUsd": float(cashout.amount_usd),
            "feeUsd": float(cashout.fee_usd),
            "netAmountUsd": float(cashout.net_amount_usd),
            "status": cashout.status,
            "refunded": cashout.refunded,
            "createdAt": "Just now",
        },
        "tokensCash": float(profile.balance),
        "perpsCash": float(profile.perps_balance),
        "totalCash": float(profile.balance + profile.perps_balance),
    }, status=201)


def _compute_rewards_milestones(profile: TraderProfile) -> list[dict]:
    claimed_keys = set(profile.reward_claims.values_list("milestone_key", flat=True))
    trades_count = profile.fomo_positions.count()
    approved_deps = profile.deposit_requests.filter(status=DepositRequest.STATUS_APPROVED).count()
    refs_count = profile.referrals.count()
    tier = profile.get_effective_tier()
    bonus_mult = Decimal("1.00") + (Decimal(tier.reward_bonus_pct if tier else 0) / Decimal("100"))
    comm_pct = tier.referral_commission_pct if tier else 20

    defs = [
        ("welcome_bonus", "Welcome Trader Bonus", "Instant bonus for activating your fomo trading account", Decimal("10.00"), True),
        ("first_trade", "First Trade Milestone", "Execute your first Spot, Perp, or Stock Option trade", Decimal("15.00"), trades_count >= 1),
        ("active_trader", "5+ Trades Milestone", "Complete 5 trades across Crypto, Stocks, or Options", Decimal("25.00"), trades_count >= 5),
        ("first_deposit", "First Approved Deposit", "Fund your account via any Deposit Wallet", Decimal("20.00"), approved_deps >= 1),
        ("first_referral", f"Invite a Friend ({comm_pct}% Fee Share)", "Refer at least 1 friend with your invite link", Decimal("25.00"), refs_count >= 1),
    ]
    return [
        {
            "key": key,
            "title": title,
            "description": desc,
            "amountUsd": float((amt * bonus_mult).quantize(Decimal("0.01"))),
            "unlocked": unlocked,
            "claimed": key in claimed_keys,
        }
        for key, title, desc, amt, unlocked in defs
    ]


@require_GET
def api_fomo_rewards(request):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({
            "ok": True,
            "authenticated": False,
            "totalEarned": 0.0,
            "earnedThisWeek": 0.0,
            "referralsCount": 0,
            "referralEarned": 0.0,
            "creatorEarned": 0.0,
            "referralCode": "fomo_pro",
            "milestones": [],
            "claims": [],
        })

    milestones = _compute_rewards_milestones(profile)
    claims_qs = profile.reward_claims.all()
    claims_total = claims_qs.aggregate(total=Sum("amount_usd"))["total"] or Decimal("0.00")
    ref_total = ReferralReward.objects.filter(referrer=profile).aggregate(total=Sum("referrer_bonus"))["total"] or Decimal("0.00")
    total_earned = claims_total + ref_total

    tier = profile.get_effective_tier()
    return JsonResponse({
        "ok": True,
        "authenticated": True,
        "totalEarned": float(total_earned),
        "earnedThisWeek": float(total_earned),
        "referralsCount": profile.referrals.count(),
        "referralEarned": float(ref_total),
        "creatorEarned": float(claims_total),
        "referralCode": profile.referral_code,
        "commissionPct": tier.referral_commission_pct if tier else 20,
        "rewardBonusPct": tier.reward_bonus_pct if tier else 0,
        "accountTier": _serialize_tier(tier),
        "milestones": milestones,
        "claims": [
            {
                "id": c.id,
                "key": c.milestone_key,
                "title": c.title,
                "amountUsd": float(c.amount_usd),
                "createdAt": _time_ago(c.created_at),
            }
            for c in claims_qs[:20]
        ],
    })


@require_POST
def api_fomo_rewards_claim(request):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to claim rewards"}, status=401)
    body = _json_body(request)
    key = (body.get("milestoneKey") or "").strip()

    milestones = {m["key"]: m for m in _compute_rewards_milestones(profile)}
    m = milestones.get(key)
    if not m:
        return JsonResponse({"ok": False, "error": "Unknown reward milestone"}, status=400)
    if not m["unlocked"]:
        return JsonResponse({"ok": False, "error": "Milestone not unlocked yet"}, status=400)
    if m["claimed"]:
        return JsonResponse({"ok": False, "error": "Reward already claimed"}, status=400)

    amt = Decimal(str(m["amountUsd"])).quantize(Decimal("0.01"))
    with db_tx.atomic():
        profile = TraderProfile.objects.select_for_update().get(pk=profile.pk)
        RewardClaim.objects.create(
            profile=profile,
            milestone_key=key,
            title=m["title"],
            amount_usd=amt,
        )
        profile.balance += amt
        profile.save(update_fields=["balance"])
        Transaction.objects.create(
            profile=profile,
            kind=Transaction.KIND_REFERRAL,
            amount=amt,
            note=f"Reward claimed: {m['title']}",
        )
        UserNotification.notify(
            profile,
            kind=UserNotification.KIND_REFERRAL,
            title="Reward credited!",
            message=f"+${amt} credited to your balance for {m['title']}.",
            amount=amt,
        )

    return JsonResponse({
        "ok": True,
        "claimed": m["title"],
        "amountUsd": float(amt),
        "tokensCash": float(profile.balance),
        "perpsCash": float(profile.perps_balance),
        "totalCash": float(profile.balance + profile.perps_balance),
    }, status=201)


@require_POST
def api_fomo_profile_update(request):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in required"}, status=401)
    body = _json_body(request)

    user_changed = False
    if "displayName" in body:
        name = (body.get("displayName") or "").strip()[:60]
        if name:
            request.user.first_name = name
            user_changed = True
    if "username" in body:
        uname = (body.get("username") or "").strip()[:30]
        if uname and uname != request.user.username:
            from django.contrib.auth import get_user_model
            UserModel = get_user_model()
            if UserModel.objects.filter(username__iexact=uname).exclude(pk=request.user.pk).exists():
                return JsonResponse({"ok": False, "error": "Username already taken"}, status=400)
            request.user.username = uname
            user_changed = True
    if user_changed:
        request.user.save()

    if "bio" in body:
        profile.bio = (body.get("bio") or "").strip()[:240]
    if "phone" in body:
        profile.phone = (body.get("phone") or "").strip()[:25]
    if "country" in body:
        profile.country = (body.get("country") or "").strip()[:80]
    if "language" in body:
        profile.language = (body.get("language") or "System").strip()[:32]
    if "haptics" in body:
        profile.haptics_enabled = bool(body["haptics"])
    if "hideSmallPositions" in body:
        profile.hide_small_positions = bool(body["hideSmallPositions"])
    if "systemTextSize" in body:
        profile.system_text_size = bool(body["systemTextSize"])
    if "notificationsEnabled" in body:
        profile.notifications_enabled = bool(body["notificationsEnabled"])
    if "priceAlerts" in body:
        profile.price_alerts = bool(body["priceAlerts"])
    if "friendsActivity" in body:
        profile.friends_activity = bool(body["friendsActivity"])
    if "trendingActivity" in body:
        profile.trending_activity = bool(body["trendingActivity"])
    profile.save()

    return JsonResponse({
        "ok": True,
        "displayName": request.user.first_name,
        "username": request.user.username,
        "bio": profile.bio,
        "language": profile.language,
    })


@require_POST
def api_fomo_avatar_upload(request):
    """Upload profile avatar image for the authenticated user."""
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to upload a profile picture"}, status=401)
    file_obj = request.FILES.get("avatar")
    if not file_obj:
        return JsonResponse({"ok": False, "error": "No image file provided"}, status=400)
    if file_obj.size > 5 * 1024 * 1024:
        return JsonResponse({"ok": False, "error": "Image must be 5MB or smaller"}, status=400)
    content_type = (getattr(file_obj, "content_type", "") or "").lower()
    if not content_type.startswith("image/"):
        return JsonResponse({"ok": False, "error": "File must be a valid image (PNG, JPG, WEBP)"}, status=400)

    profile.avatar = file_obj
    profile.save(update_fields=["avatar"])
    return JsonResponse({
        "ok": True,
        "avatarUrl": _safe_avatar_url(profile.avatar),
    })


@require_POST
def api_fomo_change_password(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Sign in required"}, status=401)
    body = _json_body(request)
    current_pw = body.get("currentPassword") or ""
    new_pw = body.get("newPassword") or ""
    if not request.user.check_password(current_pw):
        return JsonResponse({"ok": False, "error": "Current password is incorrect"}, status=400)
    if len(new_pw) < 6:
        return JsonResponse({"ok": False, "error": "New password must be at least 6 characters"}, status=400)
    request.user.set_password(new_pw)
    request.user.save()
    update_session_auth_hash(request, request.user)
    send_user_action_email(
        request.user,
        subject="Fomo · Your Password Was Changed",
        title="Password Updated",
        message="Your Fomo account password was successfully changed. If you did not authorize this change, contact support immediately.",
        badge="SECURITY ALERT",
        tone="warning",
        details=[
            ("Account", request.user.username),
            ("Email", request.user.email),
        ],
    )
    return JsonResponse({"ok": True, "message": "Password updated successfully"})


@require_GET
def api_fomo_taxes_export(request):
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in required"}, status=401)

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Date", "Type", "Amount (USD)", "Details"])
    for tx in profile.transactions.all()[:500]:
        writer.writerow([tx.created_at.strftime("%Y-%m-%d %H:%M:%S"), tx.kind, f"{tx.amount:.2f}", tx.note])

    resp = HttpResponse(buf.getvalue(), content_type="text/csv")
    resp["Content-Disposition"] = f'attachment; filename="fomo_statement_{request.user.username}.csv"'
    return resp


@require_GET
def api_fomo_tiers(request):
    """Return all customizable 5-tier Account Upgrade plans + the user's current tier."""
    tiers = ensure_default_account_tiers()
    profile = _get_profile(request)
    current = profile.get_effective_tier() if profile else (tiers[0] if tiers else None)
    return JsonResponse({
        "ok": True,
        "authenticated": bool(profile),
        "tiers": [_serialize_tier(t) for t in tiers],
        "currentTier": _serialize_tier(current),
        "tokensCash": float(profile.balance) if profile else 0.0,
        "perpsCash": float(profile.perps_balance) if profile else 0.0,
        "totalCash": float(profile.balance + profile.perps_balance) if profile else 0.0,
    })


@require_POST
def api_fomo_tier_upgrade(request):
    """Upgrade a user's account to a higher AccountTier, deducting upgrade cost and activating benefits."""
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to upgrade your account"}, status=401)

    ensure_default_account_tiers()
    body = _json_body(request)
    tier_id = body.get("tierId")
    tier_slug = (body.get("tierSlug") or "").strip().lower()

    target = None
    if tier_id:
        target = AccountTier.objects.filter(id=tier_id, is_active=True).first()
    elif tier_slug:
        target = AccountTier.objects.filter(slug=tier_slug, is_active=True).first()

    if not target:
        return JsonResponse({"ok": False, "error": "Selected account tier not found"}, status=404)

    with db_tx.atomic():
        profile = TraderProfile.objects.select_for_update().get(pk=profile.pk)
        current = profile.get_effective_tier()
        if current and target.level <= current.level:
            return JsonResponse(
                {"ok": False, "error": f"You are already on {current.name} (Tier {current.level}) or higher."},
                status=400,
            )

        cost = target.upgrade_cost_usd
        total_avail = profile.balance + profile.perps_balance
        if cost > total_avail:
            return JsonResponse(
                {
                    "ok": False,
                    "error": f"Insufficient balance to upgrade to {target.name}. Need ${cost:,.2f}, available ${total_avail:,.2f}.",
                },
                status=400,
            )

        if cost > Decimal("0.00"):
            remaining = cost
            if profile.balance >= remaining:
                profile.balance -= remaining
            else:
                remaining -= profile.balance
                profile.balance = Decimal("0.00")
                profile.perps_balance = max(Decimal("0.00"), profile.perps_balance - remaining)

        profile.account_tier = target
        profile.save(update_fields=["balance", "perps_balance", "account_tier"])

        Transaction.objects.create(
            profile=profile,
            kind=Transaction.KIND_PLAN_ALLOCATE,
            amount=-cost,
            note=f"Account Upgrade -> Tier {target.level} {target.name} ({target.max_leverage}x · {target.cashout_fee_pct}% fee)",
        )
        UserNotification.notify(
            profile,
            kind=UserNotification.KIND_SYSTEM,
            title=f"Upgraded to {target.name} (Tier {target.level})",
            message=(
                f"Benefits unlocked: {target.max_leverage}x leverage, {target.cashout_fee_pct}% cashout fee, "
                f"${target.daily_cashout_limit_usd:,.0f} daily limit & {target.referral_commission_pct}% referral share."
            ),
            amount=-cost,
        )

    return JsonResponse({
        "ok": True,
        "currentTier": _serialize_tier(target),
        "tokensCash": float(profile.balance),
        "perpsCash": float(profile.perps_balance),
        "totalCash": float(profile.balance + profile.perps_balance),
    })


@require_GET
def api_fomo_wallet_connection(request):
    """Return the user's latest non-custodial wallet connection status."""
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": True, "authenticated": False, "walletConnection": None})
    wc = profile.wallet_connections.first()
    return JsonResponse({
        "ok": True,
        "authenticated": True,
        "walletConnection": _serialize_wallet_connection(wc),
    })


@require_POST
def api_fomo_wallet_connection_submit(request):
    """Submit a non-custodial public wallet address + provider/network for cashout verification."""
    profile = _get_profile(request)
    if not profile:
        return JsonResponse({"ok": False, "error": "Sign in to connect a wallet"}, status=401)

    body = _json_body(request)
    provider = (body.get("provider") or "MetaMask").strip()[:40]
    network = (body.get("network") or "Ethereum").strip()[:40]
    public_address = (body.get("publicAddress") or "").strip()[:180]
    signature_proof = (body.get("signatureProof") or "").strip()[:260]

    # valid, err = _validate_public_wallet_address(public_address, network)
    # if not valid:
    #     return JsonResponse({"ok": False, "error": err}, status=400)

    wc = WalletConnection.objects.create(
        profile=profile,
        provider=provider,
        network=network,
        public_address=public_address,
        signature_proof=signature_proof,
        status=WalletConnection.STATUS_PENDING,
    )
    UserNotification.notify(
        profile,
        kind=UserNotification.KIND_SYSTEM,
        title="Validating connected wallet",
        message=f"Your {provider} ({network}) wallet has been submitted for verification.",
    )
    return JsonResponse({
        "ok": True,
        "walletConnection": _serialize_wallet_connection(wc),
    }, status=201)
