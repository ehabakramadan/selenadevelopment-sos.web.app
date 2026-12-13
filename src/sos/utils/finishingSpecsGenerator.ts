import { applyDemoBrandingHtml, isWhiteLabelDemoMode } from "../services/demoModeService";
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';
import { triggerBlobDownload } from './pdfGenerator';

export type FinishingSpecVariant = 'apartments' | 'villas';

export interface FinishingSpecItem {
  en: string;
  ar: string;
}

export interface FinishingSpecSection {
  number: number;
  titleEn: string;
  titleAr: string;
  items: FinishingSpecItem[];
}

export interface FinishingSpecHighlightCard {
  kicker: string;
  title: string;
  subtitle: string;
}

export interface FinishingSpecDocumentSpec {
  variant: FinishingSpecVariant;
  titleEn: string;
  titleAr: string;
  subtitleLine: string;
  subtitleAr: string;
  rightBadgeTop: string;
  rightBadgeSub: string;
  finishingStandardEn: string;
  scheduleMetaEn: string;
  labelEn: string;
  labelAr: string;
  shortBadgeEn: string;
  coverageNoteEn: string;
  coverageNoteAr: string;
  highlights: FinishingSpecHighlightCard[];
  sections: FinishingSpecSection[];
  noteEn: string;
}

export const FINISHING_SPECS_DATA: Record<
  FinishingSpecVariant,
  FinishingSpecDocumentSpec
