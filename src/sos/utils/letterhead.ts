/**
 * Official Selena Development (SD) Native Letterhead Header & Footer
 * (Unit Reservation Form, Sale Contract, Payment Request, Payment Plan,
 *  Unit Proposal, CCS, Handover Receipt, Waiver, Executive Reports, Finishing Specs).
 *
 * Matches "Selena Development - Letterhead" (Letterhead.docx / Letterhead.pdf):
 * - Top-Left Logo: /assets/selena-logo-color.png (900x238 transparent PNG, height: 9.2mm)
 * - Top-Right Contact Block: 100% native HTML/CSS & jsPDF vector drawing (#233D72 vertical bar,
 *   tiny #199DBD inline vector pin & envelope icons, Calibri Light 9.2pt #686969 text)
 * - Bottom Footer: 100% drawn #233D72 horizontal rule from left page edge (x = 0) + 4mm gap +
 *   native Calibri Light 9.2pt #686969 tracked "www.selena-development.com"
 * - Physical Letterhead Print ('paper') & Customer Copy ('customer'): hides letterhead graphics
 *   (visibility: hidden) while preserving exact stationery safe zones.
 */

import type { jsPDF } from 'jspdf';

export type LetterheadOutputMode = 'pdf' | 'paper' | 'customer';

export const SELENA_LOGO_COLOR_PATH = '/assets/selena-logo-color.png';

const PIN_ICON_SVG = `<svg class="lh-contact-ico" viewBox="11.5 3.2 9 11.2" aria-hidden="true"><path d="M15.97 3.52C14.05 3.52 12.49 5.08 12.49 7 12.49 7.77 12.98 9.03 14 10.85 14.72 12.14 15.42 13.21 15.45 13.25L15.97 14.03 16.49 13.25C16.49 13.25 17.23 12.13 17.94 10.85 18.95 9.03 19.45 7.77 19.45 7 19.45 5.08 17.89 3.52 15.97 3.52ZM15.97 8.77C14.97 8.77 14.17 7.96 14.17 6.97 14.17 5.98 14.98 5.17 15.97 5.17 16.96 5.17 17.77 5.98 17.77 6.97 17.77 7.96 16.96 8.77 15.97 8.77Z" fill="#199DBD"/></svg>`;

const ENVELOPE_ICON_SVG = `<svg class="lh-contact-ico" viewBox="10.8 21.1 10.4 8.2" aria-hidden="true"><path d="M20.81 27.58C20.81 27.79 20.75 27.99 20.65 28.16L17.6 24.74 20.62 22.1C20.74 22.29 20.81 22.51 20.81 22.74L20.81 27.58ZM15.97 25.37 20.17 21.69C20 21.6 19.8 21.54 19.59 21.54L12.34 21.54C12.13 21.54 11.94 21.6 11.76 21.69L15.96 25.37ZM17.14 25.15 16.17 26C16.11 26.05 16.04 26.07 15.97 26.07 15.9 26.07 15.83 26.05 15.77 26L14.8 25.15 11.71 28.61C11.9 28.73 12.11 28.8 12.35 28.8L19.6 28.8C19.83 28.8 20.05 28.73 20.24 28.61L17.15 25.15ZM11.32 22.11C11.2 22.3 11.13 22.52 11.13 22.75L11.13 27.59C11.13 27.8 11.19 28 11.29 28.17L14.34 24.75 11.32 22.11Z" fill="#199DBD"/></svg>`;

const escAttr = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Shared CSS for native Selena Development letterhead header & footer elements.
 * Supports bleeding the bottom horizontal navy rule cleanly to the left page edge (x = 0)
 * via `--lh-bleed-left` when placed inside a horizontally padded `.a4-page` container.
 */
