import { classifyLiquidEntry } from '../utils/assetClassBuckets.js';

// Safety cushion per person: remunerated account plus cash, by the goal's deadline (YYYY-MM).

const monthIndex = key => {
  const [year, month] = key.split('-').map(Number);
  return year * 12 + month - 1;
};
const indexOfDate = date => date.getFullYear() * 12 + date.getMonth();

export function cashOfMonth(month) {
  if (!month) return null;
  return month.entries
    .filter(row => !row.isTravel && !row.isHousing && ['cash', 'other'].includes(classifyLiquidEntry(row)))
    .reduce((sum, row) => sum + row.amount, 0);
}

// The car is paid first, so its pending payments come out of the cushion.
export function pendingCarPayment(share, payments = []) {
  return Math.round(payments.filter(p => !p.paid).reduce((sum, p) => sum + p.total, 0) * share * 100) / 100;
}

export function cashAfterCar(cash, carPayment) {
  if (cash == null) return null;
  return Math.max(0, cash - (carPayment || 0));
}

export function cushionProgress(cash, target, deadline, now = new Date()) {
  if (cash == null || !target || !deadline) return null;
  const missing = Math.max(0, target - cash);
  const monthsLeft = Math.max(0, monthIndex(deadline) - indexOfDate(now));
  return {
    cash,
    target,
    pct: Math.min(100, Math.max(0, cash / target * 100)),
    missing,
    monthsLeft,
    monthly: monthsLeft === 0 ? null : Math.ceil(missing / monthsLeft),
  };
}
