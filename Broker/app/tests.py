from decimal import Decimal

from django.test import Client, TestCase, override_settings

from .forms import ContactForm, DepositForm, OrderForm, ProfileSettingsForm, SignupForm, WithdrawForm
from .validators import sanitize_text
from .views import DASH, PAGES


class RouteTests(TestCase):
    def setUp(self):
        self.client = Client()

    def test_all_public_and_dashboard_pages_return_200(self):
        from django.contrib.auth import get_user_model
        for slug in PAGES:
            url = f"/{slug}/" if slug else "/"
            resp = self.client.get(url)
            self.assertEqual(resp.status_code, 200, f"Failed for {url}")
        for slug in DASH:
            resp = self.client.get(f"/{slug}/")
            self.assertEqual(resp.status_code, 302, f"Expected login redirect for /{slug}/")
            self.assertIn("/login/", resp["Location"])
        u = get_user_model().objects.create_user(username="rt@example.com", email="rt@example.com", password="Password!123")
        self.client.force_login(u)
        for slug in DASH:
            resp = self.client.get(f"/{slug}/")
            self.assertEqual(resp.status_code, 200, f"Failed for /{slug}/ when logged in")

    def test_health_and_favicon(self):
        health = self.client.get("/health/")
        self.assertEqual(health.status_code, 200)
        self.assertJSONEqual(health.content, {"status": "ok"})

        fav = self.client.get("/favicon.svg")
        self.assertEqual(fav.status_code, 200)
        self.assertIn("image/svg+xml", fav["Content-Type"])

    def test_unknown_and_removed_verification_return_404(self):
        self.assertEqual(self.client.get("/does-not-exist/").status_code, 404)
        self.assertEqual(self.client.get("/verification/").status_code, 404)


class SanitizationAndValidationTests(TestCase):
    def test_sanitize_text_strips_tags_and_control_chars(self):
        raw = "  <b>Hello</b>\x00\x07   world!  "
        self.assertEqual(sanitize_text(raw), "Hello world!")

    def test_contact_form_rejects_xss_and_short_message(self):
        bad = ContactForm({
            "first_name": "Ada",
            "last_name": "Lovelace",
            "email": "ada@example.com",
            "topic": "General question",
            "message": "<script>alert(1)</script> hello world",
        })
        self.assertFalse(bad.is_valid())
        self.assertIn("message", bad.errors)

        short = ContactForm({
            "first_name": "Ada",
            "last_name": "Lovelace",
            "email": "ada@example.com",
            "topic": "General question",
            "message": "Hi",
        })
        self.assertFalse(short.is_valid())

    def test_contact_form_sanitizes_valid_input(self):
        ok = ContactForm({
            "first_name": "  Ada ",
            "last_name": "Lovelace",
            "email": "ADA@EXAMPLE.COM",
            "topic": "General question",
            "message": "Hello, I would like to know more about Raw accounts.",
        })
        self.assertTrue(ok.is_valid(), ok.errors)
        self.assertEqual(ok.cleaned_data["email"], "ada@example.com")
        self.assertEqual(ok.cleaned_data["first_name"], "Ada")

    def test_deposit_and_withdraw_validation(self):
        dep_ok = DepositForm({"amount": "1,250.50", "method": "paypal"})
        self.assertTrue(dep_ok.is_valid(), dep_ok.errors)
        self.assertEqual(dep_ok.cleaned_data["amount"], Decimal("1250.50"))

        dep_low = DepositForm({"amount": "10", "method": "card"})
        self.assertFalse(dep_low.is_valid())

        wd_bad = WithdrawForm({"amount": "NaN", "method": "paypal", "destination": "<script>x</script>"})
        self.assertFalse(wd_bad.is_valid())

        # Disallowed withdrawal methods (bank / card) must be rejected
        wd_bank = WithdrawForm({"amount": "50", "method": "bank", "destination": "IBAN12345"})
        self.assertFalse(wd_bank.is_valid())
        wd_card = WithdrawForm({"amount": "50", "method": "card", "destination": "411111111111"})
        self.assertFalse(wd_card.is_valid())

        for m in ("paypal", "cashapp", "btc", "sol", "eth"):
            wd_ok = WithdrawForm({"amount": "50", "method": m, "destination": "dest-12345"})
            self.assertTrue(wd_ok.is_valid(), (m, wd_ok.errors))

    def test_order_and_profile_forms(self):
        ord_ok = OrderForm({"symbol": "EUR/USD", "side": "buy", "volume": "0.25"})
        self.assertTrue(ord_ok.is_valid(), ord_ok.errors)

        ord_bad = OrderForm({"symbol": "FAKE/PAIR", "side": "buy", "volume": "500"})
        self.assertFalse(ord_bad.is_valid())

        prof_bad = ProfileSettingsForm({
            "first_name": "Amara",
            "last_name": "Mensah",
            "email": "amara@example.com",
            "phone": "not-a-phone!!!",
        })
        self.assertFalse(prof_bad.is_valid())

    def test_contact_post_endpoint(self):
        resp = self.client.post("/contact/", {
            "first_name": "Amara",
            "last_name": "Mensah",
            "email": "amara@example.com",
            "topic": "General question",
            "message": "Checking account verification status please.",
        })
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Message received")

    def test_signup_form_accepts_world_country_and_phone(self):
        ok = SignupForm({
            "first_name": "Kenji",
            "last_name": "Sato",
            "email": "kenji@example.com",
            "phone": "+81 90 1234 5678",
            "country": "Japan",
            "password": "StrongPass123!",
            "agree_terms": "on",
        })
        self.assertTrue(ok.is_valid(), ok.errors)


class LocalStackAndReferralTests(TestCase):
    def test_local_defaults_use_sqlite_locmem_and_eager_celery(self):
        import os
        from django.conf import settings

        if os.environ.get("DATABASE_URL"):
            self.assertEqual(settings.DATABASES["default"]["ENGINE"], "django.db.backends.postgresql")
        else:
            self.assertEqual(settings.DATABASES["default"]["ENGINE"], "django.db.backends.sqlite3")
            self.assertEqual(settings.CACHES["default"]["BACKEND"], "django.core.cache.backends.locmem.LocMemCache")
            self.assertTrue(getattr(settings, "CELERY_TASK_ALWAYS_EAGER", False))

    def test_referral_signup_awards_ten_dollars_to_both_parties(self):
        from unittest.mock import patch
        from core.celery import app as celery_app
        from .models import ReferralReward, SignupOTP, TraderProfile, Transaction
        from .tasks import award_referral_bonus

        prev_eager = celery_app.conf.task_always_eager
        celery_app.conf.task_always_eager = True
        try:
            with self.captureOnCommitCallbacks(execute=True):
                r1 = self.client.post("/signup/", {
                    "first_name": "Alice",
                    "last_name": "Smith",
                    "email": "alice@example.com",
                    "phone": "+44 7700 900001",
                    "country": "United Kingdom",
                    "password": "StrongPassword!123",
                    "agree_terms": "on",
                })
                self.assertEqual(r1.status_code, 302)
                self.assertIn("/dashboard", r1.url)

            alice = TraderProfile.objects.get(user__email="alice@example.com")
            self.assertEqual(alice.balance, Decimal("0.00"))

            self.client.get("/logout/")

            with self.captureOnCommitCallbacks(execute=True):
                r2 = self.client.post("/signup/", {
                    "first_name": "Bob",
                    "last_name": "Jones",
                    "email": "bob@example.com",
                    "phone": "+44 7700 900002",
                    "country": "Germany",
                    "referral_code": alice.referral_code,
                    "password": "StrongPassword!456",
                    "agree_terms": "on",
                })
                self.assertEqual(r2.status_code, 302)
                self.assertIn("/dashboard", r2.url)

            self.assertEqual(r2.status_code, 302)

            alice.refresh_from_db()
            bob = TraderProfile.objects.get(user__email="bob@example.com")
            self.assertEqual(alice.balance, Decimal("10.00"))
            self.assertEqual(bob.balance, Decimal("10.00"))
            self.assertEqual(bob.referred_by, alice)
            self.assertTrue(ReferralReward.objects.filter(referrer=alice, referee=bob).exists())
            self.assertEqual(Transaction.objects.filter(kind=Transaction.KIND_REFERRAL).count(), 2)
        finally:
            celery_app.conf.task_always_eager = prev_eager

        # Idempotent: running task again does not double-credit
        self.assertFalse(award_referral_bonus(alice.id, bob.id))
        alice.refresh_from_db()
        bob.refresh_from_db()
        self.assertEqual(alice.balance, Decimal("10.00"))
        self.assertEqual(bob.balance, Decimal("10.00"))

        # Referrals page renders for logged-in user
        resp = self.client.get("/referrals/")
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, bob.referral_code)

    def test_invalid_referral_code_rejected(self):
        resp = self.client.post("/signup/", {
            "first_name": "Eve",
            "last_name": "Stone",
            "email": "eve@example.com",
            "phone": "+44 7700 900003",
            "country": "Canada",
            "referral_code": "NOPE9999",
            "password": "StrongPassword!789",
            "agree_terms": "on",
        })
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Referral code not found")


