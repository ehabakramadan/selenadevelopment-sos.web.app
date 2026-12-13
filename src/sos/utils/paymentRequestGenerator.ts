import { jsPDF } from 'jspdf';
import { CurrencyCode, UnitDetails } from '../types/proposal';
import { CURRENCY_RATES } from '../data/resaleData';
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
import type { UrfBuyerRecord } from './urfGenerator';

export type PaymentRequestCurrency = 'ALL' | CurrencyCode;
export type BankCurrencyFilter = PaymentRequestCurrency | CurrencyCode[];

export const ALL_BANK_CURRENCIES: CurrencyCode[] = ['EGP', 'USD', 'EUR', 'GBP'];

export const PR_CURRENCIES: { value: PaymentRequestCurrency; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'EGP', label: 'EGP' },
  { value: 'USD', label: 'USD' },
  { value: 'EUR', label: 'EUR' },
  { value: 'GBP', label: 'GBP' },
];

export function getPrCurrencyBuyRateEGP(cur: PaymentRequestCurrency): number {
  if (cur === 'ALL' || cur === 'EGP') return 1;
  return CURRENCY_RATES[cur as CurrencyCode]?.buyRateEGP || 1;
}

export interface BankAccount {
  currency: CurrencyCode;
  currencyLabel: string;
  accountNo: string;
  iban: string;
}

export interface BankOption {
  id: string;
  label: string;
  bankName: string;
  branch: string;
  swift: string;
  beneficiary: string;
  accounts: BankAccount[];
}

export const BANK_OPTIONS: BankOption[] = [
  {
    id: 'kfh-escrow',
    label: 'Kuwait Finance House Bank',
    bankName: 'Kuwait Finance House Bank',
    branch: 'Hurghada Branch',
    swift: 'DEIBEGCXXXX',
    beneficiary: 'Escrow – Veranda Sahl Hashesh',
    accounts: [
      {
        currency: 'EGP',
        currencyLabel: 'Egyptian Pounds (EGP)',
        accountNo: '0085-171273-001',
        iban: 'EG66 0020 0085 0000 0085 1712 7300 1',
      },
      {
        currency: 'USD',
        currencyLabel: 'U.S. Dollars (USD)',
        accountNo: '0085-171273-002',
        iban: 'EG39 0020 0085 0000 0085 1712 7300 2',
      },
      {
        currency: 'EUR',
        currencyLabel: 'Euro (EUR)',
        accountNo: '0085-171273-003',
        iban: 'EG12 0020 0085 0000 0085 1712 7300 3',
      },
      {
        currency: 'GBP',
        currencyLabel: 'British Pound Sterling (GBP)',
        accountNo: '0085-171273-004',
        iban: 'EG82 0020 0085 0000 0085 1712 7300 4',
      },
    ],
  },
  {
    id: 'cib',
    label: 'Commercial International Bank (CIB)',
    bankName: 'Commercial International Bank',
    branch: 'Sunrise Branch – Hurghada – Red Sea',
    swift: 'CIBEEGCX104',
    beneficiary: 'Al Selena Hotels & Development',
    accounts: [
      {
        currency: 'EGP',
        currencyLabel: 'Egyptian Pounds (EGP)',
        accountNo: '100062730228',
        iban: 'EG 5100 1001 0400 0001 0006 2730 228',
      },
      {
        currency: 'USD',
        currencyLabel: 'U.S. Dollars (USD)',
        accountNo: '100062730263',
        iban: 'EG 7600 1001 0400 0001 0006 2730 263',
      },
      {
        currency: 'EUR',
        currencyLabel: 'Euro (EUR)',
        accountNo: '100062730336',
        iban: 'EG 4500 1001 0400 0001 0006 2730 336',
      },
      {
        currency: 'GBP',
        currencyLabel: 'British Pound Sterling (GBP)',
        accountNo: '100062730298',
        iban: 'EG 0400 1001 0400 0001 0006 2730 298',
      },
    ],
  },
];

export const PURPOSES = [
  'Token Deposit',
  'Reservation Payment',
  'Down Payment',
  'Full Payment',
  'Installment',
  'Maintenance Fees',
  'Other',
] as const;

export interface PaymentRequestData {
  ref?: string;
  date?: string;
  paymentDate?: string;
  primaryBuyer?: UrfBuyerRecord;
  jointBuyers?: UrfBuyerRecord[];
  clientNames: string;
  purpose: string;
  amountEGP: number;
  /** Exact amount & currency entered by the user (prevents re-dividing foreign amounts like 5,000 EUR) */
  requestedAmount?: number;
  requestedCurrency?: CurrencyCode;
  currency: PaymentRequestCurrency;
  currencies?: CurrencyCode[];
  bankId: string;
  notes: string;
  recipientBank?: string;
}

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const money = (n: number, d = 0) =>
  n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

