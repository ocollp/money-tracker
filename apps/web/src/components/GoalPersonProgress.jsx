import { usePrivacy } from '../context/PrivacyContext.jsx';
import { formatMoney, formatPercent } from '../utils/formatters.js';

// One person's progress in a goal, in the same format as the other goals.
export default function GoalPersonProgress({ owner, emoji, current, target, targetLabel, emptyText, children }) {
  const { hideMoney } = usePrivacy();
  const known = current != null && target > 0;
  const pct = known ? Math.min(100, Math.max(0, current / target * 100)) : 0;
  const done = known && current >= target;
  return (
    <div className="space-y-2 text-sm border-t border-white/[0.06] pt-4 mt-4 first:border-t-0 first:pt-0 first:mt-0 sm:border-t-0 sm:pt-0 sm:mt-0">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 font-medium text-text-secondary"><span aria-hidden>{emoji}</span>{owner}</p>
        {known && <span className={`font-semibold tabular-nums ${done ? 'text-positive' : 'text-text-primary'}`}>{formatPercent(pct)}</span>}
      </div>
      {!known ? <p className="text-text-secondary">{emptyText}</p> : <>
        {!hideMoney && (
          <p className="text-base font-bold tracking-tight text-text-primary tabular-nums">
            {formatMoney(current)}<span className="text-sm font-medium text-text-secondary"> de {formatMoney(target)}{targetLabel ? ` ${targetLabel}` : ''}</span>
          </p>
        )}
        <div role="progressbar" aria-label={`Progrés ${owner}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div className={`h-full rounded-full ${done ? 'bg-positive' : 'bg-goal'} transition-[width] duration-200 motion-reduce:transition-none`} style={{ width: `${pct}%` }} />
        </div>
        {!done && children}
      </>}
    </div>
  );
}
