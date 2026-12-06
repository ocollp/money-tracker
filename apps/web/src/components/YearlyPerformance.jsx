import { useMemo, useState, memo } from 'react';
import { useI18n } from '../i18n/I18nContext.jsx';
import { usePrivacy } from '../context/PrivacyContext.jsx';
import { formatMoney, formatChange } from '../utils/formatters';
import { computeHeatmapScaleMax } from '../lib/heatmapCellStyle.js';
import { DASHBOARD_SECTION_CARD, DASHBOARD_SECTION_TITLE } from '../lib/dashboardSectionStyles.js';

const Chevron = ({ open }) => (
  <svg className={`h-4 w-4 text-text-secondary transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clipRule="evenodd" />
  </svg>
);

function MonthRow({ cell, label, scaleMax, selected, hideMoney, onSelect, t }) {
  const positive = cell.value >= 0;
  const width = Math.max(4, Math.min(1, Math.abs(cell.value) / (scaleMax || 1)) * 100);
  const name = cell.fullMonth || cell.month;
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect?.(cell)}
        aria-pressed={selected}
        aria-label={selected ? t.heatmapMonthSelected(name) : t.heatmapMonthSelect(name)}
        className={`grid w-full grid-cols-[4.75rem_1fr_5.5rem] items-center gap-2 rounded-md px-1.5 py-1.5 text-left touch-manipulation transition-colors ${selected ? 'bg-brand/10 ring-1 ring-brand/40' : 'hover:bg-white/[0.04] active:bg-white/[0.06]'}`}
      >
        <span className="text-xs text-text-secondary">{label}</span>
        <span className="flex h-2.5 items-stretch">
          <span className="flex flex-1 justify-end">{!positive && <span className="rounded-l-sm bg-negative/80" style={{ width: `${width}%` }} />}</span>
          <span className="w-px bg-white/20" />
          <span className="flex flex-1">{positive && <span className="rounded-r-sm bg-positive/80" style={{ width: `${width}%` }} />}</span>
        </span>
        <span className={`text-right text-xs font-medium tabular-nums ${positive ? 'text-positive' : 'text-negative'}`}>
          {hideMoney ? `${positive ? '+' : '−'}${Math.abs(cell.pct).toFixed(1)}%` : formatChange(cell.value)}
        </span>
      </button>
    </li>
  );
}

function YearlyPerformance({ yearComparison, heatmap, selectedMonthKey, onSelectMonth, title }) {
  const { t } = useI18n();
  const { hideMoney } = usePrivacy();
  const [toggled, setToggled] = useState(() => new Set());
  const cells = useMemo(() => (Array.isArray(heatmap) ? heatmap : []), [heatmap]);
  const scaleMax = useMemo(() => computeHeatmapScaleMax(cells), [cells]);

  const years = useMemo(() => {
    const byYear = new Map((yearComparison || []).map(y => [y.year, y]));
    const list = [...new Set([...cells.map(c => c.year), ...byYear.keys()])].sort((a, b) => b - a);
    return list.map(year => {
      const months = cells.filter(c => c.year === year).sort((a, b) => b.monthIdx - a.monthIdx);
      const summary = byYear.get(year);
      return {
        year,
        months,
        total: months.reduce((sum, c) => sum + c.value, 0),
        up: months.filter(c => c.value > 0).length,
        down: months.filter(c => c.value < 0).length,
        patrimony: summary?.patrimony ?? null,
        patrimonyMonth: summary?.patrimonyMonth,
      };
    });
  }, [cells, yearComparison]);

  const maxPatrimony = Math.max(0, ...years.map(y => y.patrimony ?? 0));
  const totalUp = cells.filter(c => c.value > 0).length;
  const totalDown = cells.filter(c => c.value < 0).length;
  if (!years.length) return null;

  const toggle = year => setToggled(prev => {
    const next = new Set(prev);
    if (next.has(year)) next.delete(year); else next.add(year);
    return next;
  });

  return (
    <div className={DASHBOARD_SECTION_CARD}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className={DASHBOARD_SECTION_TITLE}>{title}</h3>
        <span className="text-xs font-medium tabular-nums">
          <span className="text-positive">↑ {totalUp}</span>
          {totalDown > 0 && <span className="ml-2 text-negative">↓ {totalDown}</span>}
        </span>
      </div>

      <div className="space-y-2.5">
        {years.map((y, index) => {
          const open = index === 0 ? !toggled.has(y.year) : toggled.has(y.year);
          const positive = y.total >= 0;
          return (
            <section key={y.year} aria-label={String(y.year)} className="rounded-xl border border-white/[0.08] bg-white/[0.03]">
              <button type="button" onClick={() => toggle(y.year)} aria-expanded={open} className="w-full p-3 sm:p-4 text-left touch-manipulation">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="flex items-center gap-1.5 text-lg font-bold tabular-nums leading-tight">{y.year}<Chevron open={open} /></span>
                    <span className="text-xs font-medium tabular-nums">
                      {!hideMoney && <span className={`mr-2 ${positive ? 'text-positive' : 'text-negative'}`}>{formatChange(y.total)}</span>}
                      <span className="text-positive">↑ {y.up}</span>
                      {y.down > 0 && <span className="ml-1.5 text-negative">↓ {y.down}</span>}
                    </span>
                  </div>
                  {y.patrimony != null && (
                    <div className="shrink-0 text-right" title={y.patrimonyMonth}>
                      <span className="block text-base sm:text-lg font-semibold tabular-nums leading-tight">{hideMoney ? '••••' : formatMoney(y.patrimony)}</span>
                    </div>
                  )}
                </div>
                {y.patrimony != null && (
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-brand/70" style={{ width: `${maxPatrimony > 0 ? Math.max(2, (Math.max(0, y.patrimony) / maxPatrimony) * 100) : 0}%` }} />
                  </div>
                )}
              </button>
              {open && y.months.length > 0 && (
                <ul className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-0.5 border-t border-white/[0.06] px-1.5 py-2 sm:px-2.5">
                  {y.months.map(cell => (
                    <MonthRow
                      key={cell.key ?? `${cell.year}-${cell.monthIdx}`}
                      cell={cell}
                      label={(t.monthsLong ?? t.monthsShort)[cell.monthIdx]}
                      scaleMax={scaleMax}
                      selected={cell.key != null && cell.key === selectedMonthKey}
                      hideMoney={hideMoney}
                      onSelect={onSelectMonth}
                      t={t}
                    />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export default memo(YearlyPerformance);
