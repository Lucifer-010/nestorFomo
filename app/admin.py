from django import forms
from django.contrib import admin, messages
from django.contrib.auth import get_user_model
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.db import transaction
from django.utils.html import format_html
from django.utils.safestring import mark_safe

admin.site.site_header = "fomo Admin Console"
admin.site.site_title = "fomo Admin"
admin.site.index_title = "Markets, Deposit Wallets, Cashouts & Social Operations"

from .models import (
    AccountTier,
    AdminManagedTrade,
    CashoutRequest,
    CopySubscription,
    CopyTrade,
    CopyTrader,
    DepositMethod,
    DepositRequest,
    DepositWallet,
    FomoClan,
    FomoFeedPost,
    FomoPosition,
    FomoTrader,
    FomoTraderFollow,
    LiveChatMessage,
    LiveChatSession,
    MiningPlan,
    MiningSubscription,
    ReferralReward,
    RewardClaim,
    TelegramSettings,
    TraderProfile,
    TradingPlan,
    TradingPlanSubscription,
    TradingPlanTrade,
    Transaction,
    UserNotification,
    WalletConnection,
    WithdrawMethod,
)
from .tasks import (
    process_copy_trading_payouts,
    process_mining_payouts,
    process_trading_plan_payouts,
    rerank_copy_traders_weekly,
    simulate_copy_traders,
)

User = get_user_model()


def _toggle_active(modeladmin, request, queryset, *, active: bool, noun: str):
    """Update is_active in bulk and trigger save() signals so caches invalidate."""
    count = queryset.update(is_active=active)
    for obj in queryset:
        obj.save()
    verb = "Enabled" if active else "Disabled"
    level = messages.SUCCESS if active else messages.WARNING
    modeladmin.message_user(request, f"{verb} {count} {noun}(s).", level)


class TraderProfileInline(admin.StackedInline):
    model = TraderProfile
    fk_name = "user"
    can_delete = False
    extra = 0
    readonly_fields = ("created_at",)


class TransactionInline(admin.TabularInline):
    model = Transaction
    extra = 0
    fields = ("kind", "amount", "note", "created_at")
    readonly_fields = ("created_at",)


class DepositRequestInline(admin.TabularInline):
    model = DepositRequest
    extra = 0
    fields = ("method", "amount", "reference", "status", "created_at")
    readonly_fields = ("created_at",)


class TradingPlanSubscriptionInline(admin.TabularInline):
    model = TradingPlanSubscription
    extra = 0
    fields = ("plan", "amount_invested", "daily_payout", "total_earned", "days_paid", "bot_active", "status", "ends_at")


class MiningSubscriptionInline(admin.TabularInline):
    model = MiningSubscription
    extra = 0
    fields = ("plan", "amount_invested", "daily_payout", "total_earned", "days_paid", "status", "ends_at")


class CopySubscriptionInline(admin.TabularInline):
    model = CopySubscription
    extra = 0
    fields = ("trader", "allocated_amount", "total_pnl", "is_active")


class ReferralGivenInline(admin.TabularInline):
    model = ReferralReward
    fk_name = "referrer"
    extra = 0
    fields = ("referee", "referrer_bonus", "referee_bonus", "created_at")
    readonly_fields = ("created_at",)


class UserNotificationInline(admin.TabularInline):
    model = UserNotification
    extra = 0
    fields = ("kind", "title", "message", "amount", "is_read", "created_at")
    readonly_fields = ("created_at",)


class TradingPlanTradeInline(admin.TabularInline):
    model = TradingPlanTrade
    extra = 1
    fields = ("symbol", "side", "profit_usd", "note", "executed_at")
    readonly_fields = ("executed_at",)


class CopyTradeInline(admin.TabularInline):
    model = CopyTrade
    extra = 1
    fields = ("symbol", "side", "pnl_pct", "opened_at")
    readonly_fields = ("opened_at",)


try:
    admin.site.unregister(User)
except admin.sites.NotRegistered:
    pass


@admin.register(User)
class CustomUserAdmin(BaseUserAdmin):
    inlines = (TraderProfileInline,)


@admin.register(TraderProfile)
class TraderProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "country", "phone", "balance", "referral_code", "referred_by", "created_at")
    list_editable = ("balance", "country", "phone")
    search_fields = ("user__email", "user__username", "user__first_name", "user__last_name", "referral_code", "country")
    list_filter = ("country",)
    readonly_fields = ("created_at",)
    inlines = (
        TransactionInline,
        DepositRequestInline,
        TradingPlanSubscriptionInline,
        MiningSubscriptionInline,
        CopySubscriptionInline,
        ReferralGivenInline,
        UserNotificationInline,
    )


@admin.register(ReferralReward)
class ReferralRewardAdmin(admin.ModelAdmin):
    list_display = ("referrer", "referee", "referrer_bonus", "referee_bonus", "created_at")
    list_editable = ("referrer_bonus", "referee_bonus")
    search_fields = ("referrer__referral_code", "referee__referral_code", "referrer__user__email", "referee__user__email")
    readonly_fields = ("created_at",)


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ("profile", "kind", "amount", "note", "created_at")
    list_editable = ("kind", "amount", "note")
    list_filter = ("kind",)
    search_fields = ("profile__referral_code", "profile__user__email", "note")
    readonly_fields = ("created_at",)


