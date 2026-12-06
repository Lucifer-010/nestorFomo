from django.contrib import admin
from django.urls import path, re_path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import HttpResponse
from django.views.static import serve
from app.views import DASH, PAGES, dash, deposit_qr, favicon, health, logout_view, mark_notifications_read, page, resend_signup_otp, verify_otp
from app.chat_views import (
    admin_chat_console,
    admin_chat_detail,
    admin_chat_reply,
    admin_chat_sessions,
    admin_chat_status,
    chat_messages,
    chat_send,
)


def serve_react_app(request, *args, **kwargs):
    dist_index = settings.BASE_DIR / "frontend" / "dist" / "index.html"
    if dist_index.exists():
        html = dist_index.read_text(encoding="utf-8")
        og_img_abs = request.build_absolute_uri("/images/og-preview.png")
        og_url_abs = request.build_absolute_uri()
        html = html.replace('content="/images/og-preview.png"', f'content="{og_img_abs}"')
        if 'property="og:url"' not in html:
            html = html.replace("</head>", f'  <meta property="og:url" content="{og_url_abs}" />\n  </head>')
        return HttpResponse(html, content_type="text/html")
    # Fallback to Django templates
    slug = kwargs.get("slug", "")
    if slug in DASH:
        return dash(request, slug)
    return page(request, slug=slug)


urlpatterns = [
    path("admin/live-chat/", admin_chat_console, name="admin_live_chat"),
    path("admin/live-chat/api/sessions/", admin_chat_sessions, name="admin_chat_sessions"),
    path("admin/live-chat/api/sessions/<int:session_id>/", admin_chat_detail, name="admin_chat_detail"),
    path("admin/live-chat/api/sessions/<int:session_id>/reply/", admin_chat_reply, name="admin_chat_reply"),
    path("admin/live-chat/api/sessions/<int:session_id>/status/", admin_chat_status, name="admin_chat_status"),
    path("api/chat/messages/", chat_messages, name="chat_messages"),
    path("api/chat/send/", chat_send, name="chat_send"),
    path("api/", include("app.api_urls")),
    path("verify-otp/", verify_otp, name="verify_otp"),
    path("verify-otp/resend/", resend_signup_otp, name="resend_signup_otp"),
    path("admin/", admin.site.urls),
    path("health/", health, name="health"),
    path("logout/", logout_view, name="logout"),
    path("notifications/read/", mark_notifications_read, name="notifications_read"),
    path("deposit/qr/<str:code>/", deposit_qr, name="deposit_qr"),
    path("favicon.svg", favicon, name="favicon"),
    path("favicon.ico", favicon),
    re_path(r"^assets/(?P<path>.*)$", serve, {"document_root": settings.BASE_DIR / "frontend" / "dist" / "assets"}),
    re_path(r"^images/(?P<path>.*)$", serve, {"document_root": settings.BASE_DIR / "frontend" / "dist" / "images"}),
    re_path(r"^fonts/(?P<path>.*)$", serve, {"document_root": settings.BASE_DIR / "frontend" / "dist" / "fonts"}),
    path("app/", serve_react_app, name="react_app"),
    re_path(r"^app/.*$", serve_react_app),
]

if getattr(settings, "SERVE_REACT_AT_ROOT", False):
    urlpatterns += [
        path(slug + ("/" if slug else ""), serve_react_app, {"slug": slug}, name=slug or "home")
        for slug in PAGES
    ] + [
        path(slug + "/", serve_react_app, {"slug": slug}, name=slug)
        for slug in DASH
    ] + [
        re_path(
            r"^(?!api/|admin/|assets/|images/|fonts/|media/|health/|logout/|deposit/|notifications/|verify-otp/|favicon).*$",
            serve_react_app,
        )
    ]
else:
    urlpatterns += [
        path(slug + ("/" if slug else ""), page, {"slug": slug}, name=slug or "home")
        for slug in PAGES
    ] + [
        path(slug + "/", dash, {"slug": slug}, name=slug)
        for slug in DASH
    ]

if not settings.USE_MINIO:
    urlpatterns += [
        re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT}),
    ]
