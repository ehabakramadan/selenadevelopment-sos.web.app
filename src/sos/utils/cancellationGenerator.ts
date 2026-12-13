import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { UnitDetails } from '../types/proposal';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';
import { toRtlDmy } from './contractGenerator';

export interface CancellationFormData {
  unitNo: string;
  clientNameEn: string;
  clientNameAr: string;
  nationalIdOrPassport: string;
  phone: string;
  nationality: string;
  cancellationDate: string;
  reservationDate: string;
  depositAmountEGP: number;
  reasonForCancellation: string;
  bankName: string;
  bankBranch: string;
  accountHolderName: string;
  ibanNumber: string;
  swiftCode: string;
  deductionPolicyPercent: number;
}

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const fmtMoney = (n: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(n || 0));

export function buildCancellationFormHtml(
  unit: UnitDetails,
  data: CancellationFormData,
  origin: string,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';

  const clientNameEn = data.clientNameEn.trim() || '________________________________________';
  const clientNameAr = data.clientNameAr.trim() || '________________________________________';
  const idNumber = data.nationalIdOrPassport.trim() || '__________________________';
  const phone = data.phone.trim() || '____________________';
  const dateStr = data.cancellationDate.trim() || new Date().toLocaleDateString('en-GB');
  const resDateStr = data.reservationDate.trim() || '____ / ____ / 2026';
  const depositEGP = data.depositAmountEGP || 100000;
  const deductionPct = data.deductionPolicyPercent || 0;
  const netRefundEGP = Math.round(depositEGP * (1 - deductionPct / 100));

  const refCode = `CAN-${unit.unitNo}-${new Date().getFullYear()}`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Reservation Cancellation Form — Unit ${esc(unit.unitNo)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" />
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    color: #09090b;
    font-size: 11.5px;
    line-height: 1.4;
  }
  ${buildBrandHeaderFooterCss()}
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
  .bilingual-tbl {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 2.2mm;
    border: 1px solid #d4d4d8;
    background: #ffffff;
  }
  .bilingual-tbl th {
    background: #f1f5f9;
    padding: 1.2mm 3mm;
    font-size: 10px;
    font-weight: 700;
    color: #1e3a8a;
    border-bottom: 1.2px solid #cbd5e1;
  }
  .bilingual-tbl td {
    padding: 1.3mm 3mm;
    font-size: 10px;
    border-bottom: 1px solid #e2e8f0;
    vertical-align: middle;
  }
  .bilingual-tbl tr:last-child td {
    border-bottom: none;
  }
  .bilingual-tbl .col-en {
    width: 50%;
    text-align: left;
    direction: ltr;
    border-right: 1px solid #cbd5e1;
  }
  .bilingual-tbl .col-ar {
    width: 50%;
    text-align: right;
    direction: rtl;
    font-family: "IBM Plex Sans Arabic", Calibri, Arial, sans-serif;
  }
  .ar {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    direction: rtl;
  }
  .a4-page {
    width: 210mm;
    min-height: 297mm;
    margin: 0 auto;
    background: #ffffff;
    box-sizing: border-box;
    padding: ${isPaper ? '40mm 18mm 25mm 18mm' : '0 18mm 25mm 18mm'};
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
  }
  ${isPaper ? `
    * { color: #000000 !important; border-color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; }
    .masthead { border-bottom: 2px solid #000000 !important; }
    .masthead h1, .masthead .ar-title { color: #000000 !important; }
    .bilingual-tbl { border: 1px solid #000000 !important; }
    .bilingual-tbl th { background: transparent !important; color: #000000 !important; border-bottom: 1.2px solid #000000 !important; }
    .bilingual-tbl td { border-bottom: 1px solid #000000 !important; }
    .bilingual-tbl .col-en { border-right: 1px solid #000000 !important; }
    .f-val { color: #000000 !important; }
    .sec-title { color: #000000 !important; border-bottom: 1px solid #000000 !important; }
    .box-sec { border: 1px solid #000000 !important; background: transparent !important; }
  ` : ''}
  .masthead {
    border-bottom: 2px solid #233d72;
    padding-bottom: 3mm;
    margin-bottom: 4mm;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
  }
  .masthead h1 {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    color: #1e3a8a;
    font-family: 'Times New Roman', Times, serif;
    letter-spacing: 0.02em;
  }
  .masthead .ar-title {
    font-size: 16px;
    font-weight: 700;
    color: #1e3a8a;
  }
  .meta-strip {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: #52525b;
    margin-top: 2px;
  }
  .box-sec {
    border: 1px solid #d4d4d8;
    border-radius: 6px;
    padding: 3mm 4mm;
    margin-bottom: 3.5mm;
    background: #fafafa;
  }
  .sec-title {
    font-size: 11.5px;
    font-weight: 700;
    color: #1e3a8a;
    display: flex;
    justify-content: space-between;
    border-bottom: 1px solid #e4e4e7;
    padding-bottom: 1.5mm;
    margin-bottom: 2.5mm;
  }
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2mm 6mm;
  }
  .grid-3 {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 2mm 5mm;
  }
  .f-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11px;
  }
  .f-lbl {
    color: #52525b;
    font-weight: 600;
  }
  .f-val {
    color: #09090b;
    font-weight: 700;
  }
  .terms-text {
    font-size: 10.5px;
    line-height: 1.45;
    color: #3f3f46;
    margin: 2mm 0;
  }
  .sig-block {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 6mm;
    margin-top: 4mm;
    border-top: 1px solid #d4d4d8;
    padding-top: 3mm;
  }
  .sig-box {
    text-align: center;
  }
  .sig-line {
    border-bottom: 1px dashed #71717a;
    height: 14mm;
    margin-bottom: 2mm;
  }
  .sig-lbl {
    font-size: 10px;
    font-weight: 700;
    color: #18181b;
  }
  .sig-ar {
    font-size: 9.5px;
    color: #52525b;
  }