@admin.register(DepositMethod)
class DepositMethodAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "category", "is_active", "account_value", "network", "min_amount", "sort_order")
    list_editable = ("name", "is_active", "account_value", "min_amount", "sort_order")
    list_filter = ("category", "is_active")
    search_fields = ("name", "code", "account_value")
    actions = ("enable_methods", "disable_methods")

    @admin.action(description="Enable selected deposit methods")
    def enable_methods(self, request, queryset):
        _toggle_active(self, request, queryset, active=True, noun="deposit method")

    @admin.action(description="Disable selected deposit methods")
    def disable_methods(self, request, queryset):
        _toggle_active(self, request, queryset, active=False, noun="deposit method")


@admin.register(WithdrawMethod)
class WithdrawMethodAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "category", "is_active", "processing_time", "min_amount", "max_amount", "sort_order")
    list_editable = ("name", "is_active", "processing_time", "min_amount", "max_amount", "sort_order")
    list_filter = ("category", "is_active")
    search_fields = ("name", "code", "destination_label")
    actions = ("enable_methods", "disable_methods")

    @admin.action(description="Enable selected withdrawal methods")
    def enable_methods(self, request, queryset):
        _toggle_active(self, request, queryset, active=True, noun="withdrawal method")

    @admin.action(description="Disable selected withdrawal methods")
    def disable_methods(self, request, queryset):
        _toggle_active(self, request, queryset, active=False, noun="withdrawal method")


@admin.register(DepositRequest)
class DepositRequestAdmin(admin.ModelAdmin):
    list_display = ("method", "profile", "amount", "reference", "status", "created_at")
    list_filter = ("status", "method")
    list_editable = ("amount", "status")
    search_fields = ("profile__user__email", "profile__referral_code", "reference", "method__name")
    readonly_fields = ("created_at",)
    actions = ("approve_deposits", "reject_deposits")

    @admin.action(description="Approve selected deposits and credit user balances")
    def approve_deposits(self, request, queryset):
        count = 0
        with transaction.atomic():
            for req in queryset.select_for_update().filter(status=DepositRequest.STATUS_PENDING):
                req.status = DepositRequest.STATUS_APPROVED
                req.save(update_fields=["status"])
                count += 1
        self.message_user(request, f"Approved {count} pending deposit(s) and credited balances.", messages.SUCCESS)

    @admin.action(description="Reject selected pending deposits")
    def reject_deposits(self, request, queryset):
        count = queryset.filter(status=DepositRequest.STATUS_PENDING).update(status=DepositRequest.STATUS_REJECTED)
        self.message_user(request, f"Rejected {count} deposit request(s).", messages.WARNING)


@admin.register(MiningPlan)
class MiningPlanAdmin(admin.ModelAdmin):
    list_display = ("name", "asset", "hashrate", "min_deposit", "max_deposit", "daily_return_pct", "duration_days", "is_active")
    list_editable = ("asset", "hashrate", "min_deposit", "max_deposit", "daily_return_pct", "duration_days", "is_active")
    list_filter = ("asset", "is_active")
    search_fields = ("name", "asset", "hashrate")
    actions = ("activate_plans", "deactivate_plans")

    @admin.action(description="Activate selected mining plans")
    def activate_plans(self, request, queryset):
        _toggle_active(self, request, queryset, active=True, noun="mining plan")

    @admin.action(description="Deactivate selected mining plans")
    def deactivate_plans(self, request, queryset):
        _toggle_active(self, request, queryset, active=False, noun="mining plan")


@admin.register(MiningSubscription)
class MiningSubscriptionAdmin(admin.ModelAdmin):
    list_display = ("profile", "plan", "amount_invested", "daily_payout", "total_earned", "days_paid", "status", "ends_at")
    list_editable = ("daily_payout", "total_earned", "days_paid", "status")
    list_filter = ("status", "plan")
    search_fields = ("profile__user__email", "profile__referral_code", "plan__name")
    readonly_fields = ("started_at",)
    actions = ("run_mining_payouts_now",)

    @admin.action(description="Process due mining payouts now")
    def run_mining_payouts_now(self, request, queryset):
        n = process_mining_payouts(force_due=True)
        self.message_user(request, f"Processed {n} mining payout(s).", messages.SUCCESS)


class TradingPlanAdminForm(forms.ModelForm):
    class Meta:
        model = TradingPlan
        fields = "__all__"

    def clean(self):
        cleaned = super().clean()
        mn = cleaned.get("min_deposit")
        mx = cleaned.get("max_deposit")
        if mn is not None and mx is not None and mx < mn:
            self.add_error("max_deposit", "Max deposit must be greater than or equal to min deposit.")
        pmin = cleaned.get("pnl_min_pct")
        pmax = cleaned.get("pnl_max_pct")
        if (pmin is None) != (pmax is None):
            raise forms.ValidationError("Set both Min Daily P/L (%) and Max Daily P/L (%), or leave both blank to use Daily Rate (%).")
        if pmin is not None and pmax is not None and pmax < pmin:
            self.add_error("pnl_max_pct", "Max daily P/L (%) must be greater than or equal to min daily P/L (%).")
        return cleaned


