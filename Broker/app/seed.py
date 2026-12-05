import math
from decimal import Decimal
from pathlib import Path

from django.conf import settings

from .models import CopyTrade, CopyTrader, DepositMethod, MiningPlan, TradingPlan, WithdrawMethod

FIRST_M = [
    "Liam", "Noah", "Ethan", "Mateo", "Lucas", "Daniel", "Caleb", "Owen",
    "Julian", "Henry", "Adrian", "Marcus", "Tariq", "Kenji", "Soren", "Rafael",
    "Victor", "Darius", "Gideon", "Nolan",
]
FIRST_W = [
    "Maya", "Sofia", "Aria", "Elena", "Nadia", "Chloe", "Zara", "Hana",
    "Camila", "Freya", "Amara", "Yuki", "Priya", "Leila", "Clara", "Iris",
    "Tessa", "Sienna", "Amina", "Kira",
]
LAST_N = [
    "Vance", "Keller", "Okafor", "Sato", "Laurent", "Mercer", "Alvarez", "Lindqvist",
    "Patel", "Moreau", "Kowalski", "Nakamura", "Costa", "Haddad", "Berg",
    "Solis", "Takahashi", "Richter", "Mensah", "Rossi",
]
ANIME_NAMES = [
    "Son Goku", "Naruto Uzumaki", "Satoru Gojo", "Monkey D. Luffy",
    "Sasuke Uchiha", "Tanjiro Kamado", "Vegeta Prince", "Levi Ackerman",
    "Ichigo Kurosaki", "Mikasa Ackerman", "Kakashi Hatake", "Killua Zoldyck",
    "Light Yagami", "Spike Spiegel", "Guts Berserk", "Eren Yeager",
]
GAME_NAMES = [
    "Ghost Riley", "Soap MacTavish", "Captain Price", "Master Chief",
    "Kratos Sparta", "Geralt Rivia", "Arthur Morgan", "Leon Kennedy",
    "Cloud Strife", "Lara Croft", "Aloy Nora", "Samus Aran",
    "Solid Snake", "Ezio Auditore", "Jett Valorant", "V Cyberpunk",
]
CARTOON_NAMES = [
    "Bumble Finn", "Pippa Sprout", "Barnaby Fizz", "Milo Tinker", "Rosie Pebble",
    "Otis Bramble", "Sunny Quirk", "Jasper Pip", "Dottie Maple", "Ziggy Clover",
    "Wally Button", "Penny Doodle", "Toby Acorn", "Gigi Spark", "Louie Finch",
    "Hazel Puff",
]
AVATAR_NAMES = [
    "Alpha Node", "Delta Pulse", "Vertex Nine", "Sigma Wave", "Kinetix Lab",
    "Flux Horizon", "Zenith Core", "Prism Flow", "Vector North", "Apex Grid",
    "Solstice Quant", "Meridian Desk",
]

STRATEGIES = [
    "EUR/USD Intraday", "Gold Swing (XAU)", "BTC Momentum", "NAS100 Breakout",
    "Multi-Asset Macro", "London Open Scalper", "ETH/SOL Trend", "FX Carry & Grid",
    "Index Mean Reversion", "Low-Drawdown Swing",
]

# Unique real photos (each used at most ONCE across the 20 traders)
UNIQUE_MAN_PHOTOS = {
    1: "images/p2.jpg",
    2: "images/p4.jpg",
    3: "images/cafe.jpg",
    4: "images/learn.jpg",
}
UNIQUE_WOMAN_PHOTOS = {
    5: "images/p1.jpg",
    6: "images/p3.jpg",
    7: "images/traders/real_1.jpg",
    8: "images/kitchen.jpg",
}

