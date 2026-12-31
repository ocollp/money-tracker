import { memo } from 'react';
import { formatMoney, formatPercent } from '../utils/formatters';
import { useI18n } from '../i18n/I18nContext.jsx';
import { usePrivacy } from '../context/PrivacyContext.jsx';
import { DASHBOARD_SECTION_CARD, DASHBOARD_SECTION_TITLE } from '../lib/dashboardSectionStyles.js';
import { buildMilestoneProgress } from '../lib/milestones.js';
import { getGoals } from '../lib/privateConfig.js';

const THEMES = {
  liquid: { icon: '💰' },
  patrimony: { icon: '🏡' },
};

function MilestoneRow({ name, target, progress, theme, t }) {
  const { hideMoney } = usePrivacy();
  const { icon } = THEMES[theme];
  const pctLabel = formatPercent(progress.pct);
  const goalLabel = formatMoney(target);

  return (
    <div
      className="py-1"
    >
      <div className="flex items-start gap-2.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-sm"
          aria-hidden
        >
          {icon}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <p className="text-sm font-medium text-text-secondary leading-snug truncate">{name}</p>
            <span
              className={`text-sm font-semibold tabular-nums shrink-0 ${
                progress.achieved ? 'text-positive' : 'text-text-primary'
              }`}
            >
              {progress.achieved ? t.milestonesAchieved : pctLabel}
            </span>
          </div>
          {!hideMoney ? (
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <p className="text-base font-bold tracking-tight text-text-primary tabular-nums">
                {formatMoney(progress.current)}
                <span className="text-sm font-medium text-text-secondary"> de {goalLabel}</span>
              </p>
            </div>
          ) : (
            <p className={'text-base font-bold tabular-nums mb-2 text-text-primary'}>{pctLabel}</p>
          )}
          <div className="w-full bg-white/[0.06] rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${progress.achieved ? 'bg-positive' : 'bg-goal'}`}
              style={{ width: `${progress.pct}%` }}
            />
          </div>

        </div>
      </div>
    </div>
  );
}

function MilestonesCard({ liquidCurrent, patrimonyCurrent, showWealthGoals = true, savingsGoal, carGoal, sharedGoal }) {
  const { t } = useI18n();
  const { liquidTarget, patrimonyTarget } = getGoals();
  const liquid = buildMilestoneProgress(liquidCurrent, liquidTarget);
  const patrimony = buildMilestoneProgress(patrimonyCurrent, patrimonyTarget);

  return (
    <div className={`h-full ${DASHBOARD_SECTION_CARD}`}>
      <h3 className={`${DASHBOARD_SECTION_TITLE} text-base mb-2.5`}>{t.milestonesTitle}</h3>
      <div className="space-y-4">
        {showWealthGoals && liquidTarget > 0 && <>
        <MilestoneRow
          name={t.milestonesLiquidName}
          target={liquidTarget}
          progress={liquid}
          theme="liquid"
          t={t}
        />
        </>}
        {showWealthGoals && patrimonyTarget > 0 && <>
        <MilestoneRow
          name={t.milestonesPatrimonyName}
          target={patrimonyTarget}
          progress={patrimony}
          theme="patrimony"
          t={t}
        />
        </>}
        {carGoal}
        {savingsGoal}
        {sharedGoal}
      </div>
    </div>
  );
}

export default memo(MilestonesCard);
