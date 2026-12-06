from django.shortcuts import render

# Create your views here.
import hmac
import json
import uuid

from django.conf import settings
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.orders.models import Order
from .models import Payment
from .serializers import (
    CreatePaymentSerializer, SimulatePaymentSerializer,
    VerifyPaymentSerializer, PaymentSerializer,
)
from .services import sign, sign_bytes, mark_paid


class CreatePaymentView(APIView):
    @extend_schema(request=CreatePaymentSerializer, responses={201: PaymentSerializer})
    def post(self, request):
        s = CreatePaymentSerializer(data=request.data)
        s.is_valid(raise_exception=True)

        order = Order.objects.filter(
            id=s.validated_data["order_id"], user=request.user, status=Order.Status.PENDING
        ).first()
        if not order:
            return Response(
                {"detail": "Pending order not found."}, status=status.HTTP_404_NOT_FOUND
            )

        payment = order.payments.filter(status=Payment.Status.CREATED).first()
        if not payment:
            payment = Payment.objects.create(
                order=order,
                gateway_order_id=f"order_{uuid.uuid4().hex[:14]}",
                amount=order.total_amount,
            )
        return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


class SimulatePaymentView(APIView):
    """Fake checkout: customer ke pay karne ke baad gateway jo data frontend ko deta hai, wahi."""

    @extend_schema(request=SimulatePaymentSerializer, responses={200: dict})
    def post(self, request):
        if not settings.ALLOW_PAYMENT_SIMULATION:
            return Response(status=status.HTTP_404_NOT_FOUND)

        s = SimulatePaymentSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        payment = Payment.objects.filter(
            gateway_order_id=s.validated_data["gateway_order_id"],
            order__user=request.user,
            status=Payment.Status.CREATED,
        ).first()
        if not payment:
            return Response({"detail": "Payment not found."}, status=status.HTTP_404_NOT_FOUND)

        payment_id = f"pay_{uuid.uuid4().hex[:14]}"
        return Response({
            "gateway_order_id": payment.gateway_order_id,
            "gateway_payment_id": payment_id,
            "signature": sign(f"{payment.gateway_order_id}|{payment_id}"),
        })


class VerifyPaymentView(APIView):
    @extend_schema(request=VerifyPaymentSerializer, responses=PaymentSerializer)
    def post(self, request):
        s = VerifyPaymentSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data

        payment = Payment.objects.filter(
            gateway_order_id=d["gateway_order_id"], order__user=request.user
        ).first()
        if not payment:
            return Response({"detail": "Payment not found."}, status=status.HTTP_404_NOT_FOUND)

        expected = sign(f"{d['gateway_order_id']}|{d['gateway_payment_id']}")
        if not hmac.compare_digest(expected, d["signature"]):
            return Response({"detail": "Invalid signature."}, status=status.HTTP_400_BAD_REQUEST)

        payment = mark_paid(payment.id, d["gateway_payment_id"])
        return Response(PaymentSerializer(payment).data)


class WebhookView(APIView):
    authentication_classes = []   # gateway JWT nahi bhejta, signature se verify karte hain
    permission_classes = [AllowAny]

    @extend_schema(exclude=True)
    def post(self, request):
        raw = request.body
        received = request.headers.get("X-Gateway-Signature", "")
        if not hmac.compare_digest(sign_bytes(raw), received):
            return Response({"detail": "Invalid signature."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            payload = json.loads(raw)
        except ValueError:
            return Response({"detail": "Invalid JSON."}, status=status.HTTP_400_BAD_REQUEST)

        if payload.get("event") == "payment.captured":
            payment = Payment.objects.filter(
                gateway_order_id=payload.get("gateway_order_id")
            ).first()
            if not payment:
                return Response({"detail": "Payment not found."}, status=status.HTTP_404_NOT_FOUND)
            mark_paid(payment.id, payload.get("gateway_payment_id", ""))

        return Response({"status": "ok"})