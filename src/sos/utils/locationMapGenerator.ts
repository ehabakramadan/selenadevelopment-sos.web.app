import { jsPDF } from 'jspdf';
import { LetterheadOutputMode } from './letterhead';

export const LOCATION_MAP_IMAGE_PATH = '/assets/veranda-location-map-base.jpg?v=52';

const DISTANCE_ROWS: { label: string; distance: string }[] = [
  { label: "HURGHADA INT'L AIRPORT", distance: '23 KM' },
  { label: 'SOMABAY', distance: '35 KM' },
  { label: 'SAFAGA', distance: '40 KM' },
  { label: 'EL GOUNA', distance: '55 KM' },
  { label: 'CAIRO', distance: '480 KM' },
];

// Minimal, understated landmark labels aligned to the elevated Sahl Hasheesh architectural base map
const MUTED_MAP_LABELS: { x: number; y: number; lines: string[]; onGreen?: boolean; onWater?: boolean }[] = [
  { x: 152.0, y: 58.0, lines: ['Sahl Hasheesh', 'Golf Course'], onGreen: true },
  { x: 205.5, y: 48.0, lines: ['Arrival', 'Piazza'] },
  { x: 206.0, y: 74.5, lines: ['Old Town'] },
  { x: 228.5, y: 86.0, lines: ['Old Town Pier'], onWater: true },
  { x: 174.0, y: 112.0, lines: ['Baron Palace'] },
  { x: 224.0, y: 122.0, lines: ['Sahl Hasheesh', 'Bay'], onWater: true },
  { x: 224.5, y: 168.5, lines: ['Sawari', 'Marina'] },
];

function buildMapInfrastructureSvg(): string {
  const mutedLabelsSvg = MUTED_MAP_LABELS.map((lbl) => {
    const fillColor = lbl.onWater
      ? 'rgba(240, 250, 252, 0.92)'
      : lbl.onGreen
        ? 'rgba(248, 252, 248, 0.96)'
        : '#3d4654';
    const haloAttrs = lbl.onWater
      ? 'stroke="rgba(14, 52, 82, 0.55)" stroke-width="0.5" paint-order="stroke"'
      : lbl.onGreen
        ? 'stroke="rgba(62, 88, 62, 0.6)" stroke-width="0.5" paint-order="stroke"'
        : 'stroke="rgba(245, 243, 238, 0.9)" stroke-width="0.6" paint-order="stroke"';
    const tspans = lbl.lines
      .map(
        (line, i) =>
          `<tspan x="${lbl.x}" dy="${i === 0 ? 0 : 2.8}">${line}</tspan>`
      )
      .join('');
    return `<text x="${lbl.x}" y="${lbl.y}" text-anchor="middle" fill="${fillColor}" ${haloAttrs} font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif" font-size="2.25" font-weight="600" letter-spacing="0.08">${tspans}</text>`;
  }).join('\n        ');

  return `
    <svg class="map-infra-overlay" viewBox="0 0 297 210" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <!-- Veranda label: left-aligned at safe margin (never clipped), accent bar, hairline leader & target dot on plot -->
      <g>
        <rect x="11.0" y="88.0" width="0.85" height="12.6" rx="0.42" fill="#0b8e92" />
        <text x="13.8" y="95.4" text-anchor="start" fill="#162c52" stroke="rgba(245,243,238,0.88)" stroke-width="1.0" paint-order="stroke"
          font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif" font-size="7.0" font-weight="800" letter-spacing="0.08">Veranda</text>
        <text x="13.8" y="99.6" text-anchor="start" fill="#0b8e92" stroke="rgba(245,243,238,0.85)" stroke-width="0.7" paint-order="stroke"
          font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif" font-size="2.05" font-weight="700" letter-spacing="0.48">SAHL HASHEESH</text>
        <line x1="50.5" y1="94.5" x2="124.5" y2="94.5" stroke="#162c52" stroke-width="0.34" opacity="0.82" />
        <circle cx="127.0" cy="94.5" r="3.1" fill="rgba(11, 142, 146, 0.22)" />
        <circle cx="127.0" cy="94.5" r="1.45" fill="#0b8e92" stroke="#ffffff" stroke-width="0.55" />
      </g>

      <!-- Minimal Understated District & Bay Labels -->
      <g>
        ${mutedLabelsSvg}
      </g>
    </svg>`;
}

