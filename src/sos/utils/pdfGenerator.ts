import { jsPDF } from 'jspdf';
import {
  CurrencyCode,
  FloorPlanSpec,
  PaymentItem,
  UnitDetails,
} from '../types/proposal';
import {
  CURRENCY_RATES,
  PRIMARY_UNIT,
  formatMasterplanBadgeLabel,
  getCibFxRateDateLabel,
  getProposalUnitPlans,
  pickProposalGallery6Photos,
  toPaperUnitPlanSrc,
  normalizeUnitDeliveryAndSchedule,
} from '../data/resaleData';
import {
  formatInstallmentLabelEn,
  formatPrice,
  getInstallmentFrequencyMeta,
} from './formatters';
import {
  LetterheadOutputMode,
  drawBrandFooterPdf,
  drawBrandHeaderPdf,
  loadBrandLogoPngDataUrl,
} from './letterhead';
import { paginateProposalScheduleChunks } from './proposalPreview';
import {
  YieldParams,
  DEFAULT_YIELD_PARAMS,
} from './yieldCalculator';

export type PdfGalleryCount = 2;

export interface PrintPhotoSpec {
  id: string;
  src: string;
  caption: string;
  tag: string;
}

export const DESTINATION_HERO_PHOTO: PrintPhotoSpec = {
  id: 'sahl-hasheesh-bay-hero',
  src: '/assets/sahl-hasheesh-bay.jpg',
  caption: 'Sahl Hasheesh Bay · Sheltered 12.5 km Red Sea Coastline',
  tag: 'Red Sea Riviera',
};

export const PROJECT_HERO_PHOTO: PrintPhotoSpec = {
  id: 'veranda-resort-hero',
  src: '/assets/aistudio/_AAA-0040_0de91104.jpg',
  caption: 'Veranda Resort · Clock Tower Piazza & Cascading Lagoons',
  tag: 'Veranda Resort',
};

export const PDF_GALLERY_9_PHOTOS: PrintPhotoSpec[] = [
  {
    id: 'veranda-gal-1',
    src: '/assets/aistudio/VERANDA_008_SEA_LANDSCAPE_cca29f27.jpg',
    caption: 'Red Sea Bay & Courtyard Pool Aerial',
    tag: 'Sea Landscape',
  },
  {
    id: 'veranda-gal-2',
    src: '/assets/aistudio/VERANDA_009_SEA_LANDSCAPE_5ac0561a.jpg',
    caption: 'Panoramic Sahl Hasheesh Coastline',
    tag: 'Master Resort',
  },
  {
    id: 'veranda-gal-3',
    src: '/assets/aistudio/_AAA-0040_0de91104.jpg',
    caption: 'Clock Tower Piazza & Main Lagoon',
    tag: 'Clock Tower',
  },
  {
    id: 'veranda-gal-4',
    src: '/assets/aistudio/_AAA-5010_dc07aac6.jpg',
    caption: 'Mediterranean Residence & Poolside Palms',
    tag: 'Architecture',
  },
  {
    id: 'veranda-gal-5',
    src: '/assets/aistudio/_AAA-5231_fcf95ce0.jpg',
    caption: 'Upper Terrace Pergolas & Facade',
    tag: 'Residences',
  },
  {
    id: 'veranda-gal-6',
    src: '/assets/aistudio/VERANDA_014_ARCHITECTURE_1a7599b9.jpg',
    caption: 'il Punto Restaurant & Clock Tower Piazza',
    tag: 'Clubhouse',
  },
  {
    id: 'veranda-gal-7',
    src: '/assets/aistudio/VERANDA_022_POOL_a1a10a15.jpg',
    caption: 'Main Lagoon Pool & Gazebo Bar',
    tag: 'Lagoons',
  },
  {
    id: 'veranda-gal-8',
    src: '/assets/aistudio/_AAA-5233_fc8f98b7.jpg',
    caption: 'Lagoon Pedestrian Bridge & Pergola',
    tag: 'Gardens',
  },
  {
    id: 'veranda-gal-9',
    src: '/assets/aistudio/_AAA--5_cb2131f9.jpg',
    caption: 'Terrace Balcony Overlooking Channels',
    tag: 'Terraces',
  },
];

export const PDF_GALLERY_4_PHOTOS: PrintPhotoSpec[] = [
  PDF_GALLERY_9_PHOTOS[0],
  PDF_GALLERY_9_PHOTOS[2],
  PDF_GALLERY_9_PHOTOS[6],
  PDF_GALLERY_9_PHOTOS[3],
];

export const PDF_GALLERY_2_PHOTOS: PrintPhotoSpec[] = PDF_GALLERY_9_PHOTOS.slice(
  0,
  2
);

export function sanitizeDownloadFilename(rawName: string): string {
  if (!rawName) return rawName;
  const dotIdx = rawName.lastIndexOf('.');
  const ext = dotIdx > 0 ? rawName.slice(dotIdx) : '';
  let stem = dotIdx > 0 ? rawName.slice(0, dotIdx) : rawName;
  stem = stem
    .replace(/\s*\(\s*SOS\s*\)/gi, '')
    .replace(/(?:^|[\s_-])SOS(?=[\s_-]|$)/gi, '')
    .replace(/[\s_-]*Branded\b/gi, '')
    .replace(/[\s_-]*Redesigned\b/gi, '')
    .replace(/_{2,}/g, '_')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*-\s*-\s*/g, ' - ')
    .replace(/^[\s_-]+|[\s_-]+$/g, '');
  return `${stem || 'Document'}${ext}`;
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const cleanFilename = sanitizeDownloadFilename(filename);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', cleanFilename);
  link.rel = 'noopener noreferrer';
  link.style.position = 'fixed';
  link.style.left = '-9999px';
  link.style.top = '-9999px';
  link.style.opacity = '0';
  document.body.appendChild(link);

  try {
    link.click();
  } catch {
    link.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, view: window })
    );
  }

  setTimeout(() => {
    try {
      if (link.parentNode) {
        document.body.removeChild(link);
      }
    } catch {
      // ignore
    }
    URL.revokeObjectURL(url);
  }, 4000);
}

/**
 * Loads an image URL onto an HTML5 canvas with exact viewBox-proportional vector overlays.
 */
async function loadImageAsDataUrl(
  src: string,
  viewBoxW: number,
  viewBoxH: number,
  maxWidth = 1800,
  fillWhite = true,
  drawOverlay?: (ctx: CanvasRenderingContext2D, scaleX: number, scaleY: number) => void
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const origW = img.naturalWidth || viewBoxW;
        const origH = img.naturalHeight || viewBoxH;
        const scale = Math.min(1, maxWidth / origW);
        const width = Math.round(origW * scale);
        const height = Math.round(origH * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        if (fillWhite) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);
        if (drawOverlay) {
          drawOverlay(ctx, width / viewBoxW, height / viewBoxH);
        }
        const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
        resolve({ dataUrl, width, height });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadCroppedPhotoAsDataUrl(
  src: string,
  targetAspectRatio: number,
  outWidth = 1200
): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const origW = img.naturalWidth || 1200;
        const origH = img.naturalHeight || 800;
        const origAspect = origW / origH;

        let sx = 0;
        let sy = 0;
        let sw = origW;
        let sh = origH;

        if (origAspect > targetAspectRatio) {
          sw = origH * targetAspectRatio;
          sx = (origW - sw) / 2;
        } else {
          sh = origW / targetAspectRatio;
          sy = (origH - sh) / 2;
        }

        const outHeight = Math.round(outWidth / targetAspectRatio);
        const canvas = document.createElement('canvas');
        canvas.width = outWidth;
        canvas.height = outHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, outWidth, outHeight);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outWidth, outHeight);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawFloorPlanOverlayOnCanvas(
  ctx: CanvasRenderingContext2D,
  fp: FloorPlanSpec,
  sx: number,
  sy: number
) {
  ctx.save();
  const k = fp.viewBoxWidth / 1514;

  if (fp.pergolaCoords && fp.pergolaCoords.length > 0) {
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 3.0 * k * sx;
    ctx.setLineDash([10 * k * sx, 6 * k * sx]);
    fp.pergolaCoords.forEach((seg) => {
      ctx.beginPath();
      seg.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px * sx, py * sy);
        else ctx.lineTo(px * sx, py * sy);
      });
      ctx.stroke();
    });
    ctx.setLineDash([]);
  }

  if (fp.polygonCoords && fp.polygonCoords.length > 0) {
    ctx.beginPath();
    fp.polygonCoords.forEach(([px, py], idx) => {
      if (idx === 0) ctx.moveTo(px * sx, py * sy);
      else ctx.lineTo(px * sx, py * sy);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
    ctx.fill();

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 6.6 * k * sx;
    ctx.stroke();

    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 4.2 * k * sx;
    ctx.stroke();
  }

  const labelText = fp.calloutLabel;
  if (labelText) {
    ctx.font = `bold ${Math.round(18.5 * k * sx)}px sans-serif`;
    const textW = ctx.measureText(labelText).width;
    const padX = 14 * k * sx;
    const boxW = textW + padX * 2;
    const boxH = 32 * k * sy;
    const bx = fp.calloutX * sx - boxW / 2;
    const by = fp.calloutY * sy - boxH / 2;

    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 6.5 * k * sx);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, fp.calloutX * sx, fp.calloutY * sy + 1 * k * sy);
  }

  ctx.restore();
}

