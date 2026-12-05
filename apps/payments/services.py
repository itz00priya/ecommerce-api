import hashlib
import hmac

from django.conf import settings
from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.orders.models import Order
from .models import Payment


def sign(message: str) -> str:
    return hmac.new(
        settings.PAYMENT_GATEWAY_SECRET.encode(), message.encode(), hashlib.sha256
    ).hexdigest()


def sign_bytes(raw: bytes) -> str:
    return hmac.new(
        settings.PAYMENT_GATEWAY_SECRET.encode(), raw, hashlib.sha256
    ).hexdigest()


@transaction.atomic
def mark_paid(payment_id, gateway_payment_id):
    """Idempotent: do baar chalane par bhi ek hi baar paid hota hai."""
    payment = Payment.objects.select_for_update().select_related("order").get(pk=payment_id)
    if payment.status == Payment.Status.PAID:
        return payment

    order = Order.objects.select_for_update().get(pk=payment.order_id)
    if order.status == Order.Status.CANCELLED:
        raise ValidationError({"detail": "Order is cancelled."})

    payment.status = Payment.Status.PAID
    payment.gateway_payment_id = gateway_payment_id
    payment.save(update_fields=["status", "gateway_payment_id"])

    if order.status == Order.Status.PENDING:
        order.status = Order.Status.PAID
        order.save(update_fields=["status"])
    return payment