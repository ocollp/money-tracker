import { PROFILE_PRIMARY_ID, PROFILE_SECONDARY_ID } from '../config.js';
import { DEMO_PRIVATE_CONFIG, isDemoActive } from './demoMode.js';

// Personal values received from the API after login. Kept in memory here and, so the app opens
// at once next time, in this browser until logout (see authStorage.js).
let current = {};

export function setPrivateConfig(settings) {
  current = settings || {};
}

export function getPrivateConfig() {
  return isDemoActive() ? DEMO_PRIVATE_CONFIG : current;
}

export function privateNumber(key, fallback = null) {
  const value = getPrivateConfig()[key];
  return value == null || value === '' || Number.isNaN(Number(value)) ? fallback : Number(value);
}

/** Part of the shared accounts that belongs to a profile, 0-1. */
export function profileShare(profileId) {
  if (profileId === PROFILE_PRIMARY_ID || profileId === PROFILE_SECONDARY_ID) {
    const share = Number(getPrivateConfig().sharedShares?.[profileId]);
    return share >= 0 && share <= 1 ? share : 0.5;
  }
  const share = privateNumber('travelPatrimonyShare', 0.5);
  return share >= 0 && share <= 1 ? share : 0.5;
}

export function getGoals() {
  return getPrivateConfig().goals || {};
}
