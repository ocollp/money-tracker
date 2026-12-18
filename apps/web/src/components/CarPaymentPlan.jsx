import { usePrivacy } from '../context/PrivacyContext.jsx';
import { formatMoney } from '../utils/formatters.js';
import { carPaymentPlan, CAR_PAYMENTS } from '../lib/carPaymentPlan.js';

// What is still missing for the car and the monthly saving; nothing when it is covered.
export default function CarPaymentPlan({ person }) {
  const { hideMoney } = usePrivacy();
  const money = value => value == null ? '—' : hideMoney ? '••••' : formatMoney(value);
  const plan = carPaymentPlan(person.balance, person.share, CAR_PAYMENTS[0].date, CAR_PAYMENTS[1].date, undefined,
    { firstPaid: CAR_PAYMENTS[0].paid });
  if (!plan) return null;
  // The last pending payment sets the deadline; what is missing is what this person still needs.
  const next = plan[CAR_PAYMENTS.findLastIndex(info => !info.paid)];
  if (!next || person.missing == null || person.missing <= 0) return null;
  const monthly = next.months === 0 ? null : Math.ceil(person.missing / next.months);
  return (
    <p className="flex justify-between gap-2 text-text-secondary" aria-label={`Pagaments de ${person.owner}`}>
      <span>Falten <span className="font-semibold tabular-nums text-text-primary">{money(person.missing)}</span></span>
      <span className="tabular-nums text-right">{monthly == null ? 'Pendent ara' : `${money(monthly)} / mes`}</span>
    </p>
  );
}
