import logging
import random
from datetime import timedelta
from decimal import Decimal

from celery import shared_task
from django.db import transaction
from django.utils import timezone

from .models import (
    REFERRAL_BONUS_USD,
    CopySubscription,
    CopyTrade,
    CopyTrader,
    MiningSubscription,
    ReferralReward,
    TraderProfile,
    TradingPlanSubscription,
    TradingPlanTrade,
    Transaction,
    UserNotification,
)

logger = logging.getLogger("app")


@shared_task(bind=True, max_retries=3, default_retry_delay=5)
def award_referral_bonus(self, referrer_profile_id: int, referee_profile_id: int) -> bool:
    """Credit +$10 to both referrer and referee atomically and idempotently."""
    if referrer_profile_id == referee_profile_id:
        return False

    with transaction.atomic():
        ids = sorted([referrer_profile_id, referee_profile_id])
        locked = {
            p.id: p
            for p in TraderProfile.objects.select_for_update().filter(id__in=ids)
        }
        referrer = locked.get(referrer_profile_id)
        referee = locked.get(referee_profile_id)
        if not referrer or not referee:
            logger.warning("Referral profiles missing: %s -> %s", referrer_profile_id, referee_profile_id)
            return False

        reward, created = ReferralReward.objects.get_or_create(
            referee=referee,
            defaults={
                "referrer": referrer,
                "referrer_bonus": REFERRAL_BONUS_USD,
                "referee_bonus": REFERRAL_BONUS_USD,
            },
        )
        if not created:
            return False

        referrer.balance += REFERRAL_BONUS_USD
        referee.balance += REFERRAL_BONUS_USD
        referrer.save(update_fields=["balance"])
        referee.save(update_fields=["balance"])

        Transaction.objects.create(
            profile=referrer,
            kind=Transaction.KIND_REFERRAL,
            amount=REFERRAL_BONUS_USD,
            note=f"Referral bonus for inviting {referee.user.first_name or referee.referral_code}",
        )
        Transaction.objects.create(
            profile=referee,
            kind=Transaction.KIND_REFERRAL,
            amount=REFERRAL_BONUS_USD,
            note=f"Welcome referral bonus (code {referrer.referral_code})",
        )
        UserNotification.notify(
            referrer,
            kind=UserNotification.KIND_REFERRAL,
            title="Referral bonus credited",
            message=f"+${REFERRAL_BONUS_USD} earned from inviting {referee.user.first_name or referee.referral_code}.",
            amount=REFERRAL_BONUS_USD,
            url="/referrals/",
        )
        UserNotification.notify(
            referee,
            kind=UserNotification.KIND_REFERRAL,
            title="Welcome referral bonus",
            message=f"+${REFERRAL_BONUS_USD} credited using referral code {referrer.referral_code}.",
            amount=REFERRAL_BONUS_USD,
            url="/referrals/",
        )
        logger.info("Awarded +$10 referral bonus: %s -> %s", referrer.referral_code, referee.referral_code)
        return True


@shared_task
def process_mining_payouts(force_due: bool = False) -> int:
    """Credit daily mining payouts to active mining subscriptions via Celery."""
    now = timezone.now()
    cutoff = now - timedelta(hours=24)
    paid_count = 0

    subs = MiningSubscription.objects.select_related("plan", "profile").filter(
        status=MiningSubscription.STATUS_ACTIVE
    )
    for sub in subs:
        if not force_due and sub.last_payout_at and sub.last_payout_at > cutoff:
            continue
        with transaction.atomic():
            locked_sub = MiningSubscription.objects.select_for_update().get(id=sub.id)
            if locked_sub.status != MiningSubscription.STATUS_ACTIVE:
                continue
            profile = TraderProfile.objects.select_for_update().get(id=locked_sub.profile_id)
            payout = locked_sub.daily_payout
            profile.balance += payout
            profile.save(update_fields=["balance"])

            locked_sub.total_earned += payout
            locked_sub.days_paid += 1
            locked_sub.last_payout_at = now
            if locked_sub.days_paid >= locked_sub.plan.duration_days or now >= locked_sub.ends_at:
                locked_sub.status = MiningSubscription.STATUS_COMPLETED
            locked_sub.save(update_fields=["total_earned", "days_paid", "last_payout_at", "status"])

            Transaction.objects.create(
                profile=profile,
                kind=Transaction.KIND_MINING,
                amount=payout,
                note=f"{locked_sub.plan.name} ({locked_sub.plan.asset}) day {locked_sub.days_paid}/{locked_sub.plan.duration_days}",
            )
            UserNotification.notify(
                profile,
                kind=UserNotification.KIND_MINING_PAYOUT,
                title=f"Mining payout · {locked_sub.plan.name}",
                message=f"+${payout:.2f} credited (Day {locked_sub.days_paid}/{locked_sub.plan.duration_days}).",
                amount=payout,
                url="/mining/",
            )
            paid_count += 1

    if paid_count:
        logger.info("Processed %d mining payout(s)", paid_count)
    return paid_count


