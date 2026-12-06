import { useEffect, useState } from 'react';
import CarPaymentPlan from './CarPaymentPlan.jsx';
import { usePrivacy } from '../context/PrivacyContext.jsx';
import { fetchSheetData, fetchSheetDataViaBackend } from '../services/sheetsApi.js';
import { sheetValuesToMonths } from '../lib/sheetMonths.js';
import { carGoal, carSavingsBalance } from '../lib/carGoal.js';
import { formatMoney } from '../utils/formatters.js';
import { API_URL, HAS_BACKEND, PROFILE_PRIMARY_ID, PROFILE_SECONDARY_ID, PROFILE_EMOJIS } from '../config.js';

export default function CarGoal({ profiles, profile, months, appJwt, accessToken }) {
  const { hideMoney } = usePrivacy();
  const [other, setOther] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const otherId = profile === PROFILE_PRIMARY_ID ? PROFILE_SECONDARY_ID : PROFILE_PRIMARY_ID;
  const sheetId = profiles.find(p => p.id === otherId)?.sheetId;
  useEffect(() => {
    let cancelled = false;
    setOther(null);
    if (!sheetId) return;
    const request = HAS_BACKEND && appJwt
      ? fetchSheetDataViaBackend(appJwt, sheetId, API_URL)
      : fetchSheetData(accessToken, sheetId);
    request.then(values => {
      const history = sheetValuesToMonths(values);
      const latest = history.at(-1);
      if (!cancelled) setOther({ sheetId, balance: carSavingsBalance(latest, otherId === PROFILE_PRIMARY_ID ? 0.65 : 0.35) });
    }).catch(() => { if (!cancelled) setOther({ sheetId, error: true }); });
    return () => { cancelled = true; };
  }, [sheetId, otherId, appJwt, accessToken, attempt, months]);
  const latest = months?.at(-1);
  const own = carSavingsBalance(latest, profile === PROFILE_PRIMARY_ID ? 0.65 : 0.35);
  const peer = sheetId && other && other.sheetId === sheetId && !other.error
    ? other.balance ?? null
    : null;
  const price = 26000;
  const result = profile === PROFILE_PRIMARY_ID ? carGoal(price, own, peer) : carGoal(price, peer, own);
  const orderedPeople = profile === PROFILE_PRIMARY_ID ? result.people : [...result.people].reverse();
  const ownOwner = profile === PROFILE_PRIMARY_ID ? 'Olga' : 'Andrea';
  const emojisByOwner = {
    Olga: profiles.find(person => person.id === PROFILE_PRIMARY_ID)?.emoji || PROFILE_EMOJIS[PROFILE_PRIMARY_ID],
    Andrea: profiles.find(person => person.id === PROFILE_SECONDARY_ID)?.emoji || PROFILE_EMOJIS[PROFILE_SECONDARY_ID],
  };
  const money = value => hideMoney ? '••••' : formatMoney(value);
  return (
    <div className="border-t border-white/[0.06] pt-4 space-y-4">
      <h4 className="flex items-center justify-between gap-2.5 text-sm font-medium leading-snug text-text-secondary"><span className="flex items-center gap-2.5 min-w-0"><span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] text-sm">🚗</span> Toyota Yaris GR Sport</span><span className="text-base font-bold text-text-primary tabular-nums shrink-0">{formatMoney(price)}</span></h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
        {orderedPeople.map((person) => {
          const coveredPct = person.balance == null ? null : Math.min(100, Math.max(0, person.balance / person.payment * 100));
          return (
          <div key={person.owner} className="space-y-3 text-sm border-t border-white/[0.06] pt-4 mt-4 first:border-t-0 first:pt-0 first:mt-0 sm:border-t-0 sm:pt-0 sm:mt-0">
            <p className="flex items-center justify-between font-semibold text-sm"><span className="flex items-center gap-1.5"><span aria-hidden>{emojisByOwner[person.owner]}</span>{person.owner}</span><span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-xs font-medium text-text-secondary">{person.share * 100}%</span></p>
            <p className="flex justify-between gap-2 text-text-secondary">{person.owner === ownOwner ? 'Necessito' : 'Necessita'} <span className="font-semibold text-text-primary tabular-nums">{formatMoney(person.payment)}</span></p>
            <p className="flex justify-between gap-2 text-text-secondary"><span>Estalvis{coveredPct != null && !hideMoney && <span className={`ml-1.5 ${coveredPct >= 100 ? 'text-positive' : 'text-goal'}`}>{Math.round(coveredPct)}%</span>}</span><span className="font-semibold text-text-primary tabular-nums">{person.balance == null ? '—' : money(person.balance)}</span></p>
            {person.balance != null ? <>
              {!hideMoney && <div role="progressbar" aria-label={`Progrés ${person.owner}`} aria-valuemin={0} aria-valuemax={person.payment} aria-valuenow={Math.min(person.payment, Math.max(0, person.balance))} className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className={`h-full rounded-full ${coveredPct >= 100 ? 'bg-positive' : 'bg-goal'} transition-[width] duration-200 motion-reduce:transition-none`} style={{ width: `${coveredPct}%` }} />
              </div>}
              <CarPaymentPlan person={person} />
            </> : <p className="text-text-secondary">{!sheetId || other?.error ? 'Saldo no disponible' : 'Carregant saldo…'}</p>}
          </div>
        ); })}
      </div>
      {other?.error && <button type="button" onClick={() => setAttempt(n => n + 1)} className="text-xs underline text-text-secondary">Tornar a carregar el saldo</button>}
    </div>
  );
}