</style>
</head>
<body>
  <div class="a4-page">
    <div>
      ${!isPaper ? `<div class="lh-top">${renderBrandHeaderInnerHtml(origin)}</div>` : ''}

      <div class="masthead">
        <div>
          <h1>Reservation Cancellation Form</h1>
          <div class="meta-strip">
            <span>Project: <b>Veranda Sahl Hasheesh</b></span>
            <span>Ref: <b>${esc(refCode)}</b></span>
          </div>
        </div>
        <div style="text-align: right;">
          <div class="ar-title ar">نموذج إلغاء حجز وحدة</div>
          <div class="meta-strip" style="justify-content: flex-end; gap: 8px;">
            <span>التاريخ: <b>${esc(dateStr)}</b></span>
          </div>
        </div>
      </div>

      <!-- 1. Reserved Unit Details (Bilingual 2-Column Table) -->
      <table class="bilingual-tbl">
        <thead>
          <tr>
            <th class="col-en">1. Reserved Unit Details</th>
            <th class="col-ar">١. بيانات الوحدة المحجوزة</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="col-en"><span class="f-lbl">Unit Code:</span> <b class="f-val">${esc(unit.unitNo)}</b></td>
            <td class="col-ar"><span class="f-lbl">كود الوحدة:</span> <b class="f-val">${esc(unit.unitNo)}</b></td>
          </tr>
          <tr>
            <td class="col-en"><span class="f-lbl">Unit Type &amp; Model:</span> <b class="f-val">${esc(unit.unitType)}</b></td>
            <td class="col-ar"><span class="f-lbl">النموذج ونوع الوحدة:</span> <b class="f-val">${esc(unit.unitType)}</b></td>
          </tr>
          <tr>
            <td class="col-en"><span class="f-lbl">Floor Level:</span> <b class="f-val">${esc(unit.floor)}</b></td>
            <td class="col-ar"><span class="f-lbl">الدور:</span> <b class="f-val">${esc(unit.floor)}</b></td>
          </tr>
          <tr>
            <td class="col-en"><span class="f-lbl">Gross BUA:</span> <b class="f-val">${unit.builtUpAreaSqm} m²</b></td>
            <td class="col-ar"><span class="f-lbl">المساحة الإجمالية (م²):</span> <b class="f-val">${unit.builtUpAreaSqm} م²</b></td>
          </tr>
          <tr>
            <td class="col-en"><span class="f-lbl">Total Contract Price:</span> <b class="f-val">${fmtMoney(unit.finalPriceEGP)} EGP</b></td>
            <td class="col-ar"><span class="f-lbl">إجمالي القيمة التعاقدية:</span> <b class="f-val">${fmtMoney(unit.finalPriceEGP)} ج.م</b></td>
          </tr>
          <tr>
            <td class="col-en"><span class="f-lbl">Reservation Date:</span> <b class="f-val">${esc(resDateStr)}</b></td>
            <td class="col-ar"><span class="f-lbl">تاريخ الحجز:</span> <b class="f-val">${esc(resDateStr)}</b></td>
          </tr>
        </tbody>
      </table>

      <!-- 2. Buyer Details (Bilingual 2-Column Table) -->
      <table class="bilingual-tbl">
        <thead>
          <tr>
            <th class="col-en">2. Buyer Details</th>
            <th class="col-ar">٢. بيانات المشتري (الحاجز)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="col-en"><span class="f-lbl">Full Name:</span> <b class="f-val">${esc(clientNameEn)}</b></td>
            <td class="col-ar"><span class="f-lbl">الاسم بالكامل:</span> <b class="f-val">${esc(clientNameAr)}</b></td>
          </tr>
          <tr>
            <td class="col-en"><span class="f-lbl">National ID / Passport:</span> <b class="f-val">${esc(idNumber)}</b></td>
            <td class="col-ar"><span class="f-lbl">الرقم القومي / جواز السفر:</span> <b class="f-val">${esc(idNumber)}</b></td>
          </tr>
          <tr>
            <td class="col-en"><span class="f-lbl">Mobile / Contact Phone:</span> <b class="f-val">${esc(phone)}</b></td>
            <td class="col-ar"><span class="f-lbl">رقم الهاتف للتواصل:</span> <b class="f-val">${esc(phone)}</b></td>
          </tr>
          <tr>
            <td class="col-en"><span class="f-lbl">Nationality:</span> <b class="f-val">${esc(data.nationality || "Egyptian")}</b></td>
            <td class="col-ar"><span class="f-lbl">الجنسية:</span> <b class="f-val">${esc(data.nationality || "مصري")}</b></td>
          </tr>
        </tbody>
      </table>

      <!-- Cancellation & Refund Coordinates -->
      <div class="box-sec">
        <div class="sec-title">
          <span>3. Reservation Deposit &amp; Refund Details</span>
          <span class="ar">٣. بيانات مقدم الحجز واسترداد المبلغ</span>
        </div>
        <div class="grid-3" style="margin-bottom: 2mm;">
          <div class="f-row"><span class="f-lbl">Deposit Paid / المسدد:</span><span class="f-val" style="color: #2563eb;">${fmtMoney(depositEGP)} EGP</span></div>
          <div class="f-row"><span class="f-lbl">Admin Fee / المصروفات الإدارية:</span><span class="f-val">${deductionPct}%</span></div>
          <div class="f-row"><span class="f-lbl">Net Refund / صافي المسترد:</span><span class="f-val" style="color: #059669;">${fmtMoney(netRefundEGP)} EGP</span></div>
        </div>
        <div class="grid-2" style="border-top: 1px dashed #e4e4e7; padding-top: 2mm;">
          <div class="f-row"><span class="f-lbl">Client Bank / اسم البنك:</span><span class="f-val">${esc(data.bankName || '____________________')}</span></div>
          <div class="f-row"><span class="f-lbl">Branch / الفرع:</span><span class="f-val">${esc(data.bankBranch || '____________________')}</span></div>
          <div class="f-row"><span class="f-lbl">Account Holder / اسم صاحب الحساب:</span><span class="f-val">${esc(data.accountHolderName || clientNameEn)}</span></div>
          <div class="f-row"><span class="f-lbl">IBAN / الآيبان البنكي:</span><span class="f-val" style="font-family: monospace;">${esc(data.ibanNumber || '____________________')}</span></div>
        </div>
      </div>

      <!-- Legal Declaration -->
      <div class="box-sec" style="background: #ffffff;">
        <div class="sec-title">
          <span>4. Legal Declaration &amp; Release</span>
          <span class="ar">٤. الإقرار القانوني وإبراء الذمة</span>
        </div>
        <div class="terms-text" dir="ltr">
          I, the undersigned buyer, hereby formally request the cancellation of the unit reservation referenced above. Upon receipt of the net refund into the declared bank account, I release Al Selena Hotels and Development L.L.C. from all claims, rights, or commitments related to Unit ${esc(unit.unitNo)} in Veranda Sahl Hasheesh, and acknowledge that the unit shall return to active inventory.
        </div>
        <div class="terms-text ar" dir="rtl">
          أقر أنا الموقع أدناه برغبتي الصريحة والنهائية في إلغاء حجز الوحدة المذكورة أعلاه. وبمجرد استلام مبلغ صافي المسترد على الحساب البنكي الموضح، أقر بإبراء ذمة شركة السيلينا للفنادق والتطوير العقاري ذ.م.م إبراءً شاملاً ومانعاً من أي مطالبات أو حقوق متعلقة بالوحدة رقم (${esc(unit.unitNo)}) بمشروع فيراندا سهل حشيش، وتصبح الوحدة متاحة للبيع في المخزون العام للشركة.
        </div>
      </div>

      <!-- Signatures -->
      <div class="sig-block">
        <div class="sig-box">
          <div class="sig-line"></div>
          <div class="sig-lbl">Buyer / المشتري</div>
          <div class="sig-ar ar">توقيع العميل بالإلغاء</div>
        </div>
        <div class="sig-box">
          <div class="sig-line"></div>
          <div class="sig-lbl">Sales Director / مدير المبيعات</div>
          <div class="sig-ar ar">اعتماد إدارة المبيعات</div>
        </div>
        <div class="sig-box">
          <div class="sig-line"></div>
          <div class="sig-lbl">Finance Department / الإدارة المالية</div>
          <div class="sig-ar ar">مراجعة وصرف الإدارة المالية</div>
        </div>
      </div>
    </div>

    <div class="lh-foot" style="margin-top: 3mm;">
      ${renderBrandFooterLineHtml(
        `Selena Development · Veranda Sahl Hasheesh · Reservation Cancellation Form · Unit ${esc(unit.unitNo)} · Page 1 of 1`,
        `سيلينا للتطوير العقاري · فيراندا سهل حشيش · نموذج إلغاء حجز وحدة · الوحدة ${esc(unit.unitNo)} · صفحة 1 من 1`
      )}
    </div>
  </div>
</body>
</html>`;
}

export async function buildCancellationFormPdfBlob(
  unit: UnitDetails,
  data: CancellationFormData,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const html = buildCancellationFormHtml(unit, data, origin, mode);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '210mm';
  iframe.style.height = '297mm';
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
    if (!idoc) throw new Error('Could not initialize Cancellation Form PDF renderer.');

    const pageEl = idoc.querySelector('.a4-page') as HTMLElement;
    if (!pageEl) throw new Error('Cancellation Form root page element not found.');

    const canvas = await html2canvas(pageEl, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
    });

    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);

    const blob = pdf.output('blob');
    const filename = `Cancellation_Form_${unit.unitNo}.pdf`;
    return { blob, filename };
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}