@admin.register(TradingPlan)
class TradingPlanAdmin(admin.ModelAdmin):
    form = TradingPlanAdminForm
    list_display = (
        "name", "tier", "min_deposit", "max_deposit",
        "daily_return_pct", "pnl_min_pct", "pnl_max_pct", "fixed_pnl_usd",
        "duration_days", "is_active",
    )
    list_editable = (
        "tier", "min_deposit", "max_deposit",
        "daily_return_pct", "pnl_min_pct", "pnl_max_pct", "fixed_pnl_usd",
        "duration_days", "is_active",
    )
    list_filter = ("tier", "is_active")
    search_fields = ("name", "tier", "strategy")
    fieldsets = (
        ("Plan Identity", {
            "fields": ("name", "tier", "strategy", "icon_path", "is_active"),
        }),
        ("Amount Configuration", {
            "fields": ("min_deposit", "max_deposit"),
            "description": "Set min and max deposit equal for a fixed-price plan.",
        }),
        ("Rate & P/L Configuration", {
            "fields": ("daily_return_pct", "pnl_min_pct", "pnl_max_pct", "fixed_pnl_usd", "duration_days"),
            "description": "Configure the daily percentage rate, an optional P/L % range per bot cycle, and/or a fixed daily dollar P/L.",
        }),
        ("Account & Bot Details", {
            "fields": ("leverage_boost", "win_rate_target", "features"),
        }),
    )
    actions = ("activate_plans", "deactivate_plans")

    @admin.action(description="Activate selected trading plans")
    def activate_plans(self, request, queryset):
        _toggle_active(self, request, queryset, active=True, noun="trading plan")

    @admin.action(description="Deactivate selected trading plans")
    def deactivate_plans(self, request, queryset):
        _toggle_active(self, request, queryset, active=False, noun="trading plan")


@admin.register(TradingPlanSubscription)
class TradingPlanSubscriptionAdmin(admin.ModelAdmin):
    list_display = ("profile", "plan", "amount_invested", "daily_payout", "total_earned", "days_paid", "bot_active", "status", "ends_at")
    list_editable = ("daily_payout", "total_earned", "days_paid", "bot_active", "status")
    list_filter = ("status", "bot_active", "plan")
    search_fields = ("profile__user__email", "profile__referral_code", "plan__name")
    readonly_fields = ("started_at",)
    inlines = (TradingPlanTradeInline,)
    actions = ("run_bot_payouts_now",)

    @admin.action(description="Process due bot trading plan payouts now")
    def run_bot_payouts_now(self, request, queryset):
        n = process_trading_plan_payouts(force_due=True)
        self.message_user(request, f"Processed {n} trading plan bot payout(s).", messages.SUCCESS)


@admin.register(TradingPlanTrade)
class TradingPlanTradeAdmin(admin.ModelAdmin):
    list_display = ("subscription", "symbol", "side", "profit_usd", "note", "executed_at")
    list_editable = ("symbol", "side", "profit_usd")
    list_filter = ("symbol", "side")
    search_fields = ("subscription__profile__user__email", "subscription__plan__name", "symbol", "note")


@admin.register(CopyTrader)
class CopyTraderAdmin(admin.ModelAdmin):
    list_display = (
        "rank", "name", "strategy", "aum_usd", "min_allocation",
        "daily_return_pct", "win_rate", "weekly_pnl_pct", "roi_pct", "copiers_count", "risk_score", "is_active",
    )
    list_filter = ("is_active",)
    search_fields = ("name", "handle", "strategy")
    list_editable = (
        "strategy", "aum_usd", "min_allocation",
        "daily_return_pct", "win_rate", "weekly_pnl_pct", "roi_pct", "copiers_count", "risk_score", "is_active",
    )
    fieldsets = (
        ("Identity & Avatar", {
            "fields": ("rank", "name", "handle", "strategy", "avatar", "avatar_path", "is_active"),
        }),
        ("Volume, Allocation & Performance", {
            "fields": ("aum_usd", "min_allocation", "daily_return_pct", "win_rate", "weekly_pnl_pct", "roi_pct", "copiers_count", "risk_score"),
        }),
    )
    inlines = (CopyTradeInline,)
    actions = ("activate_traders", "deactivate_traders", "simulate_trades_now", "rerank_weekly_now")

    @admin.action(description="Activate selected copy traders")
    def activate_traders(self, request, queryset):
        _toggle_active(self, request, queryset, active=True, noun="copy trader")

    @admin.action(description="Deactivate selected copy traders")
    def deactivate_traders(self, request, queryset):
        _toggle_active(self, request, queryset, active=False, noun="copy trader")

    @admin.action(description="Simulate trades for 25 traders now")
    def simulate_trades_now(self, request, queryset):
        n = simulate_copy_traders(batch_size=25)
        self.message_user(request, f"Simulated new trades for {n} copy traders.", messages.SUCCESS)

    @admin.action(description="Recalculate weekly copy-trader rankings now")
    def rerank_weekly_now(self, request, queryset):
        n = rerank_copy_traders_weekly()
        self.message_user(request, f"Recalculated rankings for {n} copy traders.", messages.SUCCESS)