export function buildLocationMapHtml(
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  _mode: LetterheadOutputMode = 'pdf'
): string {
  const imgUrl = `${origin}${LOCATION_MAP_IMAGE_PATH}`;

  const distanceRowsHtml = DISTANCE_ROWS.map(
    (r) => `
      <div class="key-row">
        <span class="key-dot"></span>
        <span class="key-lbl">${r.label}</span>
        <span class="key-leader"></span>
        <span class="key-dist">${r.distance}</span>
      </div>`
  ).join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Veranda Location Map</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-rendering: geometricPrecision;
  }
  .a4-page {
    width: 297mm;
    height: 210mm;
    margin: 0 auto;
    padding: 0;
    background: #f5f2ea;
    position: relative;
    overflow: hidden;
  }
  .map-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .map-infra-overlay {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 2;
    pointer-events: none;
    display: block;
  }

  /* Top-Left Vector Title Block */
  .title-block {
    position: absolute;
    left: 11mm;
    top: 11mm;
    z-index: 5;
  }
  .title-eyebrow {
    font-size: 8.4pt;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #0b8e92;
    line-height: 1.2;
    margin-bottom: 1.2mm;
  }
  .title-main {
    font-size: 25pt;
    font-weight: 800;
    letter-spacing: -0.025em;
    color: #162c52;
    line-height: 1.05;
    margin: 0;
  }

  /* Hurghada–Safaga Highway Label pointing directly onto the champagne-gold dual carriageway */
  .highway-tag {
    position: absolute;
    left: 11mm;
    top: 53mm;
    z-index: 5;
    display: inline-flex;
    align-items: center;
    gap: 2.2mm;
  }
  .highway-text {
    font-size: 7.2pt;
    font-weight: 800;
    letter-spacing: 0.05em;
    color: #162c52;
    line-height: 1.25;
    text-align: left;
    white-space: nowrap;
  }
  .highway-pointer {
    display: inline-flex;
    align-items: center;
  }
  .highway-line {
    width: 39mm;
    height: 0.42mm;
    background: #162c52;
    opacity: 0.65;
  }
  .highway-tip {
    width: 2.2mm;
    height: 2.2mm;
    border-radius: 50%;
    background: #0b8e92;
    border: 0.45mm solid #ffffff;
    box-shadow: 0 0 0 0.4mm rgba(11, 142, 146, 0.25);
  }

  /* Bottom-Left Vector Distance Key Card */
  .distance-card {
    position: absolute;
    left: 10mm;
    bottom: 11mm;
    width: 66mm;
    z-index: 6;
    padding: 0 0 0 4mm;
    border-left: 0.6mm solid #0b8e92;
  }
  .key-title {
    font-size: 5.4pt;
    font-weight: 800;
    letter-spacing: 0.2em;
    color: #0b8e92;
    margin-bottom: 1.2mm;
  }
  .key-row {
    display: flex;
    align-items: center;
    gap: 1.6mm;
    padding: 1.25mm 0;
  }
  .key-dot {
    display: none;
    width: 1.5mm;
    height: 1.5mm;
    border-radius: 50%;
    background: #0b8e92;
    flex-shrink: 0;
  }
  .key-lbl {
    font-size: 6.7pt;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: #0f2342;
    white-space: nowrap;
  }
  .key-leader {
    flex: 1 1 auto;
    border-bottom: 0.15mm solid rgba(22, 44, 82, 0.18);
    transform: translateY(-0.25mm);
    min-width: 2.5mm;
  }
  .key-dist {
    font-size: 7pt;
    font-weight: 800;
    color: #0f2342;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  /* Crisp White RED SEA Watermark Over Deep Turquoise Water */
  .red-sea-label {
    position: absolute;
    right: 12mm;
    top: 100mm;
    z-index: 5;
    font-size: 14pt;
    font-weight: 700;
    letter-spacing: 0.38em;
    text-indent: 0.38em;
    line-height: 1;
    color: rgba(255, 255, 255, 0.62);
    text-transform: uppercase;
    white-space: nowrap;
  }

  /* Top-Right Crisp White Vector North Arrow on Turquoise Ocean */
  .north-compass {
    position: absolute;
    right: 12mm;
    top: 10mm;
    width: 19mm;
    height: 25mm;
    z-index: 5;
  }
</style>
</head>
<body>
  <div class="a4-page">
    <img class="map-bg" src="${imgUrl}" alt="Veranda Location Map" />
    ${buildMapInfrastructureSvg()}

    <div class="title-block">
      <div class="title-eyebrow">SAHL HASHEESH · RED SEA · EGYPT</div>
      <h1 class="title-main">Location Map</h1>
    </div>

    <div class="highway-tag">
      <span class="highway-text">HURGHADA — SAFAGA<br />HIGHWAY</span>
      <span class="highway-pointer">
        <span class="highway-line"></span>
        <span class="highway-tip"></span>
      </span>
    </div>

    <div class="distance-card">
      <div class="key-title">DISTANCE FROM VERANDA</div>
      ${distanceRowsHtml}
    </div>

    <div class="red-sea-label">RED SEA</div>

    <svg class="north-compass" viewBox="0 0 80 104" fill="none">
      <text x="40" y="18" text-anchor="middle" fill="#ffffff" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="2">N</text>
      <circle cx="40" cy="62" r="29" stroke="rgba(255,255,255,0.68)" stroke-width="1.3" />
      <circle cx="40" cy="62" r="25" stroke="rgba(255,255,255,0.32)" stroke-width="0.9" />
      <polygon points="40,32 47,68 40,61" fill="#ffffff" />
      <polygon points="40,32 33,68 40,61" fill="rgba(255,255,255,0.48)" />
    </svg>
  </div>
</body>
</html>`;
}

async function loadImageAsDataUrl(url: string): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 2528;
        canvas.height = img.naturalHeight || 1696;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.fillStyle = '#f5f2ea';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.94),
          width: canvas.width,
          height: canvas.height,
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Failed to load Location Map image'));
    img.src = url;
  });
}

export async function buildLocationMapPdfBlob(
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  _mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });
  const pageW = 297;
  const pageH = 210;

  const imgData = await loadImageAsDataUrl(`${origin}${LOCATION_MAP_IMAGE_PATH}`);
  const imgRatio = imgData.width / imgData.height;
  const pageRatio = pageW / pageH;

  let drawW = pageW;
  let drawH = pageH;
  let drawX = 0;
  let drawY = 0;
  if (imgRatio > pageRatio) {
    drawH = pageH;
    drawW = drawH * imgRatio;
    drawX = (pageW - drawW) / 2;
  } else {
    drawW = pageW;
    drawH = drawW / imgRatio;
    drawY = (pageH - drawH) / 2;
  }

  doc.addImage(imgData.dataUrl, 'JPEG', drawX, drawY, drawW, drawH, undefined, 'FAST');

  // 1. Veranda label: left-aligned at safe margin (never clipped)
  doc.setFillColor(11, 142, 146);
  doc.rect(11.0, 88.0, 0.85, 12.6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(22, 44, 82);
  doc.text('Veranda', 13.8, 95.4, { align: 'left' });
  doc.setFontSize(5.8);
  doc.setTextColor(11, 142, 146);
  doc.text('SAHL HASHEESH', 13.8, 99.6, { align: 'left', charSpace: 0.48 });
  doc.setDrawColor(22, 44, 82);
  doc.setLineWidth(0.32);
  doc.line(50.5, 94.5, 124.5, 94.5);
  doc.setFillColor(11, 142, 146);
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.55);
  doc.circle(127.0, 94.5, 1.45, 'FD');

  // 2. Classic map-integrated landmark labels
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.0);
  MUTED_MAP_LABELS.forEach((lbl) => {
    if (lbl.onWater) {
      doc.setTextColor(240, 250, 252);
    } else if (lbl.onGreen) {
      doc.setTextColor(248, 252, 248);
    } else {
      doc.setTextColor(61, 70, 84);
    }
    lbl.lines.forEach((line, idx) => {
      doc.text(line, lbl.x, lbl.y + idx * 2.8, { align: 'center' });
    });
  });

  // 3. Top-Left Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(11, 142, 146);
  doc.text('SAHL HASHEESH · RED SEA · EGYPT', 11, 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(23);
  doc.setTextColor(22, 44, 82);
  doc.text('Location Map', 11, 27);

  // 4. Highway Callout pointing onto Hurghada–Safaga Road
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(22, 44, 82);
  doc.text('HURGHADA — SAFAGA', 11, 55.2, { align: 'left' });
  doc.text('HIGHWAY', 11, 58.6, { align: 'left' });
  doc.setDrawColor(22, 44, 82);
  doc.setLineWidth(0.42);
  doc.line(52, 56.4, 89.5, 56.4);
  doc.setFillColor(11, 142, 146);
  doc.circle(90.2, 56.4, 1.15, 'F');

  // 5. Bottom-Left Distance Key (boxless)
  const keyX = 10;
  const keyW = 66;
  const keyH = 34;
  const keyY = pageH - 11 - keyH;
  doc.setFillColor(11, 142, 146);
  doc.rect(keyX, keyY, 0.6, keyH, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.4);
  doc.setTextColor(11, 142, 146);
  doc.text('DISTANCE FROM VERANDA', keyX + 4, keyY + 3.8, { charSpace: 0.4 });
  DISTANCE_ROWS.forEach((r, idx) => {
    const ry = keyY + 10.4 + idx * 5.7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(15, 35, 66);
    doc.text(r.label, keyX + 4, ry);
    doc.text(r.distance, keyX + keyW - 1, ry, { align: 'right' });
    doc.setDrawColor(205, 214, 226);
    doc.setLineWidth(0.15);
    doc.line(keyX + 4, ry + 1.7, keyX + keyW - 1, ry + 1.7);
  });

  // 6. White RED SEA Watermark & North Compass over deep turquoise sea
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(195, 228, 234);
  doc.text('R E D   S E A', pageW - 9, 165, { align: 'right' });

  const cx = pageW - 16;
  const cy = 18;
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.35);
  doc.circle(cx, cy, 5.5, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('N', cx, cy - 7.2, { align: 'center' });
  doc.setFillColor(255, 255, 255);
  doc.triangle(cx, cy - 7, cx + 2, cy + 1.8, cx, cy, 'F');

  return {
    blob: doc.output('blob'),
    filename: 'Veranda_Location_Map.pdf',
  };
}
