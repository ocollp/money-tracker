import {
  MORTGAGE_END_YEAR,
  MORTGAGE_END_MONTH,
  MORTGAGE_MONTHLY_PAYMENT,
  OWNERSHIP_SHARE,
  ASSUMED_UNEMPLOYMENT,
  TRAVEL_MONTHLY_SAVING,
} from '../config.js';
import { buildAssetClassSeries, buildCategoryGroupedAssetClassSeries } from './assetClassBuckets.js';
import { ownSharedFund, ownSharedFundInPatrimony, sharedFundShare } from '../lib/sharedFund.js';
import { getProfileFeatures, TERTIARY_CATEGORY_BUCKETS } from '../lib/profileConfig.js';

export function buildCarriedForwardSeries(values) {
  const n = values.length;
  const scalars = values.map((v) => (typeof v === 'number' && !Number.isNaN(v) ? v : 0));
  const out = new Array(n).fill(0);
  const firstNZ = scalars.findIndex((d) => d !== 0);
  if (firstNZ === -1) return out;
  const anchor = scalars[firstNZ];
  for (let i = 0; i < firstNZ; i++) out[i] = anchor;
  let last = anchor;
  for (let i = firstNZ; i < n; i++) {
    if (scalars[i] !== 0) last = scalars[i];
    out[i] = last;
  }
  return out;
}

export function buildEffectiveMortgageSeries(months) {
  return buildCarriedForwardSeries(months.map((m) => m.mortgageDebt || 0));
}

export function findFirstMortgageMonthIndex(months) {
  return months.findIndex((m) => (m.mortgageDebt || 0) < 0);
}

function buildForwardFromFirstMortgage(months, valueAtIndex) {
  const first = findFirstMortgageMonthIndex(months);
  if (first < 0) return months.map(() => 0);
  const out = new Array(months.length).fill(0);
  let last = valueAtIndex(first);
  for (let i = first; i < months.length; i++) {
    const v = valueAtIndex(i);
    if (v !== 0) last = v;
    out[i] = last;
  }
  return out;
}

function buildForwardMortgageWealthSeries(months) {
  return buildForwardFromFirstMortgage(months, (i) => months[i].mortgageDebt || 0);
}

function fillMissingMonths(months, housingValueOf = (m) => (m.housingValue || 0), mortgageByKey, housingByKey) {
  const mdFor = (m) =>
    mortgageByKey && mortgageByKey.has(m.key)
      ? mortgageByKey.get(m.key)
      : (m.mortgageDebt || 0);
  const hfFor = (m) =>
    housingByKey && housingByKey.has(m.key)
      ? housingByKey.get(m.key)
      : housingValueOf(m);
  const totalWealthM = (m) =>
    (m.liquidTotal || 0) +
    hfFor(m) +
    mdFor(m) +
    (m.travelFund || 0);
  if (months.length <= 1) {
    return {
      filledMonths: months,
      filledLiquidTotals: months.map((m) => m.liquidTotal),
      filledTotalWealth: months.map((m) => totalWealthM(m)),
      filledOperationalWealth: months.map(
        (m) => (m.liquidTotal || 0) + hfFor(m) + mdFor(m),
      ),
    };
  }
  const first = months[0].date;
  const last = months[months.length - 1].date;
  const byKey = new Map(months.map(m => [m.key, m]));
  const filledMonths = [];
  const filledLiquidTotals = [];
  const filledTotalWealth = [];
  const filledOperationalWealth = [];
  const monthNamesShort = ['', 'Gen', 'Feb', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Des'];
  let lastLiquid = months[0].liquidTotal;
  let lastHousingEff = hfFor(months[0]);
  let lastMortgageEff = mdFor(months[0]);
  let lastTW = totalWealthM(months[0]);
  let lastOp = lastLiquid + lastHousingEff + lastMortgageEff;
  for (let d = new Date(first.getFullYear(), first.getMonth(), 1); d <= last; d.setMonth(d.getMonth() + 1)) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const existing = byKey.get(key);
    if (existing) {
      filledMonths.push(existing);
      lastLiquid = existing.liquidTotal;
      lastHousingEff = hfFor(existing);
      lastMortgageEff = mdFor(existing);
      lastTW = totalWealthM(existing);
      lastOp = lastLiquid + lastHousingEff + lastMortgageEff;
      filledLiquidTotals.push(existing.liquidTotal);
      filledTotalWealth.push(lastTW);
      filledOperationalWealth.push(lastOp);
    } else {
      const shortLabel = `${monthNamesShort[d.getMonth() + 1]} ${String(d.getFullYear()).slice(2)}`;
      const syn = {
        key,
        date: new Date(d),
        shortLabel,
        label: `${monthNamesShort[d.getMonth() + 1]} ${d.getFullYear()}`,
        liquidTotal: lastLiquid,
      };
      filledMonths.push(syn);
      filledLiquidTotals.push(lastLiquid);
      lastTW = lastLiquid + lastHousingEff + lastMortgageEff + (syn.travelFund || 0);
      lastOp = lastLiquid + lastHousingEff + lastMortgageEff;
      filledTotalWealth.push(lastTW);
      filledOperationalWealth.push(lastOp);
    }
  }
  return { filledMonths, filledLiquidTotals, filledTotalWealth, filledOperationalWealth };
}