@admin.register(CopyTrade)
class CopyTradeAdmin(admin.ModelAdmin):
    list_display = ("trader", "symbol", "side", "pnl_pct", "opened_at")
    list_editable = ("symbol", "side", "pnl_pct")
    list_filter = ("symbol", "side")
    search_fields = ("trader__name", "symbol")


@admin.register(CopySubscription)
class CopySubscriptionAdmin(admin.ModelAdmin):
    list_display = ("profile", "trader", "allocated_amount", "total_pnl", "days_paid", "duration_days", "is_active", "ends_at", "started_at")
    list_editable = ("allocated_amount", "total_pnl", "days_paid", "duration_days", "is_active")
    list_filter = ("is_active",)
    search_fields = ("profile__user__email", "profile__referral_code", "trader__name")
    actions = ("run_copy_payouts_now",)

    @admin.action(description="Process due copy-trading daily payouts now")
    def run_copy_payouts_now(self, request, queryset):
        n = process_copy_trading_payouts(force_due=True)
        self.message_user(request, f"Processed {n} copy-trading daily payout(s).", messages.SUCCESS)


class LiveChatMessageInline(admin.TabularInline):
    model = LiveChatMessage
    extra = 0
    readonly_fields = ("sender_type", "sender_name", "body", "created_at")


@admin.register(LiveChatSession)
class LiveChatSessionAdmin(admin.ModelAdmin):
    list_display = ("id", "visitor_name", "visitor_email", "status", "unread_for_admin", "last_message_at")
    list_filter = ("status", "created_at")
    search_fields = ("visitor_name", "visitor_email", "session_key", "user__email")
    readonly_fields = ("session_key", "created_at", "last_message_at")
    inlines = (LiveChatMessageInline,)


@admin.register(TelegramSettings)
class TelegramSettingsAdmin(admin.ModelAdmin):
    list_display = ("id", "is_enabled", "chat_id", "updated_at")
    list_editable = ("is_enabled",)
    readonly_fields = ("updated_at",)
    fieldsets = (
        ("Telegram Bot Credentials", {
            "fields": ("is_enabled", "bot_token", "chat_id"),
            "description": "Receive a Telegram alert whenever an authenticated client sends a Live Chat message.",
        }),
        ("Audit", {"fields": ("updated_at",)}),
    )
    actions = ("send_test_alert",)

    @admin.action(description="Send test Telegram live-chat alert")
    def send_test_alert(self, request, queryset):
        from .telegram_notify import send_telegram_payload
        cfg = TelegramSettings.get_active()
        if cfg and cfg.is_enabled and cfg.bot_token.strip() and cfg.chat_id.strip():
            ok = send_telegram_payload(cfg.bot_token, cfg.chat_id, "Test Live Chat Alert: Telegram notifications are connected.")
            if ok:
                self.message_user(request, "Test Telegram alert sent.", messages.SUCCESS)
                return
        self.message_user(request, "Could not send test alert. Check Enabled, Bot Token, and Chat ID.", messages.WARNING)


@admin.register(UserNotification)
class UserNotificationAdmin(admin.ModelAdmin):
    list_display = ("profile", "kind", "title", "amount", "is_read", "created_at")
    list_editable = ("is_read",)
    list_filter = ("kind", "is_read")
    search_fields = ("profile__user__email", "profile__referral_code", "title", "message")
    readonly_fields = ("created_at",)


@admin.register(DepositWallet)
class DepositWalletAdmin(admin.ModelAdmin):
    list_display = ("label", "scope_badge", "asset_symbol", "network", "short_address", "min_deposit", "is_active", "created_at")
    list_editable = ("is_active",)
    list_filter = ("is_active", "asset_symbol", "network", ("profile", admin.EmptyFieldListFilter))
    search_fields = ("label", "asset_symbol", "network", "address", "memo_tag", "profile__user__email", "profile__user__username")
    list_per_page = 30
    fieldsets = (
        ("Wallet Scope", {
            "fields": ("profile", "is_active"),
            "description": "Leave Profile blank to make this a General Deposit Wallet for all users, or select a specific user for a Custom Wallet.",
        }),
        ("Wallet Details", {
            "fields": ("label", "asset_symbol", "network", "address", "memo_tag", "min_deposit"),
        }),
    )

    @admin.display(description="Scope")
    def scope_badge(self, obj):
        if obj.profile_id:
            return format_html('<span class="fomo-pill fomo-pill-green">Custom · {}</span>', obj.profile.user.username)
        return mark_safe('<span class="fomo-pill fomo-pill-blue">General · All Users</span>')

    @admin.display(description="Address")
    def short_address(self, obj):
        addr = obj.address or ""
        return f"{addr[:14]}...{addr[-8:]}" if len(addr) > 26 else addr


