import json
import uuid

from django.contrib.admin.views.decorators import staff_member_required
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .models import LiveChatMessage, LiveChatSession


def _parse_json_or_post(request):
    if request.content_type and "application/json" in request.content_type:
        try:
            return json.loads(request.body.decode("utf-8") or "{}")
        except Exception:
            return {}
    return request.POST


def _get_or_create_chat_session(request, create: bool = False):
    chat_key = request.session.get("live_chat_key")
    session = None
    if request.user.is_authenticated:
        session = LiveChatSession.objects.filter(user=request.user).order_by("-last_message_at", "-id").first()
    if not session and chat_key:
        session = LiveChatSession.objects.filter(session_key=chat_key).first()

    if session and request.user.is_authenticated and not session.user_id:
        session.user = request.user
        full_name = f"{request.user.first_name} {request.user.last_name}".strip()
        if full_name:
            session.visitor_name = full_name
        if request.user.email:
            session.visitor_email = request.user.email
        session.save(update_fields=["user", "visitor_name", "visitor_email"])

    if not session and create:
        new_key = chat_key or uuid.uuid4().hex
        request.session["live_chat_key"] = new_key
        name = "Visitor"
        email = ""
        if request.user.is_authenticated:
            name = f"{request.user.first_name} {request.user.last_name}".strip() or request.user.username or "Client"
            email = request.user.email or ""
        session = LiveChatSession.objects.create(
            session_key=new_key,
            user=request.user if request.user.is_authenticated else None,
            visitor_name=name[:120],
            visitor_email=email[:254],
        )
    return session


def _serialize_message(msg: LiveChatMessage) -> dict:
    return {
        "id": msg.id,
        "sender_type": msg.sender_type,
        "sender_name": msg.sender_name or ("Support" if msg.sender_type == LiveChatMessage.SENDER_ADMIN else "You"),
        "body": msg.body,
        "created_at": msg.created_at.strftime("%H:%M"),
    }


@ensure_csrf_cookie
@require_GET
def chat_messages(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required."}, status=401)
    session = _get_or_create_chat_session(request, create=False)
    if not session:
        return JsonResponse({"session_id": None, "status": "open", "unread": 0, "messages": []})

    mark_read = request.GET.get("read") == "1"
    if mark_read and session.unread_for_user:
        session.unread_for_user = 0
        session.save(update_fields=["unread_for_user"])

    after_id = request.GET.get("after_id")
    qs = session.messages.all()
    if after_id and after_id.isdigit():
        qs = qs.filter(id__gt=int(after_id))

    return JsonResponse({
        "session_id": session.id,
        "status": session.status,
        "visitor_name": session.visitor_name,
        "unread": session.unread_for_user,
        "messages": [_serialize_message(m) for m in qs[:100]],
    })


@require_POST
def chat_send(request):
    if not request.user.is_authenticated:
        return JsonResponse({"ok": False, "error": "Authentication required."}, status=401)
    data = _parse_json_or_post(request)
    body = str(data.get("message", "")).strip()[:2000]
    if not body:
        return JsonResponse({"ok": False, "error": "Message cannot be empty."}, status=400)

    session = _get_or_create_chat_session(request, create=True)
    name = str(data.get("name", "")).strip()[:120]
    email = str(data.get("email", "")).strip()[:254]
    updated_fields = ["last_message_at", "unread_for_admin", "status"]
    if name and session.visitor_name in ("Visitor", "", "Client"):
        session.visitor_name = name
        updated_fields.append("visitor_name")
    if email and not session.visitor_email:
        session.visitor_email = email
        updated_fields.append("visitor_email")

    msg = LiveChatMessage.objects.create(
        session=session,
        sender_type=LiveChatMessage.SENDER_USER,
        sender_name=session.visitor_name or "Visitor",
        body=body,
    )
    session.last_message_at = timezone.now()
    session.unread_for_admin += 1
    session.status = LiveChatSession.STATUS_OPEN
    session.save(update_fields=updated_fields)

    import os
    from .telegram_notify import notify_live_chat_telegram
    brand_name = os.environ.get("BROKER_NAME", "NovaVest Safe Capital")
    admin_url = request.build_absolute_uri("/admin/live-chat/")
    notify_live_chat_telegram(
        brand_name=brand_name,
        admin_url=admin_url,
        sender_name=session.visitor_name or request.user.username,
        sender_email=session.visitor_email or request.user.email,
        message_body=body,
    )

    return JsonResponse({"ok": True, "session_id": session.id, "message": _serialize_message(msg)})


@staff_member_required
def admin_chat_console(request):
    sessions = LiveChatSession.objects.all()[:60]
    return render(request, "admin/live_chat.html", {
        "title": "Live Chat Console",
        "sessions": sessions,
    })


@staff_member_required
@require_GET
def admin_chat_sessions(request):
    sessions = LiveChatSession.objects.all()[:80]
    items = []
    for s in sessions:
        last_msg = s.messages.order_by("-id").first()
        items.append({
            "id": s.id,
            "visitor_name": s.visitor_name or "Visitor",
            "visitor_email": s.visitor_email or (s.user.email if s.user else ""),
            "status": s.status,
            "unread": s.unread_for_admin,
            "last_message": (last_msg.body[:60] if last_msg else ""),
            "last_time": s.last_message_at.strftime("%b %d, %H:%M"),
        })
    return JsonResponse({"sessions": items})


@staff_member_required
@require_GET
def admin_chat_detail(request, session_id: int):
    session = get_object_or_404(LiveChatSession, pk=session_id)
    if session.unread_for_admin:
        session.unread_for_admin = 0
        session.save(update_fields=["unread_for_admin"])
    return JsonResponse({
        "id": session.id,
        "visitor_name": session.visitor_name or "Visitor",
        "visitor_email": session.visitor_email or (session.user.email if session.user else ""),
        "status": session.status,
        "messages": [_serialize_message(m) for m in session.messages.all()],
    })


@staff_member_required
@require_POST
def admin_chat_reply(request, session_id: int):
    session = get_object_or_404(LiveChatSession, pk=session_id)
    data = _parse_json_or_post(request)
    body = str(data.get("message", "")).strip()[:2000]
    if not body:
        return JsonResponse({"ok": False, "error": "Reply cannot be empty."}, status=400)

    support_name = request.user.get_full_name() or request.user.username or "Support"
    msg = LiveChatMessage.objects.create(
        session=session,
        sender_type=LiveChatMessage.SENDER_ADMIN,
        sender_name=support_name[:120],
        body=body,
    )
    session.last_message_at = timezone.now()
    session.unread_for_admin = 0
    session.unread_for_user += 1
    session.status = LiveChatSession.STATUS_OPEN
    session.save(update_fields=["last_message_at", "unread_for_admin", "unread_for_user", "status"])
    return JsonResponse({"ok": True, "message": _serialize_message(msg)})


@staff_member_required
@require_POST
def admin_chat_status(request, session_id: int):
    session = get_object_or_404(LiveChatSession, pk=session_id)
    data = _parse_json_or_post(request)
    new_status = data.get("status")
    if new_status not in (LiveChatSession.STATUS_OPEN, LiveChatSession.STATUS_CLOSED):
        new_status = LiveChatSession.STATUS_CLOSED if session.status == LiveChatSession.STATUS_OPEN else LiveChatSession.STATUS_OPEN
    session.status = new_status
    session.save(update_fields=["status"])
    return JsonResponse({"ok": True, "status": session.status})
