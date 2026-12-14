import { FloorPlanSpec, PaymentItem, UnitDetails } from '../types/proposal';
import { openHtmlInSameWindow } from '../../utils/sameWindowModal';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  CONTRACT_AR,
  CONTRACT_EN,
  ContractItem,
  getContractTemplateAr,
  getContractTemplateEn,
} from '../data/contractTemplate';
import { getFloorPlansForUnit, toPaperUnitPlanSrc } from '../data/resaleData';
import { amountInWordsAr, amountInWordsEn } from './numberToWords';
import {
  formatInstallmentLabelAr,
  formatInstallmentLabelEn,
  getInstallmentFrequencyMeta,
} from './formatters';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';

export interface ContractBuyer {
  nameEn: string;
  nameAr: string;
  nationalityEn: string;
  nationalityAr: string;
  idType: 'National ID' | 'Passport';
  idNumber: string;
  issueDate: string;
  expiryDate: string;
  addressEn: string;
  addressAr: string;
  phone: string;
  email: string;
  gender?: 'male' | 'female';
  title?: string;
}

export const emptyContractBuyer = (): ContractBuyer => ({
  nameEn: '',
  nameAr: '',
  nationalityEn: '',
  nationalityAr: '',
  idType: 'National ID',
  idNumber: '',
  issueDate: '',
  expiryDate: '',
  addressEn: '',
  addressAr: '',
  phone: '',
  email: '',
  gender: undefined,
  title: '',
});

export function detectBuyerGender(b: ContractBuyer): 'male' | 'female' {
  if (b.gender === 'female' || b.gender === 'male') return b.gender;
  const digits = (b.idNumber || '').replace(/\D/g, '');
  if (b.idType === 'National ID' && digits.length === 14) {
    const d13 = parseInt(digits.charAt(12), 10);
    if (!isNaN(d13)) {
      return d13 % 2 === 0 ? 'female' : 'male';
    }
  }
  const title = (b.title || '').toLowerCase().trim();
  if (['mrs', 'ms', 'miss', 'madam', 'سيدة', 'آنسة', 'السيدة', 'الآنسة'].some((t) => title.includes(t))) {
    return 'female';
  }
  return 'male';
}

export interface ContractOptions {
  /** YYYY-MM-DD */
  contractDate: string;
  /** YYYY-MM-DD — optional custom First Installment Date for extended payment schedules */
  firstInstallmentDate?: string;
  deliveryMonths: number;
  /** Amount paid at signing (contract payment), in EGP. */
  paidEGP: number;
  /** When true, preserves `unit.schedule` dates & amounts verbatim (Admin custom schedule override). */
  customScheduleLocked?: boolean;
  /** When true, renders diagonal DRAFT COPY watermark and clean [---] placeholders */
  isDraft?: boolean;
  /** Optional custom article toggles and clause text overrides (1 to 17) */
  articleOverrides?: Record<number, { enabled?: boolean; customEn?: string; customAr?: string }>;
}

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Formats Arabic text so parentheses are rendered directly from the unified Arabic font
 * without any invisible Unicode Bidi marks, keeping the opening bracket, inner LTR code
 * (e.g. GA11, 204, GA11-204, %), and closing bracket locked together on one line so
 * an opening parenthesis never orphans at the end of a wrapped row.
 */
function arSafe(escapedHtml: string): string {
  return escapedHtml.replace(
    /\(([A-Za-z0-9%]+(?:[-./\s][A-Za-z0-9%]+)*)\)/g,
    '<span class="ar-paren-lock">(<bdi class="ltr-in-ar" dir="ltr">$1</bdi>)</span>'
  );
}

const MONTH_LOOKUP: Record<string, string> = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

const FLOORS_TABLE: Array<{
  keys: string[];
  en: string;
  tableEn: string;
  ar: string;
}> = [
  { keys: ['ground', '0th', 'g'], en: 'Ground', tableEn: 'Ground Floor', ar: 'الأرضي' },
  { keys: ['first', '1st'], en: 'First', tableEn: 'First Floor', ar: 'الأول' },
  { keys: ['second', '2nd'], en: 'Second', tableEn: 'Second Floor', ar: 'الثاني' },
  { keys: ['third', '3rd'], en: 'Third', tableEn: 'Third Floor', ar: 'الثالث' },
  { keys: ['fourth', '4th'], en: 'Fourth', tableEn: 'Fourth Floor', ar: 'الرابع' },
  { keys: ['fifth', '5th'], en: 'Fifth', tableEn: 'Fifth Floor', ar: 'الخامس' },
  { keys: ['sixth', '6th'], en: 'Sixth', tableEn: 'Sixth Floor', ar: 'السادس' },
  { keys: ['seventh', '7th'], en: 'Seventh', tableEn: 'Seventh Floor', ar: 'السابع' },
];

export function floorWords(floor: string, unitNo = ''): { en: string; tableEn: string; ar: string } {
  const clean = (unitNo || '').trim().toUpperCase();
  if (/^GS[-\s]?\d+/i.test(clean) || clean.startsWith('VS') || clean.includes('VILLA')) {
    return {
      en: 'Ground, First & Roof',
      tableEn: 'Ground, First & Roof',
      ar: 'الأرضي والأول والروف',
    };
  }
  const f = (floor || '').trim().toLowerCase();
  for (const entry of FLOORS_TABLE) {
    if (entry.keys.some((k) => (k === 'g' ? /^g(\b|\s|floor)/i.test(f) : f.includes(k)))) {
      return { en: entry.en, tableEn: entry.tableEn, ar: entry.ar };
    }
  }
  const numMatch = f.match(/\b([0-7])\b/);
  if (numMatch) {
    const idx = Number(numMatch[1]);
    if (FLOORS_TABLE[idx]) {
      return {
        en: FLOORS_TABLE[idx].en,
        tableEn: FLOORS_TABLE[idx].tableEn,
        ar: FLOORS_TABLE[idx].ar,
      };
    }
  }
  // Fallback from unit digits (e.g. GA11-001 -> Ground, GA11-102 -> First, GA11-204 -> Second)
  const suffix = unitNo.includes('-') ? unitNo.split('-').pop() || '' : '';
  if (/^[0-7]\d{2}$/.test(suffix)) {
    const idx = Number(suffix[0]);
    if (FLOORS_TABLE[idx]) {
      return {
        en: FLOORS_TABLE[idx].en,
        tableEn: FLOORS_TABLE[idx].tableEn,
        ar: FLOORS_TABLE[idx].ar,
      };
    }
  }
  return { en: floor || '', tableEn: floor || '', ar: floor || '' };
}

function translateUnitTypeAr(unitType: string): string {
  const raw = (unitType || '').trim();
  const u = raw.toLowerCase();
  const typeMatch = raw.match(/\btype\s+([A-Za-z0-9]+)\b/i);
  const typeCode = typeMatch ? typeMatch[1].toUpperCase() : '';
  const hasParenType = /\(\s*type\s+[A-Za-z0-9]+\s*\)/i.test(raw);

  const isPenthouse = u.includes('penthouse');
  const hasPool = u.includes('pool');
  const hasGarden = u.includes('garden');

  const is1Bed =
    u.includes('1 bedroom') ||
    u.includes('1-bedroom') ||
    u.includes('1 bed') ||
    u.includes('1-bed') ||
    u.includes('1bed') ||
    u.includes('one bedroom') ||
    u.includes('one-bedroom') ||
    u.includes('1br');
  const is2Bed =
    u.includes('2 bedroom') ||
    u.includes('2-bedroom') ||
    u.includes('2 bed') ||
    u.includes('2-bed') ||
    u.includes('2bed') ||
    u.includes('two bedroom') ||
    u.includes('two-bedroom') ||
    u.includes('2br');
  const is3Bed =
    u.includes('3 bedroom') ||
    u.includes('3-bedroom') ||
    u.includes('3 bed') ||
    u.includes('3-bed') ||
    u.includes('3bed') ||
    u.includes('three bedroom') ||
    u.includes('three-bedroom') ||
    u.includes('3br');

  let baseAr = '';
  if (u.includes('villa')) {
    baseAr = 'فيلا';
  } else if (isPenthouse) {
    if (is3Bed) baseAr = 'بنتهاوس ثلاث غرف نوم';
    else if (is2Bed) baseAr = 'بنتهاوس غرفتين نوم';
    else baseAr = 'بنتهاوس غرفة نوم واحدة';
  } else if (u.includes('studio')) {
    baseAr = 'ستوديو';
  } else if (is3Bed) {
    baseAr = 'شقة ثلاث غرف نوم';
  } else if (is2Bed) {
    baseAr = 'شقة غرفتين نوم';
  } else if (is1Bed) {
    baseAr = 'شقة غرفة نوم واحدة';
  } else if (typeCode === 'D' || typeCode === 'E3' || typeCode === 'I3') {
    baseAr = typeCode === 'I3' ? 'بنتهاوس غرفتين نوم' : 'بنتهاوس غرفة نوم واحدة';
  } else if (typeCode.startsWith('C') || typeCode.startsWith('F')) {
    baseAr = 'ستوديو';
  } else if (typeCode.startsWith('B') || typeCode.startsWith('E')) {
    baseAr = 'شقة غرفة نوم واحدة';
  } else if (typeCode.startsWith('A') || typeCode.startsWith('I')) {
    baseAr = 'شقة غرفتين نوم';
  } else {
    return raw;
  }

  if (!isPenthouse && !u.includes('villa')) {
    if (hasPool && hasGarden) baseAr += ' بحديقة وحمام سباحة';
    else if (hasGarden) baseAr += ' بحديقة';
  }

  if (typeCode) {
    return hasParenType ? `${baseAr} (نموذج ${typeCode})` : `${baseAr} · نموذج (${typeCode})`;
  }
  return baseAr;
}

const FREQ_AR: Record<string, string> = {
  Monthly: 'شهري',
  Quarterly: 'ربع سنوي',
  'Semi-Annual': 'نصف سنوي',
  Annual: 'سنوي',
};

const WEEKDAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Turns an ISO, dd/mm/yyyy, or '16 May 2029' date into strict dd/mm/yyyy (LTR). */
export function toDmy(s: string): string {
  const v = (s || '').replace(/\s*\(delivery\)/gi, '').trim();
  const iso = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[3].padStart(2, '0')}/${iso[2].padStart(2, '0')}/${iso[1]}`;
  const slash = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) return `${slash[1].padStart(2, '0')}/${slash[2].padStart(2, '0')}/${slash[3]}`;
  const dMonY = v.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/);
  if (dMonY) {
    const mm = MONTH_LOOKUP[dMonY[2].toLowerCase()];
    if (mm) return `${dMonY[1].padStart(2, '0')}/${mm}/${dMonY[3]}`;
  }
  const monDY = v.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (monDY) {
    const mm = MONTH_LOOKUP[monDY[1].toLowerCase()];
    if (mm) return `${monDY[2].padStart(2, '0')}/${mm}/${monDY[3]}`;
  }
  return v;
}

/**
 * Formats a date string with Unicode Right-to-Left Marks (\u200F) around slashes so
 * reading from Right-to-Left in Arabic displays Day (right) -> Month (middle) -> Year (left).
 */
export function toRtlDmy(s: string): string {
  return toDmy(s);
}

/**
 * Adds an integer number of months to a YYYY-MM-DD date preserving the day of month (clamped to month end if needed).
 */
export function addMonthsToIso(isoDate: string, months: number): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length < 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) return '';
  const [y, m, d] = parts;
  const totalMonths = (m - 1) + months;
  const newY = y + Math.floor(totalMonths / 12);
  const newM = ((totalMonths % 12) + 12) % 12 + 1;
  const maxDays = new Date(newY, newM, 0).getDate();
  const newD = Math.min(d, maxDays);
  return `${newY}-${String(newM).padStart(2, '0')}-${String(newD).padStart(2, '0')}`;
}

/** Converts every DD/MM/YYYY date inside an Arabic text block so it renders strictly LTR without scrambling. */
function applyRtlDatesInText(s: string): string {
  return (s || '').replace(
    /\b(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})\b/g,
    '<span class="ltr-in-ar" dir="ltr">$1/$2/$3</span>'
  );
}

function fillTokens(
  text: string,
  tokens: Record<string, string>,
  lang: 'en' | 'ar' = 'en'
): string {
  const substituted = text.replace(/\{\{(\w+)\}\}/g, (_m, k) => tokens[k] ?? '');
  const escaped = esc(substituted).replace(/&amp;nbsp;/g, '&nbsp;');
  const withSafeAr = lang === 'ar' ? arSafe(escaped) : escaped;
  const withDates = lang === 'ar' ? applyRtlDatesInText(withSafeAr) : withSafeAr;
  return withDates;
}

/**
 * Formats issue date:
 * - Egyptian nationals with National ID: MM/YYYY
 * - Egyptian nationals with Passport, or any non-Egyptian: full DD/MM/YYYY
 */
function formatBuyerIssueDate(
  raw: string,
  idType: 'National ID' | 'Passport',
  nationalityEn: string,
  nationalityAr: string
): string {
  const s = (raw || '').trim();
  if (!s) return '';
  const nat = (nationalityEn + ' ' + nationalityAr).toLowerCase();
  const isEgyptian = nat.includes('egypt') || nat.includes('مصر');

  // ONLY Egyptians using National ID show MM/YYYY
  if (idType === 'National ID' && isEgyptian) {
    const m2 = s.match(/^(\d{1,2})[-/.](\d{4})$/);
    if (m2) return `${m2[1].padStart(2, '0')}/${m2[2]}`;
    const m3 = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (m3) return `${m3[2].padStart(2, '0')}/${m3[3]}`;
    const iso = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (iso) return `${iso[2].padStart(2, '0')}/${iso[1]}`;
    return s;
  }

  // All other cases (Passport or non-Egyptian): ALWAYS full DD/MM/YYYY
  return toDmy(s);
}

function parseKvPair(raw: string): { key: string; val: string } {
  const m = (raw || '').match(/^([^:]+):\s*(.*)$/);
  if (m) return { key: m[1].trim(), val: m[2].trim() };
  return { key: '', val: (raw || '').trim() };
}

/**
 * Renders the Second Party (Buyer) block with 4 minimal-border columns on every row:
 * [English Label | English Value (LTR) | Arabic Value (RTL/LTR) | Arabic Label]
 */
function renderBuyerRowsHtml(buyers: ContractBuyer[]): string {
  const rows: string[] = [];

  rows.push(`
    <tr class="bi-row head-row" data-keep-page1="1" data-section="parties">
      <td colspan="2" class="head-span-cell">
        <div class="bi-head-pair">
          <div class="bi-head-col en" dir="ltr"><h2 class="party">Second:</h2></div>
          <div class="bi-head-col ar" dir="rtl"><h2 class="party">ثانياً:</h2></div>
        </div>
      </td>
    </tr>
  `);

  buyers.forEach((b, i) => {
    if (buyers.length > 1) {
      rows.push(`
        <tr class="bi-row sub-row" data-keep-page1="1" data-section="parties">
          <td class="col-en" dir="ltr"><h3>${i === 0 ? 'Primary Buyer' : `Joint Buyer ${buyers.length > 2 ? i : ''}`.trim()}</h3></td>
          <td class="col-ar ar" dir="rtl"><h3>${i === 0 ? 'المشتري الأساسي' : `المشتري المشارك ${buyers.length > 2 ? i : ''}`.trim()}</h3></td>
        </tr>
      `);
    }

    const idLabelEn = `${b.idType === 'Passport' ? 'Passport No.' : 'National ID No.'}:`;
    const idLabelAr = `${b.idType === 'Passport' ? 'جواز سفر رقم' : 'بطاقة رقم قومي'}:`;
    const nameEn = (b.nameEn || '').trim() || (b.nameAr || '').trim();
    const nameAr = (b.nameAr || '').trim() || (b.nameEn || '').trim();
    const natEn = (b.nationalityEn || '').trim() || (b.nationalityAr || '').trim();
    const natAr = (b.nationalityAr || '').trim() || (b.nationalityEn || '').trim();
    const addrEn = (b.addressEn || '').trim() || (b.addressAr || '').trim();
    const addrAr = (b.addressAr || '').trim() || (b.addressEn || '').trim();
    const idVal = (b.idNumber || '').trim();
    const issueDateStr = formatBuyerIssueDate(b.issueDate, b.idType, b.nationalityEn, b.nationalityAr);
    const expiryDateStr = toDmy(b.expiryDate);
    const phoneVal = (b.phone || '').trim();
    const emailVal = (b.email || '').trim();

    const textDualRow = (
      lblEn: string,
      valEn: string,
      valAr: string,
      lblAr: string,
      alwaysShow = false
    ) => {
      if (!alwaysShow && !valEn.trim() && !valAr.trim()) return '';
      return `
      <tr>
        <th class="q-lbl-en" dir="ltr">${esc(lblEn)}</th>
        <td class="q-val-en" dir="ltr">${esc(valEn) || '&nbsp;'}</td>
        <td class="q-val-ar ar" dir="rtl">${valAr ? arSafe(esc(valAr)) : '&nbsp;'}</td>
        <th class="q-lbl-ar ar" dir="rtl">${arSafe(esc(lblAr))}</th>
      </tr>`;
    };

    const ltrCodeDualRow = (lblEn: string, val: string, lblAr: string) => {
      if (!val.trim()) return '';
      return `
      <tr>
        <th class="q-lbl-en" dir="ltr">${esc(lblEn)}</th>
        <td class="q-val-en mono" dir="ltr">${esc(val)}</td>
        <td class="q-val-ar mono" dir="rtl"><span class="ltr-in-ar" dir="ltr">${esc(val)}</span></td>
        <th class="q-lbl-ar ar" dir="rtl">${esc(lblAr)}</th>
      </tr>`;
    };

    const dateDualRow = (lblEn: string, valDate: string, lblAr: string) => {
      if (!valDate.trim()) return '';
      return `
      <tr>
        <th class="q-lbl-en" dir="ltr">${esc(lblEn)}</th>
        <td class="q-val-en mono" dir="ltr"><span class="ltr-in-ar" dir="ltr">${esc(valDate)}</span></td>
        <td class="q-val-ar mono" dir="rtl"><span class="ltr-in-ar" dir="ltr">${esc(valDate)}</span></td>
        <th class="q-lbl-ar ar" dir="rtl">${esc(lblAr)}</th>
      </tr>`;
    };

    rows.push(`
      <tr class="bi-row span-row" data-keep-page1="1" data-section="parties">
        <td colspan="2" class="span-cell">
          <table class="quad-tbl">
            <colgroup>
              <col style="width:16%" />
              <col style="width:34%" />
              <col style="width:34%" />
              <col style="width:16%" />
            </colgroup>
            <tbody>
              ${textDualRow('Name:', nameEn, nameAr, 'الاسم:', true)}
              ${textDualRow('Nationality:', natEn, natAr, 'الجنسية:')}
              ${ltrCodeDualRow(idLabelEn, idVal, idLabelAr)}
              ${dateDualRow('Date of issue:', issueDateStr, 'تاريخ الإصدار:')}
              ${dateDualRow('Date of expiry:', expiryDateStr, 'تاريخ انتهاء الصلاحية:')}
              ${textDualRow('Address:', addrEn, addrAr, 'العنوان:')}
              ${ltrCodeDualRow('Tel No.:', phoneVal, 'هاتف رقم:')}
              ${ltrCodeDualRow('Email:', emailVal, 'البريد الإلكتروني:')}
            </tbody>
          </table>
        </td>
      </tr>
    `);
  });

  const primaryBuyer = buyers[0];
  const isFemale = primaryBuyer ? detectBuyerGender(primaryBuyer) === 'female' : false;
  const arBuyerLabel = buyers.length > 1
    ? '(يشار إليهم في هذا العقد بالطرف الثاني أو المشترين)'
    : isFemale
      ? '(يشار إليها في هذا العقد بالطرف الثاني أو المشترية)'
      : '(يشار إليه في هذا العقد بالطرف الثاني أو المشتري)';

  const tailPairs: [string, string][] = [
    [
      buyers.length > 1
        ? '(Hereinafter referred to in this contract as the Second Party or the Buyers)'
        : '(Hereinafter referred to in this contract as the Second Party or the Buyer)',
      arBuyerLabel,
    ],
    [
      '(Hereinafter referred to collectively as the Two Parties)',
      '(يشار إليهما معاً بالطرفين)',
    ],
  ];
  tailPairs.forEach(([enNote, arNote]) => {
    rows.push(`
      <tr class="bi-row" data-keep-page1="1" data-section="parties">
        <td class="col-en" dir="ltr"><p class="note">${esc(enNote)}</p></td>
        <td class="col-ar ar" dir="rtl"><p class="note">${arSafe(esc(arNote))}</p></td>
      </tr>
    `);
  });

  return rows.join('\n');
}

/**
 * Renders the Bank Accounts block as a minimal-border 4-column bilingual table.
 */
function renderBankQuadTableHtml(kvPairs: Array<{ en: ContractItem; ar: ContractItem }>): string {
  const trs = kvPairs
    .map(({ en, ar }) => {
      const pEn = parseKvPair(en.x);
      const pAr = parseKvPair(ar.x);
      const isSameCode =
        pEn.val.replace(/\s+/g, '') === pAr.val.replace(/\s+/g, '') && pEn.val.length > 0;
      const isCurrencyHead = pEn.key.toLowerCase().includes('currency');

      if (isSameCode) {
        return `<tr class="${isCurrencyHead ? 'bank-cur-row' : ''}">
          <th class="q-lbl-en" dir="ltr">${esc(pEn.key)}:</th>
          <td colspan="2" class="q-val-mid mono" dir="ltr">${esc(pEn.val)}</td>
          <th class="q-lbl-ar ar" dir="rtl">${arSafe(esc(pAr.key))}:</th>
        </tr>`;
      }

      return `<tr class="${isCurrencyHead ? 'bank-cur-row' : ''}">
        <th class="q-lbl-en" dir="ltr">${esc(pEn.key)}:</th>
        <td class="q-val-en" dir="ltr">${esc(pEn.val)}</td>
        <td class="q-val-ar ar" dir="rtl">${arSafe(esc(pAr.val))}</td>
        <th class="q-lbl-ar ar" dir="rtl">${arSafe(esc(pAr.key))}:</th>
      </tr>`;
    })
    .join('\n');

  return `
    <tr class="bi-row span-row">
      <td colspan="2" class="span-cell">
        <table class="quad-tbl bank-quad">
          <colgroup>
            <col style="width:20%" />
            <col style="width:30%" />
            <col style="width:30%" />
            <col style="width:20%" />
          </colgroup>
          <tbody>
            ${trs}
          </tbody>
        </table>
      </td>
    </tr>
  `;
}

function renderCellItem(item: ContractItem | undefined, lang: 'en' | 'ar', t: Record<string, string>): string {
  if (!item) return '&nbsp;';
  const isPreamble =
    (lang === 'en' && item.x.trim() === 'Preamble') ||
    (lang === 'ar' && item.x.trim() === 'تمهيد');
  if (isPreamble) {
    return `<h2 class="preamble">${fillTokens(item.x, t, lang)}</h2>`;
  }
  if (item.t === 'party') {
    return `<h2 class="party">${fillTokens(item.x, t, lang)}</h2>`;
  }
  if (item.t === 'article') {
    return `<h2>${fillTokens(item.x.replace(/\s*\|\s*/, ' | '), t, lang)}</h2>`;
  }
  if (item.t === 'sub') {
    return `<h3>${fillTokens(item.x, t, lang)}</h3>`;
  }
  if (item.t === 'note') {
    return `<p class="note">${fillTokens(item.x, t, lang)}</p>`;
  }
  if (item.t === 'li') {
    return `<div class="bi-li"><span class="bullet">•</span><span>${fillTokens(item.x, t, lang)}</span></div>`;
  }
  return `<p>${fillTokens(item.x, t, lang)}</p>`;
}

function renderAlignedBilingualBody(
  enItems: ContractItem[],
  arItems: ContractItem[],
  buyers: ContractBuyer[],
  t: Record<string, string>
): string {
  const rows: string[] = [];
  const total = Math.max(enItems.length, arItems.length);
  let kvBuffer: Array<{ en: ContractItem; ar: ContractItem }> = [];
  let insertedBuyers = false;
  let currentSection: 'parties' | 'preamble' | 'articles' = 'parties';

  const flushKv = () => {
    if (kvBuffer.length > 0) {
      rows.push(renderBankQuadTableHtml(kvBuffer));
      kvBuffer = [];
    }
  };

  for (let i = 0; i < total; i++) {
    const enIt = enItems[i];
    const arIt = arItems[i];

    if (enIt?.t === 'kv' && arIt?.t === 'kv') {
      kvBuffer.push({ en: enIt, ar: arIt });
      continue;
    }

    flushKv();

    const isPreambleRow =
      enIt?.x.trim() === 'Preamble' || arIt?.x.trim() === 'تمهيد';

    if (!insertedBuyers && isPreambleRow) {
      rows.push(renderBuyerRowsHtml(buyers));
      insertedBuyers = true;
      currentSection = 'preamble';
    } else if (
      currentSection === 'preamble' &&
      (enIt?.t === 'article' || arIt?.t === 'article')
    ) {
      currentSection = 'articles';
    }

    const keepP1Attr =
      currentSection === 'parties'
        ? ' data-keep-page1="1" data-section="parties"'
        : ` data-section="${currentSection}"`;

    const enText = enIt?.x || '';
    const arText = arIt?.x || '';

    let forceBreakAttr = '';

    const isHead =
      enIt?.t === 'party' ||
      arIt?.t === 'party' ||
      enIt?.t === 'article' ||
      arIt?.t === 'article' ||
      isPreambleRow;

    const isSub = enIt?.t === 'sub' || arIt?.t === 'sub';
    const rowClass = isHead ? 'bi-row head-row' : isSub ? 'bi-row sub-row' : 'bi-row';

    if (isHead) {
      rows.push(`
        <tr class="${rowClass}"${keepP1Attr}${forceBreakAttr}>
          <td colspan="2" class="head-span-cell">
            <div class="bi-head-pair">
              <div class="bi-head-col en" dir="ltr">${renderCellItem(enIt, 'en', t)}</div>
              <div class="bi-head-col ar" dir="rtl">${renderCellItem(arIt, 'ar', t)}</div>
            </div>
          </td>
        </tr>
      `);
    } else {
      rows.push(`
        <tr class="${rowClass}"${keepP1Attr}${forceBreakAttr}>
          <td class="col-en" dir="ltr">${renderCellItem(enIt, 'en', t)}</td>
          <td class="col-ar ar" dir="rtl">${renderCellItem(arIt, 'ar', t)}</td>
        </tr>
      `);
    }
  }

  flushKv();
  return rows.join('\n');
}

function renderAnnexUnitPlanHtml(plan: FloorPlanSpec, origin: string, isPaper = false): string {
  const rawImg = toPaperUnitPlanSrc(plan.annexImageSrc || plan.imageSrc || '', isPaper);
  const imgSrc = rawImg
    ? rawImg.startsWith('http') || rawImg.startsWith('data:')
      ? rawImg
      : `${origin}${rawImg.startsWith('/') ? '' : '/'}${rawImg}`
    : '';

  if (!imgSrc) {
    return `<div class="annex1-drawing-container"><span style="color:#71717a">Unit plan to be attached</span></div>`;
  }

  const vbW = plan.annexViewBoxWidth || plan.viewBoxWidth || 1514;
  const vbH = plan.annexViewBoxHeight || plan.viewBoxHeight || 1073;
  const k = vbW / 1514;
  const polyPts = plan.annexPolygonPoints || plan.polygonPoints || '';
  const calloutX = plan.annexCalloutX !== undefined ? plan.annexCalloutX : plan.calloutX;
  const calloutY = plan.annexCalloutY !== undefined ? plan.annexCalloutY : plan.calloutY;
  const pillWidth = Math.max(204, (plan.calloutLabel || '').length * 11.8 + 26) * k;
  const pillHeight = 32 * k;

  const pergolasSvg = (plan.pergolaPoints || [])
    .map(
      (pts) =>
        `<polyline points="${esc(pts)}" fill="none" stroke="${isPaper ? '#000000' : '#3b82f6'}" stroke-width="${(3.0 * k).toFixed(2)}" stroke-dasharray="${(10 * k).toFixed(1)} ${(6 * k).toFixed(1)}" stroke-linejoin="round" />`
    )
    .join('');

  const calloutSvg = plan.calloutLabel
    ? `<g>
        <rect x="${(calloutX - pillWidth / 2).toFixed(2)}" y="${(calloutY - pillHeight / 2).toFixed(2)}" width="${pillWidth.toFixed(2)}" height="${pillHeight.toFixed(2)}" rx="${(6.5 * k).toFixed(2)}" fill="${isPaper ? '#000000' : '#1d4ed8'}" />
        <text x="${calloutX.toFixed(2)}" y="${(calloutY + 6.2 * k).toFixed(2)}" text-anchor="middle" fill="#ffffff" font-size="${(18.5 * k).toFixed(2)}" font-weight="bold" font-family="Arial, Helvetica, sans-serif">${esc(plan.calloutLabel)}</text>
      </g>`
    : '';

  const hasSvgOverlay = Boolean(polyPts || calloutSvg || pergolasSvg);

  if (!hasSvgOverlay) {
    return `
      <div class="annex1-drawing-container">
        <div class="annex1-drawing-stage" style="aspect-ratio: ${vbW} / ${vbH};">
          <img src="${esc(imgSrc)}" alt="Unit Architectural Plan" />
        </div>
      </div>
    `;
  }

  return `
    <div class="annex1-drawing-container">
      <div class="annex1-drawing-stage" style="aspect-ratio: ${vbW} / ${vbH};">
        <img src="${esc(imgSrc)}" alt="Unit Architectural Plan" />
        <svg viewBox="0 0 ${vbW} ${vbH}" preserveAspectRatio="xMidYMid meet">
          ${pergolasSvg}
          ${
            polyPts
              ? `<polygon
            points="${esc(polyPts)}"
            fill="none"
            stroke="rgba(255, 255, 255, 0.82)"
            stroke-width="${(6.6 * k).toFixed(2)}"
            stroke-linejoin="round"
            stroke-linecap="round"
          />
          <polygon
            points="${esc(polyPts)}"
            fill="${isPaper ? 'none' : 'rgba(37, 99, 235, 0.10)'}"
            stroke="${isPaper ? '#000000' : '#2563eb'}"
            stroke-width="${(4.2 * k).toFixed(2)}"
            stroke-linejoin="round"
            stroke-linecap="round"
          />`
              : ''
          }
          ${calloutSvg}
        </svg>
      </div>
    </div>
  `;
}

/**
 * Renders unboxed minimal signature lines in ONE single aligned horizontal row
 * at the bottom of EVERY page of the contract & annexes (ordered right-to-left):
 *   - 1 buyer:  [Second Party / Buyer (Left)] | [First Party / Seller (Right)]
 *   - 2 buyers: [Second Party / Joint Buyer (Left)] | [Second Party / Primary Buyer (Center)] | [First Party / Seller (Right)]
 */
function renderSignaturesHtml(buyers: ContractBuyer[]): string {
  const isMultiBuyer = buyers.length > 1;
  const totalCols = 1 + Math.max(1, buyers.length);

  const firstPartyHtml = `
      <div class="sig-box">
        <div class="sig-blank-area"></div>
        <div class="sig-line"></div>
        <div class="sig-sub${isMultiBuyer ? ' sig-sub-multi' : ''}">
          <b dir="ltr">First Party / Seller</b>
          <b class="ar sig-ar-lbl" dir="rtl" lang="ar">${arSafe('الطرف الأول / البائع')}</b>
        </div>
      </div>`;

  const buyerColsLeftToRightHtml = !isMultiBuyer
    ? `
      <div class="sig-box">
        <div class="sig-blank-area"></div>
        <div class="sig-line"></div>
        <div class="sig-sub">
          <b dir="ltr">Second Party / Buyer</b>
          <b class="ar sig-ar-lbl" dir="rtl" lang="ar">${arSafe('الطرف الثاني / المشتري')}</b>
        </div>
      </div>`
    : buyers
        .map((_, idx) => ({ idx }))
        .reverse()
        .map(({ idx }) => {
          const roleEn =
            idx === 0
              ? 'Primary Buyer'
              : buyers.length === 2
              ? 'Joint Buyer'
              : `Joint Buyer ${idx}`;
          const roleAr =
            idx === 0
              ? 'المشتري الأساسي'
              : buyers.length === 2
              ? 'المشتري المشارك'
              : `المشتري المشارك ${idx}`;
          return `
      <div class="sig-box">
        <div class="sig-blank-area"></div>
        <div class="sig-line"></div>
        <div class="sig-sub sig-sub-multi">
          <b dir="ltr">Second Party / ${esc(roleEn)}</b>
          <b class="ar sig-ar-lbl" dir="rtl" lang="ar">${arSafe(`الطرف الثاني / ${roleAr}`)}</b>
        </div>
      </div>`;
        })
        .join('');

  return `
    <div class="sig-grid${isMultiBuyer ? ' sig-grid-multi' : ''}" style="grid-template-columns: repeat(${totalCols}, minmax(0, 1fr));">
      ${buyerColsLeftToRightHtml}
      ${firstPartyHtml}
    </div>
  `;
}

function applyContractArticleOverrides(
  enRaw: ContractItem[],
  arRaw: ContractItem[],
  overrides?: Record<number, { enabled?: boolean; customEn?: string; customAr?: string }>
): { en: ContractItem[]; ar: ContractItem[] } {
  if (!overrides || Object.keys(overrides).length === 0) {
    return { en: enRaw, ar: arRaw };
  }

  function segment(items: ContractItem[]) {
    const segs: Array<{ id: number; items: ContractItem[] }> = [];
    let cur: { id: number; items: ContractItem[] } = { id: 0, items: [] };
    let artCount = 0;
    for (const it of items) {
      if (it.t === 'article') {
        artCount++;
        segs.push(cur);
        cur = { id: artCount, items: [it] };
      } else {
        cur.items.push(it);
      }
    }
    segs.push(cur);
    return segs;
  }

  const enSegs = segment(enRaw);
  const arSegs = segment(arRaw);

  const outEn: ContractItem[] = [...(enSegs[0]?.items || [])];
  const outAr: ContractItem[] = [...(arSegs[0]?.items || [])];

  const totalArts = Math.max(enSegs.length - 1, arSegs.length - 1);
  for (let i = 1; i <= totalArts; i++) {
    const ov = overrides[i];
    if (ov && ov.enabled === false) {
      continue; // Exclude article
    }
    const eSeg = enSegs[i];
    const aSeg = arSegs[i];
    if (!eSeg && !aSeg) continue;

    const thisEn: ContractItem[] = [];
    const thisAr: ContractItem[] = [];

    if (ov?.customEn?.trim()) {
      thisEn.push(eSeg ? eSeg.items[0] : { t: 'article', x: `Article ${i}` });
      const paragraphs = ov.customEn.trim().split(/(?:\n\s*\n|\n(?=\d+\.\d+))/);
      for (const p of paragraphs) {
        if (p.trim()) thisEn.push({ t: 'p', x: p.trim() });
      }
    } else if (eSeg) {
      thisEn.push(...eSeg.items);
    }

    if (ov?.customAr?.trim()) {
      thisAr.push(aSeg ? aSeg.items[0] : { t: 'article', x: `البند ${i}` });
      const paragraphs = ov.customAr.trim().split(/(?:\n\s*\n|\n(?=\d+\.\d+))/);
      for (const p of paragraphs) {
        if (p.trim()) thisAr.push({ t: 'p', x: p.trim() });
      }
    } else if (aSeg) {
      thisAr.push(...aSeg.items);
    }

    // Critical bilingual alignment guarantee: pad per-article items so Article i+1 starts in lockstep
    while (thisEn.length < thisAr.length) {
      thisEn.push({ t: 'p', x: '&nbsp;' });
    }
    while (thisAr.length < thisEn.length) {
      thisAr.push({ t: 'p', x: '&nbsp;' });
    }

    outEn.push(...thisEn);
    outAr.push(...thisAr);
  }

  return { en: outEn, ar: outAr };
}

export function buildContractHtml(
  unit: UnitDetails,
  buyers: ContractBuyer[],
  opts: ContractOptions,
  origin: string,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const isCustomer = mode === 'customer';
  const isPaper = mode === 'paper' || isCustomer;
  const price = unit.finalPriceEGP;
  const isCash = unit.paymentMode === 'cash';
  const paid = Math.max(0, Math.min(price, opts.paidEGP));
  const remaining = Math.max(0, price - paid);
  const maint = unit.maintenanceDepositEGP;
  const cd = new Date(`${opts.contractDate}T12:00:00`);
  const floor = floorWords(unit.floor, unit.unitNo);
  const unitDigits = unit.unitNo.includes('-')
    ? unit.unitNo.split('-').pop() || unit.unitNo
    : unit.unitNo;
  const buildingCode = unit.buildingCode || unit.unitNo.split('-')[0];

  const contractDateEn = toDmy(opts.contractDate);
  const contractDateAr = toRtlDmy(opts.contractDate);

  const stepMonths =
    unit.installmentFrequency === 'Monthly'
      ? 1
      : unit.installmentFrequency === 'Semi-Annual'
      ? 6
      : unit.installmentFrequency === 'Annual'
      ? 12
      : 3;

  const totalCount = unit.schedule.length;
  const effectiveSchedule: PaymentItem[] =
    isCash || totalCount === 0
      ? []
      : (() => {
          const defaultStartIso = unit.schedule[0]?.dueDate || '';
          const startIso =
            opts.firstInstallmentDate && /^\d{4}-\d{2}-\d{2}$/.test(opts.firstInstallmentDate)
              ? opts.firstInstallmentDate
              : defaultStartIso;
          const useCustomDates = Boolean(startIso && startIso !== defaultStartIso);
          const useCustomAmounts = Math.abs(remaining - unit.installmentsTotalEGP) > 2;

          if (opts.customScheduleLocked || (!useCustomDates && !useCustomAmounts)) {
            return unit.schedule;
          }

          const [sy, sm, sd] = (startIso || opts.contractDate)
            .split('-')
            .map((v) => Number(v));
          const basePerInst = Math.floor(remaining / totalCount);
          const delivIso = addMonthsToIso(opts.contractDate, opts.deliveryMonths || 30);

          let markedDelivery = false;
          return unit.schedule.map((orig, idx) => {
            let dueIso = orig.dueDate;
            if (useCustomDates && sy && sm && sd) {
              const dt = new Date(Date.UTC(sy, sm - 1 + idx * stepMonths, 1));
              const maxDay = new Date(
                Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)
              ).getUTCDate();
              dt.setUTCDate(Math.min(sd, maxDay));
              dueIso = dt.toISOString().slice(0, 10);
            }
            const amt =
              idx === totalCount - 1
                ? Math.max(0, remaining - basePerInst * (totalCount - 1))
                : basePerInst;
            const isDeliv =
              !markedDelivery && dueIso >= delivIso ? ((markedDelivery = true), true) : false;
            return {
              ...orig,
              dueDate: dueIso,
              formattedDueDate: toDmy(dueIso),
              amountEGP: useCustomAmounts ? amt : orig.amountEGP,
              isDeliveryMilestone: useCustomDates ? isDeliv : orig.isDeliveryMilestone,
            };
          });
        })();

  const poolMatch = (unit.rooms || [])
    .map((r) => `${r.name} ${r.dimensions}`)
    .join(' ')
    .match(/(\d+(?:\.\d+)?)\s*m²\s*Pool/i);
  const poolAreaSqm = poolMatch ? Number(poolMatch[1]) : 0;

  const extraAreaPartsEn: string[] = [];
  const extraAreaPartsAr: string[] = [];
  if (unit.roofAreaSqm > 0) {
    extraAreaPartsEn.push(`, in addition to a roof with an area of (${unit.roofAreaSqm}) square meters`);
    extraAreaPartsAr.push(`، بالإضافة إلى روف بمساحة (${unit.roofAreaSqm}) متراً مربعاً`);
  }
  if (unit.gardenAreaSqm > 0) {
    extraAreaPartsEn.push(`, in addition to a garden with an area of (${unit.gardenAreaSqm}) square meters`);
    extraAreaPartsAr.push(`، بالإضافة إلى حديقة بمساحة (${unit.gardenAreaSqm}) متراً مربعاً`);
  }
  if (poolAreaSqm > 0) {
    extraAreaPartsEn.push(`, in addition to a private swimming pool with an area of (${poolAreaSqm}) square meters`);
    extraAreaPartsAr.push(`، بالإضافة إلى حمام سباحة خاص بمساحة (${poolAreaSqm}) متراً مربعاً`);
  }

  const tokens: Record<string, string> = {
    price: opts.isDraft ? '[---,---,---]' : fmt(price),
    priceWordsEn: opts.isDraft ? '[Amount in words]' : amountInWordsEn(price),
    priceWordsAr: opts.isDraft ? '[المبلغ بالحروف]' : amountInWordsAr(price),
    paid: opts.isDraft ? '[---,---]' : fmt(paid),
    paidWordsEn: opts.isDraft ? '[Amount in words]' : amountInWordsEn(paid),
    paidWordsAr: opts.isDraft ? '[المبلغ بالحروف]' : amountInWordsAr(paid),
    remaining: opts.isDraft ? '[---,---,---]' : fmt(remaining),
    remainingWordsEn: opts.isDraft ? '[Amount in words]' : amountInWordsEn(remaining),
    remainingWordsAr: opts.isDraft ? '[المبلغ بالحروف]' : amountInWordsAr(remaining),
    maint: opts.isDraft ? '[---,---]' : fmt(maint),
    maintWordsEn: opts.isDraft ? '[Amount in words]' : amountInWordsEn(maint),
    maintWordsAr: opts.isDraft ? '[المبلغ بالحروف]' : amountInWordsAr(maint),
    unitDigits: opts.isDraft ? '[---]' : unitDigits,
    buildingCode: opts.isDraft ? '[--]' : buildingCode,
    floorEn: opts.isDraft ? '[Typical Floor]' : floor.en,
    floorAr: opts.isDraft ? '[الدور المتكرر]' : floor.ar,
    area: opts.isDraft ? '[---]' : String(unit.builtUpAreaSqm),
    extraAreaEn: opts.isDraft ? '' : extraAreaPartsEn.join(''),
    extraAreaAr: opts.isDraft ? '' : extraAreaPartsAr.join(''),
    deliveryMonths: String(opts.deliveryMonths),
    contractDate: opts.isDraft ? '[DD/MM/YYYY]' : contractDateEn,
    weekdayEn: opts.isDraft ? '[Weekday]' : WEEKDAYS_EN[cd.getDay()] || WEEKDAYS_EN[0],
    weekdayAr: opts.isDraft ? '[اليوم]' : WEEKDAYS_AR[cd.getDay()] || WEEKDAYS_AR[0],
  };

  const rawEn = getContractTemplateEn(isCash, unit.unitNo);
  const rawAr = getContractTemplateAr(isCash, unit.unitNo);
  const { en: finalEn, ar: finalAr } = applyContractArticleOverrides(
    rawEn,
    rawAr,
    opts.articleOverrides
  );

  const alignedRowsHtml = renderAlignedBilingualBody(
    finalEn,
    finalAr,
    buyers,
    tokens
  );

  const areaDisplayEn =
    unit.roofAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² + ${unit.roofAreaSqm} m² Roof`
      : unit.gardenAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² + ${unit.gardenAreaSqm} m² Garden`
      : `${unit.builtUpAreaSqm} m²`;

  const areaDisplayAr =
    unit.roofAreaSqm > 0
      ? `${unit.builtUpAreaSqm} م² + ${unit.roofAreaSqm} م² روف`
      : unit.gardenAreaSqm > 0
      ? `${unit.builtUpAreaSqm} م² + ${unit.gardenAreaSqm} م² حديقة`
      : `${unit.builtUpAreaSqm} م²`;

  const specRowsHtml = [
    `<tr class="spec-row">
      <th class="q-lbl-en" dir="ltr">Unit No.:</th>
      <td colspan="2" class="q-val-mid mono bold" style="text-align: center;">${esc(unit.unitNo)}</td>
      <th class="q-lbl-ar ar" dir="rtl">رقم الوحدة:</th>
    </tr>`,
    `<tr class="spec-row">
      <th class="q-lbl-en" dir="ltr">Building:</th>
      <td colspan="2" class="q-val-mid mono" style="text-align: center;">${esc(buildingCode)}</td>
      <th class="q-lbl-ar ar" dir="rtl">المبنى:</th>
    </tr>`,
    `<tr class="spec-row">
      <th class="q-lbl-en" dir="ltr">Unit Type:</th>
      <td class="q-val-en" dir="ltr">${esc(unit.unitType)}</td>
      <td class="q-val-ar ar" dir="rtl">${arSafe(esc(translateUnitTypeAr(unit.unitType)))}</td>
      <th class="q-lbl-ar ar" dir="rtl">نوع الوحدة:</th>
    </tr>`,
    `<tr class="spec-row">
      <th class="q-lbl-en" dir="ltr">Floor:</th>
      <td class="q-val-en" dir="ltr">${esc(floor.en)}</td>
      <td class="q-val-ar ar" dir="rtl">${esc(floor.ar)}</td>
      <th class="q-lbl-ar ar" dir="rtl">الدور:</th>
    </tr>`,
    `<tr class="spec-row">
      <th class="q-lbl-en" dir="ltr">Built-up Area (m²):</th>
      <td class="q-val-en mono" dir="ltr">${unit.builtUpAreaSqm} m²</td>
      <td class="q-val-ar ar" dir="rtl"><span class="ltr-in-ar" dir="ltr">${unit.builtUpAreaSqm}</span> م²</td>
      <th class="q-lbl-ar ar" dir="rtl">${arSafe('المساحة المبنية (م²):')}</th>
    </tr>`,
    ...(unit.roofAreaSqm > 0
      ? [
          `<tr class="spec-row">
      <th class="q-lbl-en" dir="ltr">Roof Area (m²):</th>
      <td class="q-val-en mono" dir="ltr">${unit.roofAreaSqm} m²</td>
      <td class="q-val-ar ar" dir="rtl"><span class="ltr-in-ar" dir="ltr">${unit.roofAreaSqm}</span> م²</td>
      <th class="q-lbl-ar ar" dir="rtl">${arSafe('مساحة الروف (م²):')}</th>
    </tr>`,
        ]
      : []),
    ...(unit.gardenAreaSqm > 0
      ? [
          `<tr class="spec-row">
      <th class="q-lbl-en" dir="ltr">Garden Area (m²):</th>
      <td class="q-val-en mono" dir="ltr">${unit.gardenAreaSqm} m²</td>
      <td class="q-val-ar ar" dir="rtl"><span class="ltr-in-ar" dir="ltr">${unit.gardenAreaSqm}</span> م²</td>
      <th class="q-lbl-ar ar" dir="rtl">${arSafe('مساحة الحديقة (م²):')}</th>
    </tr>`,
        ]
      : []),
    ...(poolAreaSqm > 0
      ? [
          `<tr class="spec-row">
      <th class="q-lbl-en" dir="ltr">Pool Area (m²):</th>
      <td class="q-val-en mono" dir="ltr">${poolAreaSqm} m²</td>
      <td class="q-val-ar ar" dir="rtl"><span class="ltr-in-ar" dir="ltr">${poolAreaSqm}</span> م²</td>
      <th class="q-lbl-ar ar" dir="rtl">${arSafe('مساحة حمام السباحة (م²):')}</th>
    </tr>`,
        ]
      : []),
  ].join('\n');

  const freshPlans = getFloorPlansForUnit(
    unit.unitNo,
    unit.builtUpAreaSqm,
    unit.roofAreaSqm,
    {
      isStudio: unit.bedrooms === 0,
      floorText: unit.floor,
      buildingCode: unit.buildingCode,
    }
  );
  const rawPlans = freshPlans.length > 0 ? freshPlans : unit.floorPlans || [];
  const annexUnitPlan =
    rawPlans.find((p) => p.id.startsWith('unit-plan-')) ||
    rawPlans.find((p) => Boolean(p.annexTitle)) ||
    rawPlans.find((p) => !p.id.startsWith('floor-plan-') && !p.title?.toLowerCase().includes('floor plan')) ||
    rawPlans[0];
  const floorPlansHtml = annexUnitPlan
    ? renderAnnexUnitPlanHtml(annexUnitPlan, origin, isPaper)
    : `<div class="annex1-drawing-container"><span style="color:#71717a">Unit plan to be attached</span></div>`;

  const letterheadTopHtml = `<div class="lh-top" dir="ltr" style="visibility:${isPaper ? 'hidden' : 'visible'}">
        ${renderBrandHeaderInnerHtml(origin)}
      </div>`;

  const signaturesBlockHtml = renderSignaturesHtml(buyers);

  const footerUnitEn = opts.isDraft ? '[---]' : esc(unit.unitNo);
  const footerUnitAr = opts.isDraft ? '[---]' : esc(unit.unitNo);

  const brandFootHtml = renderBrandFooterLineHtml(
    `Selena Development · Veranda Sahl Hasheesh · Sale Contract · Unit ${footerUnitEn} · <span class="pg-en"></span>`,
    `سيلينا للتطوير العقاري · فيراندا سهل حشيش · عقد بيع · الوحدة ${footerUnitAr} · <span class="pg-ar"></span>`
  );

  const pageBottomTemplateHtml = `
    <div class="page-bottom">
      ${signaturesBlockHtml}
      <div class="lh-foot-contract">
        ${brandFootHtml}
      </div>
    </div>
  `;

  const computedDelivIso = addMonthsToIso(opts.contractDate, opts.deliveryMonths || 30);
  const rawMaintDate = computedDelivIso || unit.deliveryDate || unit.formattedDeliveryDate;
  const maintDueEn = toDmy(rawMaintDate) || toDmy(computedDelivIso);
  const maintDueAr = toRtlDmy(maintDueEn);

  const freqMeta = getInstallmentFrequencyMeta(unit.installmentFrequency);
  const freqAr = FREQ_AR[unit.installmentFrequency] || unit.installmentFrequency;
  const schedTotal = effectiveSchedule.reduce((s, p) => s + p.amountEGP, 0);
  const schedTotalPct =
    price > 0 ? `${Number(((schedTotal / price) * 100).toFixed(2))}%` : '0%';
  const paidPctNum = price > 0 ? Number(((paid / price) * 100).toFixed(1)) : 0;
  const paidPctStr = `${paidPctNum}%`;
  const perInstEgp = effectiveSchedule[0]?.amountEGP || 0;

  // 4 Minimal-Border Bilingual KPI Cells + Delivery/Contract Strip for Annex 2
  const annex2SummaryHtml = `
    <div class="a2-kpi-grid">
      <div class="a2-kpi-cell">
        <div class="a2-kpi-lbl">
          <span dir="ltr">${unit.discountEGP > 0 ? `Final Price (-${unit.discountPercent}%)` : 'Unit Price'}</span>
        </div>
        <div class="a2-kpi-val mono">${fmt(price)} EGP</div>
        <div class="a2-kpi-sub">${
          unit.discountEGP > 0
            ? `Unit Price: ${fmt(unit.unitPriceEGP)} EGP`
            : `Unit Price: ${fmt(unit.unitPriceEGP)} EGP`
        }</div>
      </div>

      <div class="a2-kpi-cell">
        <div class="a2-kpi-lbl">
          <span dir="ltr">${isCash ? 'Full Payment (Cash)' : `Down Payment (${paidPctStr})`}</span>
        </div>
        <div class="a2-kpi-val mono">${fmt(paid)} EGP</div>
        <div class="a2-kpi-sub">Contract: ${esc(contractDateEn)}</div>
      </div>

      <div class="a2-kpi-cell">
        <div class="a2-kpi-lbl">
          <span dir="ltr">${isCash ? `Cash Discount (${unit.cashDiscountPercent}%)` : `Installments (${effectiveSchedule.length})`}</span>
        </div>
        <div class="a2-kpi-val mono">${
          isCash
            ? `- ${fmt(unit.discountEGP)} EGP`
            : `${fmt(schedTotal)} EGP`
        }</div>
        <div class="a2-kpi-sub">${
          isCash
            ? 'Settled at contract signing'
            : `${effectiveSchedule.length} Equal Quarters`
        }</div>
      </div>

      <div class="a2-kpi-cell">
        <div class="a2-kpi-lbl">
          <span dir="ltr">Maintenance (${unit.maintenancePercent}%)</span>
        </div>
        <div class="a2-kpi-val mono">${fmt(maint)} EGP</div>
        <div class="a2-kpi-sub">Due on Delivery</div>
      </div>
    </div>

    <div class="a2-deliv-strip">
      <div dir="ltr"><b>Unit:</b> ${esc(unit.unitNo)} · <b>Contract Date:</b> ${esc(contractDateEn)}<br /><b>Scheduled Delivery:</b> ${esc(maintDueEn)} (${opts.deliveryMonths} Months)</div>
      <div class="ar" dir="rtl"><b>الوحدة:</b> ${arSafe(`(${esc(unit.unitNo)})`)} · <b>تاريخ التعاقد:</b> <span class="ltr-in-ar" dir="ltr">${esc(contractDateAr)}</span><br /><b>موعد التسليم:</b> <span class="ltr-in-ar" dir="ltr">${esc(maintDueAr)}</span> (${arSafe(`${opts.deliveryMonths} شهراً`)})</div>
    </div>
  `;

  const renderSingleColAnnex2Table = (
    slice: PaymentItem[],
    includeTotal: boolean
  ): string => {
    const densityCls =
      slice.length > 25 ? ' compact' : slice.length > 20 ? ' medium' : ' spacious';
    const rowsMarkup = slice
      .map((p) => {
        const pctStr = `${price > 0 ? ((p.amountEGP / price) * 100).toFixed(2) : '0.00'}%`;
        const dueEn = toDmy(p.dueDate) || p.formattedDueDate;
        const lblEn = formatInstallmentLabelEn(p.installmentNumber);
        const lblAr = formatInstallmentLabelAr(p.installmentNumber);

        return `<tr class="${p.isDeliveryMilestone ? 'deliv-ms' : ''}">
          <td class="a2-c-inst">
            <div class="a2-inst-split">
              <b dir="ltr">${esc(lblEn)}</b>
              <span class="a2-inst-ar ar" dir="rtl">${arSafe(esc(lblAr))}</span>
            </div>
          </td>
          <td class="a2-c-date mono">${esc(dueEn)}</td>
          <td class="a2-c-pct mono">${esc(pctStr)}</td>
          <td class="a2-c-amt mono bold">${fmt(p.amountEGP)} EGP</td>
        </tr>`;
      })
      .join('\n');

    const totalRowMarkup = includeTotal
      ? `<tr class="a2-tot-row">
          <td class="a2-c-inst">
            <div class="a2-inst-split">
              <b dir="ltr">Total Installments (${effectiveSchedule.length})</b>
              <span class="a2-inst-ar ar" dir="rtl">${arSafe(`إجمالي الأقساط (${effectiveSchedule.length})`)}</span>
            </div>
          </td>
          <td class="a2-c-date">&nbsp;</td>
          <td class="a2-c-pct mono bold">${esc(schedTotalPct)}</td>
          <td class="a2-c-amt mono bold">${fmt(schedTotal)} EGP</td>
        </tr>`
      : '';

    return `
      <table class="a2-sched-tbl${densityCls}" dir="ltr">
        <colgroup>
          <col style="width:47.5%" />
          <col style="width:19.5%" />
          <col style="width:13.5%" />
          <col style="width:19.5%" />
        </colgroup>
        <thead>
          <tr>
            <th class="a2-c-inst">
              <div class="a2-inst-split">
                <span dir="ltr">Description</span>
                <span class="bi-sep">/</span>
                <span class="ar" dir="rtl">الوصف</span>
              </div>
            </th>
            <th class="a2-c-date"><span dir="ltr">Due Date</span></th>
            <th class="a2-c-pct"><span dir="ltr">Percentage</span></th>
            <th class="a2-c-amt"><span dir="ltr">Amount (EGP)</span></th>
          </tr>
        </thead>
        <tbody>
          ${rowsMarkup}
          ${totalRowMarkup}
        </tbody>
      </table>`;
  };

  // Paginate Annex 2 cleanly onto continuation page(s) when schedule > 28 rows
  const annex2Slices: Array<{ rows: PaymentItem[]; isFirst: boolean; isLast: boolean }> = [];
  if (isCash || effectiveSchedule.length === 0) {
    annex2Slices.push({ rows: [], isFirst: true, isLast: true });
  } else if (effectiveSchedule.length <= 28) {
    annex2Slices.push({ rows: effectiveSchedule, isFirst: true, isLast: true });
  } else {
    const firstCap = 24;
    const nextCap = 30;
    annex2Slices.push({
      rows: effectiveSchedule.slice(0, firstCap),
      isFirst: true,
      isLast: false,
    });
    let offset = firstCap;
    while (offset < effectiveSchedule.length) {
      const slice = effectiveSchedule.slice(offset, offset + nextCap);
      offset += nextCap;
      annex2Slices.push({
        rows: slice,
        isFirst: false,
        isLast: offset >= effectiveSchedule.length,
      });
    }
  }

  const buyerNames = buyers
    .map((b) => b.nameEn || b.nameAr)
    .filter(Boolean)
    .join(' & ');
  const title = `${opts.isDraft ? 'Draft Sale Contract' : 'Sale Contract'} - ${unit.unitNo}${buyerNames ? ' - ' + buyerNames : ''}`;

  const unitTitleEn = opts.isDraft ? '[---] (DRAFT)' : `(${esc(unit.unitNo)})`;
  const unitTitleAr = opts.isDraft ? '[---] (مسودة)' : `(${esc(unit.unitNo)})`;

  const page1MastheadHtml = `
    <div class="doc-masthead">
      <div class="mh-row mh-title-row">
        <h1 class="mh-en" dir="ltr">Sale Contract of Unit ${unitTitleEn}</h1>
        <h1 class="mh-ar ar" dir="rtl">${arSafe(`عقد بيع وحدة ${unitTitleAr}`)}</h1>
      </div>
      <div class="mh-row mh-sub-row">
        <div class="mh-en hsub hsub-veranda" dir="ltr"><b>Veranda Sahl Hasheesh · Hurghada · Red Sea</b></div>
        <div class="mh-ar hsub hsub-veranda ar" dir="rtl"><b>فيراندا سهل حشيش · الغردقة · البحر الأحمر</b></div>
      </div>
    </div>
    <div class="rule"></div>
  `;

  const watermarkHtml = opts.isDraft
    ? '<div class="draft-watermark" aria-hidden="true">DRAFT COPY · مسودة</div>'
    : '';

  const annex2PagesHtml = annex2Slices
    .map((sl, sIdx) => {
      const contEn = !sl.isFirst ? ' · Continued' : '';
      const contAr = !sl.isFirst ? ' · تابع' : '';
      return `
  <!-- ANNEX NO. (2) PAGE ${sIdx + 1} -->
  <div class="a4-page annex-page annex-2-page" id="${sIdx === 0 ? 'annex-2-page' : `annex-2-page-${sIdx + 1}`}">
    ${watermarkHtml}
    <div class="page-top">
      ${letterheadTopHtml}
      <div class="doc-masthead annex2-masthead">
        <div class="mh-row mh-title-row">
          <h1 class="mh-en" dir="ltr">Annex No. (2)${contEn}</h1>
          <h1 class="mh-ar ar" dir="rtl">${arSafe(`الملحق رقم (2)${contAr}`)}</h1>
        </div>
        <div class="mh-row mh-sub-row">
          <div class="mh-en hsub" dir="ltr"><b>${
            isCash
              ? 'Cash Payment Summary'
              : `Payment Plan · ${unit.installmentYears} ${
                  unit.installmentYears === 1 ? 'Year' : 'Years'
                } (${esc(unit.installmentFrequency)})`
          }</b>${!sl.isFirst ? ` · Unit (${esc(unit.unitNo)})` : ''}</div>
          <div class="mh-ar hsub ar" dir="rtl"><b>${
            isCash
              ? 'ملخص الدفع النقدي'
              : arSafe(
                  `خطة السداد · ${
                    unit.installmentYears === 1
                      ? 'سنة واحدة'
                      : unit.installmentYears === 2
                      ? 'سنتان'
                      : unit.installmentYears <= 10
                      ? `${unit.installmentYears} سنوات`
                      : `${unit.installmentYears} سنة`
                  } (${esc(freqAr)})`
                )
          }</b>${!sl.isFirst ? ` · ${arSafe(`وحدة (${esc(unit.unitNo)})`)}` : ''}</div>
        </div>
        <div class="mh-row mh-sub-row mh-date-row">
          <div class="mh-en hsub hsub-date" dir="ltr">Date: ${esc(contractDateEn)}</div>
          <div class="mh-ar hsub hsub-date ar" dir="rtl">التاريخ: <span class="ltr-in-ar" dir="ltr">${esc(contractDateAr)}</span></div>
        </div>
      </div>
      <div class="rule"></div>
    </div>

    <div class="page-body">
      ${sl.isFirst ? annex2SummaryHtml : ''}
      ${
        isCash
          ? `<div class="a2-cash-note">
              <div dir="ltr"><b>Full Cash Settlement:</b> Total final price of <b>${fmt(price)} EGP</b> settled upon contract signing (${esc(contractDateEn)}). Maintenance deposit of <b>${fmt(maint)} EGP</b> (${unit.maintenancePercent}%) due upon unit delivery (${esc(maintDueEn)}).</div>
              <div class="ar" dir="rtl"><b>سداد نقدي كامل:</b> تم سداد كامل ثمن الوحدة وقدره <b>${fmt(price)} ج.م</b> عند التعاقد (<span class="ltr-in-ar" dir="ltr">${esc(contractDateAr)}</span>). تستحق وديعة الصيانة وقدرها <b>${fmt(maint)} ج.م</b> (${unit.maintenancePercent}%) عند الاستلام (<span class="ltr-in-ar" dir="ltr">${esc(maintDueAr)}</span>).</div>
            </div>`
          : sl.rows.length > 0
          ? renderSingleColAnnex2Table(sl.rows, sl.isLast)
          : ''
      }
    </div>

    ${pageBottomTemplateHtml}
  </div>`;
    })
    .join('\n');

  const bleedLeft = isCustomer ? '38.1mm' : '25.4mm';

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${esc(title)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" />
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td, th { vertical-align: middle; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    color: ${isPaper ? '#000000' : '#09090b'};
    font-size: 14px;
    line-height: 1.4;
  }
  ${buildBrandHeaderFooterCss()}
  ${
    isPaper
      ? `body.paper-mode, body.paper-mode * { color: #000000 !important; }`
      : ''
  }
  .ar {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 12.6px;
    line-height: 1.48;
  }
  .mono {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-variant-numeric: tabular-nums;
  }
  .ar.mono, .ar .mono {
    font-family: Calibri, 'Carlito', 'IBM Plex Sans Arabic', Arial, Helvetica, sans-serif;
    font-variant-numeric: tabular-nums;
  }
  .ar-paren-lock {
    white-space: nowrap;
    display: inline-block;
  }
  .ltr-in-ar {
    font-family: Calibri, 'Carlito', 'IBM Plex Sans Arabic', Arial, Helvetica, sans-serif;
    direction: ltr;
    unicode-bidi: isolate;
    display: inline;
    text-align: left;
    padding: 0;
  }
  .bold { font-weight: 700; }

  .a4-page {
    --lh-bleed-left: ${bleedLeft};
    width: 210mm;
    height: 297mm;
    margin: 0 auto;
    padding: ${
      isCustomer
        ? '20mm 12.7mm 10.5mm 38.1mm'
        : isPaper
        ? '20mm 25.4mm 10.5mm 25.4mm'
        : '15mm 25.4mm 10.5mm 25.4mm'
    };
    background: #ffffff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
  }
  .a4-page:last-of-type {
    page-break-after: auto;
    break-after: auto;
  }
  .page-top { flex-shrink: 0; }
  .page-body { flex: 1 1 auto; min-height: 0; overflow: hidden; position: relative; }
  .page-bottom { flex-shrink: 0; padding-top: 4.5mm; }

  .lh-top {
    display: flex;
    min-height: 10mm;
    align-items: center;
    justify-content: space-between;
    /* Standardized: 20.0mm top + 10.0mm logo + 10.0mm gap = 40.0mm across Branded & Plain */
    margin-bottom: 10mm;
  }
  .lh-top img,
  .lh-brand-logo,
  .lh-logo {
    height: 10mm !important;
    width: auto !important;
    max-width: 52mm !important;
    object-fit: contain !important;
    display: block !important;
  }
  .lh-foot-contract {
    margin-top: ${isPaper ? '4.8mm' : '3.5mm'};
    padding-top: 1mm;
  }
  body.paper-mode .lh-brand-foot-line {
    display: none !important;
  }
  body.paper-mode .lh-brand-foot-meta {
    margin-top: 2.5mm !important;
  }

  .doc-masthead {
    display: flex;
    flex-direction: column;
    gap: 0;
    padding-bottom: 1.2mm;
    margin-bottom: 0;
  }
  .mh-row {
    display: table;
    width: 100%;
    table-layout: fixed;
  }
  .mh-row > .mh-en,
  .mh-row > .mh-ar {
    display: table-cell;
    width: 50%;
    vertical-align: baseline;
  }
  .mh-title-row {
    margin-bottom: 1px;
  }
  .mh-en { text-align: left; min-width: 0; padding-right: 6px; }
  .mh-ar { text-align: right; min-width: 0; padding-left: 6px; padding-right: 2px; }
  h1,
  .doc-masthead h1.mh-en,
  .contract-page-1.multi-buyer-p1 .doc-masthead h1.mh-en {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 18px !important;
    font-weight: 700 !important;
    margin: 0;
    color: ${isPaper ? '#000000' : '#09090b'};
    line-height: 1.2 !important;
  }
  h1.mh-ar,
  .ar h1,
  .mh-ar h1,
  .doc-masthead h1.mh-ar,
  .contract-page-1.multi-buyer-p1 .doc-masthead h1.mh-ar {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 18px !important;
    font-weight: 700 !important;
    line-height: 1.2 !important;
    color: ${isPaper ? '#000000' : '#09090b'};
    position: relative;
    top: 0.5px;
  }
  .hsub,
  .doc-masthead .hsub.mh-en,
  .contract-page-1.multi-buyer-p1 .doc-masthead .hsub.mh-en {
    color: ${isPaper ? '#000000' : '#52525b'};
    font-size: 10px !important;
    line-height: 1.25 !important;
    margin: 0;
  }
  .hsub.hsub-veranda,
  .hsub.hsub-veranda.mh-en,
  .doc-masthead .hsub.hsub-veranda.mh-en {
    font-size: 10px !important;
    line-height: 1.25 !important;
    color: ${isPaper ? '#000000' : '#233d72'};
  }
  .hsub b { color: ${isPaper ? '#000000' : '#233d72'}; font-weight: 700; }
  .hsub.hsub-veranda b {
    font-size: 10px !important;
    font-weight: 700;
  }
  .hsub.mh-ar,
  .mh-ar .hsub,
  .doc-masthead .hsub.mh-ar,
  .contract-page-1.multi-buyer-p1 .doc-masthead .hsub.mh-ar {
    font-size: 10px !important;
    line-height: 1.25 !important;
    position: relative;
    top: 0.5px;
  }
  .hsub.hsub-veranda.mh-ar,
  .mh-ar .hsub.hsub-veranda,
  .doc-masthead .hsub.hsub-veranda.mh-ar {
    font-size: 10px !important;
    line-height: 1.25 !important;
    color: ${isPaper ? '#000000' : '#233d72'};
    font-weight: 700;
  }

  /* Dedicated Annex 1 & 2 Masthead Hierarchy: Optical Balance between English & Arabic */
  .annex-page .doc-masthead h1.mh-en {
    font-size: 18px !important;
    line-height: 1.2 !important;
  }
  .annex-page .doc-masthead h1.mh-ar {
    font-size: 18px !important;
    line-height: 1.2 !important;
  }
  .annex-page .doc-masthead .hsub.mh-en {
    font-size: 10px !important;
    line-height: 1.25 !important;
  }
  .annex-page .doc-masthead .hsub.mh-ar {
    font-size: 10px !important;
    line-height: 1.25 !important;
  }
  .annex-page .doc-masthead .hsub.hsub-date.mh-en {
    font-size: 10px !important;
    line-height: 1.25 !important;
  }
  .annex-page .doc-masthead .hsub.hsub-date.mh-ar {
    font-size: 10px !important;
    line-height: 1.25 !important;
  }
  .rule {
    height: 0.9px;
    background: ${isPaper ? '#000000' : '#27272a'};
    margin: 1.8mm 0 2.8mm;
  }

  /* Parallel Bilingual Clauses Table — Ultra-Light 0.6px Center Hairline */
  table.bi-grid {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  table.bi-grid td.col-en,
  table.bi-grid td.col-ar {
    vertical-align: top;
    padding: 3px 0 7px;
  }
  table.bi-grid td.col-en {
    padding-left: 1px;
    padding-right: 14px;
    text-align: justify;
    overflow: hidden;
  }
  table.bi-grid td.col-ar {
    padding-left: 14px;
    padding-right: 2px;
    text-align: justify;
    overflow: hidden;
  }
  table.bi-grid td.span-cell {
    padding: 3px 0 8px;
  }
  table.bi-grid td.head-span-cell {
    padding: 9px 0 3px;
  }
  table.bi-grid tbody tr.head-row:first-child td.head-span-cell {
    padding-top: 2px;
  }
  .bi-head-pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: baseline;
  }
  .bi-head-col {
    min-width: 0;
  }
  .bi-head-col.en {
    padding-right: 14px;
    overflow: visible;
  }
  .bi-head-col.ar {
    padding-left: 14px;
    overflow: visible;
  }

  /* Unboxed Bold Headings Matching Unit_Sale_Contract_V1_3_1.pdf */
  h2 {
    display: block;
    background: transparent !important;
    border: none !important;
    border-radius: 0 !important;
    padding: 3px 0 3px;
    min-height: 0;
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.4;
    color: ${isPaper ? '#000000' : '#09090b'};
    text-align: left;
    overflow: visible;
  }
  .ar h2, td.col-ar h2, .bi-head-col.ar h2 {
    font-size: 12.6px;
    line-height: 1.45;
    text-align: right;
    overflow: visible;
  }
  h2.preamble,
  .bi-head-col.en h2.preamble {
    text-align: center !important;
    font-size: 15px;
    padding: 3px 0 3px;
    overflow: visible;
  }
  .bi-head-col.ar h2.preamble {
    text-align: center !important;
    font-size: 13.5px;
    padding: 3px 0 3px;
    overflow: visible;
  }
  h2.party { margin-top: 0; }
  h3 {
    font-size: 14px;
    font-weight: 700;
    margin: 4px 0 2px;
    color: ${isPaper ? '#000000' : '#09090b'};
  }
  td.col-ar h3 {
    font-size: 12.6px;
    text-align: right;
  }
  p { margin: 0; text-align: justify; color: ${isPaper ? '#000000' : 'inherit'}; }
  p.note { color: ${isPaper ? '#000000' : '#3f3f46'}; font-style: normal; font-size: 13.2px; }
  td.col-ar p.note { font-style: normal; font-size: 11.9px; }
  .bi-li {
    display: flex;
    gap: 6px;
    align-items: flex-start;
    padding-inline-start: 5px;
  }
  .bi-li .bullet { color: ${isPaper ? '#000000' : '#09090b'}; font-weight: 700; flex-shrink: 0; }

  /* Minimal-Border 4-Column Bilingual Tables (Buyer, Bank, Annex 1 Specs) */
  table.quad-tbl {
    width: 100%;
    border-collapse: collapse;
    border: none;
    background: transparent !important;
    margin: 1px 0 3px;
    table-layout: fixed;
    font-size: 13.2px;
  }
  table.quad-tbl th,
  table.quad-tbl td {
    border: none;
    border-bottom: 0.6px solid #eceff3;
    background: transparent !important;
    padding: 3px 4px;
    vertical-align: top;
    line-height: 1.3;
    word-break: normal;
    overflow-wrap: break-word;
    word-wrap: break-word;
    white-space: normal;
    hyphens: none;
    -webkit-hyphens: none;
  }
  table.quad-tbl th.q-lbl-en {
    color: ${isPaper ? '#000000' : '#18181b'};
    font-weight: 700;
    text-align: left;
  }
  table.quad-tbl th.q-lbl-ar {
    color: ${isPaper ? '#000000' : '#18181b'};
    font-weight: 600;
    text-align: right;
    font-size: 11.4px;
  }
  table.quad-tbl td.q-val-en {
    text-align: left;
    color: ${isPaper ? '#000000' : '#09090b'};
    word-break: normal;
    overflow-wrap: break-word;
    word-wrap: break-word;
    white-space: normal;
    hyphens: none;
    -webkit-hyphens: none;
    padding-right: 6px;
  }
  table.quad-tbl td.q-val-en.mono {
    overflow-wrap: anywhere;
    word-break: break-word;
  }
  table.quad-tbl td.q-val-mid {
    text-align: center;
    color: ${isPaper ? '#000000' : '#09090b'};
    font-weight: 600;
  }
  table.quad-tbl td.q-val-ar {
    text-align: right;
    color: ${isPaper ? '#000000' : '#09090b'};
    font-size: 11.5px;
    padding-left: 6px;
  }
  table.quad-tbl td.q-val-ar.mono {
    font-size: 13px;
  }
  table.bank-quad,
  table.bank-quad th,
  table.bank-quad td {
    border: 0.5px solid ${isPaper ? '#000000' : '#e4e4e7'} !important;
    vertical-align: middle !important;
    padding-top: 4px !important;
    padding-bottom: 4px !important;
  }
  table.annex-spec-tbl,
  table.annex-spec-tbl th,
  table.annex-spec-tbl td {
    border: 0.5px solid ${isPaper ? '#000000' : '#e4e4e7'} !important;
    vertical-align: middle !important;
  }
  table.bank-quad tr.bank-cur-row th,
  table.bank-quad tr.bank-cur-row td {
    background: transparent !important;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#09090b'};
    padding-top: 4.5px;
  }

  /* Annex 1 Compact Specification Table + Strictly Ratio-Locked Unit Plan Stage */
  #annex-1-page .page-body {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    gap: 2.5mm;
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
    padding: 0;
    margin: 0;
  }
  .annex-spec-tbl {
    margin: 0;
    flex-shrink: 0;
    width: 100%;
  }
  .annex-spec-tbl th {
    padding: 1.5px 5px !important;
    font-size: 11px !important;
    line-height: 1.25 !important;
  }
  .annex-spec-tbl td {
    padding: 1.5px 5px !important;
    font-size: 11.5px !important;
    line-height: 1.25 !important;
  }
  .annex-spec-tbl td.q-val-en,
  .annex-spec-tbl td.q-val-ar {
    text-align: center !important;
  }
  .annex-spec-tbl td .ltr-in-ar {
    text-align: center;
  }
  .annex1-drawing-container {
    width: 100%;
    flex: 1 1 auto;
    min-height: 360px;
    display: flex;
    justify-content: center;
    align-items: center;
    position: relative;
    overflow: hidden;
  }
  .annex1-drawing-stage {
    position: relative;
    width: 100%;
    height: 100%;
    max-width: 100%;
    max-height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    margin: auto;
  }
  .annex1-drawing-stage img {
    display: block;
    max-width: 100%;
    max-height: 100%;
    width: auto;
    height: auto;
    object-fit: contain;
    margin: auto;
  }
  .annex1-drawing-stage svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  /* Annex 2 — Minimal-Border KPI Summary + Unified Single-Column Payment Plan */
  .a2-kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 2.2mm;
    margin-bottom: 2mm;
    align-items: stretch;
  }
  .a2-kpi-cell {
    border: 0.6px solid #e5e7eb;
    border-radius: 3px;
    padding: 2.2mm 1.5mm 2.4mm;
    background: transparent;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-width: 0;
    overflow: visible;
  }
  .a2-kpi-lbl {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 3px;
    font-size: 14px;
    line-height: 1.35;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#52525b'};
    margin-bottom: 0.8mm;
    padding-top: 0.5px;
    padding-bottom: 0.5px;
    white-space: nowrap;
    overflow: visible;
  }
  .a2-kpi-lbl > span {
    white-space: nowrap;
  }
  .a2-kpi-lbl .ar { font-size: 12.8px; font-weight: 600; line-height: 1.35; }
  .a2-kpi-val {
    font-size: 16px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#09090b'};
    line-height: 1.3;
    padding: 0.5px 0;
    white-space: nowrap;
    overflow: visible;
  }
  .a2-kpi-sub {
    font-size: 13px;
    line-height: 1.35;
    color: ${isPaper ? '#000000' : '#71717a'};
    margin-top: 0.6mm;
    padding-bottom: 0.5px;
    white-space: nowrap;
    overflow: visible;
  }
  .a2-deliv-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    border-top: 0.75px solid ${isPaper ? '#000000' : '#e5e7eb'};
    border-bottom: 0.75px solid ${isPaper ? '#000000' : '#e5e7eb'};
    padding: 1.5mm 0.5mm;
    margin-bottom: 2mm;
    font-size: 13px;
    color: ${isPaper ? '#000000' : '#27272a'};
  }
  .a2-deliv-strip .ar { font-size: 12.2px; line-height: 1.35; }
  .a2-cash-note {
    border-top: 0.8px solid #d4d4d8;
    border-bottom: 0.8px solid #d4d4d8;
    padding: 3.5mm 1mm;
    display: flex;
    flex-direction: column;
    gap: 2mm;
    font-size: 14px;
  }
  .a2-cash-note .ar { font-size: 12.6px; }

  table.a2-sched-tbl {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    border: none;
    font-size: 14px;
    color: ${isPaper ? '#000000' : '#09090b'};
  }
  table.a2-sched-tbl.medium {
    font-size: 14px;
  }
  table.a2-sched-tbl.compact {
    font-size: 12.4px;
  }
  table.a2-sched-tbl thead th {
    background: transparent !important;
    color: ${isPaper ? '#000000' : '#09090b'};
    font-weight: 700;
    font-size: 14px;
    padding: 4px 5px;
    border: none;
    border-bottom: 0.9px solid #18181b;
    line-height: 1.3;
    white-space: nowrap;
  }
  table.a2-sched-tbl.compact thead th {
    font-size: 12.4px;
  }
  table.a2-sched-tbl thead th:first-child,
  table.a2-sched-tbl tbody td:first-child {
    padding-left: 2px;
  }
  table.a2-sched-tbl thead th:last-child,
  table.a2-sched-tbl tbody td:last-child {
    padding-right: 2px;
  }
  table.a2-sched-tbl thead th + th,
  table.a2-sched-tbl tbody td + td {
    border-left: 0.5px solid ${isPaper ? '#d4d4d8' : '#e4e4e7'};
  }
  table.a2-sched-tbl thead th .ar {
    font-size: 13px;
    font-weight: 600;
    display: inline-block;
  }
  .bi-sep {
    display: inline-block;
    margin: 0 2px;
    color: ${isPaper ? '#000000' : '#71717a'};
    font-weight: 400;
    direction: ltr;
    unicode-bidi: isolate;
  }
  .a2-inst-split {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    width: 100%;
  }
  .a2-inst-split > b,
  .a2-inst-split > span {
    flex-shrink: 0;
  }
  .annex-2-page .page-body {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
  }
  table.a2-sched-tbl tbody td {
    padding: 2.2px 5px;
    border: none;
    border-bottom: 0.5px solid ${isPaper ? '#d4d4d8' : '#e4e4e7'};
    line-height: 1.2;
    white-space: nowrap;
  }
  table.a2-sched-tbl tbody tr:last-child td {
    border-bottom: none;
  }
  table.a2-sched-tbl.medium tbody td {
    padding: 1.6px 4.5px;
    line-height: 1.18;
  }
  table.a2-sched-tbl.compact tbody td {
    padding: 1.2px 4px;
    line-height: 1.12;
  }
  table.a2-sched-tbl tr.deliv-ms td {
    font-weight: 600;
  }
  table.a2-sched-tbl tr.a2-tot-row td {
    border-top: 0.9px solid #18181b;
    border-bottom: 0.9px solid #18181b;
    padding-top: 4px;
    padding-bottom: 4px;
    font-weight: 700;
  }
  .a2-c-inst { text-align: left; }
  .a2-inst-ar {
    font-size: 12.3px;
    font-weight: 600;
    color: ${isPaper ? '#000000' : '#18181b'};
    text-align: right;
    direction: rtl;
  }
  table.a2-sched-tbl.medium .a2-inst-ar {
    font-size: 12.2px;
  }
  table.a2-sched-tbl.compact .a2-inst-ar {
    font-size: 10.9px;
  }
  .a2-c-date { text-align: center; }
  .a2-c-pct { text-align: center; color: ${isPaper ? '#000000' : '#52525b'}; }
  .a2-c-amt { text-align: right; }

  /* Minimal Unboxed Single-Row Bottom Signature Lines on Every Page */
  .sig-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    align-items: end;
  }
  .sig-grid.sig-grid-multi {
    gap: 14px;
  }
  .sig-box {
    border: none;
    border-radius: 0;
    padding: 4px 2px 2px;
    background: transparent;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: stretch;
    min-width: 0;
  }
  .sig-blank-area {
    flex: 1 1 auto;
    min-height: 20px;
  }
  .sig-line {
    border-bottom: 0.8px solid #000000;
    margin-top: 0;
    margin-bottom: 4px;
    width: 100%;
  }
  .sig-sub {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
    line-height: 1.25;
    font-size: 13px;
    color: ${isPaper ? '#000000' : '#18181b'};
  }
  .sig-sub b {
    font-weight: 700;
    font-size: 13px;
    color: ${isPaper ? '#000000' : '#18181b'};
  }
  .sig-sub b.sig-ar-lbl,
  .contract-page-1.multi-buyer-p1 .sig-sub b.sig-ar-lbl {
    font-weight: 600 !important;
    font-size: 12px !important;
    line-height: 1.25 !important;
  }
  .sig-sub.sig-sub-multi {
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    gap: 1.5px;
  }
  .sig-sub.sig-sub-multi b {
    font-weight: 700;
    font-size: 10.2px;
    line-height: 1.2;
  }
  .sig-sub.sig-sub-multi b.sig-ar-lbl,
  .contract-page-1.multi-buyer-p1 .sig-sub.sig-sub-multi b.sig-ar-lbl {
    font-weight: 600 !important;
    font-size: 9.1px !important;
    line-height: 1.18 !important;
  }

  /* Page 1: Keep Full 14px/12.6px Font Scale While Tightening Vertical Spacing to Guarantee Signature Space */
  .contract-page-1 .lh-top {
    margin-bottom: 10mm;
  }
  .contract-page-1 .doc-masthead {
    padding-bottom: 1.0mm;
  }
  .contract-page-1 .rule {
    margin-bottom: 1.0mm;
  }
  .contract-page-1 .sig-blank-area {
    min-height: 19.4mm;
  }
  .contract-page-1 .page-body {
    font-size: 14px;
    line-height: 1.3;
  }
  .contract-page-1 .page-body .ar {
    font-size: 12.6px;
    line-height: 1.38;
  }
  .contract-page-1.multi-buyer-p1 .page-body {
    font-size: 14px;
    line-height: 1.22;
  }
  .contract-page-1.multi-buyer-p1 .page-body .ar {
    font-size: 12.6px;
    line-height: 1.3;
  }
  .contract-page-1.multi-buyer-p1 table.bi-grid td.col-en {
    padding: 1px 14px 2px 1px;
  }
  .contract-page-1.multi-buyer-p1 table.bi-grid td.col-ar {
    padding: 1px 2px 2px 10px;
    padding-left: 14px;
  }
  .contract-page-1.multi-buyer-p1 table.bi-grid td.span-cell {
    padding: 0.5px 0 2px;
  }
  .contract-page-1.multi-buyer-p1 table.bi-grid td.head-span-cell {
    padding: 2px 0 1px;
  }
  .contract-page-1.multi-buyer-p1 h2 {
    font-size: 14px;
    padding: 1px 0 0.5px;
    line-height: 1.2;
  }
  .contract-page-1.multi-buyer-p1 .bi-head-col.ar h2,
  .contract-page-1.multi-buyer-p1 td.col-ar h2 {
    font-size: 12.6px;
  }
  .contract-page-1.multi-buyer-p1 h3 {
    font-size: 14px;
    margin: 1px 0 0.5px;
    line-height: 1.2;
  }
  .contract-page-1.multi-buyer-p1 td.col-ar h3 {
    font-size: 12.5px;
  }
  .contract-page-1.multi-buyer-p1 p.note {
    font-size: 13.2px;
    line-height: 1.2;
  }
  .contract-page-1.multi-buyer-p1 td.col-ar p.note {
    font-size: 11.9px;
    line-height: 1.22;
  }
  .contract-page-1.multi-buyer-p1 table.quad-tbl {
    font-size: 13.5px;
    margin: 0 0 1px;
  }
  .contract-page-1.multi-buyer-p1 table.quad-tbl th,
  .contract-page-1.multi-buyer-p1 table.quad-tbl td {
    font-size: 13.5px;
    padding: 0.9px 4px;
    line-height: 1.16;
  }
  .contract-page-1.multi-buyer-p1 table.quad-tbl th.q-lbl-ar,
  .contract-page-1.multi-buyer-p1 table.quad-tbl td.q-val-ar {
    font-size: 11.8px;
    padding: 0.9px 4px;
    line-height: 1.18;
  }
  .contract-page-1.multi-buyer-p1 table.quad-tbl td.q-val-ar.mono {
    font-size: 13.2px;
  }

  /* Page 2 (Preamble): Keep Full 14px/12.6px Font Scale on One Page With Strict 14px+14px Column Gutter */
  .contract-page-2 .lh-top {
    margin-bottom: ${isPaper ? '12mm' : '7.5mm'};
  }
  .contract-page-2 .page-body {
    font-size: 14px;
    line-height: 1.25;
  }
  .contract-page-2 .page-body .ar {
    font-size: 12.6px;
    line-height: 1.35;
  }
  .contract-page-2 table.bi-grid td.col-en {
    padding: 1.5px 14px 3px 1px;
    overflow: visible;
  }
  .contract-page-2 table.bi-grid td.col-ar {
    padding: 1.5px 2px 3px 14px;
    overflow: visible;
  }
  .contract-page-2 .bi-head-col.en h2.preamble {
    font-size: 15px;
    padding: 2px 0 3px;
    overflow: visible;
  }
  .contract-page-2 .bi-head-col.ar h2.preamble {
    font-size: 13.5px;
    padding: 2px 0 3px;
    overflow: visible;
  }
  .page-num-row {
    display: none !important;
  }
  .lh-brand-foot-meta .pg-en,
  .lh-brand-foot-meta .pg-ar {
    font-size: inherit !important;
    font-weight: inherit !important;
    line-height: inherit !important;
  }

  #contract-staging {
    position: absolute;
    left: -9999px;
    top: 0;
    width: 159.2mm;
    visibility: hidden;
  }

  @media screen {
    html, body { background: #52525b; padding: 4mm 0; }
    .a4-page { margin: 5mm auto; box-shadow: 0 6px 28px rgba(0, 0, 0, 0.28); }
  }
  @media print {
    html, body {
      background: #fff !important;
      padding: 0 !important;
      margin: 0 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    #contract-staging {
      display: none !important;
    }
    .a4-page {
      margin: 0 !important;
      box-shadow: none !important;
      height: 296.5mm !important;
      max-height: 296.5mm !important;
      page-break-after: always !important;
      break-after: page !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .a4-page:last-of-type,
    .a4-page:last-child {
      page-break-after: auto !important;
      break-after: auto !important;
    }
    .annex1-drawing-container {
      width: 100% !important;
      flex: 1 1 auto !important;
      min-height: 0 !important;
      display: flex !important;
      justify-content: center !important;
      align-items: center !important;
    }
    .annex1-drawing-stage img {
      max-width: 100% !important;
      max-height: 100% !important;
      width: auto !important;
      height: auto !important;
      object-fit: contain !important;
      margin: auto !important;
    }
  }
</style>
</head>
<body class="${isPaper ? 'paper-mode' : ''}">
  <!-- Hidden Staging Rows for Automatic A4 Clause Pagination -->
  <div id="contract-staging">
    <table>
      <tbody id="staging-tbody">
        ${alignedRowsHtml}
      </tbody>
    </table>
  </div>

  <!-- Paginated Main Contract Pages Inserted Here -->
  <div id="contract-pages-root"></div>

  <!-- ANNEX NO. (1) — DEDICATED COMPLETE PAGE BY ITSELF -->
  <div class="a4-page annex-page" id="annex-1-page">
    <div class="page-top">
      ${letterheadTopHtml}
      <div class="doc-masthead">
        <div class="mh-row mh-title-row">
          <h1 class="mh-en" dir="ltr">Annex No. (1)</h1>
          <h1 class="mh-ar ar" dir="rtl">${arSafe('الملحق رقم (1)')}</h1>
        </div>
        <div class="mh-row mh-sub-row">
          <div class="mh-en hsub" dir="ltr"><b>Unit Architectural Plan</b></div>
          <div class="mh-ar hsub ar" dir="rtl"><b>المخطط الهندسي للوحدة</b></div>
        </div>
        <div class="mh-row mh-sub-row mh-date-row">
          <div class="mh-en hsub hsub-date" dir="ltr">Date: ${esc(contractDateEn)}</div>
          <div class="mh-ar hsub hsub-date ar" dir="rtl">التاريخ: <span class="ltr-in-ar" dir="ltr">${esc(contractDateAr)}</span></div>
        </div>
      </div>
      <div class="rule"></div>
    </div>

    <div class="page-body">
      <table class="quad-tbl annex-spec-tbl">
        <colgroup>
          <col style="width:20%" />
          <col style="width:30%" />
          <col style="width:30%" />
          <col style="width:20%" />
        </colgroup>
        <tbody>
          ${specRowsHtml}
        </tbody>
      </table>

      ${floorPlansHtml}
    </div>

    ${pageBottomTemplateHtml}
  </div>

  ${annex2PagesHtml}

  <script>
  (function paginateSaleContract() {
    var root = document.getElementById('contract-pages-root');
    var stagingBody = document.getElementById('staging-tbody');
    var stagingWrap = document.getElementById('contract-staging');
    if (!root || !stagingBody) return;

    var lhHtml = ${JSON.stringify(letterheadTopHtml)};
    var mastheadHtml = ${JSON.stringify(page1MastheadHtml)};
    var bottomHtml = ${JSON.stringify(pageBottomTemplateHtml)};

    var hasMultiBuyers = ${buyers.length > 1 ? 'true' : 'false'};
    var keepBothBuyersOnPage1 = ${buyers.length === 2 ? 'true' : 'false'};

    function makeContractPage(isFirst) {
      var page = document.createElement('div');
      page.className =
        'a4-page contract-main-page' +
        (isFirst ? ' contract-page-1' + (hasMultiBuyers ? ' multi-buyer-p1' : '') : '');
      page.innerHTML =
        '<div class="page-top">' + lhHtml + (isFirst ? mastheadHtml : '') + '</div>' +
        '<div class="page-body"><table class="bi-grid"><colgroup><col style="width:50%"/><col style="width:50%"/></colgroup><tbody></tbody></table></div>' +
        bottomHtml;
      root.appendChild(page);
      return page;
    }

    function tokenizeHtmlWords(html) {
      var out = [];
      if (!html) return out;
      var n = html.length;
      var idx = 0;
      while (idx < n) {
        while (idx < n && html.charCodeAt(idx) <= 32) idx++;
        if (idx >= n) break;
        var start = idx;
        while (idx < n && html.charCodeAt(idx) > 32) {
          if (html.charAt(idx) === '<') {
            var isClosing = html.charAt(idx + 1) === '/';
            var gt = html.indexOf('>', idx);
            if (gt < 0) {
              idx = n;
              break;
            }
            if (!isClosing && html.slice(idx, idx + 5).toLowerCase() === '<span') {
              var endSpan = html.indexOf('</span>', gt);
              if (endSpan >= 0) {
                idx = endSpan + 7;
                continue;
              }
            }
            idx = gt + 1;
          } else {
            idx++;
          }
        }
        out.push(html.slice(start, idx));
      }
      return out;
    }

    function getSplittableTargets(tr) {
      if (
        !tr ||
        tr.classList.contains('span-row') ||
        tr.classList.contains('head-row') ||
        tr.classList.contains('sub-row')
      ) {
        return null;
      }
      var tdEn = tr.querySelector('td.col-en');
      var tdAr = tr.querySelector('td.col-ar');
      if (!tdEn || !tdAr) return null;

      var liEn = tdEn.querySelector('.bi-li > span:last-child');
      var liAr = tdAr.querySelector('.bi-li > span:last-child');
      if (liEn && liAr) {
        return { enEl: liEn, arEl: liAr, isBullet: true };
      }
      var pEn = tdEn.querySelector('p');
      var pAr = tdAr.querySelector('p');
      if (pEn && pAr && !pEn.classList.contains('note')) {
        return { enEl: pEn, arEl: pAr, isBullet: false };
      }
      return null;
    }

    // Attempts to split an overflowing bilingual prose row so the top part fills the
    // remaining space on currentBody and returns a continuation <tr> for the next page.
    function trySplitOverflowRow(tr, bodyEl) {
      var targets = getSplittableTargets(tr);
      if (!targets) return null;

      var origEn = targets.enEl.innerHTML;
      var origAr = targets.arEl.innerHTML;
      var enToks = tokenizeHtmlWords(origEn);
      var arToks = tokenizeHtmlWords(origAr);
      if (enToks.length < 16 || arToks.length < 12) {
        return null;
      }

      var lo = 1;
      var hi = 39;
      var bestStep = 0;

      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        var kEn = Math.round((mid / 40) * enToks.length);
        var kAr = Math.round((mid / 40) * arToks.length);
        if (kEn < 8 || kAr < 6) {
          lo = mid + 1;
          continue;
        }
        if (enToks.length - kEn < 6 || arToks.length - kAr < 5) {
          hi = mid - 1;
          continue;
        }
        targets.enEl.innerHTML = enToks.slice(0, kEn).join(' ');
        targets.arEl.innerHTML = arToks.slice(0, kAr).join(' ');
        if (bodyEl.scrollHeight <= bodyEl.clientHeight + 1) {
          bestStep = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }

      if (bestStep <= 0) {
        targets.enEl.innerHTML = origEn;
        targets.arEl.innerHTML = origAr;
        return null;
      }

      var cutEn = Math.round((bestStep / 40) * enToks.length);
      var cutAr = Math.round((bestStep / 40) * arToks.length);
      targets.enEl.innerHTML = enToks.slice(0, cutEn).join(' ');
      targets.arEl.innerHTML = arToks.slice(0, cutAr).join(' ');

      var remTr = tr.cloneNode(true);
      remTr.removeAttribute('data-keep-page1');
      var remTargets = getSplittableTargets(remTr);
      if (remTargets) {
        remTargets.enEl.innerHTML = enToks.slice(cutEn).join(' ');
        remTargets.arEl.innerHTML = arToks.slice(cutAr).join(' ');
        if (remTargets.isBullet) {
          var bullets = remTr.querySelectorAll('.bullet');
          for (var b = 0; b < bullets.length; b++) {
            bullets[b].style.visibility = 'hidden';
          }
        }
      }
      return remTr;
    }

    var allRows = Array.prototype.slice.call(stagingBody.children);
    var partyRows = [];
    var preambleRows = [];
    var articleRows = [];
    for (var rIdx = 0; rIdx < allRows.length; rIdx++) {
      var sec = allRows[rIdx].getAttribute('data-section');
      if (sec === 'parties') partyRows.push(allRows[rIdx]);
      else if (sec === 'preamble') preambleRows.push(allRows[rIdx]);
      else articleRows.push(allRows[rIdx]);
    }

    // Page 1: Parties ONLY (First Party + Second Party Primary & Joint Buyers)
    var firstPage = makeContractPage(true);
    var firstTbody = firstPage.querySelector('tbody');
    for (var p1 = 0; p1 < partyRows.length; p1++) {
      firstTbody.appendChild(partyRows[p1]);
    }

    // Page 2: Preamble ONLY (fitted cleanly onto Page 2)
    var preamblePage = null;
    if (preambleRows.length > 0) {
      preamblePage = makeContractPage(false);
      preamblePage.className += ' contract-page-2';
      var preTbody = preamblePage.querySelector('tbody');
      for (var p2 = 0; p2 < preambleRows.length; p2++) {
        preTbody.appendChild(preambleRows[p2]);
      }
    }

    // Page 3+: First Article starts at top of Page 3 and articles flow continuously
    var rows = articleRows;
    if (rows.length > 0) {
      var currentPage = makeContractPage(false);
      var currentTbody = currentPage.querySelector('tbody');
      var currentBody = currentPage.querySelector('.page-body');
      var loopIterations = 0;
      var maxIterations = rows.length * 5 + 100;

      for (var i = 0; i < rows.length; i++) {
        if (++loopIterations > maxIterations) {
          break;
        }
        var row = rows[i];
        var wantsForcedBreak = row.getAttribute('data-force-page-break') === 'true';
        if (wantsForcedBreak && currentTbody.children.length > 0) {
          currentPage = makeContractPage(false);
          currentTbody = currentPage.querySelector('tbody');
          currentBody = currentPage.querySelector('.page-body');
        }
        currentTbody.appendChild(row);

        if (
          currentTbody.children.length > 1 &&
          currentBody.scrollHeight > currentBody.clientHeight + 1
        ) {
          // Micro-tighten when overflow is minimal (<= 36px, ~1-2 lines) so trailing lines fit naturally on this page
          var overflowPx = currentBody.scrollHeight - currentBody.clientHeight;
          if (overflowPx <= 36) {
            var origLh = currentBody.style.lineHeight;
            var origFs = currentBody.style.fontSize;
            currentBody.style.lineHeight = '1.34';
            if (currentBody.scrollHeight <= currentBody.clientHeight + 1) {
              continue;
            }
            currentBody.style.lineHeight = '1.32';
            currentBody.style.fontSize = '13.8px';
            if (currentBody.scrollHeight <= currentBody.clientHeight + 1) {
              continue;
            }
            currentBody.style.lineHeight = origLh;
            currentBody.style.fontSize = origFs;
          }

          var remContinuation = trySplitOverflowRow(row, currentBody);
          // Anti-orphan rule: if splitting leaves an orphan tail of 1-2 lines on the final page,
          // don't split! Move the entire article (heading + text) to the next page instead.
          if (remContinuation && i === rows.length - 1) {
            var targets = getSplittableTargets(remContinuation);
            var words = targets ? tokenizeHtmlWords(targets.enEl.innerHTML).length : 0;
            if (words < 26) {
              remContinuation = null;
            }
          }

          if (remContinuation) {
            currentPage = makeContractPage(false);
            currentTbody = currentPage.querySelector('tbody');
            currentBody = currentPage.querySelector('.page-body');
            rows.splice(i + 1, 0, remContinuation);
            continue;
          }

          currentTbody.removeChild(row);

          var carryHead = [];
          // Only pull headers if the page had PRIOR content before these headers!
          // If the page only has these headers, they are ALREADY at the top of a fresh page.
          var nonHeaderChildren = 0;
          for (var cIdx = 0; cIdx < currentTbody.children.length; cIdx++) {
            var ch = currentTbody.children[cIdx];
            if (!ch.classList.contains('head-row') && !ch.classList.contains('sub-row')) {
              nonHeaderChildren++;
            }
          }

          if (nonHeaderChildren > 0) {
            while (
              currentTbody.lastElementChild &&
              (currentTbody.lastElementChild.classList.contains('head-row') ||
                currentTbody.lastElementChild.classList.contains('sub-row'))
            ) {
              carryHead.unshift(currentTbody.lastElementChild);
              currentTbody.removeChild(currentTbody.lastElementChild);
            }
          }

          currentPage = makeContractPage(false);
          currentTbody = currentPage.querySelector('tbody');
          currentBody = currentPage.querySelector('.page-body');
          for (var chIdx = 0; chIdx < carryHead.length; chIdx++) {
            currentTbody.appendChild(carryHead[chIdx]);
          }
          // Re-process row on the fresh page in case a very long clause spans >1 page
          i--;
        }
      }
    }

    if (stagingWrap && stagingWrap.parentNode) {
      stagingWrap.parentNode.removeChild(stagingWrap);
    }

    // Native CSS flow fit for Page 1 & Page 2 (NEVER use transform:scale / width>100% / negative marginLeft,
    // which causes html2canvas to shift RTL Arabic columns into the English column).
    [firstPage, preamblePage].forEach(function(pg) {
      if (!pg) return;
      var body = pg.querySelector('.page-body');
      if (!body || body.scrollHeight <= body.clientHeight + 1) return;
      var arEls = Array.prototype.slice.call(body.querySelectorAll('.ar'));
      var baseEn = 14;
      var lhEn = pg === preamblePage ? 1.22 : 1.2;
      for (var step = 0; step < 20 && body.scrollHeight > body.clientHeight + 1; step++) {
        if (step < 4) {
          lhEn = Math.max(1.14, lhEn - 0.02);
        } else {
          baseEn = Math.max(10.8, baseEn - 0.2);
        }
        var baseAr = Number((baseEn * 0.9).toFixed(2));
        body.style.fontSize = baseEn.toFixed(2) + 'px';
        body.style.lineHeight = lhEn.toFixed(3);
        for (var a = 0; a < arEls.length; a++) {
          arEls[a].style.fontSize = baseAr + 'px';
          arEls[a].style.lineHeight = (lhEn + 0.08).toFixed(3);
        }
      }
    });

    // Gentle safety fit for Annex pages ONLY if an Annex page slightly exceeds body height
    var fitPages = Array.prototype.slice.call(document.querySelectorAll('.annex-page'));
    fitPages.forEach(function(pg) {
      if (!pg) return;
      var body = pg.querySelector('.page-body');
      if (!body || body.scrollHeight <= body.clientHeight + 1) return;
      var ratio = (body.clientHeight - 2) / body.scrollHeight;
      if (ratio < 1 && ratio > 0.78) {
        var inner = document.createElement('div');
        while (body.firstChild) inner.appendChild(body.firstChild);
        inner.style.transformOrigin = 'top center';
        inner.style.transform = 'scale(' + ratio.toFixed(4) + ')';
        inner.style.width = (100 / ratio).toFixed(2) + '%';
        inner.style.marginLeft = (((1 - 1 / ratio) * 50)).toFixed(2) + '%';
        body.appendChild(inner);
      }
    });

    // Stamp page numbers across all contract & annex pages
    var allContractPages = Array.prototype.slice.call(document.querySelectorAll('.a4-page'));
    var totalPagesCount = allContractPages.length;
    for (var pIdx = 0; pIdx < totalPagesCount; pIdx++) {
      var pgEl = allContractPages[pIdx];
      var enSpan = pgEl.querySelector('.pg-en');
      var arSpan = pgEl.querySelector('.pg-ar');
      if (enSpan) enSpan.textContent = 'Page ' + (pIdx + 1) + ' of ' + totalPagesCount;
      if (arSpan) arSpan.textContent = 'صفحة ' + (pIdx + 1) + ' من ' + totalPagesCount;
    }
  })();
  </script>
</body>
</html>`;
}

/**
 * Renders the paginated Sale Contract HTML into a true multi-page A4 PDF Blob.
 */
export async function buildContractPdfBlob(
  unit: UnitDetails,
  buyers: ContractBuyer[],
  opts: ContractOptions,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const html = buildContractHtml(unit, buyers, opts, origin, mode);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '220mm';
  iframe.style.height = '310mm';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  try {
    await new Promise<void>((resolve) => {
      iframe.onload = () => resolve();
      iframe.srcdoc = html;
    });

    const idoc = iframe.contentDocument;
    if (!idoc) throw new Error('Could not initialize contract PDF renderer.');

    if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
      await Promise.race([
        Promise.all([
          document.fonts.load('400 14px Carlito'),
          document.fonts.load('700 14px Carlito'),
          document.fonts.load('400 14px "IBM Plex Sans Arabic"'),
          document.fonts.load('700 14px "IBM Plex Sans Arabic"'),
          document.fonts.ready,
        ]),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
    }
    if (idoc.fonts && idoc.fonts.ready) {
      await Promise.race([
        Promise.all([
          idoc.fonts.load ? idoc.fonts.load('400 14px Carlito') : Promise.resolve(),
          idoc.fonts.load ? idoc.fonts.load('700 14px Carlito') : Promise.resolve(),
          idoc.fonts.load ? idoc.fonts.load('400 14px "IBM Plex Sans Arabic"') : Promise.resolve(),
          idoc.fonts.load ? idoc.fonts.load('700 14px "IBM Plex Sans Arabic"') : Promise.resolve(),
          idoc.fonts.ready,
        ]),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
    }

    const imgs = Array.from(idoc.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((res) => {
              img.onload = () => res();
              img.onerror = () => res();
            })
      )
    );
    await new Promise((r) => setTimeout(r, 120));

    // Ensure Annex 1 (and any other plan images) lock exact aspect ratio for html2canvas
    const allPlanImgs = Array.from(idoc.querySelectorAll<HTMLImageElement>('#annex-1-page img, .annex1-drawing-stage img, .plan-stage img'));
    allPlanImgs.forEach((img) => {
      if (img.naturalWidth && img.naturalHeight) {
        const container = (img.closest('.annex1-drawing-container, .page-body, .plan-stage-wrap') || img.parentElement) as HTMLElement | null;
        if (container) {
          const cRect = container.getBoundingClientRect();
          const pW = Math.max(500, cRect.width || 600);
          const pH = Math.max(450, cRect.height || 700);
          const imgAspect = img.naturalWidth / img.naturalHeight;
          const cAspect = pW / pH;
          let targetW: number;
          let targetH: number;
          if (cAspect > imgAspect) {
            targetH = pH;
            targetW = pH * imgAspect;
          } else {
            targetW = pW;
            targetH = pW / imgAspect;
          }
          img.style.width = `${Math.round(targetW)}px`;
          img.style.height = `${Math.round(targetH)}px`;
          img.style.maxWidth = '100%';
          img.style.maxHeight = '100%';
          img.style.objectFit = 'contain';
          img.style.display = 'block';
          img.style.margin = 'auto';

          const stage = img.closest('.annex1-drawing-stage') as HTMLElement | null;
          if (stage) {
            stage.style.width = `${Math.round(targetW)}px`;
            stage.style.height = `${Math.round(targetH)}px`;
          }
        }
      }
    });

    const h2cFixStyle = idoc.createElement('style');
    h2cFixStyle.textContent = `
      .page-body { overflow: visible !important; }
      .bi-head-pair, .bi-head-col, .bi-head-col.en, .bi-head-col.ar { overflow: visible !important; }
      table.bi-grid, table.bi-grid tr, table.bi-grid td, table.bi-grid th { overflow: visible !important; }
      h2, h2.preamble, h2.party, h3 { overflow: visible !important; line-height: 1.4 !important; }
      .contract-page-2 table.bi-grid td.col-en, .contract-page-2 table.bi-grid td.col-ar { overflow: visible !important; }
      .a2-kpi-cell, .a2-kpi-lbl, .a2-kpi-val, .a2-kpi-sub { overflow: visible !important; }
      .a2-kpi-lbl, .a2-kpi-val, .a2-kpi-sub { position: relative; top: -1px; }
      table.quad-tbl th, table.quad-tbl td { padding-top: 2px !important; padding-bottom: 4px !important; }
      .contract-page-1.multi-buyer-p1 table.quad-tbl th, .contract-page-1.multi-buyer-p1 table.quad-tbl td { padding-top: 0.6px !important; padding-bottom: 1.4px !important; }
      table.a2-sched-tbl.spacious td { padding-top: 3px !important; padding-bottom: 5px !important; }
      table.a2-sched-tbl.medium td { padding-top: 1.6px !important; padding-bottom: 3px !important; }
      table.a2-sched-tbl.compact td { padding-top: 1.2px !important; padding-bottom: 2.4px !important; }
      .sig-sub { position: relative; top: -1px; }
    `;
    idoc.head.appendChild(h2cFixStyle);

    const pages = Array.from(idoc.querySelectorAll<HTMLElement>('.a4-page'));
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    for (let i = 0; i < pages.length; i++) {
      if (i > 0) doc.addPage('a4', 'portrait');
      const pageEl = pages[i];
      pageEl.style.boxShadow = 'none';
      pageEl.style.margin = '0';
      const canvas = await html2canvas(pageEl, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      doc.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    }

    const buyerSlug = buyers
      .map((b) => (b.nameEn || b.nameAr || '').trim())
      .filter(Boolean)
      .join('_')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 32);
    const suffix =
      mode === 'customer'
        ? ' - Customer Copy'
        : mode === 'paper'
        ? ' - Plain'
        : ' - Branded';
    const filename = `Sale_Contract_${unit.unitNo}${buyerSlug ? '_' + buyerSlug : ''}${suffix}.pdf`;
    return { blob: doc.output('blob'), filename };
  } finally {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }
}

export function openContract(
  unit: UnitDetails,
  buyers: ContractBuyer[],
  opts: ContractOptions,
  mode: LetterheadOutputMode = 'pdf'
): boolean {
  const html = buildContractHtml(unit, buyers, opts, window.location.origin, mode);
  openHtmlInSameWindow(`Bilingual SPA — ${unit.unitCode}`, html, {
    brandLabel: 'Veranda Sahl Hasheesh · Official SPA Contract',
    accentColor: '#168DA8',
    headerBg: '#1B3B6F',
  });
  return true;
}
