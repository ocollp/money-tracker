// Money set aside in the shared flexible account for a common goal, never more than the target;
// null without data.
export function sharedGoalSavings(month, target) {
  if (!month) return null;
  return Math.min(target, Math.max(0, month.travelFundFlexible || 0));
}
