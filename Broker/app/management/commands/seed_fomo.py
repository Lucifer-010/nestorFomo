from decimal import Decimal
import random
from django.core.management.base import BaseCommand
from django.utils.text import slugify
from app.models import DepositWallet, FomoClan, FomoTrader, FomoFeedPost, FomoFeedComment

CLANS_SEED = [
    {
        "name": "Masons",
        "tag": "MSN",
        "description": "High-conviction trench researchers & bluechip swing traders.",
        "avatar_bg": "from-amber-400 to-yellow-600",
        "pnl_7d": Decimal("482910.40"),
        "total_volume": Decimal("18420000.00"),
        "members_count": 12,
    },
    {
        "name": "fnf",
        "tag": "FNF",
        "description": "Friends & Family — private alpha & perp execution desk.",
        "avatar_bg": "from-zinc-700 to-slate-900",
        "pnl_7d": Decimal("319420.10"),
        "total_volume": Decimal("12950000.00"),
        "members_count": 7,
    },
    {
        "name": "Solana Syndicate",
        "tag": "SOL",
        "description": "Early Solana DEX liquidity & graduated meme snipers.",
        "avatar_bg": "from-purple-500 to-indigo-700",
        "pnl_7d": Decimal("264100.00"),
        "total_volume": Decimal("9840000.00"),
        "members_count": 24,
    },
    {
        "name": "Hyperliquid Whales",
        "tag": "HYPE",
        "description": "High-leverage perpetuals orderflow & funding rate arbitrage.",
        "avatar_bg": "from-emerald-400 to-teal-700",
        "pnl_7d": Decimal("218540.75"),
        "total_volume": Decimal("24100000.00"),
        "members_count": 19,
    },
    {
        "name": "Macro Legends",
        "tag": "MCR",
        "description": "Indices, Gold, NVDA & BTC macro cycle positioning.",
        "avatar_bg": "from-blue-500 to-indigo-800",
        "pnl_7d": Decimal("189230.20"),
        "total_volume": Decimal("15200000.00"),
        "members_count": 15,
    },
    {
        "name": "Trench Alpha",
        "tag": "TRN",
        "description": "24/7 onchain narrative hunters & smart money trackers.",
        "avatar_bg": "from-rose-500 to-pink-700",
        "pnl_7d": Decimal("144890.00"),
        "total_volume": Decimal("6720000.00"),
        "members_count": 31,
    },
]