function drawPageHeader(
  doc: jsPDF,
  unit: UnitDetails,
  pageNumber: number,
  totalPages: number,
  sdLogo?: { dataUrl: string; width: number; height: number } | null,
  mode: LetterheadOutputMode = 'pdf',
  docTitle = 'Unit Proposal'
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';
  const margin = isCustomer ? 38.1 : 25.4;
  const rightMargin = isCustomer ? 12.7 : 25.4;
  const contentWidth = pageWidth - margin - rightMargin;

  drawBrandHeaderPdf(doc, {
    logoData: sdLogo,
    margin,
    rightMargin,
    pageWidth,
    topY: 15.0,
    isPaper,
  });

  // Top of masthead title: Branded 35.0mm (15mm top + 10mm logo + 10mm gap) / Plain 40.0mm
  const oy = isPaper ? 24.5 : 19.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...(isPaper ? ([0, 0, 0] as [number, number, number]) : ([35, 61, 114] as [number, number, number])));
  doc.text(`UNIT ${unit.unitNo}`, pageWidth - rightMargin, 14 + oy, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...(isPaper ? ([0, 0, 0] as [number, number, number]) : ([113, 113, 122] as [number, number, number])));
  doc.text(unit.unitType, pageWidth - rightMargin, 18.2 + oy, { align: 'right' });

  doc.setFont('times', 'bold');
  doc.setFontSize(15.5);
  doc.setTextColor(...(isPaper ? ([0, 0, 0] as [number, number, number]) : ([9, 9, 11] as [number, number, number])));
  doc.text(docTitle, margin, 15.5 + oy);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...(isPaper ? ([0, 0, 0] as [number, number, number]) : ([113, 113, 122] as [number, number, number])));
  doc.text(
    `Veranda Sahl Hasheesh · ${unit.building} · ${unit.court} · Page ${pageNumber} of ${totalPages}`,
    margin,
    20.0 + oy
  );

  doc.setDrawColor(...(isPaper ? ([0, 0, 0] as [number, number, number]) : ([35, 61, 114] as [number, number, number])));
  doc.setLineWidth(0.45);
  doc.line(margin, 22.0 + oy, margin + contentWidth, 22.0 + oy);
  doc.setLineWidth(0.2);

  drawBrandFooterPdf(doc, {
    pageWidth,
    pageHeight,
    margin,
    rightMargin,
    extraMetaText: `Selena Development · Veranda Sahl Hasheesh · ${docTitle} · Unit ${unit.unitNo} · Page ${pageNumber} of ${totalPages}`,
    isPaper,
  });

  return 26.8 + oy;
}

function drawSectionHeader(
  doc: jsPDF,
  title: string,
  rightCaption: string,
  margin: number,
  pageWidth: number,
  y: number,
  spacingAfter = 4.5,
  rightMargin = margin
): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(35, 61, 114);
  doc.text(title, margin, y);

  if (rightCaption) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(29, 78, 216);
    doc.text(rightCaption, pageWidth - rightMargin, y, { align: 'right' });
  }

  const lineY = y + 2.0;
  doc.setDrawColor(212, 212, 216);
  doc.setLineWidth(0.28);
  doc.line(margin, lineY, pageWidth - rightMargin, lineY);

  return lineY + spacingAfter;
}

/**
 * Draws the 2-column full-width Room Dimensions card (used at top of Page 3 when Dual Plans occupy Page 2).
 */
