import { getDb } from '../db.js';
import { getSheetsAccessToken } from '../lib/sheetsToken.js';
import { TRADES_HEADER, TRADES_RANGE, rowsToTrades, sanitizeTrade, tradeToRow } from '../lib/tradesSheet.js';

const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets';

/** Resolves a Google access token for the logged-in user, or sends the error reply. */
async function googleTokenOrReply(request, reply) {
  const db = getDb();
  if (!db) { reply.code(503).send({ error: 'database_not_configured' }); return null; }
  const user = await db.collection('users').findOne({ googleSub: request.googleSub });
  if (!user) { reply.code(404).send({ error: 'user_not_found' }); return null; }
  try {
    return await getSheetsAccessToken(user, db, request.params.spreadsheetId);
  } catch (e) {
    if (e?.code === 'sheets_forbidden') {
      reply.code(403).send({ error: 'sheets_forbidden', message: 'This account cannot use the sheets' });
    } else if (e?.code === 'google_token_expired') {
      reply.code(401).send({ error: 'google_token_expired', message: 'Re-login required' });
    } else {
      request.log.error(e, 'sheets access token');
      reply.code(502).send({ error: 'sheets_auth_error', message: 'Could not get access to Google Sheets' });
    }
    return null;
  }
}

async function sheetsFetch(token, url, init = {}) {
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

function sheetsError(reply, r) {
  const status = r.status === 403 || r.status === 404 ? r.status : 502;
  return reply.code(status).send({
    error: 'sheets_api_error',
    message: r.body?.error?.message || `Google Sheets returned ${r.status}`,
  });
}

async function readValues(token, spreadsheetId) {
  const q = 'valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER';
  return sheetsFetch(token, `${SHEETS}/${spreadsheetId}/values/${TRADES_RANGE}?${q}`);
}

export async function tradesRoutes(fastify) {
  fastify.get('/:spreadsheetId', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const token = await googleTokenOrReply(request, reply);
    if (!token) return reply;
    const r = await readValues(token, request.params.spreadsheetId);
    if (!r.ok) return sheetsError(reply, r);
    return { trades: rowsToTrades(r.body.values) };
  });

  fastify.post('/:spreadsheetId', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const trade = sanitizeTrade(request.body?.trade);
    if (!trade) return reply.code(400).send({ error: 'invalid_trade' });
    const token = await googleTokenOrReply(request, reply);
    if (!token) return reply;
    const { spreadsheetId } = request.params;

    // An empty sheet gets the header row first, so the file reads well when opened by hand.
    const head = await sheetsFetch(token, `${SHEETS}/${spreadsheetId}/values/A1:I1`);
    if (!head.ok) return sheetsError(reply, head);
    const values = head.body.values?.length ? [tradeToRow(trade)] : [TRADES_HEADER, tradeToRow(trade)];

    const r = await sheetsFetch(
      token,
      `${SHEETS}/${spreadsheetId}/values/${TRADES_RANGE}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      { method: 'POST', body: JSON.stringify({ values }) },
    );
    if (!r.ok) return sheetsError(reply, r);
    return { ok: true, trade };
  });

  fastify.delete('/:spreadsheetId/:tradeId', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const token = await googleTokenOrReply(request, reply);
    if (!token) return reply;
    const { spreadsheetId, tradeId } = request.params;

    const r = await readValues(token, spreadsheetId);
    if (!r.ok) return sheetsError(reply, r);
    const match = rowsToTrades(r.body.values).find((t) => t.id === tradeId);
    if (!match) return reply.code(404).send({ error: 'trade_not_found' });

    const meta = await sheetsFetch(token, `${SHEETS}/${spreadsheetId}?fields=sheets.properties(sheetId,index)`);
    if (!meta.ok) return sheetsError(reply, meta);
    const sheetId = meta.body.sheets?.find((s) => s.properties?.index === 0)?.properties?.sheetId ?? 0;

    const del = await sheetsFetch(token, `${SHEETS}/${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      body: JSON.stringify({
        requests: [{
          deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: match.row - 1, endIndex: match.row } },
        }],
      }),
    });
    if (!del.ok) return sheetsError(reply, del);
    return { ok: true };
  });
}
