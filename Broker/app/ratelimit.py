import hashlib
import logging
import time

from django.conf import settings
from django.core.cache import cache
from django.http import HttpResponse, JsonResponse

security_logger = logging.getLogger("app.security")

# (limit, window_seconds)
AUTH_POST_LIMIT = (10, 60)
ACTION_POST_LIMIT = (20, 60)
PUBLIC_GET_LIMIT = (120, 60)


def get_client_ip(request) -> str:
    xff = request.META.get("HTTP_X_FORWARDED_FOR", "")
    if xff:
        return xff.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR", "127.0.0.1")


def _rule_for(request):
    path = request.path
    if request.method == "POST":
        if path in ("/login/", "/signup/", "/verify-otp/", "/verify-otp/resend/", "/contact/"):
            return "auth_post", AUTH_POST_LIMIT
        return "action_post", ACTION_POST_LIMIT
    return "get", PUBLIC_GET_LIMIT


class RateLimitMiddleware:
    """Sliding-bucket fixed-window rate limiter backed by Django's cache (Redis in prod, LocMem locally)."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if not getattr(settings, "RATE_LIMIT_ENABLED", True):
            return self.get_response(request)

        path = request.path
        if path.startswith(("/static/", "/media/")):
            return self.get_response(request)

        bucket, (limit, window) = _rule_for(request)
        ip = get_client_ip(request)
        ident = hashlib.sha256(f"{ip}:{bucket}:{path}".encode()).hexdigest()[:24]
        slot = int(time.time() // window)
        key = f"rl:{ident}:{slot}"

        try:
            if cache.add(key, 1, timeout=window + 2):
                count = 1
            else:
                count = cache.incr(key)
        except Exception:
            # Never break the site if cache backend is temporarily unreachable
            return self.get_response(request)

        remaining = max(0, limit - count)
        if count > limit:
            security_logger.warning("Rate limit exceeded (%s) for IP %s on %s", bucket, ip, path)
            retry_after = window - int(time.time() % window)
            if path.startswith("/health/") or request.headers.get("Accept", "").startswith("application/json"):
                resp = JsonResponse({"error": "Too many requests. Please try again shortly."}, status=429)
            else:
                resp = HttpResponse("Too many requests. Please slow down and try again shortly.", status=429, content_type="text/plain")
            resp["Retry-After"] = str(max(1, retry_after))
            resp["X-RateLimit-Limit"] = str(limit)
            resp["X-RateLimit-Remaining"] = "0"
            return resp

        response = self.get_response(request)
        response["X-RateLimit-Limit"] = str(limit)
        response["X-RateLimit-Remaining"] = str(remaining)
        return response
