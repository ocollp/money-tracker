import { memo } from 'react';
import { formatMoney, formatPercent } from '../utils/formatters';
import { useI18n } from '../i18n/I18nContext.jsx';
import { usePrivacy } from '../context/PrivacyContext.jsx';
import { DASHBOARD_SECTION_CARD, DASHBOARD_SECTION_TITLE } from '../lib/dashboardSectionStyles.js';
import {
  buildMilestoneProgress,
  MILESTONE_LIQUID_TARGET,
  MILESTONE_PATRIMONY_TARGET,
} from '../lib/milestones.js';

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

function MilestonesCard({ liquidCurrent, patrimonyCurrent, showWealthGoals = true, savingsGoal, carGoal, sofaGoal }) {
  const { t } = useI18n();
  const liquid = buildMilestoneProgress(liquidCurrent, MILESTONE_LIQUID_TARGET);
  const patrimony = buildMilestoneProgress(patrimonyCurrent, MILESTONE_PATRIMONY_TARGET);

  return (
    <div className={`h-full ${DASHBOARD_SECTION_CARD}`}>
      <h3 className={`${DASHBOARD_SECTION_TITLE} text-base mb-2.5`}>{t.milestonesTitle}</h3>
      <div className="space-y-4">
        {showWealthGoals && <>
        <MilestoneRow
          name={t.milestonesLiquidName}
          target={MILESTONE_LIQUID_TARGET}
          progress={liquid}
          theme="liquid"
          t={t}
        />
        </>}
        {showWealthGoals && <>
        <MilestoneRow
          name={t.milestonesPatrimonyName}
          target={MILESTONE_PATRIMONY_TARGET}
          progress={patrimony}
          theme="patrimony"
          t={t}
        />
        </>}
        {savingsGoal}
        {carGoal}
        {sofaGoal}
      </div>
    </div>
  );
}

export default memo(MilestonesCard);
