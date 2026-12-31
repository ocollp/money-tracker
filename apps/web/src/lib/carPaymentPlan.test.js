import { describe, expect, it } from 'vitest';
import { carPaymentPlan, paidTotal } from './carPaymentPlan.js';

const now = new Date(2026, 9, 5);
const pay = (first = '2026-11', final = '2027-06', paid = false) =>
  [{ date: first, total: 10000, paid }, { date: final, total: 20000 }];
const plan = (balance, share = 0.6, payments = pay()) => carPaymentPlan(balance, share, payments, now);

describe('car payment plan', () => {
  it('splits both payments and counts distinct saving periods', () => {
    expect(plan(0).map(p => p.amount)).toEqual([6000, 12000]);
    expect(plan(0, 0.4).map(p => p.amount)).toEqual([4000, 8000]);
    expect(plan(0).map(p => p.months)).toEqual([1, 7]);
    expect(plan(0).map(p => p.monthly)).toEqual([6000, 1715]);
  });
  it('reserves savings only once, funding the first payment first', () => {
    expect(plan(10000).map(p => p.reserved)).toEqual([6000, 4000]);
    expect(plan(10000).map(p => p.missing)).toEqual([0, 8000]);
    expect(plan(10000)[1].monthly).toBe(1000);
    expect(plan(5000).map(p => p.reserved)).toEqual([5000, 0]);
    expect(plan(20000).map(p => p.missing)).toEqual([0, 0]);
  });
  it('starts saving for the final payment now when the first is covered', () => {
    expect(plan(10000, 0.6, pay('2026-11', '2027-05'))[1].months).toBe(7);
    expect(plan(5000, 0.6, pay('2026-11', '2027-05'))[1].months).toBe(6);
  });
  it('keeps unknown balances unknown', () => {
    expect(plan(null).every(p => p.reserved === null && p.missing === null && p.monthly === null)).toBe(true);
  });
  it('rejects missing or invalid payments and avoids dividing by zero at a deadline', () => {
    expect(plan(0, 0.6, [])).toBeNull();
    expect(carPaymentPlan(0, 0.6, undefined, now)).toBeNull();
    expect(plan(0, 0.6, pay('', '2027-06'))).toBeNull();
    expect(plan(0, 0.6, pay('2027-06', '2026-11'))).toBeNull();
    expect(plan(0, 0.6, pay('2026-10', '2027-06'))[0].monthly).toBeNull();
  });
  it('leaves the balance whole for the final payment once the first is paid', () => {
    const paid = pay('2026-11', '2027-06', true);
    expect(paidTotal(paid)).toBe(10000);
    expect(plan(15000, 0.6, paid).map(p => p.reserved)).toEqual([6000, 12000]);
    expect(plan(3000, 0.6, paid)[1]).toMatchObject({ reserved: 3000, missing: 9000, months: 8, monthly: 1125 });
  });
});