BG_PALETTES = ["#d6e6dc", "#d5e5f2", "#f4ddd6", "#e2dcf2", "#f1e6cc", "#eaeff5", "#dce8e5", "#f3e3d3"]
SKIN_TONES = ["#f5d5c0", "#e6b89c", "#d29973", "#b87a56", "#8d5534", "#f9dfc9"]
HAIR_COLORS = ["#1c2733", "#4a3222", "#8b5a2b", "#d4a359", "#6b7a89", "#a84438", "#2d2438"]
SHIRT_COLORS = ["#2a312f", "#3f8f6b", "#2f7fb0", "#c0566a", "#5b4f8a", "#a58a3c", "#34495e"]
ACCENT_COLORS = ["#F7931A", "#2f7fb0", "#c0566a", "#5b4f8a", "#3f8f6b", "#d97706", "#0ea5e9"]


def _build_svg(idx: int, persona: str, name: str) -> str:
    bg = BG_PALETTES[idx % len(BG_PALETTES)]
    skin = SKIN_TONES[(idx * 3) % len(SKIN_TONES)]
    hair = HAIR_COLORS[(idx * 5) % len(HAIR_COLORS)]
    shirt = SHIRT_COLORS[(idx * 7) % len(SHIRT_COLORS)]
    acc = ACCENT_COLORS[(idx * 11) % len(ACCENT_COLORS)]
    initials = "".join(w[0] for w in name.split()[:2]).upper()

    if persona == "anime":
        # Distinct character-inspired anime SVGs (Goku, Naruto, Gojo, Luffy, etc.)
        variant = idx % 6
        if variant == 0:  # Goku-style spiky golden/dark hair + orange gi
            return (
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
                f'<rect width="100" height="100" rx="18" fill="#fef3c7"/>'
                f'<path d="M18 100l10-26h44l10 26z" fill="#ea580c"/><path d="M38 74l12 16 12-16z" fill="#1d4ed8"/>'
                f'<path d="M33 44c0 15 7 25 17 25s17-10 17-25z" fill="#fbd3b6"/>'
                f'<path d="M22 44l-6-16 16-2 4-16 14 10 14-10 4 16 16 2-6 16-10-8-8 6-10-8-10 8-8-6z" fill="#facc15" stroke="#ca8a04" stroke-width="1.5"/>'
                f'<path d="M38 48h7M55 48h7" stroke="#1c2733" stroke-width="2.4" stroke-linecap="round"/>'
                f'<circle cx="42" cy="52" r="2.2" fill="#0d9488"/><circle cx="58" cy="52" r="2.2" fill="#0d9488"/>'
                f'<path d="M45 61h10" stroke="#1c2733" stroke-width="1.8" stroke-linecap="round"/></svg>'
            )
        if variant == 1:  # Naruto-style blonde spikes + headband + whiskers
            return (
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
                f'<rect width="100" height="100" rx="18" fill="#ffedd5"/>'
                f'<path d="M18 100l10-26h44l10 26z" fill="#f97316"/>'
                f'<circle cx="50" cy="50" r="20" fill="#fbd3b6"/>'
                f'<path d="M26 38l8-16 10 6 6-14 6 14 10-6 8 16z" fill="#fbbf24"/>'
                f'<rect x="29" y="34" width="42" height="9" rx="2" fill="#1e293b"/>'
                f'<rect x="41" y="35.5" width="18" height="6" rx="1" fill="#cbd5e1"/>'
                f'<circle cx="42" cy="50" r="2.4" fill="#2563eb"/><circle cx="58" cy="50" r="2.4" fill="#2563eb"/>'
                f'<path d="M33 54h5M33 57h5M62 54h5M62 57h5" stroke="#9a3412" stroke-width="1.4" stroke-linecap="round"/>'
                f'<path d="M43 62q7 5 14 0" fill="none" stroke="#1c2733" stroke-width="2" stroke-linecap="round"/></svg>'
            )
        if variant == 2:  # Gojo-style white hair + dark blindfold
            return (
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
                f'<rect width="100" height="100" rx="18" fill="#e0e7ff"/>'
                f'<path d="M18 100l10-26h44l10 26z" fill="#1e293b"/>'
                f'<path d="M32 45c0 15 8 25 18 25s18-10 18-25z" fill="#fde4d2"/>'
                f'<path d="M24 38l8-20 12 8 6-14 6 14 12-8 8 20z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/>'
                f'<rect x="30" y="42" width="40" height="12" rx="3" fill="#0f172a"/>'
                f'<path d="M44 62q6 3 12 0" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/></svg>'
            )
        if variant == 3:  # Luffy-style straw hat + red vest + scar
            return (
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
                f'<rect width="100" height="100" rx="18" fill="#dbeafe"/>'
                f'<path d="M20 100l10-26h40l10 26z" fill="#dc2626"/>'
                f'<circle cx="50" cy="53" r="19" fill="#fbd3b6"/>'
                f'<ellipse cx="50" cy="36" rx="32" ry="7" fill="#fcd34d" stroke="#b45309" stroke-width="1.5"/>'
                f'<path d="M32 35c2-15 34-15 36 0z" fill="#fcd34d" stroke="#b45309" stroke-width="1.5"/>'
                f'<rect x="32" y="31" width="36" height="4" fill="#dc2626"/>'
                f'<circle cx="42" cy="52" r="2.3" fill="#1c2733"/><circle cx="58" cy="52" r="2.3" fill="#1c2733"/>'
                f'<path d="M40 57l4 4" stroke="#991b1b" stroke-width="1.5"/>'
                f'<path d="M41 62q9 7 18 0" fill="none" stroke="#1c2733" stroke-width="2.2" stroke-linecap="round"/></svg>'
            )
        # Other unique anime variants
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
            f'<rect width="100" height="100" rx="18" fill="{bg}"/>'
            f'<path d="M20 100c2-18 16-26 30-26s28 8 30 26z" fill="{shirt}"/>'
            f'<path d="M31 44c0 16 8 27 19 27s19-11 19-27z" fill="{skin}"/>'
            f'<path d="M23 46l7-24 12 9 8-13 9 12 13-8 6 24-8-9-10 4-10-8-9 8-10-4z" fill="{acc}"/>'
            f'<ellipse cx="41" cy="50" rx="3.4" ry="4.4" fill="#1c2733"/><ellipse cx="59" cy="50" rx="3.4" ry="4.4" fill="#1c2733"/>'
            f'<circle cx="40" cy="48.5" r="1.2" fill="#fff"/><circle cx="58" cy="48.5" r="1.2" fill="#fff"/>'
            f'<path d="M46 62q4 3 8 0" fill="none" stroke="#1c2733" stroke-width="1.8" stroke-linecap="round"/></svg>'
        )

    if persona == "game":
        variant = idx % 5
        if variant == 0:  # Ghost-style skull balaclava + tactical headset
            return (
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
                f'<rect width="100" height="100" rx="18" fill="#1e293b"/>'
                f'<path d="M18 100l10-26h44l10 26z" fill="#334155"/>'
                f'<rect x="29" y="25" width="42" height="48" rx="18" fill="#0f172a"/>'
                f'<path d="M33 44c0-10 34-10 34 0l-3 22H36z" fill="#e2e8f0"/>'
                f'<ellipse cx="42" cy="49" rx="4.5" ry="3.5" fill="#0f172a"/><ellipse cx="58" cy="49" rx="4.5" ry="3.5" fill="#0f172a"/>'
                f'<path d="M48 56l2-3 2 3z" fill="#0f172a"/><path d="M41 62h18M45 60v4M50 60v4M55 60v4" stroke="#0f172a" stroke-width="1.5"/>'
                f'<rect x="23" y="40" width="6" height="16" rx="2" fill="#475569"/><rect x="71" y="40" width="6" height="16" rx="2" fill="#475569"/></svg>'
            )
        if variant == 1:  # Soap-style mohawk + tactical gear
            return (
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
                f'<rect width="100" height="100" rx="18" fill="#d6e6dc"/>'
                f'<path d="M18 100l10-26h44l10 26z" fill="#334155"/>'
                f'<circle cx="50" cy="50" r="20" fill="#e6b89c"/>'
                f'<path d="M44 16h12l-2 18h-8z" fill="#1c2733"/>'
                f'<path d="M37 62c4 8 22 8 26 0v6c-4 8-22 8-26 0z" fill="#334155" opacity=".8"/>'
                f'<circle cx="42" cy="49" r="2.3" fill="#1c2733"/><circle cx="58" cy="49" r="2.3" fill="#1c2733"/>'
                f'<path d="M44 60h12" stroke="#1c2733" stroke-width="2" stroke-linecap="round"/></svg>'
            )
        if variant == 2:  # Master Chief-style Spartan helmet
            return (
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
                f'<rect width="100" height="100" rx="18" fill="#e2e8f0"/>'
                f'<path d="M18 100l10-24h44l10 24z" fill="#3f6212"/>'
                f'<rect x="27" y="24" width="46" height="48" rx="14" fill="#4d7c0f"/>'
                f'<polygon points="33,38 67,38 62,54 38,54" fill="#f59e0b" stroke="#78350f" stroke-width="1.5"/>'
                f'<rect x="42" y="60" width="16" height="6" rx="2" fill="#1a2e05"/></svg>'
            )
        if variant == 3:  # Kratos-style pale + red war paint + beard
            return (
                f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
                f'<rect width="100" height="100" rx="18" fill="#f4ddd6"/>'
                f'<path d="M18 100l10-26h44l10 26z" fill="#78350f"/>'
                f'<circle cx="50" cy="48" r="21" fill="#f1f5f9"/>'
                f'<path d="M36 29l7 20-4 14" fill="none" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>'
                f'<path d="M34 57c5 15 27 15 32 0v12c-5 12-27 12-32 0z" fill="#1e293b"/>'
                f'<circle cx="42" cy="48" r="2.2" fill="#1e293b"/><circle cx="58" cy="48" r="2.2" fill="#1e293b"/></svg>'
            )
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
            f'<rect width="100" height="100" rx="18" fill="{bg}"/>'
            f'<path d="M18 100l8-28h48l8 28z" fill="{shirt}"/>'
            f'<rect x="28" y="24" width="44" height="46" rx="16" fill="#1c2733"/>'
            f'<rect x="33" y="38" width="34" height="14" rx="6" fill="{acc}"/>'
            f'<path d="M37 45h10M53 45h10" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>'
        )

    if persona == "cartoon":
        hat = f'<path d="M28 34c2-12 42-12 44 0z" fill="{acc}"/><rect x="24" y="32" width="52" height="6" rx="3" fill="#1c2733"/>' if idx % 2 == 0 else f'<circle cx="50" cy="24" r="7" fill="{acc}"/>'
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
            f'<rect width="100" height="100" rx="18" fill="{bg}"/>'
            f'<path d="M22 100c2-18 14-26 28-26s26 8 28 26z" fill="{shirt}"/>'
            f'<circle cx="50" cy="52" r="22" fill="{skin}"/>'
            f'{hat}<circle cx="41" cy="50" r="3.5" fill="#fff"/><circle cx="59" cy="50" r="3.5" fill="#fff"/>'
            f'<circle cx="42" cy="50" r="1.8" fill="#1c2733"/><circle cx="60" cy="50" r="1.8" fill="#1c2733"/>'
            f'<path d="M41 61q9 7 18 0" fill="none" stroke="#1c2733" stroke-width="2.4" stroke-linecap="round"/></svg>'
        )

    if persona in ("man", "woman"):
        beard = f'<path d="M36 62c4 10 24 10 28 0v8c-4 10-24 10-28 0z" fill="{hair}" opacity=".85"/>' if (persona == "man" and idx % 2 == 0) else ""
        glasses = '<g stroke="#1c2733" stroke-width="2" fill="none"><rect x="34" y="45" width="12" height="9" rx="2"/><rect x="54" y="45" width="12" height="9" rx="2"/><path d="M46 49h8"/></g>' if idx % 3 == 0 else ""
        long_hair = f'<path d="M26 46c0-18 10-28 24-28s24 10 24 28v26H26z" fill="{hair}"/>' if persona == "woman" else ""
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
            f'<rect width="100" height="100" rx="18" fill="{bg}"/>{long_hair}'
            f'<path d="M18 100c2-20 16-28 32-28s30 8 32 28z" fill="{shirt}"/>'
            f'<circle cx="50" cy="48" r="20" fill="{skin}"/>'
            f'<path d="M30 43c6-9 18-12 40-3-4-12-12-18-20-18s-16 6-20 21z" fill="{hair}"/>'
            f'{beard}{glasses}<circle cx="42" cy="49" r="2.3" fill="#1c2733"/><circle cx="58" cy="49" r="2.3" fill="#1c2733"/>'
            f'<path d="M44 60q6 4 12 0" fill="none" stroke="#1c2733" stroke-width="2" stroke-linecap="round"/></svg>'
        )

    # Basic clean monogram / geometric avatar
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
        f'<rect width="100" height="100" rx="18" fill="{bg}"/>'
        f'<circle cx="50" cy="50" r="32" fill="{shirt}"/>'
        f'<circle cx="50" cy="50" r="24" fill="none" stroke="{acc}" stroke-width="2.5" stroke-dasharray="6 4"/>'
        f'<text x="50" y="58" text-anchor="middle" font-family="Inter,sans-serif" font-weight="800" font-size="24" fill="#fff">{initials}</text></svg>'
    )


