import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { UnitDetails } from '../types/proposal';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';
import { floorWords } from './contractGenerator';

export const CCS_SOURCES = [
  'Direct',
  'Agency',
  'Broker',
  'Referral',
  'Walk-in',
  'Director',
  'HOD',
  'Exhibition',
  'Digital',
  'Ambassador',
  'Internal',
] as const;

export type CcsSource = (typeof CCS_SOURCES)[number] | string;

export interface CcsData {
  clientName: string;
  source: CcsSource;
  brokerName: string; // used as channelName / agency / broker
  relationshipManager: string;
  salesDirector: string;
  salesperson?: string; // backwards compatibility
  issueDate: string;
  checklist: Record<string, boolean>;
  financesInOrder: boolean;
  notes: string;
  deliveryReceiptSigned: boolean;
  deliveredToClient: boolean;
  unitPriceEGP?: number;
  discountPercent?: number;
  contractPriceEGP?: number;
  paymentPlan?: string;
}

export interface SignoffRoleDef {
  key: string;
  titleEn: string;
  titleAr: string;
}

export const CCS_SIGNOFF_ROLES: SignoffRoleDef[] = [
  { key: 'rm', titleEn: 'Salesperson', titleAr: 'مسؤول علاقات العملاء' },
  { key: 'sd', titleEn: 'Sales Director', titleAr: 'رئيس قطاع المبيعات' },
  { key: 'sod', titleEn: 'Sales Operations Director', titleAr: 'مدير إدارة عمليات المبيعات' },
  { key: 'legal', titleEn: 'Legal Department', titleAr: 'الإدارة القانونية' },
  { key: 'fin', titleEn: 'Finance Control', titleAr: 'المراجعة والرقابة المالية' },
  { key: 'ceo', titleEn: 'Chief Executive Officer', titleAr: 'الرئيس التنفيذي للشركة' },
];

export const CCS_ROUND1_ITEMS = [
  { key: 'contract', label: 'Sale Contract (Executed Copy)' },
  { key: 'annex1', label: 'Annex 1 — Architectural Unit Plan' },
  { key: 'annex2', label: 'Annex 2 — Financial Payment Plan' },
  { key: 'clientId', label: 'Client National ID / Passport Copy' },
  { key: 'downPayment', label: 'Down Payment Transfer / Receipt' },
  { key: 'cheques', label: 'Post-Dated Installment Cheques' },
  { key: 'contractSigned', label: 'Buyer Signatures Complete' },
  { key: 'rsrApproval', label: 'RSR Landlord Clearance' },
  { key: 'salesMemo', label: 'Approved Internal Sales Memo' },
  { key: 'layoutMod', label: 'Layout Modification Annex (if any)' },
] as const;

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function renderUnitCodeBoxes(unitNo: string, isPaper: boolean): string {
  const chars = (unitNo || '').trim().toUpperCase().split('');
  const cells = (chars.length > 0 ? chars : ['', '', '', '', '-', '', '', '']).map(
    (ch) => `<span class="u-box${ch === '-' ? ' u-dash' : ''}">${esc(ch) || '&nbsp;'}</span>`
  );
  return `<div class="u-boxes${isPaper ? ' paper' : ''}" dir="ltr">${cells.join('')}</div>`;
}

export function formatFloorLabel(floor?: string, unitNo = ''): string {
  const raw = (floor || '').trim();
  if (raw === '-1' || raw === '—' || raw === '-' || !raw) {
    const fw = floorWords('', unitNo);
    return fw.tableEn || '';
  }
  const fw = floorWords(raw, unitNo);
  if (fw.tableEn && fw.tableEn !== raw) return fw.tableEn;
  if (/^\d+$/.test(raw)) return `Floor ${raw}`;
  return raw;
}

