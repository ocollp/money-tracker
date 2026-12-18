import { useEffect, useState } from 'react';
import CarGoalView from './CarGoalView.jsx';
import { fetchSheetData, fetchSheetDataViaBackend } from '../services/sheetsApi.js';
import { sheetValuesToMonths } from '../lib/sheetMonths.js';
import { carGoal, carSavingsBalance } from '../lib/carGoal.js';
import { CAR_PAID_TOTAL } from '../lib/carPaymentPlan.js';
import { API_URL, HAS_BACKEND, PROFILE_PRIMARY_ID, PROFILE_SECONDARY_ID, PROFILE_EMOJIS } from '../config.js';

export default function CarGoal({ profiles, profile, months, appJwt, accessToken }) {
  const [other, setOther] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const otherId = profile === PROFILE_PRIMARY_ID ? PROFILE_SECONDARY_ID : PROFILE_PRIMARY_ID;
  const sheetId = profiles.find(p => p.id === otherId)?.sheetId;
  useEffect(() => {
    let cancelled = false;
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
  const result = profile === PROFILE_PRIMARY_ID ? carGoal(price, own, peer, undefined, CAR_PAID_TOTAL) : carGoal(price, peer, own, undefined, CAR_PAID_TOTAL);
  const orderedPeople = profile === PROFILE_PRIMARY_ID ? result.people : [...result.people].reverse();
  const ownOwner = profile === PROFILE_PRIMARY_ID ? 'Olga' : 'Andrea';
  const emojisByOwner = {
    Olga: profiles.find(person => person.id === PROFILE_PRIMARY_ID)?.emoji || PROFILE_EMOJIS[PROFILE_PRIMARY_ID],
    Andrea: profiles.find(person => person.id === PROFILE_SECONDARY_ID)?.emoji || PROFILE_EMOJIS[PROFILE_SECONDARY_ID],
  };
  return (
    <CarGoalView
      title="Toyota Yaris GR Sport"
      needLabel={CAR_PAID_TOTAL > 0 ? 'Liquidació' : undefined}
      price={price}
      people={orderedPeople}
      ownOwner={ownOwner}
      emojisByOwner={emojisByOwner}
      emptyText={!sheetId || other?.error ? 'Saldo no disponible' : 'Carregant saldo…'}
      onRetry={other?.error ? () => setAttempt(n => n + 1) : null}
    />
  );
}
