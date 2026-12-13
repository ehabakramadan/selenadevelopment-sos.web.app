import { jsPDF } from 'jspdf';
import { InventoryResult } from '../services/inventoryList';
import { normalizeInventoryStatus } from '../services/unitHoldsService';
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

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function getInventoryStatusColors(rawStatus: string): {
  bgHex: string;
  borderHex: string;
  textHex: string;
  bgRgb: [number, number, number];
  borderRgb: [number, number, number];
  textRgb: [number, number, number];
} | null {
  const s = normalizeInventoryStatus(rawStatus || '').toLowerCase();
  if (s === 'released') {
    return {
      bgHex: '#EFF8EC',
      borderHex: '#86EFAC',
      textHex: '#166534',
      bgRgb: [239, 248, 236],
      borderRgb: [134, 239, 172],
      textRgb: [22, 101, 52],
    };
  }
  if (s === 'on hold' || s.includes('hold') || s.includes('block')) {
    return {
      bgHex: '#FEF2F2',
      borderHex: '#FECACA',
      textHex: '#991B1B',
      bgRgb: [254, 242, 242],
      borderRgb: [254, 202, 202],
      textRgb: [153, 27, 27],
    };
  }
  if (s === 'reserved' || s.includes('reserv')) {
    return {
      bgHex: '#FEF3C7',
      borderHex: '#FCD34D',
      textHex: '#92400E',
      bgRgb: [254, 243, 199],
      borderRgb: [252, 211, 77],
      textRgb: [146, 64, 14],
    };
  }
  if (s === 'token deposit' || s.includes('token deposit')) {
    return {
      bgHex: '#FEF9C3',
      borderHex: '#FDE047',
      textHex: '#854D0E',
      bgRgb: [254, 249, 195],
      borderRgb: [253, 224, 71],
      textRgb: [133, 77, 14],
    };
  }
  if (s === 'contracted' || s.includes('contract')) {
    return {
      bgHex: '#EEF2FF',
      borderHex: '#C7D2FE',
      textHex: '#3730A3',
      bgRgb: [238, 242, 255],
      borderRgb: [199, 210, 254],
      textRgb: [55, 48, 163],
    };
  }
  if (
    s.includes('d/p') ||
    s.includes('dp paid') ||
    s.includes('down payment') ||
    s.includes('partial payment') ||
    s.includes('full payment')
  ) {
    return {
      bgHex: '#DCF2FA',
      borderHex: '#7DD3FC',
      textHex: '#075985',
      bgRgb: [220, 242, 250],
      borderRgb: [125, 211, 252],
      textRgb: [7, 89, 133],
    };
  }
  if (s === 'resale' || s.includes('resale')) {
    return {
      bgHex: '#FAF5FF',
      borderHex: '#E9D5FF',
      textHex: '#6B21A8',
      bgRgb: [250, 245, 255],
      borderRgb: [233, 213, 255],
      textRgb: [107, 33, 168],
    };
  }
  return null;
}

export function displayInventoryColLabel(col: string): string {
  const low = col.trim().toLowerCase();
  if (low === 'gross bua' || low === 'gross built-up area' || low === 'built-up area' || low === 'gross built up area') return 'BUA';
  if (low === 'base price') return 'Unit Price';
  if (low === 'd/p (%)' || low === 'd/p %' || low === 'down payment (10%)') return 'Down Payment';
  return col;
}

export function isFinancialInventoryCol(col: string): boolean {
  const low = col.trim().toLowerCase();
  return low.includes('price') || low.includes('payment') || low.includes('egp') || low.includes('discount');
}

export function isRightAlignedInventoryCol(_col: string): boolean {
  return false;
}

