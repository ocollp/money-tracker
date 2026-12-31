import { describe, it, expect } from 'vitest';
import { sharedGoalSavings } from './sharedGoal.js';

describe('shared goal', () => {
  it('counts only the shared flexible account', () => {
    expect(sharedGoalSavings({ travelFund: 2000, travelFundEven: 400, travelFundFlexible: 900 }, 1000)).toBe(900);
  });
  it('stops at the target and never goes below zero', () => {
    expect(sharedGoalSavings({ travelFundFlexible: 2300 }, 1000)).toBe(1000);
    expect(sharedGoalSavings({ travelFundFlexible: -20 }, 1000)).toBe(0);
  });
  it('distinguishes missing data from an empty account', () => {
    expect(sharedGoalSavings(undefined, 1000)).toBeNull();
    expect(sharedGoalSavings({}, 1000)).toBe(0);
  });
});