export function computeStatistics(months, options = {}) {
  const travelShare = options.travelShare ?? sharedFundShare(options.profileId);
  const ownTravel = m => ownSharedFund(m, travelShare);
  const ownTravelInPatrimony = m => ownSharedFundInPatrimony(m, travelShare);
  if (!months.length) return null;

  const fixedHousingVal =
    options.fixedHousingSheetValue != null &&
    Number.isFinite(options.fixedHousingSheetValue) &&
    options.fixedHousingSheetValue !== 0
      ? options.fixedHousingSheetValue
      : null;
  const fixedHousingEntityNorm = String(options.fixedHousingSheetEntity || 'BBVA')
    .trim()
    .toLowerCase();

  const firstMortgageIdx = findFirstMortgageMonthIndex(months);

  const housingValueAsUsed = (m) => {
    if (fixedHousingVal != null && Object.prototype.hasOwnProperty.call(m, 'housingValue')) {
      return fixedHousingVal;
    }
    return m.housingValue || 0;
  };

  const housingValueForWealth = (i) => {
    if (firstMortgageIdx < 0 || i < firstMortgageIdx) return 0;
    return housingValueAsUsed(months[i]);
  };

  const housingValueBaseSeries = months.map((m) => housingValueAsUsed(m));
  let housingEffective = buildCarriedForwardSeries(housingValueBaseSeries);

  let mortgageEffective = buildEffectiveMortgageSeries(months);

  const housingWealth = buildForwardFromFirstMortgage(months, housingValueForWealth).map((value, i) =>
    firstMortgageIdx < 0 || i < firstMortgageIdx ? (months[i].housingDeposit || 0) : value,
  );
  const mortgageWealth = buildForwardMortgageWealthSeries(months);
  // An explicit deposit records the purchase timeline: it is replaced by
  // property minus debt at completion, never added a second time.
  if (months.some(m => m.housingDeposit > 0)) {
    housingEffective = housingWealth;
    mortgageEffective = mortgageWealth;
  }
  const housingWealthByKey = new Map(months.map((m, i) => [m.key, housingWealth[i]]));
  const mortgageWealthByKey = new Map(months.map((m, i) => [m.key, mortgageWealth[i]]));

  const { filledMonths, filledLiquidTotals, filledTotalWealth, filledOperationalWealth } = fillMissingMonths(
    months,
    () => 0,
    mortgageWealthByKey,
    housingWealthByKey,
  );

  const lastIdx = months.length - 1;

  const totals = months.map(m => m.total);
  const liquidTotals = months.map(m => m.liquidTotal);
  const totalWealthByMonth = months.map(
    (m, i) =>
      (m.liquidTotal || 0) +
      (housingWealth[i] || 0) +
      (mortgageWealth[i] || 0) +
      (m.travelFund || 0),
  );

  const totalWealthOperationalByMonth = months.map(
    (m, i) =>
      (m.liquidTotal || 0) +
      (housingWealth[i] || 0) +
      (mortgageWealth[i] || 0),
  );

  const current = liquidTotals[liquidTotals.length - 1];
  const currentTotal = totals[totals.length - 1];
  const currentTotalWealth = totalWealthByMonth[totalWealthByMonth.length - 1];
  const currentOperationalWealth = totalWealthOperationalByMonth[lastIdx];
  const previous = liquidTotals.length > 1 ? liquidTotals[liquidTotals.length - 2] : null;
  const previousOperationalWealth =
    lastIdx >= 1 ? totalWealthOperationalByMonth[lastIdx - 1] : null;
  const yearAgoIdx = liquidTotals.length > 12 ? liquidTotals.length - 13 : null;

  const changeVsPrev = previous !== null ? current - previous : null;
  const changeVsPrevPct = previous ? ((current - previous) / previous) * 100 : null;
  const changeVsYear = yearAgoIdx !== null ? current - liquidTotals[yearAgoIdx] : null;
  const changeVsYearPct = yearAgoIdx !== null && liquidTotals[yearAgoIdx]
    ? ((current - liquidTotals[yearAgoIdx]) / liquidTotals[yearAgoIdx]) * 100 : null;

  const changeVsPrevTotal =
    previousOperationalWealth != null
      ? currentOperationalWealth - previousOperationalWealth
      : null;
  const changeVsPrevPctTotal = previousOperationalWealth
    ? ((currentOperationalWealth - previousOperationalWealth) / previousOperationalWealth) * 100
    : null;
  const changeVsYearTotal =
    yearAgoIdx != null
      ? currentOperationalWealth - totalWealthOperationalByMonth[yearAgoIdx]
      : null;
  const changeVsYearPctTotal =
    yearAgoIdx != null && totalWealthOperationalByMonth[yearAgoIdx]
      ? ((currentOperationalWealth - totalWealthOperationalByMonth[yearAgoIdx]) /
          totalWealthOperationalByMonth[yearAgoIdx]) *
        100
      : null;

  const maxTotal = Math.max(...liquidTotals);
  const minTotal = Math.min(...liquidTotals);
  const maxIdx = liquidTotals.indexOf(maxTotal);
  const minIdx = liquidTotals.indexOf(minTotal);

  const changes = [];
  for (let i = 1; i < months.length; i++) {
    const diff = liquidTotals[i] - liquidTotals[i - 1];
    const pct = liquidTotals[i - 1] ? (diff / liquidTotals[i - 1]) * 100 : 0;
    changes.push({ month: months[i], value: diff, pct });
  }

  const bestMonth = changes.length ? changes.reduce((a, b) => a.value > b.value ? a : b) : null;
  const worstMonth = changes.length ? changes.reduce((a, b) => a.value < b.value ? a : b) : null;

  const normalChanges = filterOutliers(changes);
  const outlierChanges = changes.filter(c => !normalChanges.includes(c));
  const avgChange = normalChanges.length ? normalChanges.reduce((s, c) => s + c.value, 0) / normalChanges.length : 0;

  const negativeMonths = normalChanges.filter(c => c.value < 0);
  const burnRate = negativeMonths.length
    ? negativeMonths.reduce((s, c) => s + c.value, 0) / negativeMonths.length
    : 0;

  const absNegatives = negativeMonths.map(c => Math.abs(c.value)).sort((a, b) => a - b);
  const p75Index = Math.floor(absNegatives.length * 0.75);
  const conservativeExpense = absNegatives.length
    ? (absNegatives[p75Index] ?? absNegatives[absNegatives.length - 1])
    : (burnRate ? Math.abs(burnRate) : null);
  const runway = conservativeExpense && conservativeExpense > 0
    ? Math.floor(current / conservativeExpense)
    : null;

  const last12 = changes.slice(-12);
  const velocity = last12.length
    ? last12.reduce((s, c) => s + c.value, 0) / last12.length
    : 0;

  const projection1y = current + velocity * 12;
  const projection5y = current + velocity * 60;

  const meanChange = normalChanges.length ? normalChanges.reduce((s, c) => s + c.value, 0) / normalChanges.length : 0;
  const variance = normalChanges.length
    ? normalChanges.reduce((s, c) => s + Math.pow(c.value - meanChange, 2), 0) / normalChanges.length
    : 0;
  const volatility = Math.sqrt(variance);

  let maxDrawdown = 0;
  let peak = liquidTotals[0];
  let drawdownStart = null;
  let maxDrawdownInfo = { value: 0, pct: 0, from: null, to: null };

  for (let i = 1; i < liquidTotals.length; i++) {
    if (liquidTotals[i] > peak) {
      peak = liquidTotals[i];
      drawdownStart = i;
    }
    const dd = peak > 0 ? (peak - liquidTotals[i]) / peak : 0;
    if (dd > maxDrawdown) {
      maxDrawdown = dd;
      maxDrawdownInfo = {
        value: peak - liquidTotals[i],
        pct: dd * 100,
        from: months[drawdownStart || 0],
        to: months[i],
        peakValue: peak,
        troughValue: liquidTotals[i],
      };
    }
  }

  const bestStreak = findStreak(changes, true);
  const worstStreak = findStreak(changes, false);

  const latestMonth = months[months.length - 1];
  const byEntityHousing = latestMonth.byEntityHousing || {};
  const allEntityNames = [...new Set([
    ...Object.keys(latestMonth.byEntity),
    ...Object.keys(latestMonth.byEntityLiquid),
    ...Object.keys(byEntityHousing),
  ])];
  const totalForDistribution =
    current + (housingWealth[lastIdx] || 0) + (mortgageWealth[lastIdx] || 0);
  const distributionRaw = [];
  const includeHousingWealth = firstMortgageIdx >= 0 && lastIdx >= firstMortgageIdx;
  for (const name of allEntityNames) {
    const liquid = latestMonth.byEntityLiquid[name] ?? 0;
    const housing = includeHousingWealth ? byEntityHousing[name] : null;
    const entityNorm = String(name).trim().toLowerCase();
    const housingValuePart =
      fixedHousingVal != null && entityNorm === fixedHousingEntityNorm
        ? fixedHousingVal
        : (housing?.value || 0);
    const equity = includeHousingWealth
      ? (housing ? housingValuePart + (housing.debt || 0) : 0)
      : (byEntityHousing[name]?.deposit || 0);
    const value = liquid + equity;
    if (name === 'BBVA' && equity !== 0 && (liquid > 0 || fixedHousingVal != null)) {
      distributionRaw.push({ name: 'Compte corrent BBVA', value: liquid });
      distributionRaw.push({ name: 'Hipoteca BBVA', value: equity, isHousing: true });
    } else {
      distributionRaw.push({ name, value, isHousing: equity !== 0 });
    }
  }
  const distribution = distributionRaw.map((d) => ({ ...d, pct: 0 }));

  const allEntitiesLiquid = [...new Set(months.flatMap(m => Object.keys(m.byEntityLiquid)))];
  const entityEvolution = months.map(m => {
    const point = { date: m.shortLabel, key: m.key };
    for (const e of allEntitiesLiquid) {
      point[e] = m.byEntityLiquid[e] || 0;
    }
    return point;
  });

  const distributionSparklineExtras = {
    'Hipoteca BBVA': months.map((m, i) => {
      const h = m.byEntityHousing?.BBVA;
      const hasBbvaHousing = h && Object.prototype.hasOwnProperty.call(m, 'housingValue');
      const v =
        fixedHousingVal != null && fixedHousingEntityNorm === 'bbva' && firstMortgageIdx >= 0 && i >= firstMortgageIdx
          ? fixedHousingVal
          : hasBbvaHousing
            ? (housingWealth[i] ?? 0)
            : h?.value || 0;
      return v + (mortgageWealth[i] || 0);
    }),
    'Fons compartit': months.map(ownTravel),
  };

  const cashVsInvested = months.map(m => ({
    date: m.shortLabel,
    key: m.key,
    Cash: m.cashLiquid,
    Invested: m.investedLiquid,
  }));

  const changesTotal = [];
  for (let i = 1; i < months.length; i++) {
    const liquidChange = liquidTotals[i] - liquidTotals[i - 1];
    const housingEquityPrev =
      (housingEffective[i - 1] || 0) + (mortgageEffective[i - 1] || 0);
    const housingEquityCurr =
      (housingEffective[i] || 0) + (mortgageEffective[i] || 0);
    const totalChange = liquidChange + (housingEquityCurr - housingEquityPrev);
    const prevTotal = liquidTotals[i - 1] + housingEquityPrev;
    const pct = prevTotal ? (totalChange / prevTotal) * 100 : 0;
    changesTotal.push({ month: months[i], value: totalChange, pct });
  }
  const normalChangesTotal = filterOutliers(changesTotal);
  const avgChangeTotal = normalChangesTotal.length
    ? normalChangesTotal.reduce((s, c) => s + c.value, 0) / normalChangesTotal.length
    : 0;

  const heatmap = changesTotal.map((c) => ({
    month: c.month.shortLabel,
    fullMonth: c.month.label,
    key: c.month.key,
    value: c.value,
    pct: c.pct,
    year: c.month.date.getFullYear(),
    monthIdx: c.month.date.getMonth(),
  }));

  const hasTravel = months.some(m => m.travelFund !== 0);
  const travelEvolution = months.map(m => ({
    date: m.shortLabel,
    key: m.key,
    fund: m.travelFund,
  }));
  const latestTravelFund = latestMonth.travelFund || 0;
  if (latestTravelFund !== 0) {
    distribution.push({
      name: 'Fons compartit',
      value: ownTravel(latestMonth),
      isTravel: true,
      pct: 0,
    });
  }
  const totalWithTravel = distribution.reduce((s, d) => s + d.value, 0);
  for (const d of distribution) {
    d.pct = totalWithTravel !== 0 ? (d.value / totalWithTravel) * 100 : 0;
  }
  distribution.sort((a, b) => b.value - a.value);
  const prevTravelFund = months.length > 1 ? (months[months.length - 2].travelFund || 0) : 0;
  const travelChangeVsPrev = months.length > 1 ? latestTravelFund - prevTravelFund : null;
  const travelChangeVsPrevPct = prevTravelFund
    ? ((latestTravelFund - prevTravelFund) / prevTravelFund) * 100
    : null;

  const travelAdjPatrimonyKpi = (m) =>
    hasTravel && m ? (m.travelFund || 0) - ownTravelInPatrimony(m) : 0;
  const patrimonyKpiCurrent =
    totalWealthByMonth[lastIdx] - travelAdjPatrimonyKpi(latestMonth);
  const patrimonyKpiPrevious =
    lastIdx >= 1
      ? totalWealthByMonth[lastIdx - 1] -
        travelAdjPatrimonyKpi(months[lastIdx - 1])
      : null;
  const patrimonyKpiChangeVsPrev =
    patrimonyKpiPrevious != null ? patrimonyKpiCurrent - patrimonyKpiPrevious : null;
  const patrimonyKpiChangeVsPrevPct =
    patrimonyKpiPrevious
      ? ((patrimonyKpiCurrent - patrimonyKpiPrevious) / patrimonyKpiPrevious) * 100
      : null;

  const housingEquityChangeVsPrev =
    lastIdx >= 1
      ? ((housingEffective[lastIdx] || 0) + (mortgageEffective[lastIdx] || 0)) -
        ((housingEffective[lastIdx - 1] || 0) + (mortgageEffective[lastIdx - 1] || 0))
      : null;
  const travelInPatrimonyChangeVsPrev =
    travelChangeVsPrev != null ? ownTravelInPatrimony(latestMonth) - ownTravelInPatrimony(months[months.length - 2]) : null;
  const patrimonyBreakdown =
    patrimonyKpiChangeVsPrev == null
      ? null
      : {
          liquid: changeVsPrev ?? 0,
          travel: travelInPatrimonyChangeVsPrev ?? 0,
          housing: housingEquityChangeVsPrev ?? 0,
          total: patrimonyKpiChangeVsPrev,
        };

  const travelMonthlySaving = options.travelMonthlySaving ?? TRAVEL_MONTHLY_SAVING ?? 0;
  const myHalfSaving = travelMonthlySaving / 2;
  const travelSpentLastMonth = Math.max(0, (prevTravelFund + myHalfSaving) - latestTravelFund);

  let travelPace = 'on_track';
  if (travelMonthlySaving > 0) {
    if (travelSpentLastMonth > travelMonthlySaving) travelPace = 'over';
    else if (travelSpentLastMonth > myHalfSaving * 1.5) travelPace = 'watch';
  }

  const hasHousing = (firstMortgageIdx >= 0 && lastIdx >= firstMortgageIdx) || (latestMonth.housingDeposit || 0) > 0;

  const profileFeatures = getProfileFeatures(options.profileId);
  const assetClassResult =
    profileFeatures.assetClassMode === 'categoryGrouped'
      ? buildCategoryGroupedAssetClassSeries(months, TERTIARY_CATEGORY_BUCKETS)
      : buildAssetClassSeries(
          months,
          housingWealth,
          mortgageWealth,
          hasHousing,
        );
  const { distribution: assetClassDistribution, evolution: assetClassEvolution } = assetClassResult;

  const latestHousingValue = housingWealth[lastIdx] || 0;
  const latestMortgageDebtSigned = mortgageWealth[lastIdx] || 0;
  const housingEquity = latestHousingValue + latestMortgageDebtSigned;

  const firstMortIdx = firstMortgageIdx;
  const initialDebt = firstMortIdx >= 0 ? Math.abs(mortgageWealth[firstMortIdx]) : 0;
  const currentDebt = Math.abs(mortgageWealth[lastIdx] || 0);
  const totalPaid = initialDebt - currentDebt;

  const mortgageEvolution = months
    .map((m, i) => ({ m, i }))
    .filter(({ i }) => firstMortIdx >= 0 && mortgageWealth[i] < 0)
    .map(({ m, i }) => ({
      date: m.shortLabel,
      key: m.key,
      debt: Math.abs(mortgageWealth[i]),
      equity: (housingWealth[i] || 0) + mortgageWealth[i],
      paid: initialDebt - Math.abs(mortgageWealth[i]),
    }));

  const mortgageEndYear = options.mortgageEndYear ?? MORTGAGE_END_YEAR;
  const mortgageEndMonth = options.mortgageEndMonth ?? MORTGAGE_END_MONTH;
  const mortgageMonthlyPaymentOpt = options.mortgageMonthlyPayment ?? MORTGAGE_MONTHLY_PAYMENT;
  const assumedUnemploymentOpt = options.assumedUnemployment ?? ASSUMED_UNEMPLOYMENT;

  const share = options.ownershipShare ?? (OWNERSHIP_SHARE != null && OWNERSHIP_SHARE > 0 ? OWNERSHIP_SHARE : 1);
  let mortgageMonthsRemaining = null;
  if (currentDebt > 0) {
    if (mortgageEndYear != null && mortgageEndMonth != null) {
      const ref = months[lastIdx].date;
      const end = new Date(mortgageEndYear, mortgageEndMonth - 1, 1);
      mortgageMonthsRemaining = Math.max(
        0,
        (end.getFullYear() - ref.getFullYear()) * 12 + (end.getMonth() - ref.getMonth()),
      );
    } else if (mortgageMonthlyPaymentOpt != null && mortgageMonthlyPaymentOpt > 0) {
      mortgageMonthsRemaining = Math.ceil(currentDebt / mortgageMonthlyPaymentOpt);
    }
  }
  const monthlyMortgagePayment = currentDebt > 0 && mortgageMonthlyPaymentOpt != null ? mortgageMonthlyPaymentOpt : 0;
  const unemployment = assumedUnemploymentOpt ?? 0;
  const runwayExpenseUnemployed = hasHousing && monthlyMortgagePayment > 0
    ? Math.max(0, monthlyMortgagePayment - unemployment)
    : null;
  const runwayUnemployed = runwayExpenseUnemployed != null && runwayExpenseUnemployed > 0
    ? Math.floor(current / runwayExpenseUnemployed)
    : null;
  const runwayExpenseLevelUnemployed = runwayExpenseUnemployed > 0 ? runwayExpenseUnemployed : null;

  const fullPropertyValue = latestHousingValue / share;
  const fullDebt = currentDebt / share;
  const totalEquity = share > 0 && share < 1 ? housingEquity / share : housingEquity;

  const calendarYear = months[lastIdx].date.getFullYear();
  let mortgagePrincipalPaidYtd = null;
  if (hasHousing && currentDebt > 0 && firstMortIdx >= 0) {
    let debtAtYearStart = null;
    for (let mi = 0; mi < months.length; mi++) {
      if (months[mi].date.getFullYear() === calendarYear) {
        debtAtYearStart = Math.abs(mortgageWealth[mi]);
        break;
      }
    }
    if (debtAtYearStart == null) {
      for (let mi = months.length - 1; mi >= 0; mi--) {
        if (months[mi].date.getFullYear() === calendarYear - 1) {
          debtAtYearStart = Math.abs(mortgageWealth[mi]);
          break;
        }
      }
    }
    if (debtAtYearStart != null) {
      mortgagePrincipalPaidYtd = Math.max(0, debtAtYearStart - currentDebt);
    }
  }

  const positiveMonths = normalChanges.filter(c => c.value > 0);
  const savingsRate = positiveMonths.length
    ? positiveMonths.reduce((s, c) => s + c.value, 0) / positiveMonths.length
    : 0;

  const yearSummary = {};
  for (const c of changesTotal) {
    const y = c.month.date.getFullYear();
    if (!yearSummary[y]) yearSummary[y] = { year: y, total: 0, months: 0, positive: 0, negative: 0 };
    yearSummary[y].total += c.value;
    yearSummary[y].months++;
    if (c.value > 0) yearSummary[y].positive++;
    else if (c.value < 0) yearSummary[y].negative++;
  }
  for (let i = 0; i < months.length; i++) {
    const month = months[i];
    const summary = yearSummary[month.date.getFullYear()];
    if (!summary) continue;
    summary.patrimony = totalWealthByMonth[i] - ((month.travelFund || 0) - ownTravelInPatrimony(month));
    summary.patrimonyMonth = month.label;
  }
  const yearComparison = buildYearComparison(yearSummary);

  let currentStreak = { count: 0, type: null };
  for (let i = changes.length - 1; i >= 0; i--) {
    const type = changes[i].value >= 0 ? 'positive' : 'negative';
    if (currentStreak.count === 0) {
      currentStreak = { count: 1, type };
    } else if (type === currentStreak.type) {
      currentStreak.count++;
    } else {
      break;
    }
  }

  const quarterNames = ['Q1 (Gen-Mar)', 'Q2 (Abr-Jun)', 'Q3 (Jul-Set)', 'Q4 (Oct-Des)'];
  const quarterTotals = [[], [], [], []];
  for (const c of normalChanges) {
    const q = Math.floor(c.month.date.getMonth() / 3);
    quarterTotals[q].push(c.value);
  }
  const seasonality = quarterNames.map((name, i) => ({
    name,
    avg: quarterTotals[i].length ? quarterTotals[i].reduce((s, v) => s + v, 0) / quarterTotals[i].length : 0,
    count: quarterTotals[i].length,
  }));

  const patterns = detectPatterns(changes);

  return {
    current,
    currentTotal,
    currentTotalWealth,
    patrimonyKpiChangeVsPrev,
    patrimonyKpiChangeVsPrevPct,
    patrimonyBreakdown,
    changeVsPrev,
    changeVsPrevPct,
    changeVsPrevTotal,
    changeVsPrevPctTotal,
    changeVsYear,
    changeVsYearPct,
    changeVsYearTotal,
    changeVsYearPctTotal,
    avgChangeTotal,
    maxTotal,
    minTotal,
    maxMonth: months[maxIdx],
    minMonth: months[minIdx],
    changes,
    avgChange,
    bestMonth,
    worstMonth,
    burnRate,
    negativeMonthCount: negativeMonths.length,
    totalMonthCount: normalChanges.length,
    outlierChanges,
    runway,
    runwayExpenseLevel: conservativeExpense,
    runwayUnemployed: hasHousing ? runwayUnemployed : undefined,
    runwayExpenseLevelUnemployed: hasHousing ? runwayExpenseLevelUnemployed : undefined,
    velocity,
    projection1y,
    projection5y,
    volatility,
    maxDrawdownInfo,
    bestStreak,
    worstStreak,
    distribution,
    assetClassDistribution,
    assetClassEvolution,
    entityEvolution,
    distributionSparklineExtras,
    cashVsInvested,
    allEntities: allEntitiesLiquid,
    heatmap,
    patterns,
    savingsRate,
    yearComparison,
    currentStreak,
    seasonality,
    months,
    liquidTotals,
    netWorthMonths: filledMonths,
    netWorthTotals: profileFeatures.showHousingSection ? filledOperationalWealth : filledLiquidTotals,
    netWorthLiquidTotals: filledLiquidTotals,
    netWorthTotalWealth: filledTotalWealth,
    hasTravel,
    dataAsOf: {
      label: latestMonth.label,
      shortLabel: latestMonth.shortLabel,
      key: latestMonth.key,
    },
    travel: {
      current: latestTravelFund,
      ownCurrent: ownTravelInPatrimony(latestMonth),
      accounts: Object.values(latestMonth.travelAccounts ?? {}),
      previousAccounts: months.length > 1 ? months[months.length - 2].travelAccounts ?? {} : null,
      changeVsPrev: travelChangeVsPrev,
      changeVsPrevPct: travelChangeVsPrevPct,
      spentLastMonth: travelSpentLastMonth,
      evolution: travelEvolution,
      pace: travelPace,
      monthlySavingTotal: travelMonthlySaving,
      myHalfSaving,
    },
    hasHousing,
    housing: {
      fullValue: fullPropertyValue,
      fullDebt,
      value: latestHousingValue,
      debt: currentDebt,
      equity: housingEquity,
      totalEquity,
      totalPaid,
      initialDebt,
      monthlyPayment: monthlyMortgagePayment,
      monthsRemaining: mortgageMonthsRemaining,
      evolution: mortgageEvolution,
      principalPaidYtd: mortgagePrincipalPaidYtd,
    },
  };
}

