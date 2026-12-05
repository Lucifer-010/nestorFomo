import logging
import re
import unicodedata
from decimal import Decimal, InvalidOperation

from django.core.exceptions import ValidationError
from django.utils.html import strip_tags

security_logger = logging.getLogger("app.security")

_CONTROL_INLINE = re.compile(r"[\x00-\x1f\x7f]")
_CONTROL_MULTILINE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_SUSPICIOUS_PATTERNS = re.compile(
    r"(<\s*script|javascript\s*:|on\w+\s*=|<\s*iframe|<\s*object|<\s*embed)",
    re.IGNORECASE,
)
_PHONE_RE = re.compile(r"^\+?[0-9\s\-()]{7,20}$")
_NAME_RE = re.compile(r"^[\w\s'\-\.]{1,80}$", re.UNICODE)


def sanitize_text(value: str, *, max_length: int = 500, allow_newlines: bool = False) -> str:
    """Normalize unicode, strip HTML tags and control characters, and bound length."""
    if value is None:
        return ""
    text = unicodedata.normalize("NFKC", str(value))
    if "\x00" in text:
        security_logger.warning("Null byte stripped from input")
        text = text.replace("\x00", "")
    pattern = _CONTROL_MULTILINE if allow_newlines else _CONTROL_INLINE
    text = pattern.sub("", text)
    text = strip_tags(text).strip()
    if not allow_newlines:
        text = re.sub(r"\s+", " ", text)
    if len(text) > max_length:
        text = text[:max_length]
    return text


def reject_suspicious(value: str, field_name: str = "input") -> str:
    """Raise ValidationError and log a security warning if XSS/script payloads appear."""
    if value and _SUSPICIOUS_PATTERNS.search(value):
        security_logger.warning("Rejected suspicious payload in field '%s'", field_name)
        raise ValidationError("Invalid characters or markup detected.")
    return value


def validate_person_name(value: str, field_name: str = "name") -> str:
    cleaned = sanitize_text(value, max_length=80)
    reject_suspicious(cleaned, field_name)
    if not cleaned or not _NAME_RE.match(cleaned):
        raise ValidationError(f"Please enter a valid {field_name}.")
    return cleaned


def validate_phone(value: str) -> str:
    cleaned = sanitize_text(value, max_length=25)
    if not _PHONE_RE.match(cleaned):
        raise ValidationError("Please enter a valid phone number.")
    return cleaned


def validate_decimal_range(
    raw_value,
    *,
    min_value: Decimal,
    max_value: Decimal,
    field_name: str = "amount",
) -> Decimal:
    """Safely parse a user-supplied number (allowing commas) and enforce finite bounds."""
    cleaned = sanitize_text(str(raw_value or ""), max_length=32).replace(",", "")
    try:
        dec = Decimal(cleaned)
    except (InvalidOperation, ValueError):
        raise ValidationError(f"Enter a valid numeric {field_name}.")
    if not dec.is_finite():
        raise ValidationError(f"Invalid {field_name}.")
    if dec < min_value or dec > max_value:
        raise ValidationError(f"{field_name.capitalize()} must be between {min_value} and {max_value}.")
    return dec
