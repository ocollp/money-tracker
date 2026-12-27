import { getValidAccessToken } from './googleTokens.js';
import { getServiceAccountToken, hasServiceAccount, canUseSheet } from './googleServiceAccount.js';

export class SheetsAccessError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

// With a service account the app reads the sheets itself, so login no longer
// needs the Sheets scope. Without one it keeps using each person's own token.
export async function getSheetsAccessToken(user, db, spreadsheetId) {
  if (hasServiceAccount()) {
    if (!canUseSheet(user, spreadsheetId)) throw new SheetsAccessError('sheets_forbidden');
    return getServiceAccountToken();
  }
  try {
    return await getValidAccessToken(user, db);
  } catch {
    throw new SheetsAccessError('google_token_expired');
  }
}
