import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';
import { triggerBlobDownload } from './pdfGenerator';

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function buildBankAccountsHtml(
  origin: string = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): string {
  const isPaper = mode !== 'pdf';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Official Corporate Bank Accounts &amp; Wire Coordinates</title>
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
    font-size: 10.5px;
    line-height: 1.35;
  }
  ${buildBrandHeaderFooterCss()}
  .ar {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, sans-serif;
    direction: rtl;
  }
  .a4-page {
    --lh-bleed-left: 18mm;
    width: 210mm;
    min-height: 297mm;
    height: 297mm;
    margin: 0 auto;
    background: #ffffff;
    box-sizing: border-box;
    padding: ${isPaper ? '40mm 18mm 12mm 18mm' : '0 18mm 10mm 18mm'};
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
  }
  ${isPaper ? `
    * { color: #000000 !important; border-color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; }
    .badge { border: 1px solid #000000 !important; color: #000000 !important; background: transparent !important; }
    .doc-hdr { border-bottom: 2px solid #000000 !important; }
    .doc-hdr h1, .doc-hdr .ar-title { color: #000000 !important; }
    .bank-card { border: 1.2px solid #000000 !important; background: #ffffff !important; }
    .bank-title-row { border-bottom: 1px solid #000000 !important; }
    .bank-title-row h3 { color: #000000 !important; }
    .acc-cell { border: 1px solid #000000 !important; background: #ffffff !important; }
    .acc-curr { color: #000000 !important; }
    .acc-lbl { color: #333333 !important; }
    .acc-val { color: #000000 !important; }
    .inst-box { border: 1px dashed #000000 !important; background: #ffffff !important; color: #000000 !important; }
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
  .doc-hdr {
    border-bottom: 2px solid #233d72;
    padding-bottom: 2.5mm;
    margin-bottom: 3.5mm;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
  }
  .doc-hdr h1 {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    color: #1e3a8a;
    font-family: 'Times New Roman', Times, serif;
    letter-spacing: 0.02em;
  }
  .doc-hdr .ar-title {
    font-size: 14px;
    font-weight: 700;
    color: #1e3a8a;
  }
  .sub-strip {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    color: #52525b;
    margin-top: 1.2mm;
  }
  .bank-card {
    border: 1.2px solid #cbd5e1;
    border-radius: 6px;
    padding: 2.8mm 3.5mm;
    margin-bottom: 3mm;
    background: #f8fafc;
  }
  .bank-card.escrow {
    border: 1.2px solid #cbd5e1;
    background: #f8fafc;
  }
  .bank-card.cib {
    border: 1.2px solid #cbd5e1;
    background: #f8fafc;
  }
  .bank-title-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 1.6mm;
    margin-bottom: 2mm;
    gap: 8px;
  }
  .bank-title-row h3 {
    margin: 0;
    font-size: 11.5px;
    font-weight: 700;
    color: #0f172a;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-size: 7.5px;
    font-weight: 700;
    text-transform: uppercase;
    padding: 1.5mm 3.2mm;
    border-radius: 4px;
    letter-spacing: 0.04em;
    line-height: 1;
    white-space: nowrap;
    box-sizing: border-box;
    flex-shrink: 0;
  }
  .badge-escrow {
    background: #ecfdf5;
    color: #166534;
    border: 1px solid #86efac;
  }
  .badge-op {
    background: #eff6ff;
    color: #1e40af;
    border: 1px solid #93c5fd;
  }
  .grid-accounts {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 2mm 3mm;
  }
  .acc-cell {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
    padding: 2mm 2.8mm;
  }
  .acc-curr {
    font-size: 9.5px;
    font-weight: 700;
    color: #1e40af;
    display: flex;
    justify-content: space-between;
    margin-bottom: 1mm;
  }
  .acc-lbl {
    font-size: 8.5px;
    color: #64748b;
    text-transform: uppercase;
    font-weight: 600;
  }
  .acc-val {
    font-family: 'Courier New', Courier, monospace;
    font-size: 10px;
    font-weight: 700;
    color: #0f172a;
    word-break: break-all;
  }
  .inst-box {
    border: 1px dashed #94a3b8;
    background: #ffffff;
    border-radius: 5px;
    padding: 2.5mm 3.5mm;
    margin-top: 2.5mm;
    font-size: 9.5px;
    color: #334155;
    line-height: 1.4;
  }
</style>
</head>
<body>
  <div class="a4-page">
    <div>
      ${!isPaper ? `<div class="lh-top">${renderBrandHeaderInnerHtml(origin)}</div>` : ''}

      <div class="doc-hdr">
        <div>
          <h1>Corporate Bank Accounts &amp; Wire Coordinates</h1>
          <div class="sub-strip">
            <span>Al Selena Hotels &amp; Development L.L.C. · Veranda Sahl Hasheesh</span>
          </div>
        </div>
        <div style="text-align: right;">
          <div class="ar-title ar">الحسابات البنكية الرسمية وبيانات التحويل</div>
          <div class="sub-strip" style="justify-content: flex-end;">
            <span class="ar">السيلينا للفنادق والتطوير ذ.م.م. · فيراندا سهل حشيش</span>
          </div>
        </div>
      </div>

      <!-- Bank 1: Kuwait Finance House (Escrow Account) -->
      <div class="bank-card escrow">
        <div class="bank-title-row">
          <div>
            <h3>Kuwait Finance House Bank — Hurghada Branch</h3>
            <div style="font-size: 9px; color: #166534;" class="ar">بنك بيت التمويل الكويتي — فرع الغردقة (الحساب المودع/المجمد للمشروع)</div>
          </div>
          <span class="badge badge-escrow">Primary Official Project Escrow Account</span>
        </div>

        <div style="font-size: 9px; color: #166534; margin-bottom: 2mm; display: flex; justify-content: space-between;">
          <span>Beneficiary: <b>Escrow – Veranda Sahl Hashesh</b></span>
          <span>Swift Code: <b style="font-family: monospace;">DEIBEGCXXXX</b></span>
        </div>

        <div class="grid-accounts">
          <div class="acc-cell">
            <div class="acc-curr"><span>Egyptian Pounds (EGP)</span></div>
            <div class="acc-lbl">Account Number</div>
            <div class="acc-val">0085-171273-001</div>
            <div class="acc-lbl" style="margin-top: 1mm;">IBAN</div>
            <div class="acc-val">EG66 0020 0085 0000 0085 1712 7300 1</div>
          </div>

          <div class="acc-cell">
            <div class="acc-curr"><span>US Dollars (USD)</span></div>
            <div class="acc-lbl">Account Number</div>
            <div class="acc-val">0085-171273-002</div>
            <div class="acc-lbl" style="margin-top: 1mm;">IBAN</div>
            <div class="acc-val">EG39 0020 0085 0000 0085 1712 7300 2</div>
          </div>

          <div class="acc-cell">
            <div class="acc-curr"><span>Euro (EUR)</span></div>
            <div class="acc-lbl">Account Number</div>
            <div class="acc-val">0085-171273-003</div>
            <div class="acc-lbl" style="margin-top: 1mm;">IBAN</div>
            <div class="acc-val">EG12 0020 0085 0000 0085 1712 7300 3</div>
          </div>

          <div class="acc-cell">
            <div class="acc-curr"><span>British Pounds (GBP)</span></div>
            <div class="acc-lbl">Account Number</div>
            <div class="acc-val">0085-171273-004</div>
            <div class="acc-lbl" style="margin-top: 1mm;">IBAN</div>
            <div class="acc-val">EG82 0020 0085 0000 0085 1712 7300 4</div>
          </div>
        </div>
      </div>

      <!-- Bank 2: Commercial International Bank (CIB) Egypt -->
      <div class="bank-card">
        <div class="bank-title-row">
          <div>
            <h3>Commercial International Bank (CIB) — Sunrise Branch, Hurghada</h3>
            <div style="font-size: 9px; color: #475569;" class="ar">البنك التجاري الدولي (مصر) — فرع صن رايز، الغردقة</div>
          </div>
          <span class="badge badge-op">Developer Corporate Operational Account</span>
        </div>

        <div style="font-size: 9px; color: #64748b; margin-bottom: 2mm; display: flex; justify-content: space-between;">
          <span>Beneficiary: <b>Al Selena Hotels &amp; Development L.L.C.</b></span>
          <span>Swift: <b style="font-family: monospace; color: #0f172a;">CIBEEGCX104</b> · Branch: <b>Sunrise Branch – Hurghada</b></span>
        </div>

        <div class="grid-accounts">
          <div class="acc-cell">
            <div class="acc-curr"><span>Egyptian Pounds (EGP)</span></div>
            <div class="acc-lbl">Account Number</div>
            <div class="acc-val">100062730228</div>
            <div class="acc-lbl" style="margin-top: 1mm;">IBAN</div>
            <div class="acc-val">EG51 0010 0104 0000 0100 0627 3022 8</div>
          </div>

          <div class="acc-cell">
            <div class="acc-curr"><span>US Dollars (USD)</span></div>
            <div class="acc-lbl">Account Number</div>
            <div class="acc-val">100062730263</div>
            <div class="acc-lbl" style="margin-top: 1mm;">IBAN</div>
            <div class="acc-val">EG76 0010 0104 0000 0100 0627 3026 3</div>
          </div>

          <div class="acc-cell">
            <div class="acc-curr"><span>Euro (EUR)</span></div>
            <div class="acc-lbl">Account Number</div>
            <div class="acc-val">100062730336</div>
            <div class="acc-lbl" style="margin-top: 1mm;">IBAN</div>
            <div class="acc-val">EG45 0010 0104 0000 0100 0627 3033 6</div>
          </div>

          <div class="acc-cell">
            <div class="acc-curr"><span>British Pounds (GBP)</span></div>
            <div class="acc-lbl">Account Number</div>
            <div class="acc-val">100062730298</div>
            <div class="acc-lbl" style="margin-top: 1mm;">IBAN</div>
            <div class="acc-val">EG04 0010 0104 0000 0100 0627 3029 8</div>
          </div>
        </div>
      </div>

      <!-- Mandatory Wire Transfer Instructions -->
      <div class="inst-box">
        <table style="width: 100%; border-collapse: collapse; font-size: 8px; line-height: 1.35;">
          <thead>
            <tr>
              <th style="width: 50%; text-align: left; padding: 0 3mm 1mm 0; border-bottom: 0.5px solid #cbd5e1; font-size: 8.5px; text-transform: uppercase; color: #0f172a;">
                Important Wire Transfer Instructions:
              </th>
              <th class="ar" dir="rtl" style="width: 50%; text-align: right; padding: 0 0 1mm 3mm; border-bottom: 0.5px solid #cbd5e1; font-size: 9px; color: #0f172a;">
                تعليمات التحويل البنكي الهامة:
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td dir="ltr" style="vertical-align: top; padding: 1.5mm 3mm 1mm 0; text-align: left;">
                1. Always specify the <b>Unit Number</b> and <b>Full Buyer Name</b> in the wire transfer reference / description.
              </td>
              <td class="ar" dir="rtl" style="vertical-align: top; padding: 1.5mm 0 1mm 3mm; text-align: right;">
                ١. يجب ذكر <b>رقم الوحدة واسم المشتري بالكامل</b> في خانة الغرض من التحويل البنكي.
              </td>
            </tr>
            <tr>
              <td dir="ltr" style="vertical-align: top; padding: 1mm 3mm 1mm 0; text-align: left;">
                2. Remit all wire fees (OUR charge mode) so the net contract amount is received in full.
              </td>
              <td class="ar" dir="rtl" style="vertical-align: top; padding: 1mm 0 1mm 3mm; text-align: right;">
                ٢. يتحمل العميل كافة مصاريف التحويل البنكي لضمان وصول القيمة التعاقدية كاملة.
              </td>
            </tr>
            <tr>
              <td dir="ltr" style="vertical-align: top; padding: 1mm 3mm 0 0; text-align: left;">
                3. Send the swift confirmation / receipt to: <b>accounting@selena-development.com</b>.
              </td>
              <td class="ar" dir="rtl" style="vertical-align: top; padding: 1mm 0 0 3mm; text-align: right;">
                ٣. يتم إرسال إشعار السويفت أو التحويل عبر البريد: <b>accounting@selena-development.com</b>.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="lh-foot" style="margin-top: 2.5mm;">
      ${renderBrandFooterLineHtml('Selena Development · Veranda Sahl Hasheesh · Official Bank Accounts · Page 1 of 1')}
    </div>
  </div>
</body>
</html>`;
}

