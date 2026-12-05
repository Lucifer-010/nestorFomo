import html
import json
import logging
import threading
import urllib.request

from .models import TelegramSettings

logger = logging.getLogger("app")


def send_telegram_payload(bot_token: str, chat_id: str, text: str) -> bool:
    clean_token = bot_token.strip()
    clean_chat = chat_id.strip()
    if not clean_token or not clean_chat:
        return False
    url = f"https://api.telegram.org/bot{clean_token}/sendMessage"
    payload = json.dumps({
        "chat_id": clean_chat,
        "text": text,
        "parse_mode": "HTML",
        "disable_web_page_preview": True,
    }).encode("utf-8")
    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            return 200 <= resp.status < 300
    except Exception as exc:
        logger.warning("Telegram live-chat alert failed: %s", exc)
        return False


def _dispatch_telegram(text: str) -> bool:
    cfg = TelegramSettings.get_active()
    if not cfg or not cfg.is_enabled or not cfg.bot_token.strip() or not cfg.chat_id.strip():
        return False
    t = threading.Thread(target=send_telegram_payload, args=(cfg.bot_token, cfg.chat_id, text), daemon=True)
    t.start()
    return True


def notify_event_telegram(*, brand_name: str, title: str, fields: list[tuple[str, str]], link_url: str = "", link_label: str = "Open Admin Dashboard") -> bool:
    lines = [f"<b>{html.escape(brand_name)} — {html.escape(title)}</b>"]
    for label, val in fields:
        if val:
            lines.append(f"<b>{html.escape(label)}:</b> {html.escape(str(val))}")
    if link_url:
        lines.append(f"\n<a href=\"{html.escape(link_url)}\">{html.escape(link_label)}</a>")
    return _dispatch_telegram("\n".join(lines))


def notify_live_chat_telegram(*, brand_name: str, admin_url: str, sender_name: str, sender_email: str, message_body: str) -> bool:
    text = (
        f"<b>{html.escape(brand_name)} — New Live Chat Message</b>\n"
        f"<b>Client:</b> {html.escape(sender_name)} ({html.escape(sender_email or 'no email')})\n"
        f"<b>Message:</b> {html.escape(message_body[:500])}\n\n"
        f"<a href=\"{html.escape(admin_url)}\">Open Live Chat Dashboard to Reply</a>"
    )
    return _dispatch_telegram(text)


def notify_deposit_telegram(*, brand_name: str, admin_url: str, client_name: str, client_email: str, amount: str, method_name: str, reference: str = "") -> bool:
    ref_line = f"<b>Reference:</b> {html.escape(reference)}\n" if reference else ""
    text = (
        f"<b>{html.escape(brand_name)} — New Deposit Request</b>\n"
        f"<b>Client:</b> {html.escape(client_name)} ({html.escape(client_email or 'no email')})\n"
        f"<b>Amount:</b> ${html.escape(str(amount))}\n"
        f"<b>Method:</b> {html.escape(method_name)}\n"
        f"{ref_line}\n"
        f"<a href=\"{html.escape(admin_url)}\">Review &amp; Approve Deposit</a>"
    )
    return _dispatch_telegram(text)