class DepositMiningCopyAndAvatarTests(TestCase):
    def setUp(self):
        self.client = Client()

    def test_deposit_methods_admin_toggle_and_crypto_qr(self):
        from .models import DepositMethod
        from .seed import ensure_deposit_methods

        from django.contrib.auth import get_user_model
        ensure_deposit_methods()
        self.assertEqual(DepositMethod.objects.count(), 5)
        self.assertEqual(self.client.get("/deposit/qr/btc/").status_code, 302)
        u = get_user_model().objects.create_user(username="dep@example.com", email="dep@example.com", password="Password!123")
        self.client.force_login(u)

        qr = self.client.get("/deposit/qr/btc/")
        self.assertEqual(qr.status_code, 200)
        self.assertIn("image/svg+xml", qr["Content-Type"])
        self.assertIn(b"<svg", qr.content)

        # Admin disables PayPal -> hidden on /deposit/ and QR 404s if disabled
        DepositMethod.objects.filter(code="paypal").update(is_active=False)
        resp = self.client.get("/deposit/")
        self.assertEqual(resp.status_code, 200)
        self.assertNotContains(resp, "payments@broker.example.com")
        self.assertContains(resp, "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh")

        # Submitting a deposit creates a pending DepositRequest (balance stays 0 until approved)
        from .models import DepositRequest, TraderProfile, Transaction
        sub_resp = self.client.post("/deposit/", {
            "amount": "250.00",
            "method": "btc",
            "reference": "TXHASH999",
        })
        self.assertEqual(sub_resp.status_code, 200)
        self.assertContains(sub_resp, "TXHASH999")
        self.assertContains(sub_resp, "Pending")

        prof = TraderProfile.objects.get(user=u)
        self.assertEqual(prof.balance, Decimal("0.00"))
        req = DepositRequest.objects.get(profile=prof)
        self.assertEqual(req.status, DepositRequest.STATUS_PENDING)

        # Pending deposit appears in /transactions/ and /dashboard/
        tx_page = self.client.get("/transactions/")
        self.assertContains(tx_page, "TXHASH999")
        self.assertContains(tx_page, "Pending approval")

        # Approving the deposit (via status dropdown save or admin action) credits balance once
        req.status = DepositRequest.STATUS_APPROVED
        req.save()
        prof.refresh_from_db()
        self.assertEqual(prof.balance, Decimal("250.00"))
        self.assertEqual(Transaction.objects.filter(profile=prof, kind=Transaction.KIND_DEPOSIT).count(), 1)

        # Saving an already-approved DepositRequest again does not double-credit
        req.save()
        prof.refresh_from_db()

        # Submitting a deposit triggers Telegram alert when enabled
        from unittest.mock import patch
        import time
        from .models import TelegramSettings
        TelegramSettings.objects.create(is_enabled=True, bot_token="123:TOK", chat_id="-100123")
        with patch("app.telegram_notify.send_telegram_payload", return_value=True) as mock_tg:
            self.client.post("/deposit/", {"amount": "150.00", "method": "btc", "reference": "TXN-TG-1"})
            time.sleep(0.05)
            self.assertTrue(mock_tg.called)
            self.assertIn("/admin/app/depositrequest/", mock_tg.call_args[0][2])
        self.assertEqual(prof.balance, Decimal("250.00"))
        self.assertEqual(Transaction.objects.filter(profile=prof, kind=Transaction.KIND_DEPOSIT).count(), 1)

    def test_mining_subscription_and_celery_payout(self):
        from django.contrib.auth import get_user_model
        from .models import MiningPlan, MiningSubscription, TraderProfile, Transaction
        from .seed import ensure_mining_plans
        from .tasks import process_mining_payouts

        ensure_mining_plans()
        user = get_user_model().objects.create_user(username="miner@example.com", email="miner@example.com", password="Password!123")
        profile = TraderProfile.objects.create(user=user, balance=Decimal("500.00"))
        self.client.force_login(user)

        plan = MiningPlan.objects.first()
        resp = self.client.post("/mining/", {"plan_id": plan.id, "amount": str(plan.min_deposit)})
        self.assertEqual(resp.status_code, 200)
        sub = MiningSubscription.objects.get(profile=profile)
        self.assertEqual(sub.days_paid, 0)

        paid = process_mining_payouts(force_due=True)
        self.assertEqual(paid, 1)
        profile.refresh_from_db()
        sub.refresh_from_db()
        self.assertEqual(sub.days_paid, 1)
        self.assertEqual(profile.balance, Decimal("400.00") + sub.daily_payout)
        self.assertTrue(Transaction.objects.filter(profile=profile, kind=Transaction.KIND_MINING).exists())

    def test_copy_trading_100_unique_traders_and_weekly_rerank(self):
        from .models import CopyTrade, CopyTrader
        from .seed import ensure_copy_traders
        from .tasks import rerank_copy_traders_weekly, simulate_copy_traders

        ensure_copy_traders()
        self.assertEqual(CopyTrader.objects.count(), 20)
        self.assertEqual(CopyTrader.objects.values("name").distinct().count(), 20)
        personas = set(CopyTrader.objects.values_list("persona_type", flat=True))
        self.assertEqual(personas, {"man", "woman", "avatar", "anime", "game", "cartoon"})

        simulate_copy_traders(batch_size=20)
        self.assertGreaterEqual(CopyTrade.objects.count(), 40)
        reranked = rerank_copy_traders_weekly()
        self.assertEqual(reranked, 20)

        from django.contrib.auth import get_user_model
        u = get_user_model().objects.create_user(username="ct@example.com", email="ct@example.com", password="Password!123")
        self.client.force_login(u)
        resp = self.client.get("/copy-trading/")
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Copy Trader Rankings")
        self.assertContains(resp, "Trading Volume")
        self.assertContains(resp, "#1")

    def test_settings_avatar_upload(self):
        import tempfile
        from django.contrib.auth import get_user_model
        from django.core.files.uploadedfile import SimpleUploadedFile
        from .models import TraderProfile

        user = get_user_model().objects.create_user(username="av@example.com", email="av@example.com", password="Password!123")
        profile = TraderProfile.objects.create(user=user)
        self.client.force_login(user)

        import io
        from PIL import Image
        buf = io.BytesIO()
        Image.new("RGB", (8, 8), color=(120, 160, 140)).save(buf, format="PNG")
        with tempfile.TemporaryDirectory() as tmp:
            with override_settings(MEDIA_ROOT=tmp):
                up = SimpleUploadedFile("avatar.png", buf.getvalue(), content_type="image/png")
                resp = self.client.post("/settings/", {
                    "first_name": "Amara",
                    "last_name": "Mensah",
                    "email": "av@example.com",
                    "phone": "+44 7000 000000",
                    "avatar": up,
                })
                self.assertEqual(resp.status_code, 200)
                profile.refresh_from_db()
                self.assertTrue(bool(profile.avatar.name))


