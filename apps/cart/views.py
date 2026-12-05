from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Cart, CartItem
from .serializers import (
    CartSerializer, AddToCartSerializer, UpdateCartItemSerializer,
)


def get_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


class CartView(APIView):
    @extend_schema(responses=CartSerializer)
    def get(self, request):
        cart = get_cart(request.user)
        return Response(CartSerializer(cart).data)

    @extend_schema(responses={204: None})
    def delete(self, request):
        get_cart(request.user).items.all().delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CartAddView(APIView):
    @extend_schema(request=AddToCartSerializer, responses={201: CartSerializer})
    def post(self, request):
        s = AddToCartSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        product = s.validated_data["product"]
        qty = s.validated_data["quantity"]

        cart = get_cart(request.user)
        item, _ = CartItem.objects.get_or_create(
            cart=cart, product=product, defaults={"quantity": 0}
        )
        new_qty = item.quantity + qty
        if new_qty > product.stock:
            return Response(
                {"detail": f"Only {product.stock} in stock."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        item.quantity = new_qty
        item.save()
        return Response(CartSerializer(cart).data, status=status.HTTP_201_CREATED)


class CartItemView(APIView):
    def _get_item(self, request, item_id):
        cart = get_cart(request.user)
        return cart, cart.items.select_related("product").filter(id=item_id).first()

    @extend_schema(request=UpdateCartItemSerializer, responses=CartSerializer)
    def patch(self, request, item_id):
        cart, item = self._get_item(request, item_id)
        if not item:
            return Response({"detail": "Item not found."}, status=status.HTTP_404_NOT_FOUND)
        s = UpdateCartItemSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        qty = s.validated_data["quantity"]
        if qty > item.product.stock:
            return Response(
                {"detail": f"Only {item.product.stock} in stock."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        item.quantity = qty
        item.save()
        return Response(CartSerializer(cart).data)

    @extend_schema(responses=CartSerializer)
    def delete(self, request, item_id):
        cart, item = self._get_item(request, item_id)
        if not item:
            return Response({"detail": "Item not found."}, status=status.HTTP_404_NOT_FOUND)
        item.delete()
        return Response(CartSerializer(cart).data)