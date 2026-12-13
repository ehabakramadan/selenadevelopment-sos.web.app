import { CurrencyCode, UnitDetails } from '../types/proposal';
import {
  CURRENCY_RATES,
  getCibFxRateDateLabel,
  normalizeUnitDeliveryAndSchedule,
} from '../data/resaleData';
import {
  formatInstallmentLabelEn,
  formatPrice,
  getInstallmentFrequencyMeta,
} from './formatters';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Builds the live A4 Print Preview HTML for the Payment Plan (Single-Column layout,
 * no floor plan, with official Selena Development native letterhead & generous header spacing,
 * supporting 'With Logo', 'Without Logo', and 'Customer Copy' versions).
 */
export function buildPaymentPlanPreviewHtml(
  currency: CurrencyCode,
  rawUnit: UnitDetails,
  origin: string,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const unit = normalizeUnitDeliveryAndSchedule(rawUnit);
  const isCash = unit.paymentMode === 'cash';
  const docTitle = isCash ? 'Cash Payment Summary' : 'Payment Plan';
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';
  const freqMeta = getInstallmentFrequencyMeta(unit.installmentFrequency);
  const equalLabel =
    unit.installmentFrequency === 'Quarterly'
      ? `${unit.numberOfInstallments} Equal Quarters`
      : `${unit.numberOfInstallments} Equal ${freqMeta.pluralLabel}`;
  const money = (v: number) => formatPrice(v, currency);
  const pct = (v: number) =>
    `${unit.finalPriceEGP > 0 ? ((v / unit.finalPriceEGP) * 100).toFixed(2) : '0.00'}%`;

  const fx =
    currency !== 'EGP'
      ? ` · CIB Buy (${getCibFxRateDateLabel()}): 1 ${currency} = ${CURRENCY_RATES[currency].buyRateEGP.toFixed(2)} EGP`
      : '';

  const subtitle = isCash
    ? `${unit.cashDiscountPercent}% Cash Discount · Full payment at contract · All amounts in ${currency}${fx}`
    : `${unit.downPaymentPercent}% Down Payment · ${unit.installmentYears} ${unit.installmentYears === 1 ? 'Year' : 'Years'} (${equalLabel}) · All amounts in ${currency}${fx}`;

  const cards = isCash
    ? [
        {
          lbl: 'UNIT PRICE',
          val: money(unit.unitPriceEGP),
          sub: `${unit.builtUpAreaSqm} m² Gross BUA`,
          accent: false,
        },
        {
          lbl: `CASH DISCOUNT (-${unit.cashDiscountPercent}%)`,
          val: `- ${money(unit.discountEGP)}`,
          sub: 'Standard cash discount',
          accent: false,
        },
        {
          lbl: 'FULL PAYMENT (CASH)',
          val: money(unit.finalPriceEGP),
          sub: `Due at contract: ${unit.formattedContractDate}`,
          accent: true,
        },
        {
          lbl: `MAINTENANCE (${unit.maintenancePercent}%)`,
          val: money(unit.maintenanceDepositEGP),
          sub: `Due on Delivery (${unit.formattedDeliveryDate})`,
          accent: false,
        },
      ]
    : [
        {
          lbl:
            unit.discountEGP > 0
              ? `FINAL PRICE (-${unit.discountPercent}%)`
              : 'UNIT PRICE',
          val: money(unit.finalPriceEGP),
          sub: `${unit.builtUpAreaSqm} m² Gross BUA`,
          accent: true,
        },
        {
          lbl: `DOWN PAYMENT (${unit.downPaymentPercent}%)`,
          val: money(unit.downPaymentEGP),
          sub: `Contract: ${unit.formattedContractDate}`,
          accent: false,
        },
        {
          lbl: `${unit.numberOfInstallments} ${freqMeta.pluralLabel.toUpperCase()}`,
          val: `${money(unit.quarterlyInstallmentEGP)} / ${freqMeta.shortRate}`,
          sub: `Total: ${money(unit.installmentsTotalEGP)}`,
          accent: false,
        },
        {
          lbl: `MAINTENANCE (${unit.maintenancePercent}%)`,
          val: money(unit.maintenanceDepositEGP),
          sub: `Due on Delivery (${unit.formattedDeliveryDate})`,
          accent: false,
        },
      ];

  const rowPadY = unit.schedule.length > 28 ? '3.2px' : unit.schedule.length > 20 ? '4.8px' : '5.8px';
  const rowFont = '10px';

  const scheduleHtml = isCash
    ? `<div class="cash-banner"><b>Cash payment — one full payment</b><div>The full amount of ${esc(money(unit.finalPriceEGP))} is payable at contract signing. Maintenance deposit of ${esc(money(unit.maintenanceDepositEGP))} is due on delivery (${esc(unit.formattedDeliveryDate)}).</div></div>`
    : `
    <div class="deliv-bar">
      <div><b>Delivery Date:</b> <span class="blue">${esc(unit.formattedDeliveryDate)}</span></div>
      <div>Paid by delivery: <b>${unit.paidByDeliveryPercent}%</b> (${unit.downPaymentPercent}% D/P + ${unit.preDeliveryInstallmentsCount} ${esc(freqMeta.shortCount)}) · Post-delivery: <b>${unit.postDeliveryPercent}%</b> (${unit.postDeliveryInstallmentsCount} ${esc(freqMeta.shortCount)})</div>
    </div>
    <table class="sched-tbl">
      <colgroup>
        <col style="width:25%" />
        <col style="width:19%" />
        <col style="width:26%" />
        <col style="width:14%" />
        <col style="width:16%" />
      </colgroup>
      <thead>
        <tr>
          <th class="l">Description</th>
          <th class="c">Due Date</th>
          <th class="c">${esc(freqMeta.tableColumn)}</th>
          <th class="r">% of Unit Price</th>
          <th class="r">Amount (${esc(currency)})</th>
        </tr>
      </thead>
      <tbody>
        ${unit.schedule
          .map(
            (it) => `
          <tr class="${it.isDeliveryMilestone ? 'deliv-row' : ''}">
            <td class="l"><b>${esc(formatInstallmentLabelEn(it.installmentNumber))}</b></td>
            <td class="c">${esc(it.formattedDueDate)}</td>
            <td class="c ${it.isDeliveryMilestone ? 'blue-b' : ''}" style="white-space:nowrap">${esc(
              it.isDeliveryMilestone ? `${it.quarter} · Delivery` : it.quarter
            )}</td>
            <td class="r muted">${esc(pct(it.amountEGP))}</td>
            <td class="r"><b>${esc(money(it.amountEGP))}</b></td>
          </tr>`
          )
          .join('')}
        <tr class="tot-row">
          <td colspan="3" class="l"><b>Total Instalments (${unit.numberOfInstallments})</b></td>
          <td class="r"><b>${unit.remainingPercent.toFixed(2)}%</b></td>
          <td class="r"><b>${esc(money(unit.installmentsTotalEGP))}</b></td>
        </tr>
      </tbody>
    </table>`;

  const footerMeta = isCash
    ? `Cash payment (${unit.cashDiscountPercent}% discount) · ${unit.maintenancePercent}% maintenance due on delivery (${unit.formattedDeliveryDate}) · Unit ${unit.unitNo}`
    : `${unit.downPaymentPercent}% Down Payment · ${unit.installmentYears} ${unit.installmentYears === 1 ? 'Year' : 'Years'} (${equalLabel}) · ${unit.maintenancePercent}% maintenance due on delivery (${unit.formattedDeliveryDate}) · Unit ${unit.unitNo}`;

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${docTitle} — Unit ${esc(unit.unitNo)}</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  *, *::before, *::after {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    color-adjust: exact !important;
  }
  @media print {
    *, *::before, *::after {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }
  }
  td, th { vertical-align: middle; }
  html, body { margin: 0; padding: 0; background: #fff; color: ${isPaper ? '#000000' : '#09090b'}; font-family: Arial, Helvetica, sans-serif; font-size: 10px; line-height: 1.34; }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? 'body, body * { color: #000000 !important; }' : ''}
  .page {
    width: 210mm;
    min-height: 297mm;
    margin: 0 auto;
    padding: ${isPaper ? '40mm 25.4mm 25mm 25.4mm' : '0 25.4mm 25mm 25.4mm'};
    background: #ffffff;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
  }
  ${isPaper ? `
    * { color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; }
  ` : ''}
  .lh-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 15mm;
    box-sizing: border-box;
    width: 100%;
    min-height: 25mm;
    margin-bottom: 10mm;
  }
  .lh-foot {
    width: 100%;
    margin-top: 3.5mm;
  }
  @media screen {
    body { background: #e4e4e7; padding: 8mm 0; }
    .page { box-shadow: 0 4px 20px rgba(0,0,0,0.12); }
  }

  .masthead {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 4px 12px;
    flex-wrap: wrap;
    padding-bottom: 1.8mm;
    border-bottom: 1.6px solid ${isPaper ? '#000000' : '#233d72'};
    margin-bottom: 3.2mm;
  }
  .masthead h1 {
    font-family: 'Times New Roman', Times, serif;
    font-size: 21px;
    font-weight: 700;
    margin: 0 0 3px 0;
    color: #09090b;
  }
  .masthead .sub { font-size: 12px; color: ${isPaper ? '#000000' : '#71717a'}; }
  .masthead-right { text-align: right; }
  .masthead-right .u-no { font-size: 13px; font-weight: 700; color: ${isPaper ? '#000000' : '#233d72'}; }
  .masthead-right .u-type { font-size: 12px; color: ${isPaper ? '#000000' : '#71717a'}; margin-top: 2px; }

  .kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 2.8mm; margin-bottom: 3.2mm; align-items: stretch; }
  .kpi-card { min-width: 0; overflow: hidden; border: 0.8px solid #e5e7eb; background: ${isPaper ? '#fcfcfc' : '#fafafa'}; border-radius: 5px; padding: 2.5mm 2.8mm; display: flex; flex-direction: column; justify-content: center; }
  .kpi-card.accent { background: ${isPaper ? '#fafafa' : '#eff6ff'}; border-color: ${isPaper ? '#e5e7eb' : '#bfdbfe'}; }
  .kpi-card .k-lbl { font-size: 8.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: ${isPaper ? '#27272a' : '#71717a'}; margin-bottom: 0.8mm; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .kpi-card.accent .k-lbl { color: ${isPaper ? '#000000' : '#1d4ed8'}; }
  .kpi-card .k-val { font-size: 12px; line-height: 1.2; font-weight: 700; color: #09090b; margin-bottom: 0.5mm; white-space: nowrap; }
  .kpi-card .k-sub { font-size: 8.5px; color: ${isPaper ? '#52525b' : '#71717a'}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .deliv-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: ${isPaper ? '#fcfcfc' : '#eff6ff'};
    border: 0.8px solid ${isPaper ? '#e5e7eb' : '#bfdbfe'};
    border-radius: 5px;
    padding: 2.8mm 3.5mm;
    min-height: 28px;
    font-size: 9.5px;
    color: ${isPaper ? '#000000' : '#3f3f46'};
    margin-bottom: 3.2mm;
    white-space: nowrap;
  }
  .blue { color: ${isPaper ? '#000000' : '#1d4ed8'}; font-weight: 700; }
  .blue-b { color: ${isPaper ? '#000000' : '#1d4ed8'}; font-weight: 700; }
  .muted { color: ${isPaper ? '#52525b' : '#71717a'}; }

  .cash-banner {
    background: ${isPaper ? '#fcfcfc' : '#eff6ff'};
    border: 0.8px solid ${isPaper ? '#e5e7eb' : '#bfdbfe'};
    border-radius: 5px;
    padding: 3mm 4mm;
    margin-bottom: 2.8mm;
    font-size: 9px;
  }

  table.sched-tbl { width: 100%; border-collapse: collapse; table-layout: fixed; border: 0.8px solid #e5e7eb; font-size: ${rowFont}; }
  table.sched-tbl thead { display: table-header-group; }
  table.sched-tbl tr { break-inside: avoid; page-break-inside: avoid; }
  table.sched-tbl th, table.sched-tbl td { padding: ${rowPadY} 6px; border-bottom: 0.8px solid #e5e7eb; }
  table.sched-tbl th { background: ${isPaper ? '#fcfcfc' : '#f4f4f5'}; color: #27272a; font-weight: 700; font-size: 9px; }
  table.sched-tbl tbody tr:nth-child(even) td { background: ${isPaper ? '#ffffff' : '#fafafa'}; }
  table.sched-tbl tr.deliv-row td { background: ${isPaper ? '#fafafa' : '#eff6ff'} !important; }
  table.sched-tbl tr.tot-row td { background: ${isPaper ? '#fafafa' : '#eff6ff'} !important; color: ${isPaper ? '#000000' : '#233d72'}; border-top: 1px solid ${isPaper ? '#d4d4d8' : '#93c5fd'}; }
  .l { text-align: left !important; }
  .c { text-align: center !important; font-variant-numeric: tabular-nums; }
  .r { text-align: right !important; font-variant-numeric: tabular-nums; }

  @media screen {
    html, body { background: #e4e4e7; }
    table.lh-frame { margin: 8mm auto; box-shadow: 0 6px 28px rgba(0,0,0,0.12); }
    .lh-fixed-head, .lh-fixed-foot { max-width: 210mm; margin: 0 auto; }
    .lh-fixed-head { top: 0; }
    .lh-fixed-foot { bottom: 8mm; }
  }
  @media print {
    html, body { background: #fff; }
    table.lh-frame { width: 100%; margin: 0; box-shadow: none; }
    .lh-fixed-head { top: 0; max-width: none; }
    .lh-fixed-foot { bottom: 0; max-width: none; }
  }
</style>
</head>
<body>
  <div class="page">
    <div>
      ${!isPaper ? `<div class="lh-top" dir="ltr">${renderBrandHeaderInnerHtml(origin)}</div>` : ""}
          <div class="masthead">
            <div>
              <h1>${docTitle}</h1>
              <div class="sub">${esc(subtitle)}</div>
            </div>
            <div class="masthead-right">
              <div class="u-no">UNIT ${esc(unit.unitNo)}</div>
              <div class="u-type">${esc(unit.unitType)}</div>
            </div>
          </div>

          <div class="kpi-grid">
            ${cards
              .map(
                (c) => `
              <div class="kpi-card ${c.accent ? 'accent' : ''}">
                <div class="k-lbl">${esc(c.lbl)}</div>
                <div class="k-val">${esc(c.val)}</div>
                <div class="k-sub">${esc(c.sub)}</div>
              </div>`
              )
              .join('')}
          </div>

          ${scheduleHtml}
    </div>
    <div>
      <div class="lh-foot" dir="ltr">${renderBrandFooterLineHtml(`Selena Development · Veranda Sahl Hasheesh · ${docTitle} · Unit ${esc(unit.unitNo)} · Page 1 of 1`)}</div>
    </div>
  </div>
</body>
</html>`;
}
