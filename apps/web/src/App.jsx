import { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react';
import { formatMoney, formatChange, formatChangeAbs, formatUpdatedClock } from './utils/formatters';
import useGoogleAuth from './hooks/useGoogleAuth';
import { useBackendProfile, clearAppJwt } from './hooks/useBackendProfile';
import { useSheetFinanceData } from './hooks/useSheetFinanceData';
import {
  buildFinanceConfig,
  financeConfigToStatsOptions,
  financeConfigSheetIdForProfile,
  applyLocalProfileDisplay,
} from './lib/mergeFinanceConfig.js';
import { getProfileFeatures, SECONDARY_DISTRIBUTION_COLORS } from './lib/profileConfig.js';
import { computeStatisticsAsOf } from './lib/statsForMonth.js';
import { loadLocalProfileDisplay } from './lib/localProfileDisplay.js';
import {
  DEMO_FINANCE_CONFIG,
  enterDemo,
  exitDemo,
  isDemoActive,
} from './lib/demoMode.js';
import {
  PROFILE_EMAILS,
  PROFILE_PRIMARY_ID,
  PROFILE_SECONDARY_ID,
  PROFILE_TERTIARY_ID,
  SPREADSHEET_ID_2,
  SPREADSHEET_ID_3,
  API_URL,
  HAS_BACKEND,
  TRADES_SPREADSHEET_ID,
} from './config';
import { SHEET_AUTH_ERRORS } from './services/sheetsApi';
import { usePasskey } from './hooks/usePasskey.js';
import SideDrawer, { useSidebarLayout } from './components/SideDrawer';
import SharedFundAccounts from './components/SharedFundAccounts.jsx';
import KpiCard from './components/KpiCard';
import NetWorthChart from './components/NetWorthChart';
import DistributionChart from './components/DistributionChart';
import YearlyPerformance from './components/YearlyPerformance.jsx';
import MonthViewBanner from './components/MonthViewBanner';
import DemoBanner from './components/DemoBanner';
import MilestonesCard from './components/MilestonesCard';
import CarGoal from './components/CarGoal';
import DemoCarGoal from './components/DemoCarGoal.jsx';
import SavingsGoal from './components/SavingsGoal.jsx';
import SofaGoal from './components/SofaGoal.jsx';
import MortgageCard from './components/MortgageCard';
import DashboardLoadingShell from './components/DashboardLoadingShell';
import DashboardHeader from './components/DashboardHeader';
import MobilePullRefresh from './components/MobilePullRefresh';
import { useI18n } from './i18n/I18nContext.jsx';
import { ASSET_CLASS_LABELS } from './utils/assetClassBuckets.js';
import { availableCash } from './lib/availableCash.js';
import tradeRepublicLogo from './assets/logos/trade-republic.png';
import { useTrades } from './hooks/useTrades.js';
import { monthlyTradingResult, recentAssets } from './lib/trades.js';

const LoginScreen = lazy(() => import('./components/LoginScreen'));
const NoSheetAccessScreen = lazy(() => import('./components/NoSheetAccessScreen'));
const AddMonthModal = lazy(() => import('./components/AddMonthModal'));
const TradesPage = lazy(() => import('./components/trades/TradesPage.jsx'));
const TradeFormModal = lazy(() => import('./components/trades/TradeFormModal.jsx'));

const PROFILE_KEY = 'mt_profile';

function normalizeStoredProfileId(saved) {
  if (!saved) return null;
  if (saved === PROFILE_PRIMARY_ID || saved === 'perfil1') return PROFILE_PRIMARY_ID;
  if (saved === PROFILE_SECONDARY_ID || saved === 'perfil2') return PROFILE_SECONDARY_ID;
  if (saved === PROFILE_TERTIARY_ID) return PROFILE_TERTIARY_ID;
  return null;
}

function getInitialProfile() {
  try {
    const saved = localStorage.getItem(PROFILE_KEY);
    const id = normalizeStoredProfileId(saved);
    if (id === PROFILE_TERTIARY_ID && SPREADSHEET_ID_3) return PROFILE_TERTIARY_ID;
    if (id === PROFILE_SECONDARY_ID && SPREADSHEET_ID_2) return PROFILE_SECONDARY_ID;
    return PROFILE_PRIMARY_ID;
  } catch {
    return PROFILE_PRIMARY_ID;
  }
}

export default function App() {
  const { t } = useI18n();
  const {
    user,
    accessToken,
    appJwt,
    login,
    reconnectGoogle,
    loginWithPasskeyResult,
    logout: googleLogout,
    clearAuth,
    isLoggedIn,
    needsRefresh,
    checkingSession,
    authError,
  } = useGoogleAuth();
  const [demoOn, setDemoOn] = useState(isDemoActive);
  const [profile, setProfile] = useState(getInitialProfile);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addMonthOpen, setAddMonthOpen] = useState(false);
  const [section, setSection] = useState('finances');
  const [tradeFormOpen, setTradeFormOpen] = useState(false);
  const [selectedAssetClasses, setSelectedAssetClasses] = useState([]);
  const [selectedMonthKey, setSelectedMonthKey] = useState(null);
  const handleDistributionEntitySelect = useCallback((name) => {
    if (name == null) {
      setSelectedAssetClasses([]);
      return;
    }
    setSelectedAssetClasses((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name],
    );
  }, []);
  const { collapsed: sidebarCollapsed, toggle: toggleSidebar, width: sidebarWidth } = useSidebarLayout();
  const onAuthExpiredRef = useRef(clearAuth);
  useLayoutEffect(() => { onAuthExpiredRef.current = clearAuth; });
  const handleAuthExpired = useCallback(() => {
    onAuthExpiredRef.current?.();
  }, []);

  // The demo uses invented local data, so it works with or without a login.
  const demo = demoOn;
  const passkey = usePasskey({ onLoginSuccess: loginWithPasskeyResult });
  const { settings, backendReady, patchSettings, hasApi, apiUser } = useBackendProfile(
    accessToken,
    appJwt,
    clearAuth,
  );
  const hasPersistedProfile = settings != null;
  const financeConfig = useMemo(() => {
    if (demo) return DEMO_FINANCE_CONFIG;
    const base = buildFinanceConfig(settings);
    if (hasPersistedProfile) return base;
    return applyLocalProfileDisplay(base, loadLocalProfileDisplay());
  }, [demo, settings, hasPersistedProfile]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (raw === 'perfil1') localStorage.setItem(PROFILE_KEY, PROFILE_PRIMARY_ID);
      if (raw === 'perfil2') localStorage.setItem(PROFILE_KEY, PROFILE_SECONDARY_ID);
    } catch {}
  }, []);

  useEffect(() => {
    // The demo has a single profile; keep the real saved profile untouched.
    if (demo) return;
    if (profile === PROFILE_SECONDARY_ID && !financeConfig.spreadsheetId2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync/reset when inputs change
      setProfile(PROFILE_PRIMARY_ID);
      try {
        localStorage.setItem(PROFILE_KEY, PROFILE_PRIMARY_ID);
      } catch {}
    }
    if (profile === PROFILE_TERTIARY_ID && !financeConfig.spreadsheetId3) {
      setProfile(PROFILE_PRIMARY_ID);
      try {
        localStorage.setItem(PROFILE_KEY, PROFILE_PRIMARY_ID);
      } catch {}
    }
  }, [demo, financeConfig.spreadsheetId2, financeConfig.spreadsheetId3, profile]);

  const {
    sheetAccess,
    effectiveProfiles,
    effectiveProfile,
    stats,
    loading,
    isRefreshing,
    error,
    refresh,
    lastUpdatedAt,
    currentSheetId,
  } = useSheetFinanceData({
    accessToken,
    appJwt,
    profile: demo ? PROFILE_PRIMARY_ID : profile,
    financeConfig,
    onAuthExpired: handleAuthExpired,
    demo,
  });

  const statsOpts = useMemo(
    () => ({ ...financeConfigToStatsOptions(financeConfig), profileId: effectiveProfile }),
    [financeConfig, effectiveProfile],
  );

  const displayStats = useMemo(() => {
    if (!stats) return null;
    if (!selectedMonthKey || selectedMonthKey === stats.dataAsOf?.key) return stats;
    return computeStatisticsAsOf(stats.months, selectedMonthKey, statsOpts) ?? stats;
  }, [stats, selectedMonthKey, statsOpts]);

  const selectedMonthLabel = useMemo(() => {
    if (!selectedMonthKey || !stats?.months) return null;
    if (selectedMonthKey === stats.dataAsOf?.key) return null;
    const month = stats.months.find((m) => m.key === selectedMonthKey);
    return month?.label ?? month?.shortLabel ?? selectedMonthKey;
  }, [selectedMonthKey, stats]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync/reset when inputs change
    setSelectedMonthKey(null);
    setSelectedAssetClasses([]);
  }, [effectiveProfile, currentSheetId]);

  useEffect(() => {
    if (!selectedMonthKey || !stats?.months) return;
    if (!stats.months.some((m) => m.key === selectedMonthKey)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync/reset when inputs change
      setSelectedMonthKey(null);
    }
  }, [stats, selectedMonthKey]);

  const dataAsOfKey = stats?.dataAsOf?.key;

  const handleHeatmapSelectMonth = useCallback((cell) => {
    if (!cell?.key) return;
    setSelectedMonthKey((prev) => {
      if (cell.key === dataAsOfKey) return null;
      return prev === cell.key ? null : cell.key;
    });
  }, [dataAsOfKey]);

  const clearSelectedMonth = useCallback(() => setSelectedMonthKey(null), []);
  const clearAssetClassSelection = useCallback(() => setSelectedAssetClasses([]), []);

  const assetClassNetWorth = useMemo(() => {
    if (!selectedAssetClasses.length || !displayStats?.assetClassEvolution?.length) return null;
    const series = displayStats.assetClassEvolution;
    const first = series[0];
    const names = selectedAssetClasses.filter((n) =>
      Object.prototype.hasOwnProperty.call(first, n),
    );
    if (!names.length) return null;
    const totals = series.map((e) =>
      names.reduce((sum, n) => sum + (e[n] ?? 0), 0),
    );
    if (!totals.some((v) => v !== 0)) return null;
    return {
      months: series.map((e) => ({ shortLabel: e.date, key: e.key })),
      totals,
      labels: names,
    };
  }, [selectedAssetClasses, displayStats]);

  const entityChange = useMemo(() => {
    if (!assetClassNetWorth) return null;
    const t = assetClassNetWorth.totals;
    if (t.length < 2) return null;
    const current = t[t.length - 1];
    const prev = t[t.length - 2];
    const change = current - prev;
    const pct = prev !== 0 ? (change / Math.abs(prev)) * 100 : null;
    return { change, pct, current };
  }, [assetClassNetWorth]);

  useEffect(() => {
    if (!selectedAssetClasses.length || !displayStats?.assetClassEvolution?.length) return;
    const series = displayStats.assetClassEvolution;
    const first = series[0];
    const valid = selectedAssetClasses.filter((n) =>
      Object.prototype.hasOwnProperty.call(first, n),
    );
    const totals = series.map((e) =>
      valid.reduce((sum, n) => sum + (e[n] ?? 0), 0),
    );
    if (!valid.length || !totals.some((v) => v !== 0)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional sync/reset when inputs change
      setSelectedAssetClasses([]);
      return;
    }
    if (valid.length !== selectedAssetClasses.length) {
      setSelectedAssetClasses(valid);
    }
  }, [selectedAssetClasses, displayStats]);

  const effectiveUser = apiUser || user;

  // Trading is personal to the primary profile (perfil1) and lives in its own, separate spreadsheet.
  const tradesEnabled = demo || (HAS_BACKEND && effectiveProfile === PROFILE_PRIMARY_ID && Boolean(TRADES_SPREADSHEET_ID));
  const tradesState = useTrades({
    demo,
    appJwt,
    apiUrl: API_URL,
    spreadsheetId: tradesEnabled && !demo ? TRADES_SPREADSHEET_ID : '',
  });
  const tradingMonth = useMemo(() => monthlyTradingResult(tradesState.trades), [tradesState.trades]);
  const tradeRecentAssets = useMemo(() => recentAssets(tradesState.trades), [tradesState.trades]);
  const activeSection = tradesEnabled ? section : 'finances';
  // The trading view gets its own history entry: the phone's back gesture/button returns to Finances personals.
  const openTrades = useCallback(() => {
    window.history.pushState({ ...(window.history.state || {}), mtSection: 'trades' }, '');
    setSection('trades');
    window.scrollTo({ top: 0 });
  }, []);
  const closeTrades = useCallback(() => {
    if (window.history.state?.mtSection === 'trades') {
      window.history.back();
      return;
    }
    setSection('finances');
    window.scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    const onPop = (e) => {
      setSection(e.state?.mtSection === 'trades' ? 'trades' : 'finances');
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const openTradeForm = useCallback(() => setTradeFormOpen(true), []);
  const closeTradeForm = useCallback(() => setTradeFormOpen(false), []);

  const switchProfile = useCallback((id) => {
    setProfile(id);
    try {
      localStorage.setItem(PROFILE_KEY, id);
    } catch {}
  }, []);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const handleLogout = useCallback(() => {
    exitDemo();
    setDemoOn(false);
    googleLogout();
    clearAppJwt();
  }, [googleLogout]);
  const startDemo = useCallback(() => {
    enterDemo();
    setDemoOn(true);
    setDrawerOpen(false);
  }, []);
  const stopDemo = useCallback(() => {
    exitDemo();
    setDemoOn(false);
    if (new URLSearchParams(window.location.search).has('demo')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    }
    setDrawerOpen(false);
  }, []);
  const openAddMonth = useCallback(() => {
    setAddMonthOpen(true);
    setDrawerOpen(false);
  }, []);
  const closeAddMonth = useCallback(() => setAddMonthOpen(false), []);
  const handleShowHousingChange = useCallback((show) => {
    if (!show) {
      setSelectedAssetClasses((p) => p.filter((n) => n !== ASSET_CLASS_LABELS.immo));
    }
  }, []);
  const pullRefreshDisabled = !displayStats;
  const pullRefreshLoading = Boolean(loading && !stats);

  if (!demo && (!isLoggedIn || needsRefresh)) {
    return (
      <Suspense fallback={<DashboardLoadingShell />}>
        <LoginScreen
          onLogin={() => login(PROFILE_EMAILS[profile])}
          checkingSession={checkingSession}
          authError={authError}
          passkey={passkey}
          onDemo={startDemo}
        />
      </Suspense>
    );
  }

  if (!demo && user && sheetAccess && !sheetAccess.id1 && !sheetAccess.id2 && !sheetAccess.id3) {
    const primarySid = String(financeConfig.spreadsheetId || '').trim();
    const hasPrimarySheetId = Boolean(primarySid);
    const hasSecondarySheetConfigured = Boolean(String(financeConfig.spreadsheetId2 || '').trim());
    return (
      <Suspense fallback={<DashboardLoadingShell />}>
        <NoSheetAccessScreen
          onLogout={() => { googleLogout(); clearAppJwt(); }}
          hasPrimarySheetId={hasPrimarySheetId}
          primarySpreadsheetId={primarySid}
          hasSecondarySheetConfigured={hasSecondarySheetConfigured}
          userEmail={effectiveUser?.email}
          canSaveSpreadsheetViaApi={Boolean(hasApi && backendReady && settings)}
          patchSettings={patchSettings}
        />
      </Suspense>
    );
  }

  const needsGoogleReauth = error === SHEET_AUTH_ERRORS.GOOGLE_REAUTH;

  if (error && !stats && !loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-card p-8 text-center max-w-md space-y-4">
          <p className="text-negative text-lg font-medium">{t.errorLoadingData}</p>
          <p className="text-text-secondary text-sm">
            {needsGoogleReauth ? t.googleReauthRequired : error}
          </p>
          {needsGoogleReauth ? (
            <button
              type="button"
              onClick={() => reconnectGoogle(PROFILE_EMAILS[profile])}
              className="w-full flex items-center justify-center gap-2 bg-white/[0.08] text-text-primary border border-white/[0.1] hover:bg-white/[0.12] text-sm font-medium py-3 px-4 rounded-xl transition-all duration-200 active:scale-[0.97]"
            >
              {t.googleReauthButton}
            </button>
          ) : (
            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-brand transition-all duration-200 underline active:opacity-80"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Tornar a carregar
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen min-h-dvh flex flex-col sidebar-offset" style={{ '--sidebar-w': `${sidebarWidth}px` }}>
        <MobilePullRefresh
          onRefresh={refresh}
          disabled={pullRefreshDisabled}
          loading={pullRefreshLoading}
        />

        <DashboardHeader
          t={t}
          onOpenDrawer={openDrawer}
          effectiveProfiles={effectiveProfiles}
          effectiveProfile={effectiveProfile}
        />

        {demo ? <DemoBanner t={t} names={DEMO_FINANCE_CONFIG.profileLabels[PROFILE_PRIMARY_ID]} onExit={stopDemo} /> : null}

        <DashboardLoadingShell loadingLabel={t.loadingData} />

        <SideDrawer
          open={drawerOpen}
          onClose={closeDrawer}
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebar}
          user={effectiveUser}
          effectiveProfiles={effectiveProfiles}
          effectiveProfile={effectiveProfile}
          onSwitchProfile={switchProfile}
          onLogout={handleLogout}
          t={t}
          onAddMonth={HAS_BACKEND && appJwt && stats && !demo ? openAddMonth : undefined}
          passkey={passkey}
          demo={demo}
          onToggleDemo={demo ? stopDemo : startDemo}
        />
      </div>
    );
  }

  const updatedLabel = formatUpdatedClock(lastUpdatedAt);
  const viewStats = displayStats;
  const profileFeatures = getProfileFeatures(effectiveProfile);

  const isCategoryGroupedProfile = profileFeatures.assetClassMode === 'categoryGrouped';
  const netWorthChartTitle = isCategoryGroupedProfile
    ? (t.kpiTotalWealth ?? 'Patrimoni total')
    : t.netWorthTitle;
  const kpiCount = isCategoryGroupedProfile
    ? 4
    : (profileFeatures.showCurrentMonthKpi ? 1 : 0) +
      2 +
      (viewStats.hasHousing && profileFeatures.showPatrimonyKpi ? 1 : 0);
  const cash = availableCash(viewStats.assetClassEvolution);
  const kpiGridCols =
    kpiCount >= 4
      ? 'grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-2';

  const liquidDelta = entityChange ? entityChange.change : viewStats.changeVsPrev;
  const liquidPct = entityChange ? entityChange.pct : viewStats.changeVsPrevPct;

  const travelPct = viewStats.travel?.changeVsPrevPct;
  const travelDelta = viewStats.travel?.changeVsPrev;
  const includeTravelInMonthKpi = Boolean(
    profileFeatures.showCurrentMonthKpi && !entityChange && viewStats.hasTravel && viewStats.travel,
  );
  const monthDelta = !profileFeatures.showCurrentMonthKpi
    ? null
    : entityChange
      ? entityChange.change
      : (liquidDelta ?? 0) + (includeTravelInMonthKpi ? (travelDelta ?? 0) : 0);
  const monthDeltaPct = (() => {
    if (!profileFeatures.showCurrentMonthKpi) return null;
    if (entityChange) return entityChange.pct;
    const liquidCurrent = Number(viewStats.current ?? 0) || 0;
    const travelCurrent = includeTravelInMonthKpi ? (Number(viewStats.travel?.current ?? 0) || 0) : 0;
    const combinedCurrent = liquidCurrent + travelCurrent;
    const liquidPrev = liquidDelta != null ? liquidCurrent - liquidDelta : null;
    const travelPrev =
      includeTravelInMonthKpi && travelDelta != null ? travelCurrent - travelDelta : (includeTravelInMonthKpi ? null : 0);
    if (liquidPrev == null || travelPrev == null) return null;
    const combinedPrev = liquidPrev + travelPrev;
    if (!combinedPrev) return null;
    return ((combinedCurrent - combinedPrev) / Math.abs(combinedPrev)) * 100;
  })();

  const groupedKpis = (() => {
    if (!isCategoryGroupedProfile) return null;
    const series = viewStats.assetClassEvolution;
    if (!series?.length) return null;
    const last = series[series.length - 1];
    const prev = series.length >= 2 ? series[series.length - 2] : null;

    const get = (name) => {
      const current = Number(last?.[name] ?? 0) || 0;
      const previous = prev ? (Number(prev?.[name] ?? 0) || 0) : null;
      const change = previous != null ? current - previous : null;
      const pct = previous ? (change / previous) * 100 : null;
      return { current, change, pct };
    };

    return {
      corrents: get('Comptes corrents'),
      remunerats: get('Comptes remunerats'),
      inversions: get('Inversions'),
      total: {
        current: Number(viewStats.current ?? 0) || 0,
        change: viewStats.changeVsPrev,
        pct: viewStats.changeVsPrevPct,
      },
    };
  })();

  const patrimonyForMilestones =
    viewStats.currentTotalWealth -
    (viewStats.hasTravel && viewStats.travel
      ? (viewStats.travel.current ?? 0) - (viewStats.travel.ownCurrent ?? 0)
      : 0);

  return (
    <div className="min-h-screen min-h-dvh flex flex-col sidebar-offset" style={{ '--sidebar-w': `${sidebarWidth}px` }}>
      <MobilePullRefresh
        onRefresh={refresh}
        disabled={pullRefreshDisabled}
        loading={pullRefreshLoading}
      />

      <DashboardHeader
        t={t}
        onOpenDrawer={openDrawer}
        effectiveProfiles={effectiveProfiles}
        effectiveProfile={effectiveProfile}
      />

      {demo ? <DemoBanner t={t} names={DEMO_FINANCE_CONFIG.profileLabels[PROFILE_PRIMARY_ID]} onExit={stopDemo} /> : null}

      {selectedMonthLabel ? (
        <MonthViewBanner
          label={t.monthViewActive(selectedMonthLabel)}
          clearLabel={t.monthViewClear}
          onClear={clearSelectedMonth}
        />
      ) : null}

      {needsGoogleReauth ? (
        <div className="mx-3 sm:mx-6 lg:mx-10 -mb-1 sm:-mb-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3">
            <p className="text-sm text-text-secondary">{t.googleReauthRequired}</p>
            <button
              type="button"
              onClick={() => reconnectGoogle(PROFILE_EMAILS[profile])}
              className="shrink-0 text-sm font-medium text-warning hover:text-warning/90 underline underline-offset-2 active:opacity-80"
            >
              {t.googleReauthButton}
            </button>
          </div>
        </div>
      ) : null}

      {activeSection === 'trades' ? (
        <main className="mx-auto px-3 sm:px-6 lg:px-10 py-4 sm:py-6 flex-1 w-full">
          <Suspense fallback={<div className="glass-card h-40 skeleton-shimmer" />}>
            <TradesPage tradesState={tradesState} onBack={closeTrades} />
          </Suspense>
        </main>
      ) : (
      <main
        className={`mx-auto px-3 sm:px-6 lg:px-10 py-4 sm:py-6 space-y-4 sm:space-y-6 touch-pan-y flex-1 pb-2 w-full transition-opacity duration-300 ${
          isRefreshing ? 'opacity-[0.92]' : 'opacity-100'
        }`}
        aria-busy={isRefreshing || undefined}
      >
        <section className={`grid gap-3 sm:gap-4 ${kpiGridCols}`}>
          {isCategoryGroupedProfile && groupedKpis ? (
            <>
              <KpiCard
                title="Comptes corrents"
                value={formatMoney(groupedKpis.corrents.current)}
                privacyPct={groupedKpis.corrents.pct}
                subtitle={
                  groupedKpis.corrents.change != null
                    ? t.kpiVsPrevMonth(formatChangeAbs(groupedKpis.corrents.change))
                    : null
                }
                trend={groupedKpis.corrents.change != null ? groupedKpis.corrents.change : 0}
                icon="🏦"
              />
              <KpiCard
                title="Comptes remunerats"
                value={formatMoney(groupedKpis.remunerats.current)}
                privacyPct={groupedKpis.remunerats.pct}
                subtitle={
                  groupedKpis.remunerats.change != null
                    ? t.kpiVsPrevMonth(formatChangeAbs(groupedKpis.remunerats.change))
                    : null
                }
                trend={groupedKpis.remunerats.change != null ? groupedKpis.remunerats.change : 0}
                icon="💵"
              />
              <KpiCard
                title="Inversions"
                value={formatMoney(groupedKpis.inversions.current)}
                privacyPct={groupedKpis.inversions.pct}
                subtitle={
                  groupedKpis.inversions.change != null
                    ? t.kpiVsPrevMonth(formatChangeAbs(groupedKpis.inversions.change))
                    : null
                }
                trend={groupedKpis.inversions.change != null ? groupedKpis.inversions.change : 0}
                icon="📈"
              />
              <KpiCard
                title={t.kpiTotalWealth ?? 'Patrimoni total'}
                value={formatMoney(groupedKpis.total.current)}
                privacyPct={groupedKpis.total.pct}
                subtitle={
                  groupedKpis.total.change != null
                    ? t.kpiVsPrevMonth(formatChangeAbs(groupedKpis.total.change))
                    : null
                }
                trend={groupedKpis.total.change != null ? groupedKpis.total.change : 0}
                icon="💰"
              />
            </>
          ) : (
            <>
              {profileFeatures.showCurrentMonthKpi && (
                <KpiCard
                  className={kpiCount === 3 ? 'col-span-2' : ''}
                  title={t.kpiCurrentMonth}
                  value={formatChange(monthDelta)}
                  privacyPct={monthDeltaPct}
                  trend={monthDelta != null ? monthDelta : 0}
                  icon="🗓️"
                />
              )}
              <KpiCard
                title={t.kpiMoneyAndInvestments}
                value={formatMoney(entityChange ? entityChange.current : viewStats.current)}
                privacyPct={liquidPct}
                subtitle={
                  liquidDelta != null
                    ? t.kpiVsPrevMonth(formatChangeAbs(liquidDelta))
                    : null
                }
                trend={liquidDelta != null ? liquidDelta : 0}
                icon="📈"
              />
              {viewStats.hasHousing && profileFeatures.showPatrimonyKpi && (
                <KpiCard
                  title={t.kpiTotalWealth}
                  value={formatMoney(
                    viewStats.currentTotalWealth -
                      (viewStats.hasTravel && viewStats.travel
                        ? (viewStats.travel.current ?? 0) - (viewStats.travel.ownCurrent ?? 0)
                        : 0),
                  )}
                  subtitle={
                    viewStats.patrimonyKpiChangeVsPrev != null
                      ? t.kpiVsPrevMonth(formatChangeAbs(viewStats.patrimonyKpiChangeVsPrev))
                      : null
                  }
                  privacyPct={viewStats.patrimonyKpiChangeVsPrevPct}
                  trend={
                    viewStats.patrimonyKpiChangeVsPrev != null ? viewStats.patrimonyKpiChangeVsPrev : 0
                  }
                  icon="🏠"
                />
              )}
              {tradesEnabled && (
                <KpiCard
                  className={(kpiCount + (cash ? 0 : -1)) % 2 === 0 ? 'col-span-2' : ''}
                  title={t.kpiTrading}
                  value={formatChange(tradingMonth.thisMonth)}
                  privacyPct={tradingMonth.pct}
                  subtitle={
                    tradesState.loading
                      ? t.loading
                      : t.kpiVsPrevMonth(formatChangeAbs(tradingMonth.change))
                  }
                  trend={tradingMonth.change}
                  icon={
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); openTradeForm(); }}
                      onKeyDown={(e) => e.stopPropagation()}
                      aria-label={t.kpiTradingAdd}
                      title={t.kpiTradingAdd}
                      className="relative h-full w-full rounded-lg active:scale-[0.92] transition"
                    >
                      <img src={tradeRepublicLogo} alt="" className="h-full w-full rounded-lg" />
                      <span aria-hidden className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-slate-950 ring-2 ring-[#0b1018]">
                        <svg className="h-2.5 w-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={4} strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                      </span>
                    </button>
                  }
                  onClick={openTrades}
                />
              )}
              {cash && (
                <KpiCard
                  className={kpiCount % 2 === 1 && !tradesEnabled ? 'col-span-2' : ''}
                  title={t.kpiAvailableCash}
                  value={formatMoney(cash.current)}
                  privacyPct={cash.pct}
                  subtitle={cash.change != null ? t.kpiVsPrevMonth(formatChangeAbs(cash.change)) : null}
                  trend={cash.change ?? 0}
                  icon="💶"
                />
              )}
            </>
          )}
        </section>

        {!isCategoryGroupedProfile && viewStats.hasTravel && viewStats.travel && profileFeatures.showTravelKpi && (
            <KpiCard
              title={t.travelTitle}
              value={formatMoney(viewStats.travel.current ?? 0)}
              privacyPct={travelPct}
              trend={travelDelta != null ? travelDelta : 0}
              icon={demo ? "🐾" : "👥"}
            >
              <SharedFundAccounts accounts={viewStats.travel.accounts} previousAccounts={viewStats.travel.previousAccounts} />
            </KpiCard>
          )}



        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-stretch">
          {viewStats.assetClassDistribution?.length > 0 ? (
            <div className="min-w-0 h-full">
              <DistributionChart
                distribution={viewStats.assetClassDistribution}
                title={t.assetClassTitle}
                privacyToggle
                selectedEntities={selectedAssetClasses}
                onSelectEntity={handleDistributionEntitySelect}
                entityEvolution={viewStats.assetClassEvolution}
                distributionSparklineExtras={{}}
                hasHousing={viewStats.hasHousing && profileFeatures.showHousingSection}
                onShowHousingChange={handleShowHousingChange}
                colorOverrides={effectiveProfile === PROFILE_SECONDARY_ID ? SECONDARY_DISTRIBUTION_COLORS : undefined}
              />
            </div>
          ) : null}
          {profileFeatures.showPatterns && profileFeatures.showMilestones ? (
            <div className="min-w-0 h-full">
              <MilestonesCard
                liquidCurrent={viewStats.current}
                patrimonyCurrent={patrimonyForMilestones}
                showWealthGoals={effectiveProfile === PROFILE_PRIMARY_ID}
                savingsGoal={demo ? null : <SavingsGoal profiles={effectiveProfiles} profile={effectiveProfile} months={stats.months} appJwt={appJwt} accessToken={accessToken} />}
                carGoal={demo ? <DemoCarGoal /> : <CarGoal profiles={effectiveProfiles} profile={effectiveProfile} months={stats.months} appJwt={appJwt} accessToken={accessToken} />}
                sofaGoal={<SofaGoal months={stats.months} />}
              />
            </div>
          ) : null}
          <div
            className={`min-w-0 h-full ${
              viewStats.assetClassDistribution?.length > 0 && !(profileFeatures.showPatterns && profileFeatures.showMilestones) ? '' : 'lg:col-span-2'
            }`}
          >
            <NetWorthChart
              months={assetClassNetWorth?.months ?? viewStats.netWorthMonths}
              totals={
                assetClassNetWorth?.totals
                ?? viewStats.netWorthTotals
                ?? viewStats.netWorthTotalWealth
              }
              title={netWorthChartTitle}
              subtitle={null}
              selectedEntity={
                assetClassNetWorth?.labels?.length
                  ? assetClassNetWorth.labels.join(' · ')
                  : null
              }
              onClearEntity={
                assetClassNetWorth?.labels?.length
                  ? clearAssetClassSelection
                  : undefined
              }
            >
              <YearlyPerformance
                embedded
                yearComparison={profileFeatures.showPatterns ? stats.yearComparison : null}
                heatmap={stats.heatmap}
                selectedMonthKey={selectedMonthKey}
                onSelectMonth={handleHeatmapSelectMonth}
                title={t.patternsTitle}
              />
            </NetWorthChart>
          </div>
        </section>



        {viewStats.hasHousing && profileFeatures.showHousingSection && (
          <MortgageCard housing={viewStats.housing} />
        )}






      </main>
      )}

      <footer className="mx-auto w-full px-3 sm:px-6 lg:px-10 mt-4 pt-4 border-t border-white/[0.06] text-center text-[11px] sm:text-xs text-text-secondary/90 space-y-1.5 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
        {updatedLabel ? (
          <p className="text-text-secondary">
            {t.dataUpdatedAt}{' '}
            <time
              dateTime={
                lastUpdatedAt instanceof Date && !Number.isNaN(lastUpdatedAt.getTime())
                  ? lastUpdatedAt.toISOString()
                  : undefined
              }
            >
              {updatedLabel}
            </time>
          </p>
        ) : null}
        <p className="sm:hidden text-text-secondary/80">{t.pullDownHint}</p>
      </footer>

      {tradeFormOpen && tradesEnabled && (
        <Suspense fallback={null}>
          <TradeFormModal recentAssets={tradeRecentAssets} onSave={tradesState.add} onClose={closeTradeForm} />
        </Suspense>
      )}

      {addMonthOpen && stats && !demo && (
        <Suspense fallback={null}>
          <AddMonthModal
            months={stats.months}
            spreadsheetId={financeConfigSheetIdForProfile(financeConfig, effectiveProfile)}
            appJwt={appJwt}
            apiUrl={API_URL}
            fixedHousingSheetValue={financeConfig.fixedHousingSheetValue}
            fixedHousingSheetEntity={financeConfig.fixedHousingSheetEntity}
            onClose={closeAddMonth}
            onSaved={refresh}
          />
        </Suspense>
      )}

      <SideDrawer
        open={drawerOpen}
        onClose={closeDrawer}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        user={effectiveUser}
        effectiveProfiles={effectiveProfiles}
        effectiveProfile={effectiveProfile}
        onSwitchProfile={switchProfile}
        onLogout={handleLogout}
        t={t}
        onAddMonth={HAS_BACKEND && appJwt && stats && !demo ? openAddMonth : undefined}
        passkey={passkey}
        demo={demo}
        onToggleDemo={demo ? stopDemo : startDemo}
      />
    </div>
  );
}
