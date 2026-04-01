/* ─── Shared constants used across modules ─── */

export const ALL_SERVICES  = ['SMS', 'RCS', 'WABA', 'Voice', 'Chatbot', 'AI_Agent'];
export const ALL_STATUSES  = ['active', 'inactive', 'onboarding', 'suspended'];
export const ALL_BILLING   = ['prepaid', 'postpaid', 'mixed'];

export const SERVICE_COLOR = {
  SMS: 'teal', RCS: 'blue', WABA: 'orange',
  Voice: 'cyan', Chatbot: 'purple', AI_Agent: 'magenta',
};

export const STATUS_COLOR = {
  active: 'success', inactive: 'default', onboarding: 'warning', suspended: 'error',
};

export const BILLING_COLOR = { prepaid: 'blue', postpaid: 'purple', mixed: 'orange' };

export const TXN_COLOR = {
  top_up: 'green', invoice_payment: 'blue', partial_payment: 'orange',
  deduction: 'red', adjustment: 'default', refund: 'purple',
};

export const TXN_LABEL = {
  top_up: 'Top Up', invoice_payment: 'Invoice Payment',
  partial_payment: 'Partial Payment', deduction: 'Deduction',
  adjustment: 'Adjustment', refund: 'Refund',
};

export const INV_STATUS = {
  pending: { color: 'orange', text: 'Pending' },
  partial: { color: 'gold', text: 'Partial' },
  paid:    { color: 'green', text: 'Paid' },
  overdue: { color: 'red', text: 'Overdue' },
};

/* ─── Helpers ─── */
export const inr = v => `₹${Number(v || 0).toLocaleString('en-IN')}`;

export function timeAgo(d) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}
