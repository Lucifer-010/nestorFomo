import random
import secrets
import string
from decimal import Decimal

from django.conf import settings
from django.db import models

REFERRAL_BONUS_USD = Decimal("10.00")


def generate_referral_code(length: int = 8) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length))


class AccountTier(models.Model):
    """Customizable 5-tier account upgrade system with live enforced trading & cashout benefits."""

    level = models.PositiveSmallIntegerField(unique=True, help_text="Tier order from 1 (Starter) to 5 (Diamond).")
    slug = models.SlugField(max_length=32, unique=True)
    name = models.CharField(max_length=48)
    badge_color = models.CharField(
        max_length=64,
        default="from-slate-500 to-slate-700",
        help_text="Tailwind gradient or hex color used for tier badges.",
    )
    tagline = models.CharField(max_length=160, blank=True)
    upgrade_cost_usd = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00"),
        help_text="One-time USD upgrade cost deducted from the user's cash balance.",
    )
    max_leverage = models.PositiveSmallIntegerField(
        default=10,
        help_text="Maximum leverage allowed on Perpetual Futures (enforced live in trade API).",
    )
    cashout_fee_pct = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal("1.50"),
        help_text="Cashout fee percentage applied on withdrawals (0.00 = zero fee).",
    )
    daily_cashout_limit_usd = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("5000.00"),
        help_text="Maximum USD cashout allowed per request / day.",
    )
    referral_commission_pct = models.PositiveSmallIntegerField(
        default=20,
        help_text="Referral fee-share percentage displayed & credited on rewards.",
    )
    reward_bonus_pct = models.PositiveSmallIntegerField(
        default=0,
        help_text="Extra percentage boost applied when claiming reward milestones (e.g. 20 = +20%).",
    )
    zero_trading_fees = models.BooleanField(default=False)
    priority_withdrawals = models.BooleanField(default=False)
    custom_perks = models.JSONField(
        default=list,
        blank=True,
        help_text="JSON list of extra benefit bullets shown in Settings -> Account Upgrade.",
    )
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["level"]
        verbose_name = "Account Tier (Upgrade Plan)"
        verbose_name_plural = "Account Tiers (5-Tier Upgrades)"

    def __str__(self) -> str:
        return f"Tier {self.level}: {self.name} (${self.upgrade_cost_usd:,.0f} · {self.max_leverage}x)"


DEFAULT_ACCOUNT_TIERS = [
    {
        "level": 1,
        "slug": "starter",
        "name": "Starter",
        "badge_color": "from-slate-500 to-slate-700",
        "tagline": "Essential access to 600+ spot, perp & option markets.",
        "upgrade_cost_usd": Decimal("0.00"),
        "max_leverage": 10,
        "cashout_fee_pct": Decimal("1.50"),
        "daily_cashout_limit_usd": Decimal("5000.00"),
        "referral_commission_pct": 20,
        "reward_bonus_pct": 0,
        "zero_trading_fees": False,
        "priority_withdrawals": False,
        "custom_perks": [
            "Up to 10x leverage on Perpetuals",
            "1.50% standard cashout fee",
            "$5,000 daily cashout limit",
            "20% referral commission share",
        ],
    },
    {
        "level": 2,
        "slug": "silver",
        "name": "Silver",
        "badge_color": "from-sky-400 to-indigo-600",
        "tagline": "Higher leverage, lower cashout fees & boosted rewards.",
        "upgrade_cost_usd": Decimal("250.00"),
        "max_leverage": 20,
        "cashout_fee_pct": Decimal("1.00"),
        "daily_cashout_limit_usd": Decimal("25000.00"),
        "referral_commission_pct": 25,
        "reward_bonus_pct": 10,
        "zero_trading_fees": False,
        "priority_withdrawals": False,
        "custom_perks": [
            "Up to 20x leverage on Perpetuals",
            "1.00% reduced cashout fee",
            "$25,000 daily cashout limit",
            "25% referral share + 10% milestone bonus",
        ],
    },
    {
        "level": 3,
        "slug": "gold",
        "name": "Gold",
        "badge_color": "from-amber-400 to-yellow-600",
        "tagline": "Pro-grade execution with priority withdrawals & 30x perps.",
        "upgrade_cost_usd": Decimal("1000.00"),
        "max_leverage": 30,
        "cashout_fee_pct": Decimal("0.50"),
        "daily_cashout_limit_usd": Decimal("100000.00"),
        "referral_commission_pct": 30,
        "reward_bonus_pct": 25,
        "zero_trading_fees": False,
        "priority_withdrawals": True,
        "custom_perks": [
            "Up to 30x leverage on Perpetuals",
            "0.50% low cashout fee + Priority queue",
            "$100,000 daily cashout limit",
            "30% referral share + 25% milestone bonus",
        ],
    },
    {
        "level": 4,
        "slug": "platinum",
        "name": "Platinum",
        "badge_color": "from-purple-500 to-fuchsia-600",
        "tagline": "Zero trading fees, 40x leverage & institutional limits.",
        "upgrade_cost_usd": Decimal("5000.00"),
        "max_leverage": 40,
        "cashout_fee_pct": Decimal("0.25"),
        "daily_cashout_limit_usd": Decimal("250000.00"),
        "referral_commission_pct": 35,
        "reward_bonus_pct": 50,
        "zero_trading_fees": True,
        "priority_withdrawals": True,
        "custom_perks": [
            "Up to 40x leverage + Zero trading fees",
            "0.25% VIP cashout fee + Priority queue",
            "$250,000 daily cashout limit",
            "35% referral share + 50% milestone bonus",
        ],
    },
    {
        "level": 5,
        "slug": "diamond",
        "name": "Diamond",
        "badge_color": "from-cyan-400 via-[#4F6BFF] to-indigo-600",
        "tagline": "Maximum 50x leverage, 0% cashout fees & $1M daily limit.",
        "upgrade_cost_usd": Decimal("15000.00"),
        "max_leverage": 50,
        "cashout_fee_pct": Decimal("0.00"),
        "daily_cashout_limit_usd": Decimal("1000000.00"),
        "referral_commission_pct": 40,
        "reward_bonus_pct": 100,
        "zero_trading_fees": True,
        "priority_withdrawals": True,
        "custom_perks": [
            "Maximum 50x leverage + Zero trading fees",
            "0.00% FREE instant-priority cashouts",
            "$1,000,000 daily cashout limit",
            "40% referral share + 2x (100%) milestone rewards",
        ],
    },
]


def ensure_default_account_tiers():
    """Seed the 5 customizable Account Tiers if the table is empty."""
    if AccountTier.objects.exists():
        return list(AccountTier.objects.filter(is_active=True).order_by("level"))
    created = []
    for spec in DEFAULT_ACCOUNT_TIERS:
        tier, _ = AccountTier.objects.get_or_create(level=spec["level"], defaults=spec)
        created.append(tier)
    return created


class TraderProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="trader_profile",
    )
    account_tier = models.ForeignKey(
        AccountTier,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="profiles",
        help_text="Current upgraded account tier (defaults to Tier 1 Starter if unset).",
    )
    phone = models.CharField(max_length=25, blank=True)
    country = models.CharField(max_length=80, blank=True)
    avatar = models.ImageField(upload_to="avatars/", blank=True, null=True)
    balance = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    perps_balance = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    bio = models.CharField(max_length=240, blank=True, default="From ideas to digital solutions that make a real impact.")
    watchlist = models.JSONField(default=list, blank=True)
    haptics_enabled = models.BooleanField(default=True)
    hide_small_positions = models.BooleanField(default=False)
    system_text_size = models.BooleanField(default=False)
    notifications_enabled = models.BooleanField(default=True)
    price_alerts = models.BooleanField(default=True)
    friends_activity = models.BooleanField(default=True)
    trending_activity = models.BooleanField(default=True)
    language = models.CharField(max_length=32, default="System")
    referral_code = models.CharField(max_length=16, unique=True, db_index=True)
    referred_by = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="referrals",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.referral_code:
            code = generate_referral_code()
            while TraderProfile.objects.filter(referral_code=code).exists():
                code = generate_referral_code()
            self.referral_code = code
        super().save(*args, **kwargs)

    @property
    def initials(self) -> str:
        first = (self.user.first_name or self.user.username or "U")[:1]
        last = (self.user.last_name or "")[:1]
        return (first + last).upper() or "U"

    def get_effective_tier(self) -> AccountTier:
        if self.account_tier_id and self.account_tier and self.account_tier.is_active:
            return self.account_tier
        tiers = ensure_default_account_tiers()
        return tiers[0] if tiers else AccountTier.objects.order_by("level").first()

    def __str__(self) -> str:
        return f"{self.user.email or self.user.username} ({self.referral_code})"


class ReferralReward(models.Model):
    referrer = models.ForeignKey(
        TraderProfile,
        on_delete=models.CASCADE,
        related_name="rewards_given",
    )
    referee = models.OneToOneField(
        TraderProfile,
        on_delete=models.CASCADE,
        related_name="reward_received",
    )
    referrer_bonus = models.DecimalField(max_digits=10, decimal_places=2, default=REFERRAL_BONUS_USD)
    referee_bonus = models.DecimalField(max_digits=10, decimal_places=2, default=REFERRAL_BONUS_USD)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.referrer.referral_code} -> {self.referee.referral_code} (+${self.referrer_bonus}/+${self.referee_bonus})"


class Transaction(models.Model):
    KIND_DEPOSIT = "deposit"
    KIND_WITHDRAWAL = "withdrawal"
    KIND_REFERRAL = "referral_bonus"
    KIND_MINING = "mining_payout"
    KIND_COPY_ALLOCATE = "copy_allocate"
    KIND_COPY_RETURN = "copy_return"
    KIND_COPY_PNL = "copy_pnl"
    KIND_PLAN_ALLOCATE = "plan_allocate"
    KIND_TRADING_PLAN = "trading_plan"
    KIND_CHOICES = [
        (KIND_DEPOSIT, "Deposit"),
        (KIND_WITHDRAWAL, "Withdrawal"),
        (KIND_REFERRAL, "Referral bonus"),
        (KIND_MINING, "Mining payout"),
        (KIND_COPY_ALLOCATE, "Copy allocation"),
        (KIND_COPY_RETURN, "Copy closed"),
        (KIND_COPY_PNL, "Copy trade P/L"),
        (KIND_PLAN_ALLOCATE, "Trading plan upgrade"),
        (KIND_TRADING_PLAN, "Bot trading payout"),
    ]

    profile = models.ForeignKey(
        TraderProfile,
        on_delete=models.CASCADE,
        related_name="transactions",
    )
    kind = models.CharField(max_length=24, choices=KIND_CHOICES)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    note = models.CharField(max_length=180, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.profile.referral_code} {self.kind} ${self.amount}"


class DepositMethod(models.Model):
    CAT_FIAT = "fiat"
    CAT_CRYPTO = "crypto"
    CAT_CHOICES = [(CAT_FIAT, "Fiat / Wallet"), (CAT_CRYPTO, "Crypto")]

    code = models.CharField(max_length=16, unique=True)  # paypal, cashapp, btc, sol, eth
    name = models.CharField(max_length=60)
    category = models.CharField(max_length=12, choices=CAT_CHOICES, default=CAT_FIAT)
    is_active = models.BooleanField(default=True)
    account_label = models.CharField(max_length=60, default="Account / Address")
    account_value = models.CharField(max_length=220)
    network = models.CharField(max_length=60, blank=True)
    instructions = models.CharField(max_length=240, blank=True)
    min_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("50.00"))
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]

    @property
    def icon_url(self) -> str:
        c = (self.code or "").lower()
        if c in ("btc", "eth", "sol", "bnb", "doge", "atom"):
            return f"/static/images/coins/mining-{c}.svg"
        if c in ("paypal", "cashapp", "visa", "mastercard", "applepay", "usdt", "bank"):
            return f"/static/images/payments/{c}.svg"
        return "/static/images/payments/bank.svg"

    def __str__(self) -> str:
        return f"{self.name} ({'Active' if self.is_active else 'Hidden'})"


class WithdrawMethod(models.Model):
    CAT_FIAT = "fiat"
    CAT_CRYPTO = "crypto"
    CAT_CHOICES = [(CAT_FIAT, "Fiat / Wallet"), (CAT_CRYPTO, "Crypto")]

    code = models.CharField(max_length=16, unique=True)
    name = models.CharField(max_length=60)
    category = models.CharField(max_length=12, choices=CAT_CHOICES, default=CAT_FIAT)
    is_active = models.BooleanField(default=True)
    processing_time = models.CharField(max_length=40, default="Instant – 24h")
    destination_label = models.CharField(max_length=60, default="Account / Wallet address")
    destination_placeholder = models.CharField(max_length=120, blank=True, default="Enter payout destination")
    min_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("10.00"))
    max_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("1000000.00"))
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]

    @property
    def icon_url(self) -> str:
        c = (self.code or "").lower()
        if c in ("btc", "eth", "sol", "bnb", "doge", "atom"):
            return f"/static/images/coins/mining-{c}.svg"
        if c in ("paypal", "cashapp", "visa", "mastercard", "applepay", "usdt", "bank"):
            return f"/static/images/payments/{c}.svg"
        return "/static/images/payments/bank.svg"

    def __str__(self) -> str:
        return f"{self.name} ({'Active' if self.is_active else 'Hidden'})"


