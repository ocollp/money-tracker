import { defaultSettings } from './userModel.js';
import { sheetAccessMap } from './googleServiceAccount.js';

const SHEET_KEYS = { spreadsheetId: 'Primary', spreadsheetId2: 'Secondary', spreadsheetId3: 'Tertiary' };

// Personal values (sheet IDs, names, mortgage, goals) come from PRIVATE_CONFIG on the server,
// as JSON or base64. They must never be VITE_* variables: those end up in the public bundle.
export function readPrivateConfig(raw = process.env.PRIVATE_CONFIG) {
  const text = String(raw || '').trim();
  if (!text) return null;
  try {
    const json = text.startsWith('{') ? text : Buffer.from(text, 'base64').toString('utf8');
    const config = JSON.parse(json);
    return config && typeof config === 'object' && !Array.isArray(config) ? config : null;
  } catch {
    console.error('PRIVATE_CONFIG is not valid JSON; ignoring it');
    return null;
  }
}

// Anyone with a Google account can sign in, so only people listed in SHEETS_ACCESS get
// private values, and only for the sheets they may open.
export function settingsForUser(user, { config = readPrivateConfig(), access = sheetAccessMap() } = {}) {
  const own = { ...defaultSettings(), ...(user?.settings || {}) };
  const allowed = access.get(String(user?.email || '').trim().toLowerCase());
  if (!config || !allowed?.size) return own;

  const visible = {};
  for (const [key, name] of Object.entries(SHEET_KEYS)) {
    if (!config[key] || !allowed.has(String(config[key]))) continue;
    visible[key] = config[key];
    for (const suffix of ['Label', 'Emoji']) visible[`profile${name}${suffix}`] = config[`profile${name}${suffix}`];
  }
  if (config.tradesSpreadsheetId && allowed.has(String(config.tradesSpreadsheetId))) {
    visible.tradesSpreadsheetId = config.tradesSpreadsheetId;
  }
  // The household values belong to the two main profiles.
  if (visible.spreadsheetId || visible.spreadsheetId2) {
    for (const key of ['mortgageEndYear', 'mortgageEndMonth', 'mortgageMonthlyPayment', 'ownershipShare',
      'assumedUnemployment', 'fixedHousingValue', 'fixedHousingEntity', 'travelPatrimonyShare',
      'travelMonthlySaving', 'sharedShares', 'sharedFundEmoji', 'goals',
      'profilePrimaryLabel', 'profilePrimaryEmoji', 'profileSecondaryLabel', 'profileSecondaryEmoji']) {
      visible[key] = config[key];
    }
  }

  const merged = { ...own };
  for (const [key, value] of Object.entries(visible)) {
    if (merged[key] == null && value != null) merged[key] = value;
  }
  return merged;
}
