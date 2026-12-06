import { PROFILE_PRIMARY_ID, PROFILE_SECONDARY_ID, TRAVEL_PATRIMONY_SHARE } from '../config.js';

// The BBVA mortgage account is split 50/50; the other shared accounts follow each person's share.
export const EVEN_SHARED_FUND_ENTITY = 'bbva';

export function sharedFundShare(profileId) {
  if (profileId === PROFILE_PRIMARY_ID) return 0.65;
  if (profileId === PROFILE_SECONDARY_ID) return 0.35;
  return TRAVEL_PATRIMONY_SHARE;
}

export function ownSharedFund(month, share) {
  if (!month) return 0;
  const total = month.travelFund || 0;
  const even = month.travelFundEven || 0;
  return (total - even) * share + even * 0.5;
}

// Patrimony leaves out money already earmarked to be spent: the travel and
// unexpected-costs account and the mortgage and bills account.
export function ownSharedFundInPatrimony(month, share) {
  if (!month) return 0;
  const counted = (month.travelFund || 0) - (month.travelFundEven || 0) - (month.travelFundFlexible || 0);
  return counted * share;
}
