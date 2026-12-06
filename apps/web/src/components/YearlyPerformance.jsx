import { useMemo, memo } from 'react';
import { useI18n } from '../i18n/I18nContext.jsx';
import { usePrivacy } from '../context/PrivacyContext.jsx';
import { formatMoney, formatChange, formatPercent } from '../utils/formatters';
import { computeHeatmapScaleMax, heatmapCellBackground } from '../lib/heatmapCellStyle.js';
import { DASHBOARD_SECTION_CARD, DASHBOARD_SECTION_TITLE } from '../lib/dashboardSectionStyles.js';

function MonthCell({ cell, label, scaleMax, selected, hideMoney, onSelect, t }) {
  if (!cell) return <div aria-hidden className="min-h-12 rounded-lg" style={heatmapCellBackground(null, scaleMax)} />;
  const name = cell.fullMonth || cell.month;
  const pct = Number.isFinite(cell.pct) ? formatPercent(Math.abs(cell.pct)) : null;
  return (
    <button
      type="button"
      onClick={() => onSelect?.(cell)}
      aria-pressed={selected}
      aria-label={selected ? t.heatmapMonthSelected(name) : t.heatmapMonthSelect(name)}
      style={heatmapCellBackground(cell.value, scaleMax)}
      className={`flex min-h-12 min-w-0 flex-col items-center justify-center rounded-lg px-0.5 py-1.5 tabular-nums leading-tight touch-manipulation transition active:scale-95 ${selected ? 'ring-2 ring-white/70' : ''}`}
    >
      <span className="max-w-full truncate text-[10px] sm:text-[11px] font-medium text-text-primary/75">{label}</span>
      <span className="text-[11px] sm:text-xs font-bold text-text-primary">{hideMoney ? pct : formatChange(cell.value)}</span>
    </button>
  );
}

function YearlyPerformance({ yearComparison, heatmap, selectedMonthKey, onSelectMonth, title, embedded = false }) {
  const { t } = useI18n();
  const { hideMoney } = usePrivacy();
  const cells = useMemo(() => (Array.isArray(heatmap) ? heatmap : []), [heatmap]);
  const scaleMax = useMemo(() => computeHeatmapScaleMax(cells), [cells]);

  const years = useMemo(() => {
    const byYear = new Map((yearComparison || []).map(y => [y.year, y]));
    const list = [...new Set([...cells.map(c => c.year), ...byYear.keys()])].sort((a, b) => b - a);
    return list.map(year => {
      const months = cells.filter(c => c.year === year);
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

  const totalUp = cells.filter(c => c.value > 0).length;
  const totalDown = cells.filter(c => c.value < 0).length;
  if (!years.length) return null;

  return (
    <div className={embedded ? 'mt-5 border-t border-white/[0.06] pt-4' : DASHBOARD_SECTION_CARD}>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        {embedded ? <h4 className="text-sm sm:text-base font-semibold text-text-primary">{title}</h4> : <h3 className={DASHBOARD_SECTION_TITLE}>{title}</h3>}
        <span className="text-xs font-medium tabular-nums">
          <span className="text-positive">↑ {totalUp}</span>
          {totalDown > 0 && <span className="ml-2 text-negative">↓ {totalDown}</span>}
        </span>
      </div>

      <div className="divide-y divide-white/[0.06]">
        {years.map((y, index) => {
          const positive = y.total >= 0;
          const prevPatrimony = years[index + 1]?.patrimony;
          const yoy = y.patrimony != null && prevPatrimony ? ((y.patrimony - prevPatrimony) / Math.abs(prevPatrimony)) * 100 : null;
          return (
            <section key={y.year} aria-label={String(y.year)}>
              <div className="w-full py-3 sm:py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="flex items-center gap-1.5 text-lg font-bold tabular-nums leading-tight">{y.year}</span>
                    <span className="text-xs font-medium tabular-nums">
                      {!hideMoney && <span className={`mr-2 ${positive ? 'text-positive' : 'text-negative'}`}>{formatChange(y.total)}</span>}
                      {yoy != null && <span className={`mr-2 ${yoy >= 0 ? 'text-positive' : 'text-negative'}`} title="Respecte a l'any passat">{yoy >= 0 ? '+' : '−'}{formatPercent(Math.abs(yoy))} vs {years[index + 1].year}</span>}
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
              </div>
              {y.months.length > 0 && (
                <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 pb-4">
                  {Array.from({ length: 12 }, (_, monthIdx) => {
                    const cell = y.months.find(c => c.monthIdx === monthIdx);
                    return (
                      <MonthCell
                        key={monthIdx}
                        cell={cell}
                        label={(t.monthsLong ?? t.monthsShort)[monthIdx]}
                        scaleMax={scaleMax}
                        selected={cell?.key != null && cell.key === selectedMonthKey}
                        hideMoney={hideMoney}
                        onSelect={onSelectMonth}
                        t={t}
                      />
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export default memo(YearlyPerformance);
