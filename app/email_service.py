import html
import json
import logging
import os
import sys
import threading
import urllib.error
import urllib.request
from decimal import Decimal
from typing import Iterable

from django.conf import settings
from django.utils import timezone

logger = logging.getLogger("app")

RESEND_ENDPOINT = "https://api.resend.com/emails"

ACCENT_STYLES = {
    "success": ("#00D26A", "rgba(0, 210, 106, 0.14)", "rgba(0, 210, 106, 0.35)"),
    "info": ("#6D85FF", "rgba(79, 107, 255, 0.16)", "rgba(79, 107, 255, 0.40)"),
    "warning": ("#FBBF24", "rgba(251, 191, 36, 0.14)", "rgba(251, 191, 36, 0.35)"),
    "danger": ("#FF5A3D", "rgba(255, 77, 46, 0.14)", "rgba(255, 77, 46, 0.35)"),
}


def _get_resend_config() -> tuple[str, str]:
    api_key = (
        getattr(settings, "RESEND_API_KEY", None)
        or os.environ.get("RESEND_API_KEY", "")
    ).strip()
    from_email = (
        getattr(settings, "RESEND_FROM_EMAIL", None)
        or os.environ.get("RESEND_FROM_EMAIL", "service@fomoasset.com")
    ).strip()
    if from_email and "<" not in from_email:
        from_header = f"Fomo Asset <{from_email}>"
    else:
        from_header = from_email or "Fomo Asset <service@fomoasset.com>"
    return api_key, from_header


