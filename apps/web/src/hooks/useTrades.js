import { useCallback, useEffect, useState } from 'react';
import { fetchTrades, addTrade, deleteTrade } from '../services/tradesApi.js';
import { buildDemoTrades, sortTradesNewestFirst } from '../lib/trades.js';

/**
 * Loads and edits closed trades. Real mode reads/writes the separate trades Google Sheet via the API;
 * demo mode keeps invented trades in memory only. Without a sheet id (and outside demo) it stays empty.
 */
export function useTrades({ demo, appJwt, apiUrl, spreadsheetId }) {
  const [trades, setTrades] = useState(() => (demo ? buildDemoTrades() : []));
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    if (demo) return;
    if (!spreadsheetId || !appJwt) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      setTrades(sortTradesNewestFirst(await fetchTrades(appJwt, spreadsheetId, apiUrl)));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [demo, appJwt, apiUrl, spreadsheetId]);

  useEffect(() => {
    if (demo) {
      setTrades(buildDemoTrades());
      setLoading(false);
      return;
    }
    reload();
  }, [demo, reload]);

  const add = useCallback(async (trade) => {
    if (!demo) await addTrade(appJwt, spreadsheetId, trade, apiUrl);
    setTrades((prev) => sortTradesNewestFirst([trade, ...prev]));
  }, [demo, appJwt, apiUrl, spreadsheetId]);

  const remove = useCallback(async (tradeId) => {
    if (!demo) await deleteTrade(appJwt, spreadsheetId, tradeId, apiUrl);
    setTrades((prev) => prev.filter((t) => t.id !== tradeId));
  }, [demo, appJwt, apiUrl, spreadsheetId]);

  return { trades, loading, error, reload, add, remove };
}
