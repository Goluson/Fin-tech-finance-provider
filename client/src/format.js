export const money = (n, currency = 'USD') =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(n ?? 0);

export const shortDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const LABELS = { PARTIALLY_FUNDED: 'Advance paid', FUNDED: 'Fully funded', UNDER_REVIEW: 'Under review' };
export const statusLabel = (s) => LABELS[s] || s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ');
