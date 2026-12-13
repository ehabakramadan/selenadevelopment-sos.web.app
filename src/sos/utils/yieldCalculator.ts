import { UnitDetails } from '../types/proposal';
import { CURRENCY_RATES, PRIMARY_UNIT } from '../data/resaleData';

export interface YieldParams {
  nightlyRateUSD: number;
  occupancyRate: number;
  managementFeePercent: number;
  includeFurnishingCost: boolean;
}

export interface YieldProjectionResult {
  nightlyRateUSD: number;
  nightlyRateEGP: number;
  occupancyRate: number;
  annualNightsBooked: number;
  managementFeePercent: number;
  grossAnnualUSD: number;
  grossAnnualEGP: number;
  managementFeeEGP: number;
  netAnnualUSD: number;
  netAnnualEGP: number;
  netMonthlyEGP: number;
  annualInstallmentEGP: number;
  netSurplusEGP: number;
  installmentCoveragePercent: number;
  totalCapitalBasisEGP: number;
  grossYieldOnPricePercent: number;
  netYieldOnPricePercent: number;
  netYieldAllInPercent: number;
  cashOnCashDownPaymentPercent: number;
  paybackYears: number;
}

export interface MarketScenarioSummary {
  id: 'conservative' | 'market' | 'optimized' | 'longterm';
  label: string;
  rateLabel: string;
  occupancyLabel: string;
  grossAnnualEGP: number;
  netAnnualEGP: number;
  netAnnualUSD: number;
  netYieldPercent: number;
  cashOnCashPercent: number;
  installmentCoveragePercent: number;
  netSurplusEGP: number;
  isBaseline?: boolean;
}

export const EGP_PER_USD = 53.42;

export function getLiveUsdToEgpRate(): number {
  return CURRENCY_RATES.USD?.buyRateEGP || EGP_PER_USD;
}

/**
 * Calibrated Veranda Sahl Hasheesh short-term rental benchmarks
 * grounded in live Booking.com, Airbnb, Airbtics & AirROI Sahl Hasheesh market data (2025–2026).
 */
export const MARKET_BENCHMARKS = {
  furnishingPackageEGP: 380000, // Turnkey studio furniture, sea-view terrace seating & split A/C unit
  lowSeasonNightlyUSD: 45,
  marketBaselineNightlyUSD: 60, // ~$60/night blended year-round ADR for Studio in Veranda Sahl Hasheesh ($40–$80 range)
  peakSeasonNightlyUSD: 80,
  marketBaselineOccupancy: 58, // ~212 nights/year annualized in Sahl Hasheesh (50%–60% verified annual band)
  longTermMonthlyUSD: 600, // ~$600/month annual lease for turnkey studio
  longTermFeePercent: 10,
};

export function getRecommendedNightlyRate(unit: UnitDetails = PRIMARY_UNIT): { lowSeason: number; midSeason: number; peakSeason: number } {
  const isPenthouse = Boolean(
    (unit.roofAreaSqm && unit.roofAreaSqm > 0) ||
    unit.unitType?.toLowerCase().includes('penthouse')
  );
  const beds = unit.bedrooms || (unit.unitType?.includes('2 Bed') ? 2 : unit.unitType?.includes('1 Bed') ? 1 : 0);
  const isVilla = unit.unitType?.toLowerCase().includes('villa');

  if (isVilla) {
    return { lowSeason: 220, midSeason: 300, peakSeason: 420 };
  }
  if (beds >= 2) {
    return isPenthouse
      ? { lowSeason: 115, midSeason: 150, peakSeason: 205 }
      : { lowSeason: 95, midSeason: 125, peakSeason: 175 };
  }
  if (beds === 1) {
    return isPenthouse
      ? { lowSeason: 80, midSeason: 105, peakSeason: 140 }
      : { lowSeason: 65, midSeason: 85, peakSeason: 115 };
  }
  return { lowSeason: 45, midSeason: 60, peakSeason: 80 };
}

export function getRecommendedLongTermMonthlyUSD(unit: UnitDetails = PRIMARY_UNIT): number {
  const isPenthouse = Boolean(
    (unit.roofAreaSqm && unit.roofAreaSqm > 0) ||
    unit.unitType?.toLowerCase().includes('penthouse')
  );
  const beds = unit.bedrooms || (unit.unitType?.includes('2 Bed') ? 2 : unit.unitType?.includes('1 Bed') ? 1 : 0);
  const isVilla = unit.unitType?.toLowerCase().includes('villa');

  if (isVilla) return 2400;
  if (beds >= 2) return isPenthouse ? 1350 : 1200;
  if (beds === 1) return isPenthouse ? 950 : 850;
  return 600;
}

