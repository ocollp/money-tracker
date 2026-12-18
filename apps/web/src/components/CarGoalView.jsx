import CarPaymentPlan from './CarPaymentPlan.jsx';
import { usePrivacy } from '../context/PrivacyContext.jsx';
import { formatMoney } from '../utils/formatters.js';

// Car goal layout shared by the real goal and the demo.
export default function CarGoalView({ title, price, people, ownOwner, emojisByOwner, emptyText, onRetry, needLabel }) {
  const { hideMoney } = usePrivacy();
  const money = value => hideMoney ? '••••' : formatMoney(value);
  return (
    <div className="border-t border-white/[0.06] pt-4 space-y-4">
      <h4 className="flex items-center justify-between gap-2.5 text-sm font-medium leading-snug text-text-secondary"><span className="flex items-center gap-2.5 min-w-0"><span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] text-sm">🚗</span> {title}</span><span className="text-base font-bold text-text-primary tabular-nums shrink-0">{formatMoney(price)}</span></h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
        {people.map((person) => {
          const coveredPct = person.balance == null ? null : Math.min(100, Math.max(0, person.balance / person.payment * 100));
          return (
          <div key={person.owner} className="space-y-3 text-sm border-t border-white/[0.06] pt-4 mt-4 first:border-t-0 first:pt-0 first:mt-0 sm:border-t-0 sm:pt-0 sm:mt-0">
            <p className="flex items-center justify-between font-semibold text-sm"><span className="flex items-center gap-1.5"><span aria-hidden>{emojisByOwner[person.owner]}</span>{person.owner}</span><span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-xs font-medium text-text-secondary">{person.share * 100}%</span></p>
            <p className="flex justify-between gap-2 text-text-secondary">{needLabel ?? (person.owner === ownOwner ? 'Necessito' : 'Necessita')} <span className="font-semibold text-text-primary tabular-nums">{formatMoney(person.payment)}</span></p>
            <p className="flex justify-between gap-2 text-text-secondary"><span>Estalvis{coveredPct != null && !hideMoney && <span className={`ml-1.5 ${coveredPct >= 100 ? 'text-positive' : 'text-goal'}`}>{Math.round(coveredPct)}%</span>}</span><span className="font-semibold text-text-primary tabular-nums">{person.balance == null ? '—' : money(person.balance)}</span></p>
            {person.balance != null ? <>
              {!hideMoney && <div role="progressbar" aria-label={`Progrés ${person.owner}`} aria-valuemin={0} aria-valuemax={person.payment} aria-valuenow={Math.min(person.payment, Math.max(0, person.balance))} className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className={`h-full rounded-full ${coveredPct >= 100 ? 'bg-positive' : 'bg-goal'} transition-[width] duration-200 motion-reduce:transition-none`} style={{ width: `${coveredPct}%` }} />
              </div>}
              <CarPaymentPlan person={person} />
            </> : <p className="text-text-secondary">{emptyText}</p>}
          </div>
        ); })}
      </div>
      {onRetry && <button type="button" onClick={onRetry} className="text-xs underline text-text-secondary">Tornar a carregar el saldo</button>}
    </div>
  );
}
