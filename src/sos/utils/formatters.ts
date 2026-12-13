import {
  CurrencyCode,
  CurrencyRate,
  InstallmentFrequency,
} from '../types/proposal';
import { CURRENCY_RATES } from '../data/resaleData';

export function formatPrice(
  amountInEGP: number,
  currency: CurrencyCode = 'EGP',
  rates: Record<string, CurrencyRate> = CURRENCY_RATES
): string {
  const currentRate = rates[currency] || rates.EGP;
  const converted = amountInEGP * currentRate.rateFromEGP;

  if (currency === 'EGP') {
    return (
      new Intl.NumberFormat('en-US', {
        maximumFractionDigits: 0,
      }).format(converted) + ' EGP'
    );
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    maximumFractionDigits: 0,
  })
    .format(converted)
    .replace(/\u00A0/g, ' ');
}

export function formatNumber(val: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(val);
}

/**
 * Standardizes compound bedroom modifiers with a hyphen (e.g. "1 Bed" / "1Bed" -> "1-Bed",
 * "2 Bedroom" / "2Bedroom" -> "2-Bedroom", "Two Bed" -> "Two-Bed").
 */
export function formatBedroomHyphen(raw: string): string {
  if (!raw) return raw;
  return raw
    .replace(/\b(\d+)\s*-?\s*(bedrooms?|beds?)\b/gi, (_m, num: string, word: string) => {
      const cap = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      return `${num}-${cap}`;
    })
    .replace(/\b(one|two|three|four)\s+(bedrooms?|beds?)\b/gi, (_m, numWord: string, bedWord: string) => {
      const isUpper = numWord === numWord.toUpperCase() && bedWord === bedWord.toUpperCase();
      if (isUpper) return `${numWord}-${bedWord}`;
      const capNum = numWord.charAt(0).toUpperCase() + numWord.slice(1).toLowerCase();
      const capBed = bedWord.charAt(0).toUpperCase() + bedWord.slice(1).toLowerCase();
      return `${capNum}-${capBed}`;
    });
}

export interface InstallmentFrequencyMeta {
  frequency: InstallmentFrequency;
  months: number;
  perYear: number;
  adjective: string;
  scheduleHyphenated: string;
  pluralLabel: string;
  shortRate: string;
  shortCount: string;
  tableColumn: string;
}

export function getInstallmentFrequencyMeta(
  frequency: InstallmentFrequency = 'Quarterly'
): InstallmentFrequencyMeta {
  switch (frequency) {
    case 'Monthly':
      return {
        frequency: 'Monthly',
        months: 1,
        perYear: 12,
        adjective: 'Monthly',
        scheduleHyphenated: 'Month',
        pluralLabel: 'Monthly Instalments',
        shortRate: 'mo',
        shortCount: 'Mos',
        tableColumn: 'Month',
      };
    case 'Semi-Annual':
      return {
        frequency: 'Semi-Annual',
        months: 6,
        perYear: 2,
        adjective: 'Semi-Annual',
        scheduleHyphenated: 'Semi-Annual',
        pluralLabel: 'Semi-Annual Instalments',
        shortRate: '6 mos',
        shortCount: 'Inst.',
        tableColumn: 'Period',
      };
    case 'Annual':
      return {
        frequency: 'Annual',
        months: 12,
        perYear: 1,
        adjective: 'Annual',
        scheduleHyphenated: 'Annual',
        pluralLabel: 'Annual Instalments',
        shortRate: 'yr',
        shortCount: 'Yrs',
        tableColumn: 'Year',
      };
    case 'Quarterly':
    default:
      return {
        frequency: 'Quarterly',
        months: 3,
        perYear: 4,
        adjective: 'Quarterly',
        scheduleHyphenated: 'Quarter',
        pluralLabel: 'Equal Quarters',
        shortRate: 'Quarter',
        shortCount: 'Quarters',
        tableColumn: 'Quarter',
      };
  }
}

const ORDINAL_UNDER_20: Record<number, string> = {
  1: 'First',
  2: 'Second',
  3: 'Third',
  4: 'Fourth',
  5: 'Fifth',
  6: 'Sixth',
  7: 'Seventh',
  8: 'Eighth',
  9: 'Ninth',
  10: 'Tenth',
  11: 'Eleventh',
  12: 'Twelfth',
  13: 'Thirteenth',
  14: 'Fourteenth',
  15: 'Fifteenth',
  16: 'Sixteenth',
  17: 'Seventeenth',
  18: 'Eighteenth',
  19: 'Nineteenth',
};

