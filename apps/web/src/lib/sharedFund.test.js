import { describe, it, expect } from 'vitest';
import { ownSharedFund, ownSharedFundInPatrimony, sharedFundShare } from './sharedFund.js';
import { groupByMonth } from '../utils/parseCSV.js';

describe('shared fund', () => {
  it('splits BBVA 50/50 and the other shared accounts by personal share', () => {
    const month = { travelFund: 3000 + 1124 + 415, travelFundEven: 415 };
    expect(ownSharedFund(month, sharedFundShare('primary'))).toBeCloseTo(4124 * 0.65 + 207.5);
    expect(ownSharedFund(month, sharedFundShare('secondary'))).toBeCloseTo(4124 * 0.35 + 207.5);
  });

  it('only treats the BBVA shared account as an even split', () => {
    const rows = [
      { date: new Date(2026, 11, 1), month: 12, year: 2026, type: 'Cash', category: 'Cuenta compartida', entity: 'Revolut', amount: 1124, isHousing: false, isTravel: true },
      { date: new Date(2026, 11, 1), month: 12, year: 2026, type: 'Invertido', category: 'Cuenta compartida', entity: 'BBVA', amount: 415, isHousing: false, isTravel: true },
    ];
    const [m] = groupByMonth(rows);
    expect(m.travelFund).toBe(1539);
    expect(m.travelFundEven).toBe(415);
  });

  it('leaves the travel and mortgage accounts out of patrimony', () => {
    const month = { travelFund: 1124 + 920 + 415, travelFundEven: 415, travelFundFlexible: 920 };
    expect(ownSharedFundInPatrimony(month, 0.65)).toBeCloseTo(1124 * 0.65);
  });
});
