import { useCallback, useMemo, useState } from 'react';
import { useTrades } from '../../hooks/useTrades.js';
import { tradesSummary } from '../../lib/trades.js';
import { downloadTradesExcel } from '../../lib/tradesExcel.js';
import { usePrivacy } from '../../context/PrivacyContext.jsx';
import TradeFormModal from './TradeFormModal.jsx';
import TradesCharts from './TradesCharts.jsx';
import TradesHistory from './TradesHistory.jsx';
import { formatEur, formatPctSigned, toneOf } from './tradeFormat.js';

function Stat({ label, value, tone, hint, blur }) {
  return (
    <div className="glass-card p-3 sm:p-5 min-w-0">
      <p className="text-xs text-text-secondary truncate">{label}</p>
      <p className={`mt-1 text-xl sm:text-2xl font-bold tabular-nums truncate ${tone ?? 'text-text-primary'} ${blur ? 'privacy-blur' : ''}`}>{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-text-secondary truncate">{hint}</p> : null}
    </div>
  );
}

const ICON = 'w-5 h-5 shrink-0';
const PlusIcon = () => <svg className={ICON} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>;
const DownloadIcon = () => <svg className={ICON} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" /></svg>;
const SheetIcon = () => <svg className={ICON} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"><path d="M4 5a1 1 0 011-1h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 10h16M4 15h16M10 10v10" /></svg>;

export default function TradesPage({ demo, appJwt, apiUrl, spreadsheetId }) {
  const { hideMoney } = usePrivacy();
  const { trades, loading, error, reload, add, remove } = useTrades({ demo, appJwt, apiUrl, spreadsheetId });
  const [formOpen, setFormOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const summary = useMemo(() => tradesSummary(trades), [trades]);
  const knownAssets = useMemo(() => [...new Set(trades.map((t) => t.asset))].sort(), [trades]);

  const exportExcel = useCallback(async () => {
    setExporting(true);
    try {
      await downloadTradesExcel(trades, `trades-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } finally {
      setExporting(false);
    }
  }, [trades]);

  const btn = 'glass-btn flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-text-primary active:scale-[0.97] disabled:opacity-40';

  if (!demo && !spreadsheetId) {
    return (
      <div className="glass-card p-6 max-w-lg space-y-3">
        <h2 className="text-lg font-semibold">Connecta el full de Trades</h2>
        <p className="text-sm text-text-secondary">
          Crea un Google Sheet buit (només per als trades, separat del de finances) i posa el seu ID a
          <code className="mx-1 rounded bg-white/10 px-1.5 py-0.5 text-xs">VITE_TRADES_SPREADSHEET_ID</code>
          al fitxer <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">.env</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Trades</h2>
          <p className="text-sm text-text-secondary">Operacions tancades i el que has guanyat amb cada una.</p>
        </div>
        <div className="grid grid-cols-3 sm:flex gap-2">
          <button type="button" onClick={() => setFormOpen(true)} className={`${btn} !bg-brand/90 hover:!bg-brand !text-slate-950 !border-transparent font-semibold`}>
            <PlusIcon /><span className="hidden min-[380px]:inline sm:hidden">Nova</span><span className="hidden sm:inline">Nova operació</span>
          </button>
          <button type="button" onClick={exportExcel} disabled={!trades.length || exporting} className={btn}>
            <DownloadIcon /><span className="hidden min-[380px]:inline">Excel</span>
          </button>
          {spreadsheetId && !demo ? (
            <a href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`} target="_blank" rel="noreferrer" className={btn}>
              <SheetIcon /><span className="hidden min-[380px]:inline">Full</span>
            </a>
          ) : (
            <button type="button" disabled className={btn} title="Disponible amb el full real"><SheetIcon /><span className="hidden min-[380px]:inline">Full</span></button>
          )}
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
            <Stat label="Aquesta setmana" value={formatEur(summary.thisWeek, { sign: true })} tone={toneOf(summary.thisWeek)} blur={hideMoney} />
            <Stat label="Aquest mes" value={formatEur(summary.thisMonth, { sign: true })} tone={toneOf(summary.thisMonth)} blur={hideMoney} />
            <Stat
              label="Total"
              value={formatEur(summary.total, { sign: true })}
              tone={toneOf(summary.total)}
              hint={`${formatPctSigned(summary.totalPct)} sobre el que has invertit`}
              blur={hideMoney}
            />
            <Stat label="Operacions guanyadores" value={`${summary.winRate}%`} hint={`${summary.count} operacions en total`} />
          </section>
          <TradesCharts trades={trades} />
          <TradesHistory trades={trades} onDelete={remove} />
        </>
      )}

      {formOpen ? <TradeFormModal knownAssets={knownAssets} onSave={add} onClose={() => setFormOpen(false)} /> : null}
    </div>
  );
}