> = {
  apartments: {
    variant: 'apartments',
    titleEn: 'Finishing Specifications',
    titleAr: 'مواصفات التشطيب',
    subtitleLine: 'Apartments & Penthouses · Turnkey Delivery Schedule',
    subtitleAr: 'جدول مواصفات تشطيب الشقق والبنتهاوس · تسليم كامل',
    rightBadgeTop: 'VERANDA PHASE 2',
    rightBadgeSub: 'Apartments & Penthouses',
    finishingStandardEn: 'Turnkey High-Luxury Coastal Delivery',
    scheduleMetaEn: 'Approved Engineering Schedule · Bilingual Contract Annex',
    labelEn: 'Veranda Apartments — Finishing Specifications',
    labelAr: 'مواصفات التشطيب — شقق وبنتهاوس فيراندا سهل حشيش',
    shortBadgeEn: 'Apartments & Penthouses (Alexandra · Isabella · Daniela)',
    coverageNoteEn: 'Standard Apartments & Penthouse Units',
    coverageNoteAr: 'الشقق ووحدات البنتهاوس',
    highlights: [
      {
        kicker: 'FLOORING & WALLS',
        title: '1st-Grade Ceramic',
        subtitle: 'Plastic Paint Finish',
      },
      {
        kicker: 'KITCHEN & WOODWORK',
        title: 'Modern Finishing',
        subtitle: 'Outlets & Plumbing Prep',
      },
      {
        kicker: 'BATHROOMS',
        title: 'Marble & Tempered',
        subtitle: 'Full Sanitary Fixtures',
      },
      {
        kicker: 'MEP & ROOF',
        title: 'Pre-Wired & Pergola',
        subtitle: 'A/C Provisions & Grill',
      },
    ],
    sections: [
      {
        number: 1,
        titleEn: 'Rooms & Living Area',
        titleAr: 'الغرف والمعيشة',
        items: [
          {
            en: 'Walls shall be finished with plastic paint.',
            ar: 'يتم تشطيب الجدران بدهان بلاستيك.',
          },
          {
            en: 'Floors shall be finished with first-grade ceramic tiles.',
            ar: 'يتم تشطيب الأرضيات ببلاط سيراميك درجة أولى.',
          },
          {
            en: 'All electrical works shall be executed, including wiring, conduits, and outlets.',
            ar: 'يتم تنفيذ جميع الأعمال الكهربائية بما في ذلك الأسلاك، المواسير، والمخارج.',
          },
          {
            en: 'Necessary provisions for air-conditioning connections shall be provided.',
            ar: 'يتم توفير التمديدات اللازمة لتوصيلات أجهزة التكييف.',
          },
        ],
      },
      {
        number: 2,
        titleEn: 'Kitchen',
        titleAr: 'المطبخ',
        items: [
          {
            en: 'Electrical works shall be executed, including wiring, conduits, and outlets.',
            ar: 'يتم تنفيذ الأعمال الكهربائية بما في ذلك الأسلاك، المواسير، والمخارج.',
          },
          {
            en: 'Plumbing works shall be executed, including outlets with valves.',
            ar: 'يتم تنفيذ الأعمال الصحية بما في ذلك المخارج المزودة بصمامات تحكم.',
          },
        ],
      },
      {
        number: 3,
        titleEn: 'Bathroom',
        titleAr: 'الحمام',
        items: [
          {
            en: 'Walls and floors shall be finished with first-grade ceramic tiles.',
            ar: 'يتم تشطيب الجدران والأرضيات ببلاط سيراميك درجة أولى.',
          },
          {
            en: 'Electrical works shall be executed, including wiring, conduits, and outlets.',
            ar: 'يتم تنفيذ الأعمال الكهربائية بما في ذلك الأسلاك، المواسير، والمخارج.',
          },
          {
            en: 'Plumbing works shall be executed, including outlets with valves; all required sanitary fixtures shall be supplied and installed.',
            ar: 'يتم تنفيذ الأعمال الصحية بما في ذلك المخارج المزودة بصمامات تحكم، مع توريد وتركيب جميع الأدوات الصحية اللازمة.',
          },
          {
            en: 'Ceiling shall be finished with gypsum board and plastic paint.',
            ar: 'يتم تشطيب السقف بألواح جبس بورد مع دهان بلاستيك.',
          },
          {
            en: 'A fixed tempered glass shower partition shall be provided.',
            ar: 'يتم تركيب فاصل ثابت من الزجاج المقوى (سيكوريت) لمنطقة الدُش.',
          },
          {
            en: 'A marble countertop shall be supplied and installed.',
            ar: 'يتم توريد وتركيب سطح رخامي للكونتر.',
          },
        ],
      },
      {
        number: 4,
        titleEn: 'Roof (Penthouse Units)',
        titleAr: 'السطح (لوحدات البنتهاوس)',
        items: [
          {
            en: 'Floors: Ceramic tiles.',
            ar: 'الأرضيات: سيراميك.',
          },
          {
            en: 'Walls: Plastic paint.',
            ar: 'الحوائط: دهانات.',
          },
          {
            en: 'Built-in grill.',
            ar: 'شواية مبنية.',
          },
          {
            en: 'Water supply and drainage for the basin.',
            ar: 'تغذية وصرف لزوم الحوض.',
          },
          {
            en: 'Electrical outlets.',
            ar: 'مخارج كهرباء.',
          },
          {
            en: 'Wooden pergola.',
            ar: 'برجولة خشبية.',
          },
        ],
      },
    ],
    noteEn:
      "All finishing materials and fixtures conform to Selena Development's approved engineering standards for Veranda Sahl Hasheesh. Roof specifications apply exclusively to penthouse units with private roof terraces.",
  },
  villas: {
    variant: 'villas',
    titleEn: 'Sophia Villa Specifications',
    titleAr: 'مواصفات تشطيب فيلا صوفيا',
    subtitleLine: 'Standalone Coastal Villas · Turnkey Delivery Schedule',
    subtitleAr: 'جدول مواصفات تشطيب الفيلات المستقلة · تسليم كامل',
    rightBadgeTop: 'SOPHIA VILLAS',
    rightBadgeSub: 'Signature Standalone Villas',
    finishingStandardEn: 'Turnkey High-Luxury Coastal Delivery',
    scheduleMetaEn: 'Approved Engineering Schedule · Bilingual Contract Annex',
    labelEn: 'Sophia Villas — Finishing Specifications',
    labelAr: 'مواصفات تشطيب فيلا صوفيا — فيراندا سهل حشيش',
    shortBadgeEn: 'Sophia Villas',
    coverageNoteEn: 'Standalone Sophia Villas',
    coverageNoteAr: 'فيلات صوفيا المستقلة',
    highlights: [
      {
        kicker: 'LIVING & BEDROOMS',
        title: 'Marble & HDF',
        subtitle: 'Plastic Paint Walls',
      },
      {
        kicker: 'KITCHEN & A/C',
        title: 'Cabinets & A/Cs',
        subtitle: 'Marble Counter & Units',
      },
      {
        kicker: 'BATHROOMS',
        title: '1st-Grade Ceramic',
        subtitle: 'Tempered Glass & Fixtures',
      },
      {
        kicker: 'PRIVATE ROOF',
        title: 'Pergola & Grill',
        subtitle: 'Ceramic, Basin & Power',
      },
    ],
    sections: [
      {
        number: 1,
        titleEn: 'Rooms & Living Area',
        titleAr: 'الغرف والمعيشة',
        items: [
          {
            en: 'Walls shall be finished with plastic paint.',
            ar: 'يتم تشطيب الجدران بدهان بلاستيك.',
          },
          {
            en: 'Living area and kitchen floors shall be finished with marble.',
            ar: 'يتم تشطيب أرضيات منطقة المعيشة والمطبخ بالرخام.',
          },
          {
            en: 'Bedroom floors shall be finished with HDF.',
            ar: 'يتم تشطيب أرضيات غرف النوم بـ HDF.',
          },
          {
            en: 'All electrical works shall be executed, including wiring, conduits, and outlets.',
            ar: 'يتم تنفيذ جميع الأعمال الكهربائية بما في ذلك الأسلاك، المواسير، والمخارج.',
          },
          {
            en: 'Supply and installation of air-conditioning units with capacities suitable for the room sizes and the living area.',
            ar: 'يتم توريد وتركيب أجهزة تكييف بقدرات مناسبة لمساحات الغرف ومنطقة المعيشة.',
          },
        ],
      },
      {
        number: 2,
        titleEn: 'Kitchen',
        titleAr: 'المطبخ',
        items: [
          {
            en: 'Electrical works shall be executed, including wiring, conduits, and outlets.',
            ar: 'يتم تنفيذ الأعمال الكهربائية بما في ذلك الأسلاك، المواسير، والمخارج.',
          },
          {
            en: 'Plumbing works shall be executed, including outlets with valves.',
            ar: 'يتم تنفيذ الأعمال الصحية بما في ذلك المخارج المزودة بصمامات تحكم.',
          },
          {
            en: 'Kitchen cabinets shall be supplied, delivered, and installed complete with all necessary hardware, hinges, accessories, and marble countertop.',
            ar: 'يتم توريد ونقل وتركيب خزائن المطبخ كاملة بما في ذلك كافة الإكسسوارات والمفصلات واللوازم الضرورية والسطح الرخامي.',
          },
        ],
      },
      {
        number: 3,
        titleEn: 'Bathroom',
        titleAr: 'الحمام',
        items: [
          {
            en: 'Walls and floors shall be finished with first-grade ceramic tiles.',
            ar: 'يتم تشطيب الجدران والأرضيات ببلاط سيراميك درجة أولى.',
          },
          {
            en: 'Electrical works shall be executed, including wiring, conduits, and outlets.',
            ar: 'يتم تنفيذ الأعمال الكهربائية بما في ذلك الأسلاك، المواسير، والمخارج.',
          },
          {
            en: 'Plumbing works shall be executed, including outlets with valves; all required sanitary fixtures shall be supplied and installed.',
            ar: 'يتم تنفيذ الأعمال الصحية بما في ذلك المخارج المزودة بصمامات تحكم، مع توريد وتركيب جميع الأدوات الصحية اللازمة.',
          },
          {
            en: 'Ceiling shall be finished with gypsum board and plastic paint.',
            ar: 'يتم تشطيب السقف بألواح جبس بورد مع دهان بلاستيك.',
          },
          {
            en: 'A fixed tempered glass shower partition shall be provided.',
            ar: 'يتم تركيب فاصل ثابت من الزجاج المقوى (سيكوريت) لمنطقة الدُش.',
          },
        ],
      },
      {
        number: 4,
        titleEn: 'Roof',
        titleAr: 'السطح',
        items: [
          {
            en: 'Floors: Ceramic tiles.',
            ar: 'الأرضيات: سيراميك.',
          },
          {
            en: 'Walls: Plastic paint.',
            ar: 'الحوائط: دهانات.',
          },
          {
            en: 'Built-in grill.',
            ar: 'شواية مبنية.',
          },
          {
            en: 'Water supply and drainage for the basin.',
            ar: 'تغذية وصرف لزوم الحوض.',
          },
          {
            en: 'Electrical outlets.',
            ar: 'مخارج كهرباء.',
          },
          {
            en: 'Wooden pergola.',
            ar: 'برجولة خشبية.',
          },
        ],
      },
    ],
    noteEn:
      "All finishing materials, cabinetry, marble surfaces, and air-conditioning units conform to Selena Development's approved luxury engineering standards for Sophia Villas at Veranda Sahl Hasheesh.",
  },
};

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function formatArWithLtrTokens(raw: string): string {
  return esc(raw).replace(
    /\b([A-Za-z0-9]+)\b/g,
    '<bdi class="ltr-token" dir="ltr">$1</bdi>'
  );
}

