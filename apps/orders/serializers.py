from rest_framework import serializers

from apps.users.models import Address
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ["id", "product", "product_name", "price", "quantity", "subtotal"]

    def get_subtotal(self, obj):
        return obj.price * obj.quantity


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = ["id", "status", "total_amount", "shipping_address", "created_at", "items"]


class CheckoutSerializer(serializers.Serializer):
    address_id = serializers.IntegerField(required=False)
    shipping_address = serializers.CharField(required=False, allow_blank=False)

    def validate(self, attrs):
        user = self.context["request"].user
        if "address_id" in attrs:
            addr = Address.objects.filter(id=attrs["address_id"], user=user).first()
            if not addr:
                raise serializers.ValidationError({"address_id": "Address not found."})
            attrs["address_text"] = f"{addr.line1}, {addr.city}, {addr.state} - {addr.pincode}"
        elif "shipping_address" in attrs:
            attrs["address_text"] = attrs["shipping_address"]
        else:
            raise serializers.ValidationError("Provide address_id or shipping_address.")
        return attrs