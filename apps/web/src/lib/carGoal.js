import { classifyLiquidEntry } from '../utils/assetClassBuckets.js';

export function remuneratedBalance(month) {
  if (!month) return null;
  return month.entries.filter(row => !row.isHousing && !row.isTravel && classifyLiquidEntry(row) === 'cash')
    .reduce((sum, row) => sum + row.amount, 0);
}

// Every shared account counts for the car, mortgage and travel ones included,
// split by each person's share.
export function carSavingsBalance(month, share) {
  const personal = savingsPaceBalance(month);
  if (personal == null) return null;
  return personal + (month.travelFund || 0) * share;
}

// Two people: balances, owners and shares go in the same order.
export function carGoal(price, balances, { owners = ['1', '2'], shares = [0.5, 0.5], paid = 0 } = {}) {
  const people = balances.map((balance, i) => {
    const payment = Math.round((price - paid) * shares[i] * 100) / 100;
    return { owner: owners[i], share: shares[i], payment, balance, missing: balance == null ? null : Math.max(0, payment - balance),
      remaining: balance == null ? null : Math.max(0, balance - payment) };
  });
  return { people, missing: people.some(p => p.missing == null) ? null : people.reduce((sum, p) => sum + p.missing, 0) };
}

export function savingsPaceBalance(month) {
  if (!month) return null;
  const bbva = month.entries.filter(row =>
    !row.isHousing && !row.isTravel &&
    String(row.entity).trim().toLowerCase() === 'bbva' &&
    String(row.type).trim().toLowerCase() === 'cash'
  ).reduce((sum, row) => sum + row.amount, 0);
  return remuneratedBalance(month) + bbva;
}
