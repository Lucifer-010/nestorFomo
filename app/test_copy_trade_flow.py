from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import Client, TestCase

from .models import AdminManagedTrade, FomoTrader, FomoTraderFollow, TraderProfile

User = get_user_model()


class CopyTradeFlowTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="copytester",
            email="copytester@example.com",
            password="Password123!",
            first_name="Copy",
        )
        self.profile, _ = TraderProfile.objects.get_or_create(user=self.user)
        self.profile.balance = Decimal("2000.00")
        self.profile.save(update_fields=["balance"])

        self.trader_low = FomoTrader.objects.create(
            handle="alpha_low",
            name="Alpha Low",
            min_copy_amount=Decimal("100.00"),
            pnl_7d=Decimal("4200.00"),
        )
        self.trader_whale = FomoTrader.objects.create(
            handle="whale_vip",
            name="Whale VIP",
            min_copy_amount=Decimal("500.00"),
            pnl_7d=Decimal("18500.00"),
        )

        self.client = Client()
        self.client.force_login(self.user)

    @patch("app.email_service._send_resend_http", return_value={"ok": True, "id": "mock_email_1"})
    def test_per_trader_min_copy_amount_and_following_state(self, mock_resend):
        # 1. Below Whale VIP minimum ($500) -> rejected
        resp = self.client.post(
            f"/api/fomo/traders/{self.trader_whale.handle}/follow/",
            data={"action": "copy", "copyAmount": 250},
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("$500.00", resp.json()["error"])

        # 2. Valid copy amount for Whale VIP ($600) -> succeeds & deducts balance
        resp = self.client.post(
            f"/api/fomo/traders/{self.trader_whale.handle}/follow/",
            data={"action": "copy", "copyAmount": 600},
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data["ok"])
        self.assertTrue(data["following"])
        self.assertTrue(data["isCopying"])
        self.assertEqual(data["copyAmount"], 600.0)
        self.assertEqual(data["tokensCash"], 1400.0)

        # 3. Follow-only Alpha Low (no copy)
        resp_follow = self.client.post(
            f"/api/fomo/traders/{self.trader_low.handle}/follow/",
            data={"action": "follow"},
            content_type="application/json",
        )
        self.assertEqual(resp_follow.status_code, 200)
        self.assertTrue(resp_follow.json()["following"])
        self.assertFalse(resp_follow.json()["isCopying"])

        # 4. Portfolio state exposes both fomoFollows and active copyTrades
        pf_resp = self.client.get("/api/fomo/portfolio/")
        self.assertEqual(pf_resp.status_code, 200)
        pf = pf_resp.json()
        self.assertEqual(len(pf["fomoFollows"]), 2)
        copying_items = [f for f in pf["fomoFollows"] if f["isCopying"]]
        self.assertEqual(len(copying_items), 1)
        self.assertEqual(copying_items[0]["traderHandle"], "whale_vip")
        self.assertEqual(copying_items[0]["copyAmount"], 600.0)
        self.assertEqual(copying_items[0]["minCopyAmount"], 500.0)
        self.assertTrue(any(c["traderHandle"] == "whale_vip" for c in pf["copyTrades"]))

        # 5. Stop copying refunds $600 back to balance while keeping follow
        stop_resp = self.client.post(
            f"/api/fomo/traders/{self.trader_whale.handle}/follow/",
            data={"action": "stop_copy"},
            content_type="application/json",
        )
        self.assertEqual(stop_resp.status_code, 200)
        self.assertTrue(stop_resp.json()["following"])
        self.assertFalse(stop_resp.json()["isCopying"])
        self.assertEqual(stop_resp.json()["tokensCash"], 2000.0)

    @patch("app.email_service._send_resend_http", return_value={"ok": True, "id": "mock_email_2"})
    def test_admin_trade_sends_copytrade_email_without_mentioning_admin(self, mock_resend):
        # User is actively copying Whale VIP with $600
        FomoTraderFollow.objects.create(
            profile=self.profile,
            trader=self.trader_whale,
            is_copying=True,
            copy_amount=Decimal("600.00"),
        )

        # Admin books a trade for the user (even without explicitly picking copy_trader -> auto-attributed!)
        trade = AdminManagedTrade.objects.create(
            profile=self.profile,
            symbol="SOL-PERP",
            trade_type=AdminManagedTrade.TYPE_PERP,
            side="Long",
            leverage=10,
            invested_usd=Decimal("600.00"),
            entry_price=Decimal("185.500000"),
            tp_price=Decimal("210.000000"),
            sl_price=Decimal("175.000000"),
            status=AdminManagedTrade.STATUS_OPEN,
            admin_note="Internal admin desk entry",
        )

        self.assertEqual(trade.copy_trader_id, self.trader_whale.id)
        self.assertEqual(mock_resend.call_count, 1)

        to_email, subject, html_body, text_body = mock_resend.call_args[0]
        self.assertEqual(to_email, "copytester@example.com")
        self.assertIn("Whale VIP", subject)
        self.assertIn("SOL-PERP", subject)
        self.assertIn("$600.00", html_body)
        self.assertIn("Whale VIP", html_body)
        self.assertIn("10x", html_body)
        self.assertNotIn("admin", subject.lower())
        self.assertNotIn("admin", html_body.lower())
        self.assertNotIn("administrator", html_body.lower())

        # Now close & settle trade with +$180 PnL
        mock_resend.reset_mock()
        trade.pnl_usd = Decimal("180.00")
        trade.status = AdminManagedTrade.STATUS_CLOSED
        trade.save()

        self.profile.refresh_from_db()
        self.assertEqual(self.profile.balance, Decimal("2180.00"))
        self.assertEqual(mock_resend.call_count, 1)

        _, close_subject, close_html, _ = mock_resend.call_args[0]
        self.assertIn("Copy Trade Closed", close_subject)
        self.assertIn("+$180.00", close_html)
        self.assertIn("$600.00", close_html)
        self.assertIn("Whale VIP", close_html)
        self.assertNotIn("admin", close_subject.lower())
        self.assertNotIn("admin", close_html.lower())
        self.assertNotIn("administrator", close_html.lower())
