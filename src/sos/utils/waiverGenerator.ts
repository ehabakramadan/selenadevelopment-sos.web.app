import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { UnitDetails } from '../types/proposal';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';
import { amountInWordsAr, amountInWordsEn } from './numberToWords';
import { toDmy, toRtlDmy } from './contractGenerator';

export interface WaiverParty {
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
  additionalAddressEn?: string;
  additionalAddressAr?: string;
  phone: string;
  additionalPhone?: string;
  email: string;
  additionalEmail?: string;
}

export const emptyWaiverParty = (): WaiverParty => ({
  nameEn: '',
  nameAr: '',
  nationalityEn: '',
  nationalityAr: '',
  idType: 'Passport',
  idNumber: '',
  issueDate: '',
  expiryDate: '',
  addressEn: '',
  addressAr: '',
  additionalAddressEn: '',
  additionalAddressAr: '',
  phone: '',
  additionalPhone: '',
  email: '',
  additionalEmail: '',
});

export interface WaiverAgreementData {
  /** DD/MM/YYYY or YYYY-MM-DD */
  waiverDate: string;
  /** DD/MM/YYYY or YYYY-MM-DD */
  originalContractDate: string;
  maintenanceDepositEGP: number;
  assignors: WaiverParty[];
  assignees: WaiverParty[];
}

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function arSafe(escapedHtml: string): string {
  return `<span class="ar-txt" dir="rtl">${escapedHtml}</span>`;
}

const EN_DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const AR_DAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

function parseDateWithWeekday(raw: string): {
  dmyEn: string;
  ymdAr: string;
  dayEn: string;
  dayAr: string;
} {
  const s = (raw || '').trim();
  if (!s) {
    return {
      dmyEn: '____/____/2026',
      ymdAr: '2026/____/____',
      dayEn: '____________',
      dayAr: '____________',
    };
  }
  let yyyy = '';
  let mm = '';
  let dd = '';

  const iso = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (iso) {
    yyyy = iso[1];
    mm = iso[2].padStart(2, '0');
    dd = iso[3].padStart(2, '0');
  } else if (dmy) {
    dd = dmy[1].padStart(2, '0');
    mm = dmy[2].padStart(2, '0');
    yyyy = dmy[3];
  } else {
    const converted = toDmy(s);
    const m2 = converted.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m2) {
      dd = m2[1];
      mm = m2[2];
      yyyy = m2[3];
    }
  }

  if (yyyy && mm && dd) {
    const dt = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    const wd = Number.isNaN(dt.getTime()) ? 0 : dt.getDay();
    return {
      dmyEn: `${dd}/${mm}/${yyyy}`,
      ymdAr: `${yyyy}/${mm}/${dd}`,
      dayEn: EN_DAYS[wd] || 'Monday',
      dayAr: AR_DAYS[wd] || 'الإثنين',
    };
  }

  return {
    dmyEn: s,
    ymdAr: toRtlDmy(s) || s,
    dayEn: '____________',
    dayAr: '____________',
  };
}

function isEgyptianNationalIdParty(p: WaiverParty): boolean {
  if (p.idType !== 'National ID') return false;
  const natEn = (p.nationalityEn || '').toLowerCase();
  const natAr = (p.nationalityAr || '').trim();
  const digits = (p.idNumber || '').replace(/\D/g, '');
  return (
    natEn.includes('egypt') ||
    natAr.includes('مصر') ||
    digits.length === 14 ||
    (!natEn && !natAr)
  );
}

function extractMonthYear(raw: string): { mm: string; yyyy: string } | null {
  const s = (raw || '').trim();
  const my = s.match(/^(\d{1,2})[/.-](\d{4})$/);
  if (my) return { mm: my[1].padStart(2, '0'), yyyy: my[2] };
  const ym = s.match(/^(\d{4})[/.-](\d{1,2})$/);
  if (ym) return { mm: ym[2].padStart(2, '0'), yyyy: ym[1] };
  const dmy = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dmy) return { mm: dmy[2].padStart(2, '0'), yyyy: dmy[3] };
  const ymd = s.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/);
  if (ymd) return { mm: ymd[2].padStart(2, '0'), yyyy: ymd[1] };
  return null;
}

function fmtPartyDateAr(raw: string, monthYearOnly = false): string {
  const s = (raw || '').trim();
  if (!s) return '__________________';
  if (monthYearOnly) {
    const my = extractMonthYear(s);
    if (my) return `${my.yyyy}/${my.mm}`;
  }
  const p = parseDateWithWeekday(s);
  return p.ymdAr.includes('____') ? s : p.ymdAr;
}

function fmtPartyDateEn(raw: string, monthYearOnly = false): string {
  const s = (raw || '').trim();
  if (!s) return '__________________';
  if (monthYearOnly) {
    const my = extractMonthYear(s);
    if (my) return `${my.mm}/${my.yyyy}`;
  }
  const p = parseDateWithWeekday(s);
  return p.dmyEn.includes('____') ? s : p.dmyEn;
}

