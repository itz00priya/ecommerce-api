from decimal import Decimal

from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.cart.models import Cart
from apps.products.models import Product
from .models import Order, OrderItem


@transaction.atomic
def create_order_from_cart(user, shipping_address):
    cart = Cart.objects.filter(user=user).first()
    items = list(cart.items.select_related("product")) if cart else []
    if not items:
        raise ValidationError({"detail": "Cart is empty."})

    # Product rows lock karo, taaki 2 log ek saath last stock na kharid sakein
    product_ids = sorted(i.product_id for i in items)
    products = {
        p.id: p
        for p in Product.objects.select_for_update().filter(id__in=product_ids).order_by("id")
    }

    order = Order.objects.create(
        user=user, total_amount=Decimal("0"), shipping_address=shipping_address
    )

    total = Decimal("0")
    for item in items:
        product = products[item.product_id]
        if not product.is_active:
            raise ValidationError({"detail": f"{product.name} is not available."})
        if item.quantity > product.stock:
            raise ValidationError(
                {"detail": f"Not enough stock for {product.name}. Available: {product.stock}"}
            )
        product.stock -= item.quantity
        product.save(update_fields=["stock"])

        OrderItem.objects.create(
            order=order, product=product, quantity=item.quantity, price=product.price
        )
        total += product.price * item.quantity

    order.total_amount = total
    order.save(update_fields=["total_amount"])

    cart.items.all().delete()
    return order


@transaction.atomic
def cancel_order(order_id, user):
    order = Order.objects.select_for_update().get(pk=order_id, user=user)
    if order.status != Order.Status.PENDING:
        raise ValidationError({"detail": "Only pending orders can be cancelled."})

    for item in order.items.select_related("product"):
        product = Product.objects.select_for_update().get(pk=item.product_id)
        product.stock += item.quantity
        product.save(update_fields=["stock"])

    order.status = Order.Status.CANCELLED
    order.save(update_fields=["status"])
    return order