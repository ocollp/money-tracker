import { profileShare } from './privateConfig.js';

// Shared accounts at this entity are split evenly; the others follow each person's share.
export const EVEN_SHARED_FUND_ENTITY = 'bbva';

export function sharedFundShare(profileId) {
  return profileShare(profileId);
}

export function ownSharedFund(month, share) {
  if (!month) return 0;
  const total = month.travelFund || 0;
  const even = month.travelFundEven || 0;
  return (total - even) * share + even * 0.5;
}
