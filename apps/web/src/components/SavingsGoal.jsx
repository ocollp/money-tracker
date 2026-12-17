import { usePrivacy } from '../context/PrivacyContext.jsx';
import { formatMoney } from '../utils/formatters.js';
import usePeerMonths from '../hooks/usePeerMonths.js';
import { SAVINGS_GOAL, savingsGoalProgress } from '../lib/savingsGoal.js';
import { CAR_PAYMENTS } from '../lib/carPaymentPlan.js';

const CAR_SHARES = { Olga: 0.65, Andrea: 0.35 };
const carSpending = owner => CAR_PAYMENTS.filter(p => !p.paid)
  .map(p => ({ date: p.date, amount: p.total * CAR_SHARES[owner] }));
import { PROFILE_PRIMARY_ID, PROFILE_SECONDARY_ID, PROFILE_EMOJIS } from '../config.js';

function PersonGoal({ owner, emoji, progress, emptyText }) {
  const { hideMoney } = usePrivacy();
  const money = value => hideMoney ? '••••' : formatMoney(value);
  const done = progress?.saved != null && progress.missing === 0;
  return (
    <div className="space-y-3 text-sm border-t border-white/[0.06] pt-4 mt-4 first:border-t-0 first:pt-0 first:mt-0 sm:border-t-0 sm:pt-0 sm:mt-0">
      <p className="flex items-center justify-between font-semibold text-sm">
        <span className="flex items-center gap-1.5"><span aria-hidden>{emoji}</span>{owner}</span>
        <span className="font-bold tabular-nums">{progress ? formatMoney(progress.target) : '—'}</span>
      </p>
      {!progress ? <p className="text-text-secondary">{emptyText}</p> : <>
        <p className="flex justify-between gap-2 text-text-secondary">
          <span>Estalviat{progress.started && !hideMoney && <span className={`ml-1.5 ${done ? 'text-positive' : 'text-goal'}`}>{Math.round(progress.pct)}%</span>}</span>
          <span className="font-semibold text-text-primary tabular-nums">{progress.started ? money(progress.saved) : 'Comença al gener'}</span>
        </p>
        {!hideMoney && (
          <div role="progressbar" aria-label={`Estalvi ${owner}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress.pct)} className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div className={`h-full rounded-full ${done ? 'bg-positive' : 'bg-goal'} transition-[width] duration-200 motion-reduce:transition-none`} style={{ width: `${progress.pct}%` }} />
          </div>
        )}
        {!done && (
          <p className="flex justify-between gap-2 text-text-secondary">
            <span>Falten <span className="font-semibold tabular-nums text-text-primary">{money(progress.missing)}</span></span>
            <span className="tabular-nums text-right">{progress.monthly == null ? 'Termini acabat' : `${money(progress.monthly)} / mes`}</span>
          </p>
        )}
      </>}
    </div>
  );
}

export default function SavingsGoal({ profiles, profile, months, appJwt, accessToken }) {
  const otherId = profile === PROFILE_PRIMARY_ID ? PROFILE_SECONDARY_ID : PROFILE_PRIMARY_ID;
  const peerSheetId = profiles.find(p => p.id === otherId)?.sheetId;
  const peerMonths = usePeerMonths(peerSheetId, appJwt, accessToken, months);
  const ownerOf = id => id === PROFILE_PRIMARY_ID ? 'Olga' : 'Andrea';
  const people = [
    { id: profile, months },
    { id: otherId, months: Array.isArray(peerMonths) ? peerMonths : null },
  ].map(({ id, months: history }) => {
    const owner = ownerOf(id);
    return {
      owner,
      emoji: profiles.find(p => p.id === id)?.emoji || PROFILE_EMOJIS[id],
      progress: history ? savingsGoalProgress(history, SAVINGS_GOAL.targets[owner], undefined, undefined, carSpending(owner)) : null,
    };
  });
  const emptyText = !peerSheetId || peerMonths === 'error' ? 'Saldo no disponible' : 'Carregant saldo…';
  return (
    <div className="border-t border-white/[0.06] pt-4 space-y-4">
      <h4 className="flex items-center gap-2.5 text-sm font-medium leading-snug text-text-secondary">
        <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] text-sm">💰</span>
        {SAVINGS_GOAL.title}
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
        {people.map(person => <PersonGoal key={person.owner} {...person} emptyText={emptyText} />)}
      </div>
    </div>
  );
}