function renderBilingualPartyRows(
  p: WaiverParty,
  enHeader: string,
  arHeader: string,
  isPaper: boolean
): string {
  const idLabelEn = p.idType === 'National ID' ? 'National ID' : 'Passport No.';
  const idLabelAr = p.idType === 'National ID' ? 'الرقم القومي' : 'جواز السفر';
  const issueMonthYearOnly = isEgyptianNationalIdParty(p);
  const nameEn = p.nameEn.trim() || p.nameAr.trim() || '—';
  const nameAr = p.nameAr.trim() || p.nameEn.trim() || '—';
  const natEn = p.nationalityEn.trim() || p.nationalityAr.trim();
  const natAr = p.nationalityAr.trim() || p.nationalityEn.trim();
  const idVal = p.idNumber.trim();
  const hasIssue = Boolean((p.issueDate || '').trim());
  const hasExpiry = Boolean((p.expiryDate || '').trim());

  const datesValEn =
    hasIssue && hasExpiry
      ? `${fmtPartyDateEn(p.issueDate, issueMonthYearOnly)}  ·  ${fmtPartyDateEn(p.expiryDate)}`
      : hasIssue
      ? fmtPartyDateEn(p.issueDate, issueMonthYearOnly)
      : hasExpiry
      ? fmtPartyDateEn(p.expiryDate)
      : '';

  const dtHtmlAr =
    hasIssue && hasExpiry
      ? `<span class="ltr-span" dir="ltr">${esc(fmtPartyDateAr(p.issueDate, issueMonthYearOnly))}</span> · <span class="ltr-span" dir="ltr">${esc(fmtPartyDateAr(p.expiryDate))}</span>`
      : `<span class="ltr-span" dir="ltr">${esc(fmtPartyDateAr(hasIssue ? p.issueDate : p.expiryDate, hasIssue ? issueMonthYearOnly : false))}</span>`;

  const dtLblEn = hasIssue && hasExpiry ? 'Issue / Expiry' : hasIssue ? 'Date of Issue' : 'Date of Expiry';
  const dtLblAr = hasIssue && hasExpiry ? 'الإصدار / الانتهاء' : hasIssue ? 'تاريخ الإصدار' : 'تاريخ الانتهاء';

  const addrEn = p.addressEn.trim() || p.addressAr.trim();
  const addrAr = p.addressAr.trim() || p.addressEn.trim();
  const addAddrEn = (p.additionalAddressEn || '').trim() || (p.additionalAddressAr || '').trim();
  const addAddrAr = (p.additionalAddressAr || '').trim() || (p.additionalAddressEn || '').trim();

  // Strip trailing periods/dots from phone number and email on both sides
  const phoneVal = p.phone.trim().replace(/[\.\s·]+$/, '');
  const addPhoneVal = (p.additionalPhone || '').trim().replace(/[\.\s·]+$/, '');
  const emailVal = p.email.trim().replace(/[\.\s·]+$/, '');
  const addEmailVal = (p.additionalEmail || '').trim().replace(/[\.\s·]+$/, '');

  const rowsHtml: string[] = [];

  // Header row
  rowsHtml.push(`
    <div class="bi-row party-hdr-row">
      <div class="col-en"><div class="party-hdr">${esc(enHeader)}</div></div>
      <div class="col-ar"><div class="party-hdr">${esc(arHeader)}</div></div>
    </div>
  `);

  // 1. Full Name row (Paired in same bi-row: heights always match perfectly)
  rowsHtml.push(`
    <div class="bi-row party-field-row">
      <div class="col-en"><div class="p-row"><span class="p-lbl">Full Name</span><span class="p-val">${esc(nameEn)}</span></div></div>
      <div class="col-ar"><div class="p-row"><span class="p-lbl">الاسم بالكامل</span><span class="p-val">${esc(nameAr)}</span></div></div>
    </div>
  `);

  // 2. Nationality row (if present)
  if (natEn || natAr) {
    rowsHtml.push(`
      <div class="bi-row party-field-row">
        <div class="col-en"><div class="p-row"><span class="p-lbl">Nationality</span><span class="p-val">${esc(natEn)}</span></div></div>
        <div class="col-ar"><div class="p-row"><span class="p-lbl">الجنسية</span><span class="p-val">${esc(natAr)}</span></div></div>
      </div>
    `);
  }

  // 3. ID row
  if (idVal) {
    rowsHtml.push(`
      <div class="bi-row party-field-row">
        <div class="col-en"><div class="p-row"><span class="p-lbl">${esc(idLabelEn)}</span><span class="p-val">${esc(idVal)}</span></div></div>
        <div class="col-ar"><div class="p-row"><span class="p-lbl">${esc(idLabelAr)}</span><span class="p-val"><span class="ltr-span" dir="ltr">${esc(idVal)}</span></span></div></div>
      </div>
    `);
  }

  // 4. Issue / Expiry dates (if present)
  if (hasIssue || hasExpiry) {
    rowsHtml.push(`
      <div class="bi-row party-field-row">
        <div class="col-en"><div class="p-row"><span class="p-lbl">${esc(dtLblEn)}</span><span class="p-val">${esc(datesValEn)}</span></div></div>
        <div class="col-ar"><div class="p-row"><span class="p-lbl">${esc(dtLblAr)}</span><span class="p-val">${dtHtmlAr}</span></div></div>
      </div>
    `);
  }

  // 5. Domicile (if present)
  if (addrEn || addrAr) {
    rowsHtml.push(`
      <div class="bi-row party-field-row">
        <div class="col-en"><div class="p-row"><span class="p-lbl">Domicile</span><span class="p-val">${esc(addrEn)}</span></div></div>
        <div class="col-ar"><div class="p-row"><span class="p-lbl">محل الإقامة</span><span class="p-val">${esc(addrAr)}</span></div></div>
      </div>
    `);
  }

  // 5b. Additional Address (optional, e.g. home country / abroad address)
  if (addAddrEn || addAddrAr) {
    rowsHtml.push(`
      <div class="bi-row party-field-row">
        <div class="col-en"><div class="p-row"><span class="p-lbl">Address 2</span><span class="p-val">${esc(addAddrEn)}</span></div></div>
        <div class="col-ar"><div class="p-row"><span class="p-lbl">عنوان إضافي</span><span class="p-val">${esc(addAddrAr)}</span></div></div>
      </div>
    `);
  }

  // 6. Telephone (separate row — no overlap, no trailing dot)
  if (phoneVal) {
    rowsHtml.push(`
      <div class="bi-row party-field-row">
        <div class="col-en"><div class="p-row"><span class="p-lbl">Telephone</span><span class="p-val">${esc(phoneVal)}</span></div></div>
        <div class="col-ar"><div class="p-row"><span class="p-lbl">الهاتف</span><span class="p-val"><span class="ltr-span" dir="ltr">${esc(phoneVal)}</span></span></div></div>
      </div>
    `);
  }

  // 6b. Additional Telephone (optional)
  if (addPhoneVal) {
    rowsHtml.push(`
      <div class="bi-row party-field-row">
        <div class="col-en"><div class="p-row"><span class="p-lbl">Telephone 2</span><span class="p-val">${esc(addPhoneVal)}</span></div></div>
        <div class="col-ar"><div class="p-row"><span class="p-lbl">هاتف إضافي</span><span class="p-val"><span class="ltr-span" dir="ltr">${esc(addPhoneVal)}</span></span></div></div>
      </div>
    `);
  }

  // 7. Email (separate row — clean, no trailing dot)
  if (emailVal) {
    rowsHtml.push(`
      <div class="bi-row party-field-row">
        <div class="col-en"><div class="p-row"><span class="p-lbl">Email</span><span class="p-val">${esc(emailVal)}</span></div></div>
        <div class="col-ar"><div class="p-row"><span class="p-lbl">البريد</span><span class="p-val"><span class="ltr-span" dir="ltr">${esc(emailVal)}</span></span></div></div>
      </div>
    `);
  }

  // 7b. Additional Email (optional)
  if (addEmailVal) {
    rowsHtml.push(`
      <div class="bi-row party-field-row">
        <div class="col-en"><div class="p-row"><span class="p-lbl">Email 2</span><span class="p-val">${esc(addEmailVal)}</span></div></div>
        <div class="col-ar"><div class="p-row"><span class="p-lbl">بريد إضافي</span><span class="p-val"><span class="ltr-span" dir="ltr">${esc(addEmailVal)}</span></span></div></div>
      </div>
    `);
  }

  return rowsHtml.join('');
}

