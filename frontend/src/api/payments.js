import apiClient from './client';

export async function createPayment(orderId) {
  const { data } = await apiClient.post('/payments/create/', {
    order_id: Number(orderId),
  });
  return data;
}

export async function simulatePayment(gatewayOrderId) {
  const { data } = await apiClient.post('/payments/simulate/', {
    gateway_order_id: gatewayOrderId,
  });
  return data;
}

export async function verifyPayment({
  gateway_order_id,
  gateway_payment_id,
  signature,
}) {
  const { data } = await apiClient.post('/payments/verify/', {
    gateway_order_id,
    gateway_payment_id,
    signature,
  });
  return data;
}

