import json
from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.test import Client, TestCase

from app.email_service import render_fomo_email_html, send_user_action_email
from app.models import (
    AccountTier,
    CashoutRequest,
    TraderProfile,
    WalletConnection,
    ensure_default_account_tiers,
)

User = get_user_model()


class FakeResendResponse:
    status = 200

    def __init__(self, payload: dict):
        self._raw = json.dumps(payload).encode("utf-8")

    def read(self):
        return self._raw

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


class EmailNotificationServiceTests(TestCase):
    def setUp(self):
        ensure_default_account_tiers()
        self.user = User.objects.create_user(
            username="lucifer_test",
            email="ukublessing411@gmail.com",
            password="Password123!",
            first_name="Lucifer",
            last_name="Trader",
        )
        self.profile, _ = TraderProfile.objects.get_or_create(user=self.user)
        self.profile.balance = Decimal("20000.00")
        self.profile.save()
        self.client = Client()
        self.client.force_login(self.user)

    def _post_json(self, url: str, payload: dict):
        return self.client.post(url, data=json.dumps(payload), content_type="application/json")

    def test_html_template_renders_branded_content_and_escapes_html(self):
        html_out = render_fomo_email_html(
            title="Order Filled <BTC>",
            badge="TRADE EXECUTED",
            tone="success",
            greeting_name="Lucifer",
            message="Bought $500 of Bitcoin.",
            highlight_label="ORDER SIZE",
            highlight_value="$500.00",
            details=[("Asset", "BTC"), ("Entry", "$80,000.00")],
        )
        self.assertIn("Fomo Asset", html_out)
        self.assertIn("Order Filled &lt;BTC&gt;", html_out)
        self.assertIn("$500.00", html_out)
        self.assertIn("TRADE EXECUTED", html_out)
        self.assertIn("Hi Lucifer,", html_out)

    @patch("app.email_service.urllib.request.urlopen")
    def test_resend_http_payload_uses_configured_from_and_bearer_token(self, mock_urlopen):
        mock_urlopen.return_value = FakeResendResponse({"id": "re_test_123"})
        res = send_user_action_email(
            self.user,
            subject="Fomo · Test Subject",
            title="Test Title",
            message="Hello from test.",
            sync=True,
        )
        self.assertTrue(res["ok"])
        self.assertEqual(res["id"], "re_test_123")
        req = mock_urlopen.call_args[0][0]
        self.assertEqual(req.full_url, "https://api.resend.com/emails")
        self.assertTrue(req.get_header("Authorization").startswith("Bearer "))
        sent = json.loads(req.data.decode("utf-8"))
        self.assertEqual(sent["to"], ["ukublessing411@gmail.com"])
        self.assertIn("service@fomoasset.com", sent["from"])
        self.assertEqual(sent["subject"], "Fomo · Test Subject")
        self.assertIn("<!DOCTYPE html>", sent["html"])

    @patch("app.email_service._send_resend_http")
    def test_all_major_user_actions_trigger_styled_emails(self, mock_send):
        mock_send.return_value = {"ok": True, "id": "re_mock"}

        # 1. Login
        self._post_json("/api/auth/login/", {"identifier": "lucifer_test", "password": "Password123!"})
        self.assertTrue(any("Sign-In" in c.args[1] for c in mock_send.call_args_list))

        # 2. Trade Open + Partial Sell
        r_trade = self._post_json(
            "/api/fomo/trade/",
            {"symbol": "BTC", "name": "Bitcoin", "isPerp": False, "side": "Long", "leverage": 1, "amountUsd": 200, "price": 80000},
        )
        self.assertEqual(r_trade.status_code, 201)
        pos_id = r_trade.json()["position"]["id"]
        self.assertTrue(any("Order Filled" in c.args[1] for c in mock_send.call_args_list))

        r_close = self._post_json(f"/api/fomo/positions/{pos_id}/close/", {"sellPct": 100})
        self.assertEqual(r_close.status_code, 200)
        self.assertTrue(any("Position Sold" in c.args[1] for c in mock_send.call_args_list))

        # 3. Deposit Submit
        r_dep = self._post_json("/api/fomo/cash/deposit/", {"amountUsd": 500, "method": "USDC Solana"})
        self.assertEqual(r_dep.status_code, 201)
        self.assertTrue(any("Deposit" in c.args[1] for c in mock_send.call_args_list))

        # 4. Wallet Connection Submit & Cashout Pending + Failed Auto-Refund
        r_wc = self._post_json(
            "/api/fomo/wallet-connection/submit/",
            {"provider": "Phantom", "network": "Solana", "publicAddress": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"},
        )
        self.assertEqual(r_wc.status_code, 201)
        self.assertTrue(any("Validating connected wallet" in c.args[1] for c in mock_send.call_args_list))

        wc = WalletConnection.objects.get(id=r_wc.json()["walletConnection"]["id"])
        wc.status = WalletConnection.STATUS_APPROVED
        wc.save()

        r_co = self._post_json(
            "/api/fomo/cash/cashout/",
            {"method": "crypto", "network": "Solana", "destination": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", "amountUsd": 100},
        )
        self.assertEqual(r_co.status_code, 201)
        self.assertTrue(any("Cashout pending" in c.args[1] for c in mock_send.call_args_list))

        co = CashoutRequest.objects.get(id=r_co.json()["cashout"]["id"])
        co.status = CashoutRequest.STATUS_FAILED
        co.save()
        self.assertTrue(any("refunded" in c.args[1].lower() for c in mock_send.call_args_list))

        # 5. Tier Upgrade
        silver = AccountTier.objects.get(level=2)
        r_up = self._post_json("/api/fomo/tiers/upgrade/", {"tierId": silver.id})
        self.assertEqual(r_up.status_code, 200)
        self.assertTrue(any("Upgraded to Silver" in c.args[1] for c in mock_send.call_args_list))

        # 6. Reward Claim
        r_rew = self._post_json("/api/fomo/rewards/claim/", {"milestoneKey": "welcome_bonus"})
        self.assertEqual(r_rew.status_code, 201)
        self.assertTrue(any("Reward" in c.args[1] for c in mock_send.call_args_list))

        # 7. Password Change
        r_pw = self._post_json("/api/fomo/security/password/", {"currentPassword": "Password123!", "newPassword": "NewPassword123!"})
        self.assertEqual(r_pw.status_code, 200)
        self.assertTrue(any("Password Was Changed" in c.args[1] for c in mock_send.call_args_list))

        # Confirm every email targeted ukublessing411@gmail.com
        for call_obj in mock_send.call_args_list:
            self.assertEqual(call_obj.args[0], "ukublessing411@gmail.com")
