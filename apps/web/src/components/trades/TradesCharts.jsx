import { useMemo, useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { groupByPeriod, resultByAsset } from '../../lib/trades.js';
import { usePrivacy } from '../../context/PrivacyContext.jsx';
import { CHART, formatEur, formatPctSigned, toneOf } from './tradeFormat.js';
import { DASHBOARD_SECTION_CARD, DASHBOARD_SECTION_HEADER, DASHBOARD_SECTION_TITLE } from '../../lib/dashboardSectionStyles.js';

const PERIODS = [
  { id: 'week', label: 'Setmana' },
  { id: 'month', label: 'Mes' },
];

const axisProps = { tick: { fill: CHART.axis, fontSize: 11 }, axisLine: false, tickLine: false };
const compactEur = (v) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`);

// Rounded data-end only: the corner away from the zero baseline.
function SignedBar({ x, y, width, height, fill, payload }) {
  if (!height || !width) return null;
  const top = Math.min(y, y + height);
  const h = Math.abs(height);
  const r = Math.min(4, h, width / 2);
  const up = (payload?.pnl ?? 0) >= 0;
  const d = up
    ? `M${x},${top + h} V${top + r} Q${x},${top} ${x + r},${top} H${x + width - r} Q${x + width},${top} ${x + width},${top + r} V${top + h} Z`
    : `M${x},${top} V${top + h - r} Q${x},${top + h} ${x + r},${top + h} H${x + width - r} Q${x + width},${top + h} ${x + width},${top + h - r} V${top} Z`;
  return <path d={d} fill={fill} />;
}

function PeriodTooltip({ active, payload, hideMoney }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div style={CHART.tooltip} className="px-3 py-2 space-y-0.5">
      <p className="text-text-secondary">{p.label}</p>
      <p className={`font-semibold tabular-nums ${toneOf(p.pnl)}`}>
        {hideMoney ? formatPctSigned(p.pct) : `${formatEur(p.pnl, { sign: true })}${p.pct != null ? ` (${formatPctSigned(p.pct)})` : ''}`}
      </p>
      <p className="text-text-secondary">{p.count} {p.count === 1 ? 'operació' : 'operacions'}</p>
      {!hideMoney ? <p className="text-text-secondary">Acumulat: {formatEur(p.cumulative, { sign: true })}</p> : null}
    </div>
  );
}

export default function TradesCharts({ trades }) {
  const { hideMoney } = usePrivacy();
  const [period, setPeriod] = useState('week');
  const data = useMemo(() => groupByPeriod(trades, period), [trades, period]);
  const assets = useMemo(() => resultByAsset(trades), [trades]);
  const last = data[data.length - 1];

  if (!trades.length) return null;

  const toggle = (
    <div className="glass-segmented shrink-0" role="tablist" aria-label="Agrupar per">
      {PERIODS.map((p) => (
        <button
          key={p.id}
          type="button"
          role="tab"
          aria-selected={period === p.id}
          onClick={() => setPeriod(p.id)}
          className={`glass-segmented-item px-3 py-1 text-xs font-medium ${period === p.id ? 'glass-segmented-item-active' : ''}`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
      <section className={DASHBOARD_SECTION_CARD}>
        <div className={DASHBOARD_SECTION_HEADER}>
          <div className="min-w-0">
            <h3 className={DASHBOARD_SECTION_TITLE}>Resultat per {period === 'week' ? 'setmana' : 'mes'}</h3>
            <p className="text-xs text-text-secondary">Guany o pèrdua de les operacions tancades en cada període</p>
          </div>
          {toggle}
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="20%">
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={16} />
              <YAxis {...axisProps} width={44} tickFormatter={hideMoney ? () => '' : compactEur} />
              <ReferenceLine y={0} stroke="rgba(255,255,255,0.25)" />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<PeriodTooltip hideMoney={hideMoney} />} />
              <Bar dataKey="pnl" maxBarSize={24} shape={<SignedBar />} isAnimationActive={false}>
                {data.map((d) => <Cell key={d.key} fill={d.pnl >= 0 ? CHART.gain : CHART.loss} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className={DASHBOARD_SECTION_CARD}>
        <div className={DASHBOARD_SECTION_HEADER}>
          <div className="min-w-0">
            <h3 className={DASHBOARD_SECTION_TITLE}>Guany acumulat</h3>
            <p className="text-xs text-text-secondary">Suma de tots els resultats fins a cada {period === 'week' ? 'setmana' : 'mes'}</p>
          </div>
          {last && !hideMoney ? (
            <span className={`text-base sm:text-lg font-semibold tabular-nums ${toneOf(last.cumulative)}`}>{formatEur(last.cumulative, { sign: true, whole: true })}</span>
          ) : null}
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="tradesCum" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART.line} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={CHART.line} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={16} />
              <YAxis {...axisProps} width={44} tickFormatter={hideMoney ? () => '' : compactEur} />
              <ReferenceLine y={0} stroke="rgba(255,255,255,0.25)" />
              <Tooltip cursor={{ stroke: 'rgba(255,255,255,0.25)' }} content={<PeriodTooltip hideMoney={hideMoney} />} />
              <Area
                type="monotone" dataKey="cumulative" stroke={CHART.line} strokeWidth={2} fill="url(#tradesCum)"
                dot={false} activeDot={{ r: 5, stroke: '#0c1018', strokeWidth: 2, fill: CHART.line }} isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className={`${DASHBOARD_SECTION_CARD} lg:col-span-2`}>
        <div className={DASHBOARD_SECTION_HEADER}>
          <div className="min-w-0">
            <h3 className={DASHBOARD_SECTION_TITLE}>Resultat per actiu</h3>
            <p className="text-xs text-text-secondary">Què t&apos;ha funcionat millor (total de totes les operacions)</p>
          </div>
        </div>
        <ul className="space-y-2.5">
          {assets.map((a) => {
            const max = Math.max(...assets.map((x) => Math.abs(x.pnl)), 1);
            const w = `${(Math.abs(a.pnl) / max) * 50}%`;
            return (
              <li key={a.asset} className="grid grid-cols-[minmax(0,7rem)_1fr_auto] sm:grid-cols-[10rem_1fr_7rem] items-center gap-3 text-sm">
                <span className="truncate text-text-primary">{a.asset} <span className="text-text-secondary text-xs">· {a.count}</span></span>
                <div className="relative h-3" aria-hidden>
                  <div className="absolute inset-y-0 left-1/2 w-px bg-white/15" />
                  <div
                    className="absolute inset-y-0 rounded-[4px]"
                    style={a.pnl >= 0
                      ? { left: '50%', width: w, background: CHART.gain, borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }
                      : { right: '50%', width: w, background: CHART.loss, borderTopRightRadius: 0, borderBottomRightRadius: 0 }}
                  />
                </div>
                <span className={`text-right tabular-nums font-medium ${toneOf(a.pnl)} ${hideMoney ? 'privacy-blur' : ''}`}>{formatEur(a.pnl, { sign: true })}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