def ensure_deposit_methods():
    if DepositMethod.objects.exists():
        return
    defaults = [
        ("paypal", "PayPal", DepositMethod.CAT_FIAT, True, "PayPal Email", "payments@broker.example.com", "", "Send as Friends & Family or standard transfer and enter your PayPal transaction ID.", Decimal("50.00"), 1),
        ("cashapp", "Cash App", DepositMethod.CAT_FIAT, True, "Cash App $Cashtag", "$BrokerTreasury", "", "Send USD to the $Cashtag above and include your email in the note.", Decimal("50.00"), 2),
        ("btc", "Bitcoin (BTC)", DepositMethod.CAT_CRYPTO, True, "BTC Deposit Address", "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh", "Bitcoin Mainnet", "Send only BTC on Bitcoin Mainnet. Minimum 2 confirmations.", Decimal("100.00"), 3),
        ("sol", "Solana (SOL)", DepositMethod.CAT_CRYPTO, True, "SOL Deposit Address", "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", "Solana (SPL)", "Send only SOL on the Solana network.", Decimal("50.00"), 4),
        ("eth", "Ethereum (ETH)", DepositMethod.CAT_CRYPTO, True, "ETH Deposit Address", "0x71C7656EC7ab88b098defB751B7401B5f6d8976F", "Ethereum (ERC-20)", "Send only ETH on ERC-20 Mainnet.", Decimal("100.00"), 5),
    ]
    for code, name, cat, active, lbl, val, net, instr, min_amt, order in defaults:
        DepositMethod.objects.create(
            code=code,
            name=name, category=cat, is_active=active,
            account_label=lbl, account_value=val, network=net,
            instructions=instr, min_amount=min_amt, sort_order=order,
        )


