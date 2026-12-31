import { usePrivacy } from '../context/PrivacyContext.jsx';
import { sharedGoalSavings } from '../lib/sharedGoal.js';
import { getGoals } from '../lib/privateConfig.js';
import { buildMilestoneProgress } from '../lib/milestones.js';
import { formatMoney, formatPercent } from '../utils/formatters.js';

export default function SharedGoal({ months }) {
  const { hideMoney } = usePrivacy();
  const goal = getGoals().shared;
  if (!goal?.target) return null;
  const saved = sharedGoalSavings(months?.at(-1), goal.target);
  const { pct, achieved } = buildMilestoneProgress(saved, goal.target);
  const targetLabel = formatMoney(goal.target);
  return (
    <div className="border-t border-white/[0.06] pt-4 space-y-4">
      <h4 className="flex items-center justify-between gap-2.5 text-sm font-medium leading-snug text-text-secondary">
        <span className="flex items-center gap-2.5 min-w-0">
          <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] text-sm">{goal.icon}</span>
          {goal.title}
        </span>
        <span className="text-base font-bold text-text-primary tabular-nums shrink-0">{targetLabel}</span>
      </h4>
      {saved == null ? <p className="text-sm text-text-secondary">Saldo no disponible</p> : (
        <div className="space-y-2 text-sm">
          <div className="flex items-baseline justify-between gap-2">
            {!hideMoney && (
              <p className="text-base font-bold tracking-tight text-text-primary tabular-nums">
                {formatMoney(saved)}<span className="text-sm font-medium text-text-secondary"> de {targetLabel}</span>
              </p>
            )}
            <span className={`ml-auto font-semibold tabular-nums ${achieved ? 'text-positive' : 'text-text-primary'}`}>{formatPercent(pct)}</span>
          </div>
          <div role="progressbar" aria-label={`Progrés ${goal.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div className={`h-full rounded-full ${achieved ? 'bg-positive' : 'bg-goal'} transition-[width] duration-200 motion-reduce:transition-none`} style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}