@admin.register(CashoutRequest)
class CashoutRequestAdmin(admin.ModelAdmin):
    list_display = ("reference", "profile", "method", "network", "amount_badge", "net_amount_usd", "status_badge", "refund_badge", "created_at")
    list_filter = ("status", "method", "network", "refunded", "created_at")
    search_fields = ("reference", "destination", "network", "admin_note", "profile__user__email", "profile__user__username", "profile__referral_code")
    date_hierarchy = "created_at"
    list_per_page = 30
    readonly_fields = ("reference", "refunded", "created_at")
    actions = ("mark_completed", "mark_processing", "mark_failed_and_refund")
    fieldsets = (
        ("Cashout Request", {
            "fields": ("reference", "profile", "status", "refunded", "admin_note"),
        }),
        ("Payout Details", {
            "fields": ("method", "network", "destination", "amount_usd", "fee_usd", "net_amount_usd", "created_at"),
        }),
    )

    @admin.display(description="Amount")
    def amount_badge(self, obj):
        return format_html('<strong style="font-family:JetBrains Mono,monospace;">${}</strong>', f"{obj.amount_usd:,.2f}")

    @admin.display(description="Status")
    def status_badge(self, obj):
        cls = {
            "completed": "fomo-pill-green",
            "pending": "fomo-pill-amber",
            "processing": "fomo-pill-blue",
            "failed": "fomo-pill-red",
            "rejected": "fomo-pill-red",
        }.get(obj.status, "fomo-pill-blue")
        return format_html('<span class="fomo-pill {}">{}</span>', cls, obj.get_status_display())

    @admin.display(description="Refund")
    def refund_badge(self, obj):
        if obj.refunded:
            return mark_safe('<span class="fomo-pill fomo-pill-green">Refunded</span>')
        return mark_safe('<span style="color:#64748b;">—</span>')

    @admin.action(description="Mark selected cashouts as Completed")
    def mark_completed(self, request, queryset):
        updated = 0
        for obj in queryset:
            if obj.status != CashoutRequest.STATUS_COMPLETED:
                obj.status = CashoutRequest.STATUS_COMPLETED
                obj.save()
                updated += 1
        self.message_user(request, f"Marked {updated} cashout(s) as completed.", messages.SUCCESS)

    @admin.action(description="Mark selected cashouts as Processing")
    def mark_processing(self, request, queryset):
        updated = queryset.filter(status=CashoutRequest.STATUS_PENDING).update(status=CashoutRequest.STATUS_PROCESSING)
        self.message_user(request, f"Moved {updated} cashout(s) to processing.", messages.INFO)

    @admin.action(description="Mark Failed & Auto-Refund balance to user")
    def mark_failed_and_refund(self, request, queryset):
        refunded = 0
        for obj in queryset:
            if not obj.refunded:
                obj.status = CashoutRequest.STATUS_FAILED
                obj.save()
                refunded += 1
        self.message_user(request, f"Marked {refunded} cashout(s) as failed and refunded balance.", messages.WARNING)


@admin.register(FomoPosition)
class FomoPositionAdmin(admin.ModelAdmin):
    list_display = ("profile", "symbol", "instrument_badge", "side", "leverage", "strike_price", "expiry_date", "invested_usd", "status_badge", "opened_at")
    list_filter = ("status", "is_perp", "is_option", "option_type", "side", "opened_at")
    search_fields = ("symbol", "name", "profile__user__email", "profile__user__username")
    date_hierarchy = "opened_at"
    list_per_page = 30

    @admin.display(description="Type")
    def instrument_badge(self, obj):
        if obj.is_option:
            return format_html('<span class="fomo-pill fomo-pill-blue">Option · {}</span>', obj.option_type or "CALL")
        if obj.is_perp:
            return format_html('<span class="fomo-pill fomo-pill-amber">Perp · {}x</span>', obj.leverage)
        return mark_safe('<span class="fomo-pill fomo-pill-green">Spot</span>')

    @admin.display(description="Status")
    def status_badge(self, obj):
        cls = "fomo-pill-green" if obj.status == "open" else "fomo-pill-blue"
        return format_html('<span class="fomo-pill {}">{}</span>', cls, obj.status.title())


@admin.register(FomoClan)
class FomoClanAdmin(admin.ModelAdmin):
    list_display = ("name", "tag", "members_count", "pnl_7d", "total_volume", "created_at")
    list_filter = ("created_at",)
    search_fields = ("name", "tag", "description")
    list_per_page = 30


@admin.register(FomoTrader)
class FomoTraderAdmin(admin.ModelAdmin):
    list_display = (
        "avatar_preview",
        "name",
        "handle",
        "clan",
        "min_copy_amount",
        "win_rate_min",
        "win_rate_max",
        "is_auto_simulated",
        "pnl_7d",
        "pnl_30d",
        "followers_count",
        "trades_count",
    )
    list_editable = ("min_copy_amount", "win_rate_min", "win_rate_max", "is_auto_simulated")
    list_filter = ("clan", "is_auto_simulated", "top_token")
    search_fields = ("name", "handle", "bio", "top_token")
    list_per_page = 30
    actions = ("run_4h_simulation_now",)
    fieldsets = (
        ("Identity & Profile Picture", {
            "fields": ("name", "handle", "bio", "avatar", "avatar_bg", "avatar_text", "badge", "clan"),
        }),
        ("Copy Trading Limits & Auto-Simulation", {
            "fields": ("min_copy_amount", "is_auto_simulated", "win_rate_min", "win_rate_max"),
            "description": "Set each trader's minimum copy-trade investment amount (USD) and 4-hour simulated win rate bounds.",
        }),
        ("Performance Metrics", {
            "fields": ("pnl_24h", "pnl_7d", "pnl_30d", "portfolio_value", "total_cash", "followers_count", "following_count", "avg_hold", "trades_count", "joined_label", "top_token", "top_trade_pnl", "top_trade_pct", "holdings", "positions"),
        }),
    )

    @admin.display(description="Pic")
    def avatar_preview(self, obj):
        if obj.avatar:
            try:
                return format_html(
                    '<img src="{}" style="width:32px;height:32px;border-radius:50%;object-fit:cover;border:1px solid rgba(255,255,255,0.2);" />',
                    obj.avatar.url,
                )
            except Exception:
                pass
        return format_html(
            '<span style="display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:#4F6BFF;color:#fff;font-size:11px;font-weight:800;">{}</span>',
            obj.avatar_text or obj.name[:2].upper(),
        )

    @admin.action(description="Simulate 4h trader activities & feed posts now")
    def run_4h_simulation_now(self, request, queryset):
        from .tasks import simulate_fomo_traders_4h
        created = simulate_fomo_traders_4h()
        self.message_user(
            request,
            f"Refreshed trader positions and published {created} new feed activities.",
            messages.SUCCESS,
        )