class DepositRequest(models.Model):
    STATUS_PENDING = "pending"
    STATUS_APPROVED = "approved"
    STATUS_REJECTED = "rejected"
    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_APPROVED, "Approved"),
        (STATUS_REJECTED, "Rejected"),
    ]

    profile = models.ForeignKey(
        TraderProfile,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="deposit_requests",
    )
    method = models.ForeignKey(DepositMethod, on_delete=models.PROTECT, related_name="requests")
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    reference = models.CharField(max_length=180, blank=True)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default=STATUS_PENDING)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.method.name} ${self.amount} ({self.status})"

    def save(self, *args, **kwargs):
        from django.db import transaction as db_tx
        credit_needed = False
        if self.pk:
            prev = DepositRequest.objects.filter(pk=self.pk).values_list("status", flat=True).first()
            if prev != self.STATUS_APPROVED and self.status == self.STATUS_APPROVED:
                credit_needed = True
        elif self.status == self.STATUS_APPROVED:
            credit_needed = True

        with db_tx.atomic():
            super().save(*args, **kwargs)
            if credit_needed and self.profile_id:
                prof = TraderProfile.objects.select_for_update().get(id=self.profile_id)
                prof.balance = (prof.balance + self.amount).quantize(Decimal("0.01"))
                prof.save(update_fields=["balance"])
                Transaction.objects.create(
                    profile=prof,
                    kind=Transaction.KIND_DEPOSIT,
                    amount=self.amount,
                    note=f"{self.method.name} deposit approved",
                )
                UserNotification.notify(
                    prof,
                    kind=UserNotification.KIND_DEPOSIT,
                    title="Deposit approved",
                    message=f"${self.amount:.2f} via {self.method.name} credited to your balance.",
                    amount=self.amount,
                    url="/transactions/",
                )


class MiningPlan(models.Model):
    ASSET_CHOICES = [
        ("BTC", "Bitcoin"),
        ("ETH", "Ethereum"),
        ("SOL", "Solana"),
        ("BNB", "BNB"),
        ("DOGE", "Dogecoin"),
        ("ATOM", "Cosmos"),
    ]

    name = models.CharField(max_length=80)
    asset = models.CharField(max_length=8, choices=ASSET_CHOICES, default="BTC")
    hashrate = models.CharField(max_length=40)
    min_deposit = models.DecimalField(max_digits=12, decimal_places=2)
    max_deposit = models.DecimalField(max_digits=12, decimal_places=2)
    daily_return_pct = models.DecimalField(max_digits=5, decimal_places=2)
    duration_days = models.PositiveIntegerField(default=180)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["min_deposit"]

    def __str__(self) -> str:
        return f"{self.name} ({self.asset} · {self.daily_return_pct}%/day · {self.duration_days}d)"


class MiningSubscription(models.Model):
    STATUS_ACTIVE = "active"
    STATUS_COMPLETED = "completed"
    STATUS_CHOICES = [(STATUS_ACTIVE, "Active"), (STATUS_COMPLETED, "Completed")]

    profile = models.ForeignKey(TraderProfile, on_delete=models.CASCADE, related_name="mining_subs")
    plan = models.ForeignKey(MiningPlan, on_delete=models.PROTECT, related_name="subscriptions")
    amount_invested = models.DecimalField(max_digits=12, decimal_places=2)
    daily_payout = models.DecimalField(max_digits=12, decimal_places=2)
    total_earned = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    days_paid = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default=STATUS_ACTIVE)
    started_at = models.DateTimeField(auto_now_add=True)
    last_payout_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField()

    class Meta:
        ordering = ["-started_at"]

    def __str__(self) -> str:
        return f"{self.profile.referral_code} - {self.plan.name} (${self.amount_invested})"


class TradingPlan(models.Model):
    name = models.CharField(max_length=80)
    tier = models.CharField(max_length=24, default="Pro")
    strategy = models.CharField(max_length=120)
    leverage_boost = models.CharField(max_length=16, default="1:200")
    win_rate_target = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("78.00"))
    min_deposit = models.DecimalField(max_digits=12, decimal_places=2)
    max_deposit = models.DecimalField(max_digits=12, decimal_places=2)
    daily_return_pct = models.DecimalField(max_digits=6, decimal_places=2, help_text="Daily rate (%) offered by the plan")
    pnl_min_pct = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True, help_text="Optional min daily P/L (%)")
    pnl_max_pct = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True, help_text="Optional max daily P/L (%)")
    fixed_pnl_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"), help_text="Optional fixed daily P/L ($) added per cycle")
    duration_days = models.PositiveIntegerField(default=180)
    features = models.TextField(
        blank=True,
        help_text="Optional custom feature lines (one per line). Leave blank to auto-generate from rate, P/L, and leverage.",
    )
    icon_path = models.CharField(max_length=180, default="images/markets/fx-eur-usd.svg")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["min_deposit"]

    def feature_list(self) -> list[str]:
        if self.features and self.features.strip():
            return [line.strip() for line in self.features.splitlines() if line.strip()]
        if self.pnl_min_pct is not None and self.pnl_max_pct is not None:
            rate_line = f"{self.pnl_min_pct}% – {self.pnl_max_pct}% Daily P/L · {self.duration_days} Days"
        elif self.fixed_pnl_usd and self.fixed_pnl_usd > 0 and self.daily_return_pct == 0:
            rate_line = f"+${self.fixed_pnl_usd} Daily Payout · {self.duration_days} Days"
        else:
            rate_line = f"{self.daily_return_pct}% Daily Rate · {self.duration_days} Days"
        if self.fixed_pnl_usd and self.fixed_pnl_usd > 0 and self.daily_return_pct != 0:
            rate_line += f" (+${self.fixed_pnl_usd})"
        lines = [
            rate_line,
            f"{self.leverage_boost} Leverage · {self.strategy}",
            f"{self.win_rate_target}% Target Win Rate · Auto Bot",
        ]
        if self.min_deposit == self.max_deposit:
            lines.append("24/7 Automated Celery Execution")
        else:
            lines.append(f"Up to ${self.max_deposit:,.0f} Max Allocation")
        return lines

    def compute_cycle_payout(self, amount_invested: Decimal) -> tuple[Decimal, Decimal]:
        """Return (pnl_pct, payout_usd) for one bot cycle using admin-configured rate and P/L."""
        if self.pnl_min_pct is not None and self.pnl_max_pct is not None:
            lo = min(self.pnl_min_pct, self.pnl_max_pct)
            hi = max(self.pnl_min_pct, self.pnl_max_pct)
            pct = Decimal(str(round(random.uniform(float(lo), float(hi)), 2)))
        else:
            pct = self.daily_return_pct
        pct_usd = (amount_invested * pct / Decimal("100")).quantize(Decimal("0.01"))
        payout = (pct_usd + (self.fixed_pnl_usd or Decimal("0.00"))).quantize(Decimal("0.01"))
        return pct, payout

    def __str__(self) -> str:
        return f"{self.name} ({self.tier} · {self.daily_return_pct}%/day · {self.duration_days}d)"


class TradingPlanSubscription(models.Model):
    STATUS_ACTIVE = "active"
    STATUS_COMPLETED = "completed"
    STATUS_CHOICES = [(STATUS_ACTIVE, "Active"), (STATUS_COMPLETED, "Completed")]

    profile = models.ForeignKey(TraderProfile, on_delete=models.CASCADE, related_name="trading_subs")
    plan = models.ForeignKey(TradingPlan, on_delete=models.PROTECT, related_name="subscriptions")
    amount_invested = models.DecimalField(max_digits=12, decimal_places=2)
    daily_payout = models.DecimalField(max_digits=12, decimal_places=2)
    total_earned = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    days_paid = models.PositiveIntegerField(default=0)
    bot_active = models.BooleanField(default=False)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default=STATUS_ACTIVE)
    started_at = models.DateTimeField(auto_now_add=True)
    last_payout_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField()

    class Meta:
        ordering = ["-started_at"]

    def __str__(self) -> str:
        return f"{self.profile.referral_code} - {self.plan.name} (${self.amount_invested})"