TRADERS_SEED = [
    ("Mudo9453", "Mudo9453", "from-rose-500 to-amber-500", "MU", "👑", "Masons", "Catching asymmetric runners early. Size when conviction is 10/10.", 48210.12, 212330.90, 482910.40, 618420.50, 84200.00, 14200, 42, "2d 6h", 412, "Jun 2026", "BTC", 212330.90, 284.50, ["BTC", "SOL", "HYPE", "WIF"]),
    ("svntseven", "svntseven", "from-sky-400 to-indigo-600", "77", "⚡", "fnf", "Orderflow, perps, and high-beta rotation.", 22410.40, 159273.68, 319420.10, 410800.00, 51000.00, 9800, 88, "14h", 620, "Jul 2026", "HYPE", 159273.68, 190.42, ["HYPE", "SOL-PERP", "ETH"]),
    ("DegenRyu", "DegenRyu", "from-red-600 to-orange-500", "DR", "🔥", "Masons", "Hadouken into generational entries. Closed +392% on STRK.", 18940.00, 146620.05, 294100.50, 356900.20, 112000.00, 11400, 31, "1d 18h", 194, "May 2026", "STRK", 146620.05, 392.34, ["STRK", "BTC", "PEPE"]),
    ("fxcxc", "fxcxc", "from-pink-500 to-purple-600", "FX", "💎", "Masons", "Highest 30d PnL on fomo. Quiet execution.", 31200.50, 118400.00, 267773.23, 540210.00, 92000.00, 28100, 19, "3d 4h", 318, "Apr 2026", "BTC", 141200.00, 68.40, ["BTC", "ETH", "SOL", "BONK"]),
    ("hitscanr", "Mao", "from-emerald-500 to-teal-600", "MA", "", "fnf", "Precision entries only.", 12450.00, 89120.40, 141562.35, 298400.00, 44100.00, 16500, 55, "18h", 276, "Jul 2026", "STRK", 89120.40, 54.20, ["STRK", "BTC", "HYPE"]),
    ("jxnwa", "jeff", "from-violet-500 to-fuchsia-600", "JF", "", "fnf", "Full-time onchain speculator.", 9840.20, 74200.00, 139858.18, 245100.00, 38000.00, 12300, 72, "1d 9h", 405, "Jun 2026", "SOL", 74200.00, 48.90, ["SOL", "WIF", "JUP"]),
    ("yuren477", "余人sama", "from-amber-400 to-orange-600", "余", "", "Solana Syndicate", "Momentum & narrative rotation.", 8120.00, 64100.00, 136002.05, 221900.00, 19400.00, 3900, 28, "2d 1h", 152, "Aug 2026", "DOGE", 64100.00, 112.40, ["DOGE", "BNB", "BTC"]),
    ("lri0o", "irio", "from-cyan-500 to-blue-600", "IR", "", "Solana Syndicate", "Memecoins + bluechip perps.", 6430.00, 58900.00, 134522.63, 198400.00, 28500.00, 17400, 104, "11h", 511, "May 2026", "PEPE", 58900.00, 84.55, ["PEPE", "SOL", "BTC"]),
    ("luckycaties", "LightLing", "from-yellow-400 to-amber-600", "LL", "", "Solana Syndicate", "No fomo but flash", -48665.56, -12400.00, 94210.00, 332563.36, 1255.24, 230, 61, "1d 2h", 288, "Aug 2026", "JUP", 48300.00, 24.10, ["JUP", "BONK", "WIF"]),
    ("shinigamii", "shinigamii", "from-slate-600 to-zinc-900", "SH", "", "Macro Legends", "Stacking not for myself. But for my children.", 1703.26, 18400.00, 62400.00, 88200.00, 14100.00, 1800, 45, "14d", 64, "Jun 2026", "BTC", 1703.26, 8.31, ["BTC", "ETH", "XAU-PERP"]),
    ("frankdegods", "frankdegods", "from-indigo-500 to-purple-700", "FD", "⚡", "Hyperliquid Whales", "High-leverage SOL and BTC perps.", 15400.00, 72300.00, 128400.00, 274000.00, 62000.00, 19200, 84, "6h", 342, "May 2026", "SOL-PERP", 72300.00, 142.80, ["SOL-PERP", "BTC-PERP", "ETH-PERP"]),
    ("masterrcr", "masterrcr", "from-emerald-500 to-cyan-600", "MR", "", "Hyperliquid Whales", "25x ETH perp scalper & liquidity provider.", 11200.00, 61900.00, 114200.00, 195000.00, 31000.00, 6400, 41, "9h", 489, "Jul 2026", "ETH-PERP", 61900.00, 96.40, ["ETH-PERP", "HYPE", "SUI"]),
    ("DonnyDicey", "DonnyDicey", "from-orange-600 to-stone-800", "DD", "🐾", "Trench Alpha", "High-conviction thesis writer & BNB ecosystem scout.", 28900.00, 94500.00, 314000.20, 412000.00, 48000.00, 8700, 53, "5d 3h", 118, "Jun 2026", "BNB", 94500.00, 313.80, ["BNB", "DOGE", "PEPE"]),
    ("FastX", "FastX", "from-blue-500 to-indigo-700", "FX", "", "Macro Legends", "Confirm the $83K retest and hold, then target $88K.", 9400.00, 42100.00, 161127.94, 289000.00, 55000.00, 5100, 29, "4d 1h", 204, "Apr 2026", "BTC", 42100.00, 34.20, ["BTC", "NVDA-PERP", "SPX-PERP"]),
    ("iruletrenches", "Miyamoto", "from-teal-500 to-emerald-700", "MI", "", "Trench Alpha", "Discipline in the trenches.", 5200.00, 38400.00, 88200.00, 142000.00, 22400.00, 4200, 67, "16h", 390, "Jul 2026", "WIF", 38400.00, 71.50, ["WIF", "BONK", "SOL"]),
    ("brezscales", "Brez", "from-fuchsia-500 to-pink-600", "BR", "💲", "Macro Legends", "Scaling into NVDA, TSLA, and Gold perps.", 6800.00, 31900.00, 79400.00, 164000.00, 41000.00, 3100, 34, "3d 12h", 142, "Aug 2026", "NVDA-PERP", 31900.00, 44.10, ["NVDA-PERP", "TSLA-PERP", "XAU-PERP"]),
    ("leo", "leo", "from-amber-500 to-red-600", "LE", "", "Hyperliquid Whales", "Pure momentum. Zero hesitation.", 4100.00, 29800.00, 71200.00, 118500.00, 19200.00, 2900, 58, "1d 1h", 267, "Jun 2026", "SUI", 29800.00, 52.30, ["SUI", "RENDER", "SOL"]),
    ("musashi_dev", "musashi", "from-slate-500 to-indigo-700", "MS", "", "Trench Alpha", "Smart-contract auditor turned full-time trader.", 3400.00, 16165.47, 54900.00, 96400.00, 18000.00, 2100, 39, "2d 4h", 174, "Sep 2026", "RENDER", 16165.47, 38.90, ["RENDER", "ETH", "STRK"]),
]