@shared_task(bind=True, max_retries=3, default_retry_delay=5)
def activate_trading_plan_bot(self, subscription_id: int) -> bool:
    """Initialize a newly purchased trading plan bot asynchronously via Celery."""
    with transaction.atomic():
        sub = (
            TradingPlanSubscription.objects.select_for_update()
            .select_related("plan", "profile")
            .filter(id=subscription_id)
            .first()
        )
        if not sub or sub.status != TradingPlanSubscription.STATUS_ACTIVE or sub.bot_active:
            return False

        sub.bot_active = True
        sub.save(update_fields=["bot_active"])
        bot_symbols = ["EUR/USD", "BTC/USD", "XAU/USD", "NVDA", "AAPL", "SOL/USD"]
        TradingPlanTrade.objects.create(
            subscription=sub,
            symbol=random.choice(bot_symbols),
            side="buy",
            profit_usd=Decimal("0.00"),
            note=f"{sub.plan.name} bot activated ({sub.plan.strategy})",
        )
        logger.info("Activated trading plan bot subscription #%s (%s)", sub.id, sub.plan.name)
        return True


@shared_task
def process_trading_plan_payouts(force_due: bool = False) -> int:
    """Execute automated bot trade cycles and credit daily profits via Celery."""
    now = timezone.now()
    cutoff = now - timedelta(hours=24)
    paid_count = 0
    bot_symbols = ["EUR/USD", "GBP/USD", "XAU/USD", "BTC/USD", "ETH/USD", "NAS100", "NVDA", "AAPL"]

    subs = TradingPlanSubscription.objects.select_related("plan", "profile").filter(
        status=TradingPlanSubscription.STATUS_ACTIVE
    )
    for sub in subs:
        if not force_due and sub.last_payout_at and sub.last_payout_at > cutoff:
            continue
        with transaction.atomic():
            locked_sub = TradingPlanSubscription.objects.select_for_update().select_related("plan").get(id=sub.id)
            if locked_sub.status != TradingPlanSubscription.STATUS_ACTIVE:
                continue
            profile = TraderProfile.objects.select_for_update().get(id=locked_sub.profile_id)
            plan = locked_sub.plan
            if plan.pnl_min_pct is not None and plan.pnl_max_pct is not None:
                pct, payout = plan.compute_cycle_payout(locked_sub.amount_invested)
            else:
                pct = plan.daily_return_pct
                payout = locked_sub.daily_payout

            profile.balance = max(Decimal("0.00"), (profile.balance + payout).quantize(Decimal("0.01")))
            profile.save(update_fields=["balance"])

            locked_sub.bot_active = True
            locked_sub.total_earned = (locked_sub.total_earned + payout).quantize(Decimal("0.01"))
            locked_sub.days_paid += 1
            locked_sub.last_payout_at = now
            if locked_sub.days_paid >= plan.duration_days:
                locked_sub.status = TradingPlanSubscription.STATUS_COMPLETED
            locked_sub.save(update_fields=["bot_active", "total_earned", "days_paid", "last_payout_at", "status"])

            sym = random.choice(bot_symbols)
            side = random.choice(["buy", "sell"])
            TradingPlanTrade.objects.create(
                subscription=locked_sub,
                symbol=sym,
                side=side,
                profit_usd=payout,
                note=f"Day {locked_sub.days_paid}/{plan.duration_days} bot P/L ({pct}%)",
            )
            Transaction.objects.create(
                profile=profile,
                kind=Transaction.KIND_TRADING_PLAN,
                amount=payout,
                note=f"{plan.name} bot payout day {locked_sub.days_paid}/{plan.duration_days} ({pct}%)",
            )
            UserNotification.notify(
                profile,
                kind=UserNotification.KIND_BOT_PAYOUT,
                title=f"Trade bot payout · {plan.name}",
                message=f"+${payout:.2f} from {side} {sym} ({pct}%).",
                amount=payout,
                url="/traderoom/",
            )
            paid_count += 1

    if paid_count:
        logger.info("Processed %d trading plan bot payout(s)", paid_count)
    return paid_count


