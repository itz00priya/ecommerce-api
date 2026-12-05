from django.contrib import admin

# Register your models here.
from django.contrib import admin

from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ["gateway_order_id", "order", "amount", "status", "created_at"]
    list_filter = ["status"]