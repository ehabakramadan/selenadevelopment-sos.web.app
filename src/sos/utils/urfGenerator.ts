import { jsPDF } from 'jspdf';
import { CurrencyCode, UnitDetails } from '../types/proposal';
import { getInstallmentFrequencyMeta } from './formatters';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  drawBrandFooterPdf,
  drawBrandHeaderPdf,
  loadBrandLogoPngDataUrl,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';
import { triggerBlobDownload } from './pdfGenerator';
import type { BankCurrencyFilter, PaymentRequestCurrency } from './paymentRequestGenerator';
import {
  BANK_OPTIONS,
  buildBankSectionPdfOrDefault,
  formatBankCurrenciesTag,
} from './urfBankHelper';

export interface UrfBuyerRecord {
  fullName: string;
  nationality: string;
  idType: string;
  idNumber: string;
  issueDate: string;
  expiryDate: string;
  phone: string;
  email: string;
  address: string;
}

export interface UrfDocumentPayload {
  ref: string;
  date: string;
  primaryBuyer: UrfBuyerRecord;
  jointBuyers: UrfBuyerRecord[];
  amountPaidEGP: number;
  paidCurrency?: CurrencyCode;
  paidOriginalAmount?: number;
  paidExchangeRate?: number;
  paymentDate: string;
  paymentMethod: string;
  notes: string;
  currency?: PaymentRequestCurrency;
  currencies?: CurrencyCode[];
  bankId?: string;
}

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const egp = (n: number) => `${Math.round(n).toLocaleString('en-US')} EGP`;

function computeUrfFinancials(unit: UnitDetails, amountPaidEGP: number) {
  const MIN_DP_PERCENT = 15;
  const minDpEGP = (unit.finalPriceEGP * MIN_DP_PERCENT) / 100;
  const isCash = unit.paymentMode === 'cash';
  const dpEGP = isCash ? unit.finalPriceEGP : Math.max(unit.downPaymentEGP, minDpEGP);
  const dpPercent =
    unit.finalPriceEGP > 0
      ? Number(((dpEGP / unit.finalPriceEGP) * 100).toFixed(2))
      : MIN_DP_PERCENT;
  const outstanding = Math.max(0, dpEGP - amountPaidEGP);
  const remainingBalance = Math.max(0, unit.finalPriceEGP - dpEGP);
  const freq = getInstallmentFrequencyMeta(unit.installmentFrequency);
  const equalLabel =
    unit.installmentFrequency === 'Quarterly'
      ? `${unit.numberOfInstallments} Equal Quarters`
      : `${unit.numberOfInstallments} Equal ${freq.pluralLabel}`;
  return {
    isCash,
    dpEGP,
    dpPercent,
    outstanding,
    remainingBalance,
    freq,
    equalLabel,
  };
}

export function defaultUrfFormData(unit: any): UrfDocumentPayload {
  return {
    ref: `URF-${unit.unitNo}-${Date.now().toString().slice(-4)}`,
    date: new Date().toLocaleDateString('en-GB'),
    primaryBuyer: {
      fullName: 'Verified Buyer',
      nameAr: '',
      nationalityEn: 'Egyptian',
      nationalityAr: 'مصري',
      idType: 'National ID',
      idNumber: '',
      issueDate: '',
      addressEn: '',
      addressAr: '',
      phone: '',
      email: '',
      jobTitle: '',
    },
    jointBuyers: [],
    amountPaidEGP: Math.round(unit.downPaymentEGP || 0),
    paymentDate: new Date().toISOString().slice(0, 10),
    paymentMethod: 'Bank Wire / CIB',
    notes: 'Generated via Document Suite',
    currency: 'EGP',
    currencies: ['EGP'],
  };
}

/**
 * Builds clean A4 HTML for the Unit Reservation Form (URF), matching the exact
 * Selena Development header spacing, KPI cards, buyer table, unit/payment tables,
 * and multi-currency bank accounts section of the Payment Request.
 */
