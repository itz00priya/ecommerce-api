from rest_framework import serializers

from .models import Payment


class CreatePaymentSerializer(serializers.Serializer):
    order_id = serializers.IntegerField()


class SimulatePaymentSerializer(serializers.Serializer):
    gateway_order_id = serializers.CharField()


class VerifyPaymentSerializer(serializers.Serializer):
    gateway_order_id = serializers.CharField()
    gateway_payment_id = serializers.CharField()
    signature = serializers.CharField()


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ["id", "order", "gateway_order_id", "gateway_payment_id", "amount", "status", "created_at"]