export function buildYearComparison(yearSummary) {
  return Object.values(yearSummary).sort((a, b) => a.year - b.year);
}

function findStreak(changes, positive) {
  let best = { total: 0, length: 0, start: null, end: null };
  let current = { total: 0, length: 0, start: null, end: null };

  for (const c of changes) {
    const match = positive ? c.value > 0 : c.value < 0;
    if (match) {
      if (current.length === 0) current.start = c.month;
      current.total += c.value;
      current.length++;
      current.end = c.month;
      if ((positive && current.total > best.total) || (!positive && current.total < best.total)) {
        best = { ...current };
      }
    } else {
      current = { total: 0, length: 0, start: null, end: null };
    }
  }
  return best;
}

function filterOutliers(changes) {
  if (changes.length < 4) return changes;
  const values = changes.map(c => c.value).sort((a, b) => a - b);
  const q1 = values[Math.floor(values.length * 0.25)];
  const q3 = values[Math.floor(values.length * 0.75)];
  const iqr = q3 - q1;
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  return changes.filter(c => c.value >= lowerBound && c.value <= upperBound);
}

function detectPatterns(changes) {
  const byMonthOfYear = {};
  for (const c of changes) {
    const m = c.month.date.getMonth();
    if (!byMonthOfYear[m]) byMonthOfYear[m] = [];
    byMonthOfYear[m].push(c.value);
  }

  const patterns = [];
  const monthNames = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny',
    'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'];

  for (const [m, values] of Object.entries(byMonthOfYear)) {
    if (values.length < 2) continue;
    const allNeg = values.every(v => v < 0);
    const allPos = values.every(v => v > 0);
    const avg = values.reduce((s, v) => s + v, 0) / values.length;

    if (allNeg) {
      patterns.push({ type: 'negative', month: monthNames[m], avg });
    } else if (allPos) {
      patterns.push({ type: 'positive', month: monthNames[m], avg });
    }
  }

  return patterns;
}