function renderPartyEn(p: WaiverParty, roleNote: string): string {
  const idLabel = p.idType === 'National ID' ? 'National ID No.' : 'Passport No.';
  const natVal = p.nationalityEn.trim() || p.nationalityAr.trim();
  const idVal = p.idNumber.trim();
  const hasIssue = Boolean((p.issueDate || '').trim());
  const hasExpiry = Boolean((p.expiryDate || '').trim());
  const datesVal =
    hasIssue && hasExpiry
      ? `${fmtPartyDateEn(p.issueDate)}  ·  ${fmtPartyDateEn(p.expiryDate)}`
      : hasIssue
      ? fmtPartyDateEn(p.issueDate)
      : hasExpiry
      ? fmtPartyDateEn(p.expiryDate)
      : '';
  const addrVal = p.addressEn.trim() || p.addressAr.trim();
  const phoneVal = p.phone.trim().replace(/\.+$/, '');
  const emailVal = p.email.trim();
  const contactVal = [phoneVal, emailVal].filter(Boolean).join('  ·  ');

  const rows: Array<[string, string]> = [
    ['Full Name', p.nameEn.trim() || p.nameAr.trim() || '—'],
    ...(natVal ? ([['Nationality', natVal]] as Array<[string, string]>) : []),
    ...(idVal ? ([[idLabel, idVal]] as Array<[string, string]>) : []),
    ...(datesVal
      ? ([
          [
            hasIssue && hasExpiry ? 'Issue / Expiry' : hasIssue ? 'Date of Issue' : 'Date of Expiry',
            datesVal,
          ],
        ] as Array<[string, string]>)
      : []),
    ...(addrVal ? ([['Domicile', addrVal]] as Array<[string, string]>) : []),
    ...(contactVal
      ? ([
          [
            phoneVal && emailVal
              ? 'Tel / Email'
              : phoneVal
              ? 'Tel'
              : 'Email',
            contactVal,
          ],
        ] as Array<[string, string]>)
      : []),
  ];
  return `
    <div class="party-card">
      ${rows
        .map(
          ([lbl, val]) =>
            `<div class="p-row"><span class="p-lbl">${esc(lbl)}</span><span class="p-val">${esc(val)}</span></div>`
        )
        .join('')}
    </div>`;
}

function renderPartyAr(p: WaiverParty, roleNote: string): string {
  const idLabel = p.idType === 'National ID' ? 'بطاقة رقم قومي' : 'جواز سفر رقم';
  const nameVal = p.nameAr.trim() || p.nameEn.trim() || '—';
  const natVal = p.nationalityAr.trim() || p.nationalityEn.trim();
  const addrVal = p.addressAr.trim() || p.addressEn.trim();
  const idVal = p.idNumber.trim();
  const hasIssue = Boolean((p.issueDate || '').trim());
  const hasExpiry = Boolean((p.expiryDate || '').trim());
  const phoneVal = p.phone.trim().replace(/\.+$/, '');
  const emailVal = p.email.trim();

  const arRows: string[] = [
    `<div class="p-row"><span class="p-lbl">الاسم بالكامل</span><span class="p-val">${esc(nameVal)}</span></div>`,
  ];
  if (natVal) {
    arRows.push(`<div class="p-row"><span class="p-lbl">الجنسية</span><span class="p-val">${esc(natVal)}</span></div>`);
  }
  if (idVal) {
    arRows.push(`<div class="p-row"><span class="p-lbl">${esc(idLabel)}</span><span class="p-val"><span class="ltr-span" dir="ltr">${esc(idVal)}</span></span></div>`);
  }
  if (hasIssue || hasExpiry) {
    const dtLbl = hasIssue && hasExpiry ? 'الإصدار / الانتهاء' : hasIssue ? 'تاريخ الإصدار' : 'تاريخ الانتهاء';
    const dtHtml =
      hasIssue && hasExpiry
        ? `<span class="ltr-span" dir="ltr">${esc(fmtPartyDateAr(p.issueDate))}</span> · <span class="ltr-span" dir="ltr">${esc(fmtPartyDateAr(p.expiryDate))}</span>`
        : `<span class="ltr-span" dir="ltr">${esc(fmtPartyDateAr(hasIssue ? p.issueDate : p.expiryDate))}</span>`;
    arRows.push(`<div class="p-row"><span class="p-lbl">${dtLbl}</span><span class="p-val">${dtHtml}</span></div>`);
  }
  if (addrVal) {
    arRows.push(`<div class="p-row"><span class="p-lbl">محل الإقامة</span><span class="p-val">${esc(addrVal)}</span></div>`);
  }
  if (phoneVal || emailVal) {
    const cLbl = phoneVal && emailVal ? 'الهاتف / البريد' : phoneVal ? 'الهاتف' : 'البريد';
    const cHtml =
      phoneVal && emailVal
        ? `<span class="ltr-span" dir="ltr">${esc(phoneVal)}</span> · <span class="ltr-span" dir="ltr">${esc(emailVal)}</span>`
        : `<span class="ltr-span" dir="ltr">${esc(phoneVal || emailVal)}</span>`;
    arRows.push(`<div class="p-row"><span class="p-lbl">${cLbl}</span><span class="p-val">${cHtml}</span></div>`);
  }

  return `
    <div class="party-card">
      ${arRows.join('')}
    </div>`;
}

