import apiClient from './client';

export async function fetchProducts(params = {}) {
  const cleanParams = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== '' && value !== null && value !== undefined) {
      cleanParams[key] = value;
    }
  }
  const { data } = await apiClient.get('/products/', { params: cleanParams });
  return data;
}

export async function fetchCategories() {
  const allResults = [];
  let page = 1;
  let hasNext = true;

  while (hasNext) {
    const { data } = await apiClient.get('/categories/', { params: { page } });
    const results = Array.isArray(data) ? data : data?.results || [];
    allResults.push(...results);
    hasNext = Boolean(!Array.isArray(data) && data?.next);
    page += 1;
  }

  return allResults;
}