def ensure_withdraw_methods():
    if WithdrawMethod.objects.exists():
        return
    defaults = [
        ("paypal", "PayPal", WithdrawMethod.CAT_FIAT, True, "Instant – 24h", "PayPal email", "you@example.com", Decimal("10.00"), Decimal("1000000.00"), 1),
        ("cashapp", "Cash App", WithdrawMethod.CAT_FIAT, True, "Instant – 24h", "Cash App $cashtag", "$yourcashtag", Decimal("10.00"), Decimal("1000000.00"), 2),
        ("btc", "Bitcoin (BTC)", WithdrawMethod.CAT_CRYPTO, True, "~30 min", "Bitcoin (BTC) address", "bc1q... BTC wallet address", Decimal("10.00"), Decimal("1000000.00"), 3),
        ("sol", "Solana (SOL)", WithdrawMethod.CAT_CRYPTO, True, "~2 min", "Solana (SOL) address", "Solana wallet address", Decimal("10.00"), Decimal("1000000.00"), 4),
        ("eth", "Ethereum (ETH)", WithdrawMethod.CAT_CRYPTO, True, "~5 min", "Ethereum (ETH) address", "0x... Ethereum wallet address", Decimal("10.00"), Decimal("1000000.00"), 5),
    ]
    for code, name, cat, active, ptime, lbl, ph, mn, mx, order in defaults:
        WithdrawMethod.objects.create(
            code=code, name=name, category=cat, is_active=active,
            processing_time=ptime, destination_label=lbl, destination_placeholder=ph,
            min_amount=mn, max_amount=mx, sort_order=order,
        )