export function buildBrandHeaderFooterCss(): string {
  return `
.lh-brand-logo,
img.lh-logo,
img.logo-left,
img.logo-l {
  height: 10mm;
  width: auto;
  display: block;
  object-fit: contain;
}
.lh-contact-block {
  border-left: 1.2px solid #233D72;
  padding-left: 3.2mm;
  min-height: 8.4mm;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1.1mm;
  direction: ltr;
  text-align: left;
}
.lh-contact-row {
  display: flex;
  align-items: center;
  gap: 1.8mm;
  line-height: 1.18;
}
.lh-contact-ico {
  width: 2.8mm;
  height: 2.8mm;
  fill: #199DBD;
  flex-shrink: 0;
  display: block;
}
.lh-contact-txt {
  font-family: 'Calibri Light', Calibri, 'Segoe UI', 'Carlito', Arial, sans-serif;
  font-weight: 300;
  font-size: 9.2pt;
  line-height: 1.18;
  color: #686969;
  letter-spacing: 0.01em;
  white-space: nowrap;
}
.lh-brand-foot-wrap {
  width: 100%;
  direction: ltr;
}
.lh-brand-foot-line {
  display: flex;
  align-items: center;
  gap: 4mm;
  margin-left: calc(-1 * var(--lh-bleed-left, 0mm));
  width: calc(100% + var(--lh-bleed-left, 0mm));
}
.lh-brand-foot-rule {
  flex: 1 1 auto;
  height: 1.2px;
  background: #233D72;
}
.lh-brand-foot-domain {
  font-family: 'Calibri Light', Calibri, 'Segoe UI', 'Carlito', Arial, sans-serif;
  font-weight: 300;
  font-size: 9.2pt;
  line-height: 1.15;
  color: #686969;
  letter-spacing: 0.12em;
  white-space: nowrap;
  flex-shrink: 0;
}
.lh-brand-foot-meta {
  font-family: Calibri, 'Carlito', Arial, sans-serif;
  font-size: 7.8px;
  color: #71717a;
  margin-top: 1.5mm;
  line-height: 1.45;
  padding-bottom: 1.5px;
  overflow: visible;
}
.lh-brand-foot-meta-single {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5mm;
  width: 100%;
  white-space: nowrap;
  overflow: visible;
}
.lh-brand-foot-meta-single .lh-meta-main {
  min-width: 0;
  overflow: visible;
  white-space: nowrap;
  line-height: 1.45;
  padding-bottom: 1px;
}
.lh-brand-foot-meta-single .lh-meta-pg {
  flex-shrink: 0;
  white-space: nowrap;
  font-weight: 600;
}
.lh-brand-foot-meta-split {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4mm;
  width: 100%;
  white-space: nowrap;
}
.lh-brand-foot-meta-split > span {
  min-width: 0;
  overflow: visible;
  white-space: nowrap;
  font-size: 7.4px;
  line-height: 1.45;
  padding-bottom: 1px;
}
.lh-brand-foot-meta-split .lh-meta-ar {
  font-family: 'IBM Plex Sans Arabic', Calibri, Arial, sans-serif;
  font-size: 7px;
  direction: rtl;
  text-align: right;
  color: #71717a;
}
.lh-brand-foot-page-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2.5mm;
  width: 100%;
  margin-top: 0.9mm;
  font-size: 7.6px;
  font-weight: 600;
  color: #52525b;
  white-space: nowrap;
  line-height: 1.15;
}
.lh-brand-foot-page-row .lh-meta-ar {
  font-family: 'IBM Plex Sans Arabic', Calibri, Arial, sans-serif;
  font-size: 7.2px;
  font-weight: 600;
  direction: rtl;
  color: #52525b;
}
.lh-brand-foot-page-row .lh-pg-sep {
  opacity: 0.55;
}
`;
}

/**
 * Renders the inner HTML of the Selena Development letterhead top bar:
 * Left: official transparent PNG logo (`/assets/selena-logo-color.png`)
 * Right: native `#233D72` divider + inline cyan vector icons + Calibri Light 9.2pt contact rows.
 */
export function renderBrandHeaderInnerHtml(origin: string): string {
  const base = origin ? origin.replace(/\/$/, '') : '';
  const logoSrc = `${escAttr(base)}${SELENA_LOGO_COLOR_PATH}`;
  return `
    <img class="lh-logo lh-brand-logo" src="${logoSrc}" alt="Selena Development" />
    <div class="lh-contact-block" dir="ltr">
      <div class="lh-contact-row">
        ${PIN_ICON_SVG}
        <span class="lh-contact-txt">Veranda Sahl Hasheesh Resort</span>
      </div>
      <div class="lh-contact-row">
        ${ENVELOPE_ICON_SVG}
        <span class="lh-contact-txt">info@selena-development.com</span>
      </div>
    </div>`;
}

