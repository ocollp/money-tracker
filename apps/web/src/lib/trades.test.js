import { describe, it, expect } from 'vitest';
import { pnlOf, pctOf, groupByPeriod, tradesSummary, resultByAsset, periodKey, monthlyTradingResult, recentAssets, parseAmount, investedFromSale, sortTradesNewestFirst } from './trades.js';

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

  it('compares this month with the previous one', () => {
    const now = new Date('2026-01-17T12:00:00');
    const r = monthlyTradingResult([t('2026-01-05', 'A', 200, 230), t('2025-12-20', 'B', 100, 110), t('2025-11-02', 'C', 100, 50)], now);
    expect(r).toEqual({ thisMonth: 30, prevMonth: 10, change: 20, pct: 15, count: 1 });
  });

  it('lists recent assets once, newest first', () => {
    const r = recentAssets([t('2026-01-01', 'Tesla', 1, 1), t('2026-01-05', 'amazon', 1, 1), t('2026-01-03', 'Amazon', 1, 1)]);
    expect(r).toEqual(['amazon', 'Tesla']);
  });

  it('derives the invested amount from what was received and the profit', () => {
    const invested = investedFromSale(177, -3.61);
    expect(invested).toBe(180.61);
    expect(pnlOf({ invested, received: 177 })).toBe(-3.61);
    expect(pctOf({ invested, received: 177 })).toBe(-2);
    expect(investedFromSale(287.5, 37.5)).toBe(250);
  });

  it('parses amounts typed or pasted in Spanish/Catalan format', () => {
    expect(parseAmount('177')).toBe(177);
    expect(parseAmount('3,61')).toBe(3.61);
    expect(parseAmount('-3,61 €')).toBe(-3.61);
    expect(parseAmount('−3,61')).toBe(-3.61);
    expect(parseAmount('1.234,56')).toBe(1234.56);
    expect(parseAmount('12.5')).toBe(12.5);
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });

  it('sorts by sale date, newest first, and same-day trades by the order they were added', () => {
    const rows = [
      { id: 'a', closeDate: '2026-12-10', row: 2 },
      { id: 'b', closeDate: '2026-12-18', row: 3 },
      { id: 'c', closeDate: '2026-12-18', row: 4 },
      { id: 'd', closeDate: '2026-11-30', row: 5 },
    ];
    expect(sortTradesNewestFirst(rows).map((t) => t.id)).toEqual(['c', 'b', 'a', 'd']);
    const justAdded = { id: 'new', closeDate: '2026-12-18' };
    expect(sortTradesNewestFirst([...rows, justAdded]).map((t) => t.id)).toEqual(['new', 'c', 'b', 'a', 'd']);
  });
});