class TradingPlanTrade(models.Model):
    subscription = models.ForeignKey(TradingPlanSubscription, on_delete=models.CASCADE, related_name="bot_trades")
    symbol = models.CharField(max_length=16)
    side = models.CharField(max_length=8)
    profit_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    note = models.CharField(max_length=160, blank=True)
    executed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-executed_at"]

    def __str__(self) -> str:
        return f"{self.subscription.plan.name} {self.side.upper()} {self.symbol} (${self.profit_usd})"


class CopyTrader(models.Model):
    PERSONA_CHOICES = [
        ("man", "Man"),
        ("woman", "Woman"),
        ("avatar", "Avatar"),
        ("anime", "Anime"),
        ("game", "Game"),
        ("cartoon", "Cartoon"),
    ]

    rank = models.PositiveIntegerField(db_index=True)
    name = models.CharField(max_length=80, unique=True)
    handle = models.CharField(max_length=40, unique=True)
    persona_type = models.CharField(max_length=16, choices=PERSONA_CHOICES, default="man")
    avatar = models.ImageField(upload_to="traders/", blank=True, null=True)
    avatar_path = models.CharField(max_length=180, blank=True, default="images/traders/trader_01.jpg")
    strategy = models.CharField(max_length=80)
    win_rate = models.DecimalField(max_digits=5, decimal_places=2)
    roi_pct = models.DecimalField(max_digits=7, decimal_places=2)
    weekly_pnl_pct = models.DecimalField(max_digits=6, decimal_places=2)
    daily_return_pct = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal("2.50"), verbose_name="Daily Return (%)")
    copiers_count = models.PositiveIntegerField(default=0)
    risk_score = models.PositiveSmallIntegerField(default=4)
    min_allocation = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("100.00"))
    aum_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("50000.00"), verbose_name="Trading Volume (USD)")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["rank"]

    @property
    def avatar_url(self) -> str:
        if self.avatar:
            return self.avatar.url
        return f"/static/{self.avatar_path or 'images/traders/trader_01.jpg'}"

    def __str__(self) -> str:
        return f"#{self.rank} {self.name} ({self.weekly_pnl_pct}%)"


class CopyTrade(models.Model):
    trader = models.ForeignKey(CopyTrader, on_delete=models.CASCADE, related_name="trades")
    symbol = models.CharField(max_length=16)
    side = models.CharField(max_length=8)
    pnl_pct = models.DecimalField(max_digits=6, decimal_places=2)
    opened_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-opened_at"]


class CopySubscription(models.Model):
    profile = models.ForeignKey(TraderProfile, on_delete=models.CASCADE, related_name="copy_subs")
    trader = models.ForeignKey(CopyTrader, on_delete=models.CASCADE, related_name="subscriptions")
    allocated_amount = models.DecimalField(max_digits=12, decimal_places=2)
    total_pnl = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    days_paid = models.PositiveIntegerField(default=0)
    duration_days = models.PositiveIntegerField(default=180)
    is_active = models.BooleanField(default=True)
    started_at = models.DateTimeField(auto_now_add=True)
    last_payout_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ("profile", "trader")


class LiveChatSession(models.Model):
    STATUS_OPEN = "open"
    STATUS_CLOSED = "closed"
    STATUS_CHOICES = [
        (STATUS_OPEN, "Open"),
        (STATUS_CLOSED, "Closed"),
    ]

    session_key = models.CharField(max_length=64, unique=True, db_index=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="live_chat_sessions",
    )
    visitor_name = models.CharField(max_length=120, default="Visitor")
    visitor_email = models.EmailField(blank=True)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default=STATUS_OPEN, db_index=True)
    unread_for_admin = models.PositiveIntegerField(default=0)
    unread_for_user = models.PositiveIntegerField(default=0)
    last_message_at = models.DateTimeField(auto_now_add=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-last_message_at", "-id"]

    def __str__(self) -> str:
        label = self.visitor_name or (self.user.email if self.user else self.session_key[:8])
        return f"Chat #{self.id} · {label} ({self.status})"


class LiveChatMessage(models.Model):
    SENDER_USER = "user"
    SENDER_ADMIN = "admin"
    SENDER_CHOICES = [
        (SENDER_USER, "User"),
        (SENDER_ADMIN, "Support"),
    ]

    session = models.ForeignKey(
        LiveChatSession,
        on_delete=models.CASCADE,
        related_name="messages",
    )
    sender_type = models.CharField(max_length=10, choices=SENDER_CHOICES, default=SENDER_USER)
    sender_name = models.CharField(max_length=120, blank=True)
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self) -> str:
        return f"[{self.sender_type}] {self.body[:40]}"


class SignupOTP(models.Model):
    email = models.EmailField(db_index=True)
    first_name = models.CharField(max_length=80)
    last_name = models.CharField(max_length=80)
    phone = models.CharField(max_length=25)
    country = models.CharField(max_length=80)
    referral_code = models.CharField(max_length=16, blank=True)
    password_hash = models.CharField(max_length=255)
    otp_code = models.CharField(max_length=6)
    attempts = models.PositiveSmallIntegerField(default=0)
    is_verified = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"OTP for {self.email} (verified={self.is_verified})"


class TelegramSettings(models.Model):
    is_enabled = models.BooleanField(default=False, help_text="Enable Telegram alerts when a client sends a live chat message.")
    bot_token = models.CharField(max_length=120, blank=True, help_text="Telegram Bot API token from @BotFather.")
    chat_id = models.CharField(max_length=64, blank=True, help_text="Target Telegram chat, group, or channel ID.")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Telegram chat alert settings"
        verbose_name_plural = "Telegram chat alert settings"

    @classmethod
    def get_active(cls):
        return cls.objects.order_by("-updated_at", "-id").first()

    def __str__(self) -> str:
        return f"Telegram Chat Alerts ({'Enabled' if self.is_enabled else 'Disabled'})"