@shared_task
def simulate_copy_traders(batch_size: int = 25) -> int:
    """Simulate trades for copy traders, fluctuate their stats/volumes, and rerank."""
    traders = list(CopyTrader.objects.filter(is_active=True))
    if not traders:
        return 0

    sample = random.sample(traders, min(batch_size, len(traders)))
    symbols = ["EUR/USD", "XAU/USD", "BTC/USD", "NAS100", "GBP/USD", "ETH/USD", "SOL/USD"]
    updated = 0

    for trader in sample:
        delta = Decimal(str(round(random.uniform(-1.8, 3.2), 2)))
        rate_shift = Decimal(str(round(random.uniform(-0.35, 0.45), 2)))
        vol_shift = Decimal(str(round(random.uniform(-8000, 24000), 2)))
        side = random.choice(["buy", "sell"])
        sym = random.choice(symbols)
        CopyTrade.objects.create(trader=trader, symbol=sym, side=side, pnl_pct=delta)

        trader.weekly_pnl_pct = max(
            Decimal("-999.00"),
            min(Decimal("9999.00"), (trader.weekly_pnl_pct + delta).quantize(Decimal("0.01"))),
        )
        trader.roi_pct = max(
            Decimal("-999.00"),
            min(Decimal("99999.00"), (trader.roi_pct + delta).quantize(Decimal("0.01"))),
        )
        trader.daily_return_pct = max(
            Decimal("0.50"),
            min(Decimal("25.00"), (trader.daily_return_pct + rate_shift).quantize(Decimal("0.01"))),
        )
        trader.aum_usd = max(
            Decimal("10000.00"),
            min(Decimal("9999999999.99"), (trader.aum_usd + vol_shift).quantize(Decimal("0.01"))),
        )
        if delta > 0:
            trader.win_rate = min(Decimal("96.00"), trader.win_rate + Decimal("0.10"))
            trader.copiers_count += random.randint(0, 3)
        else:
            trader.win_rate = max(Decimal("45.00"), trader.win_rate - Decimal("0.10"))
        trader.save(
            update_fields=[
                "weekly_pnl_pct", "roi_pct", "daily_return_pct",
                "aum_usd", "win_rate", "copiers_count",
            ]
        )
        updated += 1

    rerank_copy_traders_weekly()
    logger.info("Simulated trades for %d copy traders", updated)
    return updated


@shared_task
def process_copy_trading_payouts(force_due: bool = False) -> int:
    """Credit daily (24h) copy-trading percentage returns and expire after 6 months (180d)."""
    now = timezone.now()
    cutoff = now - timedelta(hours=24)
    paid_count = 0

    subs = CopySubscription.objects.select_related("trader", "profile").filter(is_active=True)
    for sub in subs:
        if not force_due and sub.last_payout_at and sub.last_payout_at > cutoff:
            continue
        with transaction.atomic():
            locked_sub = CopySubscription.objects.select_for_update().select_related("trader").get(id=sub.id)
            if not locked_sub.is_active:
                continue
            profile = TraderProfile.objects.select_for_update().get(id=locked_sub.profile_id)
            trader = CopyTrader.objects.select_for_update().get(id=locked_sub.trader_id)

            # Check if 6-month term already expired before this cycle
            if (locked_sub.ends_at and now >= locked_sub.ends_at) or locked_sub.days_paid >= locked_sub.duration_days:
                returned = locked_sub.allocated_amount
                profile.balance = (profile.balance + returned).quantize(Decimal("0.01"))
                profile.save(update_fields=["balance"])
                locked_sub.is_active = False
                locked_sub.allocated_amount = Decimal("0.00")
                locked_sub.save(update_fields=["is_active", "allocated_amount"])
                trader.copiers_count = max(0, trader.copiers_count - 1)
                trader.save(update_fields=["copiers_count"])
                Transaction.objects.create(
                    profile=profile,
                    kind=Transaction.KIND_COPY_RETURN,
                    amount=returned,
                    note=f"6-month copy trading term completed ({trader.name})",
                )
                UserNotification.notify(
                    profile,
                    kind=UserNotification.KIND_COPY_PNL,
                    title=f"Copy trading expired · {trader.name}",
                    message=f"6-month term ended. ${returned:.2f} principal returned.",
                    amount=returned,
                    url="/copy-trading/",
                )
                continue

            payout = (locked_sub.allocated_amount * trader.daily_return_pct / Decimal("100")).quantize(Decimal("0.01"))
            profile.balance = (profile.balance + payout).quantize(Decimal("0.01"))
            profile.save(update_fields=["balance"])

            locked_sub.total_pnl = (locked_sub.total_pnl + payout).quantize(Decimal("0.01"))
            locked_sub.days_paid += 1
            locked_sub.last_payout_at = now
            Transaction.objects.create(
                profile=profile,
                kind=Transaction.KIND_COPY_PNL,
                amount=payout,
                note=f"{trader.name} daily copy return ({trader.daily_return_pct}% on ${locked_sub.allocated_amount:.2f})",
            )
            UserNotification.notify(
                profile,
                kind=UserNotification.KIND_COPY_PNL,
                title=f"Copy trade payout · {trader.name}",
                message=f"+${payout:.2f} ({trader.daily_return_pct}% daily on ${locked_sub.allocated_amount:.2f}).",
                amount=payout,
                url="/copy-trading/",
            )

            # Expire cleanly if final day of 6-month term was just paid
            if locked_sub.days_paid >= locked_sub.duration_days or (locked_sub.ends_at and now >= locked_sub.ends_at):
                returned = locked_sub.allocated_amount
                profile.balance = (profile.balance + returned).quantize(Decimal("0.01"))
                profile.save(update_fields=["balance"])
                locked_sub.is_active = False
                locked_sub.allocated_amount = Decimal("0.00")
                trader.copiers_count = max(0, trader.copiers_count - 1)
                trader.save(update_fields=["copiers_count"])
                Transaction.objects.create(
                    profile=profile,
                    kind=Transaction.KIND_COPY_RETURN,
                    amount=returned,
                    note=f"6-month copy trading term completed ({trader.name})",
                )
            locked_sub.save(update_fields=["total_pnl", "days_paid", "last_payout_at", "is_active", "allocated_amount"])
            paid_count += 1

    if paid_count:
        logger.info("Processed %d copy-trading payout(s)", paid_count)
    return paid_count