export function buildInventoryShareSummary(
  data: InventoryResult | null,
  rows: Array<Record<string, string>>,
  filterSummary: string
): { title: string; summaryText: string; smsText: string } {
  const unitCol = data?.unitColumn || 'Unit No.';
  const count = rows.length;
  const title = `Veranda Sahl Hasheesh — Inventory (${count} ${count === 1 ? 'Unit' : 'Units'})`;

  const topLines = rows.slice(0, 12).map((r) => {
    const u = r[unitCol] || '';
    const desc = r['Description'] || r['Unit Type'] || '';
    const bua = r['Gross BUA'] ? `${r['Gross BUA']} m²` : '';
    const price = r['Base Price'] ? `${r['Base Price']} EGP` : '';
    return `• ${[u, desc, bua, price].filter(Boolean).join(' | ')}`;
  });

  const moreLine = count > 12 ? `\n…and ${count - 12} more units.` : '';
  const summaryText = [
    `Selena Development — Veranda Sahl Hasheesh Inventory`,
    `Available Selection: ${count} ${count === 1 ? 'unit' : 'units'}${filterSummary ? ` (${filterSummary})` : ''}`,
    '',
    ...topLines,
  ].join('\n') + moreLine;

  const smsTop = rows
    .slice(0, 5)
    .map((r) => `${r[unitCol] || ''} (${r['Description'] || r['Unit Type'] || ''}: ${r['Base Price'] || ''} EGP)`)
    .join('; ');
  const smsText = `Veranda Sahl Hasheesh Inventory (${count} units${
    filterSummary ? ` · ${filterSummary}` : ''
  }): ${smsTop}${count > 5 ? ` +${count - 5} more.` : ''}`;

  return { title, summaryText, smsText };
}

/**
 * Builds the live A4 Landscape Print Preview HTML for Veranda Inventory with
 * official Selena Development letterhead ('With Logo' vs 'Without Logo').
 */