@admin.register(FomoTraderFollow)
class FomoTraderFollowAdmin(admin.ModelAdmin):
    list_display = ("profile", "trader", "is_copying", "copy_amount", "updated_at", "created_at")
    list_filter = ("is_copying", "trader", "created_at")
    search_fields = ("profile__user__username", "profile__user__email", "trader__name", "trader__handle")
    autocomplete_fields = ("profile", "trader")
    readonly_fields = ("created_at", "updated_at")
    list_per_page = 30


@admin.register(FomoFeedPost)
class FomoFeedPostAdmin(admin.ModelAdmin):
    list_display = ("author_name", "post_type", "symbol", "pinned", "likes_count", "created_at")
    list_editable = ("pinned",)
    list_filter = ("post_type", "pinned", "verified", "created_at")
    search_fields = ("author_name", "author_handle", "symbol", "title", "content")
    date_hierarchy = "created_at"
    list_per_page = 30


@admin.register(RewardClaim)
class RewardClaimAdmin(admin.ModelAdmin):
    list_display = ("profile", "milestone_key", "title", "amount_usd", "created_at")
    list_filter = ("milestone_key", "created_at")
    search_fields = ("profile__user__email", "profile__user__username", "title", "milestone_key")
    date_hierarchy = "created_at"


@admin.register(AdminManagedTrade)
class AdminManagedTradeAdmin(admin.ModelAdmin):
    list_display = (
        "profile",
        "copy_trader",
        "symbol",
        "trade_type",
        "side",
        "leverage",
        "invested_usd",
        "entry_price",
        "pnl_badge",
        "status_badge",
        "settled",
        "created_at",
    )
    list_filter = ("status", "settled", "trade_type", "side", "copy_trader", "created_at")
    search_fields = ("profile__user__username", "profile__user__email", "copy_trader__name", "copy_trader__handle", "symbol", "name", "admin_note")
    autocomplete_fields = ("profile", "copy_trader")
    readonly_fields = ("settled", "linked_position", "created_at", "closed_at")
    date_hierarchy = "created_at"
    actions = ("close_and_settle_trades",)
    fieldsets = (
        ("Target User, Copy Trader & Instrument", {
            "fields": ("profile", "copy_trader", "symbol", "name", "trade_type", "side", "leverage"),
            "description": "Book an open or closed trade into a user's Portfolio & History. If Copy Trader is chosen (or auto-matched to a trader they are copying), the user receives a styled Copy Trade email with the trade info and their investment amount (without mentioning administrator).",
        }),
        ("Position Sizing, Entry & TP/SL", {
            "fields": ("invested_usd", "entry_price", "tp_price", "sl_price"),
        }),
        ("PnL & Settlement", {
            "fields": ("pnl_usd", "status", "admin_note", "settled", "linked_position", "closed_at"),
            "description": "When Status is changed to Closed (or via the bulk action), PnL (USD) is automatically added to the user's balance and recorded in History.",
        }),
    )

    @admin.display(description="PnL (USD)")
    def pnl_badge(self, obj):
        cls = "fomo-pill-green" if obj.pnl_usd >= 0 else "fomo-pill-red"
        sign = "+" if obj.pnl_usd >= 0 else "-"
        return format_html('<span class="fomo-pill {}">{}${}</span>', cls, sign, f"{abs(obj.pnl_usd):,.2f}")

    @admin.display(description="Status")
    def status_badge(self, obj):
        cls = "fomo-pill-green" if obj.status == AdminManagedTrade.STATUS_OPEN else "fomo-pill-blue"
        return format_html('<span class="fomo-pill {}">{}</span>', cls, obj.get_status_display())

    @admin.action(description="Close selected trades & add PnL to user balance")
    def close_and_settle_trades(self, request, queryset):
        settled_count = 0
        for trade in queryset.filter(status=AdminManagedTrade.STATUS_OPEN):
            trade.status = AdminManagedTrade.STATUS_CLOSED
            trade.save()
            settled_count += 1
        self.message_user(
            request,
            f"Closed and settled PnL for {settled_count} trade(s) into user balances.",
            messages.SUCCESS,
        )


