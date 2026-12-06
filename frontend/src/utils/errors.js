function formatFieldLabel(field) {
  return field
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function flattenValue(val) {
  if (Array.isArray(val)) {
    return val.map(flattenValue).filter(Boolean).join(', ');
  }
  if (val && typeof val === 'object') {
    return Object.values(val).map(flattenValue).filter(Boolean).join(', ');
  }
  return val != null ? String(val) : '';
}

/**
 * Convert any DRF / Axios error response into a single readable string.
 */
export function parseApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;

  if (!error.response) {
    return error.message || 'Network error. Unable to reach the server.';
  }

  const { data, status } = error.response;

  if (!data) {
    return status >= 500
      ? 'Server error. Please try again later.'
      : fallback;
  }

  if (typeof data === 'string') {
    if (data.trim().startsWith('<')) {
      return `Request failed with status ${status}.`;
    }
    return data;
  }

  if (Array.isArray(data)) {
    const joined = data.map(flattenValue).filter(Boolean).join(', ');
    return joined || fallback;
  }

  if (typeof data === 'object') {
    if (data.detail) {
      return flattenValue(data.detail) || fallback;
    }

    const parts = [];
    for (const [key, value] of Object.entries(data)) {
      const msg = flattenValue(value);
      if (!msg) continue;
      if (key === 'non_field_errors') {
        parts.push(msg);
      } else {
        parts.push(`${formatFieldLabel(key)}: ${msg}`);
      }
    }
    if (parts.length > 0) {
      return parts.join(' | ');
    }
  }

  return fallback;
}

/**
 * Extract per-field validation messages from a DRF 400 response object.
 */
export function extractFieldErrors(error) {
  const data = error?.response?.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {};
  }

  const fieldErrors = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === 'detail' || key === 'non_field_errors') continue;
    const msg = flattenValue(value);
    if (msg) {
      fieldErrors[key] = msg;
    }
  }
  return fieldErrors;
}

