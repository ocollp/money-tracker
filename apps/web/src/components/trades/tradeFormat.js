const eur2 = new Intl.NumberFormat('ca-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });

const eur0 = new Intl.NumberFormat('ca-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0 });

/** `whole` rounds to euros like the dashboard cards; individual trades keep cents. */
export function formatEur(n, { sign = false, whole = false } = {}) {
  if (n == null || Number.isNaN(n)) return '—';
  const s = (whole ? eur0 : eur2).format(n);
  return sign && n > 0 ? `+${s}` : s;
}

export function formatPctSigned(n, digits = 1) {
  if (n == null || Number.isNaN(n)) return '—';
  return `${n > 0 ? '+' : ''}${n.toLocaleString('ca-ES', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
}

export function formatTradeDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('ca-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const toneOf = (n) => (n > 0 ? 'text-positive' : n < 0 ? 'text-negative' : 'text-text-secondary');

// Chart tokens (dark surface). Gain/loss also differ by position (above/below zero) and sign in labels.
export const CHART = {
  gain: '#34d399',
  loss: '#f87171',
  line: '#38bdf8',
  grid: 'rgba(255,255,255,0.06)',
  axis: '#94a3b8',
  tooltip: { background: '#0f1520', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, fontSize: 12 },
};
