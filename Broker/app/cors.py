from django.conf import settings
from django.http import HttpResponse


class CorsMiddleware:
    """
    Lightweight, production-safe CORS middleware supporting credentialed cross-subdomain
    requests between fomoasset.com and api.fomoasset.com.
    """

    ALLOW_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    ALLOW_HEADERS = "Content-Type, X-CSRFToken, Authorization, X-Requested-With, Accept"

    def __init__(self, get_response):
        self.get_response = get_response

    def _is_origin_allowed(self, origin: str) -> bool:
        if not origin:
            return False
        if getattr(settings, "CORS_ALLOW_ALL_ORIGINS", False):
            return True
        allowed = getattr(settings, "CORS_ALLOWED_ORIGINS", [])
        return origin in allowed

    def __call__(self, request):
        origin = request.META.get("HTTP_ORIGIN", "").strip()
        allowed = self._is_origin_allowed(origin)

        if request.method == "OPTIONS" and origin:
            response = HttpResponse(status=204)
            if allowed:
                response["Access-Control-Allow-Origin"] = origin
                response["Access-Control-Allow-Credentials"] = "true"
                response["Access-Control-Allow-Methods"] = self.ALLOW_METHODS
                response["Access-Control-Allow-Headers"] = self.ALLOW_HEADERS
                response["Access-Control-Max-Age"] = "86400"
                response["Vary"] = "Origin"
            return response

        response = self.get_response(request)
        if allowed:
            response["Access-Control-Allow-Origin"] = origin
            response["Access-Control-Allow-Credentials"] = "true"
            response["Access-Control-Allow-Methods"] = self.ALLOW_METHODS
            response["Access-Control-Allow-Headers"] = self.ALLOW_HEADERS
            vary = response.get("Vary", "")
            if "Origin" not in vary:
                response["Vary"] = f"{vary}, Origin".strip(", ")
        return response
