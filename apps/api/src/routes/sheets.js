import { getDb } from '../db.js';
import { getSheetsAccessToken } from '../lib/sheetsToken.js';

const SHEET_RANGE = 'A:I';
const SHEET_CACHE_TTL_MS = 45 * 1000;

/** @type {Map<string, { expires: number, values: string[][] }>} */
const sheetValuesCache = new Map();

function cacheKey(googleSub, spreadsheetId) {
  return `${googleSub}:${spreadsheetId}`;
}

function getCachedValues(googleSub, spreadsheetId) {
  const key = cacheKey(googleSub, spreadsheetId);
  const entry = sheetValuesCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    sheetValuesCache.delete(key);
    return null;
  }
  return entry.values;
}

function setCachedValues(googleSub, spreadsheetId, values) {
  sheetValuesCache.set(cacheKey(googleSub, spreadsheetId), {
    expires: Date.now() + SHEET_CACHE_TTL_MS,
    values,
  });
}

function invalidateCachedValues(googleSub, spreadsheetId) {
  sheetValuesCache.delete(cacheKey(googleSub, spreadsheetId));
}

async function getUser(googleSub) {
  const db = getDb();
  if (!db) return null;
  return db.collection('users').findOne({ googleSub });
}

function sendTokenError(request, reply, e) {
  if (e?.code === 'sheets_forbidden') {
    return reply.code(403).send({ error: 'sheets_forbidden', message: 'This account cannot use the sheets' });
  }
  if (e?.code === 'google_token_expired') {
    return reply.code(401).send({ error: 'google_token_expired', message: 'Re-login required' });
  }
  request.log.error(e, 'sheets access token');
  return reply.code(502).send({ error: 'sheets_auth_error', message: 'Could not get access to Google Sheets' });
}

export async function sheetsRoutes(fastify) {
  fastify.get(
    '/:spreadsheetId',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const db = getDb();
      if (!db) return reply.code(503).send({ error: 'database_not_configured' });

      const user = await getUser(request.googleSub);
      if (!user) return reply.code(404).send({ error: 'user_not_found' });

      let accessToken;
      try {
        accessToken = await getSheetsAccessToken(user, db, request.params.spreadsheetId);
      } catch (e) {
        return sendTokenError(request, reply, e);
      }

      const { spreadsheetId } = request.params;
      const cached = getCachedValues(request.googleSub, spreadsheetId);
      if (cached) {
        return { values: cached };
      }

      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${SHEET_RANGE}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const status = res.status === 403 || res.status === 404 ? res.status : 502;
        return reply.code(status).send({
          error: 'sheets_api_error',
          message: err.error?.message || `Google Sheets returned ${res.status}`,
        });
      }

      const data = await res.json();
      const values = data.values || [];
      setCachedValues(request.googleSub, spreadsheetId, values);
      return { values };
    },
  );

  fastify.get(
    '/:spreadsheetId/access',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const db = getDb();
      if (!db) return reply.code(503).send({ error: 'database_not_configured' });

      const user = await getUser(request.googleSub);
      if (!user) return reply.code(404).send({ error: 'user_not_found' });

      let accessToken;
      try {
        accessToken = await getSheetsAccessToken(user, db, request.params.spreadsheetId);
      } catch {
        return { ok: false };
      }

      const { spreadsheetId } = request.params;
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      return { ok: res.ok };
    },
  );

  fastify.post(
    '/:spreadsheetId/append',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const db = getDb();
      if (!db) return reply.code(503).send({ error: 'database_not_configured' });

      const user = await getUser(request.googleSub);
      if (!user) return reply.code(404).send({ error: 'user_not_found' });

      const { rows } = request.body || {};
      if (!Array.isArray(rows) || rows.length === 0) {
        return reply.code(400).send({ error: 'missing_rows' });
      }

      let accessToken;
      try {
        accessToken = await getSheetsAccessToken(user, db, request.params.spreadsheetId);
      } catch (e) {
        return sendTokenError(request, reply, e);
      }

      // Compact sheet layout: Fecha, Cash/Inversión, Categoria, Entidad, Cantidad
      // Sheets are newest-first: insert new month rows just below the header (row 2).
      const values = rows.map((r) => [
        r.date, r.type, r.category, r.entity, r.amount,
      ]);

      const { spreadsheetId } = request.params;
      const authHeaders = {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      };

      const metaRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties(sheetId,index)`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (!metaRes.ok) {
        const err = await metaRes.json().catch(() => ({}));
        request.log.warn(err, 'sheets metadata error');
        return reply.code(502).send({
          error: 'sheets_metadata_error',
          message: err.error?.message || `Google Sheets returned ${metaRes.status}`,
        });
      }
      const meta = await metaRes.json();
      const sheetId = meta.sheets?.find((s) => s.properties?.index === 0)?.properties?.sheetId
        ?? meta.sheets?.[0]?.properties?.sheetId;
      if (sheetId == null) {
        return reply.code(502).send({ error: 'sheets_metadata_error', message: 'No sheet found' });
      }

      const insertRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
        {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            requests: [
              {
                insertDimension: {
                  range: {
                    sheetId,
                    dimension: 'ROWS',
                    startIndex: 1,
                    endIndex: 1 + values.length,
                  },
                  inheritFromBefore: false,
                },
              },
            ],
          }),
        },
      );
      if (!insertRes.ok) {
        const err = await insertRes.json().catch(() => ({}));
        request.log.warn(err, 'sheets insert rows error');
        return reply.code(502).send({
          error: 'sheets_insert_error',
          message: err.error?.message || `Google Sheets returned ${insertRes.status}`,
        });
      }

      const endRow = 1 + values.length;
      const updateRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A2:E${endRow}?valueInputOption=USER_ENTERED`,
        {
          method: 'PUT',
          headers: authHeaders,
          body: JSON.stringify({ values }),
        },
      );
      if (!updateRes.ok) {
        const err = await updateRes.json().catch(() => ({}));
        request.log.warn(err, 'sheets write values error');
        return reply.code(502).send({
          error: 'sheets_append_error',
          message: err.error?.message || `Google Sheets returned ${updateRes.status}`,
        });
      }

      invalidateCachedValues(request.googleSub, spreadsheetId);

      const data = await updateRes.json();
      return { ok: true, rowsAdded: data.updatedRows || rows.length };
    },
  );
}