@admin.register(WalletConnection)
class WalletConnectionAdmin(admin.ModelAdmin):
    list_display = (
        "profile",
        "provider",
        "network",
        "short_address",
        "status_badge",
        "updated_at",
    )
    list_filter = ("status", "provider", "network", "created_at")
    search_fields = ("profile__user__username", "profile__user__email", "public_address", "provider", "network")
    autocomplete_fields = ("profile",)
    readonly_fields = ("created_at", "updated_at")
    actions = ("approve_wallets", "reject_wallets")
    fieldsets = (
        ("Wallet Owner & Provider", {
            "fields": ("profile", "provider", "network", "public_address", "signature_proof"),
            "description": "Public wallet verification submitted by the user. Approving enables Cashouts for this account.",
        }),
        ("Verification Status", {
            "fields": ("status", "admin_note", "created_at", "updated_at"),
        }),
    )

    @admin.display(description="Public Address")
    def short_address(self, obj):
        addr = obj.public_address or ""
        return f"{addr[:12]}...{addr[-6:]}" if len(addr) > 22 else addr

    @admin.display(description="Status")
    def status_badge(self, obj):
        cls = {
            "approved": "fomo-pill-green",
            "pending": "fomo-pill-amber",
            "rejected": "fomo-pill-red",
        }.get(obj.status, "fomo-pill-blue")
        return format_html('<span class="fomo-pill {}">{}</span>', cls, obj.get_status_display())

    @admin.action(description="Approve selected wallets (Enable Cashouts)")
    def approve_wallets(self, request, queryset):
        count = 0
        for wc in queryset:
            wc.status = WalletConnection.STATUS_APPROVED
            wc.save(update_fields=["status", "updated_at"])
            UserNotification.notify(
                wc.profile,
                kind=UserNotification.KIND_SYSTEM,
                title="Wallet verified — cashouts unlocked",
                message=f"Your {wc.provider} ({wc.network}) wallet has been verified. You can now submit cashout requests.",
            )
            count += 1
        self.message_user(request, f"Approved {count} wallet connection(s). Cashouts unlocked.", messages.SUCCESS)

    @admin.action(description="Reject selected wallets")
    def reject_wallets(self, request, queryset):
        count = queryset.update(status=WalletConnection.STATUS_REJECTED)
        self.message_user(request, f"Rejected {count} wallet connection(s).", messages.WARNING)


@admin.register(AccountTier)
class AccountTierAdmin(admin.ModelAdmin):
    list_display = (
        "level",
        "name",
        "upgrade_cost_usd",
        "max_leverage",
        "cashout_fee_pct",
        "daily_cashout_limit_usd",
        "referral_commission_pct",
        "reward_bonus_pct",
        "is_active",
    )
    list_editable = (
        "upgrade_cost_usd",
        "max_leverage",
        "cashout_fee_pct",
        "daily_cashout_limit_usd",
        "referral_commission_pct",
        "reward_bonus_pct",
        "is_active",
    )
    list_filter = ("is_active", "zero_trading_fees", "priority_withdrawals")
    search_fields = ("name", "slug", "tagline")
    prepopulated_fields = {"slug": ("name",)}
    ordering = ("level",)
    fieldsets = (
        ("Tier Identity", {
            "fields": ("level", "name", "slug", "badge_color", "tagline", "is_active"),
            "description": "Configure the 5-tier Account Upgrade ladder displayed in Settings -> Account Upgrade.",
        }),
        ("Pricing & Enforced Trading / Cashout Benefits", {
            "fields": (
                "upgrade_cost_usd",
                "max_leverage",
                "cashout_fee_pct",
                "daily_cashout_limit_usd",
                "referral_commission_pct",
                "reward_bonus_pct",
                "zero_trading_fees",
                "priority_withdrawals",
            ),
            "description": "All values here are enforced live in trading, cashout, and rewards APIs immediately after saving.",
        }),
        ("Custom Display Perks", {
            "fields": ("custom_perks",),
            "description": "JSON list of bullet strings shown to users on the upgrade card.",
        }),
    )


# ---------------------------------------------------------------------------
# Categorized Django Admin Dashboard with Descriptions & Instructions
# ---------------------------------------------------------------------------

