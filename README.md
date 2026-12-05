# E-commerce Backend API

REST API for an online store built with **Django, Django REST Framework, PostgreSQL and Docker**.
JWT auth, cart, transaction-safe checkout with stock handling, and a signed payment flow.

## Features
- JWT authentication (register, login, token refresh) with a custom email-based user model
- Product catalogue with categories, search, price filters, ordering and pagination
- Cart with stock validation
- Checkout wrapped in `transaction.atomic` with `select_for_update` row locks, so stock can never be oversold; any failure rolls everything back
- Order lifecycle: pending, paid, shipped, delivered, cancelled (cancelling restores stock)
- Payment flow with HMAC-SHA256 signature verification and an idempotent webhook (gateway simulated, Razorpay-compatible design)
- Auto-generated Swagger docs, Django admin, pytest suite (89% coverage), GitHub Actions CI

## Tech stack
Python 3.11, Django 5.2, DRF, SimpleJWT, PostgreSQL 16, Docker Compose, pytest, drf-spectacular

## Run locally
```bash
git clone <your-repo-url>
cd ecommerce
cp .env.example .env
docker compose up --build
docker compose exec web python manage.py migrate
docker compose exec web python manage.py createsuperuser
```
- Swagger docs: http://127.0.0.1:8000/api/docs/
- Admin: http://127.0.0.1:8000/admin/

## Run tests
```bash
docker compose exec web pytest --cov=apps
```

## API overview
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register/ | Create account |
| POST | /api/auth/login/ | Get JWT tokens |
| GET | /api/products/ | List products (`?search=`, `?min_price=`, `?max_price=`, `?category=`, `?ordering=`) |
| GET/POST | /api/cart/, /api/cart/add/ | View cart, add items |
| PATCH/DELETE | /api/cart/items/{id}/ | Update or remove item |
| POST | /api/orders/checkout/ | Create order from cart (atomic) |
| GET | /api/orders/ | My orders |
| POST | /api/orders/{id}/cancel/ | Cancel pending order, restore stock |
| POST | /api/payments/create/ | Create payment for an order |
| POST | /api/payments/verify/ | Verify gateway signature |
| POST | /api/payments/webhook/ | Signed gateway webhook (idempotent) |

## Design notes
- `OrderItem.price` stores the price at purchase time, so later price changes do not affect old orders.
- `Order.shipping_address` is a snapshot, so editing an address does not change past orders.
- Business logic lives in `services.py` modules, keeping views thin.

## Database
`User` 1-1 `Cart` 1-n `CartItem` n-1 `Product`; `User` 1-n `Order` 1-n `OrderItem` n-1 `Product`; `Order` 1-n `Payment`; `Category` 1-n `Product`.