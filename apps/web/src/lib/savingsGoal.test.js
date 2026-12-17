import { describe, it, expect } from 'vitest';
import { cashOfMonth, savingsGoalProgress } from './savingsGoal.js';

const month = (y, m, cash, extra = []) => ({
  date: new Date(y, m - 1, 1),
  entries: [
    { category: 'Cuenta flexible', entity: 'Trade Republic', type: 'Invertido', amount: cash },
    { category: 'Fondo indexado', entity: 'Indexa Capital', type: 'Invertido', amount: 9000 },
    { category: 'Cuenta compartida', entity: 'Revolut', type: 'Cash', amount: 800, isTravel: true },
    ...extra,
  ],
});

describe('savings goal', () => {
  it('counts only the remunerated account and cash', () => {
    expect(cashOfMonth(month(2027, 1, 6000, [{ category: 'Efectivo', entity: 'Efectivo', type: 'Cash', amount: 70 }]))).toBe(6070);
  });

  it('measures what was saved since January and spreads the rest until June', () => {
    const months = [month(2026, 12, 9000), month(2027, 1, 6000), month(2027, 3, 7000)];
    const result = savingsGoalProgress(months, 4000, undefined, new Date(2027, 2, 10));
    expect(result).toMatchObject({ saved: 1000, missing: 3000, monthsLeft: 4, monthly: 750, pct: 25 });
  });

  it('counts the car payment as saved once it leaves the account', () => {
    const car = [{ date: '2027-03', amount: 4900 }];
    const before = [month(2027, 1, 6000), month(2027, 3, 7000)];
    const after = [...before, month(2027, 4, 2600)];
    expect(savingsGoalProgress(before, 4000, undefined, new Date(2027, 2, 10), car).saved).toBe(1000);
    expect(savingsGoalProgress(after, 4000, undefined, new Date(2027, 3, 10), car).saved).toBe(1500);
  });

  it('has not started before the January entry exists', () => {
    const result = savingsGoalProgress([month(2026, 12, 9000)], 4000, undefined, new Date(2026, 11, 17));
    expect(result).toMatchObject({ started: false, saved: null, monthsLeft: 6, monthly: 667 });
  });
});