class UserNotification(models.Model):
    KIND_MINING_PAYOUT = "mining_payout"
    KIND_BOT_PAYOUT = "bot_payout"
    KIND_COPY_PNL = "copy_pnl"
    KIND_DEPOSIT = "deposit"
    KIND_WITHDRAWAL = "withdrawal"
    KIND_REFERRAL = "referral"
    KIND_PLAN = "plan"
    KIND_SYSTEM = "system"
    KIND_CHOICES = [
        (KIND_MINING_PAYOUT, "Mining payout"),
        (KIND_BOT_PAYOUT, "Trading bot payout"),
        (KIND_COPY_PNL, "Copy trading"),
        (KIND_DEPOSIT, "Deposit"),
        (KIND_WITHDRAWAL, "Withdrawal"),
        (KIND_REFERRAL, "Referral bonus"),
        (KIND_PLAN, "Plan activation"),
        (KIND_SYSTEM, "Account update"),
    ]

    profile = models.ForeignKey(TraderProfile, on_delete=models.CASCADE, related_name="notifications")
    kind = models.CharField(max_length=20, choices=KIND_CHOICES, default=KIND_SYSTEM)
    title = models.CharField(max_length=120)
    message = models.CharField(max_length=240, blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    url = models.CharField(max_length=120, blank=True, default="/transactions/")
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    @classmethod
    def notify(
        cls,
        profile,
        *,
        kind: str,
        title: str,
        message: str = "",
        amount=None,
        url: str = "/transactions/",
        send_email: bool = True,
    ):
        if not profile:
            return None
        notif = cls.objects.create(
            profile=profile,
            kind=kind,
            title=title[:120],
            message=message[:240],
            amount=amount,
            url=url,
        )
        if send_email:
            try:
                from .email_service import format_usd_signed, send_user_action_email

                tone = "info"
                badge = kind.replace("_", " ").upper()
                low_title = title.lower()
                if any(w in low_title for w in ("approved", "completed", "unlocked", "upgraded", "claimed", "credited")):
                    tone = "success"
                elif any(w in low_title for w in ("failed", "rejected", "alert")):
                    tone = "danger"
                elif any(w in low_title for w in ("pending", "validating")):
                    tone = "warning"

                send_user_action_email(
                    profile,
                    subject=f"Fomo · {title}",
                    title=title,
                    message=message or title,
                    badge=badge,
                    tone=tone,
                    highlight_label="AMOUNT" if amount is not None else "",
                    highlight_value=format_usd_signed(amount) if amount is not None else "",
                    details=[
                        ("Account", profile.user.username),
                        ("Category", badge.title()),
                        ("Cash Balance", f"${profile.balance:,.2f}"),
                    ],
                )
            except Exception:
                pass
        return notif

    def __str__(self) -> str:
        return f"{self.profile.referral_code}: {self.title}"


# ===================== FOMO SOCIAL TRADING & CASHOUT MODELS =====================

class FomoClan(models.Model):
    name = models.CharField(max_length=60, unique=True)
    slug = models.SlugField(max_length=70, unique=True)
    tag = models.CharField(max_length=8)
    description = models.CharField(max_length=240, blank=True)
    avatar_bg = models.CharField(max_length=80, default="from-[#4F6BFF] to-indigo-700")
    pnl_7d = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    total_volume = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal("0.00"))
    members_count = models.PositiveIntegerField(default=1)
    creator = models.ForeignKey(
        TraderProfile, null=True, blank=True, on_delete=models.SET_NULL, related_name="created_clans"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-pnl_7d", "-members_count"]

    def __str__(self) -> str:
        return f"{self.name} [{self.tag}]"


class FomoClanMember(models.Model):
    clan = models.ForeignKey(FomoClan, on_delete=models.CASCADE, related_name="memberships")
    profile = models.ForeignKey(TraderProfile, on_delete=models.CASCADE, related_name="clan_memberships")
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("clan", "profile")

    def __str__(self) -> str:
        return f"{self.profile.referral_code} in {self.clan.name}"


class FomoTrader(models.Model):
    handle = models.CharField(max_length=40, unique=True, db_index=True)
    name = models.CharField(max_length=60)
    bio = models.CharField(max_length=240, blank=True)
    avatar = models.ImageField(upload_to="fomo_traders/", blank=True, null=True)
    avatar_bg = models.CharField(max_length=80, default="from-indigo-500 to-purple-600")
    avatar_text = models.CharField(max_length=4, default="TR")
    badge = models.CharField(max_length=12, blank=True)
    clan = models.ForeignKey(FomoClan, null=True, blank=True, on_delete=models.SET_NULL, related_name="traders")
    win_rate_min = models.PositiveSmallIntegerField(default=70, help_text="Minimum simulated win rate % (0-100)")
    win_rate_max = models.PositiveSmallIntegerField(default=90, help_text="Maximum simulated win rate % (0-100)")
    min_copy_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("100.00"),
        help_text="Minimum USD amount required for users to copy this trader.",
    )
    is_auto_simulated = models.BooleanField(default=True, help_text="Refresh positions and feed activities every 4 hours")
    pnl_24h = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    pnl_7d = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    pnl_30d = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    portfolio_value = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    total_cash = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    followers_count = models.PositiveIntegerField(default=0)
    following_count = models.PositiveIntegerField(default=0)
    avg_hold = models.CharField(max_length=32, default="1d 4h")
    trades_count = models.PositiveIntegerField(default=0)
    joined_label = models.CharField(max_length=32, default="Aug 2026")
    top_token = models.CharField(max_length=20, default="BTC")
    top_trade_pnl = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    top_trade_pct = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal("0.00"))
    holdings = models.JSONField(default=list, blank=True)
    positions = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-pnl_30d", "-pnl_7d"]

    def __str__(self) -> str:
        return f"{self.name} (@{self.handle})"


class FomoTraderFollow(models.Model):
    profile = models.ForeignKey(TraderProfile, on_delete=models.CASCADE, related_name="fomo_following")
    trader = models.ForeignKey(FomoTrader, on_delete=models.CASCADE, related_name="fomo_followers")
    is_copying = models.BooleanField(default=False, help_text="Whether active copy-trading is enabled for this trader.")
    copy_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal("0.00"),
        help_text="USD investment amount allocated to copy this trader.",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("profile", "trader")
        ordering = ["-is_copying", "-updated_at"]

    def __str__(self) -> str:
        mode = f"Copying ${self.copy_amount:,.2f}" if self.is_copying else "Following"
        return f"{self.profile.user.username} -> @{self.trader.handle} ({mode})"


class FomoPosition(models.Model):
    STATUS_OPEN = "open"
    STATUS_CLOSED = "closed"
    STATUS_CHOICES = [(STATUS_OPEN, "Open"), (STATUS_CLOSED, "Closed")]

    SIDE_LONG = "Long"
    SIDE_SHORT = "Short"
    SIDE_CHOICES = [(SIDE_LONG, "Long"), (SIDE_SHORT, "Short")]

    profile = models.ForeignKey(TraderProfile, on_delete=models.CASCADE, related_name="fomo_positions")
    symbol = models.CharField(max_length=24, db_index=True)
    name = models.CharField(max_length=64)
    is_perp = models.BooleanField(default=False)
    is_option = models.BooleanField(default=False)
    option_type = models.CharField(max_length=8, blank=True)  # CALL or PUT
    strike_price = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    expiry_date = models.CharField(max_length=32, blank=True)
    contracts = models.PositiveIntegerField(default=0)
    side = models.CharField(max_length=8, choices=SIDE_CHOICES, default=SIDE_LONG)
    leverage = models.PositiveSmallIntegerField(default=1)
    invested_usd = models.DecimalField(max_digits=14, decimal_places=2)
    entry_price = models.DecimalField(max_digits=18, decimal_places=6)
    quantity = models.DecimalField(max_digits=20, decimal_places=8)
    sl_price = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    tp_price = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default=STATUS_OPEN, db_index=True)
    closed_pnl = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    opened_at = models.DateTimeField(auto_now_add=True)
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-opened_at"]

    def __str__(self) -> str:
        return f"{self.profile.referral_code} {self.side} {self.symbol} (${self.invested_usd})"


