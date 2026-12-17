import { useEffect, useState } from 'react';
import { fetchSheetData, fetchSheetDataViaBackend } from '../services/sheetsApi.js';
import { sheetValuesToMonths } from '../lib/sheetMonths.js';
import { API_URL, HAS_BACKEND } from '../config.js';

// Month history from the other person's sheet; null while loading, 'error' on failure.
export default function usePeerMonths(sheetId, appJwt, accessToken, reloadKey) {
  const [state, setState] = useState(null);
  useEffect(() => {
    let cancelled = false;
    if (!sheetId) return;
    const request = HAS_BACKEND && appJwt
      ? fetchSheetDataViaBackend(appJwt, sheetId, API_URL)
      : fetchSheetData(accessToken, sheetId);
    request
      .then(values => { if (!cancelled) setState({ sheetId, months: sheetValuesToMonths(values) }); })
      .catch(() => { if (!cancelled) setState({ sheetId, error: true }); });
    return () => { cancelled = true; };
  }, [sheetId, appJwt, accessToken, reloadKey]);
  if (!sheetId || !state || state.sheetId !== sheetId) return null;
  return state.error ? 'error' : state.months;
}
