export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const rawApiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '').trim();
const useDevProxy = import.meta.env.DEV && !rawApiUrl;
export const API_URL = useDevProxy ? '' : rawApiUrl;
export const HAS_BACKEND = Boolean(rawApiUrl) || useDevProxy;
export const SPREADSHEET_ID = import.meta.env.VITE_SPREADSHEET_ID;
export const SPREADSHEET_ID_2 = import.meta.env.VITE_SPREADSHEET_ID_2 || '';
export const SPREADSHEET_ID_3 = import.meta.env.VITE_SPREADSHEET_ID_3 || '';
/** Separate sheet for closed trades (never the finances sheet). */
export const TRADES_SPREADSHEET_ID = (import.meta.env.VITE_TRADES_SPREADSHEET_ID || '').trim();
export const SHEET_RANGE = 'A:I';
// With VITE_SHEETS_SERVICE_ACCOUNT=true the API reads the sheets with its own service
// account, so login asks only for name and email and Google shows no warning.
export const SHEETS_VIA_SERVICE_ACCOUNT = HAS_BACKEND && import.meta.env.VITE_SHEETS_SERVICE_ACCOUNT === 'true';
const BASE_SCOPES = 'openid email profile https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email';
export const SCOPES = SHEETS_VIA_SERVICE_ACCOUNT
  ? BASE_SCOPES
  : `https://www.googleapis.com/auth/spreadsheets ${BASE_SCOPES}`;

export const PROFILE_PRIMARY_ID = 'primary';
export const PROFILE_SECONDARY_ID = 'secondary';
export const PROFILE_TERTIARY_ID = 'tertiary';

function parseLoginEmailList(raw) {
  if (raw == null || raw === '') return [];
  return String(raw)
    .split(/[,;]/)
    .map((e) => e.trim())
    .filter(Boolean);
}

function loginHintFromEnv(raw) {
  const list = parseLoginEmailList(raw);
  return list.length === 1 ? list[0] : '';
}

export const PROFILE_LOGIN_EMAIL_LISTS = {
  [PROFILE_PRIMARY_ID]: parseLoginEmailList(import.meta.env.VITE_LOGIN_EMAIL_01),
  [PROFILE_SECONDARY_ID]: parseLoginEmailList(import.meta.env.VITE_LOGIN_EMAIL_02),
  [PROFILE_TERTIARY_ID]: parseLoginEmailList(import.meta.env.VITE_LOGIN_EMAIL_03),
};

export const PROFILE_EMAILS = {
  [PROFILE_PRIMARY_ID]: loginHintFromEnv(import.meta.env.VITE_LOGIN_EMAIL_01),
  [PROFILE_SECONDARY_ID]: loginHintFromEnv(import.meta.env.VITE_LOGIN_EMAIL_02),
  [PROFILE_TERTIARY_ID]: loginHintFromEnv(import.meta.env.VITE_LOGIN_EMAIL_03),
};

export const PROFILE_LABELS = {
  [PROFILE_PRIMARY_ID]: import.meta.env.VITE_PROFILE_PRIMARY_LABEL || 'perfil1',
  [PROFILE_SECONDARY_ID]: import.meta.env.VITE_PROFILE_SECONDARY_LABEL || 'perfil2',
  [PROFILE_TERTIARY_ID]: import.meta.env.VITE_PROFILE_TERTIARY_LABEL || 'Perfil 3',
};

export const PROFILE_EMOJIS = {
  [PROFILE_PRIMARY_ID]: import.meta.env.VITE_PROFILE_PRIMARY_EMOJI || '🙂',
  [PROFILE_SECONDARY_ID]: import.meta.env.VITE_PROFILE_SECONDARY_EMOJI || '😊',
  [PROFILE_TERTIARY_ID]: import.meta.env.VITE_PROFILE_TERTIARY_EMOJI || '👥',
};

const n = (v) => {
  const s = typeof v === 'string' ? v.trim() : v;
  if (s === '' || s === undefined) return null;
  const num = Number(s);
  return Number.isNaN(num) ? null : num;
};
export const MORTGAGE_END_YEAR = n(import.meta.env.VITE_MORTGAGE_END_YEAR);
export const MORTGAGE_END_MONTH = n(import.meta.env.VITE_MORTGAGE_END_MONTH);
export const MORTGAGE_MONTHLY_PAYMENT = n(import.meta.env.VITE_MORTGAGE_MONTHLY_PAYMENT);
export const OWNERSHIP_SHARE = n(import.meta.env.VITE_OWNERSHIP_SHARE);
export const ASSUMED_UNEMPLOYMENT = n(import.meta.env.VITE_ASSUMED_UNEMPLOYMENT) ?? 0;
export const TRAVEL_MONTHLY_SAVING = n(import.meta.env.VITE_TRAVEL_MONTHLY_SAVING) ?? 0;

const travelPatRaw = n(import.meta.env.VITE_TRAVEL_PATRIMONY_SHARE);
export const TRAVEL_PATRIMONY_SHARE =
  travelPatRaw != null && travelPatRaw >= 0 && travelPatRaw <= 1 ? travelPatRaw : 0.5;

export const HOUSING_SHEET_FIXED_VALUE = n(import.meta.env.VITE_HOUSING_EQUITY);
export const HOUSING_SHEET_FIXED_ENTITY =
  (import.meta.env.VITE_HOUSING_EQUITY_ENTITY || 'BBVA').trim() || 'BBVA';