function splitTrailingPageToken(raw?: string): { main: string; page: string } {
  const s = (raw || '').trim();
  if (!s) return { main: '', page: '' };

  // Matches trailing "· <span class=\"pg-en\">...</span>" or "· <span class=\"pg-ar\">...</span>"
  const spanMatch = s.match(/^(.*?)\s*[·•|-]\s*(<span\s+class="pg-(?:en|ar)"[^>]*>.*?<\/span>)\s*$/i);
  if (spanMatch) {
    return { main: spanMatch[1].trim(), page: spanMatch[2].trim() };
  }

  // Matches trailing "· Page 1 of 3" or "· صفحة 1 من 3"
  const textMatch = s.match(/^(.*?)\s*[·•|-]\s*((?:Page\s+\d+(?:\s+of\s+\d+)?)|(?:صفحة\s+[\d٠-٩]+(?:\s+من\s+[\d٠-٩]+)?))\s*$/i);
  if (textMatch) {
    return { main: textMatch[1].trim(), page: textMatch[2].trim() };
  }

  return { main: s, page: '' };
}

/**
 * Renders the native bottom letterhead footer rule (`#233D72` line from left edge + 4mm gap +
 * native `www.selena-development.com` text) and a single clean English-only inline metadata row:
 * - Left: English document metadata text
 * - Right (inline): `Page X of Y` (or dynamic `.pg-en` span)
 */
export function renderBrandFooterLineHtml(extraMetaHtml?: string, _extraMetaArHtml?: string): string {
  const en = splitTrailingPageToken(extraMetaHtml);

  let metaContent = '';
  if (en.main || en.page) {
    metaContent = `<div class="lh-brand-foot-meta-single" dir="ltr">
        <span class="lh-meta-main">${en.main}</span>
        ${en.page ? `<span class="lh-meta-pg">${en.page}</span>` : ''}
      </div>`;
  }

  return `
    <div class="lh-brand-foot-wrap" dir="ltr">
      <div class="lh-brand-foot-line">
        <div class="lh-brand-foot-rule"></div>
        <div class="lh-brand-foot-domain">www.selena-development.com</div>
      </div>
      ${metaContent ? `<div class="lh-brand-foot-meta">${metaContent}</div>` : ''}
    </div>`;
}

/**
 * Loads `/assets/selena-logo-color.png` as a PNG Data URL for vector jsPDF generators.
 */
