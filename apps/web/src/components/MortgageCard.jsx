import { memo } from 'react';
import { formatMoney, formatPercent, splitYearsAndMonths } from '../utils/formatters';
import { useI18n } from '../i18n/I18nContext.jsx';
import { usePrivacy } from '../context/PrivacyContext.jsx';

function MortgageCard({ housing }) {
  const { t } = useI18n();
  const { hideMoney } = usePrivacy();

  const debtPaidPct = housing.initialDebt > 0
    ? ((housing.totalPaid / housing.initialDebt) * 100).toFixed(1)
    : 0;

  const remainingLabel =
    housing.monthsRemaining != null
      ? t.mortgageTimeRemaining(splitYearsAndMonths(housing.monthsRemaining))
      : null;


  return (
    <div className="h-full min-h-0 flex flex-col glass-card p-4 sm:p-5 gap-4">
      <h3 className="text-lg font-semibold">{t.housingTitle}</h3>

      {!hideMoney ? (
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <p className="text-sm text-text-secondary mb-1">{t.housingDebt}</p>
            <p className="text-lg sm:text-xl font-bold tracking-tight text-negative tabular-nums">{formatMoney(housing.fullDebt)}</p>
          </div>
          <div className="min-w-0">
            <p className="text-sm text-text-secondary mb-1">{t.housingEquity}</p>
            <p className="text-lg sm:text-xl font-bold text-positive tabular-nums">{formatMoney(housing.totalEquity ?? housing.equity)}</p>
          </div>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <div className="flex justify-between items-baseline gap-2 text-sm">
          <span className="font-semibold text-text-primary tabular-nums">{formatPercent(Number(debtPaidPct))} pagada</span>
          {remainingLabel && <span className="text-text-secondary text-right leading-snug">{remainingLabel}</span>}
        </div>
        <div className="w-full bg-white/[0.06] rounded-full h-2 overflow-hidden">
          <div
            className="h-full rounded-full bg-goal transition-all duration-700"
            style={{ width: `${debtPaidPct}%` }}
          >
          </div>
        </div>
      </div>

    </div>
  );
}

export default memo(MortgageCard);
