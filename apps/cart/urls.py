from django.urls import path

from .views import CartView, CartAddView, CartItemView

urlpatterns = [
    path("cart/", CartView.as_view(), name="cart"),
    path("cart/add/", CartAddView.as_view(), name="cart-add"),
    path("cart/items/<int:item_id>/", CartItemView.as_view(), name="cart-item"),
]