const TENS_CARDINAL: Record<number, string> = {
  2: 'Twenty',
  3: 'Thirty',
  4: 'Forty',
  5: 'Fifty',
  6: 'Sixty',
  7: 'Seventy',
  8: 'Eighty',
  9: 'Ninety',
};

const TENS_ORDINAL: Record<number, string> = {
  2: 'Twentieth',
  3: 'Thirtieth',
  4: 'Fortieth',
  5: 'Fiftieth',
  6: 'Sixtieth',
  7: 'Seventieth',
  8: 'Eightieth',
  9: 'Ninetieth',
};

const CARDINAL_HUNDREDS: Record<number, string> = {
  1: 'One',
  2: 'Two',
  3: 'Three',
  4: 'Four',
  5: 'Five',
  6: 'Six',
  7: 'Seven',
  8: 'Eight',
  9: 'Nine',
};

function ordinalWordsUnder100(n: number): string {
  if (n < 20) return ORDINAL_UNDER_20[n] || `${n}th`;
  const tens = Math.floor(n / 10);
  const rem = n % 10;
  if (rem === 0) return TENS_ORDINAL[tens] || `${n}th`;
  return `${TENS_CARDINAL[tens]}-${ORDINAL_UNDER_20[rem]}`;
}

/**
 * Spells out English ordinal installment labels in words:
 * 1 -> 'First Installment', 2 -> 'Second Installment', ..., 24 -> 'Twenty-Fourth Installment', ..., up to 120+.
 */
export function formatInstallmentLabelEn(n: number): string {
  const num = Math.round(n);
  if (!Number.isFinite(num) || num < 1) return `Installment #${n}`;
  if (num < 100) {
    return `${ordinalWordsUnder100(num)} Installment`;
  }
  if (num < 1000) {
    const hundreds = Math.floor(num / 100);
    const rem = num % 100;
    const hPrefix = `${CARDINAL_HUNDREDS[hundreds] || hundreds} Hundred`;
    if (rem === 0) return `${hPrefix}th Installment`;
    return `${hPrefix} ${ordinalWordsUnder100(rem)} Installment`;
  }
  return `Installment #${num}`;
}

const AR_ORDINAL_1_TO_20: Record<number, string> = {
  1: 'الأول',
  2: 'الثاني',
  3: 'الثالث',
  4: 'الرابع',
  5: 'الخامس',
  6: 'السادس',
  7: 'السابع',
  8: 'الثامن',
  9: 'التاسع',
  10: 'العاشر',
  11: 'الحادي عشر',
  12: 'الثاني عشر',
  13: 'الثالث عشر',
  14: 'الرابع عشر',
  15: 'الخامس عشر',
  16: 'السادس عشر',
  17: 'السابع عشر',
  18: 'الثامن عشر',
  19: 'التاسع عشر',
  20: 'العشرون',
};

const AR_COMPOUND_UNIT: Record<number, string> = {
  1: 'الحادي',
  2: 'الثاني',
  3: 'الثالث',
  4: 'الرابع',
  5: 'الخامس',
  6: 'السادس',
  7: 'السابع',
  8: 'الثامن',
  9: 'التاسع',
};

/**
 * Spells out Arabic ordinal installment labels:
 * 1 -> 'القسط الأول', 2 -> 'القسط الثاني', ..., 24 -> 'القسط الرابع والعشرون', up to 40,
 * with clean fallback 'القسط (n)' above 40.
 */
export function formatInstallmentLabelAr(n: number): string {
  const num = Math.round(n);
  if (!Number.isFinite(num) || num < 1 || num > 40) {
    return `القسط (${num})`;
  }
  if (num <= 20) {
    return `القسط ${AR_ORDINAL_1_TO_20[num]}`;
  }
  if (num === 30) return 'القسط الثلاثون';
  if (num === 40) return 'القسط الأربعون';
  const tens = Math.floor(num / 10);
  const unit = num % 10;
  const tensWord = tens === 2 ? 'والعشرون' : 'والثلاثون';
  return `القسط ${AR_COMPOUND_UNIT[unit]} ${tensWord}`;
}
