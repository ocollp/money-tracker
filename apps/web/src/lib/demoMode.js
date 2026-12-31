import { PROFILE_PRIMARY_ID, PROFILE_SECONDARY_ID, PROFILE_TERTIARY_ID } from '../config.js';

// Demo mode: «Veure demo» (menu or login screen) or a `?demo` link shows the
// dashboard with invented data instead of the sheet, no login needed.
// It lasts for the browser tab.

const STORAGE_KEY = 'mt_demo';

export const DEMO_SHEET_ID = 'demo';

export const DEMO_FINANCE_CONFIG = {
  spreadsheetId: DEMO_SHEET_ID,
  spreadsheetId2: '',
  spreadsheetId3: '',
  profileLabels: {
    [PROFILE_PRIMARY_ID]: 'Gat i Gos',
    [PROFILE_SECONDARY_ID]: '',
    [PROFILE_TERTIARY_ID]: '',
  },
  profileEmojis: {
    [PROFILE_PRIMARY_ID]: '🐱 🐶',
    [PROFILE_SECONDARY_ID]: '',
    [PROFILE_TERTIARY_ID]: '',
  },
  mortgageEndYear: 2053,
  mortgageEndMonth: 6,
  mortgageMonthlyPayment: 620,
  ownershipShare: 0.5,
  assumedUnemployment: 1000,
  fixedHousingSheetValue: null,
  fixedHousingSheetEntity: 'BBVA',
};

// Invented car goal for the demo couple, split in half.
export const DEMO_CAR = {
  title: 'Cotxe de segona mà',
  price: 12000,
  payments: [{ date: '2026-10', total: 4000, paid: true }, { date: '2027-09', total: 8000 }],
  owners: ['Gat', 'Gos'],
  emojisByOwner: { Gat: '🐱', Gos: '🐶' },
  balances: [4800, 1900],
};

// Same shape as the settings the API sends, with invented values.
export const DEMO_PRIVATE_CONFIG = {
  sharedShares: { [PROFILE_PRIMARY_ID]: 0.5, [PROFILE_SECONDARY_ID]: 0.5 },
  travelPatrimonyShare: 0.5,
  travelMonthlySaving: 200,
  goals: {
    liquidTarget: 50_000,
    patrimonyTarget: 100_000,
    shared: { title: "Viatge d'estiu", icon: '🏖️', target: 1200 },
  },
};

export function isDemoActive() {
  try {
    if (new URLSearchParams(window.location.search).has('demo')) enterDemo();
    return sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function enterDemo() {
  try {
    sessionStorage.setItem(STORAGE_KEY, '1');
  } catch {}
}

export function exitDemo() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

// Small seeded generator, so the demo shows the same figures on every visit.
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function amountCell(value) {
  // The sheet parser reads a comma as the decimal separator.
  return (Math.round(value * 100) / 100).toFixed(2).replace('.', ',');
}

/**
 * Invented sheet for a couple with a mortgage, in the compact layout
 * (Fecha, Cash/Inversión, Categoria, Entidad, Cantidad), from January 2023
 * up to the month before `now`.
 */
export function buildDemoSheetValues(now = new Date()) {
  const rand = seededRandom(20230101);
  const noise = (spread) => (rand() * 2 - 1) * spread;

  const values = [['Fecha', 'Cash/Inversión', 'Categoria', 'Entidad', 'Cantidad']];

  let year = 2023;
  let month = 1;
  const endYear = now.getFullYear();
  const endMonth = now.getMonth(); // previous month, 1-based

  // A couple who bring home about 2.000 € a month between the two of them.
  let current = 2600;
  let savings = 3800;
  let indexed = 3200;
  let pension = 2400;
  let home = 185000;
  let mortgage = -152000;
  let sharedBills = 650;
  let sharedTravel = 500;

  // Months with a big one-off expense (car repair, dentist, Christmas...).
  const expenseMonths = new Set(['2023-03', '2023-07', '2023-12', '2024-02', '2024-06', '2024-11', '2024-12',
    '2025-03', '2025-05', '2025-09', '2025-12', '2026-01', '2026-04', '2026-07', '2026-10']);

  let i = 0;
  while (year < endYear || (year === endYear && month <= endMonth)) {
    // A rough patch in the markets in the spring of 2025, so the heatmap shows red months too.
    const rough = year === 2025 && month >= 3 && month <= 4;
    const marketReturn = rough ? -0.045 + noise(0.01) : 0.006 + noise(0.02);
    const key = `${year}-${String(month).padStart(2, '0')}`;

    if (i > 0) {
      const expense = expenseMonths.has(key) ? 1500 + rand() * 400 : 0;
      current = Math.max(200, current + 340 + noise(200) - expense);
      savings += 15 + noise(20) + savings * 0.0015;
      indexed = indexed * (1 + marketReturn) + 60;
      pension = pension * (1 + marketReturn * 0.8) + 30;
      home *= 1 + 0.0003 + noise(0.0008);
      mortgage += 190 + i * 0.5;
      sharedBills = 550 + rand() * 250;
      // Summer trips empty the travel pot; the rest of the year it fills up again.
      sharedTravel = month === 8 ? 150 + rand() * 150 : sharedTravel + 110 + noise(40);
    }

    const date = `1/${String(month).padStart(2, '0')}/${year}`;
    values.push(
      [date, 'Cash', 'Cuenta corriente', 'ING', amountCell(current)],
      [date, 'Cash', 'Cuenta flexible', 'Trade Republic', amountCell(savings)],
      [date, 'Invertido', 'Fondo indexado', 'Indexa Capital', amountCell(indexed)],
      [date, 'Invertido', 'Plan de pensiones', 'Indexa Capital', amountCell(pension)],
      [date, 'Invertido', 'Vivienda personal', 'BBVA', amountCell(home)],
      [date, 'Invertido', 'Hipoteca', 'BBVA', amountCell(mortgage)],
      [date, 'Cash', 'Cuenta compartida', 'BBVA', amountCell(sharedBills)],
      [date, 'Cash', 'Cuenta compartida flexible', 'Revolut', amountCell(sharedTravel)],
    );

    i += 1;
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return values;
}