def ensure_mining_plans():
    if MiningPlan.objects.exists():
        return
    plans = [
        ("Basic Cloud Rig", "BTC", "45 TH/s", Decimal("100.00"), Decimal("499.00"), Decimal("1.40"), 180),
        ("Standard Cloud Rig", "BTC", "140 TH/s", Decimal("500.00"), Decimal("2499.00"), Decimal("1.80"), 180),
        ("Premium Cloud Rig", "BTC", "420 TH/s", Decimal("2500.00"), Decimal("9999.00"), Decimal("2.30"), 180),
        ("Gold Cloud Rig", "BTC", "1.1 PH/s", Decimal("10000.00"), Decimal("24999.00"), Decimal("2.90"), 180),
        ("Diamond Cloud Rig", "BTC", "3.2 PH/s", Decimal("25000.00"), Decimal("250000.00"), Decimal("3.60"), 180),
    ]
    for n, a, h, mn, mx, pct, d in plans:
        MiningPlan.objects.create(
            name=n,
            asset=a,
            hashrate=h,
            min_deposit=mn,
            max_deposit=mx,
            daily_return_pct=pct,
            duration_days=d,
            is_active=True,
        )


def ensure_trading_plans():
    if TradingPlan.objects.exists():
        return
    plans = [
        ("Basic Portfolio", "Basic", "Core FX & Crypto momentum bot", "1:100", Decimal("74.00"), Decimal("250.00"), Decimal("999.00"), Decimal("1.60"), 180),
        ("Standard Portfolio", "Standard", "Multi-asset intraday bot execution", "1:200", Decimal("78.50"), Decimal("1000.00"), Decimal("4999.00"), Decimal("2.20"), 180),
        ("Premium Portfolio", "Premium", "Algorithmic breakout & swing bot", "1:300", Decimal("82.00"), Decimal("5000.00"), Decimal("14999.00"), Decimal("2.90"), 180),
        ("Gold Portfolio", "Gold", "AI commodities & equity index bot", "1:400", Decimal("85.50"), Decimal("15000.00"), Decimal("49999.00"), Decimal("3.60"), 180),
        ("Diamond Portfolio", "Diamond", "Institutional quant arbitrage engine", "1:500", Decimal("90.00"), Decimal("50000.00"), Decimal("250000.00"), Decimal("4.50"), 180),
    ]
    for name, tier, strat, lev, win, mn, mx, pct, days in plans:
        TradingPlan.objects.create(
            name=name,
            tier=tier,
            strategy=strat,
            leverage_boost=lev,
            win_rate_target=win,
            min_deposit=mn,
            max_deposit=mx,
            daily_return_pct=pct,
            duration_days=days,
            is_active=True,
        )