export async function loadBrandLogoPngDataUrl(
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  targetWidth = 900
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  const base = origin ? origin.replace(/\/$/, '') : '';
  const src = `${base}${SELENA_LOGO_COLOR_PATH}`;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const natW = img.naturalWidth || 900;
        const natH = img.naturalHeight || 238;
        const scale = Math.min(1, targetWidth / natW);
        const width = Math.max(1, Math.round(natW * scale));
        const height = Math.max(1, Math.round(natH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve({ dataUrl: canvas.toDataURL('image/png'), width, height });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Draws the official Selena Development top letterhead (PNG logo + native vector contact block)
 * onto a jsPDF page. Skips drawing when `isPaper` is true (`Without Logo` / `Customer Copy`).
 */
export function drawBrandHeaderPdf(
  doc: jsPDF,
  opts: {
    logoData?: { dataUrl: string; width: number; height: number } | null;
    margin: number;
    rightMargin: number;
    pageWidth: number;
    topY?: number;
    isPaper?: boolean;
  }
): void {
  if (opts.isPaper) return;
  const topY = opts.topY ?? 15.0;
  const { logoData, margin, rightMargin, pageWidth } = opts;

  if (logoData) {
    const lh = 10.0;
    const lw = lh * (logoData.width / logoData.height);
    doc.addImage(logoData.dataUrl, 'PNG', margin, topY, lw, lh);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(35, 61, 114);
    doc.text('SELENA DEVELOPMENT', margin, topY + 6.0);
  }

  // Native Top-Right Contact Block: #233D72 left bar + cyan pin/envelope vectors + #686969 text
  const row1Text = 'Veranda Sahl Hasheesh Resort';
  const row2Text = 'info@selena-development.com';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  const maxTxtW = Math.max(doc.getTextWidth(row1Text), doc.getTextWidth(row2Text));

  const padLeftFromBar = 3.2;
  const iconSlotW = 2.8;
  const iconTextGap = 1.6;
  const blockW = padLeftFromBar + iconSlotW + iconTextGap + maxTxtW;
  const barX = pageWidth - rightMargin - blockW;
  const barTopY = topY + 0.8;
  const barH = 8.4;

  // Vertical #233D72 divider rule
  doc.setDrawColor(35, 61, 114);
  doc.setLineWidth(0.38);
  doc.line(barX, barTopY, barX, barTopY + barH);

  const iconCx = barX + padLeftFromBar + iconSlotW / 2;
  const txtX = barX + padLeftFromBar + iconSlotW + iconTextGap;

  // Row 1: Cyan map pin (#199DBD) + Veranda Sahl Hasheesh Resort
  const pinCy = barTopY + 2.15;
  doc.setFillColor(25, 157, 189);
  doc.circle(iconCx, pinCy - 0.38, 0.85, 'F');
  doc.triangle(
    iconCx - 0.74,
    pinCy - 0.02,
    iconCx + 0.74,
    pinCy - 0.02,
    iconCx,
    pinCy + 1.28,
    'F'
  );
  doc.setFillColor(255, 255, 255);
  doc.circle(iconCx, pinCy - 0.4, 0.34, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(104, 105, 105);
  doc.text(row1Text, txtX, barTopY + 2.95);

  // Row 2: Cyan envelope (#199DBD) + info@selena-development.com
  const envCy = barTopY + 5.85;
  const envW = 2.35;
  const envH = 1.65;
  const envX = iconCx - envW / 2;
  const envY = envCy - envH / 2;
  doc.setFillColor(25, 157, 189);
  doc.roundedRect(envX, envY, envW, envH, 0.18, 0.18, 'F');
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.22);
  doc.line(envX + 0.12, envY + 0.16, iconCx, envCy + 0.16);
  doc.line(iconCx, envCy + 0.16, envX + envW - 0.12, envY + 0.16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(104, 105, 105);
  doc.text(row2Text, txtX, barTopY + 6.6);
}

/**
 * Draws the official Selena Development bottom letterhead footer onto a jsPDF page:
 * Crisp `#233D72` horizontal rule starting at `x = 0` + `4mm` gap + tracked `www.selena-development.com`.
 */
export function drawBrandFooterPdf(
  doc: jsPDF,
  opts: {
    pageWidth: number;
    pageHeight: number;
    margin: number;
    rightMargin?: number;
    extraMetaText?: string;
    isPaper?: boolean;
    lineOffsetBottomMm?: number;
  }
): void {
  const { pageWidth, pageHeight, margin } = opts;
  const rightMargin = opts.rightMargin ?? margin;
  const lineY = pageHeight - (opts.lineOffsetBottomMm ?? 9.0);
  const domain = 'www.selena-development.com';

  if (!opts.isPaper) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(104, 105, 105);

    const trackMm = 0.28;
    let trackedWidth = 0;
    for (let i = 0; i < domain.length; i++) {
      trackedWidth += doc.getTextWidth(domain[i]);
      if (i < domain.length - 1) trackedWidth += trackMm;
    }

    const domainStartX = pageWidth - rightMargin - trackedWidth;
    let curX = domainStartX;
    for (let i = 0; i < domain.length; i++) {
      const ch = domain[i];
      doc.text(ch, curX, lineY + 0.85);
      curX += doc.getTextWidth(ch) + trackMm;
    }

    doc.setDrawColor(35, 61, 114);
    doc.setLineWidth(0.38);
    doc.line(0, lineY, Math.max(0, domainStartX - 4.0), lineY);
  }

  // Always draw the extraMetaText across all versions (With Logo, Without Logo, Customer Copy)
  if (opts.extraMetaText) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...(opts.isPaper ? ([0, 0, 0] as [number, number, number]) : ([113, 113, 122] as [number, number, number])));
    doc.text(opts.extraMetaText, margin, pageHeight - (opts.isPaper ? 13.5 : 4.2));
  }
}

export function buildLetterheadFrameCss(): string {
  return `
@page { size: A4 portrait; margin: 0; }
html, body { margin: 0; padding: 0; background: #fff; }
${buildBrandHeaderFooterCss()}
.lh-sheet-wrap { width: 210mm; margin: 0 auto; position: relative; background: #fff; }
table.lh-page-frame { width: 210mm; margin: 0 auto; border-collapse: collapse; border: none !important; border-radius: 0 !important; overflow: visible !important; }
table.lh-page-frame > thead.lh-head-spacer > tr > td { height: 35mm; padding: 0 !important; border: none !important; background: transparent !important; }
table.lh-page-frame > tfoot.lh-foot-spacer > tr > td { height: 25mm; padding: 0 !important; border: none !important; background: transparent !important; }
table.lh-page-frame > tbody.lh-body-wrap > tr > td.lh-content-cell { padding: 0 25.4mm !important; border: none !important; background: transparent !important; vertical-align: top; }
body.customer-copy table.lh-page-frame > tbody.lh-body-wrap > tr > td.lh-content-cell { padding: 0 12.7mm 0 38.1mm !important; }

.lh-fixed-head {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  padding: 15mm 25.4mm 0 25.4mm;
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
  z-index: 10;
  background: transparent;
}

.lh-fixed-foot {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 25mm;
  display: flex;
  align-items: flex-end;
  justify-content: flex-start;
  padding: 0 25.4mm 8.5mm 25.4mm;
  pointer-events: none;
  z-index: 10;
  background: transparent;
}

body.on-letterhead,
body.on-letterhead *:not(.lh-screen-bar):not(.lh-screen-bar *) {
  color: #000000 !important;
  border-color: #000000 !important;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}
body.on-letterhead th,
body.on-letterhead td,
body.on-letterhead tr,
body.on-letterhead table,
body.on-letterhead div,
body.on-letterhead p,
body.on-letterhead span {
  border-color: #000000 !important;
}
body.on-letterhead .lh-fixed-head {
  visibility: hidden !important;
}
body.on-letterhead .lh-brand-foot-line {
  visibility: hidden !important;
}
body.on-letterhead .lh-fixed-foot,
body.on-letterhead .lh-brand-foot-meta {
  visibility: visible !important;
}
body.on-letterhead table.lh-page-frame > thead.lh-head-spacer > tr > td {
  height: 40mm !important;
}
body.on-letterhead table.lh-page-frame > tfoot.lh-foot-spacer > tr > td {
  height: 25mm !important;
}

.lh-screen-bar {
  position: sticky;
  top: 0;
  z-index: 999;
  background: #09090b;
  color: #fafafa;
  padding: 10px 18px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.18);
}
.lh-screen-bar .lh-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.lh-screen-bar button {
  appearance: none;
  border: 1px solid #3f3f46;
  background: #27272a;
  color: #fafafa;
  padding: 6px 12px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.lh-screen-bar button.active-pdf {
  background: #2563eb;
  border-color: #3b82f6;
  color: #fff;
}
.lh-screen-bar button.active-paper {
  background: #059669;
  border-color: #10b981;
  color: #fff;
}
@media screen {
  body { background: #f4f4f5; }
  .lh-sheet-wrap { box-shadow: 0 4px 24px rgba(0,0,0,0.08); margin: 16px auto 32px; }
  .lh-fixed-head { position: absolute; top: 0; left: 0; right: 0; max-width: 210mm; margin: 0 auto; }
  .lh-fixed-foot { position: absolute; bottom: 0; left: 0; right: 0; max-width: 210mm; margin: 0 auto; }
}
@media print {
  .lh-screen-bar { display: none !important; }
  .lh-sheet-wrap { width: 100%; margin: 0; box-shadow: none; }
  table.lh-page-frame { width: 100%; margin: 0; box-shadow: none; }
  .lh-fixed-head { position: fixed; top: 0; max-width: none; }
  .lh-fixed-foot { position: fixed; bottom: 0; max-width: none; }
}
`;
}

export function wrapWithSelenaLetterhead(
  bodyInnerHtml: string,
  origin: string,
  mode: LetterheadOutputMode = 'pdf',
  autoTriggerPrint = false
): string {
  const bodyCls = mode === 'paper' || mode === 'customer' ? 'on-letterhead' : '';
  const custCls = mode === 'customer' ? ' customer-copy' : '';
  return `
<div class="lh-screen-bar">
  <div>
    <strong>Print Preview — Selena Development</strong>
    <span id="lh-mode-hint" style="margin-left:8px;color:#a1a1aa">
      ${
        mode !== 'pdf'
          ? 'Letterhead Paper Mode: logo & footer hidden (40mm top / 25mm bottom margins reserved).'
          : 'Digital Mode: official Selena Development logo & footer included.'
      }
    </span>
  </div>
  <div class="lh-actions">
    <button type="button" id="btn-lh-mode-pdf" class="${mode === 'pdf' ? 'active-pdf' : ''}" onclick="setLhMode('pdf', false)">
      With Logo
    </button>
    <button type="button" id="btn-lh-mode-paper" class="${mode !== 'pdf' ? 'active-paper' : ''}" onclick="setLhMode('paper', false)">
      Without Logo
    </button>
    <button type="button" style="background:#2563eb;border-color:#3b82f6;color:#fff" onclick="window.print()">
      Print / Save as PDF
    </button>
  </div>
</div>

<div class="lh-sheet-wrap">
  <div class="lh-fixed-head" dir="ltr">
    ${renderBrandHeaderInnerHtml(origin)}
  </div>

  <div class="lh-fixed-foot" dir="ltr">
    ${renderBrandFooterLineHtml('Selena Development · Veranda Sahl Hasheesh')}
  </div>

  <table class="lh-page-frame">
    <thead class="lh-head-spacer"><tr><td></td></tr></thead>
    <tbody class="lh-body-wrap"><tr><td class="lh-content-cell">${bodyInnerHtml}</td></tr></tbody>
    <tfoot class="lh-foot-spacer"><tr><td></td></tr></tfoot>
  </table>
</div>

<script>
function setLhMode(mode, shouldPrint) {
  var isPaper = mode === 'paper';
  document.body.classList.toggle('on-letterhead', isPaper);
  var bPdf = document.getElementById('btn-lh-mode-pdf');
  var bPaper = document.getElementById('btn-lh-mode-paper');
  var hint = document.getElementById('lh-mode-hint');
  if (bPdf) bPdf.className = isPaper ? '' : 'active-pdf';
  if (bPaper) bPaper.className = isPaper ? 'active-paper' : '';
  if (hint) {
    hint.textContent = isPaper
      ? 'Letterhead Paper Mode: logo & footer hidden (40mm top / 25mm bottom margins reserved).'
      : 'Digital Mode: official Selena Development logo & footer included.';
  }
  if (shouldPrint) {
    setTimeout(function() { window.print(); }, 120);
  }
}
(function() {
  if (${mode !== 'pdf' ? 'true' : 'false'}) {
    document.body.classList.add('on-letterhead');
  }
  if (${mode === 'customer' ? 'true' : 'false'}) {
    document.body.classList.add('customer-copy');
  }
  if (window.self !== window.top) {
    var bar = document.querySelector('.lh-screen-bar');
    if (bar) bar.style.display = 'none';
    var hd = document.querySelector('.lh-fixed-head');
    if (hd) hd.style.top = '0';
  }
  if (!${autoTriggerPrint ? 'true' : 'false'}) return;
  window.addEventListener('load', function() {
    var go = function() { setTimeout(function() { window.print(); }, 350); };
    var imgs = [].slice.call(document.images);
    var pending = imgs.filter(function(i) { return !i.complete; }).length;
    var ready = function() {
      if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); }
      else { go(); }
    };
    if (!pending) ready();
    else {
      imgs.forEach(function(i) {
        if (!i.complete) {
          i.onload = i.onerror = function() { if (--pending === 0) ready(); };
        }
      });
    }
  });
})();
</script>
${bodyCls || custCls ? `<script>document.body.className += ' ${`${bodyCls}${custCls}`.trim()}';</script>` : ''}
`;
}