const egp = (n: number) => `${Math.round(n).toLocaleString('en-US')} EGP`;

function resolveBuyers(d: PaymentRequestData): UrfBuyerRecord[] {
  if (d.primaryBuyer) {
    return [d.primaryBuyer, ...(d.jointBuyers || [])];
  }
  return [
    {
      fullName: d.clientNames || '',
      nationality: '',
      idType: 'Passport',
      idNumber: '',
      issueDate: '',
      expiryDate: '',
      phone: '',
      email: '',
      address: '',
    },
  ];
}

function computePrFinancials(unit: UnitDetails, d: PaymentRequestData) {
  const MIN_DP_PERCENT = 15;
  const minDpEGP = (unit.finalPriceEGP * MIN_DP_PERCENT) / 100;
  const isCash = unit.paymentMode === 'cash';
  const dpEGP = isCash ? unit.finalPriceEGP : Math.max(unit.downPaymentEGP, minDpEGP);
  const dpPercent =
    unit.finalPriceEGP > 0
      ? Number(((dpEGP / unit.finalPriceEGP) * 100).toFixed(2))
      : MIN_DP_PERCENT;
  const balanceFromDp = Math.max(0, dpEGP - d.amountEGP);
  const remainingInstallments = Math.max(0, unit.finalPriceEGP - dpEGP);
  const freq = getInstallmentFrequencyMeta(unit.installmentFrequency);
  const equalLabel =
    unit.installmentFrequency === 'Quarterly'
      ? `${unit.numberOfInstallments} Equal Qtrs`
      : `${unit.numberOfInstallments} Equal ${freq.pluralLabel}`;

  const bank = BANK_OPTIONS.find((b) => b.id === d.bankId) || BANK_OPTIONS[0];
  const hasExplicitForeign =
    Boolean(d.requestedCurrency && d.requestedCurrency !== 'EGP') &&
    Boolean(d.requestedAmount && d.requestedAmount > 0);
  const cur: PaymentRequestCurrency = hasExplicitForeign
    ? d.requestedCurrency!
    : d.currency || 'ALL';
  const isEgpBase = cur === 'ALL' || cur === 'EGP';
  const rate = getPrCurrencyBuyRateEGP(cur);
  const transferAmount = isEgpBase
    ? d.amountEGP
    : hasExplicitForeign
    ? d.requestedAmount!
    : Math.round((d.amountEGP / rate) * 100) / 100;
  const transferStr = isEgpBase
    ? egp(d.amountEGP)
    : `${money(transferAmount, Number.isInteger(transferAmount) ? 0 : 2)} ${cur}`;

  return {
    isCash,
    dpEGP,
    dpPercent,
    balanceFromDp,
    remainingInstallments,
    equalLabel,
    bank,
    cur,
    isEgpBase,
    rate,
    transferAmount,
    transferStr,
  };
}

export function resolveSelectedCurrencies(filter?: BankCurrencyFilter): CurrencyCode[] {
  if (Array.isArray(filter)) {
    const clean = ALL_BANK_CURRENCIES.filter((c) => filter.includes(c));
    return clean.length > 0 ? clean : ALL_BANK_CURRENCIES;
  }
  if (!filter || filter === 'ALL') return ALL_BANK_CURRENCIES;
  return [filter];
}

export function formatBankCurrenciesTag(
  bank: BankOption,
  filter?: BankCurrencyFilter
): string {
  const selected = resolveSelectedCurrencies(filter);
  if (selected.length >= ALL_BANK_CURRENCIES.length) {
    return `${bank.bankName} · Multi-Currency Accounts`;
  }
  if (selected.length === 1) {
    return `${bank.bankName} · ${selected[0]} Account`;
  }
  return `${bank.bankName} · ${selected.join(' & ')} Accounts`;
}

function filterAccountsForPrCurrency(
  bank: BankOption,
  filterCurrency?: BankCurrencyFilter
): BankAccount[] {
  const selected = resolveSelectedCurrencies(filterCurrency);
  if (selected.length >= ALL_BANK_CURRENCIES.length) return bank.accounts;
  const exact = bank.accounts.filter((a) => selected.includes(a.currency));
  return exact.length > 0 ? exact : bank.accounts;
}

/**
 * Shared HTML renderer for Section 04 Beneficiary Bank Details — lists Bank Name, Branch,
 * Beneficiary, Swift Code, and either ALL currency accounts or the selected currency accounts.
 */
