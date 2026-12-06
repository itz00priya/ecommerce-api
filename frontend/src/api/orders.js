import apiClient from './client';

export async function checkoutOrder(shippingAddress) {
  const { data } = await apiClient.post('/orders/checkout/', {
    shipping_address: shippingAddress,
  });
  return data;
}

export async function fetchOrders(page = 1) {
  const { data } = await apiClient.get('/orders/', { params: { page } });
  return data;
}

export async function fetchOrderById(orderId) {
  const { data } = await apiClient.get(`/orders/${orderId}/`);
  return data;
}

export async function cancelOrder(orderId) {
  const { data } = await apiClient.post(`/orders/${orderId}/cancel/`);
  return data;
}

