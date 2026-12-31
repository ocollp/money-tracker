import { describe, it, expect } from 'vitest';
import { setPrivateConfig } from './privateConfig.js';
import { ownSharedFund, sharedFundShare } from './sharedFund.js';
import { groupByMonth } from '../utils/parseCSV.js';

describe('shared fund', () => {
  it('splits BBVA 50/50 and the other shared accounts by personal share', () => {
    const month = { travelFund: 3000 + 1000 + 400, travelFundEven: 400 };
    setPrivateConfig({ sharedShares: { primary: 0.7, secondary: 0.3 } });
    expect(ownSharedFund(month, sharedFundShare('primary'))).toBeCloseTo(4000 * 0.7 + 200);
    expect(ownSharedFund(month, sharedFundShare('secondary'))).toBeCloseTo(4000 * 0.3 + 200);
  });

  it('only treats the BBVA shared account as an even split', () => {
    const rows = [
      { date: new Date(2026, 11, 1), month: 12, year: 2026, type: 'Cash', category: 'Cuenta compartida', entity: 'Revolut', amount: 1000, isHousing: false, isTravel: true },
      { date: new Date(2026, 11, 1), month: 12, year: 2026, type: 'Invertido', category: 'Cuenta compartida', entity: 'BBVA', amount: 400, isHousing: false, isTravel: true },
    ];
    const [m] = groupByMonth(rows);
    expect(m.travelFund).toBe(1400);
    expect(m.travelFundEven).toBe(400);
  });
});
