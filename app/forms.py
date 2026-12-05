from decimal import Decimal
from django import forms
from django.contrib.auth.password_validation import validate_password

from .countries import COUNTRY_CHOICES
from .validators import (
    reject_suspicious,
    sanitize_text,
    validate_decimal_range,
    validate_person_name,
    validate_phone,
)

CONTACT_TOPICS = [
    ("General question", "General question"),
    ("Account opening", "Account opening"),
    ("Deposits & withdrawals", "Deposits & withdrawals"),
    ("Technical support", "Technical support"),
    ("Partnerships", "Partnerships"),
]



PAYMENT_METHODS = [
    ("card", "Card"),
    ("bank", "Bank transfer"),
    ("crypto", "Crypto"),
]

WITHDRAW_METHODS = [
    ("paypal", "PayPal"),
    ("cashapp", "Cash App"),
    ("btc", "Bitcoin (BTC)"),
    ("sol", "Solana (SOL)"),
    ("eth", "Ethereum (ETH)"),
]

TRADE_SYMBOLS = [
    # Forex
    ("EUR/USD", "EUR/USD"),
    ("GBP/USD", "GBP/USD"),
    ("USD/JPY", "USD/JPY"),
    ("AUD/USD", "AUD/USD"),
    ("USD/CAD", "USD/CAD"),
    ("USD/CHF", "USD/CHF"),
    ("NZD/USD", "NZD/USD"),
    ("EUR/GBP", "EUR/GBP"),
    ("EUR/JPY", "EUR/JPY"),
    ("GBP/JPY", "GBP/JPY"),
    ("EUR/CHF", "EUR/CHF"),
    # Metals & Energies
    ("XAU/USD", "XAU/USD"),
    ("XAG/USD", "XAG/USD"),
    ("XPT/USD", "XPT/USD"),
    ("XPD/USD", "XPD/USD"),
    ("BRENT", "BRENT"),
    ("WTI", "WTI"),
    ("NATGAS", "NATGAS"),
    # Indices
    ("US500", "US500"),
    ("NAS100", "NAS100"),
    ("GER40", "GER40"),
    ("UK100", "UK100"),
    # Crypto
    ("BTC/USD", "BTC/USD"),
    ("ETH/USD", "ETH/USD"),
    ("SOL/USD", "SOL/USD"),
    ("XRP/USD", "XRP/USD"),
    ("BNB/USD", "BNB/USD"),
    ("ADA/USD", "ADA/USD"),
    ("DOGE/USD", "DOGE/USD"),
    ("AVAX/USD", "AVAX/USD"),
    ("DOT/USD", "DOT/USD"),
    ("LINK/USD", "LINK/USD"),
    ("LTC/USD", "LTC/USD"),
    ("ATOM/USD", "ATOM/USD"),
    # Stocks
    ("AAPL", "AAPL"),
    ("MSFT", "MSFT"),
    ("NVDA", "NVDA"),
    ("TSLA", "TSLA"),
    ("AMZN", "AMZN"),
    ("AMD", "AMD"),
    ("NFLX", "NFLX"),
    ("ADBE", "ADBE"),
    ("CRM", "CRM"),
    ("ORCL", "ORCL"),
    ("V", "V"),
    ("MA", "MA"),
    ("GS", "GS"),
    ("MS", "MS"),
    ("BAC", "BAC"),
    ("JNJ", "JNJ"),
    ("UNH", "UNH"),
    ("KO", "KO"),
    ("MCD", "MCD"),
    ("DIS", "DIS"),
    ("WMT", "WMT"),
    ("COST", "COST"),
    ("XOM", "XOM"),
    ("CVX", "CVX"),
]

TRADE_SIDES = [("buy", "Buy"), ("sell", "Sell")]