export function buildWaiverHtml(
  unit: UnitDetails,
  data: WaiverAgreementData,
  origin: string,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';

  const wDate = parseDateWithWeekday(data.waiverDate);
  const cDate = parseDateWithWeekday(data.originalContractDate || unit.contractDate || '');

  const assignors = data.assignors.length > 0 ? data.assignors : [emptyWaiverParty()];
  const assignees = data.assignees.length > 0 ? data.assignees : [emptyWaiverParty()];

  const firstArticleHtml = `
        <div class="bi-row clause-hdr-row">
          <div class="col-en"><div class="clause-num">First Article — Discharge of Dues</div></div>
          <div class="col-ar"><div class="clause-num">البند الأول — خلو الطرف والمخالصة</div></div>
        </div>
        <div class="bi-row clause-body-row">
          <div class="col-en">
            <p class="clause-p">
              The First Party acknowledges that they have received all dues arising from this waiver upon signing hereof, and neither party has the right to claim anything against the other party or against Al Selena Hotels and Development L.L.C. pursuant to this waiver.
            </p>
          </div>
          <div class="col-ar">
            <p class="clause-p">
              يقر الطرف الأول بأنه استلم كافة مستحقاته الناشئة عن هذا التنازل عند التوقيع على هذا التنازل، ولا يحق لأي من الطرفين الرجوع على الطرف الآخر أو على شركة السيلينا للفنادق والتطوير العقاري – ذ.م.م بموجب هذا التنازل بأي شيء.
            </p>
          </div>
        </div>`;

  const secondArticleHtml = `
        <div class="bi-row clause-hdr-row">
          <div class="col-en"><div class="clause-num">Second Article — Finality &amp; Custody of Original Contract</div></div>
          <div class="col-ar"><div class="clause-num">البند الثاني — نهائية التنازل وتسليم أصل العقد</div></div>
        </div>
        <div class="bi-row clause-body-row">
          <div class="col-en">
            <p class="clause-p">
              This instrument constitutes a final and irrevocable waiver by the First Party of the contract executed for this residential unit — being the sole original copy in their possession — and its physical delivery to the Second Party. Should any other copy appear, it shall be deemed null, void, and of no legal effect.
            </p>
          </div>
          <div class="col-ar">
            <p class="clause-p">
              يُعد هذا تنازلاً نهائياً وباتاً من الطرف الأول عن العقد المحرر لهذه الوحدة السكنية والوحيد الموجود لديه وتسليمه للطرف الثاني، وليس بطرفه أي صورة أخرى من هذا العقد، وإذا ظهرت أي صورة منه تُعد لاغية ولا يُعتد بها.
            </p>
          </div>
        </div>`;

  const maintNum = Math.max(0, Math.round(Number(data.maintenanceDepositEGP) || 0));
  const maintFormatted = maintNum > 0 ? maintNum.toLocaleString('en-US') : '____________';
  const maintWordsEn =
    maintNum > 0
      ? amountInWordsEn(maintNum)
      : 'Only ________________________________________ Egyptian Pounds';
  const maintWordsAr =
    maintNum > 0
      ? amountInWordsAr(maintNum)
      : 'فقط ________________________________________ جنيهاً مصرياً لا غير';

  const thirdArticleHtml = `
        <div class="bi-row clause-hdr-row">
          <div class="col-en"><div class="clause-num">Third Article — Assumption of Contractual Obligations</div></div>
          <div class="col-ar"><div class="clause-num">البند الثالث — الحلول في الالتزامات التعاقدية</div></div>
        </div>
        <div class="bi-row clause-body-row">
          <div class="col-en">
            <p class="clause-p">
              The Second Party acknowledges having received the original contract for the aforementioned residential unit from the First Party and undertakes to adhere to all terms, covenants, and obligations set forth in the said contract and its appendices before Al Selena Hotels and Development L.L.C.
            </p>
          </div>
          <div class="col-ar">
            <p class="clause-p">
              يقر الطرف الثاني بأنه تسلم العقد الخاص بالوحدة السكنية المذكورة من الطرف الأول، على أن يلتزم بكل ما جاء بجميع بنود العقد المذكور وملاحقه أمام شركة السيلينا للفنادق والتطوير العقاري – ذ.م.م.
            </p>
          </div>
        </div>`;

  const fourthArticleHtml = `
        <div class="bi-row clause-hdr-row">
          <div class="col-en"><div class="clause-num">Fourth Article — Maintenance Deposit Undertaking</div></div>
          <div class="col-ar"><div class="clause-num">البند الرابع — التعهد بسداد وديعة الصيانة</div></div>
        </div>
        <div class="bi-row clause-body-row">
          <div class="col-en">
            <p class="clause-p">
              The Second Party undertakes to pay the maintenance deposit amounting to <b>${esc(maintFormatted)} EGP</b> (${esc(maintWordsEn)}) upon delivery of the unit.
            </p>
          </div>
          <div class="col-ar">
            <p class="clause-p">
              يلتزم الطرف الثاني بدفع مبلغ وديعة الصيانة وقدره <b class="ltr-span" dir="ltr">${esc(maintFormatted)}</b> ج.م (${esc(maintWordsAr)}) عند استلام الوحدة.
            </p>
          </div>
        </div>`;

  // Continuous flow packer: estimate exact rendered height (mm) of Date + Parties + Preamble,
  // then pack Articles 1..4 tightly in sequence onto Page 1 with zero artificial empty gaps,
  // overflowing onto Page 2 ONLY when needed.
  const allParties = [...assignors, ...assignees];
  const renderedPartyMm = allParties.reduce((sum, p) => {
    let rows = 1; // Full Name always rendered
    if (p.nationalityEn.trim() || p.nationalityAr.trim()) rows += 1;
    if (p.idNumber.trim()) rows += 1;
    if ((p.issueDate || '').trim() || (p.expiryDate || '').trim()) rows += 1;
    const addr = (p.addressEn || p.addressAr || '').trim();
    if (addr) rows += addr.length > 46 ? 2 : 1;
    if (p.phone.trim() || p.email.trim()) rows += 1;
    if ((p.additionalAddressEn || p.additionalAddressAr || '').trim()) rows += 1;
    if ((p.additionalPhone || '').trim()) rows += 1;
    if ((p.additionalEmail || '').trim()) rows += 1;
    return sum + 7.5 + rows * 5.4;
  }, 0);

  const page1BudgetMm = isPaper ? 168 : 178;
  let usedMm = 12 + renderedPartyMm + 35; // Date row + Parties + Preamble
  const orderedArticles = [
    { html: firstArticleHtml, mm: 23.5 },
    { html: secondArticleHtml, mm: 26.5 },
    { html: thirdArticleHtml, mm: 25.5 },
    { html: fourthArticleHtml, mm: 21.5 },
  ];
  const page1Articles: string[] = [];
  const page2Articles: string[] = [];
  let overflowed = false;
  for (const art of orderedArticles) {
    if (!overflowed && usedMm + art.mm <= page1BudgetMm) {
      page1Articles.push(art.html);
      usedMm += art.mm;
    } else {
      overflowed = true;
      page2Articles.push(art.html);
    }
  }
  const totalPages = page2Articles.length > 0 ? 2 : 1;

  const padLeft = isCustomer ? '38.1mm' : '16mm';
  const padRight = isCustomer ? '12.7mm' : '16mm';
  const padTop = isPaper ? '38mm' : '31mm';
  const padBottom = isPaper ? '14mm' : '11mm';

  const pageHeaderHtml = `
    <div class="lh-top" dir="ltr">
      ${renderBrandHeaderInnerHtml(origin)}
    </div>`;

  const pageFooterHtml = (pageNum: number) => `
    <div class="lh-foot" dir="ltr">
      ${renderBrandFooterLineHtml(
        `Selena Development · Veranda Sahl Hasheesh · Waiver Agreement · Unit ${esc(
          unit.unitNo
        )} · Page ${pageNum} of ${totalPages}`,
        `سيلينا للتطوير · فيراندا سهل حشيش · اتفاقية تنازل · وحدة ${esc(
          unit.unitNo
        )} · صفحة ${pageNum} من ${totalPages}`
      )}
    </div>`;

  // Side-by-side equal single-row signature block at the bottom of EVERY page.
  // Automatically includes Co-Assignor / Co-Assignee signature lines in the same row (e.g. 4 in line).
  // Ordered Right-to-Left: Assignor -> Co-Assignor -> Assignee -> Co-Assignee -> Al Selena Hotels and Development L.L.C.
  const sigBoxes: { en: string; ar: string }[] = [
    {
      en: assignors.length + assignees.length >= 3
        ? 'Al Selena Hotels & Dev. L.L.C.'
        : 'Al Selena Hotels and Development L.L.C.',
      ar: 'السيلينا للفنادق والتطوير ذ.م.م.',
    },
    ...[...assignees].reverse().map((_, revIdx) => {
      const idx = assignees.length - 1 - revIdx;
      return {
        en:
          idx === 0
            ? 'Second Party / Assignee'
            : assignees.length > 2
            ? `Second Party / Co-Assignee #${idx}`
            : 'Second Party / Co-Assignee',
        ar:
          idx === 0
            ? 'الطرف الثاني / المتنازل إليه'
            : assignees.length > 2
            ? `الطرف الثاني / المتنازل إليه المشارك #${idx}`
            : 'الطرف الثاني / المتنازل إليه المشارك',
      };
    }),
    ...[...assignors].reverse().map((_, revIdx) => {
      const idx = assignors.length - 1 - revIdx;
      return {
        en:
          idx === 0
            ? 'First Party / Assignor'
            : assignors.length > 2
            ? `First Party / Co-Assignor #${idx}`
            : 'First Party / Co-Assignor',
        ar:
          idx === 0
            ? 'الطرف الأول / المتنازل'
            : assignors.length > 2
            ? `الطرف الأول / المتنازل المشارك #${idx}`
            : 'الطرف الأول / المتنازل المشارك',
      };
    }),
  ];

  const isFourPlusSigs = sigBoxes.length >= 4;
  const sigCapEn = isFourPlusSigs ? 'Signature &amp; Date' : 'Authorized Signature &amp; Date';
  const signaturesBlockHtml = `
    <div class="sig-grid sig-grid-multi${isFourPlusSigs ? ' sig-grid-4plus' : ''}" style="grid-template-columns: repeat(${sigBoxes.length}, minmax(0, 1fr));">
      ${sigBoxes
        .map(
          (box) => `
      <div class="sig-box">
        <div class="sig-blank-area"></div>
        <div class="sig-line"></div>
        <div class="sig-sub sig-sub-multi">
          <b dir="ltr">${esc(box.en)}</b>
          <b class="ar sig-ar-lbl" dir="rtl" lang="ar">${arSafe(box.ar)}</b>
          <span class="sig-cap-txt" dir="ltr">${sigCapEn} · <span class="ar-cap" dir="rtl">${arSafe('التوقيع والتاريخ')}</span></span>
        </div>
      </div>`
        )
        .join('')}
    </div>
  `;

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Waiver Agreement — ${esc(unit.unitNo)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Carlito:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: ${isPaper ? '#000000' : '#09090b'};
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 14px;
    line-height: 1.45;
  }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? `
    body, body * { color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; }
  ` : ''}

  .a4-page {
    --lh-bleed-left: ${padLeft};
    position: relative;
    width: 210mm;
    height: 297mm;
    margin: 0 auto;
    padding: ${padTop} ${padRight} ${padBottom} ${padLeft};
    background: #fff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
  }
  .a4-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }

  .lh-top {
    position: absolute;
    top: 15mm;
    left: 16mm;
    right: 16mm;
    display: flex;
    visibility: ${isPaper ? 'hidden' : 'visible'};
    align-items: center;
    justify-content: space-between;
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
  .doc-masthead h1.mh-en {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 18px !important;
    font-weight: 700 !important;
    margin: 0;
    color: ${isPaper ? '#000000' : '#09090b'};
    line-height: 1.2 !important;
  }
  h1.mh-ar,
  .doc-masthead h1.mh-ar {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 15px !important;
    font-weight: 600 !important;
    line-height: 1.2 !important;
    color: ${isPaper ? '#000000' : '#09090b'};
    position: relative;
    top: 0.5px;
  }
  .hsub,
  .doc-masthead .hsub.mh-en {
    color: ${isPaper ? '#000000' : '#52525b'};
    font-size: 10px !important;
    line-height: 1.25 !important;
    margin: 0;
  }
  .hsub.hsub-veranda,
  .hsub.hsub-veranda.mh-en {
    font-size: 10px !important;
    line-height: 1.25 !important;
    color: ${isPaper ? '#000000' : '#233d72'};
  }
  .hsub b { color: ${isPaper ? '#000000' : '#233d72'}; font-weight: 700; }
  .hsub.mh-ar,
  .doc-masthead .hsub.mh-ar {
    font-size: 9.2px !important;
    line-height: 1.25 !important;
    position: relative;
    top: 0.5px;
  }
  .hsub.hsub-veranda.mh-ar {
    font-size: 9.2px !important;
    line-height: 1.25 !important;
    color: ${isPaper ? '#000000' : '#233d72'};
    font-weight: 700;
  }
  .rule {
    height: 0.9px;
    background: ${isPaper ? '#000000' : '#27272a'};
    margin: 1.4mm 0 2mm;
  }

  .bi-sheet {
    flex: 1;
    display: flex;
    flex-direction: column;
    position: relative;
  }
  .bi-sheet::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    width: 1px;
    background: ${isPaper ? '#a1a1aa' : '#cbd5e1'};
    transform: translateX(-0.5px);
  }

  .bi-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 5.5mm;
    margin-bottom: 1.4mm;
  }
  .bi-row.party-hdr-row {
    margin-top: 1.3mm;
    margin-bottom: 0.25mm;
  }
  .bi-row.party-field-row {
    margin-bottom: 0.1mm;
  }
  .bi-row.preamble-row {
    margin-top: 3mm;
    margin-bottom: 0.4mm;
  }
  .bi-row.clause-hdr-row {
    margin-bottom: 0.6mm;
  }
  .bi-row.clause-body-row {
    margin-bottom: 3mm;
  }
  .bi-row.clause-body-row:last-child {
    margin-bottom: 0;
  }

  .col-en {
    direction: ltr;
    text-align: left;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 9.6pt;
    line-height: 1.34;
  }
  .col-ar {
    direction: rtl;
    text-align: right;
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 8.8pt;
    line-height: 1.40;
  }
  .ltr-span {
    direction: ltr;
    unicode-bidi: isolate;
    display: inline-block;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 9.1pt;
    max-width: 100%;
    overflow-wrap: anywhere;
  }
  .keep-bracket {
    display: inline-block;
    white-space: nowrap;
  }

  /* Standard Party Section Headers matching Sale Contract (No Boxes) */
  .party-hdr {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 10pt;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#18181b'};
    margin: 0.15mm 0 0.2mm;
    padding-bottom: 0.35mm;
    border-bottom: 0.9px solid ${isPaper ? '#000000' : '#e4e4e7'};
  }
  .col-ar .party-hdr {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 9.0pt;
    font-weight: 600;
  }

  .party-card {
    border: none;
    border-radius: 0;
    background: transparent;
    padding: 0.4mm 0;
    margin-bottom: 0.8mm;
  }
  .p-row {
    display: grid;
    grid-template-columns: 19.5mm 1fr;
    gap: 1mm;
    padding: 0.3px 0;
    border-bottom: 1px solid ${isPaper ? '#e5e7eb' : '#f1f5f9'};
    font-size: 9.2pt;
    line-height: 1.20;
  }
  .col-ar .p-row {
    grid-template-columns: 20.5mm 1fr;
  }
  .p-row:last-of-type { border-bottom: none; }
  .p-lbl {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#4b5563'};
    font-size: 8.6pt;
    white-space: nowrap;
  }
  .col-ar .p-lbl {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 8.0pt;
  }
  .p-val {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-weight: 600;
    color: #09090b;
    font-size: 9.2pt;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .col-ar .p-val {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 8.5pt;
  }
  .p-role-badge {
    margin-top: 1mm;
    padding-top: 0.6mm;
    border-top: 1px solid #e4e4e7;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 9.0pt;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#233d72'};
  }
  .col-ar .p-role-badge {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 8.3pt;
  }

  /* BORDERLESS ARTICLES */
  .clause-item {
    border: none;
    background: transparent;
    padding: 0;
    margin-bottom: 1.2mm;
  }
  .clause-num {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 9.6pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: ${isPaper ? '#000000' : '#1d4ed8'};
    margin-bottom: 0.35mm;
  }
  .col-ar .clause-num {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    letter-spacing: 0;
    font-size: 8.8pt;
  }

  .clause-p {
    margin: 0;
    text-align: justify;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 9.6pt;
    line-height: 1.35;
  }
  .col-ar .clause-p {
    text-align: justify;
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 8.8pt;
    line-height: 1.42;
  }

  /* PAGE 1 INITIALS LINE */
  .page-initials-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 7.5mm;
    margin-top: auto;
    padding-top: 3.5mm;
    padding-bottom: 0.5mm;
  }
  .initials-col {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 9.5pt;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#18181b'};
  }
  .initials-line {
    display: inline-block;
    width: 26mm;
    border-bottom: 0.9px solid #000000;
    height: 10px;
    margin: 0 2px;
  }
  .initials-sep {
    color: #94a3b8;
    padding: 0 4px;
  }

  /* Minimal Unboxed Single-Row Bottom Signature Lines matching Sale Contract */
  .page-bottom {
    flex-shrink: 0;
    padding-top: 1.5mm;
  }
  .sig-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    align-items: stretch;
  }
  .sig-grid.sig-grid-multi {
    gap: 14px;
  }
  .sig-grid.sig-grid-4plus {
    gap: 10px;
  }
  .sig-box {
    border: none;
    border-radius: 0;
    padding: 2px 2px 2px;
    background: transparent;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: stretch;
    min-width: 0;
  }
  .sig-blank-area {
    flex: 0 0 13mm;
    height: 13mm;
  }
  .sig-line {
    border-bottom: 0.8px solid #000000;
    margin-top: 0;
    margin-bottom: 4px;
    width: 100%;
  }
  .sig-sub.sig-sub-multi {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: center;
    text-align: center;
    gap: 1.5px;
    line-height: 1.2;
  }
  .sig-sub.sig-sub-multi b {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-weight: 700;
    font-size: 10.2px;
    line-height: 1.2;
    color: ${isPaper ? '#000000' : '#18181b'};
    white-space: nowrap;
  }
  .sig-sub.sig-sub-multi b.sig-ar-lbl {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-weight: 600 !important;
    font-size: 9.1px !important;
    line-height: 1.18 !important;
    white-space: nowrap;
  }
  .sig-sub.sig-sub-multi .sig-cap-txt {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 8.5px;
    color: #52525b;
    white-space: nowrap;
    margin-top: 1.5px;
  }
  .sig-grid-4plus .sig-sub.sig-sub-multi b {
    font-size: 8.3px;
    white-space: normal;
  }
  .sig-grid-4plus .sig-sub.sig-sub-multi b.sig-ar-lbl {
    font-size: 8.0px !important;
    white-space: normal;
  }
  .sig-grid-4plus .sig-sub.sig-sub-multi .sig-cap-txt {
    font-size: 7.4px;
    white-space: nowrap;
  }

  .lh-foot {
    visibility: ${isPaper ? 'hidden' : 'visible'};
    padding-top: 1.8mm;
  }

  @media screen {
    html, body { background: #52525b; padding: 4mm 0; }
    .a4-page { margin: 4mm auto; box-shadow: 0 8px 30px rgba(0, 0, 0, 0.28); }
  }
  @media print {
    html, body { background: #fff; padding: 0; }
    .a4-page { margin: 0; box-shadow: none; }
  }
</style>
</head>
<body>
  <!-- PAGE 1 -->
  <div class="a4-page">
    <div>
      ${pageHeaderHtml}
      <div class="doc-masthead">
        <div class="mh-row mh-title-row">
          <h1 class="mh-en" dir="ltr">Waiver Agreement of Unit (${esc(unit.unitNo)})</h1>
          <h1 class="mh-ar ar" dir="rtl">${arSafe(`اتفاق تنازل عن وحدة (${esc(unit.unitNo)})`)}</h1>
        </div>
        <div class="mh-row mh-sub-row">
          <div class="mh-en hsub hsub-veranda" dir="ltr"><b>Veranda Sahl Hasheesh</b> · Legal Assignment</div>
          <div class="mh-ar hsub hsub-veranda ar" dir="rtl"><b>منتجع فيراندا سهل حشيش</b> · تنازل قانوني</div>
        </div>
      </div>
      <div class="rule"></div>

      <div class="bi-sheet">
        <div class="bi-row">
          <div class="col-en">
            On <b>${esc(wDate.dayEn)}</b>, corresponding to <b>${esc(wDate.dmyEn)}</b>, this Agreement is entered into by and between:
          </div>
          <div class="col-ar">
            أنه في يوم <b>${esc(wDate.dayAr)}</b> الموافق <b class="ltr-span" dir="ltr">${esc(wDate.ymdAr)}</b> تم الاتفاق والتراضي بين كلٍّ من:
          </div>
        </div>

        ${assignors
          .map((a, idx) => {
            const enHdr =
              idx === 0
                ? 'First Party (Assignor)'
                : assignors.length > 2
                ? `First Party (Co-Assignor #${idx})`
                : 'First Party (Co-Assignor)';
            const arHdr =
              idx === 0
                ? 'أولاً: الطرف الأول (المتنازل)'
                : assignors.length > 2
                ? `الطرف الأول (المتنازل المشارك #${idx})`
                : 'الطرف الأول (المتنازل المشارك)';
            return renderBilingualPartyRows(a, enHdr, arHdr, isPaper);
          })
          .join('')}

        ${assignees
          .map((b, idx) => {
            const enHdr =
              idx === 0
                ? 'Second Party (Assignee)'
                : assignees.length > 2
                ? `Second Party (Co-Assignee #${idx})`
                : 'Second Party (Co-Assignee)';
            const arHdr =
              idx === 0
                ? 'ثانياً: الطرف الثاني (المتنازل إليه)'
                : assignees.length > 2
                ? `الطرف الثاني (المتنازل إليه المشارك #${idx})`
                : 'الطرف الثاني (المتنازل إليه المشارك)';
            return renderBilingualPartyRows(b, enHdr, arHdr, isPaper);
          })
          .join('')}

        <div class="bi-row preamble-row">
          <div class="col-en"><div class="clause-num">Preamble &amp; Subject of Assignment</div></div>
          <div class="col-ar"><div class="clause-num">تمهيد وموضوع التنازل</div></div>
        </div>
        <div class="bi-row clause-body-row">
          <div class="col-en">
            <p class="clause-p">
              The First Party, owner of residential unit number <b>${esc(unit.unitNo)}</b> <span class="keep-bracket">(${esc(unit.unitType)})</span> located in <b>Veranda Sahl Hasheesh Resort — Hurghada — Red Sea</b>, pursuant to the original contract concluded with <b>Al Selena Hotels and Development L.L.C.</b> on <b>${esc(cDate.dayEn)}</b> dated <b>${esc(cDate.dmyEn)}</b>, has assigned the aforementioned residential unit, its contract, and appendices to the Second Party, and both parties have agreed as follows:
            </p>
          </div>
          <div class="col-ar">
            <p class="clause-p">
              قام الطرف الأول المالك للوحدة السكنية رقم <b class="ltr-span" dir="ltr">${esc(unit.unitNo)}</b> الكائنة بمنتجع <b>فيراندا سهل حشيش - الغردقة – البحر الأحمر</b> بموجب العقد الأصلي لهذه الوحدة والمبرم مع <b>شركة السيلينا للفنادق والتطوير العقاري – ذ.م.م</b> في يوم <b>${esc(cDate.dayAr)}</b> الموافق <b class="ltr-span" dir="ltr">${esc(cDate.ymdAr)}</b>، بالتنازل عن الوحدة السكنية المذكورة وعقدها وملاحقه إلى الطرف الثاني، وقد اتفق الطرفان على الآتي:
            </p>
          </div>
        </div>
        ${page1Articles.join('')}
      </div>
    </div>
    <div class="page-bottom">
      ${signaturesBlockHtml}
      ${pageFooterHtml(1)}
    </div>
  </div>
  ${
    page2Articles.length > 0
      ? `
  <!-- PAGE 2 -->
  <div class="a4-page">
    <div>
      ${pageHeaderHtml}
      <div class="doc-masthead">
        <div class="mh-row mh-title-row">
          <h1 class="mh-en" dir="ltr">Waiver Agreement · Continued</h1>
          <h1 class="mh-ar ar" dir="rtl">${arSafe(`اتفاق تنازل · تابع`)}</h1>
        </div>
        <div class="mh-row mh-sub-row">
          <div class="mh-en hsub hsub-veranda" dir="ltr"><b>Veranda Sahl Hasheesh · Hurghada · Red Sea</b> · Unit (${esc(unit.unitNo)})</div>
          <div class="mh-ar hsub hsub-veranda ar" dir="rtl"><b>منتجع فيراندا سهل حشيش · الغردقة · البحر الأحمر</b> · وحدة (${esc(unit.unitNo)})</div>
        </div>
      </div>
      <div class="rule"></div>

      <div class="bi-sheet">
        ${page2Articles.join('')}
      </div>
    </div>
    <div class="page-bottom">
      ${signaturesBlockHtml}
      ${pageFooterHtml(2)}
    </div>
  </div>`
      : ''
  }
</body>
</html>`;
}

export async function buildWaiverPdfBlob(
  unit: UnitDetails,
  data: WaiverAgreementData,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const html = buildWaiverHtml(unit, data, origin, mode);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '220mm';
  iframe.style.height = '620mm';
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
    if (!idoc) throw new Error('Could not initialize Waiver Agreement PDF renderer.');

    if (idoc.fonts && typeof idoc.fonts.ready?.then === 'function') {
      await Promise.race([
        idoc.fonts.ready,
        new Promise<void>((r) => setTimeout(r, 2500)),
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
    await new Promise((r) => setTimeout(r, 100));

    const pages = Array.from(idoc.querySelectorAll<HTMLElement>('.a4-page'));
    if (pages.length === 0) throw new Error('Missing Waiver Agreement page containers.');

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      p.style.boxShadow = 'none';
      p.style.margin = '0';
      const canvas = await html2canvas(p, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      if (i > 0) doc.addPage();
      doc.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    }

    const suffix =
      mode === 'customer'
        ? ' - Customer Copy'
        : mode === 'paper'
        ? ' - Plain'
        : ' - Branded';
    const filename = `Waiver Agreement - ${unit.unitNo}${suffix}.pdf`;
    return { blob: doc.output('blob'), filename };
  } finally {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }
}
