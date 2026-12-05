import pytest
from rest_framework.test import APIClient

from apps.products.models import Category, Product
from apps.users.models import User


@pytest.fixture
def user(db):
    return User.objects.create_user(
        email="u@example.com", username="u", password="Test@12345"
    )


@pytest.fixture
def client(user):
    c = APIClient()
    c.force_authenticate(user)
    return c


@pytest.fixture
def product(db):
    category = Category.objects.create(name="Mobiles")
    return Product.objects.create(
        category=category, name="Phone", price="1000.00", stock=5
    )