export function buildCcsHtml(
  unit: UnitDetails,
  data: CcsData,
  origin: string,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';

  const checkedCount = CCS_ROUND1_ITEMS.filter((it) => Boolean(data.checklist?.[it.key])).length;
  const totalItems = CCS_ROUND1_ITEMS.length;

  const checkBadge = (checked: boolean) =>
    checked
      ? `<span class="chk checked"><svg viewBox="0 0 12 12" width="9.5" height="9.5" fill="none" stroke="#233D72" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="2 6.5 4.8 9.2 10 3"/></svg></span>`
      : `<span class="chk">&nbsp;</span>`;

  const resolvedRm = (data.relationshipManager || data.salesperson || '').trim();
  const resolvedDirector =
    (data.salesDirector || '').trim().toLowerCase() === 'olga'
      ? 'Olga Fokina'
      : (data.salesDirector || 'Olga Fokina').trim();

  const signoffRowsHtml = CCS_SIGNOFF_ROLES.map((roleDef, idx) => {
    const prefillName =
      roleDef.key === 'rm'
        ? resolvedRm
        : roleDef.key === 'sd'
        ? resolvedDirector
        : roleDef.key === 'sod'
        ? 'Ehab Ramadan'
        : roleDef.key === 'legal'
        ? 'Emad Ali'
        : roleDef.key === 'fin'
        ? 'Ismail Abdelaziz'
        : roleDef.key === 'ceo'
        ? 'Mohamed Hegazy'
        : '';
    const num = String(idx + 1).padStart(2, '0');
    return `
      <tr class="sig-role-row">
        <th colspan="2" class="sig-role-hdr">
          <div class="sig-role-flex">
            <span class="sig-left">
              <span class="sig-num">${num}.</span>
              <span class="sig-title-en">${esc(roleDef.titleEn)}</span>
            </span>
            <span class="sig-title-ar ar" dir="rtl">${roleDef.titleAr}</span>
          </div>
        </th>
      </tr>
      <tr class="sig-fields-row">
        <td class="sig-name-cell">${esc(prefillName) || '<span class="sig-blank-line">____________________</span>'}</td>
        <td class="sig-sign-cell">&nbsp;</td>
      </tr>`;
  }).join('');

  const checklistRowsHtml = CCS_ROUND1_ITEMS.map((it, idx) => {
    const isChecked = Boolean(data.checklist?.[it.key]);
    const num = String(idx + 1).padStart(2, '0');
    return `
      <tr class="${isChecked ? 'row-done' : ''}">
        <td class="idx-col">${num}</td>
        <td class="item-col">${esc(it.label)}</td>
        <td class="chk-col">${checkBadge(isChecked)}</td>
        <td class="rem-col">&nbsp;</td>
      </tr>`;
  }).join('');

  const areaSummary = `${unit.builtUpAreaSqm} m² BUA${
    unit.roofAreaSqm > 0
      ? ` + ${unit.roofAreaSqm} m² Roof`
      : unit.gardenAreaSqm > 0
      ? ` + ${unit.gardenAreaSqm} m² Garden`
      : ''
  }`;

  const channelSummary =
    data.brokerName && data.brokerName.trim()
      ? `${data.source || 'Channel'} · ${data.brokerName.trim()}`
      : data.source || 'Direct Sale';

  const floorText = formatFloorLabel(unit.floor, unit.unitNo);
  const unitRefTitle = floorText ? `${unit.unitNo} · ${floorText}` : unit.unitNo;
  const buildingSub =
    [unit.building, unit.court ? `Court ${unit.court}` : ''].filter(Boolean).join(' · ') ||
    'Veranda Sahl Hasheesh';

  const resolvedContractPriceEGP =
    typeof data.contractPriceEGP === 'number' && data.contractPriceEGP > 0
      ? data.contractPriceEGP
      : unit.finalPriceEGP || unit.unitPriceEGP || 0;
  const resolvedUnitPriceEGP =
    typeof data.unitPriceEGP === 'number' && data.unitPriceEGP > 0
      ? data.unitPriceEGP
      : unit.unitPriceEGP || resolvedContractPriceEGP;
  const resolvedDiscountPct =
    typeof data.discountPercent === 'number' && data.discountPercent > 0
      ? data.discountPercent
      : resolvedUnitPriceEGP > 0 && resolvedContractPriceEGP < resolvedUnitPriceEGP
      ? Math.round(((resolvedUnitPriceEGP - resolvedContractPriceEGP) / resolvedUnitPriceEGP) * 1000) / 10
      : unit.discountPercent || 0;

  const priceStr = `${Math.round(resolvedContractPriceEGP).toLocaleString('en-US')} EGP`;
  const priceSubStr =
    resolvedDiscountPct > 0
      ? `List ${Math.round(resolvedUnitPriceEGP).toLocaleString('en-US')} · -${resolvedDiscountPct}%${data.paymentPlan ? ` · ${data.paymentPlan}` : ''}`
      : data.paymentPlan
      ? `${data.paymentPlan} · ${channelSummary}`
      : channelSummary;
  const resolvedPaymentPlan =
    (data.paymentPlan || '').trim() ||
    (unit.paymentMode === 'cash' ? 'Cash' : `${unit.installmentYears || 6} Years`);

  const bleedLeft = isCustomer ? '38.1mm' : '16mm';

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Contract Control Sheet — ${esc(unit.unitNo)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    color: ${isPaper ? '#000000' : '#09090b'};
    font-size: 11px;
    line-height: 1.35;
  }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? `
    body, body * { color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; }
  ` : ''}
  .ar {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 10.5px;
    line-height: 1.35;
  }
  .mono {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-variant-numeric: tabular-nums;
  }

  .a4-page {
    --lh-bleed-left: ${bleedLeft};
    width: 210mm;
    min-height: 297mm;
    max-height: 297mm;
    height: 297mm;
    margin: 0 auto;
    padding: ${
      isCustomer
        ? '20mm 12.7mm 8.5mm 38.1mm'
        : isPaper
        ? '20mm 16mm 8.5mm 16mm'
        : '15mm 16mm 8.5mm 16mm'
    };
    background: #ffffff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    box-sizing: border-box;
    position: relative;
    overflow: hidden;
  }
  .page-top { flex-shrink: 0; }
  .page-body { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; justify-content: flex-start; }
  .page-bottom { flex-shrink: 0; margin-top: auto; }

  .lh-top {
    display: flex;
    min-height: 10mm;
    visibility: ${isPaper ? 'hidden' : 'visible'};
    align-items: center;
    justify-content: space-between;
    /* 20.0mm top + 10.0mm logo + 10.0mm = 40.0mm */
    margin-bottom: 10mm;
  }

  /* Standard Uniform Masthead */
  .doc-masthead {
    margin-bottom: 2mm;
  }
  .mh-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .mh-title-row {
    align-items: center;
    margin-bottom: 1.5mm;
  }
  .mh-title-row h1 {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: ${isPaper ? '#000000' : '#09090b'};
    line-height: 1.25;
  }
  .mh-title-row h1.mh-ar {
    font-size: 15.5px;
    font-weight: 700;
    line-height: 1.4;
  }
  .mh-sub-row {
    margin-bottom: 1.4mm;
  }
  .hsub {
    font-size: 10.5px;
    color: ${isPaper ? '#000000' : '#52525b'};
    line-height: 1.3;
  }
  .hsub.ar {
    font-size: 10px;
    line-height: 1.4;
  }
  .hsub b {
    color: ${isPaper ? '#000000' : '#233d72'};
    font-weight: 700;
  }
  .mh-meta-row {
    margin-bottom: 2mm;
  }
  .hmeta {
    font-size: 10.5px;
    color: ${isPaper ? '#000000' : '#3f3f46'};
    line-height: 1.3;
  }
  .hmeta.ar {
    font-size: 10px;
    line-height: 1.4;
  }
  .rule {
    height: 1.6px;
    background: ${isPaper ? '#000000' : '#233d72'};
    margin: 1mm 0 2.5mm 0;
  }

  /* Summary Metrics Strip */
  .kpi-strip {
    display: grid;
    grid-template-columns: 1.05fr 1.15fr 1.1fr 0.95fr;
    gap: 2.2mm;
    margin-bottom: 2.2mm;
  }
  .kpi-card {
    border: 0.5px solid #d4d4d8;
    background: #fafafa;
    border-radius: 4px;
    padding: 1.6mm 2.2mm;
  }
  .k-lbl {
    font-size: 8.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: ${isPaper ? '#000000' : '#71717a'};
    margin-bottom: 0.8px;
  }
  .k-val {
    font-size: 12px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#09090b'};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.25;
  }
  .k-sub {
    font-size: 9px;
    color: ${isPaper ? '#000000' : '#71717a'};
    margin-top: 0.8px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Section Dividers with Dedicated Rule Line Below Text (Guarantees zero strikethrough in PDF) */
  .sec-head {
    margin: 2.8mm 0 1.5mm 0;
  }
  .sec-head.first { margin-top: 0; }
  .s-titles-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 1mm;
  }
  .s-titles-row .s-title {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: ${isPaper ? '#000000' : '#233d72'};
    line-height: 1.2;
  }
  .s-titles-row .s-ar {
    font-size: 10px;
    font-weight: 600;
    color: ${isPaper ? '#000000' : '#52525b'};
    line-height: 1.35;
    letter-spacing: normal !important;
  }
  .s-rule-line {
    height: 0.8px;
    background: ${isPaper ? '#000000' : '#233d72'};
    width: 100%;
  }

  /* Standard Table Styling */
  table.ccs-tbl {
    width: 100%;
    border-collapse: collapse;
    border: 0.5px solid #e4e4e7;
    font-size: 10.5px;
  }
  table.ccs-tbl th,
  table.ccs-tbl td {
    border-bottom: 0.5px solid #e4e4e7;
    border-right: 0.5px solid #e4e4e7;
    padding: 3.2px 5px;
    vertical-align: middle;
  }
  table.ccs-tbl th:last-child,
  table.ccs-tbl td:last-child { border-right: none; }
  table.ccs-tbl tbody tr:last-child td { border-bottom: none; }

  table.ccs-tbl thead th {
    background: #f4f4f5;
    color: ${isPaper ? '#000000' : '#18181b'};
    font-weight: 700;
    font-size: 9.2px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    text-align: left;
    border-bottom: 0.8px solid #d4d4d8;
    padding: 3px 5px;
  }

  table.info-tbl td.lbl {
    width: 18%;
    background: #fafafa;
    font-weight: 700;
    color: #27272a;
    font-size: 9.8px;
  }
  table.info-tbl td.val {
    width: 32%;
    font-weight: 600;
    color: #09090b;
    font-size: 10.8px;
  }

  /* Unit Code Boxes - Reliable inline-block */
  .u-boxes {
    display: inline-block;
    vertical-align: middle;
    white-space: nowrap;
    font-size: 0;
  }
  .u-box {
    display: inline-block;
    width: 17px;
    height: 18px;
    line-height: 16.5px;
    text-align: center;
    vertical-align: middle;
    border: 0.8px solid ${isPaper ? '#000000' : '#71717a'};
    background: #ffffff;
    color: #000000;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 11px;
    font-weight: 700;
    margin-right: 1.5px;
    box-sizing: border-box;
  }
  .u-box:last-child { margin-right: 0; }
  .u-box.u-dash {
    border-color: transparent;
    background: transparent;
    width: 7px;
    color: #71717a;
    font-weight: 700;
  }

  /* Section 02 - Two Equal Width Columns */
  .round1-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 3.5mm;
    align-items: stretch;
  }

  /* Sign-Off Table Styles */
  .sig-role-row th.sig-role-hdr {
    background: #f4f4f5;
    font-size: 9.5px;
    font-weight: 700;
    color: #18181b;
    padding: 2.2px 5px;
    border-bottom: 0.5px solid #d4d4d8;
    text-align: left;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .sig-role-flex {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    gap: 4px;
  }
  .sig-role-flex .sig-left {
    display: inline-flex;
    align-items: center;
    min-width: 0;
  }
  .sig-role-hdr .sig-num {
    color: ${isPaper ? '#000000' : '#233d72'};
    margin-right: 3px;
    flex-shrink: 0;
  }
  .sig-role-hdr .sig-title-en {
    white-space: nowrap;
  }
  .sig-role-hdr .sig-title-ar {
    font-size: 9px;
    color: #52525b;
    font-weight: 600;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .sig-name-cell {
    width: 50%;
    height: 33px;
    min-height: 33px;
    font-size: 10.8px;
    font-weight: 600;
    color: #09090b;
    vertical-align: middle;
    padding: 2px 5px;
  }
  .sig-sign-cell {
    width: 50%;
    height: 33px;
    min-height: 33px;
    vertical-align: middle;
    padding: 2px 5px;
  }
  .sig-blank-line {
    color: #a1a1aa;
    letter-spacing: 0.05em;
  }

  /* Checklist Table Styles */
  .idx-col {
    width: 20px;
    text-align: center;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 9.2px;
    font-weight: 700;
    color: #71717a;
    background: #fafafa;
  }
  .chk-col {
    width: 32px;
    text-align: center;
  }
  .chk {
    display: inline-block;
    width: 12px;
    height: 12px;
    border: 0.9px solid #71717a;
    border-radius: 2px;
    background: #ffffff;
    vertical-align: middle;
    text-align: center;
    line-height: 10px;
  }
  .chk.checked {
    border-color: #233d72;
    background: #ffffff;
  }
  .chk.checked svg {
    vertical-align: middle;
    margin-top: -2px;
  }
  .rem-col {
    color: #71717a;
    font-size: 9.2px;
  }
  .row-done td.item-col {
    color: #09090b;
    font-weight: 600;
  }

  /* Notes Card in Section 03 */
  .notes-card {
    border: 0.5px solid #e4e4e7;
    border-top: none;
    padding: 3px 5px;
    background: #fafafa;
    min-height: 10mm;
  }
  .notes-lbl {
    font-size: 8.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #71717a;
    margin-bottom: 1.2px;
  }
  .notes-val {
    font-size: 10.5px;
    color: #18181b;
    line-height: 1.3;
    white-space: pre-wrap;
  }

  .lh-foot {
    margin-top: 1.5mm;
  }
</style>
</head>
<body>
  <div class="a4-page">
    <div class="page-top">
      <div class="lh-top">
        ${renderBrandHeaderInnerHtml(origin)}
      </div>

      <div class="doc-masthead">
        <div class="mh-row mh-title-row">
          <h1>Contract Control Sheet</h1>
          <h1 class="mh-ar ar" dir="rtl">استمارة مراقبة وإجراءات العقد</h1>
        </div>
        <div class="mh-row mh-sub-row">
          <span class="hsub">Departmental Approvals &amp; Document Release Protocol · <b>Veranda Sahl Hasheesh</b></span>
          <span class="hsub ar" dir="rtl">اعتمادات الإدارات وبروتوكول إصدار وتسليم العقد النهائي</span>
        </div>
        <div class="mh-row mh-meta-row">
          <span class="hmeta mono">Doc Ref: <b>CCS-${esc(unit.unitNo)}</b> · Issue Date: <b>${esc(data.issueDate)}</b></span>
          <span class="hmeta ar" dir="rtl">رمز المستند: <b>CCS-${esc(unit.unitNo)}</b> · تاريخ الإصدار: <b>${esc(data.issueDate)}</b></span>
        </div>
      </div>
      <div class="rule"></div>
    </div>

    <div class="page-body">
      <div class="kpi-strip">
        <div class="kpi-card">
          <div class="k-lbl">Unit Reference</div>
          <div class="k-val">${esc(unitRefTitle)}</div>
          <div class="k-sub">${esc(buildingSub)}</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">Typology &amp; Area</div>
          <div class="k-val">${esc(unit.unitType)}</div>
          <div class="k-sub">${esc(areaSummary)}</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">Final Contract Price</div>
          <div class="k-val mono">${esc(priceStr)}</div>
          <div class="k-sub">${esc(priceSubStr)}</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">Dossier Verification</div>
          <div class="k-val">${checkedCount} / ${totalItems} Enclosures</div>
          <div class="k-sub">${data.financesInOrder ? 'Finances Cleared' : 'Pending Verification'}</div>
        </div>
      </div>

      <div class="sec-head first">
        <div class="s-titles-row">
          <span class="s-title">01. Client, Unit &amp; Sales Attribution</span>
          <span class="s-ar ar" dir="rtl">بيانات العميل والوحدة المبيعة والجهة المسؤولة</span>
        </div>
        <div class="s-rule-line"></div>
      </div>
      <table class="ccs-tbl info-tbl">
        <tbody>
          <tr>
            <td class="lbl">Unit Code</td>
            <td class="val">${renderUnitCodeBoxes(unit.unitNo, isPaper)}</td>
            <td class="lbl">Buyer Name</td>
            <td class="val">${esc(data.clientName) || '____________________________'}</td>
          </tr>
          <tr>
            <td class="lbl">Sales Channel</td>
            <td class="val">${esc(data.source) || 'Direct'}</td>
            <td class="lbl">Broker / Channel Name</td>
            <td class="val">${esc(data.brokerName) || '—'}</td>
          </tr>
          <tr>
            <td class="lbl">Salesperson</td>
            <td class="val">${esc(resolvedRm) || '______________________'}</td>
            <td class="lbl">Sales Director</td>
            <td class="val">${esc(resolvedDirector)}</td>
          </tr>
          <tr>
            <td class="lbl">Final Contract Price</td>
            <td class="val mono">${esc(priceStr)}${resolvedDiscountPct > 0 ? ` <span style="font-size:9.2px;color:#52525b;font-weight:600;">(-${resolvedDiscountPct}% off ${Math.round(resolvedUnitPriceEGP).toLocaleString('en-US')})</span>` : ''}</td>
            <td class="lbl">Payment Plan</td>
            <td class="val">${esc(resolvedPaymentPlan)}</td>
          </tr>
        </tbody>
      </table>

      <div class="sec-head">
        <div class="s-titles-row">
          <span class="s-title">02. Departmental Sign-Off &amp; Dossier Checklist</span>
          <span class="s-ar ar" dir="rtl">اعتمادات الإدارات وقائمة مراجعة المستندات</span>
        </div>
        <div class="s-rule-line"></div>
      </div>
      <div class="round1-grid">
        <table class="ccs-tbl sig-tbl">
          <thead>
            <tr>
              <th style="width:50%">Name</th>
              <th style="width:50%;text-align:center">Signature</th>
            </tr>
          </thead>
          <tbody>
            ${signoffRowsHtml}
          </tbody>
        </table>

        <table class="ccs-tbl">
          <thead>
            <tr>
              <th style="width:22px;text-align:center">#</th>
              <th>Required Enclosure</th>
              <th style="width:12%;text-align:center">Done</th>
              <th style="width:28%">Remarks</th>
            </tr>
          </thead>
          <tbody>
            ${checklistRowsHtml}
          </tbody>
        </table>
      </div>

      <div class="sec-head">
        <div class="s-titles-row">
          <span class="s-title">03. Financial Clearance &amp; Operational Notes</span>
          <span class="s-ar ar" dir="rtl">المراجعة المالية والملاحظات التشغيلية</span>
        </div>
        <div class="s-rule-line"></div>
      </div>
      <table class="ccs-tbl">
        <thead>
          <tr>
            <th style="width:48%">Financial Control Checkpoint</th>
            <th style="width:12%;text-align:center">Verified</th>
            <th style="width:24%">Audited By (Finance)</th>
            <th style="width:16%;text-align:center">Date</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="font-weight:700">Down payment cleared &amp; contract financial instruments verified in order</td>
            <td style="text-align:center">${checkBadge(data.financesInOrder)}</td>
            <td>&nbsp;</td>
            <td>&nbsp;</td>
          </tr>
        </tbody>
      </table>
      <div class="notes-card">
        <div class="notes-lbl">Special Terms, Exceptions &amp; Operational Remarks</div>
        <div class="notes-val">${esc(data.notes) || '—'}</div>
      </div>

      <div class="sec-head">
        <div class="s-titles-row">
          <span class="s-title">04. Final Contract Handover &amp; Archival Release</span>
          <span class="s-ar ar" dir="rtl">تسليم العقد النهائي والإيداع بالأرشيف</span>
        </div>
        <div class="s-rule-line"></div>
      </div>
      <table class="ccs-tbl">
        <thead>
          <tr>
            <th style="width:48%">Handover &amp; Custody Milestone</th>
            <th style="width:12%;text-align:center">Completed</th>
            <th style="width:24%">Handled By</th>
            <th style="width:16%;text-align:center">Date</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="font-weight:600">Official Contract Handover Receipt signed by buyer / authorized representative</td>
            <td style="text-align:center">${checkBadge(data.deliveryReceiptSigned)}</td>
            <td>&nbsp;</td>
            <td>&nbsp;</td>
          </tr>
          <tr>
            <td style="font-weight:600">Counter-signed original Sale Contract &amp; annexes delivered to client</td>
            <td style="text-align:center">${checkBadge(data.deliveredToClient)}</td>
            <td>&nbsp;</td>
            <td>&nbsp;</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Running footer only at bottom of page -->
    <div class="page-bottom">
      <div class="lh-foot" dir="ltr">
        ${renderBrandFooterLineHtml(
          `Selena Development · Veranda Sahl Hasheesh · Contract Control Sheet · Unit ${esc(unit.unitNo)} · Page 1 of 1`
        )}
      </div>
    </div>
  </div>
</body>
</html>`;
}

export async function buildCcsPdfBlob(
  unit: UnitDetails,
  data: CcsData,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const html = buildCcsHtml(unit, data, origin, mode);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '0';
  iframe.style.top = '0';
  iframe.style.width = '794px';
  iframe.style.height = '1123px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.style.zIndex = '-9999';
  document.body.appendChild(iframe);

  try {
    await new Promise<void>((resolve) => {
      iframe.onload = () => resolve();
      iframe.srcdoc = html;
    });
    const idoc = iframe.contentDocument;
    if (!idoc) throw new Error('Could not initialize CCS PDF renderer.');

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
    await new Promise((r) => setTimeout(r, 200));

    const pageEl = idoc.querySelector<HTMLElement>('.a4-page');
    if (!pageEl) throw new Error('Missing CCS page container.');
    pageEl.style.boxShadow = 'none';
    pageEl.style.margin = '0';

    const canvas = await html2canvas(pageEl, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: 794,
      windowHeight: 1123,
    });
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    doc.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

    const suffix =
      mode === 'customer'
        ? ' - Customer Copy'
        : mode === 'paper'
        ? ' - Plain'
        : ' - Branded';
    const filename = `CCS_${unit.unitNo}${suffix}.pdf`;
    return { blob: doc.output('blob'), filename };
  } finally {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }
}
