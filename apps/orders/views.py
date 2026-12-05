from django.shortcuts import render

# Create your views here.
from drf_spectacular.utils import extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Order
from .serializers import OrderSerializer, CheckoutSerializer
from .services import create_order_from_cart, cancel_order


class CheckoutView(APIView):
    @extend_schema(request=CheckoutSerializer, responses={201: OrderSerializer})
    def post(self, request):
        s = CheckoutSerializer(data=request.data, context={"request": request})
        s.is_valid(raise_exception=True)
        order = create_order_from_cart(request.user, s.validated_data["address_text"])
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderSerializer

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("items__product")

    @extend_schema(request=None, responses=OrderSerializer)
    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = cancel_order(pk, request.user)
        return Response(OrderSerializer(order).data)