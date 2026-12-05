import json

import pytest
from rest_framework.test import APIClient

from apps.cart.models import CartItem
from apps.orders.models import Order
from apps.payments.services import sign, sign_bytes
from apps.products.models import Product


def make_order(client, product, qty=2):
    client.post("/api/cart/add/", {"product": product.id, "quantity": qty}, format="json")
    r = client.post("/api/orders/checkout/", {"shipping_address": "Surat"}, format="json")
    assert r.status_code == 201
    return r.json()["id"]


def make_payment(client, order_id):
    r = client.post("/api/payments/create/", {"order_id": order_id}, format="json")
    assert r.status_code == 201
    return r.json()["gateway_order_id"]


# ---------- auth ----------
def test_register_and_login(db):
    c = APIClient()
    r = c.post("/api/auth/register/", {
        "email": "new@example.com", "username": "new", "password": "Test@12345"
    }, format="json")
    assert r.status_code == 201

    r = c.post("/api/auth/login/", {"email": "new@example.com", "password": "Test@12345"}, format="json")
    assert r.status_code == 200
    assert "access" in r.json()


# ---------- products ----------
def test_products_list_is_public(db, product):
    r = APIClient().get("/api/products/")
    assert r.status_code == 200
    assert r.json()["count"] == 1


# ---------- cart ----------
def test_cart_respects_stock(client, product):
    r = client.post("/api/cart/add/", {"product": product.id, "quantity": 6}, format="json")
    assert r.status_code == 400


# ---------- checkout ----------
def test_checkout_reduces_stock_and_clears_cart(client, product):
    make_order(client, product, qty=2)
    product.refresh_from_db()
    assert product.stock == 3
    assert CartItem.objects.count() == 0


def test_checkout_rolls_back_when_stock_is_short(client, product):
    client.post("/api/cart/add/", {"product": product.id, "quantity": 3}, format="json")
    Product.objects.filter(pk=product.pk).update(stock=1)  # kisi aur ne kharid liya

    r = client.post("/api/orders/checkout/", {"shipping_address": "Surat"}, format="json")

    assert r.status_code == 400
    product.refresh_from_db()
    assert product.stock == 1
    assert Order.objects.count() == 0
    assert CartItem.objects.count() == 1  # cart waisa ka waisa


def test_cancel_restores_stock(client, product):
    order_id = make_order(client, product, qty=2)
    r = client.post(f"/api/orders/{order_id}/cancel/")
    assert r.status_code == 200
    assert r.json()["status"] == "cancelled"
    product.refresh_from_db()
    assert product.stock == 5


# ---------- payments ----------
def test_valid_signature_marks_order_paid(client, product):
    order_id = make_order(client, product)
    gid = make_payment(client, order_id)
    pid = "pay_test123"

    r = client.post("/api/payments/verify/", {
        "gateway_order_id": gid,
        "gateway_payment_id": pid,
        "signature": sign(f"{gid}|{pid}"),
    }, format="json")

    assert r.status_code == 200
    assert Order.objects.get(pk=order_id).status == "paid"


def test_invalid_signature_is_rejected(client, product):
    order_id = make_order(client, product)
    gid = make_payment(client, order_id)

    r = client.post("/api/payments/verify/", {
        "gateway_order_id": gid,
        "gateway_payment_id": "pay_test123",
        "signature": "wrong",
    }, format="json")

    assert r.status_code == 400
    assert Order.objects.get(pk=order_id).status == "pending"


def test_webhook_marks_paid_and_is_idempotent(client, product):
    order_id = make_order(client, product)
    gid = make_payment(client, order_id)

    body = json.dumps({
        "event": "payment.captured",
        "gateway_order_id": gid,
        "gateway_payment_id": "pay_test123",
    }).encode()
    sig = sign_bytes(body)

    anonymous = APIClient()  # gateway login nahi karta
    for _ in range(2):  # 2 baar bhejo, kuch double nahi hona chahiye
        r = anonymous.post(
            "/api/payments/webhook/", data=body,
            content_type="application/json", HTTP_X_GATEWAY_SIGNATURE=sig,
        )
        assert r.status_code == 200

    assert Order.objects.get(pk=order_id).status == "paid"


def test_webhook_with_bad_signature_is_rejected(db):
    r = APIClient().post(
        "/api/payments/webhook/", data=b"{}",
        content_type="application/json", HTTP_X_GATEWAY_SIGNATURE="bad",
    )
    assert r.status_code == 400