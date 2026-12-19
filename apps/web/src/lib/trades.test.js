import { describe, it, expect } from 'vitest';
import { pnlOf, pctOf, groupByPeriod, tradesSummary, resultByAsset, periodKey } from './trades.js';

const t = (closeDate, asset, invested, received) => ({ id: closeDate + asset, closeDate, asset, type: 'Long', invested, received });

describe('trades', () => {
  it('computes result and return', () => {
    expect(pnlOf(t('2026-01-01', 'A', 200, 230))).toBe(30);
    expect(pctOf(t('2026-01-01', 'A', 200, 230))).toBe(15);
    expect(pctOf(t('2026-01-01', 'A', 200, 150))).toBe(-25);
  });

  it('uses Monday as week start', () => {
    expect(periodKey('2026-12-20', 'week')).toBe('2026-12-14'); // Sunday
    expect(periodKey('2026-12-14', 'week')).toBe('2026-12-14'); // Monday
  });

  it('groups by month, filling gaps, with running total', () => {
    const g = groupByPeriod([t('2026-01-10', 'A', 100, 120), t('2026-03-05', 'B', 100, 90), t('2026-01-20', 'C', 100, 105)], 'month');
    expect(g.map((b) => b.key)).toEqual(['2026-01', '2026-02', '2026-03']);
    expect(g.map((b) => b.pnl)).toEqual([25, 0, -10]);
    expect(g.map((b) => b.cumulative)).toEqual([25, 25, 15]);
    expect(g[1].pct).toBeNull();
  });

  it('summarises this week and month', () => {
    const now = new Date('2026-12-17T12:00:00');
    const s = tradesSummary([t('2026-12-15', 'A', 100, 110), t('2026-12-02', 'B', 100, 95), t('2026-11-30', 'C', 100, 150)], now);
    expect(s.thisWeek).toBe(10);
    expect(s.thisMonth).toBe(5);
    expect(s.total).toBe(55);
    expect(s.winRate).toBe(67);
  });

  it('merges assets case-insensitively', () => {
    const r = resultByAsset([t('2026-01-01', 'Amazon', 100, 110), t('2026-01-02', 'amazon', 100, 120), t('2026-01-03', 'Tesla', 100, 50)]);
    expect(r).toEqual([{ asset: 'Amazon', pnl: 30, count: 2 }, { asset: 'Tesla', pnl: -50, count: 1 }]);
  });
});
