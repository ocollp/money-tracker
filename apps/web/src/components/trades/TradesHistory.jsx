import { useState } from 'react';
import { pnlOf, pctOf } from '../../lib/trades.js';
import { usePrivacy } from '../../context/PrivacyContext.jsx';
import { formatEur, formatPctSigned, formatTradeDate, toneOf } from './tradeFormat.js';
import { DASHBOARD_SECTION_CARD, DASHBOARD_SECTION_HEADER, DASHBOARD_SECTION_TITLE } from '../../lib/dashboardSectionStyles.js';

const PAGE = 12;

export default function TradesHistory({ trades, onDelete }) {
  const { hideMoney } = usePrivacy();
  const [showAll, setShowAll] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const visible = showAll ? trades : trades.slice(0, PAGE);
  const blur = hideMoney ? 'privacy-blur' : '';

  const handleDelete = async (t) => {
    if (!window.confirm(`Esborrar l'operació de ${t.asset} (${formatTradeDate(t.closeDate)})?`)) return;
    setBusyId(t.id);
    try {
      await onDelete(t.id);
    } catch (e) {
      window.alert(e.message || 'No s\'ha pogut esborrar');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className={DASHBOARD_SECTION_CARD} id="trades-history">
      <div className={DASHBOARD_SECTION_HEADER}>
        <h3 className={DASHBOARD_SECTION_TITLE}>Historial</h3>
        <span className="text-xs text-text-secondary">{trades.length} operacions</span>
      </div>
      <ul className="divide-y divide-white/[0.06]">
        {visible.map((t) => {
          const pnl = pnlOf(t);
          return (
            <li key={t.id} className="group flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium text-text-primary">
                  <span className="truncate">{t.asset}</span>
                  {t.type ? <span className="shrink-0 rounded-md border border-white/[0.12] bg-white/[0.05] px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-text-secondary">{t.type}</span> : null}
                </p>
                <p className="text-xs text-text-secondary truncate">
                  {formatTradeDate(t.closeDate)}
                  <span className={blur}> · {formatEur(Number(t.invested))} → {formatEur(Number(t.received))}</span>
                  {t.notes ? ` · ${t.notes}` : ''}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className={`text-sm font-semibold tabular-nums ${toneOf(pnl)} ${blur}`}>{formatEur(pnl, { sign: true })}</p>
                <p className={`text-xs tabular-nums ${toneOf(pnl)}`}>{formatPctSigned(pctOf(t))}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(t)}
                disabled={busyId === t.id}
                className="shrink-0 min-h-9 min-w-9 rounded-lg text-text-secondary/50 hover:text-negative hover:bg-white/[0.05] sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition disabled:opacity-30"
                aria-label={`Esborrar ${t.asset}`}
              >
                <svg className="w-4 h-4 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4h6v3" /></svg>
              </button>
            </li>
          );
        })}
      </ul>
      {trades.length > PAGE ? (
        <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-2 self-center text-xs text-text-secondary hover:text-text-primary py-2">
          {showAll ? 'Mostrar menys' : `Veure totes (${trades.length})`}
        </button>
      ) : null}
    </section>
  );
}