function drawFullWidthRoomsCard(
  doc: jsPDF,
  unit: UnitDetails,
  margin: number,
  contentWidth: number,
  y: number,
  isPaper: boolean
): number {
  const roomsHeaderH = 6.6;
  const roomRowHeights = isPaper ? [14.6, 13.8, 14.2] : [15.4, 14.6, 15.0];
  const rowCount = Math.max(1, Math.ceil(Math.min(6, unit.rooms.length) / 2));
  const activeHeights = roomRowHeights.slice(0, rowCount);
  const roomsBodyH = activeHeights.reduce((a, b) => a + b, 0);
  const roomsCardH = roomsHeaderH + roomsBodyH;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(229, 231, 235);
  doc.roundedRect(margin, y, contentWidth, roomsCardH, 1.8, 1.8, 'FD');

  doc.setFillColor(isPaper ? 250 : 239, isPaper ? 250 : 246, isPaper ? 250 : 255);
  doc.setDrawColor(isPaper ? 229 : 191, isPaper ? 231 : 219, isPaper ? 235 : 254);
  doc.roundedRect(margin, y, contentWidth, roomsHeaderH, 1.8, 1.8, 'FD');
  doc.rect(margin, y + roomsHeaderH - 2, contentWidth, 2, 'F');
  doc.line(margin, y + roomsHeaderH, margin + contentWidth, y + roomsHeaderH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.9);
  doc.setTextColor(23, 37, 84);
  doc.text('ROOM DIMENSIONS & TURNKEY FINISHING SPECIFICATIONS', margin + 3.5, y + 4.6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(29, 78, 216);
  doc.text(`Turnkey Delivery · ${unit.formattedDeliveryDate}`, margin + contentWidth - 3.5, y + 4.6, {
    align: 'right',
  });

  const rColW = contentWidth / 2;
  doc.setDrawColor(236, 239, 243);
  doc.line(margin + rColW, y + roomsHeaderH, margin + rColW, y + roomsCardH);

  let accY = 0;
  const rowOffsets: number[] = [];
  activeHeights.forEach((h, idx) => {
    rowOffsets.push(accY);
    accY += h;
    if (idx < activeHeights.length - 1) {
      doc.line(margin, y + roomsHeaderH + accY, margin + contentWidth, y + roomsHeaderH + accY);
    }
  });

  unit.rooms.slice(0, 6).forEach((room, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const rx = margin + col * rColW + 3.5;
    const ry = y + roomsHeaderH + (rowOffsets[row] || 0) + 4.1;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.9);
    doc.setTextColor(9, 9, 11);
    doc.text(room.name, rx, ry);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(29, 78, 216);
    doc.text(`${room.dimensions} (${room.areaApprox})`, margin + (col + 1) * rColW - 3.5, ry, {
      align: 'right',
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(82, 82, 91);
    const rLines = doc.splitTextToSize(room.description, rColW - 7);
    doc.text(rLines, rx, ry + 3.3, { lineHeightFactor: 1.2 });
  });

  return y + roomsCardH + 3.8;
}

/**
 * Draws the Unified Single-Column Payment Plan table (matching standalone Payment Plan) onto a jsPDF page.
 */
function drawSingleColumnScheduleTablePdf(
  doc: jsPDF,
  rows: PaymentItem[],
  showTotalRow: boolean,
  unit: UnitDetails,
  currency: CurrencyCode,
  margin: number,
  contentW: number,
  startY: number,
  availH: number,
  isPaper: boolean
): number {
  const freqMeta = getInstallmentFrequencyMeta(unit.installmentFrequency);
  const money = (v: number) => formatPrice(v, currency);
  const pct = (v: number) =>
    `${unit.finalPriceEGP > 0 ? ((v / unit.finalPriceEGP) * 100).toFixed(2) : '0.00'}%`;

  const headH = 5.8;
  const totalCountRows = rows.length + (showTotalRow ? 1 : 0);
  const rowH = Math.max(4.6, Math.min(5.8, (availH - headH) / Math.max(1, totalCountRows)));
  const fs = Math.min(6.9, Math.max(5.8, rowH * 1.15));

  // Column proportions: 28% Left | 20% Center | 20% Center | 14% Right | 18% Right
  const col1LeftX = margin + 3.2;
  const col2CenterX = margin + contentW * 0.38;
  const col3CenterX = margin + contentW * 0.58;
  const col4RightX = margin + contentW * 0.82 - 2.2;
  const col5RightX = margin + contentW - 3.2;

  let sy = startY;
  doc.setFillColor(244, 244, 245);
  doc.setDrawColor(229, 231, 235);
  doc.rect(margin, sy, contentW, headH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(39, 39, 42);
  doc.text('Description', col1LeftX, sy + 3.9);
  doc.text('Due Date', col2CenterX, sy + 3.9, { align: 'center' });
  doc.text(freqMeta.tableColumn, col3CenterX, sy + 3.9, { align: 'center' });
  doc.text('% of Unit Price', col4RightX, sy + 3.9, { align: 'right' });
  doc.text(`Amount (${currency})`, col5RightX, sy + 3.9, { align: 'right' });
  sy += headH;

  rows.forEach((item, ri) => {
    if (item.isDeliveryMilestone) {
      doc.setFillColor(isPaper ? 250 : 239, isPaper ? 250 : 246, isPaper ? 250 : 255);
      doc.rect(margin, sy, contentW, rowH, 'F');
    } else if (ri % 2 === 1) {
      doc.setFillColor(250, 250, 250);
      doc.rect(margin, sy, contentW, rowH, 'F');
    }
    doc.setDrawColor(229, 231, 235);
    doc.rect(margin, sy, contentW, rowH, 'S');

    const ty = sy + rowH * 0.68;
    doc.setFontSize(fs);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(24, 24, 27);
    doc.text(formatInstallmentLabelEn(item.installmentNumber), col1LeftX, ty);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(82, 82, 91);
    doc.text(item.formattedDueDate, col2CenterX, ty, { align: 'center' });

    if (item.isDeliveryMilestone) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(29, 78, 216);
      doc.text(`${item.quarter} · Delivery`, col3CenterX, ty, { align: 'center' });
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(82, 82, 91);
      doc.text(item.quarter, col3CenterX, ty, { align: 'center' });
    }

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(113, 113, 122);
    doc.text(pct(item.amountEGP), col4RightX, ty, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(9, 9, 11);
    doc.text(money(item.amountEGP), col5RightX, ty, { align: 'right' });

    sy += rowH;
  });

  if (showTotalRow) {
    const totH = rowH + 0.4;
    doc.setFillColor(isPaper ? 250 : 239, isPaper ? 250 : 246, isPaper ? 250 : 255);
    doc.setDrawColor(isPaper ? 212 : 147, isPaper ? 212 : 197, isPaper ? 216 : 253);
    doc.rect(margin, sy, contentW, totH, 'FD');

    const totY = sy + totH * 0.68;
    doc.setFontSize(fs);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(35, 61, 114);
    doc.text(`Total Instalments (${unit.numberOfInstallments})`, col1LeftX, totY);
    doc.text(`${unit.remainingPercent.toFixed(2)}%`, col4RightX, totY, { align: 'right' });
    doc.setTextColor(9, 9, 11);
    doc.text(money(unit.installmentsTotalEGP), col5RightX, totY, { align: 'right' });
    sy += totH;
  }

  return sy;
}

export async function buildExecutiveProposalPdfBlob(
  currency: CurrencyCode,
  yieldParams: YieldParams = DEFAULT_YIELD_PARAMS,
  rawUnit: UnitDetails = PRIMARY_UNIT,
  options?: { autoPrint?: boolean; mode?: LetterheadOutputMode; gallerySeed?: number; docName?: string }
): Promise<{ blob: Blob; filename: string }> {
  void yieldParams;
  const unit = normalizeUnitDeliveryAndSchedule(rawUnit);
  const mode = options?.mode || 'pdf';
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = isCustomer ? 38.1 : 25.4;
  const rightMargin = isCustomer ? 12.7 : 25.4;
  const contentWidth = pageWidth - margin - rightMargin;
  const splitGap = 3.5;
  const halfW = (contentWidth - splitGap) / 2;
  const fourColGap = 2.5;
  const fourColW = (contentWidth - fourColGap * 3) / 4;

  const p1PhotoH = isPaper ? 36.0 : 44.0;
  const p1PhotoAspect = halfW / p1PhotoH;

  const proposalGallery = pickProposalGallery6Photos(unit, options?.gallerySeed);
  const selectedGallerySpecs = [
    ...proposalGallery.deliveredRow,
    ...proposalGallery.courtRow,
  ];
  const galColGap = 2.6;
  const galCellW = (contentWidth - galColGap * 2) / 3;
  const galImgH = isPaper ? 24.5 : 27.5;
  const galAspect = galCellW / galImgH;

  const marker = unit.masterplanMarker;
  const proposalUnitPlans = getProposalUnitPlans(unit.floorPlans);
  const isDualPlans = proposalUnitPlans.length > 1;
  const isCash = unit.paymentMode === 'cash';

  const finChunks = paginateProposalScheduleChunks(unit.schedule, isCash, isDualPlans);
  const totalPages = 2 + finChunks.length;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const isMobileBuild =
    typeof navigator !== 'undefined' &&
    (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const floorPlanMaxW = isMobileBuild ? 1300 : 1800;
  const masterPlanMaxW = isMobileBuild ? 1600 : 2400;
  const photoMaxW = isMobileBuild ? 780 : 1200;
  const docTitle =
    options?.docName === 'Unit_Offer'
      ? 'Unit Offer'
      : options?.docName === 'Data_Sheet'
      ? 'Unit Data Sheet'
      : 'Unit Proposal';

  const [
    sdLogoAsset,
    loadedFloorPlans,
    masterPlanImg,
    sahlHasheeshHeroData,
    verandaHeroData,
    ...galleryImgDataList
  ] = await Promise.all([
    isPaper ? Promise.resolve(null) : loadBrandLogoPngDataUrl(origin, 900),
    Promise.all(
      proposalUnitPlans.map((fp) => {
        const rawSrc = fp.imageSrc || fp.annexImageSrc || '';
        const rawW = fp.annexImageSrc
          ? fp.annexViewBoxWidth || 1200
          : fp.viewBoxWidth;
        const rawH = fp.annexImageSrc
          ? fp.annexViewBoxHeight || 1740
          : fp.viewBoxHeight;
        if (!rawSrc) return Promise.resolve(null);
        return loadImageAsDataUrl(
          toPaperUnitPlanSrc(rawSrc, isPaper),
          rawW,
          rawH,
          floorPlanMaxW,
          true,
          (ctx, sx, sy) => {
            if (!fp.annexImageSrc && fp.polygonPoints) {
              drawFloorPlanOverlayOnCanvas(ctx, fp, sx, sy);
            }
          }
        );
      })
    ),
    loadImageAsDataUrl(
      marker.imageSrc,
      marker.viewBoxWidth,
      marker.viewBoxHeight,
      masterPlanMaxW,
      true,
      (ctx, sx, sy) => {
        if (marker.polygonCoords && marker.polygonCoords.length > 0) {
          ctx.beginPath();
          marker.polygonCoords.forEach(([px, py], idx) => {
            if (idx === 0) ctx.moveTo(px * sx, py * sy);
            else ctx.lineTo(px * sx, py * sy);
          });
          ctx.closePath();
          ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
          ctx.fill();

          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
          ctx.lineWidth = 6 * sx;
          ctx.stroke();

          ctx.strokeStyle = '#1d4ed8';
          ctx.lineWidth = 3.6 * sx;
          ctx.stroke();
        }
      }
    ),
    loadCroppedPhotoAsDataUrl(DESTINATION_HERO_PHOTO.src, p1PhotoAspect, photoMaxW),
    loadCroppedPhotoAsDataUrl(PROJECT_HERO_PHOTO.src, p1PhotoAspect, photoMaxW),
    ...selectedGallerySpecs.map((p) => loadCroppedPhotoAsDataUrl(p.src, galAspect, photoMaxW)),
  ]);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  if (isPaper) {
    const origSetTextColor = doc.setTextColor.bind(doc);
    doc.setTextColor = (() => origSetTextColor(0, 0, 0)) as typeof doc.setTextColor;
  }

  // =========================================================================
  // PAGE 1: OVERVIEW + FULL-WIDTH MASTERPLAN WITH BUILDING MARKED
  // =========================================================================
  let y = drawPageHeader(doc, unit, 1, totalPages, sdLogoAsset, mode, docTitle);

  y = drawSectionHeader(
    doc,
    '01. DESTINATION & PROJECT OVERVIEW',
    'Sahl Hasheesh Bay · Veranda Resort',
    margin,
    pageWidth,
    y,
    4.5,
    rightMargin
  );

  const overviewCardH = p1PhotoH + (isPaper ? 36.5 : 39.5);
  const overviewCards = [
    {
      photoData: sahlHasheeshHeroData,
      kicker: 'THE DESTINATION',
      title: 'Sahl Hasheesh Bay, Red Sea',
      lead: 'Set along a sheltered 12.5 km crescent bay just 20 minutes south of Hurghada International Airport (HRG), Sahl Hasheesh is Egypt’s premier master-planned Red Sea resort destination—pairing year-round sunshine and protected coral reefs with a palm-lined corniche, Old Town waterfront piazza, and five-star marine infrastructure.',
      accent: false,
    },
    {
      photoData: verandaHeroData,
      kicker: 'THE PROJECT',
      title: 'Veranda Resort, Sahl Hasheesh',
      lead: 'Spanning 130,000 m², Veranda is an intimate gated Mediterranean sanctuary dedicating 80% of the estate to cascading swimming lagoons and botanical gardens. Low-rise Spanish-Mediterranean residences surround tranquil courtyards, the Clock Tower Piazza, wellness spa, and private homeowners’ beach club on Sahl Hasheesh Bay.',
      accent: true,
    },
  ];

  overviewCards.forEach((card, idx) => {
    const bx = margin + idx * (halfW + splitGap);
    if (card.accent) {
      doc.setFillColor(239, 246, 255);
      doc.setDrawColor(191, 219, 254);
    } else {
      doc.setFillColor(250, 250, 250);
      doc.setDrawColor(228, 228, 231);
    }
    doc.roundedRect(bx, y, halfW, overviewCardH, 2, 2, 'FD');

    if (card.photoData) {
      doc.addImage(card.photoData, 'JPEG', bx, y, halfW, p1PhotoH);
    }

    doc.setDrawColor(
      card.accent ? 191 : 228,
      card.accent ? 219 : 228,
      card.accent ? 254 : 231
    );
    doc.line(bx, y + p1PhotoH, bx + halfW, y + p1PhotoH);
    doc.roundedRect(bx, y, halfW, overviewCardH, 2, 2, 'S');

    let cy = y + p1PhotoH + 5.2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(29, 78, 216);
    doc.text(card.kicker, bx + 4.0, cy);
    cy += 4.9;

    doc.setFont('times', 'bold');
    doc.setFontSize(11.4);
    doc.setTextColor(9, 9, 11);
    doc.text(card.title, bx + 4.0, cy);
    cy += 4.9;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(63, 63, 70);
    const leadLines = doc.splitTextToSize(card.lead, halfW - 8);
    doc.text(leadLines, bx + 4.0, cy, { lineHeightFactor: 1.34 });
  });

  y += overviewCardH + (isPaper ? 5.0 : 7.5);

  y = drawSectionHeader(
    doc,
    '02. VERANDA MASTER PLAN',
    '130,000 m² Coastal Resort Estate · Sahl Hasheesh Bay',
    margin,
    pageWidth,
    y,
    4.5,
    rightMargin
  );

  const maxPage1Y = 257.0;
  const mpCardH = Math.min(isPaper ? 96.0 : 106.0, Math.max(80.0, maxPage1Y - y));
  const mpInnerW = contentWidth - 6;
  const mpInnerH = mpCardH - 10.5;

  doc.setFillColor(250, 250, 250);
  doc.setDrawColor(228, 228, 231);
  doc.roundedRect(margin, y, contentWidth, mpCardH, 2, 2, 'FD');

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(228, 228, 231);
  doc.roundedRect(margin + 3, y + 2.5, mpInnerW, mpInnerH, 1.5, 1.5, 'FD');

  if (masterPlanImg) {
    const mpAspect = marker.viewBoxWidth / marker.viewBoxHeight;
    let drawW = mpInnerW - 4;
    let drawH = drawW / mpAspect;
    if (drawH > mpInnerH - 2.5) {
      drawH = mpInnerH - 2.5;
      drawW = drawH * mpAspect;
    }
    const drawX = margin + 3 + (mpInnerW - drawW) / 2;
    const drawY = y + 2.5 + (mpInnerH - drawH) / 2;
    doc.addImage(masterPlanImg.dataUrl, 'JPEG', drawX, drawY, drawW, drawH);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.1);
  doc.setTextColor(113, 113, 122);
  doc.text(
    '', // No overlay footnote
    margin + 4,
    y + mpInnerH + 6.7
  );
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(29, 78, 216);
  doc.text(
    '130,000 m² Master-Planned Coastal Estate',
    margin + contentWidth - 4,
    y + mpInnerH + 6.7,
    { align: 'right' }
  );

  // =========================================================================
  // PAGE 2: TECHNICAL SPECS + ENLARGED ARCHITECTURAL UNIT PLAN
  // =========================================================================
  doc.addPage();
  y = drawPageHeader(doc, unit, 2, totalPages, sdLogoAsset, mode, docTitle);

  y = drawSectionHeader(
    doc,
    '03. UNIT TECHNICAL SPECIFICATIONS',
    'Developer Offer · Turnkey Delivery',
    margin,
    pageWidth,
    y,
    4.0,
    rightMargin
  );

  const areaSummaryStr =
    unit.roofAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² Gross BUA + ${unit.roofAreaSqm} m² Roof`
      : unit.gardenAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² Gross BUA + ${unit.gardenAreaSqm} m² Garden`
      : `${unit.builtUpAreaSqm} m²`;

  const specRows: [string, string, string, string][] = [
    [
      'Unit Reference',
      `${unit.unitNo} (${unit.positionLabel})`,
      'Building / Court',
      `${unit.building} · ${unit.court}`,
    ],
    [
      'Unit Typology',
      unit.unitType,
      'Floor Elevation',
      unit.floor,
    ],
    [
      unit.roofAreaSqm > 0
        ? 'Gross Built-Up & Roof Area'
        : unit.gardenAreaSqm > 0
        ? 'Gross Built-Up & Garden Area'
        : 'Gross Built-Up Area',
      areaSummaryStr,
      'Interior Configuration',
      unit.roofAreaSqm > 0
        ? '1 Bedroom · 1 Bathroom · Living · Kitchen · Private Roof'
        : unit.bedrooms === 0
        ? `Studio · 1 Bathroom · Kitchenette · Terrace${
            unit.gardenAreaSqm > 0 ? ' · Garden' : ''
          }`
        : unit.bedrooms >= 2
        ? `${unit.bedrooms} Bedrooms · ${unit.bathrooms} Bathroom${
            unit.bathrooms > 1 ? 's' : ''
          } · Living · Kitchen · Terrace${
            unit.gardenAreaSqm > 0 ? ' · Garden' : ''
          }`
        : `1 Bedroom · 1 Bathroom · Living · Kitchen · Terrace${
            unit.gardenAreaSqm > 0 ? ' · Garden' : ''
          }`,
    ],
    [
      'Orientation & View',
      unit.view,
      'Finishing Specification',
      'Fully Finished Turnkey Standard',
    ],
    [
      'Contract Date',
      unit.formattedContractDate,
      'Delivery Date',
      unit.formattedDeliveryDate,
    ],
  ];

  const specRowH = isPaper ? 6.2 : 6.8;
  const colHalf = contentWidth / 2;
  const labelColW = 34.0;
  specRows.forEach((row, idx) => {
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y, labelColW, specRowH, 'F');
    doc.rect(margin + colHalf, y, labelColW, specRowH, 'F');

    if (idx % 2 === 1) {
      doc.setFillColor(252, 252, 253);
      doc.rect(margin + labelColW, y, colHalf - labelColW, specRowH, 'F');
      doc.rect(margin + colHalf + labelColW, y, colHalf - labelColW, specRowH, 'F');
    }

    doc.setDrawColor(229, 231, 235);
    doc.rect(margin, y, contentWidth, specRowH, 'S');
    doc.line(margin + labelColW, y, margin + labelColW, y + specRowH);
    doc.line(margin + colHalf, y, margin + colHalf, y + specRowH);
    doc.line(
      margin + colHalf + labelColW,
      y,
      margin + colHalf + labelColW,
      y + specRowH
    );

    const textY = y + 4.6;
    const valMaxW = colHalf - labelColW - 4.8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.0);
    doc.setTextColor(71, 85, 105);
    doc.text(row[0], margin + 2.5, textY);

    doc.setFont('helvetica', idx === 0 || idx === 2 ? 'bold' : 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(15, 23, 42);
    const leftVal = doc.splitTextToSize(row[1], valMaxW)[0] || row[1];
    doc.text(leftVal, margin + labelColW + 2.5, textY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.0);
    doc.setTextColor(71, 85, 105);
    doc.text(row[2], margin + colHalf + 2.5, textY);

    const isHandover = idx === 4;
    doc.setFont('helvetica', isHandover ? 'bold' : 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(
      isHandover ? 29 : 15,
      isHandover ? 78 : 23,
      isHandover ? 216 : 42
    );
    const rightVal = doc.splitTextToSize(row[3], valMaxW)[0] || row[3];
    doc.text(rightVal, margin + colHalf + labelColW + 2.5, textY);

    y += specRowH;
  });

  y += isPaper ? 4.5 : 5.5;

  // 04. Architectural Unit Plan — Enlarged Side-by-Side (1 Plan) or Full-Height Dual Plans (2 Plans)
  y = drawSectionHeader(
    doc,
    '04. ARCHITECTURAL UNIT PLAN',
    'Individual Residence Layout & Dimensions',
    margin,
    pageWidth,
    y,
    4.0,
    rightMargin
  );

  const maxPage2Y = 257.0;
  const availPlanZoneH = Math.max(105, maxPage2Y - y);

  if (isDualPlans) {
    // Give both Unit Plans the remaining height of Page 2 with 40mm bottom clearance
    const dualCardH = Math.min(availPlanZoneH, isPaper ? 128.0 : 138.0);
    const dualInnerW = halfW - 4;
    const dualInnerH = dualCardH - 11.0;

    proposalUnitPlans.slice(0, 2).forEach((fp, idx) => {
      const cx = margin + idx * (halfW + splitGap);
      doc.setFillColor(250, 250, 250);
      doc.setDrawColor(229, 231, 235);
      doc.roundedRect(cx, y, halfW, dualCardH, 2, 2, 'FD');

      doc.setFillColor(255, 255, 255);
      doc.roundedRect(cx + 2, y + 2, dualInnerW, dualInnerH, 1.4, 1.4, 'FD');

      const imgObj = loadedFloorPlans[idx];
      if (imgObj) {
        const fpW = fp.annexImageSrc
          ? fp.annexViewBoxWidth || 1200
          : fp.viewBoxWidth;
        const fpH = fp.annexImageSrc
          ? fp.annexViewBoxHeight || 1740
          : fp.viewBoxHeight;
        const aspect = fpW / fpH;
        let drawW = dualInnerW - 2.5;
        let drawH = drawW / aspect;
        if (drawH > dualInnerH - 2.5) {
          drawH = dualInnerH - 2.5;
          drawW = drawH * aspect;
        }
        const drawX = cx + 2 + (dualInnerW - drawW) / 2;
        const drawY = y + 2 + (dualInnerH - drawH) / 2;
        doc.addImage(imgObj.dataUrl, 'JPEG', drawX, drawY, drawW, drawH);
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(15, 23, 42);
      doc.text(fp.annexTitle || fp.title, cx + 2.8, y + dualInnerH + 6.0);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(29, 78, 216);
      doc.text(fp.annexBadge || fp.badge, cx + halfW - 2.8, y + dualInnerH + 6.0, {
        align: 'right',
      });
    });
  } else {
    // Side-by-side: Enlarged Unit Plan on Left (63.5%) + Room Dimensions Sidebar on Right (36.5%)
    const fp = proposalUnitPlans[0];
    const sideGap = 3.5;
    const leftPlanW = (contentWidth - sideGap) * 0.635;
    const rightSidebarW = contentWidth - sideGap - leftPlanW;
    const sideBlockH = Math.min(availPlanZoneH - 10.0, isPaper ? 122.0 : 132.0);
    const fpInnerW = leftPlanW - 5;
    const fpInnerH = sideBlockH - 10.5;

    doc.setFillColor(250, 250, 250);
    doc.setDrawColor(229, 231, 235);
    doc.roundedRect(margin, y, leftPlanW, sideBlockH, 2, 2, 'FD');

    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin + 2.5, y + 2.2, fpInnerW, fpInnerH, 1.5, 1.5, 'FD');

    const imgObj = loadedFloorPlans[0];
    if (imgObj && fp) {
      const fpW = fp.annexImageSrc
        ? fp.annexViewBoxWidth || 1200
        : fp.viewBoxWidth;
      const fpH = fp.annexImageSrc
        ? fp.annexViewBoxHeight || 1740
        : fp.viewBoxHeight;
      const aspect = fpW / fpH;
      let drawW = fpInnerW - 3;
      let drawH = drawW / aspect;
      if (drawH > fpInnerH - 3) {
        drawH = fpInnerH - 3;
        drawW = drawH * aspect;
      }
      const drawX = margin + 2.5 + (fpInnerW - drawW) / 2;
      const drawY = y + 2.2 + (fpInnerH - drawH) / 2;
      doc.addImage(imgObj.dataUrl, 'JPEG', drawX, drawY, drawW, drawH);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(15, 23, 42);
      doc.text(fp.annexTitle || fp.title, margin + 3.2, y + fpInnerH + 6.0);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(29, 78, 216);
      doc.text(fp.annexBadge || fp.badge, margin + leftPlanW - 3.2, y + fpInnerH + 6.0, {
        align: 'right',
      });
    }

    // Right Vertical Sidebar: Room Dimensions & Specs
    const sbX = margin + leftPlanW + sideGap;
    const sbHeadH = 7.0;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(229, 231, 235);
    doc.roundedRect(sbX, y, rightSidebarW, sideBlockH, 2, 2, 'FD');

    doc.setFillColor(isPaper ? 250 : 239, isPaper ? 250 : 246, isPaper ? 250 : 255);
    doc.setDrawColor(isPaper ? 229 : 191, isPaper ? 231 : 219, isPaper ? 235 : 254);
    doc.roundedRect(sbX, y, rightSidebarW, sbHeadH, 2, 2, 'FD');
    doc.rect(sbX, y + sbHeadH - 2, rightSidebarW, 2, 'F');
    doc.line(sbX, y + sbHeadH, sbX + rightSidebarW, y + sbHeadH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(23, 37, 84);
    doc.text('ROOM DIMENSIONS & SPECS', sbX + 3.0, y + 4.7);

    const visibleRooms = unit.rooms.slice(0, 6);
    const cellH = (sideBlockH - sbHeadH) / Math.max(1, visibleRooms.length);

    visibleRooms.forEach((room, idx) => {
      const cy = y + sbHeadH + idx * cellH;
      if (idx > 0) {
        doc.setDrawColor(240, 242, 245);
        doc.line(sbX, cy, sbX + rightSidebarW, cy);
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(9, 9, 11);
      doc.text(room.name, sbX + 3.0, cy + 4.4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(29, 78, 216);
      doc.text(`${room.dimensions} (${room.areaApprox})`, sbX + rightSidebarW - 3.0, cy + 4.4, {
        align: 'right',
      });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.0);
      doc.setTextColor(82, 82, 91);
      const rLines = doc.splitTextToSize(room.description, rightSidebarW - 6.0).slice(0, 3);
      doc.text(rLines, sbX + 3.0, cy + 8.0, { lineHeightFactor: 1.2 });
    });

    y += sideBlockH + 4.2;

    if (y + 14.5 <= maxPage2Y) {
      doc.setFillColor(239, 246, 255);
      doc.setDrawColor(191, 219, 254);
      doc.roundedRect(margin, y, contentWidth, 14.0, 1.8, 1.8, 'FD');

      const advTitle =
        unit.roofAreaSqm > 0
          ? `PENTHOUSE ADVANTAGE — UNIT ${unit.unitNo} (${unit.positionLabel.toUpperCase()})`
          : unit.bedrooms === 0
          ? `STUDIO ADVANTAGE — UNIT ${unit.unitNo} (${unit.positionLabel.toUpperCase()})`
          : `RESIDENCE ADVANTAGE — UNIT ${unit.unitNo} (${unit.positionLabel.toUpperCase()})`;

      const advBody =
        unit.roofAreaSqm > 0
          ? `Combines ${unit.builtUpAreaSqm} m² turnkey second-floor residence + ${unit.roofAreaSqm} m² private roof terrace in ${unit.building} (${unit.court}) with ${unit.view}.`
          : unit.bedrooms === 0
          ? `Turnkey ${unit.builtUpAreaSqm} m² Studio Residence in ${unit.building} (${unit.court}) with private terrace and ${unit.view}.`
          : `Turnkey ${unit.builtUpAreaSqm} m² residence in ${unit.building} (${unit.court}) with ${unit.view}.`;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(29, 78, 216);
      doc.text(advTitle, margin + 3.8, y + 5.0);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.3);
      doc.setTextColor(63, 63, 70);
      doc.text(advBody, margin + 3.8, y + 10.2, { maxWidth: contentWidth - 7.6 });
    }
  }

  // =========================================================================
  // PAGE 3+: UNIFIED SINGLE-COLUMN PAYMENT PLAN + RESORT PHOTO GALLERY
  // =========================================================================
  const freqMeta = getInstallmentFrequencyMeta(unit.installmentFrequency);
  const fxCaption =
    currency !== 'EGP'
      ? ` · CIB Buy (${getCibFxRateDateLabel()}): 1 ${currency}=${CURRENCY_RATES[currency].buyRateEGP.toFixed(2)} EGP`
      : '';

  const areaMeasureStr = `${unit.builtUpAreaSqm} m²`;
  const areaTypeLabelStr =
    unit.roofAreaSqm > 0
      ? `Gross BUA + ${unit.roofAreaSqm} m² Roof`
      : unit.gardenAreaSqm > 0
      ? `Gross BUA + ${unit.gardenAreaSqm} m² Garden`
      : 'Gross Built-Up Area';

  const finCards = [
    {
      label:
        unit.discountEGP > 0
          ? isCash
            ? `CASH PRICE (-${unit.discountPercent}%)`
            : `FINAL PRICE (-${unit.discountPercent}%)`
          : 'UNIT PRICE',
      val: formatPrice(unit.finalPriceEGP, currency),
      subPrefix: areaMeasureStr,
      sub:
        unit.discountEGP > 0
          ? `Gross BUA · Base ${formatPrice(unit.unitPriceEGP, currency)}`
          : areaTypeLabelStr,
      accent: true,
    },
    {
      label: isCash ? 'FULL PAYMENT (CASH)' : `DOWN PAYMENT (${unit.downPaymentPercent}%)`,
      val: formatPrice(unit.downPaymentEGP, currency),
      subPrefix: '',
      sub: `On contract (${unit.formattedContractDate})`,
      accent: false,
    },
    isCash
      ? {
          label: `CASH DISCOUNT (-${unit.cashDiscountPercent}%)`,
          val: `- ${formatPrice(unit.discountEGP, currency)}`,
          subPrefix: '',
          sub: 'Immediate cash saving',
          accent: false,
        }
      : {
          label: `${unit.numberOfInstallments} ${freqMeta.adjective.toUpperCase()} INST. (${unit.remainingPercent}%)`,
          val: `${formatPrice(unit.quarterlyInstallmentEGP, currency)}/${freqMeta.shortRate}`,
          subPrefix: '',
          sub: `Total ${formatPrice(unit.installmentsTotalEGP, currency)} (${unit.installmentYears} yrs)`,
          accent: false,
        },
    {
      label: `MAINTENANCE (${unit.maintenancePercent}%)`,
      val: formatPrice(unit.maintenanceDepositEGP, currency),
      subPrefix: '',
      sub: `Due on delivery (${unit.formattedDeliveryDate})`,
      accent: false,
    },
  ];

  finChunks.forEach((chunk, cIdx) => {
    const pageNum = 3 + cIdx;
    doc.addPage();
    let py = drawPageHeader(doc, unit, pageNum, totalPages, sdLogoAsset, mode, docTitle) - 1.2;

    if (chunk.showRoomsTop) {
      py = drawFullWidthRoomsCard(doc, unit, margin, contentWidth, py, isPaper);
    }

    const hasScheduleSection = chunk.showKpiAndDelivery || chunk.rows.length > 0;
    if (hasScheduleSection) {
      py = drawSectionHeader(
        doc,
        isCash
          ? `05. PAYMENT PLAN & CASH TERMS (${currency})`
          : `05. PAYMENT PLAN & ${unit.numberOfInstallments}-${freqMeta.scheduleHyphenated.toUpperCase()} SCHEDULE (${currency})${chunk.isContinuation ? ' — CONTINUED' : ''}`,
        isCash
          ? `${unit.cashDiscountPercent}% Cash Discount${fxCaption} · Delivery: ${unit.formattedDeliveryDate}`
          : `${unit.downPaymentPercent}% D/P · ${unit.installmentYears}-Yr Plan${fxCaption} · Delivery: ${unit.formattedDeliveryDate}`,
        margin,
        pageWidth,
        py,
        2.8,
        rightMargin
      );
    }

    if (chunk.showKpiAndDelivery) {
      const finCardH = 15.0;
      finCards.forEach((fc, i) => {
        const fx = margin + i * (fourColW + fourColGap);
        if (fc.accent) {
          doc.setFillColor(239, 246, 255);
          doc.setDrawColor(147, 197, 253);
        } else {
          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(229, 231, 235);
        }
        doc.roundedRect(fx, py, fourColW, finCardH, 1.5, 1.5, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.8);
        doc.setTextColor(
          fc.accent ? 29 : 100,
          fc.accent ? 78 : 116,
          fc.accent ? 216 : 139
        );
        doc.text(fc.label, fx + 2.5, py + 4.3);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(fc.val.length > 16 ? 7.2 : 8.0);
        doc.setTextColor(15, 23, 42);
        doc.text(fc.val, fx + 2.4, py + 9.8);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.5);
        doc.setTextColor(100, 116, 139);
        if (fc.subPrefix) {
          doc.text(fc.subPrefix, fx + 2.4, py + 13.8);
          const prefixW = doc.getTextWidth(fc.subPrefix);
          doc.text(fc.sub, fx + 2.4 + prefixW + 1.6, py + 13.8, {
            maxWidth: fourColW - 4.4 - prefixW - 1.6,
          });
        } else {
          doc.text(fc.sub, fx + 2.4, py + 13.8, { maxWidth: fourColW - 4.8 });
        }
      });
      py += finCardH + 2.2;

      if (isCash) {
        const cashBoxH = 20.0;
        doc.setFillColor(239, 246, 255);
        doc.setDrawColor(191, 219, 254);
        doc.roundedRect(margin, py, contentWidth, cashBoxH, 1.5, 1.5, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.0);
        doc.setTextColor(15, 23, 42);
        doc.text(
          `Cash Payment Terms — ${unit.cashDiscountPercent}% Cash Discount Applied`,
          margin + 3.5,
          py + 6.2
        );
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(71, 85, 105);
        doc.text(
          `One full payment of ${formatPrice(unit.finalPriceEGP, currency)} at contract signing (${unit.formattedContractDate}). Maintenance deposit of ${formatPrice(unit.maintenanceDepositEGP, currency)} (${unit.maintenancePercent}%) is due on delivery (${unit.formattedDeliveryDate}).`,
          margin + 3.5,
          py + 11.8,
          { maxWidth: contentWidth - 7 }
        );
        py += cashBoxH + 3.5;
      } else {
        const stripH = 6.8;
        doc.setFillColor(239, 246, 255);
        doc.setDrawColor(191, 219, 254);
        doc.roundedRect(margin, py, contentWidth, stripH, 1.4, 1.4, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.4);
        doc.setTextColor(15, 23, 42);
        doc.text('Delivery Date:', margin + 3.0, py + 4.4);
        doc.setTextColor(29, 78, 216);
        doc.text(
          unit.formattedDeliveryDate,
          margin + 3.0 + doc.getTextWidth('Delivery Date: ') + 0.5,
          py + 4.4
        );

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.1);
        doc.setTextColor(63, 63, 70);
        doc.text(
          `Paid by delivery: ${unit.paidByDeliveryPercent}% (${unit.downPaymentPercent}% D/P + ${unit.preDeliveryInstallmentsCount} ${freqMeta.shortCount}) · Post-delivery: ${unit.postDeliveryPercent}% (${unit.postDeliveryInstallmentsCount} ${freqMeta.shortCount})`,
          margin + contentWidth - 3.0,
          py + 4.4,
          { align: 'right' }
        );
        py += stripH + 2.2;
      }
    }

    const bottomSafeY = pageHeight - (isPaper ? 13.5 : 12.0);
    const galleryNeedH = chunk.showGallery ? galImgH * 2 + 16.5 : 0;

    if (chunk.rows.length > 0) {
      const availForTable = Math.max(30, bottomSafeY - galleryNeedH - py - 1.8);
      py =
        drawSingleColumnScheduleTablePdf(
          doc,
          chunk.rows,
          chunk.showTotalRow,
          unit,
          currency,
          margin,
          contentWidth,
          py,
          availForTable,
          isPaper
        ) + 2.6;
    }

    if (chunk.showGallery) {
      py = drawSectionHeader(
        doc,
        `06. RESORT & ${unit.court.toUpperCase()} PHOTO GALLERY`,
        `Delivered Resort Lagoons & ${proposalGallery.courtRowLabel}`,
        margin,
        pageWidth,
        py,
        2.0,
        rightMargin
      );

      // Row 1: Delivered Veranda Resort (3 photos)
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.8);
      doc.setTextColor(35, 61, 114);
      doc.text(proposalGallery.deliveredRowLabel.toUpperCase(), margin, py + 2.2);
      py += 3.3;

      for (let idx = 0; idx < 3; idx++) {
        const gx = margin + idx * (galCellW + galColGap);
        const gy = py;
        const imgData = galleryImgDataList[idx];

        doc.setFillColor(250, 250, 250);
        doc.setDrawColor(228, 228, 231);
        doc.roundedRect(gx, gy, galCellW, galImgH, 1.4, 1.4, 'FD');

        if (imgData) {
          doc.addImage(imgData, 'JPEG', gx, gy, galCellW, galImgH);
        }

        doc.setDrawColor(220, 220, 226);
        doc.roundedRect(gx, gy, galCellW, galImgH, 1.4, 1.4, 'S');
      }
      py += galImgH + 2.2;

      // Row 2: Court-Matched Construction Progress (3 photos)
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.8);
      doc.setTextColor(35, 61, 114);
      doc.text(proposalGallery.courtRowLabel.toUpperCase(), margin, py + 2.2);
      py += 3.3;

      for (let idx = 0; idx < 3; idx++) {
        const gx = margin + idx * (galCellW + galColGap);
        const gy = py;
        const imgData = galleryImgDataList[3 + idx];

        doc.setFillColor(250, 250, 250);
        doc.setDrawColor(228, 228, 231);
        doc.roundedRect(gx, gy, galCellW, galImgH, 1.4, 1.4, 'FD');

        if (imgData) {
          doc.addImage(imgData, 'JPEG', gx, gy, galCellW, galImgH);
        }

        doc.setDrawColor(220, 220, 226);
        doc.roundedRect(gx, gy, galCellW, galImgH, 1.4, 1.4, 'S');
      }
    }
  });

  if (options?.autoPrint) {
    doc.autoPrint();
  }

  const docName = options?.docName || 'Offer';
  const filename = `Veranda_${unit.unitNo}_${docName}_${currency}${isCustomer ? ' - Customer Copy' : isPaper ? ' - Plain' : ' - Branded'}.pdf`;
  const pdfBlob = doc.output('blob');
  return { blob: pdfBlob, filename };
}

export async function generateExecutiveProposalPDF(
  currency: CurrencyCode,
  yieldParams: YieldParams = DEFAULT_YIELD_PARAMS,
  unit: UnitDetails = PRIMARY_UNIT,
  mode: LetterheadOutputMode = 'pdf'
): Promise<string> {
  const { blob, filename } = await buildExecutiveProposalPdfBlob(
    currency,
    yieldParams,
    unit,
    { mode }
  );
  triggerBlobDownload(blob, filename);
  return filename;
}

export async function printAndSaveProposal(
  currency: CurrencyCode,
  yieldParams: YieldParams = DEFAULT_YIELD_PARAMS,
  unit: UnitDetails = PRIMARY_UNIT
): Promise<string> {
  const filename = await generateExecutiveProposalPDF(currency, yieldParams, unit);
  try {
    window.print();
  } catch {
    // Ignored in sandboxed iframes
  }
  return filename;
}

/** Standalone Payment Plan PDF — full-width single-column schedule on native Selena Development letterhead. */
export async function buildPaymentPlanPdfBlob(
  currency: CurrencyCode,
  rawUnit: UnitDetails = PRIMARY_UNIT,
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const unit = normalizeUnitDeliveryAndSchedule(rawUnit);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const freqMeta = getInstallmentFrequencyMeta(unit.installmentFrequency);
  const isCash = unit.paymentMode === 'cash';
  const docTitle = isCash ? 'Cash Payment Summary' : 'Payment Plan';
  const isCustomer = mode === 'customer';
  const isPaper = mode !== 'pdf';
  const margin = isCustomer ? 38.1 : 25.4;
  const rightMargin = isCustomer ? 12.7 : 25.4;
  const pageW = 210;
  const pageH = 297;
  const contentW = pageW - margin - rightMargin;
  const money = (v: number) => formatPrice(v, currency);
  const pct = (v: number) =>
    `${unit.finalPriceEGP > 0 ? ((v / unit.finalPriceEGP) * 100).toFixed(2) : '0.00'}%`;
  const BLACK: [number, number, number] = [0, 0, 0];
  const BLUE: [number, number, number] = isPaper ? BLACK : [29, 78, 216];
  const NAVY: [number, number, number] = isPaper ? BLACK : [35, 61, 114];
  const INK: [number, number, number] = isPaper ? BLACK : [9, 9, 11];
  const BODY: [number, number, number] = isPaper ? BLACK : [63, 63, 70];
  const MUTED: [number, number, number] = isPaper ? BLACK : [113, 113, 122];
  const LINE: [number, number, number] = [229, 231, 235];

  if (isPaper) {
    const origSetTextColor = doc.setTextColor.bind(doc);
    doc.setTextColor = (() => origSetTextColor(0, 0, 0)) as typeof doc.setTextColor;
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const selenaLhLogo = isPaper ? null : await loadBrandLogoPngDataUrl(origin, 900);

  const drawTopLetterhead = () => {
    drawBrandHeaderPdf(doc, {
      logoData: selenaLhLogo,
      margin,
      rightMargin,
      pageWidth: pageW,
      topY: 15.0,
      isPaper,
    });
  };

  drawTopLetterhead();

  const equalInstallmentsLabel =
    unit.installmentFrequency === 'Quarterly'
      ? `${unit.numberOfInstallments} Equal Quarters`
      : `${unit.numberOfInstallments} Equal ${freqMeta.pluralLabel}`;

  // Top of masthead title: Branded 35.0mm (15mm top + 10mm logo + 10mm gap) / Plain 40.0mm
  const oy = isPaper ? 24.5 : 19.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text(`UNIT ${unit.unitNo}`, pageW - rightMargin, 14 + oy, { align: 'right' });
  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...MUTED);
  doc.text(unit.unitType, pageW - rightMargin, 18.2 + oy, { align: 'right' });

  doc.setFont('times', 'bold');
  doc.setFontSize(15.5);
  doc.setTextColor(...INK);
  doc.text(docTitle, margin, 15.5 + oy);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...(isPaper ? INK : MUTED));
  const fx =
    currency !== 'EGP'
      ? ` · CIB Buy (${getCibFxRateDateLabel()}): 1 ${currency} = ${CURRENCY_RATES[currency].buyRateEGP.toFixed(2)} EGP`
      : '';
  doc.text(
    isCash
      ? `${unit.cashDiscountPercent}% Cash Discount · Full payment at contract · All amounts in ${currency}${fx}`
      : `${unit.downPaymentPercent}% Down Payment · ${unit.installmentYears} ${unit.installmentYears === 1 ? 'Year' : 'Years'} (${equalInstallmentsLabel}) · All amounts in ${currency}${fx}`,
    margin,
    20.0 + oy
  );
  doc.setDrawColor(...(isPaper ? INK : NAVY));
  doc.setLineWidth(0.45);
  doc.line(margin, 22.0 + oy, margin + contentW, 22.0 + oy);
  doc.setLineWidth(0.2);

  // ── Four summary cards ───────────────────────────────────────
  let y = 25.2 + oy;
  const gap = 3;
  const cw = (contentW - gap * 3) / 4;
  const ch = 17.0;
  const cards: {
    label: string;
    val: string;
    sub: string;
    sub2?: string;
    fill: [number, number, number];
    border: [number, number, number];
    labelCol: [number, number, number];
  }[] = [
    {
      label: unit.discountEGP > 0 ? `FINAL PRICE (-${unit.discountPercent}%)` : 'UNIT PRICE',
      val: money(unit.finalPriceEGP),
      sub: unit.discountEGP > 0 ? `Unit Price: ${money(unit.unitPriceEGP)}` : `${unit.builtUpAreaSqm} m² Gross BUA`,
      sub2: unit.discountEGP > 0 ? `${unit.builtUpAreaSqm} m² Gross BUA` : undefined,
      fill: [239, 246, 255],
      border: [191, 219, 254],
      labelCol: BLUE,
    },
    {
      label: `DOWN PAYMENT (${unit.downPaymentPercent}%)`,
      val: money(unit.downPaymentEGP),
      sub: `Contract: ${unit.formattedContractDate}`,
      fill: [250, 250, 250],
      border: LINE,
      labelCol: MUTED,
    },
    {
      label: `${unit.numberOfInstallments} ${freqMeta.pluralLabel.toUpperCase()}`,
      val: `${money(unit.quarterlyInstallmentEGP)} / ${freqMeta.shortRate}`,
      sub: `Total: ${money(unit.installmentsTotalEGP)}`,
      fill: [250, 250, 250],
      border: LINE,
      labelCol: MUTED,
    },
    {
      label: `MAINTENANCE (${unit.maintenancePercent}%)`,
      val: money(unit.maintenanceDepositEGP),
      sub: `Due on Delivery (${unit.formattedDeliveryDate})`,
      fill: [250, 250, 250],
      border: LINE,
      labelCol: MUTED,
    },
  ];
  const cashCards: typeof cards = [
    {
      label: 'UNIT PRICE',
      val: money(unit.unitPriceEGP),
      sub: `${unit.builtUpAreaSqm} m² Gross BUA`,
      fill: [250, 250, 250],
      border: LINE,
      labelCol: MUTED,
    },
    {
      label: `CASH DISCOUNT (-${unit.cashDiscountPercent}%)`,
      val: `- ${money(unit.discountEGP)}`,
      sub: 'Standard cash discount',
      fill: [250, 250, 250],
      border: LINE,
      labelCol: MUTED,
    },
    {
      label: 'FULL PAYMENT (CASH)',
      val: money(unit.finalPriceEGP),
      sub: `Due at contract: ${unit.formattedContractDate}`,
      fill: [239, 246, 255],
      border: [191, 219, 254],
      labelCol: BLUE,
    },
    {
      label: `MAINTENANCE (${unit.maintenancePercent}%)`,
      val: money(unit.maintenanceDepositEGP),
      sub: `Due on Delivery (${unit.formattedDeliveryDate})`,
      fill: [250, 250, 250],
      border: LINE,
      labelCol: MUTED,
    },
  ];
  (isCash ? cashCards : cards).forEach((c, i) => {
    const x = margin + i * (cw + gap);
    doc.setFillColor(...c.fill);
    doc.setDrawColor(...c.border);
    doc.roundedRect(x, y, cw, ch, 1.6, 1.6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.8);
    doc.setTextColor(...c.labelCol);
    doc.text(c.label, x + 2.8, y + 4.3);
    doc.setFontSize(c.val.length > 20 ? 7.3 : 8.4);
    doc.setTextColor(...INK);
    doc.text(c.val, x + 2.8, y + 9.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.7);
    doc.setTextColor(...MUTED);
    doc.text(c.sub, x + 2.8, y + 13.4);
    if (c.sub2) doc.text(c.sub2, x + 2.8, y + 16.0);
  });
  y += ch + 3;

  if (!isCash) {
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
    doc.roundedRect(margin, y, contentW, 7.2, 1.6, 1.6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.0);
    doc.setTextColor(...INK);
    doc.text('Delivery Date:', margin + 3, y + 4.7);
    doc.setTextColor(...BLUE);
    doc.text(
      unit.formattedDeliveryDate,
      margin + 3 + doc.getTextWidth('Delivery Date: ') + 0.5,
      y + 4.7
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...BODY);
    doc.text(
      `Paid by delivery: ${unit.paidByDeliveryPercent}% (${unit.downPaymentPercent}% D/P + ${unit.preDeliveryInstallmentsCount} ${freqMeta.shortCount})  ·  Post-delivery: ${unit.postDeliveryPercent}% (${unit.postDeliveryInstallmentsCount} ${freqMeta.shortCount})`,
      margin + contentW - 3,
      y + 4.7,
      { align: 'right' }
    );
    y += 9.8;
  } else {
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
    doc.roundedRect(margin, y, contentW, 18, 1.6, 1.6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...INK);
    doc.text('Cash payment — one full payment', margin + 4, y + 6.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...BODY);
    doc.text(
      `The full amount of ${money(unit.finalPriceEGP)} is payable at contract signing. Maintenance deposit of ${money(unit.maintenanceDepositEGP)} is due on delivery (${unit.formattedDeliveryDate}).`,
      margin + 4,
      y + 12.2,
      { maxWidth: contentW - 8 }
    );
    y += 21.5;
  }

  const footerReserve = isPaper ? 12.5 : 11;

  // ── Full-Width Single-Column Schedule Table (28% Left | 20% Center | 20% Center | 14% Right | 18% Right) ──
  if (!isCash) {
    const totalRows = unit.schedule.length + 1;
    const col1LeftX = margin + 3.5;
    const col2CenterX = margin + contentW * 0.38;
    const col3CenterX = margin + contentW * 0.58;
    const col4RightX = margin + contentW * 0.82 - 2.5;
    const col5RightX = margin + contentW - 3.5;

    const headH = 6.2;
    const availFirstPageH = pageH - footerReserve - y - headH - 2;
    const fitsSinglePage = totalRows <= 30;
    const rowH = fitsSinglePage
      ? Math.max(5.2, Math.min(6.6, availFirstPageH / Math.max(1, totalRows)))
      : 5.8;
    const fs = Math.min(7.2, Math.max(6.0, rowH * 1.12));

    const drawTableHeader = (topY: number) => {
      doc.setFillColor(244, 244, 245);
      doc.setDrawColor(...LINE);
      doc.rect(margin, topY, contentW, headH, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(39, 39, 42);
      doc.text('Description', col1LeftX, topY + 4.2);
      doc.text('Due Date', col2CenterX, topY + 4.2, { align: 'center' });
      doc.text(freqMeta.tableColumn, col3CenterX, topY + 4.2, { align: 'center' });
      doc.text('% of Unit Price', col4RightX, topY + 4.2, { align: 'right' });
      doc.text(`Amount (${currency})`, col5RightX, topY + 4.2, { align: 'right' });
      return topY + headH;
    };

    let sy = drawTableHeader(y);

    unit.schedule.forEach((item, ri) => {
      if (sy + rowH > pageH - footerReserve - 2) {
        doc.addPage();
        drawTopLetterhead();
        sy = drawTableHeader(isPaper ? 37.0 : 25.2);
      }

      if (item.isDeliveryMilestone) {
        doc.setFillColor(239, 246, 255);
        doc.rect(margin, sy, contentW, rowH, 'F');
      } else if (ri % 2 === 1) {
        doc.setFillColor(250, 250, 250);
        doc.rect(margin, sy, contentW, rowH, 'F');
      }
      doc.setDrawColor(...LINE);
      doc.rect(margin, sy, contentW, rowH, 'S');

      const ty = sy + rowH * 0.68;
      doc.setFontSize(fs);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(24, 24, 27);
      doc.text(formatInstallmentLabelEn(item.installmentNumber), col1LeftX, ty);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(82, 82, 91);
      doc.text(item.formattedDueDate, col2CenterX, ty, { align: 'center' });

      if (item.isDeliveryMilestone) {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...BLUE);
        doc.text(`${item.quarter} · Delivery`, col3CenterX, ty, { align: 'center' });
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(82, 82, 91);
        doc.text(item.quarter, col3CenterX, ty, { align: 'center' });
      }

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...MUTED);
      doc.text(pct(item.amountEGP), col4RightX, ty, { align: 'right' });

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...INK);
      doc.text(money(item.amountEGP), col5RightX, ty, { align: 'right' });
      sy += rowH;
    });

    if (sy + rowH > pageH - footerReserve - 1) {
      doc.addPage();
      drawTopLetterhead();
      sy = drawTableHeader(isPaper ? 37.0 : 25.2);
    }

    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(147, 197, 253);
    doc.rect(margin, sy, contentW, rowH + 0.5, 'FD');
    const totY = sy + (rowH + 0.5) * 0.68;
    doc.setFontSize(fs);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...NAVY);
    doc.text(`Total Instalments (${unit.numberOfInstallments})`, col1LeftX, totY);
    doc.text(`${unit.remainingPercent.toFixed(2)}%`, col4RightX, totY, {
      align: 'right',
    });
    doc.setTextColor(...INK);
    doc.text(money(unit.installmentsTotalEGP), col5RightX, totY, {
      align: 'right',
    });
  }

  // ── Official Native Selena Development Footer on every page ──
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    const pageTag = totalPages > 1 ? ` · Page ${p} of ${totalPages}` : '';
    drawBrandFooterPdf(doc, {
      pageWidth: pageW,
      pageHeight: pageH,
      margin,
      rightMargin,
      extraMetaText: `Selena Development · Veranda Sahl Hasheesh · ${docTitle} · Unit ${unit.unitNo}${pageTag}`,
      isPaper,
    });
  }

  const modeSuffix = isCustomer ? ' - Customer Copy' : isPaper ? ' - Plain' : '';
  const currencyTag = currency !== 'EGP' ? ` (${currency})` : '';
  const filename = isCash
    ? `Cash Payment Summary - ${unit.unitNo}${currencyTag}${modeSuffix}.pdf`
    : `Veranda_${unit.unitNo}_Payment_Plan_${currency}${modeSuffix}.pdf`;
  return { blob: doc.output('blob'), filename };
}

export async function generatePaymentPlanPDF(
  currency: CurrencyCode,
  unit: UnitDetails = PRIMARY_UNIT,
  _layout: 'single' | 'double' = 'single',
  mode: LetterheadOutputMode = 'pdf'
): Promise<string> {
  const { blob, filename } = await buildPaymentPlanPdfBlob(currency, unit, mode);
  triggerBlobDownload(blob, filename);
  return filename;
}

export const downloadPaymentPlanPdf = generatePaymentPlanPDF;
