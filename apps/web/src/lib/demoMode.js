import { PROFILE_PRIMARY_ID, PROFILE_SECONDARY_ID, PROFILE_TERTIARY_ID } from '../config.js';

// Demo mode: the dashboard runs on invented data, with no Google login and no API.
// Turned on with the «Veure demo» button or a link with ?demo; it lasts for the browser tab.

const STORAGE_KEY = 'mt_demo';
const URL_PARAM = 'demo';

export const DEMO_SHEET_ID = 'demo';

export const DEMO_USER = {
  name: 'Laura i Marc (demo)',
  email: 'dades inventades',
  picture: null,
};

export const DEMO_FINANCE_CONFIG = {
  spreadsheetId: DEMO_SHEET_ID,
  spreadsheetId2: '',
  spreadsheetId3: '',
  profileLabels: {
    [PROFILE_PRIMARY_ID]: 'Laura i Marc',
    [PROFILE_SECONDARY_ID]: '',
    [PROFILE_TERTIARY_ID]: '',
  },
  profileEmojis: {
    [PROFILE_PRIMARY_ID]: '👩🏽 👨🏻',
    [PROFILE_SECONDARY_ID]: '',
    [PROFILE_TERTIARY_ID]: '',
  },
  mortgageEndYear: 2053,
  mortgageEndMonth: 6,
  mortgageMonthlyPayment: 1150,
  ownershipShare: 0.5,
  assumedUnemployment: 1000,
  fixedHousingSheetValue: null,
  fixedHousingSheetEntity: 'BBVA',
};

function hasDemoParam() {
  try {
    return new URLSearchParams(window.location.search).has(URL_PARAM);
  } catch {
    return false;
  }
}

export function isDemoActive() {
  if (hasDemoParam()) return true;
  try {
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
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has(URL_PARAM)) {
      url.searchParams.delete(URL_PARAM);
      window.history.replaceState(null, '', url.toString());
    }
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

  let current = 4200;
  let savings = 18000;
  let indexed = 21000;
  let etf = 8500;
  let pension = 12500;
  let crypto = 1200;
  let home = 315000;
  let mortgage = -238000;
  let sharedBills = 1500;
  let sharedTravel = 1800;

  let i = 0;
  while (year < endYear || (year === endYear && month <= endMonth)) {
    // A rough patch in the markets in the spring of 2025, so the heatmap shows red months too.
    const rough = year === 2025 && month >= 3 && month <= 4;
    const marketReturn = rough ? -0.045 + noise(0.01) : 0.007 + noise(0.025);
    const cryptoReturn = rough ? -0.12 : 0.015 + noise(0.09);

    if (i > 0) {
      current = Math.max(1500, current + noise(900));
      savings += 650 + noise(250) + savings * 0.0018;
      indexed = indexed * (1 + marketReturn) + 400;
      etf = etf * (1 + marketReturn * 1.1) + 200;
      pension = pension * (1 + marketReturn * 0.8) + 150;
      crypto = Math.max(300, crypto * (1 + cryptoReturn));
      home *= 1 + 0.0022 + noise(0.0008);
      mortgage += 640 + i * 1.5;
      sharedBills = 1300 + rand() * 600;
      // Summer trips empty the travel pot; the rest of the year it fills up again.
      sharedTravel = month === 8 ? 600 + rand() * 400 : sharedTravel + 350 + noise(120);
    }

    const date = `1/${String(month).padStart(2, '0')}/${year}`;
    values.push(
      [date, 'Cash', 'Cuenta corriente', 'ING', amountCell(current)],
      [date, 'Cash', 'Cuenta flexible', 'Trade Republic', amountCell(savings)],
      [date, 'Invertido', 'Fondo indexado', 'Indexa Capital', amountCell(indexed)],
      [date, 'Invertido', 'ETF MSCI World', 'MyInvestor', amountCell(etf)],
      [date, 'Invertido', 'Plan de pensiones', 'Indexa Capital', amountCell(pension)],
      [date, 'Invertido', 'Bitcoin', 'Bit2Me', amountCell(crypto)],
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
