import { JWT } from 'google-auth-library';

const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';
let client = null;

// The key comes from GOOGLE_SERVICE_ACCOUNT_JSON, as the raw JSON file or as base64.
export function readServiceAccountKey(raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
  const text = String(raw || '').trim();
  if (!text) return null;
  const json = text.startsWith('{') ? text : Buffer.from(text, 'base64').toString('utf8');
  const key = JSON.parse(json);
  if (!key.client_email || !key.private_key) throw new Error('service_account_key_invalid');
  return key;
}

export function hasServiceAccount() {
  return Boolean(String(process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '').trim());
}

// Which sheets each app user may read and write through the service account:
// SHEETS_ACCESS="ana@x.com=SHEET_A,SHEET_B; pere@x.com=SHEET_C"
export function sheetAccessMap(raw = process.env.SHEETS_ACCESS) {
  const map = new Map();
  for (const part of String(raw || '').split(';')) {
    const [email, ids] = part.split('=');
    const key = String(email || '').trim().toLowerCase();
    const sheets = String(ids || '').split(',').map(id => id.trim()).filter(Boolean);
    if (key && sheets.length) map.set(key, new Set([...(map.get(key) ?? []), ...sheets]));
  }
  return map;
}

export function canUseSheet(user, spreadsheetId, map = sheetAccessMap()) {
  const email = String(user?.email || '').trim().toLowerCase();
  return Boolean(email && spreadsheetId) && Boolean(map.get(email)?.has(String(spreadsheetId)));
}

// google-auth-library caches the token and renews it before it expires.
export async function getServiceAccountToken() {
  if (!client) {
    const key = readServiceAccountKey();
    if (!key) throw new Error('service_account_not_configured');
    client = new JWT({ email: key.client_email, key: key.private_key, scopes: [SHEETS_SCOPE] });
  }
  const { token } = await client.getAccessToken();
  if (!token) throw new Error('service_account_no_token');
  return token;
}