export function buildUrfPreviewHtml(
  unit: UnitDetails,
  data: UrfDocumentPayload,
  origin: string,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const {
    isCash,
    dpEGP,
    dpPercent,
    outstanding,
    remainingBalance,
    equalLabel,
  } = computeUrfFinancials(unit, data.amountPaidEGP);

  const bank = BANK_OPTIONS.find((b) => b.id === data.bankId) || BANK_OPTIONS[0];
  const allBuyers = [data.primaryBuyer, ...data.jointBuyers];
  const unitDigits = unit.unitNo.includes('-')
    ? unit.unitNo.split('-').pop() || unit.unitNo
    : unit.unitNo;

  const row = (k: string, v: string, highlight = false) =>
    `<tr class="${highlight ? 'hl-row' : ''}"><th>${esc(k)}</th><td>${esc(v) || '&nbsp;'}</td></tr>`;

  const optRow = (k: string, v: string, alwaysShow = false) =>
    !alwaysShow && !(v || '').trim() ? '' : row(k, v);

  const buyerTableHtml = (() => {
    if (allBuyers.length === 1) {
      const b = allBuyers[0];
      return `
      <table class="urf-tbl">
        <tbody>
          ${optRow('Full Name', b.fullName, true)}
          ${optRow('Nationality', b.nationality)}
          ${optRow(b.idType === 'Passport' ? 'Passport No.' : 'ID Card No.', b.idNumber)}
          ${optRow('Date of Issue', b.issueDate)}
          ${optRow('Date of Expiry', b.expiryDate)}
          ${optRow('Address', b.address)}
          ${optRow('Tel No.', b.phone)}
          ${optRow('Email', b.email)}
        </tbody>
      </table>`;
    }

    const allPassports = allBuyers.every((b) => b.idType === 'Passport');
    const allNatIds = allBuyers.every((b) => b.idType !== 'Passport');
    const idLabel = allPassports
      ? 'Passport No.'
      : allNatIds
      ? 'ID Card No.'
      : 'ID / Passport No.';

    const formatId = (b: UrfBuyerRecord) => {
      if (!b.idNumber.trim()) return '&nbsp;';
      if (allPassports || allNatIds) return esc(b.idNumber);
      return `${esc(b.idType === 'Passport' ? 'Passport: ' : 'ID: ')}${esc(b.idNumber)}`;
    };

    const headCols = allBuyers
      .map((_b, idx) =>
        idx === 0
          ? '<th>Primary Buyer</th>'
          : `<th>${allBuyers.length === 2 ? 'Joint Buyer' : `Joint Buyer ${idx}`}</th>`
      )
      .join('');

    const mRow = (
      label: string,
      getVal: (b: UrfBuyerRecord) => string,
      raw = false,
      alwaysShow = false
    ) => {
      if (
        !alwaysShow &&
        allBuyers.every((b) => {
          const v = getVal(b).replace(/&nbsp;/g, '').trim();
          return !v;
        })
      ) {
        return '';
      }
      const tds = allBuyers
        .map((b) => {
          const v = getVal(b);
          return `<td>${raw ? v : esc(v) || '&nbsp;'}</td>`;
        })
        .join('');
      return `<tr><th>${esc(label)}</th>${tds}</tr>`;
    };

    return `
    <table class="urf-tbl multi-tbl">
      <thead>
        <tr><th class="field-head">Details</th>${headCols}</tr>
      </thead>
      <tbody>
        ${mRow('Full Name', (b) => b.fullName, false, true)}
        ${mRow('Nationality', (b) => b.nationality)}
        ${mRow(idLabel, formatId, true)}
        ${mRow('Date of Issue', (b) => b.issueDate)}
        ${mRow('Date of Expiry', (b) => b.expiryDate)}
        ${mRow('Address', (b) => b.address)}
        ${mRow('Tel No.', (b) => b.phone)}
        ${mRow('Email', (b) => b.email)}
      </tbody>
    </table>`;
  })();

  const paymentPricingRows =
    unit.discountEGP > 0
      ? [
          row('Unit Price', egp(unit.unitPriceEGP)),
          row(
            isCash
              ? `Cash Discount (${unit.discountPercent}%)`
              : `Discount (${unit.discountPercent}%)`,
            `- ${egp(unit.discountEGP)}`
          ),
          row('Final Unit Price', egp(unit.finalPriceEGP)),
        ].join('')
      : row('Unit Price', egp(unit.unitPriceEGP));

  const areaStr =
    unit.roofAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² BUA + ${unit.roofAreaSqm} m² Roof`
      : unit.gardenAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² BUA + ${unit.gardenAreaSqm} m² Garden`
      : `${unit.builtUpAreaSqm} m² Gross BUA`;

  const unitRowsHtml = [
    row('Project', 'Veranda Sahl Hasheesh'),
    row('Zone / Building', `Zone ${unit.unitNo.charAt(0)} · ${unit.buildingCode || unit.unitNo.split('-')[0]}`),
    row('Floor Elevation', unit.floor || '-'),
    row('Unit No.', unitDigits),
    row('Unit Type', unit.unitType),
    row('Model Type', unit.positionLabel),
    row('Area', areaStr),
    row('Scheduled Delivery', unit.formattedDeliveryDate),
  ].join('');

  const paidCur: CurrencyCode = data.paidCurrency || 'EGP';
  const isForeignPaid =
    paidCur !== 'EGP' &&
    Boolean(data.paidOriginalAmount && data.paidOriginalAmount > 0) &&
    Boolean(data.paidExchangeRate && data.paidExchangeRate > 0);
  const rateDateStr = data.paymentDate.trim() || data.date || new Date().toLocaleDateString('en-GB');
  const compactEqualLabel = equalLabel
    .replace(/Quarterly/gi, 'Qtr')
    .replace(/Semi-Annual/gi, 'Semi-Ann')
    .replace(/Monthly/gi, 'Mo');
  const paymentMethodDisplay =
    isForeignPaid && data.paymentDate.trim()
      ? `${data.paymentMethod} · ${data.paymentDate.trim()}`
      : data.paymentMethod;

  const paymentRowsHtml = [
    paymentPricingRows,
    row(isCash ? 'Full Payment (Cash)' : `Down Payment (${dpPercent}%)`, egp(dpEGP)),
    isForeignPaid
      ? row(
          'Amount Paid',
          `${Math.round(data.paidOriginalAmount!).toLocaleString('en-US')} ${paidCur}`,
          true
        )
      : row('Amount Paid', egp(data.amountPaidEGP), true),
    isForeignPaid
      ? row(
          'Exchange Rate',
          `1 ${paidCur} = ${Number(data.paidExchangeRate).toFixed(2)} EGP (${rateDateStr})`
        )
      : row('Payment Currency', 'EGP (Egyptian Pound)'),
    isForeignPaid
      ? row('EGP Equivalent', egp(data.amountPaidEGP))
      : row('Payment Date', data.paymentDate.trim() || data.date || '—'),
    row('Payment Method', paymentMethodDisplay),
    row(isCash ? 'Outstanding Amount' : 'Outstanding Down Payment', egp(outstanding)),
    isCash
      ? ''
      : row(
          'Remaining Balance',
          `${egp(remainingBalance)} (${unit.installmentYears} Yrs · ${compactEqualLabel})`
        ),
    data.notes.trim() ? row('Notes', data.notes.trim()) : '',
  ].join('');

  const bankFilter: BankCurrencyFilter | undefined =
    data.currencies && data.currencies.length > 0 ? data.currencies : data.currency;
  const bankHelper = buildBankSectionPdfOrDefault(bank, bankFilter);

  const sigCols = [
    '<div>Buyer Signature</div>',
    ...data.jointBuyers.map(
      (_j, idx) =>
        `<div>Joint Buyer${data.jointBuyers.length > 1 ? ` ${idx + 1}` : ''} Signature</div>`
    ),
    '<div>Salesperson</div>',
    '<div>Developer Approval</div>',
  ].join('');

  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${esc(data.ref)} — Unit ${esc(unit.unitNo)}</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td, th { vertical-align: middle; } /* centre text vertically in tables/boxes */
  html, body { margin: 0; padding: 0; background: #fff; color: ${isPaper ? '#000000' : '#09090b'}; font-family: Arial, Helvetica, sans-serif; font-size: 10px; line-height: 1.35; }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? `
    body, body * { color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; }
  ` : ''}
  .page {
    --lh-bleed-left: ${isCustomer ? '38.1mm' : '25.4mm'};
    width: 210mm;
    min-height: 297mm;
    margin: 0 auto;
    padding: ${
      isCustomer
        ? '20mm 12.7mm 10.5mm 38.1mm'
        : isPaper
        ? '20mm 25.4mm 10.5mm 25.4mm'
        : '15mm 25.4mm 10.5mm 25.4mm'
    };
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: #fff;
  }
  .lh-top {
    display: flex;
    min-height: 10mm;
    visibility: ${isPaper ? 'hidden' : 'visible'};
    align-items: center;
    justify-content: space-between;
    /* 20.0mm top + 10.0mm logo + 10.0mm = 40.0mm */
    margin-bottom: 10mm;
  }

  .masthead {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 1.8mm;
    border-bottom: 1.6px solid ${isPaper ? '#000000' : '#233d72'};
    margin-bottom: 3.2mm;
  }
  .masthead-left h1 {
    font-family: 'Times New Roman', Times, serif;
    font-size: 20px;
    font-weight: 700;
    color: #09090b;
    margin: 0 0 3px 0;
    letter-spacing: -0.01em;
  }
  .masthead-left .sub { font-size: 10px; color: ${isPaper ? '#000000' : '#71717a'}; }
  .masthead-left .sub b { color: ${isPaper ? '#000000' : '#233d72'}; font-weight: 700; }
  .masthead-right { text-align: right; }
  .masthead-right .u-no { font-size: 12.2px; font-weight: 700; color: ${isPaper ? '#000000' : '#233d72'}; letter-spacing: 0.02em; }
  .masthead-right .u-type { font-size: 10px; color: ${isPaper ? '#000000' : '#71717a'}; margin-top: 2px; }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 2.8mm;
    margin-bottom: 3.2mm;
    align-items: stretch;
  }
  .kpi-card {
    border: 1px solid ${isPaper ? '#e4e4e7' : '#e4e4e7'};
    background: ${isPaper ? '#fcfcfc' : '#fafafa'};
    border-radius: 5px;
    padding: 2.2mm 2.6mm;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .kpi-card.accent { background: ${isPaper ? '#fcfcfc' : '#eff6ff'}; border-color: ${isPaper ? '#e4e4e7' : '#bfdbfe'}; }
  .kpi-card .k-lbl {
    font-size: 7.2px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: ${isPaper ? '#27272a' : '#71717a'};
    margin-bottom: 1mm;
  }
  .kpi-card.accent .k-lbl { color: ${isPaper ? '#000000' : '#1d4ed8'}; }
  .kpi-card .k-val { font-size: 10.8px; font-weight: 700; color: #09090b; margin-bottom: 0.6mm; }
  .kpi-card .k-sub { font-size: 7.4px; color: ${isPaper ? '#52525b' : '#71717a'}; }

  .sec-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    border-bottom: 1px solid #d4d4d8;
    padding-bottom: 1mm;
    margin: 3.2mm 0 1.8mm 0;
  }
  .sec-head .s-title {
    font-size: 8.4px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: ${isPaper ? '#000000' : '#233d72'};
  }
  .sec-head .s-tag { font-size: 7.6px; font-weight: 700; color: ${isPaper ? '#000000' : '#1d4ed8'}; }

  table.urf-tbl {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid #e4e4e7;
    font-size: 9.2px;
  }
  table.urf-tbl th, table.urf-tbl td {
    border-bottom: 1px solid #e4e4e7;
    padding: 4px 7.5px;
    text-align: left;
    vertical-align: middle;
  }
  table.urf-tbl tbody tr:last-child th,
  table.urf-tbl tbody tr:last-child td { border-bottom: none; }
  table.urf-tbl th { width: 38%; white-space: nowrap; background: #f4f4f5; color: ${isPaper ? '#000000' : '#27272a'}; font-weight: 700; }
  table.urf-tbl td { white-space: nowrap; }
  table.urf-tbl td.wrap-cell { white-space: normal; }
  table.urf-tbl tbody tr:nth-child(even) td { background: #fafafa; }
  table.urf-tbl tr.hl-row th { background: ${isPaper ? '#f4f4f5' : '#eff6ff'}; color: ${isPaper ? '#000000' : '#1d4ed8'}; }
  table.urf-tbl tr.hl-row td { background: ${isPaper ? '#f4f4f5' : '#eff6ff'}; color: #09090b; font-weight: 700; }

  table.multi-tbl th { width: 22%; }
  table.multi-tbl td { border-left: 1px solid #e4e4e7; }
  table.multi-tbl thead th {
    background: ${isPaper ? '#f4f4f5' : '#eff6ff'};
    color: ${isPaper ? '#000000' : '#233d72'};
    font-size: 8.2px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    border-bottom: 1px solid ${isPaper ? '#d4d4d8' : '#bfdbfe'};
  }
  table.multi-tbl thead th:not(.field-head) { border-left: 1px solid ${isPaper ? '#d4d4d8' : '#bfdbfe'}; }

  .two-col { display: grid; grid-template-columns: 0.9fr 1.1fr; gap: 3.5mm; align-items: stretch; }
  .two-col > div { display: flex; flex-direction: column; }
  .two-col > div > table.urf-tbl { flex: 1; }

  .bank-wrap { border: 1px solid #e4e4e7; font-size: 9px; }
  .bank-grid { display: grid; grid-template-columns: 1fr 1fr; }
  .bank-cell { display: flex; align-items: center; border-bottom: 1px solid #e4e4e7; }
  .bank-cell:nth-child(even) { border-left: 1px solid #e4e4e7; }
  .bank-cell .bk {
    width: 32%;
    background: #f4f4f5;
    padding: 4px 7.5px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#27272a'};
    flex-shrink: 0;
  }
  .bank-cell .bv { flex: 1; padding: 4px 7.5px; color: #09090b; }
  .mono-bold { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 700; color: ${isPaper ? '#000000' : '#233d72'} !important; }

  table.bank-acc-tbl { width: 100%; border-collapse: collapse; font-size: 8.9px; }
  table.bank-acc-tbl thead th {
    background: ${isPaper ? '#f4f4f5' : '#eff6ff'};
    color: ${isPaper ? '#000000' : '#233d72'};
    font-size: 8px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    padding: 3.2px 7px;
    text-align: left;
    border-bottom: 1px solid ${isPaper ? '#d4d4d8' : '#bfdbfe'};
  }
  table.bank-acc-tbl thead th + th,
  table.bank-acc-tbl tbody td + td { border-left: 1px solid #e4e4e7; }
  table.bank-acc-tbl tbody td { padding: 3.2px 7px; border-bottom: 1px solid #e4e4e7; }
  table.bank-acc-tbl tbody tr:last-child td { border-bottom: none; }
  table.bank-acc-tbl tbody tr:nth-child(even) td { background: #fafafa; }
  table.bank-acc-tbl tbody tr.hl-acc td { background: ${isPaper ? '#f4f4f5' : '#eff6ff'}; font-weight: 700; }
  .acc-cur { font-weight: 700; color: #27272a; }
  .acc-no, .acc-iban { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #09090b; }

  .sig-row {
    display: flex;
    gap: 10mm;
    margin-top: 5mm;
    font-size: 8.8px;
    color: #3f3f46;
  }
  .sig-row > div {
    flex: 1;
    border-top: 1px solid #18181b;
    padding-top: 1.4mm;
    text-align: center;
    font-weight: 600;
  }

  .lh-foot { visibility: visible !important; margin-top: 3.5mm; padding-top: 1.5mm; }

  @media screen {
    html, body { background: #e4e4e7; }
    .page { margin: 8mm auto; box-shadow: 0 6px 28px rgba(0,0,0,0.12); }
  }
  @media print {
    html, body { background: #fff; }
    .page { margin: 0; box-shadow: none; width: 210mm; min-height: 297mm; }
  }
</style>
</head>
<body>
  <div class="page">
    <div>
      <div class="lh-top" dir="ltr">
        ${renderBrandHeaderInnerHtml(origin)}
      </div>

      <div class="masthead">
        <div class="masthead-left">
          <h1>Unit Reservation Form</h1>
          <div class="sub">Veranda Sahl Hasheesh · Ref: <b>${esc(data.ref)}</b> · Date: <b>${esc(data.date)}</b></div>
        </div>
        <div class="masthead-right">
          <div class="u-no">UNIT ${esc(unit.unitNo)}</div>
          <div class="u-type">${esc(unit.unitType)}</div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card accent">
          <div class="k-lbl">${unit.discountEGP > 0 ? `Final Unit Price (-${unit.discountPercent}%)` : 'Unit Price'}</div>
          <div class="k-val">${esc(egp(unit.finalPriceEGP))}</div>
          <div class="k-sub">${unit.discountEGP > 0 ? `Unit Price: ${esc(egp(unit.unitPriceEGP))}` : esc(areaStr)}</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">${isCash ? 'Full Payment (Cash)' : `Down Payment (${dpPercent}%)`}</div>
          <div class="k-val">${esc(egp(dpEGP))}</div>
          <div class="k-sub">${isCash ? `Cash Discount (-${unit.cashDiscountPercent}%)` : `${unit.installmentYears} Yrs (${equalLabel})`}</div>
        </div>
        <div class="kpi-card accent">
          <div class="k-lbl">Amount Paid</div>
          <div class="k-val">${esc(egp(data.amountPaidEGP))}</div>
          <div class="k-sub">${esc(data.paymentDate ? `${data.paymentDate} · ${data.paymentMethod}` : data.paymentMethod)}</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">${isCash ? 'Outstanding Amount' : 'Outstanding D/P'}</div>
          <div class="k-val">${esc(egp(outstanding))}</div>
          <div class="k-sub">Delivery: ${esc(unit.formattedDeliveryDate)}</div>
        </div>
      </div>

      <div class="sec-head">
        <span class="s-title">01. Buyer Information</span>
        <span class="s-tag">${allBuyers.length > 1 ? `Primary + ${allBuyers.length - 1} Joint Buyer${allBuyers.length > 2 ? 's' : ''}` : 'Primary Buyer'}</span>
      </div>
      ${buyerTableHtml}

      <div class="two-col">
        <div>
          <div class="sec-head">
            <span class="s-title">02. Unit Details</span>
            <span class="s-tag">${esc(unit.positionLabel)}</span>
          </div>
          <table class="urf-tbl"><tbody>${unitRowsHtml}</tbody></table>
        </div>
        <div>
          <div class="sec-head">
            <span class="s-title">03. Payment Details</span>
            <span class="s-tag">All amounts in EGP</span>
          </div>
          <table class="urf-tbl"><tbody>${paymentRowsHtml}</tbody></table>
        </div>
      </div>

      <div class="sec-head">
        <span class="s-title">04. Beneficiary Bank Details</span>
        <span class="s-tag">${esc(formatBankCurrenciesTag(bank, bankFilter))}</span>
      </div>
      ${bankHelper.html}
    </div>

    <div>
      <div class="sig-row">${sigCols}</div>
      <div class="lh-foot" dir="ltr">
        ${renderBrandFooterLineHtml(
          `Selena Development · Veranda Sahl Hasheesh · Unit Reservation Form · Unit ${esc(unit.unitNo)} · Page 1 of 1`,
          `سيلينا للتطوير العقاري · فيراندا سهل حشيش · استمارة حجز وحدة · الوحدة ${esc(unit.unitNo)} · صفحة 1 من 1`
        )}
      </div>
    </div>
  </div>
</body>
</html>`;
}

export async function buildUrfPdfBlob(
  unit: UnitDetails,
  data: UrfDocumentPayload,
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';
  const margin = isCustomer ? 38.1 : 25.4;
  const rightMargin = isCustomer ? 12.7 : 25.4;
  const contentW = pageW - margin - rightMargin;

  const BLACK: [number, number, number] = [0, 0, 0];
  const BLUE: [number, number, number] = isPaper ? BLACK : [29, 78, 216];
  const NAVY: [number, number, number] = isPaper ? BLACK : [35, 61, 114];
  const INK: [number, number, number] = isPaper ? BLACK : [9, 9, 11];
  const MUTED: [number, number, number] = isPaper ? BLACK : [113, 113, 122];
  const SUB_INK: [number, number, number] = isPaper ? BLACK : [39, 39, 42];
  const LINE: [number, number, number] = [228, 228, 231];

  const {
    isCash,
    dpEGP,
    dpPercent,
    outstanding,
    remainingBalance,
    equalLabel,
  } = computeUrfFinancials(unit, data.amountPaidEGP);

  const bank = BANK_OPTIONS.find((b) => b.id === data.bankId) || BANK_OPTIONS[0];
  const bankFilter: BankCurrencyFilter | undefined =
    data.currencies && data.currencies.length > 0 ? data.currencies : data.currency;
  const bankHelper = buildBankSectionPdfOrDefault(bank, bankFilter, isPaper);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  if (!isPaper) {
    const lhLogo = await loadBrandLogoPngDataUrl(origin, 900);
    drawBrandHeaderPdf(doc, {
      logoData: lhLogo,
      margin,
      rightMargin,
      pageWidth: pageW,
      topY: 15.0,
      isPaper,
    });
  }

  // Top of masthead title: Branded 35.0mm (15mm top + 10mm logo + 10mm gap) / Plain 40.0mm
  const oy = isPaper ? 28.3 : 23.3;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text(`UNIT ${unit.unitNo}`, pageW - rightMargin, 14 + oy, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...MUTED);
  doc.text(unit.unitType, pageW - rightMargin, 18.2 + oy, { align: 'right' });

  doc.setFont('times', 'bold');
  doc.setFontSize(16.5);
  doc.setTextColor(...INK);
  doc.text('Unit Reservation Form', margin, 15.5 + oy);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...(isPaper ? INK : MUTED));
  doc.text(
    `Veranda Sahl Hasheesh · Ref: ${data.ref} · Date: ${data.date}`,
    margin,
    20.0 + oy
  );

  doc.setDrawColor(...(isPaper ? INK : NAVY));
  doc.setLineWidth(0.45);
  doc.line(margin, 22.0 + oy, margin + contentW, 22.0 + oy);
  doc.setLineWidth(0.2);

  let y = 25.2 + oy;
  const gap = 3;
  const cw = (contentW - gap * 3) / 4;
  const ch = 15.2;
  const areaStr =
    unit.roofAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² BUA + ${unit.roofAreaSqm} m² Roof`
      : unit.gardenAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² BUA + ${unit.gardenAreaSqm} m² Garden`
      : `${unit.builtUpAreaSqm} m² Gross BUA`;

  const cards = [
    {
      label:
        unit.discountEGP > 0
          ? `FINAL UNIT PRICE (-${unit.discountPercent}%)`
          : 'UNIT PRICE',
      val: egp(unit.finalPriceEGP),
      sub: unit.discountEGP > 0 ? `Unit Price: ${egp(unit.unitPriceEGP)}` : areaStr,
      accent: true,
    },
    {
      label: isCash ? 'FULL PAYMENT (CASH)' : `DOWN PAYMENT (${dpPercent}%)`,
      val: egp(dpEGP),
      sub: isCash
        ? `Cash Discount (-${unit.cashDiscountPercent}%)`
        : `${unit.installmentYears} Yrs (${equalLabel})`,
      accent: false,
    },
    {
      label: 'AMOUNT PAID',
      val: egp(data.amountPaidEGP),
      sub: data.paymentDate
        ? `${data.paymentDate} · ${data.paymentMethod}`
        : data.paymentMethod,
      accent: true,
    },
    {
      label: isCash ? 'OUTSTANDING AMOUNT' : `OUTSTANDING D/P (${dpPercent}%)`,
      val: egp(outstanding),
      sub: `Delivery: ${unit.formattedDeliveryDate}`,
      accent: false,
    },
  ];

  cards.forEach((c, i) => {
    const x = margin + i * (cw + gap);
    if (c.accent) {
      doc.setFillColor(239, 246, 255);
      doc.setDrawColor(191, 219, 254);
    } else {
      doc.setFillColor(250, 250, 250);
      doc.setDrawColor(...LINE);
    }
    doc.roundedRect(x, y, cw, ch, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.6);
    doc.setTextColor(...(c.accent ? BLUE : MUTED));
    doc.text(c.label, x + 2.5, y + 4.0);
    doc.setFontSize(8.0);
    doc.setTextColor(...INK);
    doc.text(c.val, x + 2.5, y + 9.0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(...MUTED);
    doc.text(c.sub, x + 2.5, y + 12.8, { maxWidth: cw - 5 });
  });
  y += ch + 3.8;

  const drawSecHead = (title: string, tag: string, x: number, w: number, topY: number) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...NAVY);
    doc.text(title.toUpperCase(), x, topY);
    if (tag) {
      doc.setFontSize(6.0);
      doc.setTextColor(...BLUE);
      doc.text(tag, x + w, topY, { align: 'right' });
    }
    doc.setDrawColor(212, 212, 216);
    doc.line(x, topY + 1.2, x + w, topY + 1.2);
    return topY + 2.9;
  };

  const allBuyers = [data.primaryBuyer, ...data.jointBuyers];
  y = drawSecHead(
    '01. Buyer Information',
    allBuyers.length > 1
      ? `Primary + ${allBuyers.length - 1} Joint Buyer${allBuyers.length > 2 ? 's' : ''}`
      : 'Primary Buyer',
    margin,
    contentW,
    y
  );

  const rowH = isPaper ? 4.35 : 4.7;
  if (allBuyers.length === 1) {
    const b = allBuyers[0];
    const bRows: [string, string][] = (
      [
        ['Full Name', b.fullName],
        ['Nationality', b.nationality],
        [b.idType === 'Passport' ? 'Passport No.' : 'ID Card No.', b.idNumber],
        ['Date of Issue', b.issueDate],
        ['Date of Expiry', b.expiryDate],
        ['Address', b.address],
        ['Tel No.', b.phone],
        ['Email', b.email],
      ] as [string, string][]
    ).filter(([k, v]) => k === 'Full Name' || Boolean((v || '').trim()));
    const lblW = 46;
    bRows.forEach(([k, v], idx) => {
      doc.setFillColor(244, 244, 245);
      doc.setDrawColor(...LINE);
      doc.rect(margin, y, lblW, rowH, 'FD');
      if (idx % 2 === 1) doc.setFillColor(250, 250, 250);
      else doc.setFillColor(255, 255, 255);
      doc.rect(margin + lblW, y, contentW - lblW, rowH, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...SUB_INK);
      doc.text(k, margin + 2.4, y + 3.15);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...INK);
      doc.text(v || '-', margin + lblW + 2.6, y + 3.15, { maxWidth: contentW - lblW - 5 });
      y += rowH;
    });
  } else {
    const lblW = 38;
    const bColW = (contentW - lblW) / allBuyers.length;
    doc.setFillColor(isPaper ? 245 : 239, isPaper ? 245 : 246, isPaper ? 245 : 255);
    doc.setDrawColor(isPaper ? 180 : 191, isPaper ? 180 : 219, isPaper ? 180 : 254);
    doc.rect(margin, y, lblW, rowH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...NAVY);
    doc.text('DETAILS', margin + 2.4, y + 3.15);
    allBuyers.forEach((_b, bi) => {
      const bx = margin + lblW + bi * bColW;
      doc.setFillColor(isPaper ? 245 : 239, isPaper ? 245 : 246, isPaper ? 245 : 255);
      doc.setDrawColor(isPaper ? 180 : 191, isPaper ? 180 : 219, isPaper ? 180 : 254);
      doc.rect(bx, y, bColW, rowH, 'FD');
      const headLbl =
        bi === 0
          ? 'PRIMARY BUYER'
          : allBuyers.length === 2
          ? 'JOINT BUYER'
          : `JOINT BUYER ${bi}`;
      doc.text(headLbl, bx + 2.4, y + 3.15);
    });
    y += rowH;

    const allPassports = allBuyers.every((b) => b.idType === 'Passport');
    const allNatIds = allBuyers.every((b) => b.idType !== 'Passport');
    const idLabel = allPassports
      ? 'Passport No.'
      : allNatIds
      ? 'ID Card No.'
      : 'ID / Passport No.';

    const multiRows: [string, (b: UrfBuyerRecord) => string][] = (
      [
        ['Full Name', (b: UrfBuyerRecord) => b.fullName],
        ['Nationality', (b: UrfBuyerRecord) => b.nationality],
        [
          idLabel,
          (b: UrfBuyerRecord) =>
            !b.idNumber.trim()
              ? ''
              : allPassports || allNatIds
              ? b.idNumber
              : `${b.idType === 'Passport' ? 'Passport: ' : 'ID: '}${b.idNumber}`,
        ],
        ['Date of Issue', (b: UrfBuyerRecord) => b.issueDate],
        ['Date of Expiry', (b: UrfBuyerRecord) => b.expiryDate],
        ['Address', (b: UrfBuyerRecord) => b.address],
        ['Tel No.', (b: UrfBuyerRecord) => b.phone],
        ['Email', (b: UrfBuyerRecord) => b.email],
      ] as [string, (b: UrfBuyerRecord) => string][]
    ).filter(([k, fn]) => k === 'Full Name' || allBuyers.some((b) => Boolean((fn(b) || '').trim())));

    multiRows.forEach(([k, fn], idx) => {
      doc.setFillColor(244, 244, 245);
      doc.setDrawColor(...LINE);
      doc.rect(margin, y, lblW, rowH, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.4);
      doc.setTextColor(...SUB_INK);
      doc.text(k, margin + 2.4, y + 3.15);

      allBuyers.forEach((b, bi) => {
        const bx = margin + lblW + bi * bColW;
        if (idx % 2 === 1) doc.setFillColor(250, 250, 250);
        else doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...LINE);
        doc.rect(bx, y, bColW, rowH, 'FD');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.4);
        doc.setTextColor(...INK);
        doc.text(fn(b) || '-', bx + 2.4, y + 3.15, { maxWidth: bColW - 4 });
      });
      y += rowH;
    });
  }

  y += 3.8;
  const colGap = 4;
  const halfW = (contentW - colGap) / 2;
  const unitDigits = unit.unitNo.includes('-')
    ? unit.unitNo.split('-').pop() || unit.unitNo
    : unit.unitNo;

  const leftStartY = drawSecHead('02. Unit Details', unit.positionLabel, margin, halfW, y);
  const rightStartY = drawSecHead(
    '03. Payment Details',
    'All amounts in EGP',
    margin + halfW + colGap,
    halfW,
    y
  );

  const unitRows: [string, string][] = [
    ['Project', 'Veranda Sahl Hasheesh'],
    ['Zone / Building', `Zone ${unit.unitNo.charAt(0)} · ${unit.buildingCode || unit.unitNo.split('-')[0]}`],
    ['Floor Elevation', unit.floor || '-'],
    ['Unit No.', unitDigits],
    ['Unit Type', unit.unitType],
    ['Model Type', unit.positionLabel],
    ['Area', areaStr],
    ['Scheduled Delivery', unit.formattedDeliveryDate],
  ];

  const pdfPaidCur: CurrencyCode = data.paidCurrency || 'EGP';
  const pdfIsForeign =
    pdfPaidCur !== 'EGP' &&
    Boolean(data.paidOriginalAmount && data.paidOriginalAmount > 0) &&
    Boolean(data.paidExchangeRate && data.paidExchangeRate > 0);
  const pdfRateDate = data.paymentDate.trim() || data.date || new Date().toLocaleDateString('en-GB');
  const pdfCompactEqual = equalLabel
    .replace(/Quarterly/gi, 'Qtr')
    .replace(/Semi-Annual/gi, 'Semi-Ann')
    .replace(/Monthly/gi, 'Mo');

  const payRows: [string, string, boolean?][] = [
    ...(unit.discountEGP > 0
      ? ([
          ['Unit Price', egp(unit.unitPriceEGP)],
          [
            isCash
              ? `Cash Discount (${unit.discountPercent}%)`
              : `Discount (${unit.discountPercent}%)`,
            `- ${egp(unit.discountEGP)}`,
          ],
          ['Final Unit Price', egp(unit.finalPriceEGP)],
        ] as [string, string][])
      : ([['Unit Price', egp(unit.unitPriceEGP)]] as [string, string][])),
    [isCash ? 'Full Payment (Cash)' : `Down Payment (${dpPercent}%)`, egp(dpEGP)],
    pdfIsForeign
      ? [
          'Amount Paid',
          `${Math.round(data.paidOriginalAmount!).toLocaleString('en-US')} ${pdfPaidCur}`,
          true,
        ]
      : ['Amount Paid', egp(data.amountPaidEGP), true],
    pdfIsForeign
      ? [
          'Exchange Rate',
          `1 ${pdfPaidCur} = ${Number(data.paidExchangeRate).toFixed(2)} EGP (${pdfRateDate})`,
        ]
      : ['Payment Currency', 'EGP (Egyptian Pound)'],
    pdfIsForeign
      ? ['EGP Equivalent', egp(data.amountPaidEGP)]
      : ['Payment Date', data.paymentDate.trim() || data.date || '—'],
    [
      'Payment Method',
      pdfIsForeign && data.paymentDate.trim()
        ? `${data.paymentMethod} · ${data.paymentDate.trim()}`
        : data.paymentMethod,
    ],
    [isCash ? 'Outstanding Amount' : 'Outstanding Down Payment', egp(outstanding)],
    ...(isCash
      ? []
      : ([
          ['Remaining Balance', `${egp(remainingBalance)} (${unit.installmentYears} Yrs · ${pdfCompactEqual})`],
        ] as [string, string][])),
    ...(data.notes.trim() ? ([['Notes', data.notes.trim()]] as [string, string][]) : []),
  ];

  const drawKeyValTable = (
    rows: [string, string, boolean?][],
    x: number,
    startY: number,
    w: number
  ) => {
    const kW = 33;
    let cy = startY;
    rows.forEach(([k, v, hl], idx) => {
      if (hl) doc.setFillColor(239, 246, 255);
      else doc.setFillColor(244, 244, 245);
      doc.setDrawColor(...LINE);
      doc.rect(x, cy, kW, rowH, 'FD');

      if (hl) doc.setFillColor(239, 246, 255);
      else if (idx % 2 === 1) doc.setFillColor(250, 250, 250);
      else doc.setFillColor(255, 255, 255);
      doc.rect(x + kW, cy, w - kW, rowH, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(...(hl ? BLUE : SUB_INK));
      doc.text(k, x + 2.1, cy + 3.15);

      doc.setFont('helvetica', hl ? 'bold' : 'normal');
      doc.setTextColor(...INK);
      const line = doc.splitTextToSize(v || '-', w - kW - 4)[0] || '-';
      doc.text(line, x + kW + 2.1, cy + 3.15);
      cy += rowH;
    });
    return cy;
  };

  const endLeftY = drawKeyValTable(unitRows, margin, leftStartY, halfW);
  const endRightY = drawKeyValTable(payRows, margin + halfW + colGap, rightStartY, halfW);
  y = Math.max(endLeftY, endRightY) + 3.8;

  const bankAccSubtitle = formatBankCurrenciesTag(bank, bankFilter);

  y = drawSecHead(
    '04. Beneficiary Bank Details',
    bankAccSubtitle,
    margin,
    contentW,
    y
  );
  bankHelper.drawPdf(doc, margin, contentW, y, rowH);

  const sigLabels = [
    'Buyer Signature',
    ...data.jointBuyers.map(
      (_j, idx) =>
        `Joint Buyer${data.jointBuyers.length > 1 ? ` ${idx + 1}` : ''} Signature`
    ),
    'Salesperson',
    'Developer Approval',
  ];
  const sigY = pageH - (isPaper ? 16.5 : 16.5);
  const sigGap = 8;
  const sigW = (contentW - sigGap * (sigLabels.length - 1)) / sigLabels.length;
  sigLabels.forEach((lbl, idx) => {
    const sx = margin + idx * (sigW + sigGap);
    doc.setDrawColor(...(isPaper ? BLACK : ([24, 24, 27] as [number, number, number])));
    doc.setLineWidth(0.25);
    doc.line(sx, sigY, sx + sigW, sigY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...(isPaper ? BLACK : ([63, 63, 70] as [number, number, number])));
    doc.text(lbl, sx + sigW / 2, sigY + 3.8, { align: 'center' });
  });

  if (!isPaper) {
    drawBrandFooterPdf(doc, {
      pageWidth: pageW,
      pageHeight: pageH,
      margin,
      rightMargin,
      isPaper,
      lineOffsetBottomMm: 8.0,
    });
  }

  const filename = `Veranda_${unit.unitNo}_${data.ref}${isCustomer ? ' - Customer Copy' : isPaper ? ' - Plain' : ' - Branded'}.pdf`;
  return { blob: doc.output('blob'), filename };
}

export async function downloadUrfVectorPdf(
  unit: UnitDetails,
  data: UrfDocumentPayload,
  mode: LetterheadOutputMode = 'pdf'
): Promise<string> {
  const { blob, filename } = await buildUrfPdfBlob(unit, data, mode);
  triggerBlobDownload(blob, filename);
  return filename;
}
