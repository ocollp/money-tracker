import { describe, it, expect } from 'vitest';
import { cashOfMonth, cushionProgress } from './savingsGoal.js';

const month = (y, m, cash, extra = []) => ({
  date: new Date(y, m - 1, 1),
  entries: [
    { category: 'Cuenta flexible', entity: 'Trade Republic', type: 'Invertido', amount: cash },
    { category: 'Fondo indexado', entity: 'Indexa Capital', type: 'Invertido', amount: 9000 },
    { category: 'Cuenta compartida', entity: 'Revolut', type: 'Cash', amount: 800, isTravel: true },
    ...extra,
  ],
});

describe('safety cushion', () => {
  it('counts only the remunerated account and cash', () => {
    expect(cashOfMonth(month(2027, 1, 6000, [{ category: 'Efectivo', entity: 'Efectivo', type: 'Cash', amount: 28 }]))).toBe(6028);
  });

  it('shows what is missing and the monthly saving until june', () => {
    const result = cushionProgress(1800, 6000, undefined, new Date(2027, 0, 10));
    expect(result).toMatchObject({ target: 6000, missing: 4200, monthsLeft: 6, monthly: 700, pct: 30 });
  });

  it('has nothing missing once the cushion is full', () => {
    const result = cushionProgress(7000, 6000, undefined, new Date(2027, 0, 10));
    expect(result).toMatchObject({ missing: 0, pct: 100 });
  });
});