export function getUnitBenchmarks(unit: UnitDetails = PRIMARY_UNIT) {
  const rates = getRecommendedNightlyRate(unit);
  const longTermMonthlyUSD = getRecommendedLongTermMonthlyUSD(unit);
  const b1Sqm = Math.max(1, unit.builtUpAreaSqm);
  const totalSqm = Math.max(1, unit.totalAreaSqm);
  const activePriceEGP = unit.finalPriceEGP || unit.unitPriceEGP;
  return {
    buaPricePerSqmEGP: Math.round(activePriceEGP / b1Sqm),
    effectiveTotalPricePerSqmEGP: Math.round(activePriceEGP / totalSqm),
    cashPriceEGP: unit.cashPriceEGP,
    cashSavingsEGP: activePriceEGP - unit.cashPriceEGP,
    cashDiscountPercent: unit.cashDiscountPercent,
    furnishingPackageEGP: MARKET_BENCHMARKS.furnishingPackageEGP,
    lowSeasonNightlyUSD: rates.lowSeason,
    marketBaselineNightlyUSD: rates.midSeason,
    peakSeasonNightlyUSD: rates.peakSeason,
    longTermMonthlyUSD,
  };
}

export const DEFAULT_YIELD_PARAMS: YieldParams = {
  nightlyRateUSD: MARKET_BENCHMARKS.marketBaselineNightlyUSD,
  occupancyRate: MARKET_BENCHMARKS.marketBaselineOccupancy,
  managementFeePercent: 20,
  includeFurnishingCost: false,
};

export const YIELD_PRESETS: {
  id: 'conservative' | 'market' | 'optimized';
  label: string;
  tag: string;
  nightlyRateUSD: number;
  occupancyRate: number;
  managementFeePercent: number;
}[] = [
  {
    id: 'conservative',
    label: 'Conservative',
    tag: '$50/nt · 50% Occ.',
    nightlyRateUSD: 50,
    occupancyRate: 50,
    managementFeePercent: 20,
  },
  {
    id: 'market',
    label: 'Studio Market',
    tag: '$60/nt · 58% Occ.',
    nightlyRateUSD: 60,
    occupancyRate: 58,
    managementFeePercent: 20,
  },
  {
    id: 'optimized',
    label: 'Peak / Optimized',
    tag: '$75/nt · 65% Occ.',
    nightlyRateUSD: 75,
    occupancyRate: 65,
    managementFeePercent: 20,
  },
];

export function calculateRentalYield(
  params: YieldParams,
  unit: UnitDetails = PRIMARY_UNIT
): YieldProjectionResult {
  const usdRate = getLiveUsdToEgpRate();
  const annualNightsBooked = Math.round((365 * params.occupancyRate) / 100);
  const nightlyRateEGP = params.nightlyRateUSD * usdRate;
  const grossAnnualUSD = annualNightsBooked * params.nightlyRateUSD;
  const grossAnnualEGP = grossAnnualUSD * usdRate;
  const managementFeeEGP = grossAnnualEGP * (params.managementFeePercent / 100);
  const netAnnualUSD = grossAnnualUSD * (1 - params.managementFeePercent / 100);
  const netAnnualEGP = netAnnualUSD * usdRate;
  const netMonthlyEGP = netAnnualEGP / 12;

  const perYearCount = Math.max(
    1,
    Math.round(12 / Math.max(1, unit.installmentFrequencyMonths || 3))
  );
  const annualInstallmentEGP = Math.max(
    1,
    unit.quarterlyInstallmentEGP * perYearCount
  );
  const netSurplusEGP = netAnnualEGP - annualInstallmentEGP;
  const installmentCoveragePercent = (netAnnualEGP / annualInstallmentEGP) * 100;

  const activePriceEGP = unit.finalPriceEGP || unit.unitPriceEGP;
  const allInPriceEGP = activePriceEGP + MARKET_BENCHMARKS.furnishingPackageEGP;
  const totalCapitalBasisEGP = Math.max(
    1,
    params.includeFurnishingCost ? allInPriceEGP : activePriceEGP
  );

  const downPaymentBasisEGP = Math.max(
    1,
    params.includeFurnishingCost
      ? unit.downPaymentEGP + MARKET_BENCHMARKS.furnishingPackageEGP
      : unit.downPaymentEGP
  );

  const grossYieldOnPricePercent = (grossAnnualEGP / totalCapitalBasisEGP) * 100;
  const netYieldOnPricePercent = (netAnnualEGP / totalCapitalBasisEGP) * 100;
  const netYieldAllInPercent = (netAnnualEGP / Math.max(1, allInPriceEGP)) * 100;
  const cashOnCashDownPaymentPercent = (netAnnualEGP / downPaymentBasisEGP) * 100;
  const paybackYears = totalCapitalBasisEGP / Math.max(1, netAnnualEGP);

  return {
    nightlyRateUSD: params.nightlyRateUSD,
    nightlyRateEGP,
    occupancyRate: params.occupancyRate,
    annualNightsBooked,
    managementFeePercent: params.managementFeePercent,
    grossAnnualUSD,
    grossAnnualEGP,
    managementFeeEGP,
    netAnnualUSD,
    netAnnualEGP,
    netMonthlyEGP,
    annualInstallmentEGP,
    netSurplusEGP,
    installmentCoveragePercent,
    totalCapitalBasisEGP,
    grossYieldOnPricePercent,
    netYieldOnPricePercent,
    netYieldAllInPercent,
    cashOnCashDownPaymentPercent,
    paybackYears,
  };
}

