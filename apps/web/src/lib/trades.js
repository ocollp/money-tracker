// Closed trades (Trade Republic etc.): one entry per sold position.

export const round2 = (n) => Math.round(n * 100) / 100;

/** Parses a typed/pasted amount: "177", "177,00", "-3,61 €", "1.234,56" → number, or null. */
export function parseAmount(s) {
  let str = String(s ?? '').replace(/[€\s\u00a0]/g, '').replace(/[−–]/g, '-');
  if (!str) return null;
  if (str.includes(',')) str = str.replace(/\./g, '').replace(',', '.');
  const n = Number(str);
  return Number.isFinite(n) ? n : null;
}

/** Trade Republic shows what you received on selling and the profit (signed); the amount invested follows. */
export function investedFromSale(received, profit) {
  return round2(Number(received) - Number(profit));
}

export function pnlOf(t) {
  return round2(Number(t.received) - Number(t.invested));
}

export function pctOf(t) {
  const inv = Number(t.invested);
  return inv ? round2(((Number(t.received) - inv) / inv) * 100) : 0;
}

const parseIso = (iso) => new Date(`${iso}T00:00:00`);

export function toIsoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function mondayOf(d) {
  const x = new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

export function periodKey(iso, period) {
  return period === 'week' ? toIsoDate(mondayOf(parseIso(iso))) : iso.slice(0, 7);
}

function periodLabel(key, period) {
  if (period === 'week') {
    return parseIso(key).toLocaleDateString('ca-ES', { day: 'numeric', month: 'short' });
  }
  return parseIso(`${key}-01`).toLocaleDateString('ca-ES', { month: 'short', year: '2-digit' });
}

/**
 * Groups trades by 'week' or 'month', filling empty periods so the time axis is continuous.
 * Each bucket carries its own result and the running total up to it.
 */
export function groupByPeriod(trades, period) {
  if (!trades.length) return [];
  const buckets = new Map();
  for (const t of trades) {
    const k = periodKey(t.closeDate, period);
    const b = buckets.get(k) ?? { key: k, pnl: 0, invested: 0, count: 0 };
    b.pnl += pnlOf(t);
    b.invested += Number(t.invested);
    b.count += 1;
    buckets.set(k, b);
  }
  const keys = [...buckets.keys()].sort();
  const last = keys[keys.length - 1];
  const cur = parseIso(period === 'week' ? keys[0] : `${keys[0]}-01`);
  const out = [];
  let cumulative = 0;
  for (let guard = 0; guard < 1000; guard++) {
    const k = period === 'week' ? toIsoDate(cur) : toIsoDate(cur).slice(0, 7);
    const b = buckets.get(k) ?? { key: k, pnl: 0, invested: 0, count: 0 };
    const pnl = round2(b.pnl);
    cumulative = round2(cumulative + pnl);
    out.push({
      ...b,
      pnl,
      pct: b.invested ? round2((pnl / b.invested) * 100) : null,
      cumulative,
      label: periodLabel(k, period),
    });
    if (k === last) break;
    if (period === 'week') cur.setDate(cur.getDate() + 7);
    else cur.setMonth(cur.getMonth() + 1);
  }
  return out;
}

export function tradesSummary(trades, now = new Date()) {
  const total = round2(trades.reduce((a, t) => a + pnlOf(t), 0));
  const invested = trades.reduce((a, t) => a + Number(t.invested), 0);
  const wins = trades.filter((t) => pnlOf(t) > 0).length;
  const today = toIsoDate(now);
  const sumWhere = (pred) => round2(trades.filter(pred).reduce((a, t) => a + pnlOf(t), 0));
  const monthKey = today.slice(0, 7);
  const weekKey = periodKey(today, 'week');
  return {
    total,
    count: trades.length,
    winRate: trades.length ? Math.round((wins / trades.length) * 100) : null,
    totalPct: invested ? round2((total / invested) * 100) : null,
    thisMonth: sumWhere((t) => t.closeDate.startsWith(monthKey)),
    thisWeek: sumWhere((t) => periodKey(t.closeDate, 'week') === weekKey),
  };
}

/** This month's result compared with last month's, for the dashboard card. */
export function monthlyTradingResult(trades, now = new Date()) {
  const thisKey = toIsoDate(now).slice(0, 7);
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevKey = toIsoDate(prev).slice(0, 7);
  const inMonth = (key) => trades.filter((t) => t.closeDate.startsWith(key));
  const sum = (list) => round2(list.reduce((a, t) => a + pnlOf(t), 0));
  const current = inMonth(thisKey);
  const thisMonth = sum(current);
  const prevMonth = sum(inMonth(prevKey));
  const invested = current.reduce((a, t) => a + Number(t.invested), 0);
  return {
    thisMonth,
    prevMonth,
    change: round2(thisMonth - prevMonth),
    pct: invested ? round2((thisMonth / invested) * 100) : null,
    count: current.length,
  };
}

/** Distinct asset names, most recently traded first (for quick picking in the form). */
export function recentAssets(trades, limit = 8) {
  const seen = new Map();
  for (const t of sortTradesNewestFirst(trades)) {
    const name = t.asset.trim();
    if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
  }
  return [...seen.values()].slice(0, limit);
}

/** Net result per asset, best first. */
export function resultByAsset(trades) {
  const m = new Map();
  for (const t of trades) {
    const name = t.asset.trim();
    const a = m.get(name.toLowerCase()) ?? { asset: name, pnl: 0, count: 0 };
    a.pnl = round2(a.pnl + pnlOf(t));
    a.count += 1;
    m.set(name.toLowerCase(), a);
  }
  return [...m.values()].sort((a, b) => b.pnl - a.pnl);
}

/** Newest sale first; same-day sales by the order they were added (sheet row), the latest on top. */
export function sortTradesNewestFirst(trades) {
  const addedOrder = (t) => (t.row == null ? Number.POSITIVE_INFINITY : t.row);
  return [...trades].sort((a, b) => b.closeDate.localeCompare(a.closeDate) || addedOrder(b) - addedOrder(a));
}

export function newTradeId() {
  return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Invented trades for demo mode (deterministic). */
export function buildDemoTrades(now = new Date()) {
  const assets = ['Amazon', 'Nvidia', 'Tesla', 'Apple', 'MSCI World', 'Alphabet', 'Microsoft', 'Meta'];
  let seed = 11;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const out = [];
  for (let i = 0; i < 36; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - Math.floor(rnd() * 160));
    const asset = assets[Math.floor(rnd() * assets.length)];
    const invested = Math.round(50 + rnd() * 450);
    const pct = (rnd() - 0.4) * 36;
    out.push({
      id: `demo-${i}`,
      closeDate: toIsoDate(d),
      asset,
      type: ['Acció', 'Long', 'Acció', 'Short'][i % 4],
      invested,
      received: round2(invested * (1 + pct / 100)),
      notes: '',
    });
  }
  return sortTradesNewestFirst(out);
}