@shared_task
def rerank_copy_traders_weekly() -> int:
    """Recompute weekly rankings (1..N) based on weekly P/L and ROI."""
    traders = list(CopyTrader.objects.filter(is_active=True).order_by("-weekly_pnl_pct", "-roi_pct", "id"))
    for idx, trader in enumerate(traders, start=1):
        if trader.rank != idx:
            trader.rank = idx
            trader.save(update_fields=["rank"])
    logger.info("Reranked %d copy traders", len(traders))
    return len(traders)


@shared_task
def simulate_fomo_traders_4h() -> int:
    """
    Periodic 4-hour simulation engine for FomoTraders:
    - Refreshes trader open/closed positions with realistic wins & losses
    - Uses each trader's customizable win_rate_min..win_rate_max (default 70-90% wins, 10-30% losses)
    - Publishes fresh trade/perp/position activities into FomoFeedPost
    - Prunes stale simulated feed posts to keep the feed lively and crisp
    """
    from .market_data import get_live_markets
    from .models import FomoFeedPost, FomoTrader

    traders = list(FomoTrader.objects.filter(is_auto_simulated=True))
    if not traders:
        return 0

    markets = get_live_markets()
    asset_pool = markets["tokens"][:25] + markets["perps"][:35]
    if not asset_pool:
        return 0

    win_notes = [
        "Clean breakout entry — scaled out into strength.",
        "Orderflow confirmation held, riding momentum.",
        "Caught the liquidity sweep and rotated size.",
        "Thesis played out cleanly on volume expansion.",
        "Locked profit on target hit, keeping runner open.",
    ]
    loss_notes = [
        "Stopped out cleanly on volatility wick — protecting capital.",
        "Invalidated support level, cut risk fast.",
        "Took a small loss on false breakout, waiting for retest.",
        "Tight SL hit during macro chop, moving to next setup.",
    ]

    posts_created = 0
    for trader in traders:
        lo = max(10, min(98, int(trader.win_rate_min or 70)))
        hi = max(lo, min(99, int(trader.win_rate_max or 90)))
        target_win_prob = random.uniform(lo, hi) / 100.0

        # Generate 2-3 fresh positions per trader (mix of open & closed, wins & realistic losses)
        new_positions = []
        generated_records = []
        delta_pnl_usd = Decimal("0.00")
        best_pos = None

        num_trades = random.randint(2, 3)
        chosen_assets = random.sample(asset_pool, k=min(num_trades, len(asset_pool)))

        for idx, asset in enumerate(chosen_assets):
            is_win = random.random() < target_win_prob
            is_perp = bool(asset.get("isPerp", False))
            side = random.choice(["Long", "Short"]) if is_perp else "Long"
            leverage = random.choice([5, 10, 20, 25]) if is_perp else 1
            size_usd = round(random.uniform(2500.0, 48000.0), 2)

            if is_win:
                pnl_pct = round(random.uniform(6.5, 88.0), 2)
            else:
                pnl_pct = -round(random.uniform(3.2, 24.5), 2)

            pnl_usd = round(size_usd * (pnl_pct / 100.0), 2)
            delta_pnl_usd += Decimal(str(pnl_usd))
            status = "open" if idx < 2 else "closed"
            price = float(asset.get("price") or 100.0)
            entry_px = price / (1.0 + (pnl_pct / (100.0 * max(1, leverage)))) if pnl_pct > -95 else price

            pos_obj = {
                "symbol": asset["symbol"],
                "name": asset["name"],
                "amount": f"${size_usd:,.0f}",
                "value": round(max(100.0, size_usd + pnl_usd), 2),
                "pnlPct": pnl_pct,
                "avgEntry": f"${entry_px:,.4f}" if entry_px < 10 else f"${entry_px:,.2f}",
                "status": status,
                "isPerp": is_perp,
                "leverage": leverage,
                "side": side,
            }
            new_positions.append(pos_obj)
            rec = (pnl_usd, pnl_pct, asset, size_usd, is_perp, side, leverage, is_win, price)
            generated_records.append(rec)
            if best_pos is None or pnl_usd > best_pos[0]:
                best_pos = rec

        # Merge newest positions with previous history (keep latest 6)
        prev_positions = list(trader.positions or [])
        trader.positions = (new_positions + prev_positions)[:6]
        trader.holdings = list(dict.fromkeys([p["symbol"] for p in trader.positions]))[:5]
        trader.trades_count += num_trades
        trader.pnl_24h = (trader.pnl_24h * Decimal("0.65") + delta_pnl_usd).quantize(Decimal("0.01"))
        trader.pnl_7d = (trader.pnl_7d + delta_pnl_usd).quantize(Decimal("0.01"))
        trader.pnl_30d = (trader.pnl_30d + delta_pnl_usd).quantize(Decimal("0.01"))
        trader.portfolio_value = max(
            Decimal("5000.00"),
            (trader.portfolio_value + delta_pnl_usd).quantize(Decimal("0.01")),
        )
        if best_pos and best_pos[0] > 0:
            trader.top_token = best_pos[2]["symbol"]
            trader.top_trade_pnl = Decimal(str(round(best_pos[0], 2)))
            trader.top_trade_pct = Decimal(str(round(best_pos[1], 2)))
        trader.save()

        # Publish ~65% of traders' latest activity into the live social feed (preserving 70-90% win / 10-30% loss mix)
        if generated_records and random.random() < 0.65:
            pnl_usd, pnl_pct, asset, size_usd, is_perp, side, leverage, is_win, price = random.choice(generated_records)
            avatar_url = ""
            if trader.avatar:
                try:
                    avatar_url = trader.avatar.url
                except Exception:
                    avatar_url = ""

            note = random.choice(win_notes if is_win else loss_notes)
            sign = "+" if pnl_usd >= 0 else "-"
            FomoFeedPost.objects.create(
                post_type=FomoFeedPost.TYPE_PERP if is_perp else FomoFeedPost.TYPE_TRADE,
                author_name=trader.name,
                author_handle=trader.handle,
                avatar_bg=trader.avatar_bg,
                author_avatar_url=avatar_url,
                verified=True,
                symbol=asset["symbol"],
                token_name=asset["name"],
                position_value=Decimal(str(round(max(100.0, size_usd + pnl_usd), 2))),
                pnl_pct=Decimal(str(pnl_pct)),
                action=side if is_perp else ("Buy" if is_win else "Sell"),
                leverage=leverage if is_perp else None,
                amount_usd=f"${size_usd:,.0f}",
                at_price=f"${price:,.4f}" if price < 10 else f"${price:,.2f}",
                content=f"{note} ({sign}${abs(pnl_usd):,.2f} · {'+' if pnl_pct >= 0 else ''}{pnl_pct:.1f}%)",
                likes_count=random.randint(3, 64),
            )
            posts_created += 1

    # Keep feed fresh: retain pinned posts + newest 55 unpinned posts
    stale_ids = list(
        FomoFeedPost.objects.filter(pinned=False).order_by("-created_at").values_list("id", flat=True)[55:]
    )
    if stale_ids:
        FomoFeedPost.objects.filter(id__in=stale_ids).delete()

    logger.info("Simulated 4h FomoTrader activity for %d traders (%d new feed posts)", len(traders), posts_created)
    return posts_created
