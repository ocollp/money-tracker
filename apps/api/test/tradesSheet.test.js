import { describe, it, expect } from 'vitest';
import { rowsToTrades, sanitizeTrade, tradeToRow, TRADES_HEADER } from '../src/lib/tradesSheet.js';

const valid = { id: 't1', closeDate: '2026-12-15', asset: 'Amazon', type: 'Long', invested: 200, received: 230, notes: '' };

describe('tradesSheet', () => {
  it('rejects invalid trades', () => {
    expect(sanitizeTrade({ ...valid, invested: 0 })).toBeNull();
    expect(sanitizeTrade({ ...valid, closeDate: '15/12/2026' })).toBeNull();
    expect(sanitizeTrade({ ...valid, asset: '  ' })).toBeNull();
    expect(sanitizeTrade(valid)).toEqual(valid);
    expect(sanitizeTrade({ ...valid, type: '' })).toEqual({ ...valid, type: '' });
  });

  it('writes result and return in the row', () => {
    expect(tradeToRow(valid)).toEqual(['2026-12-15', 'Amazon', 'Long', 200, 230, 30, 15, '', 't1']);
  });

  it('reads rows back, including serial dates and hand-edited rows', () => {
    const values = [
      TRADES_HEADER,
      [46371, 'Amazon', 'Long', 200, 230, 30, 15, '', 't1'],
      ['03/12/2026', 'Tesla', 'Short', '150,5', '120', '', '', 'a mà'],
      ['', '', '', '', ''],
    ];
    const trades = rowsToTrades(values);
    expect(trades).toHaveLength(2);
    expect(trades[0]).toMatchObject({ id: 't1', row: 2, closeDate: '2026-12-15', invested: 200, received: 230 });
    expect(trades[1]).toMatchObject({ id: 'row-3', row: 3, closeDate: '2026-12-03', invested: 150.5, notes: 'a mà' });
  });
});
