import { useCallback, useMemo, useRef, useState } from 'react';
import { tradesSummary } from '../../lib/trades.js';
import { downloadTradesExcel } from '../../lib/tradesExcel.js';
import { usePrivacy } from '../../context/PrivacyContext.jsx';
import tradeRepublicLogo from '../../assets/logos/trade-republic.png';
import TradesCharts from './TradesCharts.jsx';
import TradesHistory from './TradesHistory.jsx';
import { formatEur, formatPctSigned, toneOf } from './tradeFormat.js';

function Stat({ label, value, tone, hint, blur }) {
  return (
    <div className="glass-card p-3 sm:p-5 min-w-0">
      <p className="text-text-secondary text-sm font-medium leading-snug break-words">{label}</p>
      <p className={`mt-1.5 sm:mt-3 text-lg sm:text-2xl font-bold tracking-tight tabular-nums truncate ${tone ?? 'text-text-primary'} ${blur ? 'privacy-blur' : ''}`}>{value}</p>
      {hint ? <p className="mt-0.5 sm:mt-1.5 text-xs text-text-secondary leading-snug break-words">{hint}</p> : null}
    </div>
  );
}

const ICON = 'w-5 h-5 shrink-0';
const PlusIcon = () => <svg className={ICON} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>;
const DownloadIcon = () => <svg className={ICON} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" /></svg>;

const BackIcon = () => <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>;

/** Full trading view, opened from the Trading card on the dashboard. Data comes from App (useTrades). */
export default function TradesPage({ tradesState, onBack, onAddTrade }) {
  const { hideMoney } = usePrivacy();
  const { trades, loading, error, reload, remove } = tradesState;
  const [exporting, setExporting] = useState(false);
  const summary = useMemo(() => tradesSummary(trades), [trades]);

  const exportExcel = useCallback(async () => {
    setExporting(true);
    try {
      await downloadTradesExcel(trades, `trades-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } finally {
      setExporting(false);
    }
  }, [trades]);

  // Swipe right (like going back in an iPhone app) returns to Finances personals. Charts keep their own touch.
  const touchStart = useRef(null);
  const onTouchStart = (e) => {
    const t = e.touches[0];
    touchStart.current = e.target.closest?.('.recharts-wrapper') ? null : { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = Math.abs(t.clientY - start.y);
    if (dx > 80 && dy < dx * 0.5) onBack();
  };

  const btn = 'glass-btn flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-text-primary active:scale-[0.97] disabled:opacity-40';

  return (
    <div className="space-y-4 sm:space-y-6" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <button type="button" onClick={onBack} className="-ml-1 inline-flex items-center gap-1 rounded-lg px-1 py-1 text-sm text-text-secondary hover:text-text-primary">
        <BackIcon />Finances personals
      </button>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg sm:text-2xl font-bold tracking-tight"><img src={tradeRepublicLogo} alt="" className="h-6 w-6 sm:h-8 sm:w-8 rounded-md sm:rounded-lg" />Trading</h2>
          <p className="text-sm text-text-secondary">Operacions tancades i el que has guanyat amb cada una.</p>
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2">
          <button type="button" onClick={onAddTrade} className={`${btn} !bg-brand/90 hover:!bg-brand !text-slate-950 !border-transparent font-semibold`}>
            <PlusIcon /><span>Nova operació</span>
          </button>
          <button type="button" onClick={exportExcel} disabled={!trades.length || exporting} className={btn}>
            <DownloadIcon /><span>Excel</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-negative/30 bg-negative/10 px-4 py-3 text-sm text-text-secondary flex items-center justify-between gap-3">
          <span>No s&apos;han pogut carregar els trades: {error}</span>
          <button type="button" onClick={reload} className="text-text-primary underline shrink-0">Tornar-ho a provar</button>
        </div>
      ) : null}

      {loading ? (
        <div className="glass-card h-40 skeleton-shimmer" />
      ) : trades.length === 0 ? (
        <div className="glass-card p-8 text-center space-y-3">
          <p className="text-3xl">📈</p>
          <p className="font-medium">Encara no hi ha cap operació</p>
          <p className="text-sm text-text-secondary">Quan tanquis un long, un short o vengues una acció, apunta-ho amb «Nova operació».</p>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Stat label="Aquesta setmana" value={formatEur(summary.thisWeek, { sign: true, whole: true })} tone={toneOf(summary.thisWeek)} blur={hideMoney} />
            <Stat label="Aquest mes" value={formatEur(summary.thisMonth, { sign: true, whole: true })} tone={toneOf(summary.thisMonth)} blur={hideMoney} />
            <Stat
              label="Total"
              value={formatEur(summary.total, { sign: true, whole: true })}
              tone={toneOf(summary.total)}
              hint={`${formatPctSigned(summary.totalPct)} sobre l'invertit`}
              blur={hideMoney}
            />
            <Stat label="Guanyadores" value={`${summary.winRate}%`} hint={`de ${summary.count} operacions`} />
          </section>
          <TradesCharts trades={trades} />
          <TradesHistory trades={trades} onDelete={remove} />
        </>
      )}
    </div>
  );
}