export function buildBankSectionHtml(
  bank: BankOption,
  highlightCurrency?: PaymentRequestCurrency,
  filterCurrency?: BankCurrencyFilter
): string {
  const visibleAccounts = filterAccountsForPrCurrency(bank, filterCurrency);
  const accountRows = visibleAccounts
    .map((acc) => {
      const hl =
        highlightCurrency &&
        highlightCurrency !== 'ALL' &&
        acc.currency === highlightCurrency;
      return `<tr class="${hl ? 'hl-acc' : ''}">
        <td class="acc-cur">${esc(acc.currencyLabel)}</td>
        <td class="acc-no">${esc(acc.accountNo)}</td>
        <td class="acc-iban">${esc(acc.iban)}</td>
      </tr>`;
    })
    .join('');

  return `
    <div class="bank-wrap">
      <div class="bank-grid">
        <div class="bank-cell"><div class="bk">Bank Name</div><div class="bv">${esc(bank.bankName)}</div></div>
        <div class="bank-cell"><div class="bk">Branch</div><div class="bv">${esc(bank.branch)}</div></div>
        <div class="bank-cell"><div class="bk">Beneficiary</div><div class="bv">${esc(bank.beneficiary)}</div></div>
        <div class="bank-cell"><div class="bk">Swift Code</div><div class="bv mono-bold">${esc(bank.swift)}</div></div>
      </div>
      <table class="bank-acc-tbl">
        <thead>
          <tr>
            <th style="width:28%">Currency</th>
            <th style="width:27%">Account Number</th>
            <th style="width:45%">IBAN</th>
          </tr>
        </thead>
        <tbody>
          ${accountRows}
        </tbody>
      </table>
    </div>`;
}

