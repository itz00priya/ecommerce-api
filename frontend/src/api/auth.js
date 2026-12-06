import apiClient from './client';

export async function registerUser({ email, username, phone, password }) {
  const payload = { email, username, password };
  if (phone && phone.trim()) {
    payload.phone = phone.trim();
  }
  const { data } = await apiClient.post('/auth/register/', payload);
  return data;
}

export async function loginUser({ email, password }) {
  const { data } = await apiClient.post('/auth/login/', { email, password });
  return data;
}

export async function refreshAccessToken(refresh) {
  const { data } = await apiClient.post('/auth/token/refresh/', { refresh });
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await apiClient.get('/auth/me/');
  return data;
}

