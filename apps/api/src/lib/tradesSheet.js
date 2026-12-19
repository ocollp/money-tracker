// Pure helpers for the separate "Trades" spreadsheet (one row per closed operation).
// Layout: Data | Actiu | Tipus | Invertit (€) | Recuperat (€) | Guany (€) | Rendiment (%) | Notes | ID

export const TRADES_RANGE = 'A:I';
export const TRADES_HEADER = [
  'Data', 'Actiu', 'Tipus', 'Invertit (€)', 'Recuperat (€)', 'Guany (€)', 'Rendiment (%)', 'Notes', 'ID',
];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const round2 = (n) => Math.round(n * 100) / 100;

/** Validates a trade from the client and returns a clean copy, or null if invalid. */
export function sanitizeTrade(input) {
  if (!input || typeof input !== 'object') return null;
  const closeDate = String(input.closeDate ?? '').trim();
  const asset = String(input.asset ?? '').trim().slice(0, 80);
  const type = String(input.type ?? '').trim().slice(0, 20);
  const invested = Number(input.invested);
  const received = Number(input.received);
  const notes = String(input.notes ?? '').trim().slice(0, 300);
  const id = String(input.id ?? '').trim().slice(0, 40);
  if (!ISO_DATE.test(closeDate) || !asset || !type || !id) return null;
  if (!Number.isFinite(invested) || invested <= 0 || !Number.isFinite(received) || received < 0) return null;
  return { closeDate, asset, type, invested: round2(invested), received: round2(received), notes, id };
}

export function tradeToRow(t) {
  const pnl = round2(t.received - t.invested);
  const pct = t.invested ? round2((pnl / t.invested) * 100) : 0;
  return [t.closeDate, t.asset, t.type, t.invested, t.received, pnl, pct, t.notes, t.id];
}

// Google Sheets serial dates count days from 1899-12-30.
function serialToIso(serial) {
  const ms = Math.round((serial - 25569) * 86400 * 1000);
  return new Date(ms).toISOString().slice(0, 10);
}

function toIsoDate(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return serialToIso(v);
  const s = String(v ?? '').trim();
  if (ISO_DATE.test(s)) return s;
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

function toNumber(v) {
  if (typeof v === 'number') return v;
  const s = String(v ?? '').replace(/[€\s]/g, '').replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Converts raw sheet values (with header row) into trades; rows edited by hand are tolerated. */
export function rowsToTrades(values) {
  const out = [];
  (values || []).forEach((row, i) => {
    if (i === 0) return;
    const closeDate = toIsoDate(row[0]);
    const invested = toNumber(row[3]);
    const received = toNumber(row[4]);
    if (!closeDate || !row[1] || invested == null || received == null) return;
    out.push({
      id: String(row[8] || `row-${i + 1}`),
      row: i + 1,
      closeDate,
      asset: String(row[1]),
      type: String(row[2] || 'Altres'),
      invested,
      received,
      notes: row[7] ? String(row[7]) : '',
    });
  });
  return out;
}