class FomoFeedPost(models.Model):
    TYPE_RECAP = "recap"
    TYPE_THESIS = "thesis"
    TYPE_TRADE = "trade"
    TYPE_PERP = "perp"
    TYPE_CHOICES = [
        (TYPE_RECAP, "Recap"),
        (TYPE_THESIS, "Thesis"),
        (TYPE_TRADE, "Trade"),
        (TYPE_PERP, "Perp"),
    ]

    post_type = models.CharField(max_length=12, choices=TYPE_CHOICES, default=TYPE_THESIS)
    author_name = models.CharField(max_length=64)
    author_handle = models.CharField(max_length=40, db_index=True)
    avatar_bg = models.CharField(max_length=80, default="from-[#4F6BFF] to-indigo-600")
    author_avatar_url = models.CharField(max_length=260, blank=True)
    verified = models.BooleanField(default=False)
    pinned = models.BooleanField(default=False)
    title = models.CharField(max_length=120, blank=True)
    symbol = models.CharField(max_length=24, blank=True)
    token_name = models.CharField(max_length=64, blank=True)
    position_value = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    pnl_pct = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    action = models.CharField(max_length=16, blank=True)
    leverage = models.PositiveSmallIntegerField(null=True, blank=True)
    amount_usd = models.CharField(max_length=32, blank=True)
    at_price = models.CharField(max_length=48, blank=True)
    content = models.TextField()
    full_content = models.TextField(blank=True)
    likes_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-pinned", "-created_at"]


class FomoFeedLike(models.Model):
    post = models.ForeignKey(FomoFeedPost, on_delete=models.CASCADE, related_name="likes")
    profile = models.ForeignKey(TraderProfile, on_delete=models.CASCADE, related_name="feed_likes")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("post", "profile")


class FomoFeedComment(models.Model):
    post = models.ForeignKey(FomoFeedPost, on_delete=models.CASCADE, related_name="comments")
    author_name = models.CharField(max_length=64)
    author_handle = models.CharField(max_length=40)
    text = models.TextField()
    likes_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]


class CashoutRequest(models.Model):
    METHOD_CRYPTO = "crypto"
    METHOD_BANK = "bank"
    METHOD_CARD = "card"
    METHOD_CHOICES = [
        (METHOD_CRYPTO, "Crypto Wallet"),
        (METHOD_BANK, "Bank Transfer"),
        (METHOD_CARD, "Instant Debit Card"),
    ]

    STATUS_PENDING = "pending"
    STATUS_PROCESSING = "processing"
    STATUS_COMPLETED = "completed"
    STATUS_FAILED = "failed"
    STATUS_REJECTED = "rejected"
    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_PROCESSING, "Processing"),
        (STATUS_COMPLETED, "Completed"),
        (STATUS_FAILED, "Failed (Refunded)"),
        (STATUS_REJECTED, "Rejected (Refunded)"),
    ]

    profile = models.ForeignKey(TraderProfile, on_delete=models.CASCADE, related_name="cashouts")
    method = models.CharField(max_length=16, choices=METHOD_CHOICES, default=METHOD_CRYPTO)
    network = models.CharField(max_length=40, default="Solana")
    destination = models.CharField(max_length=180)
    amount_usd = models.DecimalField(max_digits=14, decimal_places=2)
    fee_usd = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    net_amount_usd = models.DecimalField(max_digits=14, decimal_places=2)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default=STATUS_PENDING)
    refunded = models.BooleanField(default=False)
    admin_note = models.CharField(max_length=240, blank=True)
    reference = models.CharField(max_length=40, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        from django.db import transaction as db_tx

        if self.pk and self.status in (self.STATUS_FAILED, self.STATUS_REJECTED):
            with db_tx.atomic():
                existing = CashoutRequest.objects.select_for_update().filter(pk=self.pk).first()
                if existing and not existing.refunded:
                    self.refunded = True
                    update_fields = kwargs.get("update_fields")
                    if update_fields is not None:
                        uf = set(update_fields)
                        uf.add("refunded")
                        kwargs["update_fields"] = list(uf)
                    super().save(*args, **kwargs)
                    prof = TraderProfile.objects.select_for_update().get(pk=self.profile_id)
                    prof.balance = (prof.balance + self.amount_usd).quantize(Decimal("0.01"))
                    prof.save(update_fields=["balance"])
                    Transaction.objects.create(
                        profile=prof,
                        kind=Transaction.KIND_DEPOSIT,
                        amount=self.amount_usd,
                        note=f"Refund for failed cashout {self.reference}",
                    )
                    UserNotification.notify(
                        prof,
                        kind=UserNotification.KIND_WITHDRAWAL,
                        title="Cashout failed — funds refunded",
                        message=f"${self.amount_usd:,.2f} from cashout {self.reference} was refunded to your balance.",
                        amount=self.amount_usd,
                    )
                    return

        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"Cashout {self.reference}: ${self.amount_usd} ({self.method} - {self.status})"


class DepositWallet(models.Model):
    """
    Admin-managed deposit wallets.
    If `profile` is NULL -> General deposit wallet available to all users.
    If `profile` is set  -> Custom deposit wallet exclusively for that user.
    """
    profile = models.ForeignKey(
        TraderProfile,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="custom_deposit_wallets",
        help_text="Leave blank for a General Deposit Wallet (all users), or select a specific user for a Custom Wallet.",
    )
    label = models.CharField(max_length=64)
    asset_symbol = models.CharField(max_length=16, default="USDC")
    network = models.CharField(max_length=48, default="Solana")
    address = models.CharField(max_length=220)
    memo_tag = models.CharField(max_length=80, blank=True)
    min_deposit = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("10.00"))
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-profile_id", "asset_symbol", "network"]

    def __str__(self) -> str:
        scope = f"Custom ({self.profile.user.username})" if self.profile_id else "General (All Users)"
        return f"[{scope}] {self.label} - {self.network}"


class RewardClaim(models.Model):
    profile = models.ForeignKey(TraderProfile, on_delete=models.CASCADE, related_name="reward_claims")
    milestone_key = models.CharField(max_length=48)
    title = models.CharField(max_length=120)
    amount_usd = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("profile", "milestone_key")
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.profile.referral_code} claimed {self.title} (+${self.amount_usd})"


