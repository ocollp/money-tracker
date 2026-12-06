import { usePrivacy } from '../context/PrivacyContext.jsx';
import { formatMoney } from '../utils/formatters.js';
import { carPaymentPlan, CAR_PAYMENTS } from '../lib/carPaymentPlan.js';


// Both payments for one person, shown inside that person's box.
export default function CarPaymentPlan({ person }) {
  const { hideMoney } = usePrivacy();
  const money = value => value == null ? '—' : hideMoney ? '••••' : formatMoney(value);
  const plan = carPaymentPlan(person.balance, person.share, CAR_PAYMENTS[0].date, CAR_PAYMENTS[1].date);
  if (!plan) return null;
  return (
    <section className="border-t border-white/[0.06] pt-3 space-y-3" aria-label={`Pagaments de ${person.owner}`}>
      {CAR_PAYMENTS.map((info, index) => {
        const payment = plan[index];
        const percent = payment.reserved == null ? 0 : payment.reserved / payment.amount * 100;
        const covered = payment.missing === 0;
        return (
          <div key={info.date} className="space-y-1.5">
            <p className="flex items-baseline justify-between gap-2">
              <span className="min-w-0 truncate">{info.title} · <time dateTime={info.date}>{info.label}</time></span>
              <span className="shrink-0 font-semibold tabular-nums text-text-primary">{money(payment.amount)}</span>
            </p>
            {!hideMoney && payment.reserved != null && (
              <div role="progressbar" aria-label={`${info.title}: ${person.owner}`} aria-valuemin={0} aria-valuemax={payment.amount} aria-valuenow={payment.reserved} className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                <div className="h-full rounded-full bg-sky-400/70" style={{ width: `${percent}%` }} />
              </div>
            )}
            {!covered && payment.missing != null && (
              <p className="flex justify-between gap-2 text-text-secondary">
                <span>Falten <span className="font-semibold tabular-nums text-text-primary">{money(payment.missing)}</span></span>
                <span className="tabular-nums text-right">{payment.monthly == null ? 'Pendent ara' : `${money(payment.monthly)} / mes`}</span>
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}