export function buildPaymentRequestHtml(
  unit: UnitDetails,
  d: PaymentRequestData,
  origin: string,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const {
    isCash,
    dpEGP,
    dpPercent,
    balanceFromDp,
    remainingInstallments,
    equalLabel,
    bank,
    cur,
    isEgpBase,
    rate,
    transferStr,
  } = computePrFinancials(unit, d);

  const allBuyers = resolveBuyers(d);
  const today = new Date().toLocaleDateString('en-GB');
  const issueDate = d.date || today;
  const ref = d.ref || `PR-${new Date().getFullYear()}-0001`;
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';
  const unitDigits = unit.unitNo.includes('-')
    ? unit.unitNo.split('-').pop() || unit.unitNo
    : unit.unitNo;

  const areaStr =
    unit.roofAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² BUA + ${unit.roofAreaSqm} m² Roof`
      : unit.gardenAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² BUA + ${unit.gardenAreaSqm} m² Garden`
      : `${unit.builtUpAreaSqm} m² Gross BUA`;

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

  const pricingRows =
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

  const rateDate = d.date?.trim() || d.paymentDate?.trim() || new Date().toLocaleDateString('en-GB');
  const fxRateLine = `1 ${cur} = ${rate.toFixed(2)} EGP (${rateDate})`;

  const isInstallmentPurpose = d.purpose === 'Installment';

  const paymentRowsHtml = [
    pricingRows,
    row(isCash ? 'Full Payment (Cash)' : `Down Payment (${dpPercent}%)`, egp(dpEGP)),
    row('Payment Purpose', d.purpose),
    row('Amount Requested', transferStr, true),
    ...(isEgpBase
      ? []
      : [
          row('Exchange Rate', fxRateLine),
          row('EGP Equivalent', egp(d.amountEGP)),
        ]),
    d.paymentDate?.trim() ? row('Transfer Due Date', d.paymentDate.trim()) : '',
    isCash || isInstallmentPurpose
      ? ''
      : row(
          'Remaining Balance',
          `${egp(remainingInstallments)} (${unit.installmentYears} Yrs · ${equalLabel})`
        ),
    d.notes.trim() || isInstallmentPurpose
      ? `<tr><th>Notes</th><td class="wrap-cell">${esc(d.notes.trim()) || '&nbsp;'}</td></tr>`
      : '',
  ].join('');

  const sigCols = [
    '<div>Buyer Signature</div>',
    ...allBuyers
      .slice(1)
      .map(
        (_j, idx) =>
          `<div>Joint Buyer${allBuyers.length > 2 ? ` ${idx + 1}` : ''} Signature</div>`
      ),
    '<div>Salesperson</div>',
    '<div>Developer Approval</div>',
  ].join('');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${esc(ref)} — Unit ${esc(unit.unitNo)}</title>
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
    padding: ${isCustomer ? '20mm 12.7mm 10.5mm 38.1mm' : isPaper ? '20mm 25.4mm 10.5mm 25.4mm' : '15mm 25.4mm 10.5mm 25.4mm'};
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
  }
  .kpi-card {
    border: 1px solid #e4e4e7;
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
    color: #71717a;
    margin-bottom: 1mm;
  }
  .kpi-card.accent .k-lbl { color: #1d4ed8; }
  .kpi-card .k-val { font-size: 10.8px; font-weight: 700; color: #09090b; margin-bottom: 0.6mm; }
  .kpi-card .k-sub { font-size: 7.4px; color: #71717a; }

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
  .sec-head .s-tag { font-size: 7.6px; font-weight: 700; color: ${isPaper ? '#3f3f46' : '#1d4ed8'}; }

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
  table.urf-tbl th { width: 34%; background: #f4f4f5; color: #27272a; font-weight: 700; }
  table.urf-tbl tbody tr:nth-child(even) td { background: #fafafa; }
  table.urf-tbl tr.hl-row th { background: ${isPaper ? '#f4f4f5' : '#eff6ff'}; color: ${isPaper ? '#000000' : '#1d4ed8'}; }
  table.urf-tbl tr.hl-row td { background: ${isPaper ? '#f4f4f5' : '#eff6ff'}; color: #09090b; font-weight: 700; }

  table.multi-tbl th { width: 22%; }
  table.multi-tbl td { border-left: 1px solid #e4e4e7; }
  table.multi-tbl thead th {
    background: ${isPaper ? '#f4f4f5' : '#eff6ff'};
    color: ${isPaper ? '#000000' : '#233d72'};
    font-size: 8px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    border-bottom: 1px solid ${isPaper ? '#d4d4d8' : '#bfdbfe'};
  }
  table.multi-tbl thead th:not(.field-head) { border-left: 1px solid ${isPaper ? '#d4d4d8' : '#bfdbfe'}; }

  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 3.2mm; }
  .two-col > div { display: flex; flex-direction: column; }
  .two-col table.urf-tbl { font-size: 8.5px; flex: 1; }
  .two-col table.urf-tbl th,
  .two-col table.urf-tbl td { padding: 3.8px 5.5px; white-space: nowrap; }
  .two-col > div:first-child table.urf-tbl th { width: 37%; }
  .two-col > div:last-child table.urf-tbl th { width: 35%; }
  .two-col table.urf-tbl td.wrap-cell { white-space: normal; }

  .bank-wrap { border: 1px solid #e4e4e7; font-size: 8.8px; }
  .bank-grid { display: grid; grid-template-columns: 1fr 1fr; }
  .bank-cell { display: flex; align-items: center; border-bottom: 1px solid #e4e4e7; }
  .bank-cell:nth-child(even) { border-left: 1px solid #e4e4e7; }
  .bank-cell .bk {
    width: 32%;
    background: #f4f4f5;
    padding: 2.8px 6.5px;
    font-weight: 700;
    color: #27272a;
    flex-shrink: 0;
  }
  .bank-cell .bv { flex: 1; padding: 2.8px 6.5px; color: #09090b; }
  .mono-bold { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 700; color: ${isPaper ? '#000000' : '#233d72'} !important; }

  table.bank-acc-tbl { width: 100%; border-collapse: collapse; font-size: 8.7px; }
  table.bank-acc-tbl thead th {
    background: ${isPaper ? '#f4f4f5' : '#eff6ff'};
    color: ${isPaper ? '#000000' : '#233d72'};
    font-size: 7.8px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    padding: 2.8px 6.5px;
    text-align: left;
    border-bottom: 1px solid ${isPaper ? '#d4d4d8' : '#bfdbfe'};
  }
  table.bank-acc-tbl thead th + th,
  table.bank-acc-tbl tbody td + td { border-left: 1px solid #e4e4e7; }
  table.bank-acc-tbl tbody td { padding: 2.8px 6.5px; border-bottom: 1px solid #e4e4e7; }
  table.bank-acc-tbl tbody tr:last-child td { border-bottom: none; }
  table.bank-acc-tbl tbody tr:nth-child(even) td { background: #fafafa; }
  table.bank-acc-tbl tbody tr.hl-acc td { background: ${isPaper ? '#f4f4f5' : '#eff6ff'}; font-weight: 700; }
  .acc-cur { font-weight: 700; color: #27272a; }
  .acc-no, .acc-iban { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #09090b; }

  .transfer-note {
    margin-top: 2.2mm;
    padding: 2mm 2.8mm;
    background: #fafafa;
    border: 1px solid #e4e4e7;
    border-radius: 4px;
    font-size: 8.5px;
    color: #3f3f46;
  }
  .transfer-note b { color: ${isPaper ? '#000000' : '#233d72'}; }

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
    .page {
      margin: 0 !important;
      box-shadow: none !important;
      width: 210mm;
      height: 296.2mm !important;
      min-height: 0 !important;
      max-height: 296.2mm !important;
      overflow: hidden !important;
      page-break-after: auto !important;
      break-after: auto !important;
    }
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
          <h1>Payment Request</h1>
          <div class="sub">Veranda Sahl Hasheesh · Ref: <b>${esc(ref)}</b> · Date: <b>${esc(issueDate)}</b></div>
        </div>
        <div class="masthead-right">
          <div class="u-no">UNIT ${esc(unit.unitNo)}</div>
          <div class="u-type">${esc(unit.unitType)}</div>
        </div>
      </div>

      ${d.recipientBank ? `
      <div style="margin-bottom: 2.8mm; padding: 2mm 3.5mm; background: #f8fafc; border-left: 3.5px solid #1B365D; border-radius: 3px; display: flex; justify-content: space-between; align-items: center; border: 1px solid #e2e8f0; border-left-width: 3.5px; border-left-color: #1B365D;">
        <div>
          <span style="font-size: 8px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">To / Attn:</span>
          <div style="font-size: 11px; font-weight: 700; color: #0f172a;">${esc(d.recipientBank)}</div>
        </div>
        <div style="font-size: 8px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">Official Bank Transfer Request</div>
      </div>
      ` : ''}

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
          <div class="k-lbl">Amount Requested</div>
          <div class="k-val">${esc(transferStr)}</div>
          <div class="k-sub">${esc(d.purpose)}</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">${isCash ? 'Balance After Transfer' : 'Balance of D/P'}</div>
          <div class="k-val">${esc(egp(balanceFromDp))}</div>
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
            <span class="s-title">03. Price &amp; Request Details</span>
            <span class="s-tag">${cur === 'ALL' ? 'All Currencies' : `${esc(cur)} · ${esc(rateDate)} Exchange Rate`}</span>
          </div>
          <table class="urf-tbl"><tbody>${paymentRowsHtml}</tbody></table>
        </div>
      </div>

      <div class="sec-head">
        <span class="s-title">04. Beneficiary Bank Details</span>
        <span class="s-tag">${esc(
          formatBankCurrenciesTag(
            bank,
            d.currencies && d.currencies.length > 0 ? d.currencies : cur
          )
        )}</span>
      </div>
      ${buildBankSectionHtml(
        bank,
        cur,
        d.currencies && d.currencies.length > 0 ? d.currencies : cur
      )}

      <div class="transfer-note">
        <b>Transfer Reference:</b> Please state <b>Unit ${esc(unit.unitNo)}</b> and buyer name (<b>${esc(allBuyers[0]?.fullName || d.clientNames)}</b>) in the wire transfer details and forward the transfer receipt to <b>accounting@selena-development.com</b>.
      </div>
    </div>

    <div>
      ${isPaper ? `<div class="sig-row">${sigCols}</div>` : ''}
      <div class="lh-foot" dir="ltr">
        ${renderBrandFooterLineHtml(
          `Selena Development · Veranda Sahl Hasheesh · Payment Request · Unit ${esc(unit.unitNo)} · Page 1 of 1`,
          `سيلينا للتطوير العقاري · فيراندا سهل حشيش · طلب سداد دفعة · الوحدة ${esc(unit.unitNo)} · صفحة 1 من 1`
        )}
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Draws the shared Section 04 Beneficiary Bank Details block (Bank Name, Branch, Beneficiary,
 * Swift Code + all currency accounts EGP/USD/EUR/GBP) onto a jsPDF document.
 */
export function drawBankSectionPdf(
  doc: jsPDF,
  bank: BankOption,
  margin: number,
  contentW: number,
  startY: number,
  rowH: number,
  highlightCurrency?: PaymentRequestCurrency,
  filterCurrency?: BankCurrencyFilter,
  isPaper = false
): number {
  const BLACK: [number, number, number] = [0, 0, 0];
  const NAVY: [number, number, number] = isPaper ? BLACK : [35, 61, 114];
  const INK: [number, number, number] = isPaper ? BLACK : [9, 9, 11];
  const LBL: [number, number, number] = isPaper ? BLACK : [39, 39, 42];
  const LINE: [number, number, number] = [228, 228, 231];

  let y = startY;
  const pairs: [string, string, string, string][] = [
    ['Bank Name', bank.bankName, 'Branch', bank.branch],
    ['Beneficiary', bank.beneficiary, 'Swift Code', bank.swift],
  ];
  const bkW = 25;
  const bvW = contentW / 2 - bkW;

  pairs.forEach(([k1, v1, k2, v2], pIdx) => {
    doc.setFillColor(244, 244, 245);
    doc.setDrawColor(...LINE);
    doc.rect(margin, y, bkW, rowH, 'FD');
    doc.setFillColor(255, 255, 255);
    doc.rect(margin + bkW, y, bvW, rowH, 'FD');
    doc.setFillColor(244, 244, 245);
    doc.rect(margin + contentW / 2, y, bkW, rowH, 'FD');
    doc.setFillColor(255, 255, 255);
    doc.rect(margin + contentW / 2 + bkW, y, bvW, rowH, 'FD');

    const textMidY = y + rowH / 2 + 1.0;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.setTextColor(...LBL);
    doc.text(k1, margin + 2.2, textMidY);
    doc.text(k2, margin + contentW / 2 + 2.2, textMidY);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...INK);
    doc.text(v1, margin + bkW + 2.2, textMidY, { maxWidth: bvW - 3 });
    if (pIdx === 1) {
      doc.setFont('courier', 'bold');
      doc.setTextColor(...NAVY);
    }
    doc.text(v2, margin + contentW / 2 + bkW + 2.2, textMidY, { maxWidth: bvW - 3 });
    y += rowH;
  });

  // Currency accounts table header
  const col1W = contentW * 0.28;
  const col2W = contentW * 0.27;
  const col3W = contentW - col1W - col2W;
  const thH = 4.5;

  if (isPaper) {
    doc.setFillColor(244, 244, 245);
    doc.setDrawColor(212, 212, 216);
  } else {
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
  }
  doc.rect(margin, y, col1W, thH, 'FD');
  doc.rect(margin + col1W, y, col2W, thH, 'FD');
  doc.rect(margin + col1W + col2W, y, col3W, thH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.0);
  doc.setTextColor(...NAVY);
  doc.text('CURRENCY', margin + 2.2, y + thH / 2 + 0.9);
  doc.text('ACCOUNT NUMBER', margin + col1W + 2.2, y + thH / 2 + 0.9);
  doc.text('IBAN', margin + col1W + col2W + 2.2, y + thH / 2 + 0.9);
  y += thH;

  const visibleAccounts = filterAccountsForPrCurrency(bank, filterCurrency);
  visibleAccounts.forEach((acc, idx) => {
    const hl =
      highlightCurrency &&
      highlightCurrency !== 'ALL' &&
      acc.currency === highlightCurrency;
    if (hl) {
      if (isPaper) doc.setFillColor(244, 244, 245);
      else doc.setFillColor(239, 246, 255);
    } else if (idx % 2 === 1) doc.setFillColor(250, 250, 250);
    else doc.setFillColor(255, 255, 255);

    doc.setDrawColor(...LINE);
    doc.rect(margin, y, col1W, rowH, 'FD');
    doc.rect(margin + col1W, y, col2W, rowH, 'FD');
    doc.rect(margin + col1W + col2W, y, col3W, rowH, 'FD');

    const accMidY = y + rowH / 2 + 1.0;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.3);
    doc.setTextColor(...LBL);
    doc.text(acc.currencyLabel, margin + 2.2, accMidY);

    doc.setFont('courier', hl ? 'bold' : 'normal');
    doc.setFontSize(6.4);
    doc.setTextColor(...INK);
    doc.text(acc.accountNo, margin + col1W + 2.2, accMidY);
    doc.text(acc.iban, margin + col1W + col2W + 2.2, accMidY);
    y += rowH;
  });

  return y;
}

export async function buildPaymentRequestPdfBlob(
  unit: UnitDetails,
  d: PaymentRequestData,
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
  const LBL_COL: [number, number, number] = isPaper ? BLACK : [39, 39, 42];
  const LINE: [number, number, number] = [228, 228, 231];

  const {
    isCash,
    dpEGP,
    dpPercent,
    balanceFromDp,
    remainingInstallments,
    equalLabel,
    bank,
    cur,
    isEgpBase,
    rate,
    transferStr,
  } = computePrFinancials(unit, d);

  const allBuyers = resolveBuyers(d);
  const today = new Date().toLocaleDateString('en-GB');
  const issueDate = d.date || today;
  const ref = d.ref || `PR-${new Date().getFullYear()}-0001`;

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
  doc.text('Payment Request Form', margin, 15.5 + oy);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...(isPaper ? INK : MUTED));
  doc.text(
    `Veranda Sahl Hasheesh · Ref: ${ref} · Date: ${issueDate}`,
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
      label: 'AMOUNT REQUESTED',
      val: transferStr,
      sub: d.purpose,
      accent: true,
    },
    {
      label: isCash ? 'BALANCE AFTER TRANSFER' : `BALANCE OF D/P (${dpPercent}%)`,
      val: egp(balanceFromDp),
      sub: `Delivery: ${unit.formattedDeliveryDate}`,
      accent: false,
    },
  ];

  cards.forEach((c, i) => {
    const x = margin + i * (cw + gap);
    if (c.accent) {
      if (isPaper) {
        doc.setFillColor(244, 244, 245);
        doc.setDrawColor(212, 212, 216);
      } else {
        doc.setFillColor(239, 246, 255);
        doc.setDrawColor(191, 219, 254);
      }
    } else {
      doc.setFillColor(250, 250, 250);
      doc.setDrawColor(...LINE);
    }
    doc.roundedRect(x, y, cw, ch, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.6);
    doc.setTextColor(...(c.accent ? BLUE : MUTED));
    doc.text(c.label, x + 2.5, y + 4.2);
    doc.setFontSize(8.0);
    doc.setTextColor(...INK);
    doc.text(c.val, x + 2.5, y + 8.8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(...MUTED);
    doc.text(c.sub, x + 2.5, y + 12.6, { maxWidth: cw - 5 });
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

  y = drawSecHead(
    '01. Buyer Information',
    allBuyers.length > 1
      ? `Primary + ${allBuyers.length - 1} Joint Buyer${allBuyers.length > 2 ? 's' : ''}`
      : 'Primary Buyer',
    margin,
    contentW,
    y
  );

  const rowH = isPaper ? 4.5 : 4.7;
  const rowTextOffset = rowH / 2 + 1.0;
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
      doc.setTextColor(...LBL_COL);
      doc.text(k, margin + 2.4, y + rowTextOffset);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...INK);
      doc.text(v || '-', margin + lblW + 2.6, y + rowTextOffset, { maxWidth: contentW - lblW - 5 });
      y += rowH;
    });
  } else {
    const lblW = 38;
    const bColW = (contentW - lblW) / allBuyers.length;
    if (isPaper) {
      doc.setFillColor(244, 244, 245);
      doc.setDrawColor(212, 212, 216);
    } else {
      doc.setFillColor(239, 246, 255);
      doc.setDrawColor(191, 219, 254);
    }
    doc.rect(margin, y, lblW, rowH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...NAVY);
    doc.text('DETAILS', margin + 2.4, y + rowTextOffset);
    allBuyers.forEach((_b, bi) => {
      const bx = margin + lblW + bi * bColW;
      if (isPaper) {
        doc.setFillColor(244, 244, 245);
        doc.setDrawColor(212, 212, 216);
      } else {
        doc.setFillColor(239, 246, 255);
        doc.setDrawColor(191, 219, 254);
      }
      doc.rect(bx, y, bColW, rowH, 'FD');
      const headLbl =
        bi === 0
          ? 'PRIMARY BUYER'
          : allBuyers.length === 2
          ? 'JOINT BUYER'
          : `JOINT BUYER ${bi}`;
      doc.text(headLbl, bx + 2.4, y + rowTextOffset);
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
      doc.setTextColor(...LBL_COL);
      doc.text(k, margin + 2.4, y + rowTextOffset);

      allBuyers.forEach((b, bi) => {
        const bx = margin + lblW + bi * bColW;
        if (idx % 2 === 1) doc.setFillColor(250, 250, 250);
        else doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...LINE);
        doc.rect(bx, y, bColW, rowH, 'FD');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.4);
        doc.setTextColor(...INK);
        doc.text(fn(b) || '-', bx + 2.4, y + rowTextOffset, { maxWidth: bColW - 4 });
      });
      y += rowH;
    });
  }

  y += 3.8;
  const colGap = 3.2;
  const leftW = Math.round(((contentW - colGap) / 2) * 10) / 10;
  const rightW = contentW - colGap - leftW;
  const unitDigits = unit.unitNo.includes('-')
    ? unit.unitNo.split('-').pop() || unit.unitNo
    : unit.unitNo;
  const pdfRateDate = d.date?.trim() || d.paymentDate?.trim() || new Date().toLocaleDateString('en-GB');

  const leftStartY = drawSecHead('02. Unit Details', unit.positionLabel, margin, leftW, y);
  const rightStartY = drawSecHead(
    '03. Price & Request Details',
    cur === 'ALL' ? 'All Currencies' : `${cur} · ${pdfRateDate} Exchange Rate`,
    margin + leftW + colGap,
    rightW,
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

  const pdfFxRateLine = `1 ${cur} = ${rate.toFixed(2)} EGP (${pdfRateDate})`;

  const isInstallmentPurpose = d.purpose === 'Installment';

  const reqRows: [string, string, boolean?][] = [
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
    ['Payment Purpose', d.purpose],
    ['Amount Requested', transferStr, true],
    ...(isEgpBase
      ? []
      : ([
          ['Exchange Rate', pdfFxRateLine],
          ['EGP Equivalent', egp(d.amountEGP)],
        ] as [string, string][])),
    ...(d.paymentDate?.trim() ? ([['Transfer Due Date', d.paymentDate.trim()]] as [string, string][]) : []),
    ...(isCash || isInstallmentPurpose
      ? []
      : ([
          ['Remaining Balance', `${egp(remainingInstallments)} (${unit.installmentYears} Yrs · ${equalLabel})`],
        ] as [string, string][])),
    ...(d.notes.trim() || isInstallmentPurpose ? ([['Notes', d.notes.trim()]] as [string, string][]) : []),
  ];

  const drawKeyValTable = (
    rows: [string, string, boolean?][],
    x: number,
    startY: number,
    w: number,
    kW: number
  ) => {
    let cy = startY;
    rows.forEach(([k, v, hl], idx) => {
      if (hl) {
        if (isPaper) doc.setFillColor(244, 244, 245);
        else doc.setFillColor(239, 246, 255);
      } else doc.setFillColor(244, 244, 245);
      doc.setDrawColor(...LINE);
      doc.rect(x, cy, kW, rowH, 'FD');

      if (hl) {
        if (isPaper) doc.setFillColor(244, 244, 245);
        else doc.setFillColor(239, 246, 255);
      } else if (idx % 2 === 1) doc.setFillColor(250, 250, 250);
      else doc.setFillColor(255, 255, 255);
      doc.rect(x + kW, cy, w - kW, rowH, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.0);
      doc.setTextColor(...(hl ? BLUE : LBL_COL));
      doc.text(k, x + 2.0, cy + rowTextOffset);

      doc.setFont('helvetica', hl ? 'bold' : 'normal');
      doc.setFontSize(5.9);
      doc.setTextColor(...INK);
      const valText = k === 'Notes' && !(v || '').trim() ? '' : v || '-';
      if (valText) {
        const line = doc.splitTextToSize(valText, w - kW - 3.6)[0] || '';
        if (line) doc.text(line, x + kW + 2.0, cy + rowTextOffset);
      }
      cy += rowH;
    });
    return cy;
  };

  const endLeftY = drawKeyValTable(unitRows, margin, leftStartY, leftW, 25);
  const endRightY = drawKeyValTable(reqRows, margin + leftW + colGap, rightStartY, rightW, 27);
  y = Math.max(endLeftY, endRightY) + 3.8;

  const bankFilter: BankCurrencyFilter =
    d.currencies && d.currencies.length > 0 ? d.currencies : cur;
  y = drawSecHead(
    '04. Beneficiary Bank Details',
    formatBankCurrenciesTag(bank, bankFilter),
    margin,
    contentW,
    y
  );
  y = drawBankSectionPdf(doc, bank, margin, contentW, y, rowH, cur, bankFilter, isPaper);

  // Compact transfer reference note
  y += 2.4;
  doc.setFillColor(250, 250, 250);
  doc.setDrawColor(...LINE);
  doc.roundedRect(margin, y, contentW, 6.8, 1.2, 1.2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.1);
  doc.setTextColor(...NAVY);
  doc.text('Transfer Reference:', margin + 2.5, y + 4.4);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...(isPaper ? BLACK : ([63, 63, 70] as [number, number, number])));
  doc.text(
    `Please state Unit ${unit.unitNo} and ${allBuyers[0]?.fullName || d.clientNames || 'Buyer Name'} in wire details and forward the transfer receipt to accounting@selena-development.com.`,
    margin + 25.5,
    y + 4.4,
    { maxWidth: contentW - 28 }
  );

  // Signatures near bottom — ONLY on Plain (pre-printed office stationery) mode; omitted on Branded digital PDF
  if (isPaper) {
    const sigLabels = [
      'Buyer Signature',
      ...allBuyers
        .slice(1)
        .map(
          (_j, idx) =>
            `Joint Buyer${allBuyers.length > 2 ? ` ${idx + 1}` : ''} Signature`
        ),
      'Salesperson',
      'Developer Approval',
    ];
    const sigY = pageH - 16.5;
    const sigGap = 8;
    const sigW = (contentW - sigGap * (sigLabels.length - 1)) / sigLabels.length;
    sigLabels.forEach((lbl, idx) => {
      const sx = margin + idx * (sigW + sigGap);
      doc.setDrawColor(...BLACK);
      doc.setLineWidth(0.25);
      doc.line(sx, sigY, sx + sigW, sigY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.setTextColor(...BLACK);
      doc.text(lbl, sx + sigW / 2, sigY + 3.8, { align: 'center' });
    });
  }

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

  const filename = `Veranda_${unit.unitNo}_${ref}${isCustomer ? ' - Customer Copy' : isPaper ? ' - Plain' : ' - Branded'}.pdf`;
  return { blob: doc.output('blob'), filename };
}

export async function downloadPaymentRequestVectorPdf(
  unit: UnitDetails,
  d: PaymentRequestData,
  mode: LetterheadOutputMode = 'pdf'
): Promise<string> {
  const { blob, filename } = await buildPaymentRequestPdfBlob(unit, d, mode);
  triggerBlobDownload(blob, filename);
  return filename;
}