class Command(BaseCommand):
    help = "Seed Fomo Clans, generated Traders, and initial live Feed posts"

    def handle(self, *args, **options):
        clans_by_name = {}
        for c in CLANS_SEED:
            obj, _ = FomoClan.objects.update_or_create(
                slug=slugify(c["name"]),
                defaults=c,
            )
            clans_by_name[c["name"]] = obj

        for row in TRADERS_SEED:
            (
                handle, name, avatar_bg, avatar_text, badge, clan_name, bio,
                pnl_24h, pnl_7d, pnl_30d, portfolio_value, total_cash,
                followers_count, following_count, avg_hold, trades_count,
                joined_label, top_token, top_trade_pnl, top_trade_pct, holdings,
            ) = row

            positions = [
                {
                    "symbol": top_token,
                    "name": top_token.replace("-PERP", ""),
                    "amount": f"${round(portfolio_value * 0.45):,}",
                    "value": round(portfolio_value * 0.45, 2),
                    "pnlPct": round(top_trade_pct / 4, 2),
                    "avgEntry": "Market",
                    "status": "open",
                    "isPerp": top_token.endswith("-PERP"),
                },
                {
                    "symbol": holdings[1] if len(holdings) > 1 else "BTC",
                    "name": (holdings[1] if len(holdings) > 1 else "BTC").replace("-PERP", ""),
                    "amount": f"${round(portfolio_value * 0.28):,}",
                    "value": round(portfolio_value * 0.28, 2),
                    "pnlPct": round(random.uniform(-12.0, 48.0), 2),
                    "avgEntry": "Market",
                    "status": "open",
                    "isPerp": (holdings[1] if len(holdings) > 1 else "BTC").endswith("-PERP"),
                },
            ]

            FomoTrader.objects.update_or_create(
                handle=handle,
                defaults={
                    "name": name,
                    "avatar_bg": avatar_bg,
                    "avatar_text": avatar_text,
                    "badge": badge,
                    "clan": clans_by_name.get(clan_name),
                    "bio": bio,
                    "pnl_24h": Decimal(str(pnl_24h)),
                    "pnl_7d": Decimal(str(pnl_7d)),
                    "pnl_30d": Decimal(str(pnl_30d)),
                    "portfolio_value": Decimal(str(portfolio_value)),
                    "total_cash": Decimal(str(total_cash)),
                    "followers_count": followers_count,
                    "following_count": following_count,
                    "avg_hold": avg_hold,
                    "trades_count": trades_count,
                    "joined_label": joined_label,
                    "top_token": top_token,
                    "top_trade_pnl": Decimal(str(top_trade_pnl)),
                    "top_trade_pct": Decimal(str(top_trade_pct)),
                    "holdings": holdings,
                    "positions": positions,
                },
            )

        if not FomoFeedPost.objects.exists():
            recap = FomoFeedPost.objects.create(
                post_type=FomoFeedPost.TYPE_RECAP,
                author_name="fomo",
                author_handle="fomo",
                avatar_bg="from-[#4F6BFF] to-[#3B55E6]",
                verified=True,
                pinned=True,
                title="Live Market Recap",
                content="• $BTC and $ETH lead global orderflow while Solana memecoins ($WIF, $BONK, $PEPE) post double-digit 24h momentum.",
                full_content=(
                    "• $BTC and $ETH lead global orderflow while Solana memecoins ($WIF, $BONK, $PEPE) post double-digit 24h momentum.\n\n"
                    "• $STRK’s rally continues with a +29% surge as ZK rollup volumes hit monthly highs.\n\n"
                    "• Macro Perps ($NVDA, $TSLA, $XAU, $SPX) are now live 24/7 with up to 40x leverage and full TradingView Pro charts."
                ),
                likes_count=21,
            )

            thesis = FomoFeedPost.objects.create(
                post_type=FomoFeedPost.TYPE_THESIS,
                author_name="DonnyDicey",
                author_handle="DonnyDicey",
                avatar_bg="from-orange-600 to-stone-800",
                verified=True,
                symbol="BNB",
                token_name="BNB",
                position_value=Decimal("314000.20"),
                pnl_pct=Decimal("313.80"),
                content="Gm fomo,\n\nBitcoin: consolidating\nBNB & Solana ecosystem: higher lows\n\nJust be ready.",
                full_content=(
                    "About to flip some very big names.\n\n"
                    "Every bullet still in the chamber.\n\n"
                    "High-beta majors and onchain DEX liquidity are breaking out simultaneously."
                ),
                likes_count=34,
            )
            FomoFeedComment.objects.create(
                post=thesis,
                author_name="DonnyDicey",
                author_handle="DonnyDicey",
                text="We washed out big sellers easily. Low volume dumps, redistribution into fresh demand. The chart wants higher.",
                likes_count=21,
            )

            FomoFeedPost.objects.create(
                post_type=FomoFeedPost.TYPE_PERP,
                author_name="frankdegods",
                author_handle="frankdegods",
                avatar_bg="from-indigo-500 to-purple-700",
                symbol="SOL-PERP",
                token_name="Solana",
                action="Long",
                leverage=20,
                amount_usd="$12.5K",
                at_price="$106.36",
                content="Opened 20x Long on SOL-PERP",
                likes_count=18,
            )
            FomoFeedPost.objects.create(
                post_type=FomoFeedPost.TYPE_PERP,
                author_name="masterrcr",
                author_handle="masterrcr",
                avatar_bg="from-emerald-500 to-cyan-600",
                symbol="ETH-PERP",
                token_name="Ethereum",
                action="Long",
                leverage=25,
                amount_usd="$60.6K",
                at_price="$2,410.40",
                content="Increased 25x Long on ETH-PERP",
                likes_count=29,
            )

        # Seed default General Deposit Wallets (profile=None -> available to all users)
        default_wallets = [
            ("Solana USDC / SOL", "SOL", "Solana", "Fomo7xKX9pQzSOLDepositWallet888888888888888", "", Decimal("10.00")),
            ("Bitcoin Mainnet", "BTC", "Bitcoin", "bc1qfomo0000generaldepositwallet8888888888", "", Decimal("25.00")),
            ("Ethereum ERC-20", "ETH", "Ethereum", "0xF0m000000000000000000000000000000000DE90", "", Decimal("20.00")),
            ("USDT TRC-20", "USDT", "Tron (TRC-20)", "TFomoGeneralDepositWalletTRC208888888888", "", Decimal("10.00")),
            ("BNB Smart Chain", "BNB", "BNB Chain (BEP-20)", "0xF0m0BNB00000000000000000000000000000BE20", "", Decimal("10.00")),
        ]
        for label, sym, net, addr, memo, min_dep in default_wallets:
            DepositWallet.objects.get_or_create(
                profile=None,
                asset_symbol=sym,
                network=net,
                defaults={
                    "label": label,
                    "address": addr,
                    "memo_tag": memo,
                    "min_deposit": min_dep,
                    "is_active": True,
                },
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {FomoClan.objects.count()} Clans, {FomoTrader.objects.count()} Traders, {DepositWallet.objects.count()} Deposit Wallets, and {FomoFeedPost.objects.count()} Feed posts."
            )
        )