export function buildInventoryPreviewHtml(
  data: InventoryResult,
  rows: Array<Record<string, string>>,
  filterSummary: string,
  origin: string,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';
  const columns = data.columns || [];
  const unitCol = data.unitColumn || 'Unit No.';
  const today = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const headCells = columns
    .map((col) => `<th>${esc(displayInventoryColLabel(col))}</th>`)
    .join('');

  const bodyRows = rows
    .map((r) => {
      const tds = columns
        .map((col) => {
          const isStatus = col.trim().toLowerCase() === 'status';
          const val = isStatus
            ? normalizeInventoryStatus(r[col] || '') || '—'
            : r[col] || '—';
          const cls = [
            isFinancialInventoryCol(col) ? 'num-col' : '',
            col === unitCol ? 'u-col' : '',
            col.toLowerCase() === 'base price' || col.toLowerCase() === 'unit price' ? 'b-col' : '',
          ]
            .filter(Boolean)
            .join(' ');
          if (isStatus && !isPaper) {
            const st = getInventoryStatusColors(val);
            const pillStyle = st
              ? `display:inline-flex;align-items:center;justify-content:center;width:92px;height:14px;padding:0 5px;border-radius:999px;font-weight:600;font-size:7.4px;line-height:1;background:${st.bgHex};color:${st.textHex};border:1px solid ${st.borderHex};`
              : `display:inline-flex;align-items:center;justify-content:center;width:92px;height:14px;padding:0 5px;border-radius:999px;font-weight:600;font-size:7.4px;line-height:1;background:#ffffff;color:#3f3f46;border:1px solid #d4d4d8;`;
            return `<td class="${cls}"><span style="${pillStyle}">${esc(val)}</span></td>`;
          }
          return `<td class="${cls}">${esc(val)}</td>`;
        })
        .join('');
      return `<tr>${tds}</tr>`;
    })
    .join('');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Live Inventory — Selena Development</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td, th { vertical-align: middle; } /* centre text vertically in tables/boxes */
  html, body { margin: 0; padding: 0; background: #fff; color: ${isPaper ? '#000000' : '#09090b'}; font-family: Arial, Helvetica, sans-serif; font-size: 10px; line-height: 1.3; }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? 'body, body * { color: #000000 !important; }' : ''}

  .lh-fixed-head {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    padding: 15mm 25.4mm 0 25.4mm;
    display: flex; visibility: ${isPaper ? 'hidden' : 'visible'};
    align-items: center;
    justify-content: space-between;
    pointer-events: none;
    z-index: 10;
  }

  .lh-fixed-foot {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 0 25.4mm 8.5mm 0;
    display: block; visibility: visible;
    pointer-events: none;
    z-index: 10;
  }
  ${isPaper ? `
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; }
  ` : ''}

  table.lh-frame { width: 297mm; margin: 0 auto; border-collapse: collapse; }
  table.lh-frame > thead > tr > td { height: ${isPaper ? '40mm' : '35mm'}; padding: 0; border: none; }
  table.lh-frame > tfoot > tr > td { height: 25mm; padding: 0; border: none; }
  table.lh-frame > tbody > tr > td { padding: ${isCustomer ? '0 12.7mm 0 38.1mm' : '0 25.4mm'}; vertical-align: top; }

  .masthead {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 1.8mm;
    border-bottom: 1.6px solid ${isPaper ? '#000000' : '#233d72'};
    margin-bottom: 3.2mm;
  }
  .masthead h1 {
    font-family: 'Times New Roman', Times, serif;
    font-size: 19px;
    font-weight: 700;
    margin: 0 0 3px 0;
    color: #09090b;
  }
  .masthead .sub { font-size: 10px; color: ${isPaper ? '#000000' : '#52525b'}; }
  .masthead-right { text-align: right; }
  .masthead-right .cnt { font-size: 11.5px; font-weight: 700; color: ${isPaper ? '#000000' : '#233d72'}; }
  .masthead-right .dt { font-size: 10px; color: ${isPaper ? '#000000' : '#71717a'}; margin-top: 2px; }

  table.inv-tbl { width: 100%; border-collapse: collapse; border: 1px solid #d4d4d8; font-size: 7.4px; }
  table.inv-tbl thead { display: table-header-group; }
  table.inv-tbl tr { break-inside: avoid; page-break-inside: avoid; }
  table.inv-tbl th, table.inv-tbl td { padding: 3px 4.5px; border-bottom: 1px solid #e4e4e7; border-right: 1px solid #f4f4f5; text-align: center; white-space: nowrap; }
  table.inv-tbl th { background: ${isPaper ? '#fcfcfc' : '#eff6ff'}; color: ${isPaper ? '#000000' : '#233d72'}; font-weight: 700; font-size: 7.1px; text-transform: uppercase; border-bottom: 1px solid ${isPaper ? '#d4d4d8' : '#bfdbfe'}; }
  table.inv-tbl tbody tr td { background: #ffffff; }
  .num-col { font-variant-numeric: tabular-nums; text-align: center !important; }
  .u-col { font-weight: 700; color: ${isPaper ? '#000000' : '#1d4ed8'}; }
  .b-col { font-weight: 700; color: #09090b; }

  @media screen {
    html, body { background: #e4e4e7; }
    table.lh-frame { background: #fff; margin: 8mm auto; box-shadow: 0 6px 28px rgba(0,0,0,0.12); min-height: 210mm; }
    .lh-fixed-head, .lh-fixed-foot { max-width: 297mm; margin: 0 auto; }
  }
  @media print {
    html, body { background: #fff; }
    table.lh-frame { width: 100%; margin: 0; box-shadow: none; }
    .lh-fixed-head, .lh-fixed-foot { max-width: none; }
  }
</style>
</head>
<body>
  <div class="lh-fixed-head" dir="ltr">
    ${renderBrandHeaderInnerHtml(origin)}
  </div>
  <div class="lh-fixed-foot" dir="ltr">
    ${renderBrandFooterLineHtml('Selena Development · Veranda Sahl Hasheesh · Inventory Status Report')}
  </div>

  <table class="lh-frame">
    <thead><tr><td></td></tr></thead>
    <tbody>
      <tr>
        <td>
          <div class="masthead">
            <div>
              <h1>Veranda Sahl Hasheesh — Inventory</h1>
              <div class="sub">${esc(
                filterSummary || `All Released & Visible Units · ${data.tabName}`
              )}</div>
            </div>
            <div class="masthead-right">
              <div class="cnt">${rows.length} ${rows.length === 1 ? 'UNIT' : 'UNITS'}</div>
              <div class="dt">Issued ${esc(today)}</div>
            </div>
          </div>

          <table class="inv-tbl">
            <thead><tr>${headCells}</tr></thead>
            <tbody>${bodyRows}</tbody>
          </table>
        </td>
      </tr>
    </tbody>
    <tfoot><tr><td></td></tr></tfoot>
  </table>
</body>
</html>`;
}

/**
 * Builds a crisp multi-page A4 Landscape vector PDF for Veranda Inventory
 * with Selena Development letterhead ('pdf' With Logo or 'paper' Without Logo).
 */
export async function buildInventoryPdfBlob(
  data: InventoryResult,
  rows: Array<Record<string, string>>,
  filterSummary: string,
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = 297;
  const pageH = 210;
  const margin = isCustomer ? 38.1 : 25.4;
  const rightMargin = isCustomer ? 12.7 : 25.4;
  const contentW = pageW - margin - rightMargin;
  const columns = data.columns || [];
  const unitCol = data.unitColumn || 'Unit No.';

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const lhLogo = isPaper ? null : await loadBrandLogoPngDataUrl(origin, 900);

  const BLACK: [number, number, number] = [0, 0, 0];
  const NAVY: [number, number, number] = isPaper ? BLACK : [35, 61, 114];
  const BLUE: [number, number, number] = isPaper ? BLACK : [29, 78, 216];
  const INK: [number, number, number] = isPaper ? BLACK : [9, 9, 11];
  const MUTED: [number, number, number] = isPaper ? BLACK : [113, 113, 122];
  const LINE: [number, number, number] = [228, 228, 231];

  // Proportional column widths based on header + sample content length
  const weights = columns.map((col) => {
    const low = col.toLowerCase();
    if (low === 'description') return 2.2;
    if (low.includes('price') || low.includes('egp')) return 1.55;
    if (low.includes('unit no')) return 1.3;
    if (low.includes('payment') || low.includes('delivery')) return 1.3;
    if (low === 'status') return 1.55;
    if (low === 'model' || low === 'unit type') return 1.2;
    if (low === 'court' || low === 'floor') return 0.75;
    return 1.0;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  const colWidths = weights.map((w) => (w / totalWeight) * contentW);

  const today = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const drawLetterheadAndTableHead = (pageNum: number, isFirstPage: boolean): number => {
    drawBrandHeaderPdf(doc, {
      logoData: lhLogo,
      margin,
      rightMargin,
      pageWidth: pageW,
      topY: 15.0,
      isPaper,
    });

    // Top of title: Branded 35.0mm (15mm top + 10mm logo + 10mm gap) / Plain 40.0mm
    let cy = isFirstPage
      ? isPaper
        ? 43.6
        : 38.6
      : isPaper
      ? 41.9
      : 36.9;

    if (isFirstPage) {
      doc.setFont('times', 'bold');
      doc.setFontSize(14.5);
      doc.setTextColor(...INK);
      doc.text('Veranda Sahl Hasheesh — Inventory', margin, cy);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(...NAVY);
      doc.text(`${rows.length} ${rows.length === 1 ? 'UNIT' : 'UNITS'}`, pageW - rightMargin, cy - 1, {
        align: 'right',
      });

      cy += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(...MUTED);
      doc.setFontSize(7.5);
      doc.setTextColor(...(isPaper ? INK : MUTED));
      doc.text(
        filterSummary || `All Released & Visible Units · ${data.tabName}`,
        margin,
        cy
      );
      doc.text(`Issued ${today}`, pageW - rightMargin, cy, { align: 'right' });

      cy += 2.1;
      doc.setDrawColor(...(isPaper ? INK : NAVY));
      doc.setLineWidth(0.45);
      doc.line(margin, cy, margin + contentW, cy);
      doc.setLineWidth(0.2);
      cy += 3.0;
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...NAVY);
      doc.text(`Veranda Sahl Hasheesh — Inventory (Continued · Page ${pageNum})`, margin, cy);
      cy += 3.0;
    }

    // Table Header
    const thH = 5.8;
    let cx = margin;
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
    doc.rect(margin, cy, contentW, thH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.9);
    doc.setTextColor(...NAVY);
    columns.forEach((col, i) => {
      const w = colWidths[i];
      const disp = displayInventoryColLabel(col).toUpperCase();
      const label = doc.splitTextToSize(disp, w - 2.2)[0] || disp;
      doc.text(label, cx + w / 2, cy + 3.9, { align: 'center' });
      cx += w;
    });

    return cy + thH;
  };

  const bottomLimit = pageH - (isPaper ? 12.5 : 10.5);
  const rowH = 5.2;
  let pageCount = 1;
  let y = drawLetterheadAndTableHead(1, true);

  rows.forEach((r) => {
    if (y + rowH > bottomLimit) {
      doc.addPage();
      pageCount += 1;
      y = drawLetterheadAndTableHead(pageCount, false);
    }

    doc.setFillColor(255, 255, 255);
    doc.rect(margin, y, contentW, rowH, 'F');
    doc.setDrawColor(...LINE);
    doc.rect(margin, y, contentW, rowH, 'S');

    let cx = margin;
    columns.forEach((col, cIdx) => {
      const w = colWidths[cIdx];
      const isUnit = col === unitCol;
      const lowCol = col.toLowerCase();
      const isPrice = lowCol === 'base price' || lowCol === 'unit price';
      const isStatus = lowCol === 'status';
      const val = isStatus
        ? normalizeInventoryStatus(r[col] || '') || '—'
        : r[col] || '—';

      const clipped = doc.splitTextToSize(val, w - 2.4)[0] || val;

      if (isStatus && !isPaper) {
        const st = getInventoryStatusColors(val);
        const pillW = Math.max(12, w - 1.8);
        const pillH = 3.8;
        const px = cx + (w - pillW) / 2;
        const py = y + (rowH - pillH) / 2;
        if (st) {
          doc.setFillColor(...st.bgRgb);
          doc.setDrawColor(...st.borderRgb);
          doc.roundedRect(px, py, pillW, pillH, 1.9, 1.9, 'FD');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.0);
          doc.setTextColor(...st.textRgb);
        } else {
          doc.setFillColor(255, 255, 255);
          doc.setDrawColor(212, 212, 216);
          doc.roundedRect(px, py, pillW, pillH, 1.9, 1.9, 'FD');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.0);
          doc.setTextColor(63, 63, 70);
        }
        doc.text(clipped, cx + w / 2, y + 3.45, { align: 'center' });
      } else {
        doc.setFont('helvetica', isUnit || isPrice ? 'bold' : 'normal');
        doc.setFontSize(6.0);
        if (isPaper) doc.setTextColor(0, 0, 0);
        else if (isUnit) doc.setTextColor(...BLUE);
        else if (isPrice) doc.setTextColor(...INK);
        else doc.setTextColor(55, 65, 81);

        doc.text(clipped, cx + w / 2, y + 3.45, { align: 'center' });
      }
      cx += w;
    });

    y += rowH;
  });

  // Draw footers with total page count
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawBrandFooterPdf(doc, {
      pageWidth: pageW,
      pageHeight: pageH,
      margin,
      rightMargin,
      extraMetaText: `Veranda Sahl Hasheesh Inventory · ${rows.length} Units · Page ${p} of ${totalPages}`,
      isPaper,
      lineOffsetBottomMm: 7.5,
    });
  }

  const filename = `Veranda_Inventory_${rows.length}_Units${
    isPaper ? ' - Plain' : ' - Branded'
  }.pdf`;
  return { blob: doc.output('blob'), filename };
}

export async function downloadInventoryPdf(
  data: InventoryResult,
  rows: Array<Record<string, string>>,
  filterSummary: string,
  mode: LetterheadOutputMode = 'pdf'
): Promise<string> {
  const { blob, filename } = await buildInventoryPdfBlob(data, rows, filterSummary, mode);
  triggerBlobDownload(blob, filename);
  return filename;
}
