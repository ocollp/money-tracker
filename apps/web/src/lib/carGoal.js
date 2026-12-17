import { ownSharedFundInPatrimony } from './sharedFund.js';
import { classifyLiquidEntry } from '../utils/assetClassBuckets.js';

export function remuneratedBalance(month) {
  if (!month) return null;
  return month.entries.filter(row => !row.isHousing && !row.isTravel && classifyLiquidEntry(row) === 'cash')
    .reduce((sum, row) => sum + row.amount, 0);
}

export function carSavingsBalance(month, share) {
  const personal = savingsPaceBalance(month);
  if (personal == null) return null;
  return personal + ownSharedFundInPatrimony(month, share);
}

export function carGoal(price, olga, andrea, owners = ['Olga', 'Andrea'], paid = 0) {
  const shares = [0.65, 0.35];
  const people = [olga, andrea].map((balance, i) => {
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