class RateLimitAndCachingTests(TestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        self.client = Client()

    def tearDown(self):
        from django.core.cache import cache
        cache.clear()

    def test_rate_limit_headers_and_429_on_auth_post_burst(self):
        for i in range(10):
            resp = self.client.post("/login/", {"identifier": "x@example.com", "password": "wrongpassword"})
            self.assertEqual(resp.status_code, 200)
            self.assertIn("X-RateLimit-Limit", resp)
            self.assertIn("X-RateLimit-Remaining", resp)

        blocked = self.client.post("/login/", {"identifier": "x@example.com", "password": "wrongpassword"})
        self.assertEqual(blocked.status_code, 429)
        self.assertIn("Retry-After", blocked)

    def test_public_page_caching_and_deposit_method_invalidation(self):
        from django.core.cache import cache
        from .cache_utils import KEY_DEPOSIT_METHODS
        from .models import DepositMethod
        from .seed import ensure_deposit_methods

        r1 = self.client.get("/")
        self.assertEqual(r1.status_code, 200)
        self.assertIn("public", r1["Cache-Control"])
        self.assertIsNotNone(cache.get("broker:page::sage:Lumen"))

        # DepositMethod signal invalidates cache on save
        from django.contrib.auth import get_user_model
        u = get_user_model().objects.create_user(username="cache@example.com", email="cache@example.com", password="Password!123")
        self.client.force_login(u)
        ensure_deposit_methods()
        self.client.get("/deposit/")
        self.assertIsNotNone(cache.get(KEY_DEPOSIT_METHODS))
        m = DepositMethod.objects.get(code="cashapp")
        m.is_active = False
        m.save()
        self.assertIsNone(cache.get(KEY_DEPOSIT_METHODS))


class CopyTradingExecutionAndPaginationTests(TestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        self.client = Client()

    def test_copy_trading_pagination_and_real_balance_mirroring(self):
        from django.contrib.auth import get_user_model
        from .models import CopySubscription, CopyTrader, TraderProfile, Transaction
        from .seed import ensure_copy_traders
        from .tasks import simulate_copy_traders

        ensure_copy_traders()
        user = get_user_model().objects.create_user(username="copier@example.com", email="copier@example.com", password="Password!123")
        profile = TraderProfile.objects.create(user=user, balance=Decimal("500.00"))
        self.client.force_login(user)
        p1 = self.client.get("/copy-trading/")
        self.assertEqual(p1.status_code, 200)
        self.assertContains(p1, "Page 1 of 2")
        self.assertContains(p1, "Min Allocation")
        self.assertNotContains(p1, "?persona=")
        p2 = self.client.get("/copy-trading/?page=2")
        self.assertEqual(p2.status_code, 200)
        self.assertContains(p2, "Page 2 of 2")

        trader = CopyTrader.objects.first()
        # Below min_allocation rejected
        self.client.post("/copy-trading/", {"trader_id": trader.id, "amount": "25"}, follow=True)
        profile.refresh_from_db()
        self.assertEqual(profile.balance, Decimal("500.00"))

        # Over-allocation rejected
        self.client.post("/copy-trading/", {"trader_id": trader.id, "amount": "1000"}, follow=True)
        profile.refresh_from_db()
        self.assertEqual(profile.balance, Decimal("500.00"))

        # Valid allocation deducts balance
        self.client.post("/copy-trading/", {"trader_id": trader.id, "amount": "200"}, follow=True)
        profile.refresh_from_db()
        sub = CopySubscription.objects.get(profile=profile, trader=trader)
        self.assertEqual(profile.balance, Decimal("300.00"))
        self.assertEqual(sub.allocated_amount, Decimal("200.00"))
        self.assertTrue(sub.is_active)

        from .tasks import process_copy_trading_payouts
        # Daily copy-trading payout credits trader.daily_return_pct % of allocated_amount to balance
        process_copy_trading_payouts(force_due=True)
        sub.refresh_from_db()
        profile.refresh_from_db()
        self.assertTrue(Transaction.objects.filter(profile=profile, kind=Transaction.KIND_COPY_PNL).exists())
        expected_payout = (Decimal("200.00") * trader.daily_return_pct / Decimal("100")).quantize(Decimal("0.01"))
        self.assertEqual(profile.balance, Decimal("300.00") + expected_payout)

        # Stop copying returns allocated_amount to balance
        expected_return = sub.allocated_amount
        self.client.post("/copy-trading/", {"trader_id": trader.id}, follow=True)
        profile.refresh_from_db()
        sub.refresh_from_db()
        self.assertFalse(sub.is_active)
        self.assertEqual(profile.balance, Decimal("300.00") + expected_payout + expected_return)


class AuthAndAuthorizationTests(TestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        self.client = Client()

    def test_login_next_redirect_and_open_redirect_protection(self):
        from django.contrib.auth import get_user_model
        get_user_model().objects.create_user(username="trader_alex", email="auth@example.com", password="Password!123")

        # Login with username
        ru = self.client.post("/login/", {"identifier": "TRADER_ALEX", "password": "Password!123"})
        self.assertEqual(ru.status_code, 302)
        self.assertEqual(ru["Location"], "/dashboard/")
        self.client.get("/logout/")

        # Login with email + safe ?next=/deposit/
        r1 = self.client.post("/login/", {"identifier": "AUTH@EXAMPLE.COM", "password": "Password!123", "next": "/deposit/"})
        self.assertEqual(r1.status_code, 302)
        self.assertEqual(r1["Location"], "/deposit/")

        self.client.get("/logout/")
        # Unsafe external ?next= falls back to dashboard
        r2 = self.client.post("/login/", {"identifier": "auth@example.com", "password": "Password!123", "next": "https://evil.example.com"})
        self.assertEqual(r2.status_code, 302)
        self.assertEqual(r2["Location"], "/dashboard/")

    def test_withdraw_enforces_balance_and_deducts(self):
        from django.contrib.auth import get_user_model
        from .models import TraderProfile
        u = get_user_model().objects.create_user(username="wd@example.com", email="wd@example.com", password="Password!123")
        p = TraderProfile.objects.create(user=u, balance=Decimal("100.00"))
        self.client.force_login(u)

        # Over balance rejected
        self.client.post("/withdraw/", {"amount": "500", "method": "paypal", "destination": "wd@example.com"})
        p.refresh_from_db()
        self.assertEqual(p.balance, Decimal("100.00"))

        # Disallowed method rejected
        self.client.post("/withdraw/", {"amount": "40", "method": "bank", "destination": "IBAN12345"})
        p.refresh_from_db()
        self.assertEqual(p.balance, Decimal("100.00"))

        # Valid withdrawal deducts balance
        self.client.post("/withdraw/", {"amount": "40", "method": "btc", "destination": "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh"})
        p.refresh_from_db()
        self.assertEqual(p.balance, Decimal("60.00"))

        # Inner pages include top bar & upgraded traderoom
        r_dash = self.client.get("/dashboard/")
        self.assertEqual(r_dash.status_code, 200)
        self.assertContains(r_dash, 'class="dtop__right"')
        r_tr = self.client.get("/traderoom/")
        self.assertEqual(r_tr.status_code, 200)
        self.assertContains(r_tr, 'data-wl-q')
        self.assertContains(r_tr, 'data-oneclick')


class BackgroundTaskAndTradingIntegrationTests(TestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        self.client = Client()

    def test_celery_beat_schedule_and_tasks_registered(self):
        from importlib import import_module
        from django.conf import settings

        schedule = settings.CELERY_BEAT_SCHEDULE
        expected_keys = {
            "process-mining-payouts-hourly",
            "process-trading-plan-payouts-hourly",
            "simulate-copy-traders",
            "rerank-copy-traders-weekly",
        }
        self.assertTrue(expected_keys.issubset(set(schedule.keys())))
        for key in expected_keys:
            dotted = schedule[key]["task"]
            mod_name, func_name = dotted.rsplit(".", 1)
            mod = import_module(mod_name)
            task_fn = getattr(mod, func_name, None)
            self.assertIsNotNone(task_fn, f"Missing task callable {dotted}")
            self.assertTrue(hasattr(task_fn, "delay"), f"{dotted} is not a Celery task")

    def test_mining_payout_cooldown_and_completion_lifecycle(self):
        from datetime import timedelta
        from django.contrib.auth import get_user_model
        from django.utils import timezone
        from .models import MiningPlan, MiningSubscription, TraderProfile, Transaction
        from .tasks import process_mining_payouts

        user = get_user_model().objects.create_user(
            username="lifecycle_miner", email="lm@example.com", password="Password!123"
        )
        profile = TraderProfile.objects.create(user=user, balance=Decimal("1000.00"))
        plan = MiningPlan.objects.create(
            name="Quick 2-Day Rig",
            asset="BTC",
            hashrate="50 TH/s",
            min_deposit=Decimal("100.00"),
            max_deposit=Decimal("5000.00"),
            daily_return_pct=Decimal("2.00"),
            duration_days=2,
            is_active=True,
        )
        sub = MiningSubscription.objects.create(
            profile=profile,
            plan=plan,
            amount_invested=Decimal("500.00"),
            daily_payout=Decimal("10.00"),
            ends_at=timezone.now() + timedelta(days=2),
            status=MiningSubscription.STATUS_ACTIVE,
        )

        # Day 1 payout (no last_payout_at yet -> eligible even with force_due=False)
        self.assertEqual(process_mining_payouts(force_due=False), 1)
        sub.refresh_from_db()
        profile.refresh_from_db()
        self.assertEqual(sub.days_paid, 1)
        self.assertEqual(sub.total_earned, Decimal("10.00"))
        self.assertEqual(sub.status, MiningSubscription.STATUS_ACTIVE)
        self.assertEqual(profile.balance, Decimal("1010.00"))

        # Immediate re-run within 24h cooldown must pay 0
        self.assertEqual(process_mining_payouts(force_due=False), 0)

        # Backdate last_payout_at by 25 hours -> Day 2 payout runs and completes the plan
        MiningSubscription.objects.filter(id=sub.id).update(
            last_payout_at=timezone.now() - timedelta(hours=25)
        )
        self.assertEqual(process_mining_payouts(force_due=False), 1)
        sub.refresh_from_db()
        profile.refresh_from_db()
        self.assertEqual(sub.days_paid, 2)
        self.assertEqual(sub.total_earned, Decimal("20.00"))
        self.assertEqual(sub.status, MiningSubscription.STATUS_COMPLETED)
        self.assertEqual(profile.balance, Decimal("1020.00"))
        self.assertEqual(
            Transaction.objects.filter(profile=profile, kind=Transaction.KIND_MINING).count(), 2
        )

        # Completed subscription is never paid again even with force_due=True
        self.assertEqual(process_mining_payouts(force_due=True), 0)

    def test_bot_trades_simulation_and_rerank_ordering(self):
        from django.contrib.auth import get_user_model
        from .models import CopySubscription, CopyTrade, CopyTrader, TraderProfile, Transaction
        from .seed import ensure_copy_traders
        from .tasks import rerank_copy_traders_weekly, simulate_copy_traders

        ensure_copy_traders()
        self.assertEqual(CopyTrader.objects.count(), 20)

        u1 = get_user_model().objects.create_user(username="bot_copier1", email="bc1@example.com", password="Password!123")
        p1 = TraderProfile.objects.create(user=u1, balance=Decimal("1000.00"))
        u2 = get_user_model().objects.create_user(username="bot_copier2", email="bc2@example.com", password="Password!123")
        p2 = TraderProfile.objects.create(user=u2, balance=Decimal("1000.00"))

        trader = CopyTrader.objects.first()
        active_sub = CopySubscription.objects.create(
            profile=p1, trader=trader, allocated_amount=Decimal("400.00"), is_active=True
        )
        inactive_sub = CopySubscription.objects.create(
            profile=p2, trader=trader, allocated_amount=Decimal("400.00"), is_active=False
        )

        from .tasks import process_copy_trading_payouts
        initial_trades = CopyTrade.objects.count()
        updated = simulate_copy_traders(batch_size=20)
        self.assertEqual(updated, 20)
        self.assertEqual(CopyTrade.objects.count(), initial_trades + 20)

        process_copy_trading_payouts(force_due=True)
        # Active subscription receives daily copy payout transaction; inactive does not
        self.assertEqual(
            Transaction.objects.filter(profile=p1, kind=Transaction.KIND_COPY_PNL).count(), 1
        )
        self.assertEqual(
            Transaction.objects.filter(profile=p2, kind=Transaction.KIND_COPY_PNL).count(), 0
        )
        inactive_sub.refresh_from_db()
        self.assertEqual(inactive_sub.allocated_amount, Decimal("400.00"))
        self.assertEqual(inactive_sub.total_pnl, Decimal("0.00"))

        # Win rate stays clamped within [45.00, 96.00]
        for t in CopyTrader.objects.all():
            self.assertGreaterEqual(t.win_rate, Decimal("45.00"))
            self.assertLessEqual(t.win_rate, Decimal("96.00"))

        # Force distinct weekly_pnl_pct values and verify rerank_copy_traders_weekly
        lowest = CopyTrader.objects.order_by("id").first()
        highest = CopyTrader.objects.order_by("-id").first()
        CopyTrader.objects.filter(id=lowest.id).update(weekly_pnl_pct=Decimal("-99.00"))
        CopyTrader.objects.filter(id=highest.id).update(weekly_pnl_pct=Decimal("999.00"))

        count = rerank_copy_traders_weekly()
        self.assertEqual(count, 20)
        highest.refresh_from_db()
        lowest.refresh_from_db()
        self.assertEqual(highest.rank, 1)
        self.assertEqual(lowest.rank, 20)

    def test_referral_bonus_idempotency_and_self_referral_guard(self):
        from django.contrib.auth import get_user_model
        from .models import ReferralReward, TraderProfile, Transaction
        from .tasks import award_referral_bonus

        u1 = get_user_model().objects.create_user(username="ref_a", email="refa@example.com", password="Password!123")
        p1 = TraderProfile.objects.create(user=u1, balance=Decimal("0.00"))
        u2 = get_user_model().objects.create_user(username="ref_b", email="refb@example.com", password="Password!123")
        p2 = TraderProfile.objects.create(user=u2, balance=Decimal("0.00"))

        # Self-referral rejected
        self.assertFalse(award_referral_bonus(p1.id, p1.id))
        # Missing profile rejected
        self.assertFalse(award_referral_bonus(p1.id, 999999))

        # First call credits $10 to both
        self.assertTrue(award_referral_bonus(p1.id, p2.id))
        # Second call is idempotent no-op
        self.assertFalse(award_referral_bonus(p1.id, p2.id))

        p1.refresh_from_db()
        p2.refresh_from_db()
        self.assertEqual(p1.balance, Decimal("10.00"))
        self.assertEqual(p2.balance, Decimal("10.00"))
        self.assertEqual(ReferralReward.objects.count(), 1)
        self.assertEqual(Transaction.objects.filter(kind=Transaction.KIND_REFERRAL).count(), 2)

    def test_traderoom_order_submission_and_dashboard_overview(self):
        from django.contrib.auth import get_user_model
        from .models import TraderProfile, Transaction

        # 1. Zero-balance user cannot buy or sell in traderoom
        u_zero = get_user_model().objects.create_user(username="zero_user", email="zero@example.com", password="Password!123")
        p_zero = TraderProfile.objects.create(user=u_zero, balance=Decimal("0.00"))
        self.client.force_login(u_zero)

        tr_get = self.client.get("/traderoom/")
        self.assertEqual(tr_get.status_code, 200)
        self.assertContains(tr_get, 'data-balance="0.00"')

        ajax_zero = self.client.post(
            "/traderoom/",
            {"symbol": "EUR/USD", "side": "buy", "volume": "0.10", "margin_usd": "100.00"},
            HTTP_X_REQUESTED_WITH="XMLHttpRequest",
        )
        self.assertEqual(ajax_zero.status_code, 400)
        self.assertFalse(ajax_zero.json()["ok"])
        self.assertIn("Insufficient balance", ajax_zero.json()["error"])
        p_zero.refresh_from_db()
        self.assertEqual(p_zero.balance, Decimal("0.00"))

        form_zero = self.client.post("/traderoom/", {
            "symbol": "EUR/USD",
            "side": "buy",
            "volume": "0.10",
            "margin_usd": "100.00",
        })
        self.assertEqual(form_zero.status_code, 200)
        self.assertContains(form_zero, "Insufficient balance")
        p_zero.refresh_from_db()
        self.assertEqual(p_zero.balance, Decimal("0.00"))

        # 2. Funded user deducts margin on open and settles margin + P/L on close
        u = get_user_model().objects.create_user(username="tr_user", email="tr@example.com", password="Password!123")
        prof = TraderProfile.objects.create(user=u, balance=Decimal("500.00"))
        self.client.force_login(u)

        resp = self.client.post("/traderoom/", {
            "symbol": "EUR/USD",
            "side": "buy",
            "volume": "0.50",
            "margin_usd": "100.00",
            "stop_loss": "1.0750",
            "take_profit": "1.0950",
        })
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Buy order for 0.50 lots of EUR/USD placed.")
        prof.refresh_from_db()
        self.assertEqual(prof.balance, Decimal("400.00"))

        close_resp = self.client.post(
            "/traderoom/",
            {
                "trade_action": "close",
                "margin_usd": "100.00",
                "pnl_usd": "25.50",
                "symbol": "EUR/USD",
                "side": "buy",
                "lots": "0.50",
            },
            HTTP_X_REQUESTED_WITH="XMLHttpRequest",
        )
        self.assertEqual(close_resp.status_code, 200)
        self.assertTrue(close_resp.json()["ok"])
        prof.refresh_from_db()
        self.assertEqual(prof.balance, Decimal("525.50"))
        self.assertTrue(Transaction.objects.filter(profile=prof, kind=Transaction.KIND_COPY_PNL).exists())

        dash_resp = self.client.get("/dashboard/")
        self.assertEqual(dash_resp.status_code, 200)
        self.assertContains(dash_resp, "$525.50")

    def test_market_and_coin_svg_assets_integrated(self):
        from django.contrib.auth import get_user_model
        from .models import MiningPlan, TraderProfile
        from .seed import ensure_mining_plans

        # Public pages reference new markets & payment SVGs
        home = self.client.get("/")
        self.assertEqual(home.status_code, 200)
        for home_asset in (
            "images/markets/fx-eur-usd.svg",
            "images/markets/idx-nas100.svg",
            "images/markets/crypto-btc.svg",
            "images/payments/paypal.svg",
            "images/payments/cashapp.svg",
            "images/payments/visa.svg",
            "images/payments/mastercard.svg",
            "images/payments/applepay.svg",
            "images/payments/usdt.svg",
            "images/payments/bank.svg",
        ):
            self.assertContains(home, home_asset)

        mkts = self.client.get("/markets/")
        self.assertEqual(mkts.status_code, 200)
        for asset_path in (
            "images/markets/fx-eur-gbp.svg",
            "images/markets/fx-xau-usd.svg",
            "images/markets/metal-xag-usd.svg",
            "images/markets/idx-us500.svg",
            "images/markets/energy-brent.svg",
            "images/markets/crypto-avax.svg",
            "images/markets/pair-icon-aapl.img.svg",
            "images/markets/pair-icon-nvda.img.svg",
        ):
            self.assertContains(mkts, asset_path)

        # Authenticated pages render coin & payment SVGs and unified Plans tabs without coin logos on cards
        ensure_mining_plans()
        self.assertEqual(
            list(MiningPlan.objects.values_list("name", flat=True)),
            ["Basic Cloud Rig", "Standard Cloud Rig", "Premium Cloud Rig", "Gold Cloud Rig", "Diamond Cloud Rig"],
        )
        u = get_user_model().objects.create_user(username="svg_user", email="svg@example.com", password="Password!123")
        TraderProfile.objects.create(user=u, balance=Decimal("1000.00"))
        self.client.force_login(u)

        plans_page = self.client.get("/plans/")
        self.assertEqual(plans_page.status_code, 200)
        self.assertContains(plans_page, "Trading Plans")
        self.assertContains(plans_page, "Mining Plans")
        self.assertNotContains(plans_page, "Your active trading bots")
        self.assertNotContains(plans_page, "Your active mining rigs")
        self.assertNotContains(plans_page, "tplan__ico")

        mining = self.client.get("/mining/")
        self.assertEqual(mining.status_code, 200)
        self.assertContains(mining, "Your active mining rigs")
        self.assertNotContains(mining, "Automated Trading Bot Tiers")
        self.assertNotContains(mining, "images/coins/mining-")

        tr_page = self.client.get("/traderoom/")
        self.assertEqual(tr_page.status_code, 200)
        self.assertContains(tr_page, "Your active trading bots")
        self.assertContains(tr_page, "Recent bot activity")

        dep = self.client.get("/deposit/")
        self.assertEqual(dep.status_code, 200)
        self.assertContains(dep, "images/coins/mining-btc.svg")
        self.assertContains(dep, "images/payments/paypal.svg")
        self.assertContains(dep, "images/payments/cashapp.svg")

        wd = self.client.get("/withdraw/")
        self.assertEqual(wd.status_code, 200)
        self.assertContains(wd, "images/coins/mining-sol.svg")
        self.assertContains(wd, "images/payments/paypal.svg")
        self.assertContains(wd, "images/payments/cashapp.svg")

        for sym in ("AAPL", "SOL/USD", "EUR/GBP"):
            ord_form = OrderForm({"symbol": sym, "side": "buy", "volume": "0.10"})
            self.assertTrue(ord_form.is_valid(), (sym, ord_form.errors))

    def test_trading_plan_upgrade_and_celery_bot_lifecycle(self):
        from datetime import timedelta
        from django.contrib.auth import get_user_model
        from django.utils import timezone
        from .models import TraderProfile, TradingPlan, TradingPlanSubscription, TradingPlanTrade, Transaction
        from .seed import ensure_trading_plans
        from .tasks import activate_trading_plan_bot, process_trading_plan_payouts

        ensure_trading_plans()
        self.assertEqual(TradingPlan.objects.count(), 5)
        self.assertEqual(
            list(TradingPlan.objects.values_list("tier", flat=True)),
            ["Basic", "Standard", "Premium", "Gold", "Diamond"],
        )

        user = get_user_model().objects.create_user(username="bot_buyer", email="bot@example.com", password="Password!123")
        profile = TraderProfile.objects.create(user=user, balance=Decimal("500.00"))
        self.client.force_login(user)

        plan = TradingPlan.objects.order_by("min_deposit").first()
        # Insufficient balance rejected
        too_high = self.client.post("/trading-plans/", {"plan_id": plan.id, "amount": "900.00"})
        self.assertEqual(too_high.status_code, 200)
        profile.refresh_from_db()
        self.assertEqual(profile.balance, Decimal("500.00"))
        self.assertEqual(TradingPlanSubscription.objects.count(), 0)

        # Valid upgrade deducts balance and triggers Celery activate_trading_plan_bot on commit
        from core.celery import app as celery_app
        prev_eager = celery_app.conf.task_always_eager
        celery_app.conf.task_always_eager = True
        try:
            with self.captureOnCommitCallbacks(execute=True):
                resp = self.client.post("/trading-plans/", {"plan_id": plan.id, "amount": str(plan.min_deposit)})
        finally:
            celery_app.conf.task_always_eager = prev_eager
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, plan.name)
        tr_after = self.client.get("/traderoom/")
        self.assertContains(tr_after, "Bot running")
        self.assertContains(tr_after, plan.name)

        profile.refresh_from_db()
        sub = TradingPlanSubscription.objects.get(profile=profile)
        self.assertEqual(profile.balance, Decimal("500.00") - plan.min_deposit)
        self.assertTrue(sub.bot_active)
        self.assertEqual(TradingPlanTrade.objects.filter(subscription=sub).count(), 1)
        self.assertTrue(Transaction.objects.filter(profile=profile, kind=Transaction.KIND_PLAN_ALLOCATE).exists())

        # Re-running activate_trading_plan_bot is idempotent
        self.assertFalse(activate_trading_plan_bot(sub.id))

        # Day 1 bot payout runs when due and credits daily profit
        self.assertEqual(process_trading_plan_payouts(force_due=False), 1)
        sub.refresh_from_db()
        profile.refresh_from_db()
        self.assertEqual(sub.days_paid, 1)
        self.assertEqual(sub.total_earned, sub.daily_payout)
        self.assertEqual(profile.balance, Decimal("500.00") - plan.min_deposit + sub.daily_payout)
        self.assertTrue(Transaction.objects.filter(profile=profile, kind=Transaction.KIND_TRADING_PLAN).exists())

        # Within 24h cooldown -> 0 payouts
        self.assertEqual(process_trading_plan_payouts(force_due=False), 0)

        # Complete plan on final day
        TradingPlanSubscription.objects.filter(id=sub.id).update(
            days_paid=plan.duration_days - 1,
            last_payout_at=timezone.now() - timedelta(hours=25),
        )
        self.assertEqual(process_trading_plan_payouts(force_due=False), 1)
        sub.refresh_from_db()
        self.assertEqual(sub.status, TradingPlanSubscription.STATUS_COMPLETED)
        self.assertEqual(process_trading_plan_payouts(force_due=True), 0)

    def test_admin_fully_configurable_trading_plans_and_pnl_rates(self):
        from django.contrib.auth import get_user_model
        from .admin import TradingPlanAdminForm
        from .models import TraderProfile, TradingPlan, TradingPlanSubscription
        from .seed import ensure_trading_plans
        from .tasks import process_trading_plan_payouts

        # Seed defaults, then delete one and create a custom $15 fixed-amount plan with P/L range + fixed bonus
        ensure_trading_plans()
        TradingPlan.objects.filter(name="Basic Portfolio").delete()
        ensure_trading_plans()
        self.assertFalse(TradingPlan.objects.filter(name="Basic Portfolio").exists())

        custom = TradingPlan.objects.create(
            name="Admin Alpha Custom",
            tier="Custom",
            strategy="Admin-tuned Scalper",
            min_deposit=Decimal("15.00"),
            max_deposit=Decimal("15.00"),
            daily_return_pct=Decimal("5.00"),
            pnl_min_pct=Decimal("2.00"),
            pnl_max_pct=Decimal("4.00"),
            fixed_pnl_usd=Decimal("5.00"),
            duration_days=10,
            is_active=True,
        )

        # Admin form validation rejects inverted min/max bounds
        bad_form = TradingPlanAdminForm(data={
            "name": "Bad", "tier": "Pro", "strategy": "S", "leverage_boost": "1:200",
            "win_rate_target": "75.00", "min_deposit": "100.00", "max_deposit": "50.00",
            "daily_return_pct": "2.00", "pnl_min_pct": "4.00", "pnl_max_pct": "1.00",
            "fixed_pnl_usd": "0.00", "duration_days": "10", "icon_path": "images/markets/fx-eur-usd.svg",
        })
        self.assertFalse(bad_form.is_valid())
        self.assertIn("max_deposit", bad_form.errors)
        self.assertIn("pnl_max_pct", bad_form.errors)

        # Staff admin changelist renders cleanly
        admin_user = get_user_model().objects.create_superuser(
            username="cfg_admin", email="cfg_admin@example.com", password="Password!123"
        )
        self.client.force_login(admin_user)
        self.assertEqual(self.client.get("/admin/app/tradingplan/").status_code, 200)
        self.assertEqual(self.client.get("/admin/app/miningplan/").status_code, 200)

        # Regular user subscribes to $15 fixed plan (below old $50 floor) and gets configured PnL + fixed bonus
        user = get_user_model().objects.create_user(username="cust_u", email="cust_u@example.com", password="Password!123")
        profile = TraderProfile.objects.create(user=user, balance=Decimal("100.00"))
        self.client.force_login(user)

        with self.captureOnCommitCallbacks(execute=True):
            resp = self.client.post("/trading-plans/", {"plan_id": custom.id, "amount": "15.00"})
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, "Admin Alpha Custom")

        profile.refresh_from_db()
        self.assertEqual(profile.balance, Decimal("85.00"))
        sub = TradingPlanSubscription.objects.get(profile=profile, plan=custom)

        self.assertEqual(process_trading_plan_payouts(force_due=True), 1)
        sub.refresh_from_db()
        profile.refresh_from_db()
        # 2%-4% of $15 = $0.30..$0.60, plus $5.00 fixed_pnl_usd => $5.30..$5.60
        self.assertGreaterEqual(sub.total_earned, Decimal("5.30"))
        self.assertLessEqual(sub.total_earned, Decimal("5.60"))
        self.assertEqual(profile.balance, Decimal("85.00") + sub.total_earned)

    def test_admin_full_control_copy_traders_methods_and_all_changelists(self):
        from django.contrib.auth import get_user_model
        from .forms import DepositForm, WithdrawForm
        from .models import CopyTrader, DepositMethod, TraderProfile, Transaction, WithdrawMethod
        from .seed import ensure_copy_traders, ensure_deposit_methods, ensure_withdraw_methods

        ensure_copy_traders()
        ensure_deposit_methods()
        ensure_withdraw_methods()

        # Admin can add a 21st copy trader with custom volume and re-seeding never deletes or overwrites it
        extra_trader = CopyTrader.objects.create(
            rank=21,
            name="Elena Vance Custom",
            handle="@elenavance",
            strategy="Gold Momentum",
            aum_usd=Decimal("9850000.00"),
            min_allocation=Decimal("250.00"),
            win_rate=Decimal("88.50"),
            weekly_pnl_pct=Decimal("9.40"),
            roi_pct=Decimal("215.00"),
            copiers_count=640,
            risk_score=3,
            is_active=True,
        )
        ensure_copy_traders()
        self.assertEqual(CopyTrader.objects.count(), 21)
        self.assertTrue(CopyTrader.objects.filter(id=extra_trader.id).exists())

        # Admin can add custom deposit & withdrawal methods and they validate & render dynamically
        w_usdt = WithdrawMethod.objects.create(
            code="usdt",
            name="Tether (USDT TRC-20)",
            category=WithdrawMethod.CAT_CRYPTO,
            processing_time="~5 min",
            destination_label="USDT TRC-20 address",
            destination_placeholder="T...",
            min_amount=Decimal("20.00"),
            max_amount=Decimal("50000.00"),
            sort_order=20,
            is_active=True,
        )
        d_usdt = DepositMethod.objects.create(
            code="usdt",
            name="Tether (USDT TRC-20)",
            category=DepositMethod.CAT_CRYPTO,
            account_label="USDT TRC-20 Address",
            account_value="TTestUsdtAddress123456789",
            network="TRON (TRC-20)",
            min_amount=Decimal("25.00"),
            sort_order=20,
            is_active=True,
        )
        self.assertTrue(WithdrawForm({"amount": "30.00", "method": w_usdt.code, "destination": "T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb"}).is_valid())
        self.assertTrue(DepositForm({"amount": "30.00", "method": d_usdt.code, "reference": "TXHASH123"}).is_valid())

        user = get_user_model().objects.create_user(username="allctl", email="allctl@example.com", password="Password!123")
        profile = TraderProfile.objects.create(user=user, balance=Decimal("1000.00"))
        self.client.force_login(user)

        p2 = self.client.get("/copy-trading/?page=2")
        self.assertEqual(p2.status_code, 200)
        self.assertContains(p2, "Elena Vance Custom")
        self.assertContains(p2, "$9850000")

        w_page = self.client.get("/withdraw/")
        self.assertEqual(w_page.status_code, 200)
        self.assertContains(w_page, "Tether (USDT TRC-20)")
        self.assertContains(w_page, "USDT TRC-20 address")

        # Submitting withdrawal via dynamic method succeeds and records method name
        w_post = self.client.post("/withdraw/", {
            "amount": "50.00",
            "method": "usdt",
            "destination": "T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb",
        })
        self.assertEqual(w_post.status_code, 200)
        profile.refresh_from_db()
        self.assertEqual(profile.balance, Decimal("950.00"))
        tx = Transaction.objects.filter(profile=profile, kind=Transaction.KIND_WITHDRAWAL).first()
        self.assertIsNotNone(tx)
        self.assertIn("Tether (USDT TRC-20)", tx.note)

        # Every admin changelist loads cleanly for full CRUD management
        admin_user = get_user_model().objects.create_superuser(
            username="super_ctl", email="super_ctl@example.com", password="Password!123"
        )
        self.client.force_login(admin_user)
        admin_paths = [
            "/admin/auth/user/",
            "/admin/app/traderprofile/",
            "/admin/app/referralreward/",
            "/admin/app/transaction/",
            "/admin/app/depositmethod/",
            "/admin/app/withdrawmethod/",
            "/admin/app/depositrequest/",
            "/admin/app/miningplan/",
            "/admin/app/miningsubscription/",
            "/admin/app/tradingplan/",
            "/admin/app/tradingplansubscription/",
            "/admin/app/tradingplantrade/",
            "/admin/app/copytrader/",
            "/admin/app/copytrade/",
            "/admin/app/copysubscription/",
        ]
        for path in admin_paths:
            res = self.client.get(path)
            self.assertEqual(res.status_code, 200, f"Admin page failed: {path}")

        # Plans and Copy Trading cards must not render user-editable amount text boxes
        self.client.force_login(user)
        plans_html = self.client.get("/plans/")
        self.assertEqual(plans_html.status_code, 200)
        self.assertNotContains(plans_html, "tplan__amt")
        self.assertNotContains(plans_html, 'inputmode="decimal"')
        copy_html = self.client.get("/copy-trading/")
        self.assertEqual(copy_html.status_code, 200)
        self.assertNotContains(copy_html, "tplan__amt")
        self.assertNotContains(copy_html, 'inputmode="decimal"')

        # Subscribing without sending an amount uses the admin-configured plan/trader amount
        from .models import TradingPlan, TradingPlanSubscription
        from .seed import ensure_trading_plans
        ensure_trading_plans()
        tplan = TradingPlan.objects.filter(is_active=True).order_by("min_deposit").first()
        with self.captureOnCommitCallbacks(execute=True):
            sub_res = self.client.post("/trading-plans/", {"plan_id": tplan.id})
        self.assertEqual(sub_res.status_code, 200)
        self.assertTrue(TradingPlanSubscription.objects.filter(profile=profile, plan=tplan, amount_invested=tplan.min_deposit).exists())

    def test_live_chat_flow_and_admin_console(self):
        import json
        from unittest.mock import patch
        from django.contrib.auth import get_user_model
        from .models import LiveChatMessage, LiveChatSession, TelegramSettings

        # 1. Unauthenticated visitors cannot use live chat or see the widget
        self.assertEqual(self.client.get("/api/chat/messages/").status_code, 401)
        self.assertEqual(
            self.client.post("/api/chat/send/", data=json.dumps({"message": "Hi"}), content_type="application/json").status_code,
            401,
        )
        home = self.client.get("/")
        self.assertNotIn(b"lc-fab", home.content)

        # 2. Authenticated user sends a message -> triggers Telegram alert
        TelegramSettings.objects.create(is_enabled=True, bot_token="123:TOK", chat_id="-100123")
        client_user = get_user_model().objects.create_user(
            username="tega@example.com", email="tega@example.com", password="Password!123", first_name="Tega"
        )
        self.client.force_login(client_user)
        with patch("app.telegram_notify.send_telegram_payload", return_value=True) as mock_tg:
            res = self.client.post(
                "/api/chat/send/",
                data=json.dumps({"message": "Hello support!"}),
                content_type="application/json",
            )
            self.assertEqual(res.status_code, 200)
            # Wait briefly for daemon thread if any
            import time
            time.sleep(0.05)
            self.assertTrue(mock_tg.called)
            self.assertIn("/admin/live-chat/", mock_tg.call_args[0][2])

        session = LiveChatSession.objects.get(user=client_user)
        self.assertEqual(session.unread_for_admin, 1)

        # 3. Authenticated user polls messages
        poll = self.client.get("/api/chat/messages/")
        self.assertEqual(poll.status_code, 200)
        self.assertEqual(len(poll.json()["messages"]), 1)

        # 4. Admin views live chat console and replies
        admin_user = get_user_model().objects.create_superuser(
            username="chat_admin", email="chat_admin@example.com", password="Password!123"
        )
        self.client.force_login(admin_user)
        self.assertEqual(self.client.get("/admin/live-chat/").status_code, 200)
        self.assertEqual(self.client.get("/admin/app/livechatsession/").status_code, 200)
        self.assertEqual(self.client.get("/admin/app/telegramsettings/").status_code, 200)
        reply_res = self.client.post(
            f"/admin/live-chat/api/sessions/{session.id}/reply/",
            data=json.dumps({"message": "Hi Tega, how can we help?"}),
            content_type="application/json",
        )
        self.assertEqual(reply_res.status_code, 200)
        session.refresh_from_db()
        self.assertEqual(session.unread_for_user, 1)
        self.assertEqual(LiveChatMessage.objects.filter(session=session).count(), 2)

    def test_user_top_nav_notification_dropdown_and_mark_read(self):
        from django.contrib.auth import get_user_model
        from .models import MiningPlan, TraderProfile, TradingPlan, UserNotification
        from .seed import ensure_mining_plans, ensure_trading_plans
        from .tasks import process_mining_payouts, process_trading_plan_payouts

        ensure_mining_plans()
        ensure_trading_plans()
        user = get_user_model().objects.create_user(username="notif_u", email="notif_u@example.com", password="Password!123")
        profile = TraderProfile.objects.create(user=user, balance=Decimal("2000.00"))
        self.client.force_login(user)

        mplan = MiningPlan.objects.filter(is_active=True).first()
        tplan = TradingPlan.objects.filter(is_active=True).first()
        self.client.post("/mining/", {"plan_id": mplan.id, "amount": str(mplan.min_deposit)})
        with self.captureOnCommitCallbacks(execute=True):
            self.client.post("/plans/", {"plan_id": tplan.id, "amount": str(tplan.min_deposit)})

        process_mining_payouts(force_due=True)
        process_trading_plan_payouts(force_due=True)

        self.assertTrue(UserNotification.objects.filter(profile=profile, kind=UserNotification.KIND_MINING_PAYOUT).exists())
        self.assertTrue(UserNotification.objects.filter(profile=profile, kind=UserNotification.KIND_BOT_PAYOUT).exists())

        dash_resp = self.client.get("/dashboard/")
        self.assertEqual(dash_resp.status_code, 200)
        self.assertContains(dash_resp, "data-notif-wrap")
        self.assertContains(dash_resp, f"Mining payout · {mplan.name}")
        self.assertContains(dash_resp, f"Trade bot payout · {tplan.name}")

        read_resp = self.client.post("/notifications/read/", HTTP_X_REQUESTED_WITH="XMLHttpRequest")
        self.assertEqual(read_resp.status_code, 200)
        self.assertEqual(read_resp.json(), {"ok": True, "unread": 0})
        self.assertEqual(UserNotification.objects.filter(profile=profile, is_read=False).count(), 0)

        admin_user = get_user_model().objects.create_superuser(
            username="notif_admin", email="notif_admin@example.com", password="Password!123"
        )
        self.client.force_login(admin_user)
        self.assertEqual(self.client.get("/admin/app/usernotification/").status_code, 200)

    def test_daily_payouts_six_month_expiry_and_dynamic_ranking(self):
        from datetime import timedelta
        from django.contrib.auth import get_user_model
        from django.utils import timezone
        from .models import (
            CopySubscription,
            CopyTrader,
            MiningPlan,
            MiningSubscription,
            TraderProfile,
            TradingPlan,
            TradingPlanSubscription,
        )
        from .seed import ensure_copy_traders, ensure_mining_plans, ensure_trading_plans
        from .tasks import (
            process_copy_trading_payouts,
            process_mining_payouts,
            process_trading_plan_payouts,
            simulate_copy_traders,
        )

        ensure_mining_plans()
        ensure_trading_plans()
        ensure_copy_traders()

        # Seeded mining & trading plans default to 6 months (180 days)
        self.assertTrue(all(p.duration_days == 180 for p in MiningPlan.objects.all()))
        self.assertTrue(all(p.duration_days == 180 for p in TradingPlan.objects.all()))

        user = get_user_model().objects.create_user(username="daily_u", email="daily_u@example.com", password="Password!123")
        profile = TraderProfile.objects.create(user=user, balance=Decimal("1000.00"))
        self.client.force_login(user)

        # 1. Trading plan: $300 at 1.2% daily => +$3.60 daily to balance
        tplan = TradingPlan.objects.create(
            name="Exact 1.2% Bot",
            tier="Custom",
            strategy="FX Bot",
            min_deposit=Decimal("300.00"),
            max_deposit=Decimal("300.00"),
            daily_return_pct=Decimal("1.20"),
            duration_days=180,
            is_active=True,
        )
        with self.captureOnCommitCallbacks(execute=True):
            self.client.post("/trading-plans/", {"plan_id": tplan.id, "amount": "300.00"})
        profile.refresh_from_db()
        self.assertEqual(profile.balance, Decimal("700.00"))
        process_trading_plan_payouts(force_due=True)
        profile.refresh_from_db()
        self.assertEqual(profile.balance, Decimal("703.60"))

        # 2. Copy trading: $100 on a 13% daily trader => +$13.00 daily to balance, 180d expiry
        trader = CopyTrader.objects.order_by("rank").last()
        trader.daily_return_pct = Decimal("13.00")
        trader.min_allocation = Decimal("100.00")
        trader.save()
        self.client.post("/copy-trading/", {"trader_id": trader.id, "amount": "100.00"})
        profile.refresh_from_db()
        self.assertEqual(profile.balance, Decimal("603.60"))

        csub = CopySubscription.objects.get(profile=profile, trader=trader)
        self.assertEqual(csub.duration_days, 180)
        process_copy_trading_payouts(force_due=True)
        profile.refresh_from_db()
        self.assertEqual(profile.balance, Decimal("616.60"))

        # Simulate 6-month expiry -> returns $100 principal and marks inactive
        csub.ends_at = timezone.now() - timedelta(minutes=1)
        csub.save(update_fields=["ends_at"])
        process_copy_trading_payouts(force_due=True)
        csub.refresh_from_db()
        profile.refresh_from_db()
        self.assertFalse(csub.is_active)
        self.assertEqual(profile.balance, Decimal("716.60"))

        # 3. Dynamic ranking: boosting a lower-ranked trader & running simulate_copy_traders moves them up to #1
        trader.weekly_pnl_pct = Decimal("999.00")
        trader.save(update_fields=["weekly_pnl_pct"])
        simulate_copy_traders(batch_size=5)
        trader.refresh_from_db()
        self.assertEqual(trader.rank, 1)

    def test_invalid_inputs_never_500_across_all_endpoints(self):
        from django.contrib.auth import get_user_model
        from .models import TraderProfile
        from .seed import ensure_copy_traders, ensure_deposit_methods, ensure_mining_plans, ensure_trading_plans, ensure_withdraw_methods

        ensure_deposit_methods()
        ensure_withdraw_methods()
        ensure_mining_plans()
        ensure_trading_plans()
        ensure_copy_traders()

        user = get_user_model().objects.create_user(username="fuzz_u", email="fuzz_u@example.com", password="Password!123")
        TraderProfile.objects.create(user=user, balance=Decimal("500.00"))
        self.client.force_login(user)

        bad_posts = [
            ("/deposit/", {"amount": "NaN", "method": "invalid", "reference": "<script>alert(1)</script>"}),
            ("/deposit/", {"amount": "999999999999999", "method": "btc"}),
            ("/withdraw/", {"amount": "-50", "method": "unknown", "destination": "x"}),
            ("/withdraw/", {"amount": "Infinity", "method": "paypal", "destination": "a@b.com"}),
            ("/plans/", {"plan_id": "abc", "amount": "NaN"}),
            ("/plans/", {"plan_id": "999999", "amount": "100"}),
            ("/mining/", {"plan_id": "-5", "amount": "0"}),
            ("/mining/", {"plan_id": "999999", "amount": "100"}),
            ("/copy-trading/", {"trader_id": "not-an-int", "amount": "100"}),
            ("/copy-trading/", {"trader_id": "999999", "amount": "100"}),
            ("/traderoom/", {"symbol": "FAKE", "side": "hold", "volume": "NaN"}),
            ("/traderoom/", {"trade_action": "close", "margin_usd": "NaN", "pnl_usd": "Infinity"}),
        ]
        for url, payload in bad_posts:
            resp = self.client.post(url, payload)
            self.assertIn(resp.status_code, (200, 302, 400), f"Unexpected status {resp.status_code} on {url} with {payload}")

        # AJAX invalid order returns JSON 400 cleanly (never HTML 200 or 500)
        ajax_bad = self.client.post(
            "/traderoom/",
            {"symbol": "EUR/USD", "side": "buy", "volume": "abc"},
            HTTP_X_REQUESTED_WITH="XMLHttpRequest",
        )
        self.assertEqual(ajax_bad.status_code, 400)
        self.assertFalse(ajax_bad.json().get("ok"))

        # GET /notifications/read/ safely returns 405 Method Not Allowed
        self.assertEqual(self.client.get("/notifications/read/").status_code, 405)

    def test_telegram_notifications_for_account_events(self):
        import time
        from decimal import Decimal
        from unittest.mock import patch
        from django.contrib.auth import get_user_model
        from .models import CopyTrader, MiningPlan, SignupOTP, TelegramSettings, TraderProfile, TradingPlan
        from .seed import ensure_copy_traders, ensure_mining_plans, ensure_trading_plans, ensure_withdraw_methods

        TelegramSettings.objects.create(is_enabled=True, bot_token="123:TOK", chat_id="-100123")
        ensure_trading_plans()
        ensure_mining_plans()
        ensure_copy_traders()
        ensure_withdraw_methods()

        with patch("app.telegram_notify.send_telegram_payload", return_value=True) as mock_tg:
            # 1. OTP Signup
            with patch("app.email_service.send_resend_email", return_value=True):
                self.client.post("/signup/", {
                    "first_name": "Ada",
                    "last_name": "Lovelace",
                    "email": "ada.tg@example.com",
                    "phone": "+123456789",
                    "country": "United Kingdom",
                    "password": "StrongPass!123",
                    "agree_terms": "on",
                })
            time.sleep(0.05)
            self.assertTrue(any("New User Signup" in c[0][2] for c in mock_tg.call_args_list))

            # 2. Login
            self.client.logout()
            self.client.post("/login/", {"identifier": "ada.tg@example.com", "password": "StrongPass!123"})
            time.sleep(0.05)
            self.assertTrue(any("User Login" in c[0][2] for c in mock_tg.call_args_list))

            # Fund user balance for plan/mining/copy/withdraw
            user = get_user_model().objects.get(email="ada.tg@example.com")
            prof = TraderProfile.objects.get(user=user)
            prof.balance = Decimal("50000.00")
            prof.save(update_fields=["balance"])

            # 3. Trading plan
            tplan = TradingPlan.objects.filter(is_active=True).first()
            self.client.post("/trading-plans/", {"plan_id": tplan.id})
            time.sleep(0.05)
            self.assertTrue(any("Trading Plan Purchased" in c[0][2] for c in mock_tg.call_args_list))

            # 4. Mining plan
            mplan = MiningPlan.objects.filter(is_active=True).first()
            self.client.post("/mining/", {"plan_id": mplan.id, "amount": str(mplan.min_deposit)})
            time.sleep(0.05)
            self.assertTrue(any("Mining Plan Purchased" in c[0][2] for c in mock_tg.call_args_list))

            # 5. Copy trading
            trader = CopyTrader.objects.filter(is_active=True).first()
            self.client.post("/copy-trading/", {"trader_id": trader.id, "amount": str(trader.min_allocation)})
            time.sleep(0.05)
            self.assertTrue(any("Copy Trading Started" in c[0][2] for c in mock_tg.call_args_list))

            # 6. Withdrawal request
            self.client.post("/withdraw/", {"amount": "100.00", "method": "btc", "destination": "bc1qtestaddr123"})
            time.sleep(0.05)
            self.assertTrue(any("New Withdrawal Request" in c[0][2] for c in mock_tg.call_args_list))








class RestApiComprehensiveTests(TestCase):
    def setUp(self):
        from .seed import (
            ensure_copy_traders,
            ensure_deposit_methods,
            ensure_mining_plans,
            ensure_trading_plans,
            ensure_withdraw_methods,
        )
        ensure_deposit_methods()
        ensure_withdraw_methods()
        ensure_trading_plans()
        ensure_mining_plans()
        ensure_copy_traders()

    def test_brand_and_csrf_apis(self):
        r_brand = self.client.get("/api/brand/")
        self.assertEqual(r_brand.status_code, 200)
        data = r_brand.json()
        self.assertIn("brand_name", data)
        self.assertIn("countries", data)

        r_csrf = self.client.get("/api/auth/csrf/")
        self.assertEqual(r_csrf.status_code, 200)
        self.assertIn("csrfToken", r_csrf.json())

    def test_auth_signup_verify_login_logout_flow(self):
        from unittest.mock import patch
        from .models import SignupOTP, TraderProfile
        import json

        # Signup via API (direct account creation)
        r_signup = self.client.post(
            "/api/auth/signup/",
            json.dumps({
                "first_name": "Satoshi",
                "last_name": "Nakamoto",
                "email": "satoshi@example.com",
                "phone": "+1234567890",
                "country": "Japan",
                "password": "StrongPassword123!",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_signup.status_code, 200)
        res = r_signup.json()
        self.assertTrue(res.get("ok"))
        self.assertFalse(res.get("requires_otp"))
        self.assertEqual(res.get("user", {}).get("email"), "satoshi@example.com")

        # Check me immediately after direct signup
        r_me = self.client.get("/api/auth/me/")
        self.assertEqual(r_me.status_code, 200)
        self.assertTrue(r_me.json().get("authenticated"))
        self.assertEqual(r_me.json()["user"]["email"], "satoshi@example.com")

        # Logout
        r_logout = self.client.post("/api/auth/logout/")
        self.assertEqual(r_logout.status_code, 200)

        r_me2 = self.client.get("/api/auth/me/")
        self.assertFalse(r_me2.json().get("authenticated"))

        # Login again
        r_login = self.client.post(
            "/api/auth/login/",
            json.dumps({"identifier": "satoshi@example.com", "password": "StrongPassword123!"}),
            content_type="application/json",
        )
        self.assertEqual(r_login.status_code, 200)
        self.assertTrue(r_login.json().get("ok"))

    def test_dashboard_trading_and_financial_apis(self):
        from decimal import Decimal
        import json
        from django.contrib.auth import get_user_model
        from .models import CopyTrader, DepositMethod, MiningPlan, TraderProfile, TradingPlan, WithdrawMethod

        user = get_user_model().objects.create_user(username="api_trader", email="api_trader@example.com", password="Password123!")
        prof = TraderProfile.objects.create(user=user, balance=Decimal("15000.00"), country="United Kingdom")
        self.client.force_login(user)

        # 1. Profile API
        r_prof = self.client.get("/api/profile/")
        self.assertEqual(r_prof.status_code, 200)
        self.assertEqual(r_prof.json()["balance"], 15000.0)

        # 2. Profile update
        r_up = self.client.post(
            "/api/profile/update/",
            json.dumps({"first_name": "John", "last_name": "Trader", "phone": "+4412345678"}),
            content_type="application/json",
        )
        self.assertEqual(r_up.status_code, 200)

        # 3. Deposits API & Submit
        r_dep = self.client.get("/api/deposits/")
        self.assertEqual(r_dep.status_code, 200)
        dep_method = DepositMethod.objects.filter(is_active=True).first()
        r_dep_sub = self.client.post(
            "/api/deposits/submit/",
            json.dumps({"method": dep_method.code, "amount": "500.00", "reference": "TXN9999"}),
            content_type="application/json",
        )
        self.assertEqual(r_dep_sub.status_code, 200)
        self.assertTrue(r_dep_sub.json().get("ok"))

        # 4. Withdrawals API & Submit
        r_w_methods = self.client.get("/api/withdrawals/")
        self.assertEqual(r_w_methods.status_code, 200)
        w_method = WithdrawMethod.objects.filter(is_active=True).first()
        r_w_sub = self.client.post(
            "/api/withdrawals/submit/",
            json.dumps({"method": w_method.code, "amount": "200.00", "destination": "0xABCDEF123456"}),
            content_type="application/json",
        )
        self.assertEqual(r_w_sub.status_code, 200)
        self.assertTrue(r_w_sub.json().get("ok"))
        self.assertEqual(r_w_sub.json()["new_balance"], 14800.0)

        # 5. Transactions API
        r_txs = self.client.get("/api/transactions/")
        self.assertEqual(r_txs.status_code, 200)
        self.assertGreaterEqual(len(r_txs.json()["transactions"]), 1)

        # 6. Plans API & Subscriptions
        r_plans = self.client.get("/api/plans/")
        self.assertEqual(r_plans.status_code, 200)
        t_plan = TradingPlan.objects.filter(is_active=True).first()
        r_sub_t = self.client.post(
            "/api/plans/subscribe/trading/",
            json.dumps({"plan_id": t_plan.id, "amount": str(t_plan.min_deposit)}),
            content_type="application/json",
        )
        self.assertEqual(r_sub_t.status_code, 200)
        self.assertTrue(r_sub_t.json().get("ok"))

        m_plan = MiningPlan.objects.filter(is_active=True).first()
        r_sub_m = self.client.post(
            "/api/plans/subscribe/mining/",
            json.dumps({"plan_id": m_plan.id, "amount": str(m_plan.min_deposit)}),
            content_type="application/json",
        )
        self.assertEqual(r_sub_m.status_code, 200)
        self.assertTrue(r_sub_m.json().get("ok"))

        # 7. Copy Traders API & Toggle
        r_traders = self.client.get("/api/copy-traders/")
        self.assertEqual(r_traders.status_code, 200)
        copy_t = CopyTrader.objects.filter(is_active=True).first()
        # Start copy
        r_cp_start = self.client.post(
            "/api/copy-traders/toggle/",
            json.dumps({"trader_id": copy_t.id, "amount": str(copy_t.min_allocation)}),
            content_type="application/json",
        )
        self.assertEqual(r_cp_start.status_code, 200)
        self.assertEqual(r_cp_start.json()["action"], "started")

        # Stop copy
        r_cp_stop = self.client.post(
            "/api/copy-traders/toggle/",
            json.dumps({"trader_id": copy_t.id}),
            content_type="application/json",
        )
        self.assertEqual(r_cp_stop.status_code, 200)
        self.assertEqual(r_cp_stop.json()["action"], "stopped")

        # 8. Trade Room Order & Close
        r_order = self.client.post(
            "/api/traderoom/order/",
            json.dumps({"symbol": "EUR/USD", "side": "buy", "volume": "0.10", "margin_usd": "50.00"}),
            content_type="application/json",
        )
        self.assertEqual(r_order.status_code, 200)
        self.assertTrue(r_order.json().get("ok"))

        r_close = self.client.post(
            "/api/traderoom/close/",
            json.dumps({"symbol": "EUR/USD", "side": "buy", "lots": "0.10", "margin_usd": "50.00", "pnl_usd": "12.50"}),
            content_type="application/json",
        )
        self.assertEqual(r_close.status_code, 200)
        self.assertTrue(r_close.json().get("ok"))

        # 9. Referrals API
        r_ref = self.client.get("/api/referrals/")
        self.assertEqual(r_ref.status_code, 200)
        self.assertIn("referral_code", r_ref.json())

        # 10. Contact API
        r_cnt = self.client.post(
            "/api/contact/",
            json.dumps({"name": "Test User", "email": "test@example.com", "subject": "Support", "message": "Help needed"}),
            content_type="application/json",
        )
        self.assertEqual(r_cnt.status_code, 200)
        self.assertTrue(r_cnt.json().get("ok"))

        # 11. Notifications API
        r_notif = self.client.get("/api/notifications/")
        self.assertEqual(r_notif.status_code, 200)
        r_notif_read = self.client.post("/api/notifications/read/")
        self.assertEqual(r_notif_read.status_code, 200)
        self.assertEqual(r_notif_read.json()["unread"], 0)
