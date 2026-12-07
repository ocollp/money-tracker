import { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import { computeStatistics } from '../utils/statistics';
import {
  fetchSheetData,
  checkSheetAccess,
  fetchSheetDataViaBackend,
  checkSheetAccessViaBackend,
  SHEET_AUTH_ERRORS,
} from '../services/sheetsApi';
import {
  PROFILE_PRIMARY_ID,
  PROFILE_SECONDARY_ID,
  PROFILE_TERTIARY_ID,
  API_URL,
  HAS_BACKEND,
} from '../config';
import { financeConfigToStatsOptions } from '../lib/mergeFinanceConfig.js';
import { readCachedMonths, writeCachedMonths } from '../lib/financeStatsCache.js';
import { sheetValuesToMonths, sheetValuesFingerprint } from '../lib/sheetMonths.js';
import { buildDemoSheetValues } from '../lib/demoMode.js';

const POLL_INTERVAL_MS = 45 * 1000;

function buildStatsFromMonths(months, statsOpts, profileId) {
  if (!months?.length) return null;
  return computeStatistics(months, { ...statsOpts, profileId });
}

function readInitialCache(sheetId, profile) {
  if (!sheetId) return { months: null, stats: null, loading: false };
  const months = readCachedMonths(sheetId, profile);
  if (!months?.length) return { months: null, stats: null, loading: true };
  return { months, stats: null, loading: false };
}

export function useSheetFinanceData({ accessToken, appJwt, profile, financeConfig, onAuthExpired, demo = false }) {
  const onAuthExpiredRef = useRef(onAuthExpired);
  useLayoutEffect(() => { onAuthExpiredRef.current = onAuthExpired; });
  const sid1 = financeConfig.spreadsheetId;
  const sid2 = financeConfig.spreadsheetId2;
  const sid3 = financeConfig.spreadsheetId3;
  const labels = financeConfig.profileLabels;
  const emojis = financeConfig.profileEmojis;
  const statsOpts = useMemo(
    () => financeConfigToStatsOptions(financeConfig),
    [financeConfig],
  );
  const statsOptsRef = useRef(statsOpts);
  useLayoutEffect(() => { statsOptsRef.current = statsOpts; });

  const housingRef = useRef({
    amount: financeConfig.fixedHousingSheetValue,
    entity: financeConfig.fixedHousingSheetEntity,
  });
  useLayoutEffect(() => {
    housingRef.current = {
      amount: financeConfig.fixedHousingSheetValue,
      entity: financeConfig.fixedHousingSheetEntity,
    };
  });

  const useBackend = Boolean(HAS_BACKEND && appJwt);
  const authReady = demo || (useBackend ? Boolean(appJwt) : Boolean(accessToken));

  const checkAccess = useMemo(() => {
    if (!authReady) return null;
    if (demo) return () => Promise.resolve(true);
    return useBackend
      ? (s) => checkSheetAccessViaBackend(appJwt, s, API_URL)
      : (s) => checkSheetAccess(accessToken, s);
  }, [authReady, demo, useBackend, appJwt, accessToken]);

  const fetchData = useMemo(() => {
    if (!authReady) return null;
    if (demo) return () => Promise.resolve(buildDemoSheetValues());
    return useBackend
      ? (s) => fetchSheetDataViaBackend(appJwt, s, API_URL)
      : (s) => fetchSheetData(accessToken, s);
  }, [authReady, demo, useBackend, appJwt, accessToken]);

  const PROFILE_PRIMARY = useMemo(
    () => ({
      id: PROFILE_PRIMARY_ID,
      name: labels[PROFILE_PRIMARY_ID],
      emoji: emojis[PROFILE_PRIMARY_ID],
      sheetId: sid1,
    }),
    [labels, emojis, sid1],
  );

  const PROFILE_SECONDARY = useMemo(
    () => ({
      id: PROFILE_SECONDARY_ID,
      name: labels[PROFILE_SECONDARY_ID],
      emoji: emojis[PROFILE_SECONDARY_ID],
      sheetId: sid2,
    }),
    [labels, emojis, sid2],
  );

  const PROFILE_TERTIARY = useMemo(
    () => ({
      id: PROFILE_TERTIARY_ID,
      name: labels[PROFILE_TERTIARY_ID],
      emoji: emojis[PROFILE_TERTIARY_ID],
      sheetId: sid3,
    }),
    [labels, emojis, sid3],
  );

  const initialSheetId = profile === PROFILE_SECONDARY_ID ? sid2 : profile === PROFILE_TERTIARY_ID ? sid3 : sid1;
  const initialCache = readInitialCache(initialSheetId, profile);
  const [loadedStatsKey, setLoadedStatsKey] = useState(`${initialSheetId}\0${profile}`);

  const [sheetAccess, setSheetAccess] = useState(() => ({
    id1: Boolean(sid1),
    id2: Boolean(sid2),
    id3: Boolean(sid3),
  }));
  const [stats, setStats] = useState(() =>
    initialCache.months
      ? buildStatsFromMonths(initialCache.months, statsOpts, profile)
      : null,
  );
  const [loading, setLoading] = useState(initialCache.loading);
  const [error, setError] = useState(null);
  const [fetchKey, setFetchKey] = useState(0);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const statsCacheKeyRef = useRef(null);
  const pendingSecondaryAccessRef = useRef(undefined);
  const pendingTertiaryAccessRef = useRef(undefined);
  const sheetAccessRef = useRef(sheetAccess);
  useLayoutEffect(() => { sheetAccessRef.current = sheetAccess; });
  const monthsCacheRef = useRef(initialCache.months);
  const lastPayloadRef = useRef(null);
  const lastPayloadSheetRef = useRef(null);

  useEffect(() => {
    const access = { id1: Boolean(sid1), id2: Boolean(sid2), id3: Boolean(sid3) };
    sheetAccessRef.current = access;
    pendingSecondaryAccessRef.current = undefined;
    pendingTertiaryAccessRef.current = undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync/reset when inputs change
    setSheetAccess(access);
    setError(null);
  }, [sid1, sid2, sid3, appJwt, accessToken]);

  const effectiveProfiles = !sheetAccess
    ? []
    : [
        ...(sheetAccess.id1 ? [PROFILE_PRIMARY] : []),
        ...(sheetAccess.id2 && sid2 ? [PROFILE_SECONDARY] : []),
        ...(sheetAccess.id3 && sid3 ? [PROFILE_TERTIARY] : []),
      ];

  const effectiveProfile =
    effectiveProfiles.length === 1
      ? effectiveProfiles[0].id
      : effectiveProfiles.some((p) => p.id === profile)
        ? profile
        : effectiveProfiles[0]?.id || PROFILE_PRIMARY_ID;

  const currentSheetId =
    effectiveProfiles.find((p) => p.id === effectiveProfile)?.sheetId || sid1;

  const statsKey = currentSheetId ? `${currentSheetId}\0${effectiveProfile}` : '';

  const applyMonthsToStats = useCallback((months, profileId) => {
    const next = buildStatsFromMonths(months, statsOptsRef.current, profileId);
    if (next) {
      setStats(next);
      setLoadedStatsKey(`${currentSheetId}\0${profileId}`);
      setLastUpdatedAt(new Date());
      monthsCacheRef.current = months;
    }
    return next;
  }, [currentSheetId]);

  const ingestValues = useCallback(
    (values) => sheetValuesToMonths(values, housingRef.current),
    [],
  );

  const persistMonths = useCallback(
    (months, profileId) => {
      writeCachedMonths(currentSheetId, profileId, months);
      monthsCacheRef.current = months;
      return applyMonthsToStats(months, profileId);
    },
    [applyMonthsToStats, currentSheetId],
  );

  /** Apply sheet values unless payload fingerprint matches the last one for this sheet. */
  const applySheetValues = useCallback(
    (values, profileId, { force = false } = {}) => {
      const fingerprint = sheetValuesFingerprint(values);
      if (
        !force
        && lastPayloadSheetRef.current === currentSheetId
        && lastPayloadRef.current === fingerprint
      ) {
        return false;
      }
      lastPayloadRef.current = fingerprint;
      lastPayloadSheetRef.current = currentSheetId;
      const months = ingestValues(values);
      persistMonths(months, profileId);
      return true;
    },
    [currentSheetId, ingestValues, persistMonths],
  );

  const updateSheetAccessAfterFetch = useCallback(() => {
    setSheetAccess((prev) => {
      const nextId1 = currentSheetId === sid1 ? true : (prev?.id1 ?? false);
      const nextId2 =
        currentSheetId === sid2
          ? true
          : pendingSecondaryAccessRef.current !== undefined
            ? pendingSecondaryAccessRef.current
            : (prev?.id2 ?? false);
      const nextId3 =
        currentSheetId === sid3
          ? true
          : pendingTertiaryAccessRef.current !== undefined
            ? pendingTertiaryAccessRef.current
            : (prev?.id3 ?? false);
      return { id1: nextId1, id2: nextId2, id3: nextId3 };
    });
  }, [currentSheetId, sid1, sid2, sid3]);

  useEffect(() => {
    if (!checkAccess || !sid2) return;
    let cancelled = false;
    checkAccess(sid2).then((ok) => {
      if (cancelled) return;
      pendingSecondaryAccessRef.current = !!ok;
      setSheetAccess((prev) => (prev ? { ...prev, id2: !!ok } : null));
    });
    return () => { cancelled = true; };
  }, [checkAccess, sid2]);

  useEffect(() => {
    if (!checkAccess || !sid3) return;
    let cancelled = false;
    checkAccess(sid3).then((ok) => {
      if (cancelled) return;
      pendingTertiaryAccessRef.current = !!ok;
      setSheetAccess((prev) => (prev ? { ...prev, id3: !!ok } : null));
    });
    return () => { cancelled = true; };
  }, [checkAccess, sid3]);

  useEffect(() => {
    if (!statsKey) return;
    if (statsCacheKeyRef.current === statsKey) return;

    statsCacheKeyRef.current = statsKey;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync/reset when inputs change
    setLoadedStatsKey(statsKey);
    setError(null);
    setLastUpdatedAt(null);
    lastPayloadRef.current = null;
    lastPayloadSheetRef.current = null;
    const cachedMonths = readCachedMonths(currentSheetId, effectiveProfile);
    monthsCacheRef.current = cachedMonths?.length ? cachedMonths : null;
    if (cachedMonths?.length) {
      applyMonthsToStats(cachedMonths, effectiveProfile);
    } else {
      setStats(null);
    }
  }, [statsKey, currentSheetId, effectiveProfile, applyMonthsToStats]);

  useEffect(() => {
    if (!monthsCacheRef.current?.length) return;
    applyMonthsToStats(monthsCacheRef.current, effectiveProfile);
  }, [statsOpts, effectiveProfile, applyMonthsToStats]);

  useEffect(() => {
    if (!fetchData || !currentSheetId) return;
    const access = sheetAccessRef.current;
    if (access !== null && !access.id1 && !access.id2 && !access.id3) return;

    const hadCachedMonths = Boolean(monthsCacheRef.current?.length);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync/reset when inputs change
    if (!hadCachedMonths) setLoading(true);
    setError(null);

    let cancelled = false;

    fetchData(currentSheetId)
      .then((values) => {
        if (cancelled) return;
        applySheetValues(values, effectiveProfile, { force: true });
        updateSheetAccessAfterFetch();
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.message === SHEET_AUTH_ERRORS.JWT_EXPIRED) {
          onAuthExpiredRef.current?.();
          return;
        }
        if (err.message === SHEET_AUTH_ERRORS.GOOGLE_REAUTH) {
          setError(err.message);
          return;
        }
        if (!hadCachedMonths) setError(err.message);
        // Network and server failures do not revoke access to the sheet.
        if (err.status !== 403 && err.status !== 404) return;
        setSheetAccess((prev) => {
          if (currentSheetId === sid1) return { ...prev, id1: false };
          if (currentSheetId === sid2 && prev) return { ...prev, id2: false };
          if (currentSheetId === sid3 && prev) return { ...prev, id3: false };
          return prev ?? { id1: false, id2: false, id3: false };
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [
    fetchData,
    currentSheetId,
    fetchKey,
    effectiveProfile,
    sid1,
    sid2,
    sid3,
    applySheetValues,
    updateSheetAccessAfterFetch,
  ]);

  useEffect(() => {
    if (!fetchData || !currentSheetId || !stats) return;

    let cancelled = false;
    const intervalId = setInterval(() => {
      fetchData(currentSheetId)
        .then((values) => {
          if (cancelled) return;
          applySheetValues(values, effectiveProfile);
        })
        .catch(() => {});
    }, POLL_INTERVAL_MS);

    return () => { cancelled = true; clearInterval(intervalId); };
  }, [fetchData, currentSheetId, effectiveProfile, stats, applySheetValues]);

  const refresh = useCallback(() => setFetchKey((k) => k + 1), []);

  return {
    sheetAccess,
    effectiveProfiles,
    effectiveProfile,
    currentSheetId,
    stats: loadedStatsKey === statsKey ? stats : null,
    loading: loadedStatsKey !== statsKey || loading,
    isRefreshing: Boolean(loading && stats && loadedStatsKey === statsKey),
    error: loadedStatsKey === statsKey ? error : null,
    refresh,
    lastUpdatedAt: loadedStatsKey === statsKey ? lastUpdatedAt : null,
  };
}
