import { useEffect, useState } from 'react';
import CarGoalView from './CarGoalView.jsx';
import { fetchSheetData, fetchSheetDataViaBackend } from '../services/sheetsApi.js';
import { sheetValuesToMonths } from '../lib/sheetMonths.js';
import { carGoal, carSavingsBalance } from '../lib/carGoal.js';
import { paidTotal } from '../lib/carPaymentPlan.js';
import { API_URL, HAS_BACKEND, PROFILE_PRIMARY_ID, PROFILE_SECONDARY_ID, PROFILE_EMOJIS, PROFILE_LABELS } from '../config.js';
import { getGoals, profileShare } from '../lib/privateConfig.js';

export default function CarGoal({ profiles, profile, labels = PROFILE_LABELS, months, appJwt, accessToken }) {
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
      if (!cancelled) setOther({ sheetId, balance: carSavingsBalance(latest, profileShare(otherId)) });
    }).catch(() => { if (!cancelled) setOther({ sheetId, error: true }); });
    return () => { cancelled = true; };
  }, [sheetId, otherId, appJwt, accessToken, attempt, months]);
  const latest = months?.at(-1);
  const own = carSavingsBalance(latest, profileShare(profile));
  const peer = sheetId && other && other.sheetId === sheetId && !other.error
    ? other.balance ?? null
    : null;
  const goal = getGoals().car;
  if (!goal?.price) return null;
  const isPrimary = profile === PROFILE_PRIMARY_ID;
  const ids = [PROFILE_PRIMARY_ID, PROFILE_SECONDARY_ID];
  const { people } = carGoal(goal.price, isPrimary ? [own, peer] : [peer, own], {
    owners: ids.map(id => labels[id]),
    shares: ids.map(profileShare),
    paid: paidTotal(goal.payments),
  });
  const emojisByOwner = Object.fromEntries(
    ids.map(id => [labels[id], profiles.find(person => person.id === id)?.emoji || PROFILE_EMOJIS[id]]),
  );
  return (
    <CarGoalView
      title={goal.title}
      price={goal.price}
      payments={goal.payments}
      people={isPrimary ? people : [...people].reverse()}
      emojisByOwner={emojisByOwner}
      emptyText={!sheetId || other?.error ? 'Saldo no disponible' : 'Carregant saldo…'}
      onRetry={other?.error ? () => setAttempt(n => n + 1) : null}
    />
  );
}