class AdminManagedTrade(models.Model):
    """
    Special Admin-managed trade desk model.
    Administrators can book trades for any user with custom PnL, leverage, TP/SL, and settings.
    Automatically syncs a linked FomoPosition so the trade appears in the user's Portfolio & History.
    When closed by the administrator, `pnl_usd` is atomically credited to the user's balance.
    """

    TYPE_SPOT = "spot"
    TYPE_PERP = "perp"
    TYPE_OPTION = "option"
    TYPE_CHOICES = [
        (TYPE_SPOT, "Spot Holding"),
        (TYPE_PERP, "Perpetual Futures"),
        (TYPE_OPTION, "Stock Option"),
    ]

    STATUS_OPEN = "open"
    STATUS_CLOSED = "closed"
    STATUS_CHOICES = [
        (STATUS_OPEN, "Open"),
        (STATUS_CLOSED, "Closed (Settled)"),
    ]

    profile = models.ForeignKey(
        TraderProfile,
        on_delete=models.CASCADE,
        related_name="admin_trades",
        help_text="Target user whose portfolio, history, and balance will reflect this trade.",
    )
    copy_trader = models.ForeignKey(
        FomoTrader,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="managed_copy_trades",
        help_text="Optional: attribute this trade to a specific Copy Trader. If blank and the user is copying a trader, it auto-attributes to their active copy trader.",
    )
    symbol = models.CharField(max_length=24, help_text="Asset ticker (e.g. BTC, SOL, NVDA-PERP, AAPL-PERP).")
    name = models.CharField(max_length=64, blank=True, help_text="Optional display name (defaults to symbol).")
    trade_type = models.CharField(max_length=12, choices=TYPE_CHOICES, default=TYPE_PERP)
    side = models.CharField(
        max_length=8,
        choices=[("Long", "Long / Buy"), ("Short", "Short / Sell")],
        default="Long",
    )
    leverage = models.PositiveSmallIntegerField(default=5)
    invested_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("500.00"))
    entry_price = models.DecimalField(max_digits=18, decimal_places=6, default=Decimal("100.000000"))
    sl_price = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    tp_price = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    pnl_usd = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal("0.00"),
        help_text="Profit or loss in USD. Added to the user's balance when status is set to Closed.",
    )
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default=STATUS_OPEN)
    settled = models.BooleanField(
        default=False,
        help_text="Automatically checked once PnL has been credited to the user's balance.",
    )
    linked_position = models.OneToOneField(
        FomoPosition,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="admin_managed_trade",
    )
    admin_note = models.CharField(max_length=240, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Admin Managed Trade"
        verbose_name_plural = "Admin Managed Trades (Book & Settle PnL)"

    def save(self, *args, **kwargs):
        from django.db import transaction as db_tx
        from django.utils import timezone
        from .email_service import send_user_action_email

        self.symbol = (self.symbol or "BTC").strip().upper()
        if not self.name:
            self.name = self.symbol.replace("-PERP", "")
        is_perp = self.trade_type == self.TYPE_PERP
        is_option = self.trade_type == self.TYPE_OPTION
        eff_lev = max(1, int(self.leverage or 1)) if is_perp else 1
        entry_px = self.entry_price if self.entry_price and self.entry_price > 0 else Decimal("1.000000")
        qty = ((self.invested_usd * Decimal(eff_lev)) / entry_px).quantize(Decimal("0.00000001"))

        is_new_trade = not bool(self.linked_position_id)

        # Auto-attribute to the user's active copy trader if not explicitly chosen
        active_copy_trader = self.copy_trader if self.copy_trader_id else None
        if active_copy_trader is None and self.profile_id:
            active_follow = (
                FomoTraderFollow.objects.select_related("trader")
                .filter(profile_id=self.profile_id, is_copying=True)
                .order_by("-updated_at")
                .first()
            )
            if active_follow:
                active_copy_trader = active_follow.trader
                self.copy_trader = active_copy_trader

        send_open_email = False
        send_close_email = False

        with db_tx.atomic():
            if self.linked_position_id:
                pos = FomoPosition.objects.select_for_update().get(pk=self.linked_position_id)
                pos.profile = self.profile
                pos.symbol = self.symbol
                pos.name = self.name
                pos.is_perp = is_perp
                pos.is_option = is_option
                pos.option_type = ("CALL" if self.side == "Long" else "PUT") if is_option else ""
                pos.side = self.side
                pos.leverage = eff_lev
                pos.invested_usd = self.invested_usd
                pos.entry_price = entry_px
                pos.quantity = qty
                pos.sl_price = self.sl_price
                pos.tp_price = self.tp_price
                if self.status == self.STATUS_CLOSED:
                    pos.status = FomoPosition.STATUS_CLOSED
                    pos.closed_pnl = self.pnl_usd
                    pos.closed_at = self.closed_at or timezone.now()
                else:
                    pos.status = FomoPosition.STATUS_OPEN
                pos.save()
            else:
                pos = FomoPosition.objects.create(
                    profile=self.profile,
                    symbol=self.symbol,
                    name=self.name,
                    is_perp=is_perp,
                    is_option=is_option,
                    option_type=("CALL" if self.side == "Long" else "PUT") if is_option else "",
                    side=self.side,
                    leverage=eff_lev,
                    invested_usd=self.invested_usd,
                    entry_price=entry_px,
                    quantity=qty,
                    sl_price=self.sl_price,
                    tp_price=self.tp_price,
                    status=FomoPosition.STATUS_CLOSED if self.status == self.STATUS_CLOSED else FomoPosition.STATUS_OPEN,
                    closed_pnl=self.pnl_usd if self.status == self.STATUS_CLOSED else None,
                    closed_at=timezone.now() if self.status == self.STATUS_CLOSED else None,
                )
                self.linked_position = pos
                if self.status == self.STATUS_OPEN:
                    send_open_email = True

            if self.status == self.STATUS_CLOSED and not self.settled:
                self.settled = True
                send_close_email = True
                if not self.closed_at:
                    self.closed_at = timezone.now()

                prof = TraderProfile.objects.select_for_update().get(pk=self.profile_id)
                new_bal = (prof.balance + self.pnl_usd).quantize(Decimal("0.01"))
                prof.balance = max(Decimal("0.00"), new_bal)
                prof.save(update_fields=["balance"])

                sign = "+" if self.pnl_usd >= 0 else "-"
                if active_copy_trader:
                    tx_note = (
                        f"Copy trade closed ({active_copy_trader.name}): "
                        f"{eff_lev}x {self.side} {self.symbol} (PnL: {sign}${abs(self.pnl_usd):,.2f})"
                    )
                else:
                    tx_note = (
                        f"Closed {eff_lev}x {self.side} {self.symbol} "
                        f"(PnL: {sign}${abs(self.pnl_usd):,.2f})"
                    )
                Transaction.objects.create(
                    profile=prof,
                    kind=Transaction.KIND_COPY_RETURN,
                    amount=self.pnl_usd,
                    note=tx_note,
                )
                UserNotification.notify(
                    prof,
                    kind=UserNotification.KIND_SYSTEM,
                    title=(
                        f"Copy trade closed: {self.symbol} ({sign}${abs(self.pnl_usd):,.2f})"
                        if active_copy_trader
                        else f"Trade closed: {self.symbol} ({sign}${abs(self.pnl_usd):,.2f})"
                    ),
                    message=(
                        f"Your copy trade with {active_copy_trader.name} (@{active_copy_trader.handle}) "
                        f"closed {self.side} {self.symbol} ({sign}${abs(self.pnl_usd):,.2f} added to your balance)."
                        if active_copy_trader
                        else f"Your {self.side} {self.symbol} trade settled with {sign}${abs(self.pnl_usd):,.2f} added to your balance."
                    ),
                    amount=self.pnl_usd,
                    send_email=False,
                )

            super().save(*args, **kwargs)

        # Send styled HTML email notifications outside the atomic lock
        if send_open_email and active_copy_trader:
            trader_label = f"{active_copy_trader.name} (@{active_copy_trader.handle})"
            UserNotification.notify(
                self.profile,
                kind=UserNotification.KIND_SYSTEM,
                title=f"Copy trade opened: {self.side} {self.symbol}",
                message=(
                    f"{trader_label} placed a {eff_lev}x {self.side} {self.symbol} "
                    f"copy trade with your ${self.invested_usd:,.2f} investment."
                ),
                amount=self.invested_usd,
                url="/portfolio",
                send_email=False,
            )
            details = [
                ("Copy Trader", trader_label),
                ("Asset", f"{self.symbol} ({self.get_trade_type_display()})"),
                ("Direction", f"{self.side}" + (f" · {eff_lev}x Leverage" if is_perp else "")),
                ("Entry Price", f"${entry_px:,.4f}"),
                ("Investment Amount", f"${self.invested_usd:,.2f}"),
                ("Position Size", f"{qty:,.6f} {self.symbol.replace('-PERP', '')}"),
            ]
            if self.tp_price is not None:
                details.append(("Take Profit", f"${self.tp_price:,.4f}"))
            if self.sl_price is not None:
                details.append(("Stop Loss", f"${self.sl_price:,.4f}"))
            details.append(("Status", "Open"))

            send_user_action_email(
                self.profile,
                subject=f"Copy Trade Opened · {self.side} {self.symbol} ({active_copy_trader.name})",
                title=f"New Copy Trade Opened: {self.side} {self.symbol}",
                message=(
                    f"Your copy trade with {trader_label} just placed a "
                    f"{'perpetual ' if is_perp else ''}{self.side} trade on {self.symbol} "
                    f"using your investment amount of ${self.invested_usd:,.2f}."
                ),
                badge="COPY TRADE EXECUTED",
                tone="info",
                highlight_label="INVESTMENT AMOUNT",
                highlight_value=f"${self.invested_usd:,.2f}",
                details=details,
                cta_label="View Open Position",
                cta_url="https://fomoasset.com/portfolio",
            )

        if send_close_email:
            sign = "+" if self.pnl_usd >= 0 else "-"
            tone = "success" if self.pnl_usd >= 0 else "danger"
            if active_copy_trader:
                trader_label = f"{active_copy_trader.name} (@{active_copy_trader.handle})"
                details = [
                    ("Copy Trader", trader_label),
                    ("Asset", f"{self.symbol} ({self.get_trade_type_display()})"),
                    ("Direction", f"{self.side}" + (f" · {eff_lev}x Leverage" if is_perp else "")),
                    ("Entry Price", f"${entry_px:,.4f}"),
                    ("Investment Amount", f"${self.invested_usd:,.2f}"),
                    ("Realized PnL", f"{sign}${abs(self.pnl_usd):,.2f}"),
                    ("Status", "Closed & Settled"),
                ]
                send_user_action_email(
                    self.profile,
                    subject=f"Copy Trade Closed · {self.symbol} ({sign}${abs(self.pnl_usd):,.2f})",
                    title=f"Copy Trade Settled: {self.symbol}",
                    message=(
                        f"Your copy trade with {trader_label} closed the {self.side} {self.symbol} "
                        f"position (investment: ${self.invested_usd:,.2f}). "
                        f"Realized PnL of {sign}${abs(self.pnl_usd):,.2f} has been settled to your balance."
                    ),
                    badge="COPY TRADE SETTLED",
                    tone=tone,
                    highlight_label="REALIZED PNL",
                    highlight_value=f"{sign}${abs(self.pnl_usd):,.2f}",
                    details=details,
                    cta_label="View Portfolio & History",
                    cta_url="https://fomoasset.com/portfolio",
                )
            else:
                send_user_action_email(
                    self.profile,
                    subject=f"Trade Closed · {self.symbol} ({sign}${abs(self.pnl_usd):,.2f})",
                    title=f"Trade Settled: {self.symbol}",
                    message=(
                        f"Your {self.side} {self.symbol} position (investment: ${self.invested_usd:,.2f}) "
                        f"closed with a realized PnL of {sign}${abs(self.pnl_usd):,.2f} settled to your balance."
                    ),
                    badge="TRADE SETTLED",
                    tone=tone,
                    highlight_label="REALIZED PNL",
                    highlight_value=f"{sign}${abs(self.pnl_usd):,.2f}",
                    details=[
                        ("Asset", f"{self.symbol} ({self.get_trade_type_display()})"),
                        ("Direction", f"{self.side}" + (f" · {eff_lev}x Leverage" if is_perp else "")),
                        ("Entry Price", f"${entry_px:,.4f}"),
                        ("Investment Amount", f"${self.invested_usd:,.2f}"),
                        ("Realized PnL", f"{sign}${abs(self.pnl_usd):,.2f}"),
                    ],
                    cta_label="View Portfolio & History",
                    cta_url="https://fomoasset.com/portfolio",
                )

    def __str__(self) -> str:
        sign = "+" if self.pnl_usd >= 0 else "-"
        return f"{self.profile.user.username} · {self.symbol} {self.side} ({sign}${abs(self.pnl_usd):,.2f}) [{self.status}]"


class WalletConnection(models.Model):
    """
    Non-custodial public wallet connection & ownership verification for cashout eligibility.
    Stores ONLY public wallet addresses, provider, network, and admin approval status
    (never private keys or recovery phrases).
    """

    STATUS_PENDING = "pending"
    STATUS_APPROVED = "approved"
    STATUS_REJECTED = "rejected"
    STATUS_CHOICES = [
        (STATUS_PENDING, "Validating / Pending Approval"),
        (STATUS_APPROVED, "Approved (Cashout Enabled)"),
        (STATUS_REJECTED, "Rejected"),
    ]

    profile = models.ForeignKey(
        TraderProfile,
        on_delete=models.CASCADE,
        related_name="wallet_connections",
    )
    provider = models.CharField(
        max_length=40,
        default="MetaMask",
        help_text="Wallet provider (e.g. MetaMask, Phantom, Trust Wallet, Coinbase Wallet, Ledger, WalletConnect).",
    )
    network = models.CharField(
        max_length=40,
        default="Ethereum",
        help_text="Blockchain network (Ethereum, Solana, BNB Chain, Base, Bitcoin).",
    )
    public_address = models.CharField(
        max_length=180,
        help_text="User's public wallet address (never a private key or recovery phrase).",
    )
    signature_proof = models.CharField(
        max_length=260,
        blank=True,
        help_text="Optional cryptographic message signature proving wallet ownership.",
    )
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default=STATUS_PENDING)
    admin_note = models.CharField(max_length=240, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]
        verbose_name = "Connected Wallet Verification"
        verbose_name_plural = "Connected Wallets (Cashout Verification)"

    def __str__(self) -> str:
        short = f"{self.public_address[:8]}...{self.public_address[-6:]}" if len(self.public_address) > 16 else self.public_address
        return f"{self.profile.user.username} · {self.provider} ({self.network}) {short} [{self.status}]"