class ContactForm(forms.Form):
    first_name = forms.CharField(max_length=80)
    last_name = forms.CharField(max_length=80)
    email = forms.EmailField(max_length=254)
    topic = forms.ChoiceField(choices=CONTACT_TOPICS)
    message = forms.CharField(min_length=10, max_length=2000)

    def clean_first_name(self):
        return validate_person_name(self.cleaned_data["first_name"], "first name")

    def clean_last_name(self):
        return validate_person_name(self.cleaned_data["last_name"], "last name")

    def clean_email(self):
        return sanitize_text(self.cleaned_data["email"], max_length=254).lower()

    def clean_message(self):
        raw = self.cleaned_data["message"]
        reject_suspicious(raw, "message")
        cleaned = sanitize_text(raw, max_length=2000, allow_newlines=True)
        if len(cleaned) < 10:
            raise forms.ValidationError("Message must be at least 10 characters.")
        return cleaned


class LoginForm(forms.Form):
    identifier = forms.CharField(max_length=254)
    password = forms.CharField(min_length=8, max_length=128, strip=False)

    def clean_identifier(self):
        raw = self.cleaned_data["identifier"]
        reject_suspicious(raw, "identifier")
        cleaned = sanitize_text(raw, max_length=254)
        if not cleaned:
            raise forms.ValidationError("Please enter your email or username.")
        return cleaned


class SignupForm(forms.Form):
    first_name = forms.CharField(max_length=80)
    last_name = forms.CharField(max_length=80)
    email = forms.EmailField(max_length=254)
    phone = forms.CharField(max_length=25)
    avatar = forms.ImageField(required=False)
    country = forms.ChoiceField(choices=COUNTRY_CHOICES)
    referral_code = forms.CharField(max_length=16, required=False)
    password = forms.CharField(min_length=8, max_length=128, strip=False)
    agree_terms = forms.BooleanField(required=True)

    def clean_first_name(self):
        return validate_person_name(self.cleaned_data["first_name"], "first name")

    def clean_last_name(self):
        return validate_person_name(self.cleaned_data["last_name"], "last name")

    def clean_email(self):
        return sanitize_text(self.cleaned_data["email"], max_length=254).lower()

    def clean_phone(self):
        return validate_phone(self.cleaned_data["phone"])

    def clean_avatar(self):
        img = self.cleaned_data.get("avatar")
        if not img:
            return None
        if img.size > 5 * 1024 * 1024:
            raise forms.ValidationError("Avatar image must be 5 MB or smaller.")
        if getattr(img, "content_type", "") not in ("image/jpeg", "image/png", "image/webp", "image/gif"):
            raise forms.ValidationError("Please upload a JPG, PNG, WebP, or GIF image.")
        return img

    def clean_referral_code(self):
        code = sanitize_text(self.cleaned_data.get("referral_code", ""), max_length=16).upper()
        return "".join(ch for ch in code if ch.isalnum())

    def clean_password(self):
        pw = self.cleaned_data["password"]
        validate_password(pw)
        return pw


class DepositForm(forms.Form):
    amount = forms.CharField(max_length=32)
    method = forms.CharField(max_length=16)
    reference = forms.CharField(max_length=180, required=False)

    def clean_method(self):
        from .models import DepositMethod
        code = sanitize_text(self.cleaned_data["method"], max_length=16).lower()
        if DepositMethod.objects.exists():
            if not DepositMethod.objects.filter(code=code, is_active=True).exists():
                raise forms.ValidationError("Unsupported deposit method.")
        elif code not in ("paypal", "cashapp", "btc", "sol", "eth"):
            raise forms.ValidationError("Unsupported deposit method.")
        return code

    def clean_amount(self):
        return validate_decimal_range(
            self.cleaned_data["amount"],
            min_value=Decimal("0.01"),
            max_value=Decimal("100000000.00"),
            field_name="deposit amount",
        )

    def clean_reference(self):
        raw = self.cleaned_data.get("reference", "")
        reject_suspicious(raw, "reference")
        return sanitize_text(raw, max_length=180)


def _clean_optional_amount(raw: str, *, min_value: Decimal, field_name: str):
    """Validate optional amount input; return None when omitted so view uses admin config."""
    text = (raw or "").strip()
    if not text:
        return None
    return validate_decimal_range(
        text,
        min_value=min_value,
        max_value=Decimal("100000000.00"),
        field_name=field_name,
    )


class MiningSubscribeForm(forms.Form):
    plan_id = forms.IntegerField(min_value=1)
    amount = forms.CharField(max_length=32, required=False)

    def clean_amount(self):
        return _clean_optional_amount(
            self.cleaned_data.get("amount", ""),
            min_value=Decimal("0.01"),
            field_name="mining amount",
        )


