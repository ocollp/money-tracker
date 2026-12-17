import { usePrivacy } from '../context/PrivacyContext.jsx';
import { formatMoney } from '../utils/formatters.js';
import { carPaymentPlan, CAR_PAYMENTS } from '../lib/carPaymentPlan.js';


// Pending payments for one person, shown inside that person's box.
export default function CarPaymentPlan({ person }) {
  const { hideMoney } = usePrivacy();
  const money = value => value == null ? '—' : hideMoney ? '••••' : formatMoney(value);
  const plan = carPaymentPlan(person.balance, person.share, CAR_PAYMENTS[0].date, CAR_PAYMENTS[1].date, undefined,
    { firstPaid: CAR_PAYMENTS[0].paid });
  if (!plan) return null;
  return (
    <section className="border-t border-white/[0.06] pt-3 space-y-3" aria-label={`Pagaments de ${person.owner}`}>
      {CAR_PAYMENTS.map((info, index) => {
        if (info.paid) return null;
        const payment = plan[index];
        const covered = payment.missing === 0;
        return (
          <div key={info.date} className="space-y-1.5">
            <p className="flex items-baseline justify-between gap-2">
              <span className="min-w-0 truncate">{info.title}</span>
              <span className="shrink-0 font-semibold tabular-nums text-text-primary">{money(payment.amount)}</span>
            </p>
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