export function getMarketScenarioMatrix(
  managementFeePercent = 20,
  includeFurnishingCost = false,
  unit: UnitDetails = PRIMARY_UNIT
): MarketScenarioSummary[] {
  const perYearCount = Math.max(
    1,
    Math.round(12 / Math.max(1, unit.installmentFrequencyMonths || 3))
  );
  const annualInstallmentEGP = Math.max(
    1,
    unit.quarterlyInstallmentEGP * perYearCount
  );
  const activePriceEGP = unit.finalPriceEGP || unit.unitPriceEGP;
  const priceBasis = Math.max(
    1,
    includeFurnishingCost
      ? activePriceEGP + MARKET_BENCHMARKS.furnishingPackageEGP
      : activePriceEGP
  );
  const equityBasis = Math.max(
    1,
    includeFurnishingCost
      ? unit.downPaymentEGP + MARKET_BENCHMARKS.furnishingPackageEGP
      : unit.downPaymentEGP
  );

  const unitRates = getRecommendedNightlyRate(unit);
  const unitLongTermMonthlyUSD = getRecommendedLongTermMonthlyUSD(unit);

  const unitScenarios: {
    id: 'conservative' | 'market' | 'optimized';
    label: string;
    nightlyRateUSD: number;
    occupancyRate: number;
  }[] = [
    {
      id: 'conservative',
      label: 'Conservative Holiday Let',
      nightlyRateUSD: unitRates.lowSeason,
      occupancyRate: 50,
    },
    {
      id: 'market',
      label: 'Sahl Hasheesh Market Baseline',
      nightlyRateUSD: unitRates.midSeason,
      occupancyRate: MARKET_BENCHMARKS.marketBaselineOccupancy,
    },
    {
      id: 'optimized',
      label: 'Optimized / Peak Holiday Let',
      nightlyRateUSD: unitRates.peakSeason,
      occupancyRate: 65,
    },
  ];

  const shortTermRows: MarketScenarioSummary[] = unitScenarios.map((preset) => {
    const calc = calculateRentalYield(
      {
        nightlyRateUSD: preset.nightlyRateUSD,
        occupancyRate: preset.occupancyRate,
        managementFeePercent,
        includeFurnishingCost,
      },
      unit
    );
    return {
      id: preset.id,
      label: preset.label,
      rateLabel: `$${preset.nightlyRateUSD} / night`,
      occupancyLabel: `${preset.occupancyRate}% (${calc.annualNightsBooked} nts)`,
      grossAnnualEGP: calc.grossAnnualEGP,
      netAnnualEGP: calc.netAnnualEGP,
      netAnnualUSD: calc.netAnnualUSD,
      netYieldPercent: calc.netYieldOnPricePercent,
      cashOnCashPercent: calc.cashOnCashDownPaymentPercent,
      installmentCoveragePercent: calc.installmentCoveragePercent,
      netSurplusEGP: calc.netSurplusEGP,
      isBaseline: preset.id === 'market',
    };
  });

  // Long-Term Annual Lease Benchmark (unit-calibrated monthly USD, 12 months, 10% agency fee)
  const usdRate = getLiveUsdToEgpRate();
  const ltGrossUSD = unitLongTermMonthlyUSD * 12;
  const ltGrossEGP = ltGrossUSD * usdRate;
  const ltNetUSD = ltGrossUSD * (1 - MARKET_BENCHMARKS.longTermFeePercent / 100);
  const ltNetEGP = ltNetUSD * usdRate;

  const longTermRow: MarketScenarioSummary = {
    id: 'longterm',
    label: 'Long-Term Annual Lease',
    rateLabel: `$${unitLongTermMonthlyUSD.toLocaleString('en-US')} / month`,
    occupancyLabel: '100% (12 mos · 10% fee)',
    grossAnnualEGP: ltGrossEGP,
    netAnnualEGP: ltNetEGP,
    netAnnualUSD: ltNetUSD,
    netYieldPercent: (ltNetEGP / priceBasis) * 100,
    cashOnCashPercent: (ltNetEGP / equityBasis) * 100,
    installmentCoveragePercent: (ltNetEGP / annualInstallmentEGP) * 100,
    netSurplusEGP: ltNetEGP - annualInstallmentEGP,
  };

  return [...shortTermRows, longTermRow];
}
