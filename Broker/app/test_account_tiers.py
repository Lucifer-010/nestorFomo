import json
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import Client, TestCase

from app.models import (
    AccountTier,
    CashoutRequest,
    FomoPosition,
    TraderProfile,
    Transaction,
    UserNotification,
    WalletConnection,
    ensure_default_account_tiers,
)

User = get_user_model()


class AccountTierUpgradeAndBenefitsTests(TestCase):
    def setUp(self):
        ensure_default_account_tiers()
        self.user = User.objects.create_user(
            username="tier_tester",
            email="tier_tester@example.com",
            password="Password123!",
            first_name="Tier",
            last_name="Tester",
        )
        self.profile, _ = TraderProfile.objects.get_or_create(user=self.user)
        self.profile.balance = Decimal("30000.00")
        self.profile.perps_balance = Decimal("5000.00")
        self.profile.save()
        self.wallet = WalletConnection.objects.create(
            profile=self.profile,
            provider="MetaMask",
            network="Ethereum",
            public_address="0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
            status=WalletConnection.STATUS_APPROVED,
        )

        self.client = Client()
        self.client.force_login(self.user)

    def _post_json(self, url: str, payload: dict):
        return self.client.post(url, data=json.dumps(payload), content_type="application/json")

    def test_five_default_tiers_seeded_and_listed(self):
        resp = self.client.get("/api/fomo/tiers/")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data["ok"])
        self.assertEqual(len(data["tiers"]), 5)
        self.assertEqual([t["level"] for t in data["tiers"]], [1, 2, 3, 4, 5])
        self.assertEqual(data["currentTier"]["level"], 1)
        self.assertEqual(data["currentTier"]["slug"], "starter")

    def test_upgrade_deducts_balance_logs_tx_and_rejects_downgrade_or_low_balance(self):
        silver = AccountTier.objects.get(level=2)
        resp = self._post_json("/api/fomo/tiers/upgrade/", {"tierId": silver.id})
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data["ok"])
        self.assertEqual(data["currentTier"]["level"], 2)

        self.profile.refresh_from_db()
        self.assertEqual(self.profile.account_tier_id, silver.id)
        self.assertEqual(self.profile.balance, Decimal("29750.00"))
        self.assertTrue(Transaction.objects.filter(profile=self.profile, note__icontains="Silver").exists())
        self.assertTrue(UserNotification.objects.filter(profile=self.profile, title__icontains="Silver").exists())

        # Same tier or lower tier must be rejected
        starter = AccountTier.objects.get(level=1)
        resp_down = self._post_json("/api/fomo/tiers/upgrade/", {"tierId": starter.id})
        self.assertEqual(resp_down.status_code, 400)

        # Insufficient balance must be rejected
        self.profile.balance = Decimal("100.00")
        self.profile.perps_balance = Decimal("0.00")
        self.profile.save()
        diamond = AccountTier.objects.get(level=5)
        resp_low = self._post_json("/api/fomo/tiers/upgrade/", {"tierId": diamond.id})
        self.assertEqual(resp_low.status_code, 400)
        self.assertIn("Insufficient balance", resp_low.json()["error"])

    def test_benefit_max_leverage_enforced_and_unlocked_on_upgrade(self):
        # Tier 1 Starter has 10x max leverage -> 25x must be blocked
        trade_payload = {
            "symbol": "BTC-PERP",
            "name": "Bitcoin",
            "isPerp": True,
            "side": "Long",
            "leverage": 25,
            "amountUsd": 100,
            "price": 80000,
        }
        blocked = self._post_json("/api/fomo/trade/", trade_payload)
        self.assertEqual(blocked.status_code, 400)
        self.assertIn("10x", blocked.json()["error"])

        # Upgrade to Tier 3 Gold (30x max leverage)
        gold = AccountTier.objects.get(level=3)
        up = self._post_json("/api/fomo/tiers/upgrade/", {"tierId": gold.id})
        self.assertEqual(up.status_code, 200)

        # Now 25x perp trade succeeds
        allowed = self._post_json("/api/fomo/trade/", trade_payload)
        self.assertEqual(allowed.status_code, 201)
        self.assertTrue(allowed.json()["ok"])
        self.assertEqual(FomoPosition.objects.filter(profile=self.profile, leverage=25).count(), 1)

    def test_benefit_cashout_fee_and_daily_limit_enforced_and_upgraded(self):
        # Tier 1 Starter: $5,000 daily limit, 1.50% fee
        over_limit = self._post_json(
            "/api/fomo/cash/cashout/",
            {"method": "crypto", "network": "Solana", "destination": "So111111111111111111111111", "amountUsd": 10000},
        )
        self.assertEqual(over_limit.status_code, 400)
        self.assertIn("daily cashout limit", over_limit.json()["error"])

        # Valid $1,000 cashout on Tier 1 pays 1.50% = $15.00 fee
        t1_co = self._post_json(
            "/api/fomo/cash/cashout/",
            {"method": "crypto", "network": "Solana", "destination": "So111111111111111111111111", "amountUsd": 1000},
        )
        self.assertEqual(t1_co.status_code, 201)
        self.assertEqual(t1_co.json()["cashout"]["feeUsd"], 15.0)
        self.assertEqual(t1_co.json()["cashout"]["netAmountUsd"], 985.0)

        # Upgrade to Tier 5 Diamond: $1,000,000 daily limit, 0.00% fee
        diamond = AccountTier.objects.get(level=5)
        up = self._post_json("/api/fomo/tiers/upgrade/", {"tierId": diamond.id})
        self.assertEqual(up.status_code, 200)

        # Now $10,000 cashout succeeds with $0.00 fee!
        t5_co = self._post_json(
            "/api/fomo/cash/cashout/",
            {"method": "crypto", "network": "Solana", "destination": "So111111111111111111111111", "amountUsd": 10000},
        )
        self.assertEqual(t5_co.status_code, 201)
        self.assertEqual(t5_co.json()["cashout"]["feeUsd"], 0.0)
        self.assertEqual(t5_co.json()["cashout"]["netAmountUsd"], 10000.0)
        self.assertEqual(CashoutRequest.objects.filter(profile=self.profile).count(), 2)

    def test_benefit_referral_commission_and_reward_milestone_boost(self):
        # Tier 1 Starter: 20% referral commission, 0% milestone bonus -> Welcome Bonus = $10.00
        r1 = self.client.get("/api/fomo/rewards/").json()
        self.assertEqual(r1["commissionPct"], 20)
        welcome_t1 = next(m for m in r1["milestones"] if m["key"] == "welcome_bonus")
        self.assertEqual(welcome_t1["amountUsd"], 10.0)

        # Upgrade to Tier 5 Diamond: 40% referral commission, +100% milestone bonus -> Welcome Bonus = $20.00
        diamond = AccountTier.objects.get(level=5)
        self._post_json("/api/fomo/tiers/upgrade/", {"tierId": diamond.id})

        r5 = self.client.get("/api/fomo/rewards/").json()
        self.assertEqual(r5["commissionPct"], 40)
        self.assertEqual(r5["rewardBonusPct"], 100)
        welcome_t5 = next(m for m in r5["milestones"] if m["key"] == "welcome_bonus")
        self.assertEqual(welcome_t5["amountUsd"], 20.0)

        # Claiming welcome_bonus actually credits $20.00
        self.profile.refresh_from_db()
        bal_before = self.profile.balance
        claim = self._post_json("/api/fomo/rewards/claim/", {"milestoneKey": "welcome_bonus"})
        self.assertEqual(claim.status_code, 201)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.balance, bal_before + Decimal("20.00"))

    def test_admin_customization_applies_immediately(self):
        # Admin customizes Tier 1 Starter to allow 35x leverage and 0.25% cashout fee
        starter = AccountTier.objects.get(level=1)
        starter.max_leverage = 35
        starter.cashout_fee_pct = Decimal("0.25")
        starter.save()

        # 30x trade now succeeds on Tier 1 without upgrading
        resp_trade = self._post_json(
            "/api/fomo/trade/",
            {"symbol": "ETH-PERP", "name": "Ethereum", "isPerp": True, "side": "Long", "leverage": 30, "amountUsd": 50, "price": 3000},
        )
        self.assertEqual(resp_trade.status_code, 201)

        # Cashout fee reflects customized 0.25% ($2.50 on $1,000)
        resp_co = self._post_json(
            "/api/fomo/cash/cashout/",
            {"method": "crypto", "network": "Ethereum", "destination": "0x1234567890abcdef", "amountUsd": 1000},
        )
        self.assertEqual(resp_co.status_code, 201)
        self.assertEqual(resp_co.json()["cashout"]["feeUsd"], 2.5)

    def test_cashout_requires_approved_connected_wallet(self):
        # Remove approved wallet -> cashout must be blocked with 403
        self.wallet.delete()
        blocked = self._post_json(
            "/api/fomo/cash/cashout/",
            {"method": "crypto", "network": "Ethereum", "destination": "0x1234567890abcdef", "amountUsd": 100},
        )
        self.assertEqual(blocked.status_code, 403)
        self.assertEqual(blocked.json().get("code"), "wallet_not_verified")

        # Submitting a seed phrase or private key must be rejected
        bad_seed = self._post_json(
            "/api/fomo/wallet-connection/submit/",
            {"provider": "MetaMask", "network": "Ethereum", "publicAddress": "word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11 word12"},
        )
        self.assertEqual(bad_seed.status_code, 400)

        # Submitting a valid public address creates a pending wallet -> still blocked until admin approves
        sub = self._post_json(
            "/api/fomo/wallet-connection/submit/",
            {"provider": "Phantom", "network": "Solana", "publicAddress": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"},
        )
        self.assertEqual(sub.status_code, 201)
        self.assertEqual(sub.json()["walletConnection"]["status"], "pending")

        still_blocked = self._post_json(
            "/api/fomo/cash/cashout/",
            {"method": "crypto", "network": "Solana", "destination": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", "amountUsd": 100},
        )
        self.assertEqual(still_blocked.status_code, 403)

        # Admin approves wallet -> cashout succeeds!
        wc = WalletConnection.objects.get(id=sub.json()["walletConnection"]["id"])
        wc.status = WalletConnection.STATUS_APPROVED
        wc.save()

        allowed = self._post_json(
            "/api/fomo/cash/cashout/",
            {"method": "crypto", "network": "Solana", "destination": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", "amountUsd": 100},
        )
        self.assertEqual(allowed.status_code, 201)
