import { classifyLiquidEntry } from '../utils/assetClassBuckets.js';

// Savings goal per person, measured in remunerated account plus cash.
// The 1 Jan entry is the starting point; the 1 Jul entry closes the end of June.
export const SAVINGS_GOAL = {
  title: 'Coixí de seguretat',
  start: '2027-01',
  deadline: '2027-07',
  targets: { Olga: 10000, Andrea: 4000 },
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

// addBack: planned spending paid from savings (e.g. the car), counted as saved once it shows up.
export function savingsGoalProgress(months, target, goal = SAVINGS_GOAL, now = new Date(), addBack = []) {
  if (!months) return null;
  const start = monthIndex(goal.start);
  const deadline = monthIndex(goal.deadline);
  const baseline = months.find(m => indexOfDate(m.date) === start);
  const latest = months.filter(m => indexOfDate(m.date) <= deadline).at(-1);
  const spent = latest
    ? addBack.filter(p => monthIndex(p.date) >= start && monthIndex(p.date) < indexOfDate(latest.date))
      .reduce((sum, p) => sum + p.amount, 0)
    : 0;
  const saved = baseline && latest ? cashOfMonth(latest) - cashOfMonth(baseline) + spent : null;
  const monthsLeft = Math.max(0, deadline - Math.max(indexOfDate(now), start));
  const missing = Math.max(0, target - (saved ?? 0));
  return {
    target,
    saved,
    started: baseline != null,
    pct: saved == null ? 0 : Math.min(100, Math.max(0, saved / target * 100)),
    missing,
    monthsLeft,
    monthly: monthsLeft === 0 ? null : Math.ceil(missing / monthsLeft),
  };
}
