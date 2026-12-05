from django.core.management.base import BaseCommand

from app.seed import (
    ensure_copy_traders,
    ensure_deposit_methods,
    ensure_mining_plans,
    ensure_superuser,
    ensure_trading_plans,
    ensure_withdraw_methods,
)


class Command(BaseCommand):
    help = "Seed deposit methods, withdrawal methods, plans, copy traders, and superuser."

    def handle(self, *args, **options):
        ensure_deposit_methods()
        ensure_withdraw_methods()
        ensure_mining_plans()
        ensure_trading_plans()
        ensure_copy_traders()
        ensure_superuser()
        self.stdout.write(self.style.SUCCESS("Seeded deposit/withdrawal methods, plans, copy traders, and superuser."))