export async function buildBankAccountsPdfBlob(
  origin: string = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const html = buildBankAccountsHtml(origin, mode);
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
    if (!idoc) throw new Error('Could not initialize Bank Accounts PDF renderer.');

    if (idoc.fonts && typeof idoc.fonts.ready?.then === 'function') {
      await Promise.race([
        idoc.fonts.ready,
        new Promise<void>((r) => setTimeout(r, 2000)),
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
    await new Promise((r) => setTimeout(r, 80));

    const pageEl = idoc.querySelector<HTMLElement>('.a4-page');
    if (!pageEl) throw new Error('Missing Bank Accounts page container.');
    pageEl.style.boxShadow = 'none';
    pageEl.style.margin = '0';

    const canvas = await html2canvas(pageEl, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    });
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    doc.addImage(
      canvas.toDataURL('image/jpeg', 0.94),
      'JPEG',
      0,
      0,
      210,
      297,
      undefined,
      'FAST'
    );

    const filename = `Selena_Development_Official_Bank_Accounts${mode === 'paper' ? ' - Plain' : ' - Branded'}.pdf`;
    return { blob: doc.output('blob'), filename };
  } finally {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }
}

export async function downloadBankAccountsVectorPdf(
  origin: string = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): Promise<string> {
  const { blob, filename } = await buildBankAccountsPdfBlob(origin, mode);
  triggerBlobDownload(blob, filename);
  return filename;
}
