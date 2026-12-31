import {
  PROFILE_PRIMARY_ID,
  PROFILE_SECONDARY_ID,
  PROFILE_TERTIARY_ID,
  PROFILE_LABELS,
  PROFILE_EMOJIS,
} from '../config.js';

export function buildFinanceConfig(apiSettings) {
  const s = apiSettings || {};
  return {
    spreadsheetId: (s.spreadsheetId && String(s.spreadsheetId).trim()) || '',
    spreadsheetId2: (s.spreadsheetId2 && String(s.spreadsheetId2).trim()) || '',
    spreadsheetId3: (s.spreadsheetId3 && String(s.spreadsheetId3).trim()) || '',
    profileLabels: {
      [PROFILE_PRIMARY_ID]:
        (s.profilePrimaryLabel && String(s.profilePrimaryLabel).trim()) ||
        PROFILE_LABELS[PROFILE_PRIMARY_ID],
      [PROFILE_SECONDARY_ID]:
        (s.profileSecondaryLabel && String(s.profileSecondaryLabel).trim()) ||
        PROFILE_LABELS[PROFILE_SECONDARY_ID],
      [PROFILE_TERTIARY_ID]:
        (s.profileTertiaryLabel && String(s.profileTertiaryLabel).trim()) ||
        PROFILE_LABELS[PROFILE_TERTIARY_ID],
    },
    profileEmojis: {
      [PROFILE_PRIMARY_ID]:
        (s.profilePrimaryEmoji && String(s.profilePrimaryEmoji).trim()) ||
        PROFILE_EMOJIS[PROFILE_PRIMARY_ID],
      [PROFILE_SECONDARY_ID]:
        (s.profileSecondaryEmoji && String(s.profileSecondaryEmoji).trim()) ||
        PROFILE_EMOJIS[PROFILE_SECONDARY_ID],
      [PROFILE_TERTIARY_ID]:
        (s.profileTertiaryEmoji && String(s.profileTertiaryEmoji).trim()) ||
            PROFILE_EMOJIS[PROFILE_TERTIARY_ID],
    },
    mortgageEndYear:
      s.mortgageEndYear != null && !Number.isNaN(Number(s.mortgageEndYear))
        ? Number(s.mortgageEndYear)
        : null,
    mortgageEndMonth:
      s.mortgageEndMonth != null && !Number.isNaN(Number(s.mortgageEndMonth))
        ? Number(s.mortgageEndMonth)
        : null,
    mortgageMonthlyPayment:
      s.mortgageMonthlyPayment != null && !Number.isNaN(Number(s.mortgageMonthlyPayment))
        ? Number(s.mortgageMonthlyPayment)
        : null,
    ownershipShare:
      s.ownershipShare != null && !Number.isNaN(Number(s.ownershipShare))
        ? Number(s.ownershipShare)
        : null,
    assumedUnemployment:
      s.assumedUnemployment != null && !Number.isNaN(Number(s.assumedUnemployment))
        ? Number(s.assumedUnemployment)
        : null,
    fixedHousingSheetValue: Number(s.fixedHousingValue) || null,
    fixedHousingSheetEntity: (s.fixedHousingEntity && String(s.fixedHousingEntity).trim()) || 'BBVA',
    tradesSpreadsheetId: (s.tradesSpreadsheetId && String(s.tradesSpreadsheetId).trim()) || '',
  };
}

export function applyLocalProfileDisplay(financeConfig, local) {
  if (!local || typeof local !== 'object') return financeConfig;
  const L = { ...financeConfig.profileLabels };
  const E = { ...financeConfig.profileEmojis };
  const apply = (key, labelKey, emojiKey) => {
    const lv = local[labelKey];
    if (lv != null && String(lv).trim()) {
      L[key] = String(lv).trim();
    }
    const ev = local[emojiKey];
    if (ev != null && String(ev).trim()) {
      E[key] = String(ev).trim();
    }
  };
  apply(PROFILE_PRIMARY_ID, 'profilePrimaryLabel', 'profilePrimaryEmoji');
  apply(PROFILE_SECONDARY_ID, 'profileSecondaryLabel', 'profileSecondaryEmoji');
  apply(PROFILE_TERTIARY_ID, 'profileTertiaryLabel', 'profileTertiaryEmoji');
  return { ...financeConfig, profileLabels: L, profileEmojis: E };
}

export function financeConfigToStatsOptions(finance) {
  return {
    ownershipShare: finance.ownershipShare,
    mortgageEndYear: finance.mortgageEndYear,
    mortgageEndMonth: finance.mortgageEndMonth,
    mortgageMonthlyPayment: finance.mortgageMonthlyPayment,
    assumedUnemployment: finance.assumedUnemployment,
    fixedHousingSheetValue: finance.fixedHousingSheetValue,
    fixedHousingSheetEntity: finance.fixedHousingSheetEntity,
  };
}

export function financeConfigSheetIdForProfile(finance, profileId) {
  if (profileId === PROFILE_SECONDARY_ID) return finance.spreadsheetId2;
  if (profileId === PROFILE_TERTIARY_ID) return finance.spreadsheetId3;
  return finance.spreadsheetId;
}
