import { describe, it, expect } from 'vitest';
import { buildDemoSheetValues } from './demoMode.js';
import { sheetValuesToMonths } from './sheetMonths.js';
import { computeStatistics } from '../utils/statistics.js';
import { PROFILE_PRIMARY_ID } from '../config.js';

describe('buildDemoSheetValues', () => {
  it('covers January 2023 up to the month before today', () => {
    const months = sheetValuesToMonths(buildDemoSheetValues(new Date(2026, 11, 7)));
    expect(months[0].key).toBe('2023-01');
    expect(months.at(-1).key).toBe('2026-11');
    expect(months).toHaveLength(47);
  });

  it('stops at December of the previous year in January', () => {
    const months = sheetValuesToMonths(buildDemoSheetValues(new Date(2026, 0, 15)));
    expect(months.at(-1).key).toBe('2025-12');
  });

  it('gives the same figures on every call', () => {
    const now = new Date(2026, 5, 1);
    expect(buildDemoSheetValues(now)).toEqual(buildDemoSheetValues(now));
  });

  it('produces a couple with a home, a mortgage and a shared fund', () => {
    const months = sheetValuesToMonths(buildDemoSheetValues(new Date(2026, 11, 7)));
    const stats = computeStatistics(months, {
      profileId: PROFILE_PRIMARY_ID,
      ownershipShare: 0.5,
      mortgageEndYear: 2053,
      mortgageEndMonth: 6,
      mortgageMonthlyPayment: 1150,
    });
    const last = months.at(-1);
    expect(last.housingValue).toBeGreaterThan(300000);
    expect(last.mortgageDebt).toBeLessThan(0);
    expect(last.travelFund).toBeGreaterThan(0);
    expect(stats.hasHousing).toBe(true);
    expect(stats.hasTravel).toBe(true);
    expect(stats.current).toBeGreaterThan(0);
  });
});
