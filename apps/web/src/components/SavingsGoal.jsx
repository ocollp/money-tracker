import { usePrivacy } from '../context/PrivacyContext.jsx';
import { formatMoney } from '../utils/formatters.js';
import usePeerMonths from '../hooks/usePeerMonths.js';
import { cashOfMonth, cashAfterCar, cushionProgress, pendingCarPayment } from '../lib/savingsGoal.js';
import { PROFILE_PRIMARY_ID, PROFILE_SECONDARY_ID, PROFILE_EMOJIS, PROFILE_LABELS } from '../config.js';
import { getGoals, profileShare } from '../lib/privateConfig.js';

function PersonCushion({ owner, emoji, progress, emptyText }) {
  const { hideMoney } = usePrivacy();
  const money = value => hideMoney ? '••••' : formatMoney(value);
  const done = progress?.missing === 0;
  return (
    <div className="space-y-3 text-sm border-t border-white/[0.06] pt-4 mt-4 first:border-t-0 first:pt-0 first:mt-0 sm:border-t-0 sm:pt-0 sm:mt-0">
      <p className="flex items-center justify-between font-semibold text-sm">
        <span className="flex items-center gap-1.5"><span aria-hidden>{emoji}</span>{owner}</span>
        <span className="font-bold tabular-nums">{progress ? money(progress.target) : '—'}</span>
      </p>
      {!progress ? <p className="text-text-secondary">{emptyText}</p> : <>
        <p className="flex justify-between gap-2 text-text-secondary">
          <span>Estalvis<span className={`ml-1.5 ${done ? 'text-positive' : 'text-goal'}`}>{Math.round(progress.pct)}%</span></span>
          <span className="font-semibold text-text-primary tabular-nums">{money(progress.cash)}</span>
        </p>
        <div role="progressbar" aria-label={`Coixí ${owner}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress.pct)} className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div className={`h-full rounded-full ${done ? 'bg-positive' : 'bg-goal'} transition-[width] duration-200 motion-reduce:transition-none`} style={{ width: `${progress.pct}%` }} />
        </div>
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

export default function SavingsGoal({ profiles, profile, labels = PROFILE_LABELS, months, appJwt, accessToken }) {
  const otherId = profile === PROFILE_PRIMARY_ID ? PROFILE_SECONDARY_ID : PROFILE_PRIMARY_ID;
  const peerSheetId = profiles.find(p => p.id === otherId)?.sheetId;
  const peerMonths = usePeerMonths(peerSheetId, appJwt, accessToken, months);
  const { cushion, car } = getGoals();
  if (!cushion?.targets) return null;
  const people = [
    { id: profile, months },
    { id: otherId, months: Array.isArray(peerMonths) ? peerMonths : null },
  ].map(({ id, months: history }) => {
    const carPayment = pendingCarPayment(profileShare(id), car?.payments);
    return {
      owner: labels[id],
      emoji: profiles.find(p => p.id === id)?.emoji || PROFILE_EMOJIS[id],
      progress: history?.length ? cushionProgress(cashAfterCar(cashOfMonth(history.at(-1)), carPayment), cushion.targets[id], cushion.deadline) : null,
    };
  });
  const emptyText = !peerSheetId || peerMonths === 'error' ? 'Saldo no disponible' : 'Carregant saldo…';
  return (
    <div className="border-t border-white/[0.06] pt-4 space-y-4">
      <h4 className="flex items-center justify-between gap-2.5 text-sm font-medium leading-snug text-text-secondary">
        <span className="flex items-center gap-2.5 min-w-0">
          <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] text-sm">💰</span>
          {cushion.title}
        </span>
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
        {people.map(person => <PersonCushion key={person.owner} {...person} emptyText={emptyText} />)}
      </div>
    </div>
  );
}
