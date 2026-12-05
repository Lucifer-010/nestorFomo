import hashlib
from django.core.cache import cache
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .models import CopyTrader, DepositMethod, MiningPlan, TradingPlan, WithdrawMethod

KEY_DEPOSIT_METHODS = "broker:deposit_methods:active"
KEY_WITHDRAW_METHODS = "broker:withdraw_methods:active"
KEY_MINING_PLANS = "broker:mining_plans:active"
KEY_TRADING_PLANS = "broker:trading_plans:active"
KEY_COPY_VERSION = "broker:copy_traders:ver"


def get_copy_cache_version() -> int:
    ver = cache.get(KEY_COPY_VERSION)
    if ver is None:
        cache.set(KEY_COPY_VERSION, 1, timeout=None)
        return 1
    return int(ver)


def make_copy_cache_key(persona: str, query: str) -> str:
    ver = get_copy_cache_version()
    qhash = hashlib.md5(f"{persona}:{query}".encode()).hexdigest()[:12]
    return f"broker:copy_traders:v{ver}:{qhash}"


def invalidate_copy_traders_cache(**kwargs):
    try:
        cache.incr(KEY_COPY_VERSION)
    except ValueError:
        cache.set(KEY_COPY_VERSION, 2, timeout=None)


@receiver([post_save, post_delete], sender=DepositMethod)
def invalidate_deposit_methods(**kwargs):
    cache.delete(KEY_DEPOSIT_METHODS)


@receiver([post_save, post_delete], sender=WithdrawMethod)
def invalidate_withdraw_methods(**kwargs):
    cache.delete(KEY_WITHDRAW_METHODS)


@receiver([post_save, post_delete], sender=MiningPlan)
def invalidate_mining_plans(**kwargs):
    cache.delete(KEY_MINING_PLANS)


@receiver([post_save, post_delete], sender=TradingPlan)
def invalidate_trading_plans(**kwargs):
    cache.delete(KEY_TRADING_PLANS)


@receiver([post_save, post_delete], sender=CopyTrader)
def on_copy_trader_change(**kwargs):
    invalidate_copy_traders_cache()
