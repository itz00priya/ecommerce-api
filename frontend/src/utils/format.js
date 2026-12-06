const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format a numeric or string amount as Indian Rupees (₹).
 */
export function formatINR(value) {
  const num = Number(value);
  if (Number.isNaN(num)) {
    return inrFormatter.format(0);
  }
  return inrFormatter.format(num);
}

/**
 * Format an ISO timestamp into a readable local date/time string.
 */
export function formatDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

