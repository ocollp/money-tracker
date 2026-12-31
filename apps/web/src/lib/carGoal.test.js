import { describe, it, expect } from 'vitest';
import { carGoal, remuneratedBalance, savingsPaceBalance, carSavingsBalance } from './carGoal.js';

describe('car goal', () => {
  it('counts every shared account in car savings by each owner’s share', () => {
    const month = { travelFund: 2000, travelFundEven: 400, travelFundFlexible: 600, entries: [
      { category: 'Cuenta flexible', entity: 'Trade Republic', type: 'Cash', amount: 8000 },
    ] };
    expect(carSavingsBalance(month, 0.6)).toBeCloseTo(9200);
    expect(carSavingsBalance(month, 0.4)).toBeCloseTo(8800);
  });
  it('adds only each owner’s share of the shared fund to car savings', () => {
    const month = { travelFund: 1000, entries: [
      { category: 'Cuenta flexible', entity: 'Trade Republic', type: 'Cash', amount: 8000 },
      { category: 'Cuenta compartida flexible', entity: 'Trade Republic', type: 'Cash', amount: 1000, isTravel: true },
    ] };
    expect(carSavingsBalance(month, 0.6)).toBeCloseTo(8600);
    expect(carSavingsBalance(month, 0.4)).toBeCloseTo(8400);
    expect(savingsPaceBalance(month)).toBe(8000);
    expect(carSavingsBalance(null, 0.6)).toBeNull();
  });
  it('includes personal BBVA cash in car savings and pace, excluding shared and housing rows', () => {
    const month = { travelFund: 1000, entries: [
      { category: 'Cuenta flexible', entity: 'Trade Republic', type: 'Cash', amount: 8000 },
      { entity: 'BBVA', type: 'Cash', amount: 2000 },
      { entity: 'BBVA', type: 'Cash', amount: 500, isTravel: true },
      { entity: 'BBVA', type: 'Cash', amount: 150000, isHousing: true },
      { entity: 'BBVA', type: 'Invertido', amount: 3000 },
    ] };
    expect(savingsPaceBalance(month)).toBe(10000);
    expect(remuneratedBalance(month)).toBe(8000);
    expect(carSavingsBalance(month, 0.6)).toBeCloseTo(10600);
    expect(carSavingsBalance(month, 0.4)).toBeCloseTo(10400);
  });
  it('splits the full price by share and sums individual shortfalls', () => {
    const result = carGoal(20000, [10000, 6000], { shares: [0.6, 0.4] });
    expect(result.people.map(p => p.payment)).toEqual([12000, 8000]);
    expect(result.missing).toBe(4000);
  });
  it('subtracts payments already made from what each person needs', () => {
    const { people } = carGoal(30000, [5000, 1000], { shares: [0.6, 0.4], paid: 10000 });
    expect(people.map(p => p.payment)).toEqual([12000, 8000]);
  });

  it('does not use one person’s surplus to cover the other', () => {
    const result = carGoal(20000, [20000, 6000], { shares: [0.6, 0.4] });
    expect(result.missing).toBe(2000);
    expect(result.people[0].remaining).toBe(8000);
  });
  it('distinguishes missing balances from zero', () => {
    expect(carGoal(20000, [null, 0]).missing).toBeNull();
    expect(carGoal(20000, [0, 0]).missing).toBe(20000);
    expect(remuneratedBalance(null)).toBeNull();
  });
  it('excludes shared funds and other investments', () => {
    expect(remuneratedBalance({ entries: [
      { category: 'Cuenta flexible', entity: 'Trade Republic', type: 'Cash', amount: 8000 },
      { category: 'Cuenta flexible', entity: 'Trade Republic', type: 'Cash', amount: 500, isTravel: true },
      { category: 'Acciones', entity: 'Trade Republic', type: 'Invertido', amount: 3000 },
    ] })).toBe(8000);
  });
});