/**
 * Builds the newly designed single-page A4 Bilingual Finishing Specifications HTML
 * matching `Veranda_Finishing_Specifications_SOS.pdf` & `Sophia_Villas_Finishing_Specifications_SOS.pdf`,
 * with native Selena Development letterhead and support for 'pdf', 'paper', and 'customer' modes.
 */
export function buildFinishingSpecsHtml(
  variant: FinishingSpecVariant,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): string {
  const spec = FINISHING_SPECS_DATA[variant] || FINISHING_SPECS_DATA.apartments;
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';

  const padLeft = isCustomer ? '38.1mm' : '15mm';
  const padRight = isCustomer ? '12.7mm' : '15mm';

  const highlightsHtml = spec.highlights
    .map(
      (h) => `
      <div class="kpi-card">
        <div class="kpi-kicker">${esc(h.kicker)}</div>
        <div class="kpi-title">${esc(h.title)}</div>
        <div class="kpi-sub">${esc(h.subtitle)}</div>
      </div>`
    )
    .join('');

  const sectionsRowsHtml = spec.sections
    .map((sec) => {
      const enItems = sec.items
        .map(
          (it) => `
          <div class="spec-item en-item">
            <span class="item-bullet">•</span>
            <span class="item-txt">${esc(it.en)}</span>
          </div>`
        )
        .join('');

      const arItems = sec.items
        .map(
          (it) => `
          <div class="spec-item ar-item">
            <span class="item-bullet">•</span>
            <span class="item-txt">${formatArWithLtrTokens(it.ar)}</span>
          </div>`
        )
        .join('');

      return `
        <tr class="spec-sec-row">
          <td class="col-en" dir="ltr">
            <div class="sec-title en-sec-title">${sec.number}. ${esc(sec.titleEn)}</div>
            <div class="sec-items-list">${enItems}</div>
          </td>
          <td class="col-ar ar" dir="rtl">
            <div class="sec-title ar-sec-title"><bdi class="ltr-token" dir="ltr">${sec.number}.</bdi> ${esc(sec.titleAr)}</div>
            <div class="sec-items-list">${arItems}</div>
          </td>
        </tr>`;
    })
    .join('\n');

  const footerMeta =
    'Veranda Sahl Hasheesh Resort &nbsp;·&nbsp; Selena Development Engineering &amp; Sales Operations &nbsp;·&nbsp; Official Finishing Specifications';

  return (isWhiteLabelDemoMode() ? applyDemoBrandingHtml : (x: string) => x)(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${esc(spec.labelEn)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" />
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: ${isPaper ? '#000000' : '#09090b'};
    font-family: Calibri, 'Carlito', 'Segoe UI', Arial, sans-serif;
    font-size: 11px;
    line-height: 1.38;
  }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? `
    body, body * { color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; }
  ` : ''}

  .a4-page {
    --lh-bleed-left: ${padLeft};
    width: 210mm;
    height: 297mm;
    margin: 0 auto;
    padding: ${isPaper ? '20mm' : '15mm'} ${padRight} 10.5mm ${padLeft};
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

  /* Masthead Header Block — 2-Column Table Layout matching Contract & Waiver Masthead so html2canvas renders Arabic RTL title 100% connected */
  .spec-masthead {
    display: block;
    padding-bottom: 2.4mm;
    border-bottom: 1.8px solid ${isPaper ? '#000000' : '#2563eb'};
    margin-bottom: 3.4mm;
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
  .mh-en {
    text-align: left;
    padding-right: 8px;
  }
  .mh-ar {
    text-align: right;
    padding-left: 8px;
  }
  h1.mh-en-title {
    margin: 0;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 18.5px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#09090b'};
    line-height: 23px;
  }
  h1.mh-ar-title {
    margin: 0;
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 18px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#2563eb'};
    line-height: 23px;
    direction: rtl;
    text-align: right;
  }
  .mh-sub-row {
    margin-top: 1mm;
  }
  .masthead-sub {
    font-size: 9.4px;
    color: ${isPaper ? '#000000' : '#71717a'};
    margin: 0;
  }
  .masthead-badge-inline {
    font-size: 10.2px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#1e3a8a'};
    text-align: right;
  }
  .masthead-badge-inline span {
    font-weight: 500;
    color: ${isPaper ? '#000000' : '#71717a'};
  }

  /* 4 Highlight KPI Cards */
  .kpi-strip {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 2.6mm;
    margin-bottom: 3mm;
  }
  .kpi-card {
    border: 1px solid ${isPaper ? '#a1a1aa' : '#e4e4e7'};
    background: ${isPaper ? '#ffffff' : '#fafafa'};
    border-radius: 5px;
    padding: 2.3mm 2.8mm;
  }
  .kpi-kicker {
    font-size: 8.8px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: ${isPaper ? '#000000' : '#2563eb'};
    margin-bottom: 1.5px;
  }
  .kpi-title {
    font-size: 12.2px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#09090b'};
    line-height: 1.22;
  }
  .kpi-sub {
    font-size: 9.2px;
    color: ${isPaper ? '#000000' : '#71717a'};
    margin-top: 1.5px;
  }

  /* Blue Finishing Standard Status Strip */
  .std-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 2.1mm 3.4mm;
    border-radius: 5px;
    background: ${isPaper ? '#f4f4f5' : '#eff6ff'};
    border: 1px solid ${isPaper ? '#a1a1aa' : '#233d72'};
    margin-bottom: 3.4mm;
    font-size: 9.6px;
  }
  .std-left {
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#09090b'};
  }
  .std-val {
    color: ${isPaper ? '#000000' : '#233d72'};
    font-weight: 700;
  }
  .std-right {
    color: ${isPaper ? '#000000' : '#52525b'};
    font-size: 9.3px;
  }

  /* Bilingual Boxed Table */
  .specs-card-wrap {
    border: 1px solid ${isPaper ? '#71717a' : '#e4e4e7'};
    border-radius: 6px;
    overflow: hidden;
    background: #ffffff;
  }
  table.specs-bi-tbl {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  table.specs-bi-tbl th,
  table.specs-bi-tbl td {
    vertical-align: top;
  }
  table.specs-bi-tbl thead th {
    background: ${isPaper ? '#f4f4f5' : '#f4f4f5'};
    border-bottom: 1px solid ${isPaper ? '#71717a' : '#e4e4e7'};
    padding: 2.2mm 3.6mm;
    font-size: 9.6px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#27272a'};
  }
  table.specs-bi-tbl thead th.th-en {
    width: 50%;
    text-align: left;
    border-right: 1px solid ${isPaper ? '#71717a' : '#e4e4e7'};
  }
  table.specs-bi-tbl thead th.th-ar {
    width: 50%;
    text-align: right;
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, sans-serif;
    font-size: 9.8px;
  }

  tr.spec-sec-row td {
    padding: 2.7mm 3.6mm;
    border-bottom: 1px solid ${isPaper ? '#a1a1aa' : '#e4e4e7'};
  }
  tr.spec-sec-row:last-child td {
    border-bottom: none;
  }
  td.col-en {
    width: 50%;
    border-right: 1px solid ${isPaper ? '#a1a1aa' : '#e4e4e7'};
    text-align: left;
  }
  td.col-ar {
    width: 50%;
    text-align: right;
    background: ${isPaper ? '#ffffff' : '#fcfcfd'};
  }
  .ar, td.col-ar, th.th-ar {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    letter-spacing: 0 !important;
    word-spacing: normal !important;
    font-kerning: normal;
  }
  .ltr-token {
    font-family: Calibri, 'Carlito', 'IBM Plex Sans Arabic', Arial, Helvetica, sans-serif;
    display: inline;
    direction: ltr;
    unicode-bidi: isolate;
    padding: 0 1px;
  }

  .sec-title {
    font-size: 11px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#1e3a8a'};
    margin-bottom: 1.6mm;
  }
  .ar-sec-title {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, sans-serif;
    font-size: 11.2px;
  }

  .sec-items-list {
    display: flex;
    flex-direction: column;
    gap: 1.05mm;
  }
  .spec-item {
    display: flex;
    align-items: flex-start;
    gap: 1.6mm;
    font-size: 9.7px;
    line-height: 1.38;
    color: ${isPaper ? '#000000' : '#18181b'};
  }
  .ar-item {
    font-size: 9.8px;
    line-height: 1.44;
  }
  .item-bullet {
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#2563eb'};
    flex-shrink: 0;
    min-width: 2.6mm;
    line-height: 1.38;
  }
  .ar-item .item-bullet {
    text-align: right;
  }
  .item-txt {
    flex: 1 1 auto;
  }

  .spec-note {
    margin-top: 2.8mm;
    font-size: 8.3px;
    line-height: 1.38;
    color: ${isPaper ? '#000000' : '#71717a'};
  }
  .spec-note b {
    color: ${isPaper ? '#000000' : '#3f3f46'};
  }

  .lh-foot {
    visibility: ${isPaper ? 'hidden' : 'visible'};
    padding-top: 2mm;
  }

  @media screen {
    html, body { background: #ffffff; padding: 0; margin: 0; }
    .a4-page { margin: 0 auto; box-shadow: none; }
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

      <div class="spec-masthead">
        <div class="mh-row">
          <h1 class="mh-en mh-en-title" dir="ltr">${esc(spec.titleEn)}</h1>
          <h1 class="mh-ar mh-ar-title ar" dir="rtl">${esc(spec.titleAr)}</h1>
        </div>
        <div class="mh-row mh-sub-row">
          <div class="mh-en masthead-sub" dir="ltr">${esc(spec.subtitleLine)}</div>
          <div class="mh-ar masthead-sub ar" dir="rtl">${esc(spec.subtitleAr)}</div>
        </div>
      </div>

      <div class="kpi-strip" dir="ltr">
        ${highlightsHtml}
      </div>

      <div class="std-banner" dir="ltr">
        <div class="std-left">
          FINISHING STANDARD: <span class="std-val">${esc(spec.finishingStandardEn)}</span>
        </div>
        <div class="std-right">${esc(spec.scheduleMetaEn)}</div>
      </div>

      <div class="specs-card-wrap">
        <table class="specs-bi-tbl">
          <thead>
            <tr>
              <th class="th-en" dir="ltr">English Specifications</th>
              <th class="th-ar" dir="rtl">مواصفات التشطيب (باللغة العربية)</th>
            </tr>
          </thead>
          <tbody>
            ${sectionsRowsHtml}
          </tbody>
        </table>
      </div>

      <div class="spec-note" dir="ltr">
        <b>Note:</b> ${esc(spec.noteEn)}
      </div>
    </div>

    <div class="lh-foot" dir="ltr">
      ${renderBrandFooterLineHtml(
        `Selena Development · Veranda Sahl Hasheesh · Finishing Specifications · Page 1 of 1`,
        `سيلينا للتطوير العقاري · فيراندا سهل حشيش · ملحق مواصفات التشطيب · صفحة 1 من 1`
      )}
    </div>
  </div>
</body>
</html>`);
}

export function getFinishingSpecsFilename(
  variant: FinishingSpecVariant,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const base =
    variant === 'villas'
      ? 'Sophia_Villas_Finishing_Specifications'
      : 'Veranda_Finishing_Specifications';
  const suffix =
    mode === 'customer'
      ? ' - Customer Copy'
      : mode === 'paper'
      ? ' - Plain'
      : '';
  return `${base}${suffix}.pdf`;
}

export async function buildFinishingSpecsPdfBlob(
  variant: FinishingSpecVariant,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const html = buildFinishingSpecsHtml(variant, origin, mode);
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
    if (!idoc) {
      throw new Error('Could not initialize Finishing Specifications PDF renderer.');
    }

    if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
      await Promise.race([
        Promise.all([
          document.fonts.load('400 13px Carlito'),
          document.fonts.load('700 13px Carlito'),
          document.fonts.load('400 13px "IBM Plex Sans Arabic"'),
          document.fonts.load('700 13px "IBM Plex Sans Arabic"'),
          document.fonts.ready,
        ]),
        new Promise<void>((r) => setTimeout(r, 2200)),
      ]);
    }
    if (idoc.fonts && typeof idoc.fonts.ready?.then === 'function') {
      await Promise.race([
        Promise.all([
          idoc.fonts.load ? idoc.fonts.load('400 13px "IBM Plex Sans Arabic"') : Promise.resolve(),
          idoc.fonts.load ? idoc.fonts.load('700 13px "IBM Plex Sans Arabic"') : Promise.resolve(),
          idoc.fonts.load ? idoc.fonts.load('700 18px "IBM Plex Sans Arabic"') : Promise.resolve(),
          idoc.fonts.ready,
        ]),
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
    await new Promise((r) => setTimeout(r, 90));

    const pageEl = idoc.querySelector<HTMLElement>('.a4-page');
    if (!pageEl) throw new Error('Missing Finishing Specs A4 page container.');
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

    const filename = getFinishingSpecsFilename(variant, mode);
    return { blob: doc.output('blob'), filename };
  } finally {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }
}

export async function downloadFinishingSpecsPdf(
  variant: FinishingSpecVariant,
  mode: LetterheadOutputMode = 'pdf'
): Promise<string> {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const { blob, filename } = await buildFinishingSpecsPdfBlob(variant, origin, mode);
  triggerBlobDownload(blob, filename);
  return filename;
}