def render_fomo_email_html(
    *,
    title: str,
    badge: str = "ACCOUNT ACTIVITY",
    tone: str = "info",
    greeting_name: str = "Trader",
    message: str = "",
    highlight_label: str = "",
    highlight_value: str = "",
    details: Iterable[tuple[str, str]] | None = None,
    cta_label: str = "Open Fomo Terminal",
    cta_url: str = "https://fomoasset.com/dashboard",
) -> str:
    """Render a dark obsidian Fomo-branded, email-client-safe HTML notification."""
    fg, bg, border = ACCENT_STYLES.get(tone, ACCENT_STYLES["info"])
    esc = html.escape
    ts = timezone.now().strftime("%b %d, %Y · %H:%M UTC")

    highlight_block = ""
    if highlight_value:
        highlight_block = f"""
        <tr>
          <td style="padding: 0 28px 20px 28px;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#090715;border:1px solid {border};border-radius:16px;">
              <tr>
                <td style="padding:18px 20px;text-align:center;">
                  <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#8A899E;margin-bottom:6px;">
                    {esc(highlight_label or 'AMOUNT')}
                  </div>
                  <div style="font-size:28px;font-weight:800;letter-spacing:-0.02em;color:{fg};font-family:'SF Mono',Menlo,Monaco,Consolas,monospace;">
                    {esc(highlight_value)}
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        """

    details_rows = ""
    if details:
        row_html = []
        for k, v in details:
            if v in (None, ""):
                continue
            row_html.append(
                f"""
                <tr>
                  <td style="padding:10px 14px;font-size:12px;color:#8A899E;border-bottom:1px solid rgba(255,255,255,0.06);">{esc(str(k))}</td>
                  <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#FFFFFF;text-align:right;border-bottom:1px solid rgba(255,255,255,0.06);font-family:'SF Mono',Menlo,Monaco,Consolas,monospace;">{esc(str(v))}</td>
                </tr>
                """
            )
        if row_html:
            details_rows = f"""
            <tr>
              <td style="padding: 0 28px 22px 28px;">
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0B0917;border:1px solid rgba(255,255,255,0.07);border-radius:14px;overflow:hidden;">
                  {''.join(row_html)}
                </table>
              </td>
            </tr>
            """

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{esc(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#06040F;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#FFFFFF;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#06040F;padding:32px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#0E0C1A;border:1px solid rgba(255,255,255,0.09);border-radius:22px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.65);">
          <!-- Top Brand Bar -->
          <tr>
            <td style="background:linear-gradient(135deg,#14112B 0%,#0E0C1A 100%);padding:22px 28px;border-bottom:1px solid rgba(255,255,255,0.07);">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-size:22px;font-weight:800;letter-spacing:-0.03em;color:#FFFFFF;">
                    <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#4F6BFF;margin-right:8px;vertical-align:middle;"></span>fomo
                  </td>
                  <td align="right">
                    <span style="display:inline-block;padding:5px 11px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:{fg};background:{bg};border:1px solid {border};">
                      {esc(badge)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Heading & Message -->
          <tr>
            <td style="padding:28px 28px 18px 28px;">
              <div style="font-size:12px;color:#8A899E;margin-bottom:8px;">Hi {esc(greeting_name)},</div>
              <h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.25;font-weight:800;letter-spacing:-0.02em;color:#FFFFFF;">
                {esc(title)}
              </h1>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#C6C5DA;">
                {esc(message)}
              </p>
            </td>
          </tr>

          {highlight_block}
          {details_rows}

          <!-- Primary CTA -->
          <tr>
            <td style="padding:4px 28px 28px 28px;" align="center">
              <a href="{esc(cta_url)}" style="display:inline-block;background-color:#4F6BFF;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:13px 28px;border-radius:14px;letter-spacing:0.01em;">
                {esc(cta_label)} &rarr;
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#090715;padding:18px 28px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
              <div style="font-size:11px;color:#6B6A7E;line-height:1.6;">
                Sent by <strong style="color:#9B9AB0;">Fomo Asset</strong> · {esc(ts)}<br />
                Security tip: Fomo will never ask for your password, private keys, or recovery phrase.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def _send_resend_http(to_email: str, subject: str, html_body: str, text_body: str = "") -> dict:
    api_key, from_header = _get_resend_config()
    if not api_key:
        logger.warning("Resend skipped: RESEND_API_KEY not configured")
        return {"ok": False, "error": "RESEND_API_KEY missing"}

    payload = {
        "from": from_header,
        "to": [to_email],
        "subject": subject,
        "html": html_body,
    }
    if text_body:
        payload["text"] = text_body

    req = urllib.request.Request(
        RESEND_ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "fomo-broker/1.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            data = json.loads(raw) if raw else {}
            logger.info("Resend email sent to %s | subject=%s | id=%s", to_email, subject, data.get("id"))
            return {"ok": True, "id": data.get("id"), "status": resp.status, "data": data}
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace") if exc.fp else str(exc)
        logger.warning("Resend HTTP %s for %s: %s", exc.code, to_email, err_body)
        return {"ok": False, "status": exc.code, "error": err_body}
    except Exception as exc:
        logger.warning("Resend network error for %s: %s", to_email, exc)
        return {"ok": False, "error": str(exc)}


def send_user_action_email(
    user_or_profile,
    *,
    subject: str,
    title: str,
    message: str,
    badge: str = "ACCOUNT ACTIVITY",
    tone: str = "info",
    highlight_label: str = "",
    highlight_value: str = "",
    details: Iterable[tuple[str, str]] | None = None,
    cta_label: str = "Open Fomo Terminal",
    cta_url: str = "https://fomoasset.com/dashboard",
    sync: bool = False,
) -> dict:
    """
    Send a styled HTML notification email for any user action via Resend API.
    Runs asynchronously in a background daemon thread by default (or synchronously when sync=True).
    """
    user = getattr(user_or_profile, "user", user_or_profile)
    to_email = (getattr(user, "email", "") or "").strip()
    if not to_email or "@" not in to_email:
        return {"ok": False, "error": "User has no valid email"}

    greeting = getattr(user, "first_name", "") or getattr(user, "username", "") or "Trader"
    html_body = render_fomo_email_html(
        title=title,
        badge=badge,
        tone=tone,
        greeting_name=greeting,
        message=message,
        highlight_label=highlight_label,
        highlight_value=highlight_value,
        details=details,
        cta_label=cta_label,
        cta_url=cta_url,
    )
    text_body = f"{title}\n\n{message}"

    # Avoid spawning real network threads during Django unit tests unless mocked/sync
    in_tests = "test" in sys.argv
    if sync or in_tests:
        return _send_resend_http(to_email, subject, html_body, text_body)

    t = threading.Thread(
        target=_send_resend_http,
        args=(to_email, subject, html_body, text_body),
        daemon=True,
    )
    t.start()
    return {"ok": True, "queued": True, "to": to_email}


def format_usd_signed(amount: Decimal | float | None) -> str:
    if amount is None:
        return ""
    val = float(amount)
    sign = "+" if val >= 0 else "-"
    return f"{sign}${abs(val):,.2f}"


def send_signup_otp_email(email: str, otp_code: str, first_name: str = "Trader", brand_name: str = "Fomo Asset") -> bool:
    """Backward-compatible styled OTP email helper powered by Resend."""
    html_body = render_fomo_email_html(
        title="Verify Your Email Address",
        badge="VERIFICATION CODE",
        tone="info",
        greeting_name=first_name or "Trader",
        message=f"Use the one-time verification code below to confirm your {brand_name} account.",
        highlight_label="VERIFICATION CODE",
        highlight_value=str(otp_code),
    )
    res = _send_resend_http(email, f"{brand_name} · Verification Code {otp_code}", html_body, f"Code: {otp_code}")
    return bool(res.get("ok"))