class TradingPlanSubscribeForm(forms.Form):
    plan_id = forms.IntegerField(min_value=1)
    amount = forms.CharField(max_length=32, required=False)

    def clean_amount(self):
        return _clean_optional_amount(
            self.cleaned_data.get("amount", ""),
            min_value=Decimal("0.01"),
            field_name="plan amount",
        )


class CopySubscribeForm(forms.Form):
    trader_id = forms.IntegerField(min_value=1)
    amount = forms.CharField(max_length=32, required=False)

    def clean_amount(self):
        return _clean_optional_amount(
            self.cleaned_data.get("amount", ""),
            min_value=Decimal("1.00"),
            field_name="allocation amount",
        )


class WithdrawForm(forms.Form):
    amount = forms.CharField(max_length=32)
    method = forms.CharField(max_length=16)
    destination = forms.CharField(min_length=4, max_length=180)

    def clean_method(self):
        from .models import WithdrawMethod
        code = sanitize_text(self.cleaned_data["method"], max_length=16).lower()
        if WithdrawMethod.objects.exists():
            if not WithdrawMethod.objects.filter(code=code, is_active=True).exists():
                raise forms.ValidationError("Unsupported withdrawal method.")
        elif code not in ("paypal", "cashapp", "btc", "sol", "eth"):
            raise forms.ValidationError("Unsupported withdrawal method.")
        return code

    def clean_amount(self):
        return validate_decimal_range(
            self.cleaned_data["amount"],
            min_value=Decimal("0.01"),
            max_value=Decimal("100000000.00"),
            field_name="withdrawal amount",
        )

    def clean_destination(self):
        raw = self.cleaned_data["destination"]
        reject_suspicious(raw, "destination")
        cleaned = sanitize_text(raw, max_length=180)
        if len(cleaned) < 4:
            raise forms.ValidationError("Please enter a valid destination or reference.")
        return cleaned


class OrderForm(forms.Form):
    symbol = forms.ChoiceField(choices=TRADE_SYMBOLS)
    side = forms.ChoiceField(choices=TRADE_SIDES)
    volume = forms.CharField(max_length=16)
    stop_loss = forms.CharField(max_length=24, required=False)
    take_profit = forms.CharField(max_length=24, required=False)

    def clean_volume(self):
        return validate_decimal_range(
            self.cleaned_data["volume"],
            min_value=Decimal("0.01"),
            max_value=Decimal("100.00"),
            field_name="volume",
        )

    def clean_stop_loss(self):
        v = self.cleaned_data.get("stop_loss", "").strip()
        if not v:
            return None
        return validate_decimal_range(
            v, min_value=Decimal("0.0001"), max_value=Decimal("1000000"), field_name="stop loss"
        )

    def clean_take_profit(self):
        v = self.cleaned_data.get("take_profit", "").strip()
        if not v:
            return None
        return validate_decimal_range(
            v, min_value=Decimal("0.0001"), max_value=Decimal("1000000"), field_name="take profit"
        )


class ProfileSettingsForm(forms.Form):
    first_name = forms.CharField(max_length=80)
    last_name = forms.CharField(max_length=80)
    email = forms.EmailField(max_length=254)
    phone = forms.CharField(max_length=25)
    avatar = forms.ImageField(required=False)

    def clean_first_name(self):
        return validate_person_name(self.cleaned_data["first_name"], "first name")

    def clean_last_name(self):
        return validate_person_name(self.cleaned_data["last_name"], "last name")

    def clean_email(self):
        return sanitize_text(self.cleaned_data["email"], max_length=254).lower()

    def clean_phone(self):
        return validate_phone(self.cleaned_data["phone"])


    def clean_avatar(self):
        img = self.cleaned_data.get("avatar")
        if not img:
            return None
        if img.size > 5 * 1024 * 1024:
            raise forms.ValidationError("Avatar image must be 5 MB or smaller.")
        if getattr(img, "content_type", "") not in ("image/jpeg", "image/png", "image/webp", "image/gif"):
            raise forms.ValidationError("Please upload a JPG, PNG, WebP, or GIF image.")
        return img
