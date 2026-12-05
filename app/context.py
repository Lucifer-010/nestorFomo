import os

# Optional per-colour overrides: set any of these in .env to recolour the whole site.
THEME_VARS = {
    "THEME_BG": "--c-bg", "THEME_BG2": "--c-bg2", "THEME_CARD": "--c-card", "THEME_INK": "--c-ink",
    "THEME_MUTED": "--c-muted", "THEME_ACCENT": "--c-accent", "THEME_ACCENT_DEEP": "--c-accent-deep",
    "THEME_ACCENT2": "--c-accent2", "THEME_ACCENT3": "--c-accent3", "THEME_ACCENT4": "--c-accent4",
    "THEME_ACCENT5": "--c-accent5", "THEME_UP": "--up", "THEME_DOWN": "--dn",
}


def brand(request):
    name = os.environ.get("BROKER_NAME", "Lumen")
    overrides = ";".join(f"{css}:{os.environ[k]}" for k, css in THEME_VARS.items() if os.environ.get(k))
    return {
        "BROKER_NAME": name,
        "BROKER_TAGLINE": os.environ.get("BROKER_TAGLINE", "Markets, made gentle."),
        "BROKER_DOMAIN": os.environ.get("BROKER_DOMAIN", f"{name.lower().replace(' ', '')}.com"),
        "BROKER_ADDRESS": os.environ.get("BROKER_ADDRESS", "12 Finsbury Square, London EC2A 1AS"),
        "BROKER_PHONE": os.environ.get("BROKER_PHONE", "+44 20 0000 0000"),
        "THEME": os.environ.get("THEME", "sage"),
        "DEFAULT_MODE": os.environ.get("DEFAULT_MODE", "light"),
        "THEME_OVERRIDES": (":root{" + overrides + "}") if overrides else "",
    }
