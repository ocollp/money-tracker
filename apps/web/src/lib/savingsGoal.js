import { classifyLiquidEntry } from '../utils/assetClassBuckets.js';

// Safety cushion per person: remunerated account plus cash, by the end of June.
export const SAVINGS_GOAL = {
  title: 'Coixí de seguretat',
  deadline: '2027-07', // the 1 Jul entry closes the end of June
  targets: { Olga: 10000, Andrea: 6000 },
};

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

export function cushionProgress(cash, target, goal = SAVINGS_GOAL, now = new Date()) {
  if (cash == null || !target) return null;
  const missing = Math.max(0, target - cash);
  const monthsLeft = Math.max(0, monthIndex(goal.deadline) - indexOfDate(now));
  return {
    cash,
    target,
    pct: Math.min(100, Math.max(0, cash / target * 100)),
    missing,
    monthsLeft,
    monthly: monthsLeft === 0 ? null : Math.ceil(missing / monthsLeft),
  };
}
