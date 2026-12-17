import { ASSET_CLASS_LABELS } from '../utils/assetClassBuckets.js';

const cashOf = point => point
  ? (point[ASSET_CLASS_LABELS.cash] || 0) + (point[ASSET_CLASS_LABELS.other] || 0)
  : null;

// Own remunerated account plus cash, without shared accounts or investments.
export function availableCash(evolution) {
  if (!evolution?.length) return null;
  const current = cashOf(evolution.at(-1));
  const previous = evolution.length > 1 ? cashOf(evolution.at(-2)) : null;
  const change = previous == null ? null : current - previous;
  const pct = change == null || !previous ? null : (change / previous) * 100;
  return { current, change, pct };
}