ADMIN_MODEL_DESCRIPTIONS = {
    "User": "Manage user login accounts, staff/superuser permissions, and linked trader profiles.",
    "Group": "Organize staff permission groups for admin access control.",
    "TraderProfile": "Inspect & adjust user balances, account tiers, avatars, referral codes, and settings.",
    "AccountTier": "Customize the 5-tier Account Upgrade plans (cost, max leverage, cashout fee %, daily limit, reward boost).",
    "UserNotification": "Review or send in-app account notifications to users.",
    "DepositWallet": "Add general deposit wallets or assign custom user-specific deposit wallet addresses.",
    "WalletConnection": "Review & approve users' connected public wallets before enabling their cashout eligibility.",
    "DepositRequest": "Review pending deposits — approve to automatically credit user cash balances.",
    "CashoutRequest": "Process pending cashouts — marking as Failed/Rejected automatically refunds the user's balance.",
    "DepositMethod": "Configure legacy fiat/crypto deposit methods and minimum amounts.",
    "WithdrawMethod": "Configure supported withdrawal methods, networks, and limits.",
    "Transaction": "Immutable ledger of all deposits, cashouts, trade allocations, upgrades, and reward credits.",
    "FomoPosition": "Inspect all user Spot holdings, Perpetual Futures (with TP/SL), and Stock Options.",
    "AdminManagedTrade": "Book custom trades for any user with PnL & TP/SL; closing automatically adds PnL to user balance and syncs Portfolio & History.",
    "FomoFeedPost": "Moderate or pin social feed posts, market recaps, theses, and simulated trader activities.",
    "FomoTrader": "Set per-trader minimum copy amounts, upload avatars, tune 4-hour win-rate simulation, or trigger an instant refresh.",
    "FomoTraderFollow": "View and manage users' followed traders and active copy-trading allocations.",
    "FomoClan": "Manage trading clans, tags, member rosters, and weekly volume metrics.",
    "CopyTrader": "Configure legacy copy-trading leaders, win rates, and monthly ROI metrics.",
    "CopySubscription": "View active user copy-trading allocations and cumulative PnL.",
    "CopyTrade": "Audit individual simulated copy trades executed for subscribed users.",
    "TradingPlan": "Configure automated trading plan tiers, ROI rates, and durations.",
    "TradingPlanSubscription": "Monitor active user trading plan bots and payout schedules.",
    "TradingPlanTrade": "View bot trade executions attached to trading plan subscriptions.",
    "MiningPlan": "Configure cloud mining plans, hash rates, and daily yield.",
    "MiningSubscription": "Monitor user cloud mining contracts and earned payouts.",
    "ReferralReward": "Audit referrer/referee bonus payouts credited on signups.",
    "RewardClaim": "Inspect claimed trader milestone rewards and tier-boosted payouts.",
    "LiveChatSession": "Respond to live client support chat sessions.",
    "LiveChatMessage": "Review individual messages inside client support threads.",
    "TelegramSettings": "Configure Telegram bot token and chat ID for real-time admin alerts.",
}

ADMIN_CATEGORIES = [
    (
        "users_tiers",
        "Users, Accounts & 5-Tier Upgrades",
        "Manage user accounts, balances, profile avatars, notifications, and the customizable 5-tier Account Upgrade system.",
        ["User", "TraderProfile", "AccountTier", "UserNotification", "Group"],
    ),
    (
        "funding_cashouts",
        "Funding, Deposit Wallets & Cashouts",
        "Approve pending deposits, verify connected wallets for cashout eligibility, process/refund cashouts, manage deposit wallets, and audit ledger transactions.",
        ["WalletConnection", "DepositWallet", "DepositRequest", "CashoutRequest", "Transaction", "DepositMethod", "WithdrawMethod"],
    ),
    (
        "trading_social",
        "Trading Positions & Social Feed",
        "Book admin-managed trades with PnL settlement, monitor user Spot/Perp/Option holdings, and moderate the live Social Feed.",
        ["AdminManagedTrade", "FomoPosition", "FomoFeedPost"],
    ),
    (
        "copytraders_clans",
        "Copy Traders, Clans & 4-Hour Simulation",
        "Upload copytrader profile pictures, customize 70–90% win-rate simulation bounds, trigger immediate refreshes, and manage Clans.",
        ["FomoTrader", "FomoTraderFollow", "FomoClan", "CopyTrader", "CopySubscription", "CopyTrade"],
    ),
    (
        "plans_rewards",
        "Rewards, Referrals & Investment Plans",
        "Track referral bonuses, milestone reward claims, trading plans, and cloud mining subscriptions.",
        ["RewardClaim", "ReferralReward", "TradingPlan", "TradingPlanSubscription", "TradingPlanTrade", "MiningPlan", "MiningSubscription"],
    ),
    (
        "support_ops",
        "Support Chat & Operations",
        "Manage live customer support threads and real-time Telegram operational alerts.",
        ["LiveChatSession", "LiveChatMessage", "TelegramSettings"],
    ),
]

_original_get_app_list = admin.site.get_app_list


def _categorized_get_app_list(request, app_label=None):
    raw_apps = _original_get_app_list(request, app_label=app_label)
    if app_label:
        for app in raw_apps:
            for m in app.get("models", []):
                m["description"] = ADMIN_MODEL_DESCRIPTIONS.get(m.get("object_name", ""), "")
        return raw_apps

    model_map = {}
    for app in raw_apps:
        for m in app.get("models", []):
            obj_name = m.get("object_name", "")
            m["description"] = ADMIN_MODEL_DESCRIPTIONS.get(obj_name, "")
            model_map[obj_name] = m

    grouped = []
    placed = set()
    for cat_key, cat_name, cat_desc, obj_names in ADMIN_CATEGORIES:
        cat_models = []
        for obj_name in obj_names:
            if obj_name in model_map:
                cat_models.append(model_map[obj_name])
                placed.add(obj_name)
        if cat_models:
            grouped.append({
                "name": cat_name,
                "app_label": cat_key,
                "app_url": "",
                "has_module_perms": True,
                "description": cat_desc,
                "models": cat_models,
            })

    leftovers = [m for k, m in model_map.items() if k not in placed]
    if leftovers:
        grouped.append({
            "name": "Other Models",
            "app_label": "other",
            "app_url": "",
            "has_module_perms": True,
            "description": "Additional registered models.",
            "models": leftovers,
        })
    return grouped


admin.site.get_app_list = _categorized_get_app_list