def _avatar_for(idx: int, persona: str, name: str, out_dir: Path) -> str:
    photo_idx = ((idx - 1) % 20) + 1
    photo = out_dir / f"trader_{photo_idx:02d}.jpg"
    if photo.exists():
        return f"images/traders/trader_{photo_idx:02d}.jpg"
    if idx in UNIQUE_MAN_PHOTOS:
        return UNIQUE_MAN_PHOTOS[idx]
    if idx in UNIQUE_WOMAN_PHOTOS:
        return UNIQUE_WOMAN_PHOTOS[idx]
    fname = f"t{idx:03d}.svg"
    (out_dir / fname).write_text(_build_svg(idx, persona, name), encoding="utf-8")
    return f"images/traders/{fname}"


def ensure_copy_traders():
    out_dir = Path(settings.BASE_DIR) / "static" / "images" / "traders"
    out_dir.mkdir(parents=True, exist_ok=True)

    if CopyTrader.objects.exists():
        return

    entries = []
    for i in range(4):
        entries.append((f"{FIRST_M[i]} {LAST_N[i].title()}", "man"))
    for i in range(4):
        entries.append((f"{FIRST_W[i]} {LAST_N[(i + 7) % 20].title()}", "woman"))
    for name in ANIME_NAMES[:4]:
        entries.append((name, "anime"))
    for name in GAME_NAMES[:3]:
        entries.append((name, "game"))
    for name in CARTOON_NAMES[:3]:
        entries.append((name.title(), "cartoon"))
    for name in AVATAR_NAMES[:2]:
        entries.append((name, "avatar"))

    entries = entries[:20]
    existing_names = set(CopyTrader.objects.values_list("name", flat=True))
    syms = ["EUR/USD", "XAU/USD", "BTC/USD", "NAS100", "GBP/USD", "ETH/USD", "SOL/USD"]

    for idx, (name, persona) in enumerate(entries, start=1):
        avatar_path = _avatar_for(idx, persona, name, out_dir)
        if name in existing_names:
            continue

        handle = "@" + "".join(c.lower() for c in name if c.isalnum())[:16] + f"{idx}"
        weekly = Decimal(str(round(18.5 - idx * 0.14 + math.sin(idx) * 1.8, 2)))
        roi = Decimal(str(round(145.0 - idx * 0.95 + math.cos(idx) * 8.0, 2)))
        win = Decimal(str(round(82.0 - (idx % 22) * 0.85, 2)))
        copiers = max(12, int(2400 - idx * 21 + (idx % 7) * 19))
        risk = 2 + (idx % 6)
        aum = Decimal(str(max(25000, 950000 - idx * 8400)))
        daily_ret = Decimal(str(round(max(1.50, 14.0 - idx * 0.45 + math.cos(idx) * 0.5), 2)))

        trader = CopyTrader.objects.create(
            rank=idx,
            name=name,
            handle=handle,
            persona_type=persona,
            avatar_path=avatar_path,
            strategy=STRATEGIES[idx % len(STRATEGIES)],
            win_rate=win,
            roi_pct=roi,
            weekly_pnl_pct=weekly,
            daily_return_pct=daily_ret,
            copiers_count=copiers,
            risk_score=risk,
            aum_usd=aum,
        )
        CopyTrade.objects.create(
            trader=trader,
            symbol=syms[idx % len(syms)],
            side="buy" if idx % 2 == 0 else "sell",
            pnl_pct=Decimal(str(round(0.45 + (idx % 9) * 0.35, 2))),
        )


