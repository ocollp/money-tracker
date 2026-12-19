import { SHEET_AUTH_ERRORS } from './sheetsApi';

async function call(appJwt, apiUrl, path, init = {}) {
  // Only declare JSON when there is a body: the API rejects an empty body sent as application/json (e.g. DELETE).
  const headers = { Authorization: `Bearer ${appJwt}`, ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(init.headers || {}) };
  const res = await fetch(`${apiUrl}/trades/${path}`, { ...init, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error(body.error === 'google_token_expired' ? SHEET_AUTH_ERRORS.GOOGLE_REAUTH : SHEET_AUTH_ERRORS.JWT_EXPIRED);
    }
    throw Object.assign(new Error(body.message || body.error || `Error ${res.status}`), { status: res.status });
  }
  return body;
}

export async function fetchTrades(appJwt, spreadsheetId, apiUrl) {
  const body = await call(appJwt, apiUrl, encodeURIComponent(spreadsheetId));
  return body.trades || [];
}

export async function addTrade(appJwt, spreadsheetId, trade, apiUrl) {
  return call(appJwt, apiUrl, encodeURIComponent(spreadsheetId), { method: 'POST', body: JSON.stringify({ trade }) });
}

export async function deleteTrade(appJwt, spreadsheetId, tradeId, apiUrl) {
  return call(appJwt, apiUrl, `${encodeURIComponent(spreadsheetId)}/${encodeURIComponent(tradeId)}`, { method: 'DELETE' });
}
