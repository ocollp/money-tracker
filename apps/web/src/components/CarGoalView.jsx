import CarPaymentPlan from './CarPaymentPlan.jsx';
import GoalPersonProgress from './GoalPersonProgress.jsx';
import { formatMoney } from '../utils/formatters.js';

// Car goal layout shared by the real goal and the demo.
export default function CarGoalView({ title, price, payments, people, emojisByOwner, emptyText, onRetry, needLabel }) {
  return (
    <div className="border-t border-white/[0.06] pt-4 space-y-4">
      <h4 className="flex items-center justify-between gap-2.5 text-sm font-medium leading-snug text-text-secondary"><span className="flex items-center gap-2.5 min-w-0"><span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] text-sm">🚗</span> {title}</span><span className="text-base font-bold text-text-primary tabular-nums shrink-0">{formatMoney(price)}</span></h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
        {people.map(person => (
          <GoalPersonProgress key={person.owner} owner={person.owner} emoji={emojisByOwner[person.owner]}
            current={person.balance} target={person.payment} emptyText={emptyText}
            targetLabel={needLabel ? `de ${needLabel.toLowerCase()}` : null}>
            <CarPaymentPlan person={person} payments={payments} />
          </GoalPersonProgress>
        ))}
      </div>
      {onRetry && <button type="button" onClick={onRetry} className="text-xs underline text-text-secondary">Tornar a carregar el saldo</button>}
    </div>
  );
}