def ensure_superuser():
    """Create or update default admin superuser from environment variables."""
    import os
    from django.contrib.auth import get_user_model
    from .models import TraderProfile

    User = get_user_model()
    username = os.environ.get("DJANGO_SUPERUSER_USERNAME", "admin").strip() or "admin"
    email = os.environ.get("DJANGO_SUPERUSER_EMAIL", "admin@novavestsafecapital.com").strip() or "admin@novavestsafecapital.com"
    password = os.environ.get("DJANGO_SUPERUSER_PASSWORD", "NovaVestAdmin2026!").strip() or "NovaVestAdmin2026!"

    user = User.objects.filter(username=username).first()
    if not user:
        user = User.objects.create_superuser(username=username, email=email, password=password)
        print(f"[Seed] Created superuser '{username}' ({email}).")
    else:
        changed = False
        if not user.is_staff or not user.is_superuser:
            user.is_staff = True
            user.is_superuser = True
            changed = True
        if os.environ.get("DJANGO_SUPERUSER_FORCE_PASSWORD", "True").lower() in ("true", "1"):
            user.set_password(password)
            changed = True
        if email and user.email != email:
            user.email = email
            changed = True
        if changed:
            user.save()
            print(f"[Seed] Updated superuser '{username}'.")

    TraderProfile.objects.get_or_create(user=user)

