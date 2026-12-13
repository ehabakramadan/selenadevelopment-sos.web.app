import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { UnitDetails } from '../types/proposal';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';
import { toRtlDmy } from './contractGenerator';

export type ReceiptLanguage = 'en' | 'ar';

export interface ContractReceiptData {
  lang: ReceiptLanguage;
  buyerNameEn: string;
  buyerNameAr: string;
  idType: 'National ID' | 'Passport';
  idNumber: string;
  receiptDate: string;
  contractDate: string;
  handedOverBy: string;
}

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function buildContractReceiptHtml(
  unit: UnitDetails,
  data: ContractReceiptData,
  origin: string,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';
  const isAr = data.lang === 'ar';

  const buyerDisplayEn =
    data.buyerNameEn.trim() ||
    data.buyerNameAr.trim() ||
    '________________________________________';
  const buyerDisplayAr =
    data.buyerNameAr.trim() ||
    data.buyerNameEn.trim() ||
    '________________________________________';
  const idDisplay = data.idNumber.trim() || '__________________________';
  const dateDisplayEn = data.receiptDate.trim() || '____ / ____ / 2026';
  const dateDisplayAr = data.receiptDate.trim()
    ? toRtlDmy(data.receiptDate.trim())
    : '2026 / ____ / ____';
  const contractDateEn = data.contractDate.trim() || unit.formattedContractDate || '____ / ____ / 2026';
  const contractDateAr = data.contractDate.trim()
    ? toRtlDmy(data.contractDate.trim())
    : toRtlDmy(unit.formattedContractDate || '') || '2026 / ____ / ____';

  const idTypeEn =
    data.idType === 'Passport' ? 'Passport No.' : 'National ID No.';
  const idTypeAr =
    data.idType === 'Passport' ? 'جواز سفر رقم' : 'بطاقة رقم قومي';

  const areaEn = `${unit.builtUpAreaSqm} m² Gross BUA${
    unit.roofAreaSqm > 0
      ? ` + ${unit.roofAreaSqm} m² Roof`
      : unit.gardenAreaSqm > 0
      ? ` + ${unit.gardenAreaSqm} m² Garden`
      : ''
  }`;
  const areaAr = `${unit.builtUpAreaSqm} م² مساحة بنائية${
    unit.roofAreaSqm > 0
      ? ` + ${unit.roofAreaSqm} م² روف`
      : unit.gardenAreaSqm > 0
      ? ` + ${unit.gardenAreaSqm} م² حديقة`
      : ''
  }`;

  const refCode = `CHR-${unit.unitNo}-${isAr ? 'AR' : 'EN'}`;

  const checkSvg = `<svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="2 6.5 4.8 9.2 10 3"/></svg>`;

  const bodyHtml = isAr
    ? `
      <div class="masthead" dir="rtl">
        <div>
          <div class="eyebrow">إدارة العقود والعمليات البيعية · إثبات تسليم رسمي</div>
          <h1>إقرار استلام أصل عقد بيع وحدة عقارية</h1>
          <div class="sub"><b>منتجع فيراندا سهل حشيش</b> · شركة السيلينا للفنادق والتطوير العقاري (ذ.م.م)</div>
        </div>
        <div class="masthead-side" dir="ltr">
          <div class="doc-pill">${esc(refCode)}</div>
          <div class="u-sub">Date: ${esc(data.receiptDate.trim() || '____/____/2026')}</div>
        </div>
      </div>

      <div class="kpi-strip" dir="rtl">
        <div class="kpi-card accent">
          <div class="k-lbl">كود الوحدة</div>
          <div class="k-val ltr-span" dir="ltr">${esc(unit.unitNo)}</div>
          <div class="k-sub">منتجع فيراندا سهل حشيش</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">المبنى والدور</div>
          <div class="k-val">${esc(unit.buildingCode || unit.building)}</div>
          <div class="k-sub">${esc(unit.floor || '—')}</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">نموذج ومساحة الوحدة</div>
          <div class="k-val">${esc(unit.unitType)}</div>
          <div class="k-sub">${esc(areaAr)}</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">تاريخ تحرير العقد</div>
          <div class="k-val ltr-span" dir="ltr">${esc(contractDateAr)}</div>
          <div class="k-sub">عقد بيع ابتدائي مبرم</div>
        </div>
      </div>

      <div class="sec-head" dir="rtl">
        <span class="s-title">أولاً: بيانات المشتري / المستلم</span>
        <span class="s-tag">بيانات التحقق من الهوية</span>
      </div>
      <table class="info-tbl" dir="rtl">
        <colgroup>
          <col style="width: 21%" />
          <col style="width: 29%" />
          <col style="width: 21%" />
          <col style="width: 29%" />
        </colgroup>
        <tbody>
          <tr>
            <th>اسم المشتري / المستلم</th>
            <td colspan="3" style="font-weight:700;font-size:12.5px">${esc(buyerDisplayAr)}</td>
          </tr>
          <tr>
            <th>نوع إثبات الشخصية</th>
            <td>${esc(idTypeAr)}</td>
            <th>رقم الوثيقة / الهوية</th>
            <td style="font-weight:700;white-space:nowrap"><span class="ltr-span" dir="ltr">${esc(idDisplay)}</span></td>
          </tr>
          <tr>
            <th>تاريخ الاستلام الفعلي</th>
            <td style="white-space:nowrap"><span class="ltr-span" dir="ltr">${esc(dateDisplayAr)}</span></td>
            <th>مسؤول التسليم بالشركة</th>
            <td>${esc(data.handedOverBy.trim() || 'إدارة العمليات البيعية والعقود')}</td>
          </tr>
        </tbody>
      </table>

      <div class="sec-head" dir="rtl">
        <span class="s-title">ثانياً: بيان المستندات الأصلية المُسلَّمة</span>
        <span class="s-tag">ملف التعاقد الكامل</span>
      </div>
      <table class="pkg-tbl" dir="rtl">
        <thead>
          <tr>
            <th style="width:8%;text-align:center">م</th>
            <th style="width:58%">بيان المستند المُسلَّم</th>
            <th style="width:20%">الصفة / النسخة</th>
            <th style="width:14%;text-align:center">حالة التسليم</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="idx-c">01</td>
            <td class="doc-c">أصل عقد البيع النهائي للوحدة رقم (<span class="ltr-span" dir="ltr">${esc(unit.unitNo)}</span>) موقعاً ومختوماً من الطرفين</td>
            <td>نسخة أصلية للعميل</td>
            <td style="text-align:center"><span class="chk-pill">${checkSvg} تم الاستلام</span></td>
          </tr>
          <tr>
            <td class="idx-c">02</td>
            <td class="doc-c">ملحق رقم (1) — المخطط الهندسي للوحدة والموقع العام بالمشروع</td>
            <td>ملحق أصلي موقع</td>
            <td style="text-align:center"><span class="chk-pill">${checkSvg} تم الاستلام</span></td>
          </tr>
          <tr>
            <td class="idx-c">03</td>
            <td class="doc-c">ملحق رقم (2) — الجدول المالي وتفاصيل الأقساط ومواعيد الاستحقاق</td>
            <td>ملحق أصلي موقع</td>
            <td style="text-align:center"><span class="chk-pill">${checkSvg} تم الاستلام</span></td>
          </tr>
          <tr>
            <td class="idx-c">04</td>
            <td class="doc-c">أحكام وضوابط الصيانة وإدارة منتجع فيراندا سهل حشيش المرفقة بالعقد</td>
            <td>معتمد ضمن العقد</td>
            <td style="text-align:center"><span class="chk-pill">${checkSvg} تم الاستلام</span></td>
          </tr>
        </tbody>
      </table>

      <div class="sec-head" dir="rtl">
        <span class="s-title">ثالثاً: صيغة الإقرار القانوني بالاستلام</span>
        <span class="s-tag">إقرار نهائي نافذ</span>
      </div>
      <div class="decl-card ar-card" dir="rtl">
        <p class="decl-p">
          أقر أنا الموقع أدناه / <b>${esc(buyerDisplayAr)}</b>، حامل ${esc(idTypeAr)}: <b class="ltr-span" dir="ltr">${esc(idDisplay)}</b>، وبكامل أهليتي القانونية المعتبرة شرعاً وقانوناً، بأنني قد تسلمت من <b>شركة السيلينا للفنادق والتطوير العقاري (ذ.م.م)</b> نسخة أصلية كاملة وموقعة من عقد بيع الوحدة العقارية رقم (<span class="ltr-span" dir="ltr"><b>${esc(unit.unitNo)}</b></span>) الكائنة بمنتجع <b>فيراندا سهل حشيش – الغردقة – البحر الأحمر</b>، وكافة ملاحقه ومرفقاته الهندسية والمالية المبيّنة أعلاه.
        </p>
        <p class="decl-p">
          كما أقر بأنني راجعت كافة بيانات العقد وملاحقه ووجدتها صحيحة ومطابقة تماماً لما تم الاتفاق عليه وبحالة سليمة صالحة للعمل بموجبها، ويُعد توقيعي أدناه بمثابة إيصال استلام رسمي ومبرئ لذمة الشركة من التزام تسليم نسخة العقد الأصلية الخاصة بالمشتري.
        </p>
      </div>

      <div class="sec-head" dir="rtl">
        <span class="s-title">رابعاً: التوقيعات والاعتماد الرسمي</span>
        <span class="s-tag">يحفظ بملف الوحدة</span>
      </div>
      <div class="sig-grid" dir="rtl">
        <div class="sig-box">
          <div class="sig-role-head">المقر بما فيه (المشتري / المستلم)</div>
          <div class="sig-field"><span>الاسم بالكامل:</span> <b>${esc(data.buyerNameAr.trim() || data.buyerNameEn.trim() || '__________________________')}</b></div>
          <div class="sig-field"><span>رقم الهوية / الجواز:</span> <b class="ltr-span" dir="ltr">${esc(data.idNumber.trim() || '______________________')}</b></div>
          <div class="sig-blank"></div>
          <div class="sig-line"></div>
          <div class="sig-foot">التوقيع الحي وتاريخ الاستلام: <span class="ltr-span" dir="ltr">${esc(dateDisplayAr)}</span></div>
        </div>
        <div class="sig-box">
          <div class="sig-role-head">مسؤول تسليم العقود (شركة السيلينا)</div>
          <div class="sig-field"><span>اسم الموظف المختص:</span> <b>${esc(data.handedOverBy.trim() || '__________________________')}</b></div>
          <div class="sig-field"><span>الإدارة:</span> <b>إدارة العمليات البيعية والعقود</b></div>
          <div class="sig-blank"></div>
          <div class="sig-line"></div>
          <div class="sig-foot">التوقيع وخاتم الإدارة · التاريخ: <span class="ltr-span" dir="ltr">${esc(dateDisplayAr)}</span></div>
        </div>
      </div>
    `
    : `
      <div class="masthead" dir="ltr">
        <div>
          <div class="eyebrow">Sales Operations &amp; Legal Custody · Official Handover Certificate</div>
          <h1>Contract Handover Receipt</h1>
          <div class="sub"><b>Veranda Sahl Hasheesh</b> · Al Selena Hotels &amp; Development L.L.C.</div>
        </div>
        <div class="masthead-side">
          <div class="doc-pill">${esc(refCode)}</div>
          <div class="u-sub">Issue Date: ${esc(dateDisplayEn)}</div>
        </div>
      </div>

      <div class="kpi-strip" dir="ltr">
        <div class="kpi-card accent">
          <div class="k-lbl">Unit Reference</div>
          <div class="k-val">${esc(unit.unitNo)}</div>
          <div class="k-sub">Veranda Sahl Hasheesh</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">Building &amp; Floor</div>
          <div class="k-val">${esc(unit.building)}</div>
          <div class="k-sub">${esc(unit.floor || 'Residences')}</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">Typology &amp; Area</div>
          <div class="k-val">${esc(unit.unitType)}</div>
          <div class="k-sub">${esc(areaEn)}</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl">Contract Date</div>
          <div class="k-val">${esc(contractDateEn)}</div>
          <div class="k-sub">Executed Sale Agreement</div>
        </div>
      </div>

      <div class="sec-head" dir="ltr">
        <span class="s-title">01. Buyer / Authorized Recipient Particulars</span>
        <span class="s-tag">Identity Verification</span>
      </div>
      <table class="info-tbl" dir="ltr">
        <colgroup>
          <col style="width: 20%" />
          <col style="width: 30%" />
          <col style="width: 20%" />
          <col style="width: 30%" />
        </colgroup>
        <tbody>
          <tr>
            <th>Buyer / Recipient Name</th>
            <td colspan="3" style="font-weight:700;font-size:12px">${esc(buyerDisplayEn)}</td>
          </tr>
          <tr>
            <th>Identification Type</th>
            <td>${esc(idTypeEn)}</td>
            <th>ID / Passport Number</th>
            <td style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:700;white-space:nowrap">${esc(idDisplay)}</td>
          </tr>
          <tr>
            <th>Date of Handover</th>
            <td style="white-space:nowrap">${esc(dateDisplayEn)}</td>
            <th>Handed Over By</th>
            <td>${esc(data.handedOverBy.trim() || 'Sales Operations & Contracts')}</td>
          </tr>
        </tbody>
      </table>

      <div class="sec-head" dir="ltr">
        <span class="s-title">02. Schedule of Delivered Original Documents</span>
        <span class="s-tag">Complete Executed Contract Package</span>
      </div>
      <table class="pkg-tbl" dir="ltr">
        <thead>
          <tr>
            <th style="width:7%;text-align:center">#</th>
            <th style="width:57%">Delivered Legal Instrument / Enclosure</th>
            <th style="width:20%">Format</th>
            <th style="width:16%;text-align:center">Custody Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="idx-c">01</td>
            <td class="doc-c">Counter-Signed Unit Sale Agreement for Unit <b>${esc(unit.unitNo)}</b></td>
            <td>Original Buyer Copy</td>
            <td style="text-align:center"><span class="chk-pill">${checkSvg} Received</span></td>
          </tr>
          <tr>
            <td class="idx-c">02</td>
            <td class="doc-c">Annex (1) — Certified Architectural Unit Layout &amp; Masterplan Location</td>
            <td>Signed Original Annex</td>
            <td style="text-align:center"><span class="chk-pill">${checkSvg} Received</span></td>
          </tr>
          <tr>
            <td class="idx-c">03</td>
            <td class="doc-c">Annex (2) — Executed Financial Payment Schedule &amp; Installment Terms</td>
            <td>Signed Original Annex</td>
            <td style="text-align:center"><span class="chk-pill">${checkSvg} Received</span></td>
          </tr>
          <tr>
            <td class="idx-c">04</td>
            <td class="doc-c">Resort Community Governance, Delivery &amp; Maintenance Covenants</td>
            <td>Bound in Agreement</td>
            <td style="text-align:center"><span class="chk-pill">${checkSvg} Received</span></td>
          </tr>
        </tbody>
      </table>

      <div class="sec-head" dir="ltr">
        <span class="s-title">03. Formal Acknowledgment of Receipt</span>
        <span class="s-tag">Binding Client Confirmation</span>
      </div>
      <div class="decl-card" dir="ltr">
        <p class="decl-p">
          I, the undersigned, <b>${esc(buyerDisplayEn)}</b>, holder of ${esc(idTypeEn)} <b>${esc(idDisplay)}</b>, acting in full legal capacity, hereby confirm and acknowledge that I have received in hand from <b>Al Selena Hotels &amp; Development L.L.C.</b> one (1) complete, counter-signed original copy of the Unit Sale Contract for Unit No. (<b>${esc(unit.unitNo)}</b>) at <b>Veranda Resort, Sahl Hasheesh — Red Sea, Egypt</b>, together with all architectural and financial annexes itemized above.
        </p>
        <p class="decl-p">
          I further confirm that I have inspected the delivered agreement and its annexes, verified all particulars therein to be accurate and in complete and good order, and execute this receipt as conclusive discharge of the Developer's obligation to deliver the Buyer's original contract copy.
        </p>
      </div>

      <div class="sec-head" dir="ltr">
        <span class="s-title">04. Execution &amp; Official Handover Signatures</span>
        <span class="s-tag">Retained in Unit Legal Dossier</span>
      </div>
      <div class="sig-grid" dir="ltr">
        <div class="sig-box">
          <div class="sig-role-head">Buyer / Authorized Recipient</div>
          <div class="sig-field"><span>Full Name:</span> <b>${esc(data.buyerNameEn.trim() || data.buyerNameAr.trim() || '__________________________')}</b></div>
          <div class="sig-field"><span>ID / Passport:</span> <b>${esc(data.idNumber.trim() || '______________________')}</b></div>
          <div class="sig-blank"></div>
          <div class="sig-line"></div>
          <div class="sig-foot">Recipient Signature · Date: ${esc(dateDisplayEn)}</div>
        </div>
        <div class="sig-box">
          <div class="sig-role-head">Selena Development — Contract Custody</div>
          <div class="sig-field"><span>Officer Name:</span> <b>${esc(data.handedOverBy.trim() || '__________________________')}</b></div>
          <div class="sig-field"><span>Department:</span> <b>Sales Operations &amp; Legal Control</b></div>
          <div class="sig-blank"></div>
          <div class="sig-line"></div>
          <div class="sig-foot">Authorized Signature &amp; Stamp · Date: ${esc(dateDisplayEn)}</div>
        </div>
      </div>
    `;

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${isAr ? 'إقرار استلام أصل عقد بيع وحدة' : 'Contract Handover Receipt'} — ${esc(unit.unitNo)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" />
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td, th { vertical-align: middle; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    font-family: ${isAr ? "'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif" : "Calibri, 'Carlito', Arial, Helvetica, sans-serif"};
    color: ${isPaper ? '#000000' : '#09090b'};
    font-size: 11px;
    line-height: 1.45;
  }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? `
    body, body * { color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; }
  ` : ''}
  .a4-page {
    --lh-bleed-left: ${isCustomer ? '38.1mm' : '20mm'};
    width: 210mm;
    height: 297mm;
    margin: 0 auto;
    padding: ${
      isCustomer
        ? '20mm 12.7mm 10.5mm 38.1mm'
        : isPaper
        ? '20mm 20mm 10.5mm 20mm'
        : '15mm 20mm 10.5mm 20mm'
    };
    background: #ffffff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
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
    padding-bottom: 2.2mm;
    border-bottom: 1.8px solid ${isPaper ? '#000000' : '#233d72'};
    margin-bottom: 3.5mm;
  }
  .eyebrow {
    font-size: ${isAr ? '8.5px' : '7.6px'};
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: ${isAr ? '0' : '0.15em'};
    color: ${isPaper ? '#000000' : '#1d4ed8'};
    margin-bottom: 2px;
  }
  .masthead h1 {
    font-family: ${isAr ? "'IBM Plex Sans Arabic', Calibri, sans-serif" : "'Times New Roman', Georgia, Times, serif"};
    font-size: 18px;
    font-weight: 700;
    margin: 0 0 2px 0;
    color: ${isPaper ? '#000000' : '#09090b'};
  }
  .masthead .sub {
    font-size: 10px;
    color: ${isPaper ? '#000000' : '#52525b'};
  }
  .masthead .sub b { color: ${isPaper ? '#000000' : '#1d4ed8'}; }
  .masthead-side { text-align: right; }
  .doc-pill {
    display: inline-flex;
    align-items: center;
    padding: 3px 10px;
    border-radius: 999px;
    background: ${isPaper ? '#f4f4f5' : '#eff6ff'};
    border: 1px solid ${isPaper ? '#a1a1aa' : '#bfdbfe'};
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#1d4ed8'};
  }
  .u-sub {
    font-size: 8.8px;
    color: ${isPaper ? '#000000' : '#71717a'};
    margin-top: 3px;
    font-weight: 600;
  }

  .kpi-strip {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 2.6mm;
    margin-bottom: 4mm;
  }
  .kpi-card {
    border: 1px solid #e4e4e7;
    background: ${isPaper ? '#fcfcfc' : '#fafafa'};
    border-radius: 5px;
    padding: 2mm 2.2mm;
    min-width: 0;
    overflow: hidden;
    text-align: right;
  }
  .kpi-card.accent {
    background: ${isPaper ? '#fcfcfc' : '#eff6ff'};
    border-color: ${isPaper ? '#d4d4d8' : '#bfdbfe'};
  }
  .k-lbl {
    font-size: ${isAr ? '8px' : '7.2px'};
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: ${isAr ? '0' : '0.07em'};
    color: ${isPaper ? '#000000' : '#71717a'};
    margin-bottom: 1.5px;
  }
  .kpi-card.accent .k-lbl { color: ${isPaper ? '#000000' : '#1d4ed8'}; }
  .k-val {
    font-size: ${isAr ? '10px' : '10.5px'};
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#09090b'};
    line-height: 1.25;
    word-break: break-word;
  }
  .k-sub {
    font-size: ${isAr ? '7.5px' : '7.5px'};
    color: ${isPaper ? '#000000' : '#71717a'};
    margin-top: 1px;
    line-height: 1.2;
    word-break: break-word;
  }

  .sec-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    border-bottom: 1.1px solid ${isPaper ? '#71717a' : '#cbd5e1'};
    padding-bottom: 0.9mm;
    margin: 3.4mm 0 2mm 0;
  }
  .sec-head .s-title {
    font-size: ${isAr ? '10px' : '8.6px'};
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: ${isAr ? '0' : '0.12em'};
    color: ${isPaper ? '#000000' : '#1d4ed8'};
  }
  .sec-head .s-tag {
    font-size: ${isAr ? '8.5px' : '7.8px'};
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#1d4ed8'};
  }

  table.info-tbl,
  table.pkg-tbl {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    border: 1px solid #e4e4e7;
    font-size: 10.4px;
  }
  table.info-tbl th,
  table.info-tbl td,
  table.pkg-tbl th,
  table.pkg-tbl td {
    border-bottom: 1px solid #e4e4e7;
    border-right: 1px solid #e4e4e7;
    padding: 5px 8px;
    word-break: break-word;
  }
  table.info-tbl th:last-child,
  table.info-tbl td:last-child,
  table.pkg-tbl th:last-child,
  table.pkg-tbl td:last-child { border-right: none; }
  table.info-tbl tbody tr:last-child th,
  table.info-tbl tbody tr:last-child td,
  table.pkg-tbl tbody tr:last-child td { border-bottom: none; }

  table.info-tbl th {
    background: #f4f4f5;
    color: #27272a;
    font-weight: 700;
    text-align: ${isAr ? 'right' : 'left'};
    font-size: 9.4px;
    white-space: nowrap;
  }
  table.info-tbl td {
    font-weight: 500;
    text-align: ${isAr ? 'right' : 'left'};
  }

  table.pkg-tbl thead th {
    background: ${isPaper ? '#f4f4f5' : '#eff6ff'};
    color: ${isPaper ? '#000000' : '#1d4ed8'};
    font-size: ${isAr ? '9.2px' : '8px'};
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: ${isAr ? '0' : '0.06em'};
    text-align: ${isAr ? 'right' : 'left'};
    border-bottom: 1px solid ${isPaper ? '#a1a1aa' : '#bfdbfe'};
    padding: 4.5px 8px;
  }
  table.pkg-tbl tbody td {
    text-align: ${isAr ? 'right' : 'left'};
  }
  table.pkg-tbl tbody tr:nth-child(even) td { background: #fafafa; }
  .idx-c {
    text-align: center !important;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-weight: 700;
    font-size: 9px;
    color: #71717a;
  }
  .doc-c { font-weight: 600; color: #18181b; }
  .chk-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 1.5px 7px;
    border-radius: 999px;
    background: ${isPaper ? '#f4f4f5' : '#ecfdf5'};
    border: 1px solid ${isPaper ? '#a1a1aa' : '#a7f3d0'};
    color: ${isPaper ? '#000000' : '#047857'};
    font-size: 8.6px;
    font-weight: 700;
  }

  ${isAr ? `
  .kpi-strip, .kpi-card, .k-lbl, .k-val, .k-sub,
  .info-tbl, .pkg-tbl, .sig-box, .decl-card {
    direction: rtl !important;
    text-align: right !important;
  }
  .info-tbl th, .info-tbl td, .pkg-tbl td {
    text-align: right !important;
  }
  .sig-box {
    text-align: right !important;
    direction: rtl !important;
  }
  .sig-role-head, .sig-field, .sig-foot {
    text-align: right !important;
    direction: rtl !important;
  }
  ` : ''}

  .decl-card {
    border: none;
    background: transparent;
    border-radius: 0;
    padding: 3mm 8mm;
  }
  .decl-card.ar-card {
    border: none;
  }
  .decl-p {
    margin: 0 0 2.6mm 0;
    font-size: ${isAr ? '11px' : '10.8px'};
    line-height: ${isAr ? '1.8' : '1.62'};
    text-align: center;
  }
  .decl-p:last-child { margin-bottom: 0; }
  .ltr-span {
    display: inline-block;
    direction: ltr;
    unicode-bidi: isolate;
  }

  .sig-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 5mm;
  }
  .sig-box {
    border: 1px solid #d4d4d8;
    background: #fafafa;
    border-radius: 6px;
    padding: 3.2mm 4.2mm;
    display: flex;
    flex-direction: column;
  }
  .sig-role-head {
    font-size: ${isAr ? '10.5px' : '9.5px'};
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: ${isAr ? '0' : '0.06em'};
    color: ${isPaper ? '#000000' : '#233d72'};
    border-bottom: 1px solid #e4e4e7;
    padding-bottom: 1.5mm;
    margin-bottom: 2mm;
  }
  .sig-field {
    font-size: 9.8px;
    color: #3f3f46;
    margin-bottom: 1mm;
  }
  .sig-field span { color: #71717a; }
  .sig-blank {
    min-height: 11mm;
  }
  .sig-line {
    border-bottom: 1.1px solid ${isPaper ? '#000000' : '#18181b'};
    margin-bottom: 1.5mm;
  }
  .sig-foot {
    font-size: 8.8px;
    font-weight: 600;
    color: #52525b;
  }

  .lh-foot {
    visibility: ${isPaper ? 'hidden' : 'visible'};
    padding-top: 1.5mm;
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
  <div class="a4-page">
    <div>
      <div class="lh-top" dir="ltr">
        ${renderBrandHeaderInnerHtml(origin)}
      </div>
      ${bodyHtml}
    </div>

    <div class="lh-foot" dir="ltr">
      ${renderBrandFooterLineHtml(
        `Selena Development · Veranda Sahl Hasheesh · Contract Handover Receipt · Unit ${esc(unit.unitNo)} · Page 1 of 1`,
        `سيلينا للتطوير العقاري · فيراندا سهل حشيش · إيصال استلام عقد بيع · الوحدة ${esc(unit.unitNo)} · صفحة 1 من 1`
      )}
    </div>
  </div>
</body>
</html>`;
}

export async function buildContractReceiptPdfBlob(
  unit: UnitDetails,
  data: ContractReceiptData,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const html = buildContractReceiptHtml(unit, data, origin, mode);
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
    if (!idoc) throw new Error('Could not initialize Contract Receipt PDF renderer.');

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
    if (!pageEl) throw new Error('Missing Contract Receipt page container.');
    pageEl.style.boxShadow = 'none';
    pageEl.style.margin = '0';

    const canvas = await html2canvas(pageEl, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    });
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    doc.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

    const langTag = data.lang === 'ar' ? 'AR' : 'EN';
    const suffix =
      mode === 'customer'
        ? ' - Customer Copy'
        : mode === 'paper'
        ? ' - Plain'
        : ' - Branded';
    const filename = `Contract_Handover_Receipt_${unit.unitNo}_${langTag}${suffix}.pdf`;
    return { blob: doc.output('blob'), filename };
  } finally {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }
}
