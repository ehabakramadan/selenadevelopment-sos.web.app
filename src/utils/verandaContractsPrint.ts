import { CurrencyCode, VerandaUnit, buildVerandaSchedule, formatMoney } from '../data/verandaData';
import { openHtmlInSameWindow } from './sameWindowModal';

function esc(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface SelenaBankOption {
  id: 'kfh-escrow' | 'cib';
  label: string;
  bankName: string;
  branch: string;
  swift: string;
  beneficiary: string;
  accounts: Array<{ currency: CurrencyCode; accountNo: string; iban: string }>;
}

export const SELENA_BANK_OPTIONS: SelenaBankOption[] = [
  {
    id: 'kfh-escrow',
    label: 'Kuwait Finance House Bank (Escrow – Veranda)',
    bankName: 'Kuwait Finance House Bank',
    branch: 'Hurghada Branch',
    swift: 'DEIBEGCXXXX',
    beneficiary: 'Escrow – Veranda Sahl Hashesh',
    accounts: [
      { currency: 'EGP', accountNo: '0085-171273-001', iban: 'EG66 0020 0085 0000 0085 1712 7300 1' },
      { currency: 'USD', accountNo: '0085-171273-002', iban: 'EG39 0020 0085 0000 0085 1712 7300 2' },
      { currency: 'EUR', accountNo: '0085-171273-003', iban: 'EG12 0020 0085 0000 0085 1712 7300 3' },
      { currency: 'GBP', accountNo: '0085-171273-004', iban: 'EG82 0020 0085 0000 0085 1712 7300 4' },
    ],
  },
  {
    id: 'cib',
    label: 'Commercial International Bank (CIB – Al Selena)',
    bankName: 'Commercial International Bank (CIB)',
    branch: 'Sunrise Branch – Hurghada – Red Sea',
    swift: 'CIBEEGCX104',
    beneficiary: 'Al Selena Hotels & Development',
    accounts: [
      { currency: 'EGP', accountNo: '100062730228', iban: 'EG 5100 1001 0400 0001 0006 2730 228' },
      { currency: 'USD', accountNo: '100062730263', iban: 'EG 7600 1001 0400 0001 0006 2730 263' },
      { currency: 'EUR', accountNo: '100062730336', iban: 'EG 4500 1001 0400 0001 0006 2730 336' },
      { currency: 'GBP', accountNo: '100062730298', iban: 'EG 0400 1001 0400 0001 0006 2730 298' },
    ],
  },
];

function baseContractCss(): string {
  return `
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; background: #0f1b30; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif; color: #09172e; }
    .toolbar { position: sticky; top: 0; z-index: 50; background: #09172e; color: #fff; padding: 12px 24px; display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #168da8; }
    .toolbar button { background: #168da8; color: #fff; border: 0; padding: 9px 18px; border-radius: 8px; font-weight: 700; font-size: 13px; cursor: pointer; }
    .sheet { width: 210mm; min-height: 297mm; margin: 14px auto; background: #fff; padding: 12mm 14mm 11mm; box-shadow: 0 18px 48px rgba(0,0,0,0.45); display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; break-after: page; }
    .sheet:last-of-type { page-break-after: auto; break-after: auto; }
    .lh-head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1b3b6f; padding-bottom: 9px; margin-bottom: 12px; }
    .lh-brand { display: flex; align-items: center; gap: 12px; }
    .lh-logo { height: 38px; width: auto; object-fit: contain; }
    .lh-title { font-family: Georgia, serif; font-size: 17px; font-weight: 700; letter-spacing: 0.08em; color: #09172e; }
    .lh-sub { font-size: 8.5px; letter-spacing: 0.16em; text-transform: uppercase; color: #168da8; font-weight: 700; margin-top: 2px; }
    .lh-right { text-align: right; font-size: 9px; color: #475569; line-height: 1.5; }
    .doc-pill { display: inline-block; background: #09172e; color: #56cbe3; padding: 3px 10px; border-radius: 4px; font-size: 9px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 4px; }
    .kicker { font-size: 8.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #168da8; }
    .box { border: 1px solid #d9e3f0; border-radius: 8px; padding: 9px 11px; background: #f7f9fc; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .clause { border: 1px solid #d9e3f0; border-radius: 7px; overflow: hidden; margin-bottom: 7px; }
    .clause-h { background: #09172e; color: #fff; padding: 4px 10px; font-size: 9.5px; font-weight: 700; display: flex; justify-content: space-between; }
    .clause-b { display: grid; grid-template-columns: 1fr 1fr; font-size: 9.2px; line-height: 1.48; }
    .clause-en { padding: 7px 9px; border-right: 1px solid #e6edf7; color: #1e293b; }
    .clause-ar { padding: 7px 9px; direction: rtl; text-align: right; color: #1e293b; background: #fafbfd; }
    table { width: 100%; border-collapse: collapse; font-size: 9.5px; margin-top: 7px; }
    th { background: #09172e; color: #56cbe3; padding: 5.5px 7px; text-align: left; font-size: 8.5px; text-transform: uppercase; letter-spacing: 0.08em; }
    td { padding: 5.5px 7px; border-bottom: 1px solid #e6edf7; }
    .r { text-align: right; }
    .mono { font-family: 'JetBrains Mono', monospace; }
    .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 12px; }
    .sig-box { border: 1px dashed #168da8; border-radius: 8px; padding: 10px 12px; min-height: 78px; background: #f7f9fc; font-size: 9.5px; }
    .lh-foot { margin-top: 10px; border-top: 1.5px solid #168da8; padding-top: 6px; display: flex; justify-content: space-between; font-size: 8.5px; color: #64748b; }
    @media print { body { background: #fff; } .toolbar { display: none !important; } .sheet { margin: 0; box-shadow: none; } }
  `;
}

function openContractWindow(title: string, html: string) {
  const fullHtml = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(title)}</title>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>${baseContractCss()}</style>
</head>
<body>
  <div class="toolbar">
    <div style="font-weight:700;font-size:13px;letter-spacing:0.06em;">AL SELENA HOTELS &amp; DEVELOPMENT · VERANDA SAHL HASHEESH — ${esc(title)}</div>
    <button onclick="window.print()">Print / Save Official PDF</button>
  </div>
  ${html}
</body>
</html>`;
  openHtmlInSameWindow(title, fullHtml, {
    brandLabel: 'Al Selena Hotels & Development · Veranda Sahl Hasheesh',
    accentColor: '#168DA8',
    headerBg: '#1B3B6F',
  });
}

function letterheadHtml(origin: string, docTitle: string, refNo: string): string {
  const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  return `
    <div class="lh-head">
      <div class="lh-brand">
        <img class="lh-logo" src="${origin}/assets/sd-letterhead-logo.svg" alt="Selena Development" />
        <div>
          <div class="lh-title">VERANDA SAHL HASHEESH</div>
          <div class="lh-sub">Al Selena Hotels &amp; Development S.A.E. · Red Sea, Egypt</div>
        </div>
      </div>
      <div class="lh-right">
        <div class="doc-pill">${esc(docTitle)}</div><br/>
        Ref: <strong class="mono">${esc(refNo)}</strong> · Date: <strong>${esc(today)}</strong><br/>
        Sahl Hasheesh Bay, Red Sea Governorate, Egypt · www.selenadevelopment.com
      </div>
    </div>`;
}

function bankAccountsTableHtml(bank: SelenaBankOption): string {
  const rows = bank.accounts
    .map(
      (a) => `
      <tr>
        <td><strong>${a.currency}</strong></td>
        <td class="mono">${esc(a.accountNo)}</td>
        <td class="mono">${esc(a.iban)}</td>
      </tr>`
    )
    .join('');
  return `
    <div class="box" style="margin-top:10px;">
      <div class="kicker">Official Remittance Details — ${esc(bank.bankName)} (${esc(bank.branch)})</div>
      <div style="font-size:9.5px;color:#334155;margin-top:3px;">
        Beneficiary: <strong style="color:#09172e;">${esc(bank.beneficiary)}</strong> · SWIFT Code: <strong class="mono">${esc(bank.swift)}</strong>
      </div>
      <table>
        <thead><tr><th>Currency</th><th>Account Number</th><th>IBAN</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

export type VerandaDocTemplateType = 'SPA' | 'RF' | 'PAYMENT_REQUEST' | 'CCS' | 'WAIVER' | 'RECEIPT';

export interface VerandaDocumentPayload {
  contractRef: string;
  docType: VerandaDocTemplateType;
  unit: VerandaUnit;
  currency: CurrencyCode;
  bankId: 'kfh-escrow' | 'cib';
  buyerName: string;
  nationality: string;
  idNumber: string;
  email: string;
  phone: string;
  address: string;
  coBuyerName?: string;
  reservationDepositEGP: number;
  downPaymentPct: number;
  years: number;
  discountPct: number;
  paymentPurpose?: string;
  dueDateLabel?: string;
}

export function openVerandaContractPrintWindow(payload: VerandaDocumentPayload) {
  const origin = window.location.origin;
  const { unit, currency } = payload;
  const bank = SELENA_BANK_OPTIONS.find((b) => b.id === payload.bankId) || SELENA_BANK_OPTIONS[0];
  const sched = buildVerandaSchedule(unit.finalPriceEGP, {
    downPaymentPct: payload.downPaymentPct,
    years: payload.years,
    discountPct: payload.discountPct,
  });
  const maintenanceFeeEGP = Math.round(sched.finalPriceEGP * 0.1);
  const dpAmtEGP = sched.milestones[0]?.amountEGP || Math.round(sched.finalPriceEGP * (payload.downPaymentPct / 100));

  // 1. PAYMENT REQUEST TEMPLATE
  if (payload.docType === 'PAYMENT_REQUEST') {
    const dueAmt =
      payload.paymentPurpose === 'Maintenance Deposit (10%)'
        ? maintenanceFeeEGP
        : payload.paymentPurpose === 'Reservation Earnest Deposit'
        ? payload.reservationDepositEGP
        : payload.paymentPurpose === 'Quarterly Instalment'
        ? sched.milestones[1]?.amountEGP || Math.round((sched.finalPriceEGP - dpAmtEGP) / (payload.years * 4))
        : dpAmtEGP;

    const html = `
      <section class="sheet">
        <div>
          ${letterheadHtml(origin, 'Official Payment Request', payload.contractRef)}
          <div class="grid-2" style="margin-bottom:10px;">
            <div class="box">
              <div class="kicker">Client / Purchaser</div>
              <div style="font-weight:700;font-size:12px;margin-top:3px;">${esc(payload.buyerName)}</div>
              <div style="font-size:9.5px;color:#475569;margin-top:2px;">
                Nationality: ${esc(payload.nationality)} · ID: <strong class="mono">${esc(payload.idNumber)}</strong><br/>
                Tel: ${esc(payload.phone)} · Email: ${esc(payload.email)}
              </div>
            </div>
            <div class="box" style="background:#09172e;color:#fff;border-color:#1b3b6f;">
              <div class="kicker" style="color:#56cbe3;">Amount Due (${esc(currency)})</div>
              <div class="mono" style="font-size:20px;font-weight:700;margin-top:3px;">${esc(formatMoney(dueAmt, currency))}</div>
              <div style="font-size:9.5px;color:#cbd5e1;margin-top:3px;">
                Purpose: <strong style="color:#fff;">${esc(payload.paymentPurpose || 'Contract Down Payment')}</strong><br/>
                Due Date: <strong style="color:#56cbe3;">${esc(payload.dueDateLabel || 'Within 7 Banking Days')}</strong>
              </div>
            </div>
          </div>

          <div class="box" style="margin-bottom:10px;">
            <div class="kicker">Property &amp; Financial Reference</div>
            <table>
              <thead><tr><th>Unit No.</th><th>Enclave / Model</th><th>Gross BUA</th><th class="r">Net Contract Price</th><th class="r">Requested Payment</th></tr></thead>
              <tbody>
                <tr>
                  <td class="mono"><strong>${esc(unit.unitNo)}</strong></td>
                  <td>${esc(unit.court)} · ${esc(unit.model)} (${esc(unit.floor)})</td>
                  <td class="mono">${unit.buaSqm} m²</td>
                  <td class="r mono">${esc(formatMoney(sched.finalPriceEGP, currency))}</td>
                  <td class="r mono" style="font-weight:700;color:#168da8;">${esc(formatMoney(dueAmt, currency))}</td>
                </tr>
              </tbody>
            </table>
          </div>

          ${bankAccountsTableHtml(bank)}

          <div class="box" style="margin-top:10px;font-size:9.5px;color:#334155;line-height:1.55;">
            <strong style="color:#09172e;">Remittance Instructions:</strong> Kindly quote Unit Code <strong class="mono">${esc(unit.unitNo)}</strong> and Reference <strong class="mono">${esc(payload.contractRef)}</strong> on the wire transfer slip and share the bank SWIFT copy with Al Selena Commercial Operations to issue your official receipt.
          </div>

          <div class="sig-grid">
            <div class="sig-box"><div class="kicker">Issued By — Financial &amp; Commercial Desk</div><div style="margin-top:32px;border-top:1px solid #94a3b8;padding-top:4px;font-size:8.5px;color:#64748b;">Al Selena Hotels &amp; Development S.A.E.</div></div>
            <div class="sig-box"><div class="kicker">Acknowledged By — Client</div><div style="margin-top:32px;border-top:1px solid #94a3b8;padding-top:4px;font-size:8.5px;color:#64748b;">${esc(payload.buyerName)}</div></div>
          </div>
        </div>
        <div class="lh-foot"><span>Al Selena Hotels &amp; Development · Payment Request · ${esc(payload.contractRef)}</span><strong class="mono">Page 1 of 1</strong></div>
      </section>`;
    openContractWindow(`Payment Request - ${unit.unitNo}`, html);
    return;
  }

  // 2. WAIVER / CCS / CONTRACT RECEIPT TEMPLATES
  if (payload.docType === 'WAIVER' || payload.docType === 'CCS' || payload.docType === 'RECEIPT') {
    const docLabel =
      payload.docType === 'WAIVER'
        ? 'Official Unit Waiver & Assignment Form'
        : payload.docType === 'CCS'
        ? 'Contract Confirmation Sheet (CCS)'
        : 'Official Signed Contract Handover Receipt';
    const clauseEn =
      payload.docType === 'WAIVER'
        ? `The Purchaser hereby acknowledges the formal waiver/assignment terms for Unit ${unit.unitNo} (${unit.court}, ${unit.model} Model, ${unit.buaSqm} m²) in Veranda Sahl Hasheesh, subject to Al Selena Hotels & Development S.A.E. administrative clearance and settlement of any applicable transfer fees.`
        : payload.docType === 'CCS'
        ? `This Contract Confirmation Sheet verifies that commercial pricing (${formatMoney(sched.finalPriceEGP, currency)}), ${payload.downPaymentPct}% down payment, ${payload.years}-year quarterly schedule, and buyer KYC documents for Unit ${unit.unitNo} have been audited and approved for final SPA execution.`
        : `The undersigned Purchaser confirms receipt of the countersigned original Bilingual Sales & Purchase Agreement (SPA), Annex A Payment Schedule, and Annex B Finishing Specifications for Unit ${unit.unitNo} at Veranda Sahl Hasheesh.`;
    const clauseAr =
      payload.docType === 'WAIVER'
        ? `يقر الطرف الثاني بالتنازل/الإخلاء الرسمي عن الوحدة رقم ${unit.unitNo} بمنتجع فيراندا سهل حشيش وفقاً لضوابط شركة السيلينا للفنادق والتنمية السياحية بعد سداد الرسوم الإدارية المستحقة.`
        : payload.docType === 'CCS'
        ? `تؤكد هذه الاستمارة مراجعة واعتماد السعر التعاقدي وخطة السداد ومستندات العميل للوحدة رقم ${unit.unitNo} تمهيداً لإصدار وتوقيع العقد الابتدائي النهائي.`
        : `يقر المشتري الموقع أدناه باستلام أصل عقد البيع الابتدائي المعتمد باللغتين العربية والإنجليزية وكافة ملاحق جدول الأقساط ومواصفات التشطيب للوحدة رقم ${unit.unitNo}.`;

    const html = `
      <section class="sheet">
        <div>
          ${letterheadHtml(origin, docLabel, payload.contractRef)}
          <div class="grid-2" style="margin-bottom:10px;">
            <div class="box">
              <div class="kicker">Unit Summary</div>
              <div class="mono" style="font-size:13px;font-weight:700;margin-top:3px;">${esc(unit.unitNo)}</div>
              <div style="font-size:9.5px;color:#475569;margin-top:2px;">${esc(unit.court)} · ${esc(unit.model)} · ${esc(unit.floor)} · ${unit.buaSqm} m²</div>
            </div>
            <div class="box">
              <div class="kicker">Client &amp; Contract Value</div>
              <div style="font-size:12px;font-weight:700;margin-top:3px;">${esc(payload.buyerName)}</div>
              <div style="font-size:9.5px;color:#475569;margin-top:2px;">ID: <strong class="mono">${esc(payload.idNumber)}</strong> · Net Price: <strong class="mono">${esc(formatMoney(sched.finalPriceEGP, currency))}</strong></div>
            </div>
          </div>

          <div class="clause">
            <div class="clause-h"><span>OFFICIAL DECLARATION</span><span dir="rtl">إقرار واعتماد رسمي</span></div>
            <div class="clause-b">
              <div class="clause-en">${esc(clauseEn)}</div>
              <div class="clause-ar">${esc(clauseAr)}</div>
            </div>
          </div>

          <div class="sig-grid">
            <div class="sig-box"><div class="kicker">Al Selena Hotels &amp; Development S.A.E.</div><div style="margin-top:38px;border-top:1px solid #94a3b8;padding-top:4px;font-size:8.5px;color:#64748b;">Sales Operations &amp; Legal Sign-Off</div></div>
            <div class="sig-box"><div class="kicker">The Purchaser</div><div style="margin-top:6px;font-weight:700;">${esc(payload.buyerName)}</div><div style="margin-top:24px;border-top:1px solid #94a3b8;padding-top:4px;font-size:8.5px;color:#64748b;">Signature &amp; Date</div></div>
          </div>
        </div>
        <div class="lh-foot"><span>Al Selena Hotels &amp; Development · ${esc(docLabel)} · ${esc(payload.contractRef)}</span><strong class="mono">Page 1 of 1</strong></div>
      </section>`;
    openContractWindow(`${docLabel} - ${unit.unitNo}`, html);
    return;
  }

  // 3. OFFICIAL VERANDA SALES CONTRACT (SPA) & UNIT RESERVATION FORM (URF)
  const title =
    payload.docType === 'SPA'
      ? `Veranda Sahl Hasheesh Sales Contract (SPA) — ${unit.unitNo}`
      : `Unit Reservation Form (URF) — ${unit.unitNo}`;

  const rowsHtml = sched.milestones
    .slice(0, 14)
    .map(
      (r) => `
      <tr>
        <td class="mono">${r.step}</td>
        <td>${esc(r.label)}</td>
        <td>${esc(r.dueDate)}</td>
        <td class="r mono">${r.percent.toFixed(1)}%</td>
        <td class="r mono" style="font-weight:700">${esc(formatMoney(r.amountEGP, currency))}</td>
      </tr>`
    )
    .join('');

  const extraNote =
    sched.milestones.length > 14
      ? `<tr><td colspan="5" style="text-align:center;color:#64748b;font-style:italic;">+ ${sched.milestones.length - 14} remaining equal quarterly instalments through Month ${payload.years * 12}</td></tr>`
      : '';

  const sheets = `
    <section class="sheet">
      <div>
        ${letterheadHtml(origin, payload.docType === 'SPA' ? 'Sales & Purchase Agreement (SPA)' : 'Unit Reservation Form (URF)', payload.contractRef)}

        <div class="grid-2" style="margin-bottom:8px;">
          <div class="box">
            <div class="kicker">First Party (The Seller / Developer)</div>
            <div style="font-weight:700;font-size:11.5px;margin-top:2px;">Al Selena Hotels &amp; Development S.A.E.</div>
            <div style="font-size:9.2px;color:#475569;line-height:1.45;margin-top:2px;">
              Developer of Veranda Resort, Sahl Hasheesh Bay, Red Sea, Egypt.<br/>
              Represented by Authorized Commercial Signatory.
            </div>
          </div>
          <div class="box">
            <div class="kicker">Second Party (The Purchaser)</div>
            <div style="font-weight:700;font-size:11.5px;margin-top:2px;">${esc(payload.buyerName)}</div>
            <div style="font-size:9.2px;color:#475569;line-height:1.45;margin-top:2px;">
              Nationality: <strong>${esc(payload.nationality)}</strong> · ID / Passport: <strong class="mono">${esc(payload.idNumber)}</strong><br/>
              Tel: ${esc(payload.phone)} · Email: ${esc(payload.email)}
              ${payload.coBuyerName ? `<br/>Co-Buyer: <strong>${esc(payload.coBuyerName)}</strong>` : ''}
            </div>
          </div>
        </div>

        <div class="clause">
          <div class="clause-h"><span>FIRST ARTICLE | THE PREAMBLE &amp; SUBJECT OF CONTRACTING</span><span dir="rtl">البند الأول والثاني | التمهيد ومحل التعاقد</span></div>
          <div class="clause-b">
            <div class="clause-en">
              Unit <strong class="mono">${esc(unit.unitNo)}</strong> (${esc(unit.court)} · ${esc(unit.model)} Model · Building ${esc(unit.building)} · ${esc(unit.floor)}), Gross BUA <strong>${unit.buaSqm} m²</strong>${unit.gardenSqm ? ` + Garden ${unit.gardenSqm} m²` : ''}${unit.roofSqm ? ` + Roof ${unit.roofSqm} m²` : ''}, together with its undivided common land share and resort access.
            </div>
            <div class="clause-ar">
              الوحدة رقم <strong>${esc(unit.unitNo)}</strong> (${esc(unit.court)} · نموذج ${esc(unit.model)} · مبنى ${esc(unit.building)} · ${esc(unit.floor)}) بمساحة إجمالية <strong>${unit.buaSqm} م²</strong> شاملة الحصة الشائعة في الأرض والمرافق المشتركة بالمنتجع.
            </div>
          </div>
        </div>

        <div class="clause">
          <div class="clause-h"><span>THIRD ARTICLE | SELLING PRICE &amp; MAINTENANCE DEPOSIT</span><span dir="rtl">البند الثالث | ثمن البيع ووديعة الصيانة</span></div>
          <div class="clause-b">
            <div class="clause-en">
              Total Net Selling Price: <strong class="mono">${esc(formatMoney(sched.finalPriceEGP, currency))}</strong>${payload.discountPct > 0 ? ` (after ${payload.discountPct}% discount)` : ''}. Reservation Deposit: <strong class="mono">${esc(formatMoney(payload.reservationDepositEGP, currency))}</strong>. Maintenance Deposit (10% payable prior to handover): <strong class="mono">${esc(formatMoney(maintenanceFeeEGP, currency))}</strong>.
            </div>
            <div class="clause-ar">
              إجمالي ثمن البيع الصافي: <strong>${esc(formatMoney(sched.finalPriceEGP, currency))}</strong>، ومبلغ جدية الحجز <strong>${esc(formatMoney(payload.reservationDepositEGP, currency))}</strong>، ووديعة الصيانة 10% بقيمة <strong>${esc(formatMoney(maintenanceFeeEGP, currency))}</strong> تُسدد قبل الاستلام.
            </div>
          </div>
        </div>

        <div class="clause">
          <div class="clause-h"><span>FOURTH–SEVENTH ARTICLES | CLEAR TITLE, INSPECTION &amp; DEFECTS WARRANTY</span><span dir="rtl">البنود الرابع–السابع | خلو الوحدة من الحقوق والمعاينة وضمان العيوب</span></div>
          <div class="clause-b">
            <div class="clause-en">
              The First Party warrants the unit is free from all mortgages, attachments, and in-kind rights. The Second Party acknowledges inspection of Veranda drawings &amp; turnkey specifications, strict residential/touristic use, and statutory Civil Code structural warranty.
            </div>
            <div class="clause-ar">
              يقر الطرف الأول بخلو الوحدة من كافة الرهون والحقوق العينية، ويقر الطرف الثاني بمعاينة الرسومات والمواصفات الفنية واستخدام الوحدة للغرض السكني السياحي مع سريان ضمان العيوب الإنشائية وفقاً للقانون المدني.
            </div>
          </div>
        </div>

        <div class="clause">
          <div class="clause-h"><span>EIGHTH–TENTH ARTICLES | DELIVERY, RECEIVING &amp; GOVERNING LAW</span><span dir="rtl">البنود الثامن–العاشر | التسليم والاستلام والقانون الحاكم</span></div>
          <div class="clause-b">
            <div class="clause-en">
              Target Delivery: <strong>${esc(unit.deliveryDate)}</strong> (with contractual grace period &amp; snagging protocol). Governed by the laws of the Arab Republic of Egypt; Arabic text prevails in case of dispute.
            </div>
            <div class="clause-ar">
              تاريخ التسليم المستهدف: <strong>${esc(unit.deliveryDate)}</strong> مع بروتوكول المعاينة والاستلام، ويخضع هذا العقد لقوانين جمهورية مصر العربية ويُعتد بالنص العربي عند التفسير.
            </div>
          </div>
        </div>
      </div>

      <div class="lh-foot">
        <span>Al Selena Hotels &amp; Development S.A.E. · Veranda Sahl Hasheesh · ${esc(payload.contractRef)}</span>
        <strong class="mono">Page 1 of 2</strong>
      </div>
    </section>

    <section class="sheet">
      <div>
        ${letterheadHtml(origin, 'Annex A — Payment Schedule, Bank Escrow & Signatures', payload.contractRef)}
        <div class="kicker" style="margin-bottom:3px;">Contractual Payment Schedule · ${payload.downPaymentPct}% Down Payment · ${payload.years} Years Quarterly</div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Milestone / Instalment</th>
              <th>Due Date</th>
              <th class="r">%</th>
              <th class="r">Amount (${esc(currency)})</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            ${extraNote}
            <tr style="background:#f7f9fc;font-weight:700;border-top:2px solid #09172e;">
              <td colspan="3">Total Contractual Net Price (Excl. 10% Maintenance Deposit)</td>
              <td class="r mono">100.0%</td>
              <td class="r mono">${esc(formatMoney(sched.finalPriceEGP, currency))}</td>
            </tr>
          </tbody>
        </table>

        ${bankAccountsTableHtml(bank)}

        <div class="sig-grid">
          <div class="sig-box">
            <div class="kicker">First Party — Al Selena Hotels &amp; Development S.A.E.</div>
            <div style="margin-top:28px;border-top:1px solid #94a3b8;padding-top:4px;font-size:8.5px;color:#64748b;">Authorized Signatory &amp; Company Stamp</div>
          </div>
          <div class="sig-box">
            <div class="kicker">Second Party — The Purchaser</div>
            <div style="margin-top:4px;font-weight:700;">${esc(payload.buyerName)}</div>
            <div style="margin-top:18px;border-top:1px solid #94a3b8;padding-top:4px;font-size:8.5px;color:#64748b;">Signature / Passport Verified</div>
          </div>
        </div>
      </div>

      <div class="lh-foot">
        <span>Al Selena Hotels &amp; Development S.A.E. · Veranda Sahl Hasheesh · ${esc(payload.contractRef)}</span>
        <strong class="mono">Page 2 of 2</strong>
      </div>
    </section>
  `;

  openContractWindow(title, sheets);
}

export function openPartnerAgreementPrintWindow(params: {
  agencyName: string;
  variant: 'Company' | 'Individual';
  regNumber: string;
  representative: string;
  email: string;
  commissionPct: number;
}) {
  const origin = window.location.origin;
  const refNo = `BRK-${Date.now().toString().slice(-6)}`;
  const html = `
    <section class="sheet">
      <div>
        ${letterheadHtml(origin, `Brokerage Partner Agreement (${params.variant})`, refNo)}
        <div class="grid-2" style="margin-bottom:12px;">
          <div class="box">
            <div class="kicker">Developer (First Party)</div>
            <div style="font-weight:700;font-size:12px;margin-top:3px;">Al Selena Hotels &amp; Development S.A.E.</div>
            <div style="font-size:10px;color:#475569;margin-top:2px;">Veranda Sahl Hasheesh · Red Sea, Egypt</div>
          </div>
          <div class="box">
            <div class="kicker">Authorized Broker (${esc(params.variant)})</div>
            <div style="font-weight:700;font-size:12px;margin-top:3px;">${esc(params.agencyName)}</div>
            <div style="font-size:10px;color:#475569;margin-top:2px;">
              CR / Tax ID: <strong class="mono">${esc(params.regNumber)}</strong><br/>
              Rep: ${esc(params.representative)} · ${esc(params.email)}
            </div>
          </div>
        </div>

        <div class="clause">
          <div class="clause-h"><span>1. APPOINTMENT &amp; CLIENT REGISTRATION (CIL)</span><span dir="rtl">١. التعيين وتسجيل العملاء</span></div>
          <div class="clause-b">
            <div class="clause-en">
              Al Selena Hotels &amp; Development appoints the Second Party on a non-exclusive basis to market Veranda Sahl Hasheesh units. All prospective buyers must be registered via official Client Information Letter (CIL) prior to site visit or reservation. CIL validity is 30 calendar days.
            </div>
            <div class="clause-ar">
              يعين الطرف الأول الطرف الثاني لتسويق وحدات منتجع فيراندا سهل حشيش، ويلتزم الوسيط بتسجيل بيانات العملاء مسبقاً عبر النظام الإلكتروني، وتكون صلاحية التسجيل 30 يوماً ميلادياً.
            </div>
          </div>
        </div>

        <div class="clause">
          <div class="clause-h"><span>2. COMMISSION STRUCTURE &amp; PAYOUT</span><span dir="rtl">٢. هيكل العمولة ومواعيد الصرف</span></div>
          <div class="clause-b">
            <div class="clause-en">
              Agreed Brokerage Commission: <strong>${params.commissionPct}%</strong> of Net Contract Price (excl. maintenance deposit &amp; discounts), payable within 14 business days upon Buyer SPA execution and clearance of the full Down Payment instalment.
            </div>
            <div class="clause-ar">
              تُستحق عمولة وساطة بنسبة <strong>${params.commissionPct}%</strong> من صافي قيمة التعاقد، وتُصرف خلال 14 يوم عمل من تاريخ توقيع العقد الابتدائي وتحصيل كامل دفعة التعاقد.
            </div>
          </div>
        </div>

        <div class="sig-grid">
          <div class="sig-box">
            <div class="kicker">Al Selena Hotels &amp; Development S.A.E.</div>
            <div style="margin-top:42px;border-top:1px solid #94a3b8;padding-top:4px;font-size:9px;color:#64748b;">Channel Sales Director · Stamp</div>
          </div>
          <div class="sig-box">
            <div class="kicker">${esc(params.agencyName)}</div>
            <div style="margin-top:42px;border-top:1px solid #94a3b8;padding-top:4px;font-size:9px;color:#64748b;">Authorized Representative · Signature</div>
          </div>
        </div>
      </div>
      <div class="lh-foot">
        <span>Al Selena Hotels &amp; Development · Official Brokerage Agreement · ${esc(refNo)}</span>
        <strong class="mono">Page 1 of 1</strong>
      </div>
    </section>
  `;
  openContractWindow(`Brokerage Partner Agreement - ${params.agencyName}`, html);
}

export function openVerandaDataSheetPrintWindow(unit: VerandaUnit, currency: CurrencyCode) {
  const origin = window.location.origin;
  const sched = buildVerandaSchedule(unit.finalPriceEGP, {
    downPaymentPct: unit.downPaymentPct || 15,
    years: 6,
    discountPct: 0,
  });
  const maintenanceEGP = Math.round(sched.finalPriceEGP * 0.1);
  const dpAmt = sched.milestones[0]?.amountEGP || Math.round(sched.finalPriceEGP * 0.15);
  const qtrAmt = sched.milestones[1]?.amountEGP || Math.round((sched.finalPriceEGP - dpAmt) / 24);

  const html = `
    <section class="sheet">
      <div>
        ${letterheadHtml(origin, 'Official Unit Data Sheet', unit.unitNo)}
        <div class="grid-2" style="margin-bottom:12px;">
          <div class="box">
            <div class="kicker">Architectural Identification</div>
            <div style="font-size:15px;font-weight:700;margin-top:3px;color:#09172e;" class="mono">${esc(unit.unitNo)}</div>
            <div style="font-size:10px;color:#475569;line-height:1.6;margin-top:4px;">
              Enclave: <strong>${esc(unit.court)}</strong> · Model: <strong>${esc(unit.model)}</strong><br/>
              Building: <strong>${esc(unit.building)}</strong> · Level: <strong>${esc(unit.floor)}</strong><br/>
              Aspect / View: <strong>${esc(unit.description)}</strong>
            </div>
          </div>
          <div class="box" style="background:#09172e;color:#fff;border-color:#1b3b6f;">
            <div class="kicker" style="color:#56cbe3;">Commercial Pricing (${esc(currency)})</div>
            <div style="font-size:20px;font-weight:700;margin-top:4px;" class="mono">${esc(formatMoney(sched.finalPriceEGP, currency))}</div>
            <div style="font-size:9.8px;color:#cbd5e1;line-height:1.6;margin-top:4px;">
              Down Payment (${unit.downPaymentPct || 15}%): <strong class="mono" style="color:#fff;">${esc(formatMoney(dpAmt, currency))}</strong><br/>
              Quarterly Instalment (6 Yrs): <strong class="mono" style="color:#56cbe3;">${esc(formatMoney(qtrAmt, currency))}</strong><br/>
              10% Maintenance Deposit: <strong class="mono">${esc(formatMoney(maintenanceEGP, currency))}</strong>
            </div>
          </div>
        </div>

        <div class="grid-2" style="grid-template-columns:repeat(4,1fr);margin-bottom:12px;">
          <div class="box" style="text-align:center;"><div class="kicker">Gross BUA</div><div class="mono" style="font-size:14px;font-weight:700;margin-top:2px;">${unit.buaSqm} m²</div></div>
          <div class="box" style="text-align:center;"><div class="kicker">Garden Area</div><div class="mono" style="font-size:14px;font-weight:700;margin-top:2px;">${unit.gardenSqm ? `${unit.gardenSqm} m²` : '—'}</div></div>
          <div class="box" style="text-align:center;"><div class="kicker">Roof Terrace</div><div class="mono" style="font-size:14px;font-weight:700;margin-top:2px;">${unit.roofSqm ? `${unit.roofSqm} m²` : '—'}</div></div>
          <div class="box" style="text-align:center;"><div class="kicker">Handover</div><div class="mono" style="font-size:14px;font-weight:700;margin-top:2px;">${esc(unit.deliveryDate)}</div></div>
        </div>

        <div class="box" style="background:#fff;text-align:center;padding:12px;">
          <div class="kicker" style="text-align:left;margin-bottom:8px;">Official Architectural Floor Plate — ${esc(unit.model)} (${esc(unit.floor)})</div>
          <img src="${origin}${unit.floorPlanImg}" alt="${esc(unit.unitNo)}" style="max-height:420px;max-width:100%;object-fit:contain;margin:0 auto;" />
        </div>

        <div class="box" style="margin-top:12px;font-size:9.5px;color:#334155;line-height:1.55;">
          <strong style="color:#09172e;">Turnkey Delivery Standard (Al Selena Hotels &amp; Development S.A.E.):</strong> Delivered fully finished with first-grade porcelain flooring, concealed A/C copper provisions, Securit glass shower enclosures, natural marble vanity tops, and full access to Veranda Sahl Hasheesh private beach club, cascading lagoons, and clubhouse.
        </div>
      </div>
      <div class="lh-foot">
        <span>Al Selena Hotels &amp; Development · Veranda Sahl Hasheesh · Unit Data Sheet ${esc(unit.unitNo)}</span>
        <strong class="mono">Page 1 of 1</strong>
      </div>
    </section>
  `;
  openContractWindow(`Unit Data Sheet - ${unit.unitNo}`, html);
}
