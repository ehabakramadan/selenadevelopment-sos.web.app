import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  CurrencyCode,
  FloorPlanSpec,
  MasterplanMarkerSpec,
  PaymentItem,
  UnitDetails,
} from '../types/proposal';
import {
  CURRENCY_RATES,
  formatBuildingDisplayName,
  getCourtForBuilding,
  formatMasterplanBadgeLabel,
  getCibFxRateDateLabel,
  getProposalUnitPlans,
  pickProposalGallery6Photos,
  toPaperUnitPlanSrc,
  getMasterplanMarkerForBuilding,
  MASTERPLAN_2100_BUILDINGS,
  normalizeUnitDeliveryAndSchedule,
} from '../data/resaleData';
import {
  formatInstallmentLabelEn,
  formatPrice,
  getInstallmentFrequencyMeta,
} from './formatters';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';
import {
  DESTINATION_HERO_PHOTO,
  PROJECT_HERO_PHOTO,
} from './pdfGenerator';
import { calculateRentalYield, DEFAULT_YIELD_PARAMS, getUnitBenchmarks, MARKET_BENCHMARKS, YieldParams } from './yieldCalculator';

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function resolveUrl(src: string, origin: string): string {
  if (!src) return '';
  if (src.startsWith('http') || src.startsWith('data:')) return src;
  return `${origin}${src.startsWith('/') ? '' : '/'}${src}`;
}

function renderMasterplanSvg(marker: MasterplanMarkerSpec): string {
  if (!marker || !marker.polygonPoints) return '';
  const vbW = marker.viewBoxWidth || 2100;
  const vbH = marker.viewBoxHeight || 1743;

  const badge =
    marker.badgeRect && marker.badgeRect.length === 4
      ? `<g>
          <rect x="${marker.badgeRect[0]}" y="${marker.badgeRect[1]}" width="${marker.badgeRect[2]}" height="${marker.badgeRect[3]}" rx="8" fill="#1e3a8a" stroke="#ffffff" stroke-width="2" />
          <text x="${marker.badgeRect[0] + marker.badgeRect[2] / 2}" y="${marker.badgeRect[1] + 22}" text-anchor="middle" fill="#ffffff" font-size="13.5" font-weight="bold" font-family="Helvetica, Arial, sans-serif">${esc(marker.enclaveLabel || marker.buildingCode)}</text>
          <text x="${marker.badgeRect[0] + marker.badgeRect[2] / 2}" y="${marker.badgeRect[1] + 39}" text-anchor="middle" fill="#93c5fd" font-size="10.5" font-weight="600" font-family="Helvetica, Arial, sans-serif">Building Plot Marked</text>
        </g>`
      : '';

  return `<svg viewBox="0 0 ${vbW} ${vbH}" preserveAspectRatio="xMidYMid meet" style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none;">
    <polygon points="${esc(marker.polygonPoints)}" fill="none" stroke="rgba(255, 255, 255, 0.82)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" />
    <polygon points="${esc(marker.polygonPoints)}" fill="rgba(37, 99, 235, 0.14)" stroke="#1d4ed8" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" />
    ${badge}
  </svg>`;
}

function renderFloorPlanSvg(plan: FloorPlanSpec): string {
  const isAnnex = Boolean(plan.annexImageSrc && !plan.imageSrc);
  const vbW = isAnnex && plan.annexViewBoxWidth ? plan.annexViewBoxWidth : (plan.viewBoxWidth || 1514);
  const vbH = isAnnex && plan.annexViewBoxHeight ? plan.annexViewBoxHeight : (plan.viewBoxHeight || 1073);
  const k = vbW / 1514;
  const polyPoints = isAnnex && plan.annexPolygonPoints ? plan.annexPolygonPoints : plan.polygonPoints;
  const calloutLabel = plan.calloutLabel || '';
  const calloutX = isAnnex && plan.annexCalloutX ? plan.annexCalloutX : plan.calloutX;
  const calloutY = isAnnex && plan.annexCalloutY ? plan.annexCalloutY : plan.calloutY;
  const pillW = Math.max(204, calloutLabel.length * 11.8 + 26) * k;
  const pillH = 32 * k;

  const pergolas = (plan.pergolaPoints || [])
    .map(
      (pts) =>
        `<polyline points="${esc(pts)}" fill="none" stroke="#3b82f6" stroke-width="${(3.0 * k).toFixed(2)}" stroke-dasharray="${(10 * k).toFixed(1)} ${(6 * k).toFixed(1)}" stroke-linejoin="round" />`
    )
    .join('');

  return `<svg viewBox="0 0 ${vbW} ${vbH}" preserveAspectRatio="xMidYMid meet" style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none;">
    ${pergolas}
    ${
      polyPoints
        ? `<polygon points="${esc(polyPoints)}" fill="none" stroke="rgba(255, 255, 255, 0.78)" stroke-width="${(6.6 * k).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round" />
    <polygon points="${esc(polyPoints)}" fill="rgba(37, 99, 235, 0.09)" stroke="#2563eb" stroke-width="${(4.2 * k).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round" />`
        : ''
    }
    ${
      calloutLabel
        ? `<g>
            <rect x="${(calloutX - pillW / 2).toFixed(2)}" y="${(calloutY - pillH / 2).toFixed(2)}" width="${pillW.toFixed(2)}" height="${pillH.toFixed(2)}" rx="${(6.5 * k).toFixed(2)}" fill="#1d4ed8" />
            <text x="${calloutX.toFixed(2)}" y="${(calloutY + 6.2 * k).toFixed(2)}" text-anchor="middle" fill="#ffffff" font-size="${(18.5 * k).toFixed(2)}" font-weight="bold" font-family="Helvetica, Arial, sans-serif">${esc(calloutLabel)}</text>
          </g>`
        : ''
    }
  </svg>`;
}

export function getBuildingDualMasterplanGeometry(buildingCode: string) {
  const raw = (buildingCode || 'GA11').toUpperCase().replace('-', '');
  const m = raw.match(/(GA\d{2}|GS-?\d{2}|FA\d{2}|EA\d{2}|DA\d{2}|ED\d{2}|DI\d{2}|EI\d{2})/);
  const bldg = m ? m[1].replace('-', '') : 'GA11';

  type OverallGeoSpec = {
    cx: number;
    cy: number;
    angleDeg: number;
    l: number;
    w: number;
    plotL: number;
    plotW: number;
  };
  type CourtGeoSpec = {
    cx: number;
    cy: number;
    angleDeg: number;
    l: number;
    w: number;
    plotL: number;
    plotW: number;
    gardenDir: -1 | 1;
    gardenDepth: number;
    courtSrc: string;
    courtName: string;
  };

  const COURT_G = '/assets/plans/masterplan/Veranda_Court_G_Master_Plan.png';
  const COURT_F = '/assets/plans/masterplan/Veranda_Court_F_Master_Plan.png';
  const COURT_E = '/assets/plans/masterplan/Veranda_Court_E_Master_Plan.png';
  const COURT_D = '/assets/plans/masterplan/Veranda_Court_D_Master_Plan.png';

  const BUILDING_GEO_MAP: Record<string, { overall: OverallGeoSpec; court: CourtGeoSpec }> = {
    // ── COURT G (Alexandra GA01–GA16 — exact full building footprint incl. both side squares & brown roof tiles) ──
    GA01: {
      overall: { cx: 2416, cy: 812, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1554, cy: 774, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 244, gardenDir: -1, gardenDepth: 88, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA02: {
      overall: { cx: 2484, cy: 876, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1666, cy: 888, angleDeg: 45, l: 156, w: 158, plotL: 164, plotW: 246, gardenDir: -1, gardenDepth: 88, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA03: {
      overall: { cx: 2562, cy: 914, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1800, cy: 948, angleDeg: 45, l: 150, w: 154, plotL: 156, plotW: 242, gardenDir: -1, gardenDepth: 86, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA04: {
      overall: { cx: 2618, cy: 970, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1908, cy: 1058, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 242, gardenDir: -1, gardenDepth: 96, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA05: {
      overall: { cx: 2674, cy: 1026, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2018, cy: 1168, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 242, gardenDir: -1, gardenDepth: 86, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA06: {
      overall: { cx: 2730, cy: 1082, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2130, cy: 1280, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 242, gardenDir: -1, gardenDepth: 86, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA07: {
      overall: { cx: 2786, cy: 1138, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2242, cy: 1392, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 242, gardenDir: -1, gardenDepth: 86, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA08: {
      overall: { cx: 2814, cy: 1304, angleDeg: 0, l: 68, w: 44, plotL: 74, plotW: 80 },
      court: { cx: 2384, cy: 1707, angleDeg: 0, l: 154, w: 154, plotL: 162, plotW: 236, gardenDir: -1, gardenDepth: 78, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA09: {
      overall: { cx: 2898, cy: 1304, angleDeg: 0, l: 68, w: 44, plotL: 74, plotW: 80 },
      court: { cx: 2538, cy: 1707, angleDeg: 0, l: 154, w: 154, plotL: 162, plotW: 236, gardenDir: -1, gardenDepth: 78, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA10: {
      overall: { cx: 3076, cy: 1296, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2897, cy: 1729, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 236, gardenDir: -1, gardenDepth: 78, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA11: {
      overall: { cx: 3018, cy: 1238, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2787, cy: 1619, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 236, gardenDir: -1, gardenDepth: 78, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA12: {
      overall: { cx: 2960, cy: 1152, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2704, cy: 1396, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 238, gardenDir: 1, gardenDepth: 80, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA13: {
      overall: { cx: 2902, cy: 1094, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2594, cy: 1286, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 238, gardenDir: 1, gardenDepth: 80, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA14: {
      overall: { cx: 2906, cy: 1004, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2590, cy: 1114, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 224, gardenDir: -1, gardenDepth: 72, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA15: {
      overall: { cx: 2992, cy: 1036, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2734, cy: 1214, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 238, gardenDir: -1, gardenDepth: 80, courtSrc: COURT_G, courtName: 'Court G' },
    },
    GA16: {
      overall: { cx: 3052, cy: 1094, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2840, cy: 1326, angleDeg: 45, l: 156, w: 154, plotL: 164, plotW: 238, gardenDir: -1, gardenDepth: 80, courtSrc: COURT_G, courtName: 'Court G' },
    },

    // ── COURT F (Alexandra FA01–FA08 — full building footprint incl. both side squares & brown roof tiles) ──
    FA01: {
      overall: { cx: 2376, cy: 974, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2246, cy: 476, angleDeg: 45, l: 158, w: 148, plotL: 166, plotW: 226, gardenDir: 1, gardenDepth: 74, courtSrc: COURT_F, courtName: 'Court F' },
    },
    FA02: {
      overall: { cx: 2430, cy: 1028, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2364, cy: 594, angleDeg: 45, l: 158, w: 148, plotL: 166, plotW: 226, gardenDir: 1, gardenDepth: 74, courtSrc: COURT_F, courtName: 'Court F' },
    },
    FA03: {
      overall: { cx: 2486, cy: 1084, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2482, cy: 712, angleDeg: 45, l: 158, w: 148, plotL: 166, plotW: 226, gardenDir: 1, gardenDepth: 74, courtSrc: COURT_F, courtName: 'Court F' },
    },
    FA04: {
      overall: { cx: 2580, cy: 1184, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2688, cy: 934, angleDeg: 45, l: 158, w: 148, plotL: 166, plotW: 226, gardenDir: 1, gardenDepth: 74, courtSrc: COURT_F, courtName: 'Court F' },
    },
    FA05: {
      overall: { cx: 2634, cy: 1238, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2806, cy: 1052, angleDeg: 45, l: 158, w: 148, plotL: 166, plotW: 226, gardenDir: 1, gardenDepth: 74, courtSrc: COURT_F, courtName: 'Court F' },
    },
    FA06: {
      overall: { cx: 2664, cy: 1352, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2904, cy: 1326, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 220, gardenDir: 1, gardenDepth: 68, courtSrc: COURT_F, courtName: 'Court F' },
    },
    FA07: {
      overall: { cx: 2664, cy: 1428, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2904, cy: 1492, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 220, gardenDir: 1, gardenDepth: 68, courtSrc: COURT_F, courtName: 'Court F' },
    },
    FA08: {
      overall: { cx: 2664, cy: 1504, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2904, cy: 1656, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 220, gardenDir: 1, gardenDepth: 68, courtSrc: COURT_F, courtName: 'Court F' },
    },

    // ── COURT E (Alexandra EA01–EA12, Daniela ED01, Isabella EI02) ──
    EA01: {
      overall: { cx: 2874, cy: 1622, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2492, cy: 1210, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 224, gardenDir: -1, gardenDepth: 72, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EA02: {
      overall: { cx: 2874, cy: 1698, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2492, cy: 1378, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 224, gardenDir: -1, gardenDepth: 72, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EA03: {
      overall: { cx: 2860, cy: 1772, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2470, cy: 1528, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 224, gardenDir: -1, gardenDepth: 72, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EA04: {
      overall: { cx: 2896, cy: 1864, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2526, cy: 1722, angleDeg: 45, l: 156, w: 148, plotL: 164, plotW: 226, gardenDir: -1, gardenDepth: 74, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EA05: {
      overall: { cx: 2996, cy: 1900, angleDeg: 0, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2732, cy: 1798, angleDeg: 0, l: 156, w: 148, plotL: 164, plotW: 226, gardenDir: -1, gardenDepth: 74, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EA06: {
      overall: { cx: 3096, cy: 1864, angleDeg: -45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2938, cy: 1722, angleDeg: -45, l: 156, w: 148, plotL: 164, plotW: 226, gardenDir: -1, gardenDepth: 74, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EA07: {
      overall: { cx: 3098, cy: 1715, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2974, cy: 1454, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 224, gardenDir: 1, gardenDepth: 72, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EA08: {
      overall: { cx: 3118, cy: 1698, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2974, cy: 1378, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 224, gardenDir: 1, gardenDepth: 72, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EA09: {
      overall: { cx: 3118, cy: 1622, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2974, cy: 1210, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 224, gardenDir: 1, gardenDepth: 72, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EA10: {
      overall: { cx: 3100, cy: 1492, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2958, cy: 950, angleDeg: 45, l: 156, w: 148, plotL: 164, plotW: 226, gardenDir: 1, gardenDepth: 74, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EA11: {
      overall: { cx: 2996, cy: 1456, angleDeg: 0, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2732, cy: 868, angleDeg: 0, l: 156, w: 148, plotL: 164, plotW: 226, gardenDir: 1, gardenDepth: 74, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EA12: {
      overall: { cx: 2896, cy: 1492, angleDeg: -45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2526, cy: 950, angleDeg: -45, l: 156, w: 148, plotL: 164, plotW: 226, gardenDir: 1, gardenDepth: 74, courtSrc: COURT_E, courtName: 'Court E' },
    },
    ED01: {
      overall: { cx: 2278, cy: 1696, angleDeg: 0, l: 230, w: 68, plotL: 244, plotW: 108 },
      court: { cx: 1480, cy: 1300, angleDeg: 0, l: 480, w: 205, plotL: 496, plotW: 280, gardenDir: -1, gardenDepth: 70, courtSrc: COURT_E, courtName: 'Court E' },
    },
    EI02: {
      overall: { cx: 2584, cy: 1696, angleDeg: 0, l: 210, w: 68, plotL: 224, plotW: 108 },
      court: { cx: 2025, cy: 1325, angleDeg: 0, l: 590, w: 195, plotL: 606, plotW: 290, gardenDir: -1, gardenDepth: 90, courtSrc: COURT_E, courtName: 'Court E' },
    },

    // ── COURT D (Alexandra DA01–DA12, Isabella DI01) ──
    DA01: {
      overall: { cx: 1532, cy: 1446, angleDeg: 0, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1792, cy: 784, angleDeg: 0, l: 156, w: 148, plotL: 164, plotW: 228, gardenDir: 1, gardenDepth: 76, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DA02: {
      overall: { cx: 1424, cy: 1494, angleDeg: -45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1544, cy: 886, angleDeg: -45, l: 156, w: 148, plotL: 164, plotW: 230, gardenDir: 1, gardenDepth: 78, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DA03: {
      overall: { cx: 1390, cy: 1614, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1488, cy: 1172, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 228, gardenDir: -1, gardenDepth: 76, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DA04: {
      overall: { cx: 1390, cy: 1704, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1488, cy: 1368, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 228, gardenDir: -1, gardenDepth: 76, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DA05: {
      overall: { cx: 1368, cy: 1784, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1432, cy: 1528, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 228, gardenDir: -1, gardenDepth: 76, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DA06: {
      overall: { cx: 1406, cy: 1882, angleDeg: 45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1506, cy: 1752, angleDeg: 45, l: 156, w: 148, plotL: 164, plotW: 230, gardenDir: -1, gardenDepth: 78, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DA07: {
      overall: { cx: 1510, cy: 1924, angleDeg: 0, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1748, cy: 1838, angleDeg: 0, l: 156, w: 148, plotL: 164, plotW: 228, gardenDir: -1, gardenDepth: 76, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DA08: {
      overall: { cx: 1592, cy: 1924, angleDeg: 0, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 1922, cy: 1838, angleDeg: 0, l: 156, w: 148, plotL: 164, plotW: 228, gardenDir: -1, gardenDepth: 76, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DA09: {
      overall: { cx: 1686, cy: 1882, angleDeg: -45, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2148, cy: 1752, angleDeg: -45, l: 156, w: 148, plotL: 164, plotW: 230, gardenDir: -1, gardenDepth: 78, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DA10: {
      overall: { cx: 1724, cy: 1784, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2226, cy: 1536, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 228, gardenDir: 1, gardenDepth: 76, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DA11: {
      overall: { cx: 1716, cy: 1704, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2210, cy: 1368, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 228, gardenDir: 1, gardenDepth: 76, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DA12: {
      overall: { cx: 1716, cy: 1624, angleDeg: 90, l: 68, w: 46, plotL: 74, plotW: 84 },
      court: { cx: 2210, cy: 1200, angleDeg: 90, l: 156, w: 148, plotL: 164, plotW: 228, gardenDir: 1, gardenDepth: 76, courtSrc: COURT_D, courtName: 'Court D' },
    },
    DI01: {
      overall: { cx: 1968, cy: 1696, angleDeg: 0, l: 210, w: 68, plotL: 224, plotW: 108 },
      court: { cx: 2700, cy: 1295, angleDeg: 0, l: 650, w: 200, plotL: 666, plotW: 306, gardenDir: -1, gardenDepth: 100, courtSrc: COURT_D, courtName: 'Court D' },
    },
  };

  const entry = BUILDING_GEO_MAP[bldg] || BUILDING_GEO_MAP.GA11;
  const overall = entry.overall;
  const court = entry.court;

  const calcBoxPts = (
    cx: number,
    cy: number,
    xMin: number,
    xMax: number,
    yMin: number,
    yMax: number,
    deg: number
  ) => {
    const rad = (deg * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const corners: [number, number][] = [
      [xMin, yMin],
      [xMax, yMin],
      [xMax, yMax],
      [xMin, yMax],
    ];
    return corners
      .map(([lx, ly]) => `${Math.round(cx + lx * c - ly * s)},${Math.round(cy + lx * s + ly * c)}`)
      .join(' ');
  };

  const calcPts = (cx: number, cy: number, l: number, w: number, deg: number) =>
    calcBoxPts(cx, cy, -l / 2, l / 2, -w / 2, w / 2, deg);

  const calcCourtPlotPts = (spec: CourtGeoSpec) => {
    const backPad = 6;
    const sidePad = 4;
    const yMin = spec.gardenDir < 0 ? -spec.w / 2 - spec.gardenDepth : -spec.w / 2 - backPad;
    const yMax = spec.gardenDir > 0 ? spec.w / 2 + spec.gardenDepth : spec.w / 2 + backPad;
    return calcBoxPts(
      spec.cx,
      spec.cy,
      -spec.l / 2 - sidePad,
      spec.l / 2 + sidePad,
      yMin,
      yMax,
      spec.angleDeg
    );
  };

  return {
    bldgKey: bldg,
    overallFootprint: calcPts(overall.cx, overall.cy, overall.l, overall.w, overall.angleDeg),
    overallPlot: calcPts(overall.cx, overall.cy, overall.plotL, overall.plotW, overall.angleDeg),
    overallCx: overall.cx,
    overallCy: overall.cy,
    courtFootprint: calcPts(court.cx, court.cy, court.l, court.w, court.angleDeg),
    courtPlot: calcCourtPlotPts(court),
    courtCx: court.cx,
    courtCy: court.cy,
    courtSrc: court.courtSrc,
    courtName: court.courtName,
  };
}

export function resolveUnitFloor(unit: UnitDetails): string {
  const clean = (unit.unitNo || '').trim().toUpperCase();
  const m = clean.match(/(?:GA|GS|FA|DA|ED|DI|EI)?-?(\d{3,4})$/i) || clean.match(/-(\d+)/) || clean.match(/(\d+)/);
  const isPenthouse = Boolean(
    (unit.roofAreaSqm && unit.roofAreaSqm > 0) ||
    (unit.unitType && /penthouse/i.test(unit.unitType)) ||
    (clean.endsWith('04') && clean.includes('GA'))
  );
  if (m) {
    const num = m[1];
    const floorDigit = num.length >= 3 ? num[num.length - 3] : num[0];
    if (floorDigit === '0') return 'Ground Floor';
    if (floorDigit === '1') return 'First Floor';
    if (floorDigit === '2') return isPenthouse ? 'Second Floor + Roof' : 'Second Floor';
    if (floorDigit === '3') return isPenthouse ? 'Third Floor + Roof' : 'Third Floor';
  }
  if (isPenthouse) return 'Second Floor + Roof';
  if (unit.gardenAreaSqm && unit.gardenAreaSqm > 0) return 'Ground Floor';
  return unit.floor || 'Ground Floor';
}

export function resolveUnitOrientation(unit: UnitDetails): string {
  const rawCode = (unit.buildingCode || unit.building || unit.unitNo || '').toUpperCase();
  const m = rawCode.match(/(GA\d{2}|GS-?\d{2}|FA\d{2}|DA\d{2}|ED\d{2}|DI\d{2}|EI\d{2})/);
  const bldg = m ? m[1].replace('-', '') : 'GA10';
  if (['GA10', 'GA11'].includes(bldg)) return 'South-East · Side Sea & Landscape';
  if (['GA12', 'GA13'].includes(bldg)) return 'North-West · Courtyard Pool & Gardens';
  if (['GA08', 'GA09'].includes(bldg)) return 'East · Courtyard Pool & Gardens';
  if (['GA01', 'GA02', 'GA03', 'GA04', 'GA05', 'GA06', 'GA07'].includes(bldg)) return 'South-East · Lagoon & Landscape';
  if (['GA14', 'GA15', 'GA16'].includes(bldg)) return 'North-West · Landscaped Gardens';
  if (bldg.startsWith('GS')) return 'East · Coastal Sea & Landscape';
  return unit.view ? unit.view.replace(/\s+View$/i, '') : 'South-East · Side Sea & Landscape';
}

function formatBedBathCount(bedrooms: number, bathrooms: number): string {
  const bedStr = bedrooms === 0 ? 'Studio' : `${bedrooms} ${bedrooms === 1 ? 'Bedroom' : 'Bedrooms'}`;
  const bathStr = `${bathrooms} ${bathrooms === 1 ? 'Bathroom' : 'Bathrooms'}`;
  return `${bedStr} · ${bathStr}`;
}

function resolveOutdoorLiving(unit: UnitDetails): { label: string; tableVal: string; cardVal: string } {
  const isPenthouse =
    unit.roofAreaSqm > 0 ||
    Boolean(unit.unitType && /penthouse/i.test(unit.unitType)) ||
    Boolean(unit.floor && /roof|penthouse/i.test(unit.floor));
  if (isPenthouse) {
    return {
      label: 'Roof Area',
      tableVal: unit.roofAreaSqm > 0 ? `${unit.roofAreaSqm} m²` : 'Private Roof Terrace',
      cardVal: unit.roofAreaSqm > 0 ? `${unit.roofAreaSqm} m² Roof` : 'Private Roof Terrace',
    };
  }
  if (unit.gardenAreaSqm > 0) {
    return {
      label: 'Private Garden',
      tableVal: `${unit.gardenAreaSqm} m²`,
      cardVal: `${unit.gardenAreaSqm} m² Garden`,
    };
  }
  // Extract exact balcony/terrace area from unit room specs if available (Studios, 1BRs, 2BRs)
  const outdoorRoom = (unit.rooms || []).find((rm) =>
    /(balcony|terrace|veranda)/i.test(rm.name || '')
  );
  const sqmMatch = outdoorRoom?.areaApprox?.match(/(\d+(?:\.\d+)?)\s*m²/i);
  const floorLower = (unit.floor || '').toLowerCase();
  const isGround = floorLower.includes('ground');
  const isBalcony =
    !isGround &&
    (Boolean(outdoorRoom && /balcony/i.test(outdoorRoom.name)) ||
      floorLower.includes('first') ||
      floorLower.includes('second') ||
      floorLower.includes('typical') ||
      floorLower.includes('top') ||
      (unit.bedrooms !== undefined && unit.bedrooms <= 1));

  if (sqmMatch) {
    const sqm = sqmMatch[1];
    return isBalcony
      ? { label: 'Balcony Area', tableVal: `${sqm} m²`, cardVal: `${sqm} m² Balcony` }
      : { label: 'Terrace Area', tableVal: `${sqm} m²`, cardVal: `${sqm} m² Terrace` };
  }
  return isBalcony
    ? { label: 'Balcony Area', tableVal: 'Private Balcony', cardVal: 'Private Balcony' }
    : { label: 'Terrace Area', tableVal: 'Private Terrace', cardVal: 'Private Terrace' };
}

export function buildProposalShareSummary(currency: CurrencyCode, unit: UnitDetails): string {
  const freqMeta = getInstallmentFrequencyMeta(unit.installmentFrequency);
  const isCash = unit.paymentMode === 'cash';
  const areaStr =
    unit.roofAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² + ${unit.roofAreaSqm} m² Roof`
      : unit.gardenAreaSqm > 0
      ? `${unit.builtUpAreaSqm} m² + ${unit.gardenAreaSqm} m² Garden`
      : `${unit.builtUpAreaSqm} m²`;
  return [
    `Selena Development — Primary Unit Proposal`,
    `Project: Veranda Sahl Hasheesh`,
    `Unit: ${unit.unitNo} (${unit.unitType} · ${unit.floor} · ${areaStr})`,
    `Price: ${formatPrice(unit.finalPriceEGP, currency)}`,
    isCash
      ? `Payment: Full Cash Payment (${unit.cashDiscountPercent}% Cash Discount)`
      : `Plan: ${unit.downPaymentPercent}% D/P (${formatPrice(unit.downPaymentEGP, currency)}) + ${unit.numberOfInstallments} ${freqMeta.pluralLabel} × ${formatPrice(unit.quarterlyInstallmentEGP, currency)}`,
    `Delivery: ${unit.formattedDeliveryDate}`,
  ].join('\n');
}

export function buildUnitSpecSheetShareSummary(currency: CurrencyCode, unit: UnitDetails): string {
  const price = formatPrice(unit.finalPriceEGP, currency);
  const downPayment = formatPrice(unit.downPaymentEGP, currency);
  const quarterly = formatPrice(unit.quarterlyInstallmentEGP, currency);
  const bldgDisplay = formatBuildingDisplayName(unit.buildingCode || unit.building || '');
  const courtDisplay = unit.court || 'Court G';
  const floorDisplay = resolveUnitFloor(unit);

  return [
    `Selena Development — Veranda Sahl Hasheesh`,
    `Unit Data Sheet — Unit ${unit.unitNo} (${unit.unitType})`,
    `Location: ${bldgDisplay} · ${courtDisplay} · Floor: ${floorDisplay}`,
    `Built-Up Area: ${unit.builtUpAreaSqm} m² Gross${unit.roofAreaSqm > 0 ? ` + ${unit.roofAreaSqm} m² Roof` : ''}${unit.gardenAreaSqm > 0 ? ` + ${unit.gardenAreaSqm} m² Garden` : ''}`,
    `Delivery: ${unit.formattedDeliveryDate || 'Standard Delivery'}`,
    `Total Price: ${price} (${unit.downPaymentPercent}% DP: ${downPayment})`,
    `Payment Plan: ${unit.numberOfInstallments} Equal Quarterly Installments · ${quarterly} / quarter`,
    `Issued officially via Selena Operations System (SOS)`,
  ].join('\n');
}

export const buildUnitDataSheetShareSummary = buildUnitSpecSheetShareSummary;

/**
 * Computes clean A4 page chunks for the Single-Column Payment Plan + Resort Photo Gallery
 * so no rows or gallery images ever overflow or get clipped.
 */
export function paginateProposalScheduleChunks(
  schedule: PaymentItem[],
  isCash: boolean,
  isDualPlans: boolean
): Array<{
  rows: PaymentItem[];
  showRoomsTop: boolean;
  showKpiAndDelivery: boolean;
  showTotalRow: boolean;
  showGallery: boolean;
  isContinuation: boolean;
}> {
  if (isCash || schedule.length === 0) {
    return [
      {
        rows: [],
        showRoomsTop: isDualPlans,
        showKpiAndDelivery: true,
        showTotalRow: false,
        showGallery: true,
        isContinuation: false,
      },
    ];
  }

  // Max rows that fit comfortably with the 2-row (3 + 3) Gallery on the first financial page:
  const p3MaxWithGallery = isDualPlans ? 12 : 24;
  if (schedule.length <= p3MaxWithGallery) {
    return [
      {
        rows: schedule,
        showRoomsTop: isDualPlans,
        showKpiAndDelivery: true,
        showTotalRow: true,
        showGallery: true,
        isContinuation: false,
      },
    ];
  }

  // Multi-page financial schedule: keep Page 3 spacious & move overflow rows + Gallery onto Page 4+
  const p3CapacityNoGallery = isDualPlans ? 20 : 32;
  const contMaxWithGallery = 22;
  const contMaxNoGallery = 38;

  const chunks: Array<{
    rows: PaymentItem[];
    showRoomsTop: boolean;
    showKpiAndDelivery: boolean;
    showTotalRow: boolean;
    showGallery: boolean;
    isContinuation: boolean;
  }> = [];

  // Leave at least 4 rows on the final page with the Gallery when splitting so the continuation page looks balanced
  let firstTake = Math.min(schedule.length, p3CapacityNoGallery);
  if (schedule.length > firstTake && schedule.length - firstTake < 4 && firstTake > 8) {
    firstTake = schedule.length - 4;
  }

  chunks.push({
    rows: schedule.slice(0, firstTake),
    showRoomsTop: isDualPlans,
    showKpiAndDelivery: true,
    showTotalRow: firstTake === schedule.length,
    showGallery: false,
    isContinuation: false,
  });

  let idx = firstTake;
  if (idx >= schedule.length) {
    // Schedule finished exactly on Page 3, put Gallery on Page 4
    chunks.push({
      rows: [],
      showRoomsTop: false,
      showKpiAndDelivery: false,
      showTotalRow: false,
      showGallery: true,
      isContinuation: true,
    });
    return chunks;
  }

  while (idx < schedule.length) {
    const rem = schedule.length - idx;
    if (rem <= contMaxWithGallery) {
      chunks.push({
        rows: schedule.slice(idx),
        showRoomsTop: false,
        showKpiAndDelivery: false,
        showTotalRow: true,
        showGallery: true,
        isContinuation: true,
      });
      idx = schedule.length;
    } else {
      let take = Math.min(rem, contMaxNoGallery);
      if (rem > take && rem - take < 4 && take > 8) {
        take = rem - 4;
      }
      const isEnd = idx + take >= schedule.length;
      chunks.push({
        rows: schedule.slice(idx, idx + take),
        showRoomsTop: false,
        showKpiAndDelivery: false,
        showTotalRow: isEnd,
        showGallery: false,
        isContinuation: true,
      });
      idx += take;
      if (isEnd) {
        chunks.push({
          rows: [],
          showRoomsTop: false,
          showKpiAndDelivery: false,
          showTotalRow: false,
          showGallery: true,
          isContinuation: true,
        });
      }
    }
  }

  return chunks;
}

function renderAnnex2StyleCashPaymentSection(
  sectionNum: string,
  unit: UnitDetails,
  currency: CurrencyCode,
  money: (v: number) => string,
  isPaper: boolean
): string {
  const discountPct = unit.cashDiscountPercent || unit.discountPercent || 0;
  const hasDiscount = unit.discountEGP > 0 && discountPct > 0;
  const contractDate = unit.formattedContractDate || 'Immediate';
  const deliveryDate = unit.formattedDeliveryDate || '30 Months';
  const borderCol = isPaper ? '#000000' : '#cbd5e1';
  const accentBorder = isPaper ? '#000000' : '#bfdbfe';
  const accentBg = isPaper ? '#ffffff' : '#eff6ff';
  const cardBg = isPaper ? '#ffffff' : '#f8fafc';
  const primaryCol = isPaper ? '#000000' : '#1d4ed8';
  const darkCol = isPaper ? '#000000' : '#0f172a';
  const mutedCol = isPaper ? '#000000' : '#64748b';
  const greenCol = isPaper ? '#000000' : '#15803d';
  const greenBg = isPaper ? '#ffffff' : '#f0fdf4';
  const greenBorder = isPaper ? '#000000' : '#bbf7d0';

  return `
      <div class="sec-hd">
        <h2>${sectionNum}. Cash Payment Summary &amp; Financial Plan</h2>
        <span>Full Cash Settlement${hasDiscount ? ` · ${discountPct}% Cash Discount` : ''}</span>
      </div>

      <!-- 4 Annex No. 2 Style Summary Cards -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 2.8mm; margin-bottom: 3mm;">
        <div style="padding: 2.4mm 3mm; background: ${accentBg}; border: 1px solid ${accentBorder}; border-radius: 5px;">
          <div style="font-size: 7.3px; font-weight: 700; text-transform: uppercase; color: ${primaryCol}; letter-spacing: 0.04em;">${hasDiscount ? `Final Cash Price (-${discountPct}%)` : 'Unit Price'}</div>
          <div style="font-size: 11px; font-weight: 800; font-family: monospace; color: ${darkCol}; margin-top: 0.8mm;">${esc(money(unit.finalPriceEGP))}</div>
          <div style="font-size: 7.8px; color: ${mutedCol}; margin-top: 0.6mm;">${hasDiscount ? `List Price: ${esc(money(unit.unitPriceEGP))}` : `${unit.builtUpAreaSqm} m² · ${esc(unit.unitType)}`}</div>
        </div>

        <div style="padding: 2.4mm 3mm; background: ${cardBg}; border: 1px solid ${borderCol}; border-radius: 5px;">
          <div style="font-size: 7.3px; font-weight: 700; text-transform: uppercase; color: ${mutedCol}; letter-spacing: 0.04em;">Full Payment (Cash)</div>
          <div style="font-size: 11px; font-weight: 800; font-family: monospace; color: ${darkCol}; margin-top: 0.8mm;">${esc(money(unit.finalPriceEGP))}</div>
          <div style="font-size: 7.8px; color: ${mutedCol}; margin-top: 0.6mm;">Contract: ${esc(contractDate)}</div>
        </div>

        <div style="padding: 2.4mm 3mm; background: ${greenBg}; border: 1px solid ${greenBorder}; border-radius: 5px;">
          <div style="font-size: 7.3px; font-weight: 700; text-transform: uppercase; color: ${greenCol}; letter-spacing: 0.04em;">Cash Discount (${discountPct}%)</div>
          <div style="font-size: 11px; font-weight: 800; font-family: monospace; color: ${greenCol}; margin-top: 0.8mm;">${hasDiscount ? `- ${esc(money(unit.discountEGP))}` : esc(money(0))}</div>
          <div style="font-size: 7.8px; color: ${mutedCol}; margin-top: 0.6mm;">Settled at contract signing</div>
        </div>

        <div style="padding: 2.4mm 3mm; background: ${cardBg}; border: 1px solid ${borderCol}; border-radius: 5px;">
          <div style="font-size: 7.3px; font-weight: 700; text-transform: uppercase; color: ${mutedCol}; letter-spacing: 0.04em;">Maintenance (${unit.maintenancePercent}%)</div>
          <div style="font-size: 11px; font-weight: 800; font-family: monospace; color: ${darkCol}; margin-top: 0.8mm;">${esc(money(unit.maintenanceDepositEGP))}</div>
          <div style="font-size: 7.8px; color: ${mutedCol}; margin-top: 0.6mm;">Due on Delivery</div>
        </div>
      </div>

      <!-- Annex No. 2 Style Contract & Delivery Strip (No Post-Delivery) -->
      <div class="deliv-bar" style="margin-bottom: 3.5mm; padding: 2mm 3.4mm; font-size: 8.8px;">
        <div><b>Unit:</b> ${esc(unit.unitNo)} &nbsp;·&nbsp; <b>Contract Date:</b> ${esc(contractDate)}</div>
        <div><b>Scheduled Delivery:</b> <span class="blue">${esc(deliveryDate)}</span></div>
      </div>

      <!-- Annex No. 2 Style Cash Settlement Statement -->
      <div style="padding: 3.8mm 4.5mm; background: ${cardBg}; border: 1px solid ${borderCol}; border-left: 3px solid ${primaryCol}; border-radius: 6px; margin-bottom: 4mm; font-size: 9.8px; line-height: 1.55; color: ${darkCol};">
        <div style="font-size: 10.2px; font-weight: 700; color: ${primaryCol}; margin-bottom: 1.5mm; text-transform: uppercase; letter-spacing: 0.04em;">
          Full Cash Settlement Terms
        </div>
        <p style="margin: 0 0 2mm 0;">
          <b>Full Cash Settlement:</b> Total final cash price of <b>${esc(money(unit.finalPriceEGP))}</b>${
            hasDiscount
              ? ` (reflecting a <b>${discountPct}%</b> cash discount of <b>${esc(money(unit.discountEGP))}</b> off the original unit price of <b>${esc(money(unit.unitPriceEGP))}</b>)`
              : ''
          } is settled in full upon contract signing (<b>${esc(contractDate)}</b>) with zero remaining installments.
        </p>
        <p style="margin: 0;">
          <b>Maintenance Deposit:</b> A separate <b>${unit.maintenancePercent}%</b> maintenance deposit of <b>${esc(money(unit.maintenanceDepositEGP))}</b> is payable upon unit delivery (<b>${esc(deliveryDate)}</b>).
        </p>
      </div>

      <!-- Clean Cash Financial Breakdown Table -->
      <table class="sched-tbl" style="font-size: 9.6px; margin-bottom: 3mm;">
        <colgroup>
          <col style="width:44%" />
          <col style="width:26%" />
          <col style="width:12%" />
          <col style="width:18%" />
        </colgroup>
        <thead>
          <tr>
            <th class="l" style="padding: 4.5px 7px;">Description</th>
            <th class="c" style="padding: 4.5px 7px; white-space: nowrap;">Timing / Milestone</th>
            <th class="r" style="padding: 4.5px 7px; white-space: nowrap;">% of Price</th>
            <th class="r" style="padding: 4.5px 7px; white-space: nowrap;">Amount (${esc(currency)})</th>
          </tr>
        </thead>
        <tbody>
          ${hasDiscount ? `
          <tr>
            <td class="l" style="padding: 5px 7px;">Original Unit List Price</td>
            <td class="c mono" style="padding: 5px 7px; white-space: nowrap;">Base Price</td>
            <td class="r mono muted" style="padding: 5px 7px; white-space: nowrap;">100.00%</td>
            <td class="r mono" style="padding: 5px 7px; white-space: nowrap;">${esc(money(unit.unitPriceEGP))}</td>
          </tr>
          <tr>
            <td class="l bold" style="padding: 5px 7px; color: ${greenCol};">Cash Payment Discount (${discountPct}%)</td>
            <td class="c mono" style="padding: 5px 7px; white-space: nowrap;">Applied on Signing</td>
            <td class="r mono bold" style="padding: 5px 7px; color: ${greenCol}; white-space: nowrap;">-${discountPct.toFixed(2)}%</td>
            <td class="r mono bold" style="padding: 5px 7px; color: ${greenCol}; white-space: nowrap;">- ${esc(money(unit.discountEGP))}</td>
          </tr>` : ''}
          <tr class="tot">
            <td class="l bold" style="padding: 6px 7px;">Full Cash Settlement (Net Contract Price)</td>
            <td class="c mono bold" style="padding: 6px 7px; white-space: nowrap;">${esc(contractDate)}</td>
            <td class="r mono bold" style="padding: 6px 7px; white-space: nowrap;">100.00%</td>
            <td class="r mono bold" style="padding: 6px 7px; white-space: nowrap;">${esc(money(unit.finalPriceEGP))}</td>
          </tr>
          <tr>
            <td class="l" style="padding: 5px 7px;">Maintenance Deposit (${unit.maintenancePercent}% — Separate from Unit Price)</td>
            <td class="c mono" style="padding: 5px 7px; white-space: nowrap;">On Delivery (${esc(deliveryDate)})</td>
            <td class="r mono muted" style="padding: 5px 7px; white-space: nowrap;">${unit.maintenancePercent.toFixed(2)}%</td>
            <td class="r mono bold" style="padding: 5px 7px; white-space: nowrap;">${esc(money(unit.maintenanceDepositEGP))}</td>
          </tr>
        </tbody>
      </table>`;
}

/**
 * Shared frameless 2-plans-per-page CSS & HTML builders for Unit Proposal, Unit Offer,
 * and Unit Data Sheet:
 * - Page A: Resort Master Plan (top) + Court/Enclave Master Plan (bottom)
 * - Page B: Building Floor Plan (top) + Architectural Unit / Roof Plan (bottom)
 * Eliminates nested box frames and guarantees comfortable footer clearance on both
 * branded PDF (pdf) and plain pre-printed letterhead (paper) modes.
 */
function buildStackedPlanPagesCss(isPaper: boolean): string {
  return `
  .a4-page.plan-page {
    padding: ${isPaper ? '40mm 8mm 25mm 8mm' : '15mm 8mm 8.5mm 8mm'};
  }
  .a4-page.plan-page .lh-foot {
    --lh-bleed-left: 8mm !important;
  }
  .a4-page.plan-page .lh-top {
    margin-bottom: 3.5mm;
  }
  .a4-page.plan-page .masthead {
    padding-bottom: 1.1mm;
    margin-bottom: 2.2mm;
    align-items: center;
  }
  .a4-page.plan-page .masthead-left h1 {
    font-size: 14px;
    margin: 0;
    display: inline;
  }
  .a4-page.plan-page .masthead-left .sub {
    display: inline;
    font-size: 9.2px;
    margin-left: 6px;
  }
  .a4-page.plan-page .masthead-right {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }
  .a4-page.plan-page .masthead-right .u-no {
    font-size: 11px;
  }
  .a4-page.plan-page .masthead-right .u-type {
    font-size: 9.2px;
    margin-top: 0;
  }
  .plan-stack-2 {
    display: flex;
    flex-direction: column;
    gap: ${isPaper ? '2.2mm' : '2.8mm'};
    height: ${isPaper ? '206mm' : '226mm'};
  }
  .plan-stack-2.no-legend {
    height: ${isPaper ? '210mm' : '230mm'};
  }
  .plan-slot {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: #ffffff;
    overflow: hidden;
  }
  .plan-slot-hdr {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 3mm;
    padding: 0 0 0.8mm 0;
    margin-bottom: 0.8mm;
    border-bottom: 0.8px solid ${isPaper ? '#000000' : '#cbd5e1'};
    flex-shrink: 0;
  }
  .plan-slot-title {
    font-size: 8.8px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: ${isPaper ? '#000000' : '#1e293b'};
  }
  .plan-slot-meta {
    font-size: 7.6px;
    font-weight: 600;
    color: ${isPaper ? '#000000' : '#233d72'};
    white-space: nowrap;
  }
  .plan-slot-body {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow: hidden;
    background: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .plan-slot-body img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .plan-slot-body svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .mp-foot-p3 {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 7.5px;
    color: ${isPaper ? '#000000' : '#64748b'};
    margin-top: 1mm;
    padding: 0 0.5mm;
  }`;
}

function renderMasterPlansStackHtml(params: {
  origin: string;
  unitNo: string;
  bldgGeo: ReturnType<typeof getBuildingDualMasterplanGeometry>;
}): string {
  const { origin, unitNo, bldgGeo } = params;
  return `
      <div class="plan-stack-2">
        <!-- Top: Veranda Resort Master Plan -->
        <div class="plan-slot">
          <div class="plan-slot-hdr">
            <span class="plan-slot-title">Veranda Resort Master Plan · Sahl Hasheesh</span>
            <span class="plan-slot-meta">Resort Overview</span>
          </div>
          <div class="plan-slot-body">
            <img src="${esc(resolveUrl('/assets/plans/masterplan/Veranda_Overall_Master_Plan.png?v=11', origin))}" alt="Veranda Resort Master Plan" />
          </div>
        </div>

        <!-- Bottom: Court / Enclave Architectural Master Plan -->
        <div class="plan-slot">
          <div class="plan-slot-hdr">
            <span class="plan-slot-title">${esc(bldgGeo.courtName)} Architectural Master Plan</span>
            <span class="plan-slot-meta">Building ${esc(bldgGeo.bldgKey)} · Unit ${esc(unitNo)}</span>
          </div>
          <div class="plan-slot-body">
            <img src="${esc(resolveUrl(bldgGeo.courtSrc + '?v=11', origin))}" alt="${esc(bldgGeo.courtName)} Master Plan" />
            <svg viewBox="0 0 3300 2334" preserveAspectRatio="xMidYMid meet">
              <polygon points="${bldgGeo.courtPlot}" fill="rgba(34, 197, 94, 0.14)" stroke="#16a34a" stroke-width="5" stroke-dasharray="14 7" stroke-linejoin="round" />
              <polygon points="${bldgGeo.courtFootprint}" fill="none" stroke="rgba(255, 255, 255, 0.95)" stroke-width="10" stroke-linejoin="round" stroke-linecap="round" />
              <polygon points="${bldgGeo.courtFootprint}" fill="rgba(37, 99, 235, 0.32)" stroke="#1d4ed8" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" />
            </svg>
          </div>
        </div>
      </div>

      <div class="mp-foot-p3">
        <span><b>Plot Boundary:</b> Dashed green perimeter (enclosing grounds &amp; landscaping)</span>
        <span><b>Building Footprint:</b> Architectural footprint highlighted in blue</span>
      </div>`;
}

function renderFloorAndUnitPlansStackHtml(params: {
  floorPlan?: FloorPlanSpec;
  floorPlanUrl: string;
  floorPlanTitle: string;
  cleanFloorName: string;
  cleanUnitNum: string;
  hasRoof: boolean;
  roofPlan?: FloorPlanSpec;
  roofPlanUrl: string | null;
  unitPlanUrl: string;
  unitPlanTitle: string;
  builtUpAreaSqm: number;
}): string {
  const {
    floorPlan,
    floorPlanUrl,
    floorPlanTitle,
    cleanFloorName,
    cleanUnitNum,
    hasRoof,
    roofPlan,
    roofPlanUrl,
    unitPlanUrl,
    unitPlanTitle,
    builtUpAreaSqm,
  } = params;
  return `
      <div class="plan-stack-2 no-legend">
        <!-- Top: Building Floor Plan -->
        <div class="plan-slot">
          <div class="plan-slot-hdr">
            <span class="plan-slot-title">Building Floor Plan</span>
            <span class="plan-slot-meta">${esc(cleanFloorName)} · Unit ${esc(cleanUnitNum)}</span>
          </div>
          <div class="plan-slot-body">
            <img src="${esc(floorPlanUrl)}" alt="${esc(floorPlanTitle)}" />
            ${floorPlan && floorPlan.polygonPoints ? renderFloorPlanSvg(floorPlan) : ''}
          </div>
        </div>

        <!-- Bottom: Architectural Unit Plan / Roof Floor Plan -->
        <div class="plan-slot">
          <div class="plan-slot-hdr">
            <span class="plan-slot-title">${hasRoof ? 'Roof Floor Plan' : 'Architectural Unit Plan'}</span>
            <span class="plan-slot-meta">${hasRoof ? `Roof Floor · Unit ${esc(cleanUnitNum)}` : `${builtUpAreaSqm} m² Gross BUA`}</span>
          </div>
          <div class="plan-slot-body">
            <img src="${esc(hasRoof && roofPlanUrl ? roofPlanUrl : unitPlanUrl)}" alt="${hasRoof ? 'Roof Floor Plan' : esc(unitPlanTitle)}" />
            ${hasRoof && roofPlan && roofPlan.polygonPoints ? renderFloorPlanSvg(roofPlan) : ''}
          </div>
        </div>
      </div>`;
}

/**
 * Builds the multi-page A4 HTML Print Preview for the Primary Unit Proposal,
 * with native Selena Development letterhead, enlarged Unit Plan (side-by-side sidebar
 * when 1 plan, full-page height when 2 plans), and unified Single-Column Payment Plan.
 */
export function buildProposalPreviewHtml(
  currency: CurrencyCode,
  rawUnit: UnitDetails,
  origin: string,
  mode: LetterheadOutputMode = 'pdf',
  gallerySeed?: number
): string {
  const unit = normalizeUnitDeliveryAndSchedule(rawUnit);
  const isPaper = mode !== 'pdf';
  const isCash = unit.paymentMode === 'cash';
  const money = (v: number) => formatPrice(v, currency);
  const totalPages = 4;
  const marker = getMasterplanMarkerForBuilding(unit.building);
  const mpVbW = 2100;
  const mpVbH = 1743;

  const unitBuildingDisplay = formatBuildingDisplayName(unit.buildingCode || unit.building || 'GA11');
  const unitCourt = unit.court || getCourtForBuilding(unit.buildingCode || unit.building || 'GA11');

  const rawCode = (unit.buildingCode || unit.building || unit.unitNo || 'GA10').toUpperCase();
  const matched = rawCode.match(/(GA\d{2}|GS-?\d{2}|FA\d{2}|DA\d{2}|ED\d{2}|DI\d{2}|EI\d{2})/);
  const bldgKey = matched ? matched[1].replace('-', '') : 'GA10';
  const pinData = MASTERPLAN_2100_BUILDINGS[bldgKey] || MASTERPLAN_2100_BUILDINGS[rawCode] || { cx: 1923, cy: 1001 };
  const pinCx = pinData.cx;
  const pinCy = pinData.cy;
  const bldgGeo = getBuildingDualMasterplanGeometry(unit.buildingCode || unit.building || unit.unitNo || 'GA11');
  const renderPageHeader = (pageNum: number) => `
    ${!isPaper ? `
    <div class="lh-top" dir="ltr">
      ${renderBrandHeaderInnerHtml(origin)}
    </div>` : ''}
    <div class="masthead">
      <div class="masthead-left">
        <h1>Unit Proposal</h1>
        <div class="sub"><b>Veranda Sahl Hasheesh</b> · ${esc(unitCourt)} · ${esc(unitBuildingDisplay)} · Page ${pageNum} of ${totalPages}</div>
      </div>
      <div class="masthead-right">
        <div class="u-no">UNIT ${esc(unit.unitNo)}</div>
        <div class="u-type">${esc(unit.unitType)}</div>
      </div>
    </div>
  `;

  const renderPageFooter = (pageNum: number) => `
    <div class="lh-foot" style="--lh-bleed-left: 10.5mm;">
      ${renderBrandFooterLineHtml(
        `Selena Development · Veranda Sahl Hasheesh · Unit Proposal · Unit ${esc(unit.unitNo)} · Page ${pageNum} of ${totalPages}`
      )}
    </div>`;

  const floorPlan = (unit.floorPlans || []).find((p) => !p.id.startsWith('unit-plan-')) || (unit.floorPlans || [])[0];
  const unitPlan = (unit.floorPlans || []).find((p) => p.id.startsWith('unit-plan-')) || (unit.floorPlans || [])[1] || floorPlan;

  const floorPlanUrl = resolveUrl(floorPlan?.imageSrc || floorPlan?.annexImageSrc || '/assets/plans/alexandra/Alexandra_Ground_Floor_Plan_Redesigned.png', origin);
  const unitPlanUrl = resolveUrl(unitPlan?.imageSrc || unitPlan?.annexImageSrc || '/assets/plans/alexandra/Alexandra_Unit_Type_A_Right.png', origin);
  const floorPlanTitle = floorPlan?.title || 'Building Floor Plan';
  const unitPlanTitle = unitPlan?.title || 'Architectural Unit Plan';

  const resolvedFloor = resolveUnitFloor(unit);
  const cleanFloorName = resolvedFloor.replace(/\s*\+.*$/, '');
  const cleanUnitNum = unit.unitNo?.split('-').pop()?.trim() || unit.unitNo || '';
  const cleanEnclaveName = formatBuildingDisplayName(unit.buildingCode || unit.building || 'GA10').replace(/\bGA\d+\b/i, '').replace(/\bGS-?\d+\b/i, '').trim();
  const outdoorSpec = resolveOutdoorLiving(unit);
  const outdoorLivingText = outdoorSpec.cardVal;

  const hasRoof = unit.roofAreaSqm > 0 || (unit.unitType && /penthouse/i.test(unit.unitType));
  const roofPlan = (unit.floorPlans || []).find((p) => p.id.includes('roof') || p.title.toLowerCase().includes('roof'));
  const roofPlanUrl = roofPlan ? resolveUrl(roofPlan.imageSrc || roofPlan.annexImageSrc || '', origin) : null;
  const unitPlanSubtitle = unitPlan?.subtitle || `${unit.unitType} · ${unit.builtUpAreaSqm} m² Gross BUA`;

  const benchmarks = getUnitBenchmarks(unit);
  const calibratedYieldParams: YieldParams = {
    nightlyRateUSD: benchmarks.marketBaselineNightlyUSD,
    occupancyRate: MARKET_BENCHMARKS.marketBaselineOccupancy,
    managementFeePercent: 20,
    includeFurnishingCost: false,
  };
  const yieldRes = calculateRentalYield(calibratedYieldParams, unit);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Veranda Proposal - ${esc(unit.unitNo)}</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  *, *::before, *::after {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    color-adjust: exact !important;
  }
  @media print {
    *, *::before, *::after {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }
  }
  body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: ${isPaper ? '#000000' : '#09090b'};
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 11px;
    line-height: 1.35;
  }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? `
    * { color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; margin-top: 0 !important; }
  ` : ''}

  .a4-page {
    width: 210mm;
    min-height: 297mm;
    height: 297mm;
    margin: 0 auto;
    background: #ffffff;
    box-sizing: border-box;
    padding: ${isPaper ? '40mm 10.5mm 16mm 10.5mm' : '15mm 10.5mm 8.5mm 10.5mm'};
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    page-break-after: always;
    page-break-inside: avoid;
    overflow: hidden;
  }
  .lh-foot {
    width: 100%;
    flex-shrink: 0;
  }
  @media screen {
    body { background: #64748b; padding: 20px 0; }
    .a4-page { margin-bottom: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.18); border-radius: 2px; }
  }
  @media print {
    .a4-page {
      margin: 0 !important;
      box-shadow: none !important;
      height: 296.2mm !important;
      min-height: 0 !important;
      max-height: 296.2mm !important;
      overflow: hidden !important;
      page-break-after: always !important;
      break-after: page !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .a4-page:last-of-type,
    .a4-page:last-child {
      page-break-after: auto !important;
      break-after: auto !important;
    }
  }

  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
  .bold { font-weight: 700; }
  .blue { color: ${isPaper ? '#000000' : '#1d4ed8'}; }
  .muted { color: #475569; }
  .l { text-align: left !important; }
  .c { text-align: center !important; }
  .r { text-align: right !important; }

  .lh-top {
    display: flex;
    min-height: 10mm;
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
    padding-bottom: 1.8mm;
    border-bottom: 1.6px solid ${isPaper ? '#000000' : '#233d72'};
    margin-bottom: 4mm;
  }
  .masthead-left h1 {
    font-family: Calibri, 'Carlito', Arial, sans-serif;
    font-size: 21px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#09090b'};
    margin: 0 0 2px 0;
    letter-spacing: -0.01em;
  }
  .masthead-left .sub { font-size: 11px; color: ${isPaper ? '#000000' : '#71717a'}; }
  .masthead-left .sub b { color: ${isPaper ? '#000000' : '#233d72'}; font-weight: 700; }
  .masthead-right { text-align: right; }
  .masthead-right .u-no { font-size: 13.5px; font-weight: 700; color: ${isPaper ? '#000000' : '#233d72'}; letter-spacing: 0.02em; }
  .masthead-right .u-type { font-size: 11px; color: #71717a; margin-top: 1px; }

  /* Section Header: Title on Left, Subtitle Aligned Flush Right */
  .sec-hd {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 4mm;
    border-bottom: 1.2px solid #cbd5e1;
    padding-bottom: 1.2mm;
    margin-bottom: 3mm;
  }
  .sec-hd h2 {
    margin: 0;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: ${isPaper ? '#000000' : '#233d72'};
    line-height: 1.3;
    flex-shrink: 0;
  }
  .sec-hd span {
    margin: 0;
    font-size: 10px;
    font-weight: 600;
    color: ${isPaper ? '#3f3f46' : '#1d4ed8'};
    line-height: 1.3;
    text-align: right;
    margin-left: auto;
    white-space: normal;
  }

  /* Page 1: Destination & Resort Overview Grid (2 Cards with 6 Amenity Pills Each) */
  .hero-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 3mm;
    margin-bottom: 3mm;
  }
  .hero-card {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    overflow: hidden;
    background: #ffffff;
    box-shadow: 0 1px 2px rgba(0,0,0,0.03);
    display: flex;
    flex-direction: column;
  }
  .hero-card.hero-blue {
    background: #eff6ff !important;
    border: 1px solid #bfdbfe !important;
  }
  .hero-card.hero-gray {
    background: #f8fafc !important;
    border: 1px solid #cbd5e1 !important;
  }
  .hero-card img {
    width: 100%;
    height: 24mm;
    object-fit: cover;
    display: block;
    border-bottom: 1px solid #e2e8f0;
  }
  .hero-body {
    padding: 2mm 2.8mm 2.4mm 2.8mm;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .hero-card.hero-blue .hero-body {
    background: #eff6ff !important;
  }
  .hero-card.hero-gray .hero-body {
    background: #f8fafc !important;
  }
  .hero-tag {
    font-size: 7.4px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #1d4ed8;
    margin-bottom: 0.5px;
  }
  .hero-card.hero-gray .hero-tag {
    color: #475569;
  }
  .hero-h3 {
    font-size: 10.5px;
    font-weight: 700;
    margin: 0 0 0.8mm 0;
    color: #0f172a;
  }
  .hero-p {
    margin: 0 0 1.4mm 0;
    font-size: 8px;
    color: #334155;
    line-height: 1.32;
  }
  .hero-amenities {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1.2mm;
    margin-top: auto;
    padding-top: 1.3mm;
    border-top: 1px dashed #cbd5e1;
  }
  .hero-card.hero-blue .hero-amenities {
    border-top-color: #bfdbfe;
  }
  .hero-pill {
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-size: 6.8px;
    font-weight: 600;
    line-height: 1.35;
    padding: 2.5px 1mm 3.5px 1mm;
    border-radius: 3px;
    background: #ffffff;
    color: #1e3a8a;
    border: 0.8px solid #bfdbfe;
    white-space: nowrap;
    overflow: visible;
  }
  .hero-card.hero-gray .hero-pill {
    background: #ffffff;
    color: #334155;
    border: 0.8px solid #cbd5e1;
  }

  /* Pages 3 & 4: Frameless 2-Stacked Plans Per Page */
  ${buildStackedPlanPagesCss(isPaper)}

  /* Page 1: Compact Technical Specifications & Room Dimensions Tables */
  table.p3-spec-tbl {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid #cbd5e1;
    font-size: 10px;
    margin-bottom: 3mm;
  }
  table.p3-spec-tbl td {
    border: 1px solid #cbd5e1;
    padding: 4px 7px 5.5px 7px;
    line-height: 1.38;
    vertical-align: middle;
  }
  table.p3-spec-tbl td.k {
    width: 22%;
    background: #f8fafc;
    font-weight: 700;
    color: #334155;
  }
  table.p3-spec-tbl td.v {
    width: 28%;
    color: #0f172a;
  }

  table.p3-rooms-tbl {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid #cbd5e1;
    font-size: 9.8px;
    line-height: 1.24;
    margin-bottom: 3mm;
  }
  table.p3-rooms-tbl th {
    background: #f1f5f9;
    font-weight: 700;
    color: #1e293b;
    padding: 4px 7px 5px 7px;
    line-height: 1.32;
    border-bottom: 1.2px solid #cbd5e1;
    border-right: 1px solid #cbd5e1;
    text-align: left;
  }
  table.p3-rooms-tbl th:last-child { border-right: none; }
  table.p3-rooms-tbl td {
    padding: 3.5px 7px 4.8px 7px;
    line-height: 1.3;
    border-bottom: 1px solid #e2e8f0;
    border-right: 1px solid #e2e8f0;
    vertical-align: middle;
    color: #0f172a;
  }
  table.p3-rooms-tbl td:last-child { border-right: none; }
  table.p3-rooms-tbl tr:nth-child(even) td { background: #f8fafc; }
  table.p3-rooms-tbl td.dim-col {
    color: #475569;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
  }

  .warranty-box {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #f8fafc;
    padding: 2.5mm 3.5mm;
  }
  .warranty-hd {
    font-size: 10px;
    font-weight: 700;
    color: #1e3a8a;
    margin-bottom: 1.2mm;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 3.5mm;
    align-items: center;
  }
  .warranty-hd > span {
    grid-column: 1 / 3;
  }
  .warranty-hd > b {
    grid-column: 3;
    text-align: left;
  }
  .warranty-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 3.5mm;
    font-size: 8.8px;
    color: #475569;
    line-height: 1.3;
  }

  /* Page 2: Standardized SOS Payment Plan Table */
  table.sched-tbl {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    border: 1px solid #cbd5e1;
    font-size: 8.9px;
    margin-bottom: 3mm;
  }
  table.sched-tbl th, table.sched-tbl td {
    padding: 2.2px 5px 3.6px 5px;
    line-height: 1.3;
    vertical-align: middle;
    border-bottom: 1px solid #e2e8f0;
    border-right: 1px solid #e2e8f0;
  }
  table.sched-tbl th:last-child, table.sched-tbl td:last-child {
    border-right: none;
  }
  table.sched-tbl th {
    background: #f1f5f9;
    font-weight: 700;
    color: #1e293b;
    font-size: 8.2px;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }
  table.sched-tbl tbody tr:nth-child(even) td { background: #f8fafc; }
  table.sched-tbl tr.deliv-row td, table.sched-tbl tr.tenth-row td {
    background: #eff6ff !important;
    font-weight: 700;
  }
  table.sched-tbl tr.tot td {
    background: #eff6ff !important;
    font-weight: 800;
    border-top: 1.8px solid #2563eb;
    color: #1e3a8a;
    font-size: 8.9px;
  }

  /* Page 2: Delivery Banner */
  .deliv-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    border-radius: 5px;
    padding: 1.3mm 3mm;
    font-size: 8.3px;
    color: #334155;
    margin-bottom: 1.8mm;
    white-space: nowrap;
  }
  .deliv-bar b { color: #0f172a; }
  .deliv-bar .blue { color: #1d4ed8; font-weight: 700; }
</style>
</head>
<body>

  <!-- PAGE 1: DESTINATION & RESORT OVERVIEW + ARCHITECTURAL SPECIFICATIONS & ROOM DIMENSIONS -->
  <div class="a4-page">
    <div>
      ${renderPageHeader(1)}

      <div class="sec-hd">
        <h2>01. Destination &amp; Resort Overview</h2>
        <span>Red Sea Riviera · Sahl Hasheesh Bay</span>
      </div>

      <div class="hero-grid">
        <div class="hero-card hero-blue">
          <img src="${esc(resolveUrl('/assets/sahl-hasheesh-bay.jpg', origin))}" alt="Sahl Hasheesh Bay" />
          <div class="hero-body">
            <div>
              <div class="hero-tag">The Destination</div>
              <div class="hero-h3">Sahl Hasheesh Bay, Red Sea</div>
              <p class="hero-p">A premier 12.5 km master-planned coastal sanctuary along the Red Sea Riviera, celebrated for its pristine white-sand beaches, crystal turquoise waters, and protected coral reefs. Located just 20 minutes from Hurghada International Airport, offering a year-round climate, 14 km seaside promenade, marina, and championship golf courses.</p>
            </div>
            <div class="hero-amenities">
              <span class="hero-pill">12.5 km Protected Bay</span>
              <span class="hero-pill">20 Min to Airport</span>
              <span class="hero-pill">Marina Promenade</span>
              <span class="hero-pill">Diving &amp; Coral Reefs</span>
              <span class="hero-pill">Championship Golf</span>
              <span class="hero-pill">Piazza Waterfront</span>
            </div>
          </div>
        </div>

        <div class="hero-card hero-gray">
          <img src="${esc(resolveUrl('/assets/resale/resort-pool-facade.jpg', origin))}" alt="Veranda Sahl Hasheesh" />
          <div class="hero-body">
            <div>
              <div class="hero-tag">The Resort Community</div>
              <div class="hero-h3">Veranda Sahl Hasheesh</div>
              <p class="hero-p">An exclusive private gated resort spanning 130,000 m², master-planned with 80% devoted to cascading swimming lagoons, lush botanical landscapes, and tranquil courtyards. Features Spanish-Mediterranean residences, private beach club, Clock Tower piazza, clubhouse, wellness spa, gym, heated pools, and 24/7 security.</p>
            </div>
            <div class="hero-amenities">
              <span class="hero-pill">Private Sandy Beach</span>
              <span class="hero-pill">Lagoons &amp; Pools</span>
              <span class="hero-pill">Wellness Spa &amp; Gym</span>
              <span class="hero-pill">Golf Course Access</span>
              <span class="hero-pill">Croquet Lawn</span>
              <span class="hero-pill">Sports Area &amp; Club</span>
            </div>
          </div>
        </div>
      </div>

      <div class="sec-hd">
        <h2>02. Architectural Specifications &amp; Finishes</h2>
        <span>Technical Quality Standards</span>
      </div>

      <table class="p3-spec-tbl">
        <tbody>
          <tr>
            <td class="k">Building &amp; Court</td>
            <td class="v">${esc(unitBuildingDisplay)} · ${esc(unitCourt)}</td>
            <td class="k">Architecture Style</td>
            <td class="v">Contemporary Mediterranean</td>
          </tr>
          <tr>
            <td class="k">Gross BUA</td>
            <td class="v" style="font-variant-numeric: tabular-nums;">${unit.builtUpAreaSqm} m²</td>
            <td class="k">${outdoorSpec.label}</td>
            <td class="v" style="font-variant-numeric: tabular-nums;">${esc(outdoorSpec.tableVal)}</td>
          </tr>
          <tr>
            <td class="k">Bedrooms / Baths</td>
            <td class="v">${formatBedBathCount(unit.bedrooms, unit.bathrooms)}</td>
            <td class="k">Floor Level</td>
            <td class="v">${esc(resolveUnitFloor(unit))}</td>
          </tr>
          <tr>
            <td class="k">Finishing Standard</td>
            <td class="v">Fully Finished Turnkey Luxury</td>
            <td class="k">Primary Orientation</td>
            <td class="v">${esc(resolveUnitOrientation(unit))}</td>
          </tr>
          <tr>
            <td class="k">Air Conditioning</td>
            <td class="v">Provisions for AC Connections</td>
            <td class="k">Target Delivery</td>
            <td class="v">${esc(unit.formattedDeliveryDate)}</td>
          </tr>
        </tbody>
      </table>

      <div class="sec-hd">
        <h2>03. Room Dimensions &amp; Internal Spaces</h2>
        <span>Exact Architectural Measurements</span>
      </div>

      <table class="p3-rooms-tbl">
        <thead>
          <tr>
            <th style="width: 22%;">Space / Room</th>
            <th style="width: 14%; text-align: center;">Dimensions</th>
            <th style="width: 12%; text-align: center;">Area Approx</th>
            <th style="width: 52%;">Finishing &amp; Specification</th>
          </tr>
        </thead>
        <tbody>
          ${unit.rooms.map((rm) => `
            <tr>
              <td><b>${esc(rm.name)}</b></td>
              <td class="dim-col" style="text-align: center;">${esc(rm.dimensions)}</td>
              <td class="dim-col" style="text-align: center;">${esc(rm.areaApprox)}</td>
              <td class="muted">${esc(rm.description)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="warranty-box">
        <div class="warranty-hd">
          <span>Turnkey Quality Guarantee &amp; Material Specifications</span>
          <b class="blue mono">Selena Development Standards</b>
        </div>
        <div class="warranty-grid">
          <div>
            <b>Ceramic Flooring Finishes:</b> High-quality durable ceramic flooring across all reception, living areas, and bedrooms; non-slip outdoor ceramics for private garden terrace.
          </div>
          <div>
            <b>Sanitary &amp; Fixtures:</b> Top-tier European branded concealed wall-hung mixers, tempered glass shower enclosures, and designer vanities.
          </div>
          <div>
            <b>Air Conditioning Infrastructure:</b> Necessary provisions and concealed copper conduit connections for split AC units. (Full AC equipment supply and installation is exclusive to Sofia villas).
          </div>
        </div>
      </div>
    </div>
    ${renderPageFooter(1)}
  </div>

  <!-- PAGE 2: STANDARDIZED PAYMENT PLAN & RENTAL YIELD / ROI PROJECTION -->
  <div class="a4-page">
    <div>
      ${renderPageHeader(2)}

      ${isCash ? renderAnnex2StyleCashPaymentSection('04', unit, currency, money, isPaper) : `
      <div class="sec-hd">
        <h2>04. Payment Schedule &amp; Financial Plan</h2>
        <span>${unit.downPaymentPercent}% Down Payment · ${unit.installmentYears} Years Equal Quarterly Installments</span>
      </div>

      <!-- 4 Standard Summary Cards -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 2.8mm; margin-bottom: 2.5mm;">
        <div style="padding: 2.2mm 2.8mm; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 5px;">
          <div style="font-size: 7.3px; font-weight: 700; text-transform: uppercase; color: #1d4ed8; letter-spacing: 0.04em;">Unit Price</div>
          <div style="font-size: 11px; font-weight: 800; font-family: monospace; color: #0f172a; margin-top: 0.8mm;">${esc(money(unit.finalPriceEGP))}</div>
          <div style="font-size: 7.8px; color: #64748b; margin-top: 0.6mm;">${unit.builtUpAreaSqm} m² · ${unit.unitType}</div>
        </div>

        <div style="padding: 2.2mm 2.8mm; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px;">
          <div style="font-size: 7.3px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.04em;">Down Payment (${unit.downPaymentPercent}%)</div>
          <div style="font-size: 11px; font-weight: 800; font-family: monospace; color: #0f172a; margin-top: 0.8mm;">${esc(money(unit.downPaymentEGP))}</div>
          <div style="font-size: 7.8px; color: #64748b; margin-top: 0.6mm;">Contract: ${esc(unit.formattedContractDate || 'Immediate')}</div>
        </div>

        <div style="padding: 2.2mm 2.8mm; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px;">
          <div style="font-size: 7.3px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.04em;">${unit.numberOfInstallments} Equal Installments</div>
          <div style="font-size: 11px; font-weight: 800; font-family: monospace; color: #1d4ed8; margin-top: 0.8mm;">${esc(money(unit.quarterlyInstallmentEGP))} <span style="font-size: 7.8px; font-weight: 600;">/ qtr</span></div>
          <div style="font-size: 7.8px; color: #64748b; margin-top: 0.6mm;">${unit.installmentYears} Years (${unit.remainingPercent}%)</div>
        </div>

        <div style="padding: 2.2mm 2.8mm; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px;">
          <div style="font-size: 7.3px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.04em;">Maintenance (${unit.maintenancePercent}%)</div>
          <div style="font-size: 11px; font-weight: 800; font-family: monospace; color: #0f172a; margin-top: 0.8mm;">${esc(money(unit.maintenanceDepositEGP))}</div>
          <div style="font-size: 7.8px; color: #64748b; margin-top: 0.6mm;">Delivery: ${esc(unit.formattedDeliveryDate)}</div>
        </div>
      </div>

      <!-- Delivery Banner -->
      <div class="deliv-bar">
        <div><b>Delivery Date:</b> <span class="blue">${esc(unit.formattedDeliveryDate)}</span></div>
        <div>Paid by delivery: <b>${unit.paidByDeliveryPercent}%</b> (${unit.downPaymentPercent}% D/P + ${unit.preDeliveryInstallmentsCount} inst.) · Post-delivery: <b>${unit.postDeliveryPercent}%</b> (${unit.postDeliveryInstallmentsCount} inst.)</div>
      </div>

      <table class="sched-tbl">
        <colgroup>
          <col style="width:28%" />
          <col style="width:19%" />
          <col style="width:19%" />
          <col style="width:16%" />
          <col style="width:18%" />
        </colgroup>
        <thead>
          <tr>
            <th class="l">Description</th>
            <th class="c">Due Date</th>
            <th class="c">Quarter / Milestone</th>
            <th class="r">% of Price</th>
            <th class="r">Amount (${esc(currency)})</th>
          </tr>
        </thead>
        <tbody>
          <tr style="background: rgba(37, 99, 235, 0.05);">
            <td class="l bold" style="color: #1d4ed8;">Down Payment (${unit.downPaymentPercent}%)</td>
            <td class="c mono">Immediate</td>
            <td class="c mono blue bold">Contract</td>
            <td class="r mono muted">${unit.downPaymentPercent.toFixed(2)}%</td>
            <td class="r mono bold" style="color: #1d4ed8;">${esc(money(unit.downPaymentEGP))}</td>
          </tr>
          ${unit.schedule.map((it) => {
            const isDeliv = Boolean(it.isDeliveryMilestone);
            const desc = isDeliv
              ? `${formatInstallmentLabelEn(it.installmentNumber)} · Handover`
              : formatInstallmentLabelEn(it.installmentNumber);
            const rowPct = unit.finalPriceEGP > 0 ? ((it.amountEGP / unit.finalPriceEGP) * 100).toFixed(2) : '0.00';
            const rowClass = isDeliv ? 'deliv-row' : '';
            return `
              <tr class="${rowClass}">
                <td class="l bold" style="${isDeliv ? 'color: #1d4ed8;' : ''}">${esc(desc)}</td>
                <td class="c mono">${esc(it.formattedDueDate || it.dueDate)}</td>
                <td class="c mono ${isDeliv ? 'blue bold' : ''}">${esc(it.quarter || '—')}</td>
                <td class="r mono muted">${rowPct}%</td>
                <td class="r mono bold" style="${isDeliv ? 'color: #1d4ed8;' : ''}">${esc(money(it.amountEGP))}</td>
              </tr>
            `;
          }).join('')}
          <tr class="tot">
            <td colspan="3" class="l bold">Total Contract Price (${unit.downPaymentPercent}% DP + ${unit.numberOfInstallments} Installments)</td>
            <td class="r mono bold">100.00%</td>
            <td class="r mono bold">${esc(money(unit.finalPriceEGP))}</td>
          </tr>
        </tbody>
      </table>

      <div class="sec-hd" style="margin-top: 2.5mm;">
        <h2>05. Post-Delivery Rental Yield &amp; ROI Projection</h2>
        <span>${yieldRes.annualNightsBooked} Rented Nights/Yr (${yieldRes.occupancyRate}% Occupancy) · $${yieldRes.nightlyRateUSD}/Night Avg.</span>
      </div>

      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 2.5mm; margin-top: 1.5mm;">
        <div style="padding: 2mm 2.6mm; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px;">
          <div style="font-size: 7px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.04em;">Net Annual Rental</div>
          <div style="font-size: 10.5px; font-weight: 800; font-family: monospace; color: #0284c7; margin-top: 0.6mm;">$${Math.round(yieldRes.netAnnualUSD).toLocaleString('en-US')} / yr</div>
          <div style="font-size: 7.1px; color: #475569; margin-top: 0.4mm;"><b>${yieldRes.annualNightsBooked} days/yr (${yieldRes.occupancyRate}% occ.)</b> · ${esc(money(yieldRes.netAnnualEGP))}</div>
        </div>

        <div style="padding: 2mm 2.6mm; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px;">
          <div style="font-size: 7px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.04em;">Post-Delivery Installment</div>
          <div style="font-size: 10.5px; font-weight: 800; font-family: monospace; color: #0f172a; margin-top: 0.6mm;">${esc(money(unit.quarterlyInstallmentEGP))}</div>
          <div style="font-size: 7.3px; color: #64748b; margin-top: 0.4mm;">Per quarter (${esc(money(yieldRes.annualInstallmentEGP))}/yr)</div>
        </div>

        <div style="padding: 2mm 2.6mm; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 5px;">
          <div style="font-size: 7px; font-weight: 700; text-transform: uppercase; color: #166534; letter-spacing: 0.04em;">Installment Coverage</div>
          <div style="font-size: 10.5px; font-weight: 800; font-family: monospace; color: #16a34a; margin-top: 0.6mm;">${Math.round(yieldRes.installmentCoveragePercent)}% Coverage</div>
          <div style="font-size: 7.3px; color: #15803d; margin-top: 0.4mm;">${yieldRes.netSurplusEGP >= 0 ? 'Self-financing with net surplus' : 'Partially covers installments'}</div>
        </div>

        <div style="padding: 2mm 2.6mm; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 5px;">
          <div style="font-size: 7px; font-weight: 700; text-transform: uppercase; color: #1e40af; letter-spacing: 0.04em;">Net Projected ROI</div>
          <div style="font-size: 10.5px; font-weight: 800; font-family: monospace; color: #2563eb; margin-top: 0.6mm;">${yieldRes.netYieldOnPricePercent.toFixed(1)}% Annual ROI</div>
          <div style="font-size: 7.3px; color: #3b82f6; margin-top: 0.4mm;">~${yieldRes.paybackYears.toFixed(1)} years full payback</div>
        </div>
      </div>

      <div style="margin-top: 1.8mm; padding: 1.6mm 2.8mm; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 5px; display: flex; align-items: center; justify-content: space-between; font-size: 7.6px; color: #166534;">
        <span><b>Market Rental Basis (${yieldRes.annualNightsBooked} nights/yr · ${yieldRes.occupancyRate}% occ. · $${yieldRes.nightlyRateUSD}/night · ${yieldRes.managementFeePercent}% mgmt fee):</b> Upon handover in ${esc(unit.formattedDeliveryDate)}, net annual rental (${esc(money(yieldRes.netAnnualEGP))}/yr) ${yieldRes.netSurplusEGP > 0 ? `covers post-delivery installments (${esc(money(yieldRes.annualInstallmentEGP))}/yr) with an estimated annual surplus of <b>+${esc(money(yieldRes.netSurplusEGP))}</b>` : `offsets <b>${Math.round(yieldRes.installmentCoveragePercent)}%</b> of annual post-delivery installments (${esc(money(yieldRes.annualInstallmentEGP))}/yr)`}.</span>
      </div>
      `}
    </div>
    ${renderPageFooter(2)}
  </div>

  <!-- PAGE 3: RESORT & ENCLAVE MASTER PLANS (2 FULL-SIZE STACKED PLANS) -->
  <div class="a4-page plan-page">
    <div>
      ${renderPageHeader(3)}
      ${renderMasterPlansStackHtml({ origin, unitNo: unit.unitNo, bldgGeo })}
    </div>
    ${renderPageFooter(3)}
  </div>

  <!-- PAGE 4: BUILDING FLOOR PLAN & ARCHITECTURAL UNIT PLAN (2 FULL-SIZE STACKED PLANS) -->
  <div class="a4-page plan-page">
    <div>
      ${renderPageHeader(4)}
      ${renderFloorAndUnitPlansStackHtml({
        floorPlan,
        floorPlanUrl,
        floorPlanTitle,
        cleanFloorName,
        cleanUnitNum,
        hasRoof,
        roofPlan,
        roofPlanUrl,
        unitPlanUrl,
        unitPlanTitle,
        builtUpAreaSqm: unit.builtUpAreaSqm,
      })}
    </div>
    ${renderPageFooter(4)}
  </div>

</body>
</html>`;
}


/**
 * 1-Page Executive Unit Data Sheet Preview HTML:
 * - Page 1: 5 Consolidated Executive Cards + Architectural Specs Table + Room Dimensions Table + Turnkey Guarantee
 * (Data-only sheet: no master plans, floor plans, or unit layouts.)
 */
export function buildUnitSpecSheetPreviewHtml(
  currency: CurrencyCode,
  rawUnit: UnitDetails,
  origin: string,
  mode: LetterheadOutputMode = 'pdf',
  _gallerySeed?: number,
  options?: { includeMasterPlans?: boolean; docTitle?: string }
): string {
  const unit = normalizeUnitDeliveryAndSchedule(rawUnit);
  const isPaper = mode !== 'pdf';
  const isCash = unit.paymentMode === 'cash';
  const money = (v: number) => formatPrice(v, currency);
  const docTitle = options?.docTitle || 'Unit Data Sheet';
  const totalPages = 1;
  const freqMeta = getInstallmentFrequencyMeta(unit.installmentFrequency);

  const unitBuildingDisplay = formatBuildingDisplayName(unit.buildingCode || unit.building || 'GA11');
  const unitCourt = unit.court || getCourtForBuilding(unit.buildingCode || unit.building || 'GA11');

  const renderPageHeader = (pageNum: number) => `
    ${!isPaper ? `
    <div class="lh-top" dir="ltr">
      ${renderBrandHeaderInnerHtml(origin)}
    </div>` : ''}
    <div class="masthead">
      <div class="masthead-left">
        <h1>${esc(docTitle)}</h1>
        <div class="sub"><b>Veranda Sahl Hasheesh</b> · ${esc(unitCourt)} · ${esc(unitBuildingDisplay)} · Page ${pageNum} of ${totalPages}</div>
      </div>
      <div class="masthead-right">
        <div class="u-no">UNIT ${esc(unit.unitNo)}</div>
        <div class="u-type">${esc(unit.unitType)}</div>
      </div>
    </div>
  `;

  const renderPageFooter = (pageNum: number) => `
    <div class="lh-foot" style="--lh-bleed-left: 10.5mm;">
      ${renderBrandFooterLineHtml(
        `Selena Development · Veranda Sahl Hasheesh · ${esc(docTitle)} · Unit ${esc(unit.unitNo)} · Page ${pageNum} of ${totalPages}`
      )}
    </div>`;

  const outdoorSpec = resolveOutdoorLiving(unit);
  const outdoorLabel = outdoorSpec.label;
  const outdoorTableValue = outdoorSpec.tableVal;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>${esc(docTitle)} - ${esc(unit.unitNo)}</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  *, *::before, *::after {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    color-adjust: exact !important;
  }
  @media print {
    *, *::before, *::after {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }
  }
  body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: ${isPaper ? '#000000' : '#09090b'};
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 11px;
    line-height: 1.35;
  }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? `
    * { color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; margin-top: 0 !important; }
  ` : ''}

  .a4-page {
    width: 210mm;
    min-height: 297mm;
    height: 297mm;
    margin: 0 auto;
    background: #ffffff;
    box-sizing: border-box;
    padding: ${isPaper ? '40mm 10.5mm 16mm 10.5mm' : '15mm 10.5mm 8.5mm 10.5mm'};
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    page-break-after: auto;
    page-break-inside: avoid;
    overflow: hidden;
  }
  .lh-foot {
    width: 100%;
    flex-shrink: 0;
  }
  @media screen {
    body { background: #64748b; padding: 20px 0; }
    .a4-page { margin-bottom: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.18); border-radius: 2px; }
  }
  @media print {
    .a4-page {
      margin: 0 !important;
      box-shadow: none !important;
      height: 296.2mm !important;
      min-height: 0 !important;
      max-height: 296.2mm !important;
      overflow: hidden !important;
      page-break-after: always !important;
      break-after: page !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .a4-page:last-of-type,
    .a4-page:last-child {
      page-break-after: auto !important;
      break-after: auto !important;
    }
  }

  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
  .bold { font-weight: 700; }
  .blue { color: ${isPaper ? '#000000' : '#1d4ed8'}; }
  .muted { color: #475569; }
  .l { text-align: left !important; }
  .c { text-align: center !important; }
  .r { text-align: right !important; }

  .lh-top {
    display: flex;
    min-height: 10mm;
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
    padding-bottom: 1.8mm;
    border-bottom: 1.6px solid ${isPaper ? '#000000' : '#233d72'};
    margin-bottom: 3.2mm;
  }
  .masthead-left h1 {
    font-family: Calibri, 'Carlito', Arial, sans-serif;
    font-size: 21px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#09090b'};
    margin: 0 0 2px 0;
    letter-spacing: -0.01em;
  }
  .masthead-left .sub { font-size: 11px; color: ${isPaper ? '#000000' : '#71717a'}; }
  .masthead-left .sub b { color: ${isPaper ? '#000000' : '#233d72'}; font-weight: 700; }
  .masthead-right { text-align: right; }
  .masthead-right .u-no { font-size: 13.5px; font-weight: 700; color: ${isPaper ? '#000000' : '#233d72'}; letter-spacing: 0.02em; }
  .masthead-right .u-type { font-size: 11px; color: #71717a; margin-top: 1px; }

  .sec-hd {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 4mm;
    border-bottom: 1.4px solid ${isPaper ? '#000000' : '#233d72'};
    padding-bottom: 1mm;
    margin-bottom: 2mm;
  }
  .sec-hd h2 {
    font-family: Calibri, 'Carlito', Arial, sans-serif;
    font-size: 11.5px;
    font-weight: 700;
    color: ${isPaper ? '#000000' : '#233d72'};
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .sec-hd span {
    font-size: 8.8px;
    font-weight: 600;
    color: ${isPaper ? '#000000' : '#64748b'};
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  /* Consolidated 5-Card Executive Summary Bar on Page 1 */
  .prop-summary-grid {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 2.4mm;
    margin-bottom: 3.2mm;
  }
  .prop-sum-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 2.2mm 2.6mm;
    display: flex;
    flex-direction: column;
    justify-content: center;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  }
  .prop-sum-card.accent-blue {
    background: #eff6ff;
    border-color: #bfdbfe;
  }
  .prop-sum-card.accent-green {
    background: #f0fdf4;
    border-color: #bbf7d0;
  }
  .prop-sum-k {
    font-size: 6.8px;
    font-weight: 700;
    text-transform: uppercase;
    color: #64748b;
    letter-spacing: 0.04em;
    line-height: 1.1;
  }
  .prop-sum-card.accent-blue .prop-sum-k { color: #1d4ed8; }
  .prop-sum-card.accent-green .prop-sum-k { color: #166534; }
  .prop-sum-v {
    font-size: 10.2px;
    font-weight: 800;
    color: #0f172a;
    margin-top: 0.7mm;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.2;
  }
  .prop-sum-card.accent-green .prop-sum-v { color: #15803d; }
  .prop-sum-sub {
    font-size: 6.8px;
    color: #64748b;
    margin-top: 0.4mm;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  table.p3-spec-tbl {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid #cbd5e1;
    font-size: 10.5px;
    margin-bottom: 3.5mm;
  }
  table.p3-spec-tbl td {
    border: 1px solid #cbd5e1;
    padding: 4px 6px 5.5px 6px;
    line-height: 1.38;
    vertical-align: middle;
  }
  table.p3-spec-tbl td.k {
    width: 22%;
    background: #f8fafc;
    font-weight: 700;
    color: #334155;
  }
  table.p3-spec-tbl td.v {
    width: 28%;
    color: #0f172a;
  }

  table.p3-rooms-tbl {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid #cbd5e1;
    font-size: 10px;
    line-height: 1.25;
    margin-bottom: 3.5mm;
  }
  table.p3-rooms-tbl th {
    background: #f1f5f9;
    font-weight: 700;
    color: #1e293b;
    padding: 4px 6px 5px 6px;
    line-height: 1.32;
    border-bottom: 1.2px solid #cbd5e1;
    border-right: 1px solid #cbd5e1;
    text-align: left;
  }
  table.p3-rooms-tbl th:last-child { border-right: none; }
  table.p3-rooms-tbl td {
    padding: 3.5px 6px 4.8px 6px;
    line-height: 1.3;
    border-bottom: 1px solid #e2e8f0;
    border-right: 1px solid #e2e8f0;
    vertical-align: middle;
    color: #0f172a;
  }
  table.p3-rooms-tbl td:last-child { border-right: none; }
  table.p3-rooms-tbl tr:nth-child(even) td { background: #f8fafc; }
  table.p3-rooms-tbl td.dim-col {
    color: #475569;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
  }

  .warranty-box {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #f8fafc;
    padding: 3mm 3.5mm;
    margin-bottom: 3.5mm;
  }
  .warranty-hd {
    font-size: 10.5px;
    font-weight: 700;
    color: #1e3a8a;
    margin-bottom: 1.2mm;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 3.5mm;
    align-items: center;
  }
  .warranty-hd > span {
    grid-column: 1 / 3;
  }
  .warranty-hd > b {
    grid-column: 3;
    text-align: left;
  }
  .warranty-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 3.5mm;
    font-size: 9.5px;
    color: #475569;
    line-height: 1.35;
  }
</style>
</head>
<body>

  <!-- PAGE 1: CONSOLIDATED SUMMARY, ARCHITECTURAL SPECS, ROOM DIMENSIONS & RENTAL YIELD -->
  <div class="a4-page">
    <div>
      ${renderPageHeader(1)}

      <!-- 5 Consolidated Executive Financial & Property Summary Cards -->
      <div class="prop-summary-grid">
        <div class="prop-sum-card accent-blue">
          <span class="prop-sum-k">Unit Price</span>
          <span class="prop-sum-v" style="font-variant-numeric: tabular-nums;">${esc(money(isCash && unit.discountEGP > 0 ? unit.unitPriceEGP : unit.finalPriceEGP))}</span>
          <span class="prop-sum-sub">${unit.builtUpAreaSqm} m² Gross BUA</span>
        </div>
        <div class="prop-sum-card">
          <span class="prop-sum-k">${isCash ? `Cash Discount (${unit.cashDiscountPercent || unit.discountPercent}%)` : `Down Payment (${unit.downPaymentPercent}%)`}</span>
          <span class="prop-sum-v" style="font-variant-numeric: tabular-nums;">${isCash ? (unit.discountEGP > 0 ? `-${esc(money(unit.discountEGP))}` : esc(money(0))) : esc(money(unit.downPaymentEGP))}</span>
          <span class="prop-sum-sub">${isCash ? 'Immediate cash savings' : 'Contract signing baseline'}</span>
        </div>
        <div class="prop-sum-card">
          <span class="prop-sum-k">${isCash ? 'Full Cash Payment' : `Installment (${freqMeta.adjective})`}</span>
          <span class="prop-sum-v" style="font-variant-numeric: tabular-nums;">${isCash ? esc(money(unit.finalPriceEGP)) : esc(money(unit.quarterlyInstallmentEGP))}</span>
          <span class="prop-sum-sub">${isCash ? '100% settled on contract' : `${unit.numberOfInstallments} ${freqMeta.pluralLabel} (${unit.installmentYears} Yrs)`}</span>
        </div>
        <div class="prop-sum-card">
          <span class="prop-sum-k">Maintenance (${unit.maintenancePercent}%)</span>
          <span class="prop-sum-v" style="font-variant-numeric: tabular-nums;">${esc(money(unit.maintenanceDepositEGP))}</span>
          <span class="prop-sum-sub">Due on Delivery</span>
        </div>
        <div class="prop-sum-card accent-green">
          <span class="prop-sum-k">Target Delivery</span>
          <span class="prop-sum-v" style="font-variant-numeric: tabular-nums;">${esc(unit.formattedDeliveryDate)}</span>
          <span class="prop-sum-sub">Turnkey Handover Standard</span>
        </div>
      </div>

      <div class="sec-hd">
        <h2>01. Architectural Specifications &amp; Finishes</h2>
        <span>Technical Quality Standards</span>
      </div>

      <table class="p3-spec-tbl">
        <tbody>
          <tr>
            <td class="k">Building &amp; Court</td>
            <td class="v">${esc(unitBuildingDisplay)} · ${esc(unitCourt)}</td>
            <td class="k">Architecture Style</td>
            <td class="v">Contemporary Mediterranean</td>
          </tr>
          <tr>
            <td class="k">Gross BUA</td>
            <td class="v" style="font-variant-numeric: tabular-nums;">${unit.builtUpAreaSqm} m²</td>
            <td class="k">${outdoorLabel}</td>
            <td class="v" style="font-variant-numeric: tabular-nums;">${esc(outdoorTableValue)}</td>
          </tr>
          <tr>
            <td class="k">Bedrooms / Baths</td>
            <td class="v">${formatBedBathCount(unit.bedrooms, unit.bathrooms)}</td>
            <td class="k">Floor Level</td>
            <td class="v">${esc(resolveUnitFloor(unit))}</td>
          </tr>
          <tr>
            <td class="k">Finishing Standard</td>
            <td class="v">Fully Finished Turnkey Luxury</td>
            <td class="k">Primary Orientation</td>
            <td class="v">${esc(resolveUnitOrientation(unit))}</td>
          </tr>
          <tr>
            <td class="k">Air Conditioning</td>
            <td class="v">Provisions for AC Connections</td>
            <td class="k">Target Delivery</td>
            <td class="v">${esc(unit.formattedDeliveryDate)}</td>
          </tr>
        </tbody>
      </table>

      <div class="sec-hd">
        <h2>02. Room Dimensions &amp; Internal Spaces</h2>
        <span>Exact Architectural Measurements</span>
      </div>

      <table class="p3-rooms-tbl">
        <thead>
          <tr>
            <th style="width: 22%;">Space / Room</th>
            <th style="width: 14%; text-align: center;">Dimensions</th>
            <th style="width: 12%; text-align: center;">Area Approx</th>
            <th style="width: 52%;">Finishing &amp; Specification</th>
          </tr>
        </thead>
        <tbody>
          ${unit.rooms.map((rm) => `
            <tr>
              <td><b>${esc(rm.name)}</b></td>
              <td class="dim-col" style="text-align: center;">${esc(rm.dimensions)}</td>
              <td class="dim-col" style="text-align: center;">${esc(rm.areaApprox)}</td>
              <td class="muted">${esc(rm.description)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="warranty-box">
        <div class="warranty-hd">
          <span>Turnkey Quality Guarantee &amp; Material Specifications</span>
          <b class="blue mono">Selena Development Standards</b>
        </div>
        <div class="warranty-grid">
          <div>
            <b>Ceramic Flooring Finishes:</b> High-quality durable ceramic flooring across all reception, living areas, and bedrooms; non-slip outdoor ceramics for private garden terrace.
          </div>
          <div>
            <b>Sanitary &amp; Fixtures:</b> Top-tier European branded concealed wall-hung mixers, tempered glass shower enclosures, and designer vanities.
          </div>
          <div>
            <b>Air Conditioning Infrastructure:</b> Necessary provisions and concealed copper conduit connections for split AC units. (Full AC equipment supply and installation is exclusive to Sofia villas).
          </div>
        </div>
      </div>
    </div>
    ${renderPageFooter(1)}
  </div>

</body>
</html>`;
}

export async function renderA4HtmlDocumentToPdfBlob(
  html: string,
  filename: string,
  missingLabel: string
): Promise<{ blob: Blob; filename: string }> {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '794px';
  iframe.style.height = '6000px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  try {
    const idoc = iframe.contentDocument;
    if (!idoc) throw new Error('Unable to initialize PDF rendering frame.');
    idoc.open();
    idoc.write(html);
    idoc.close();

    if (idoc.fonts?.ready) {
      await Promise.race([
        idoc.fonts.ready,
        new Promise((r) => setTimeout(r, 1500)),
      ]);
    }

    const imgs = Array.from(idoc.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) =>
        img.complete && img.naturalWidth > 0
          ? Promise.resolve()
          : new Promise<void>((res) => {
              const timer = window.setTimeout(res, 4000);
              img.onload = () => {
                window.clearTimeout(timer);
                res();
              };
              img.onerror = () => {
                window.clearTimeout(timer);
                res();
              };
            })
      )
    );

    // Pre-crop object-fit: cover images (e.g. hero cards) to their exact rendered box
    // so html2canvas preserves aspect ratio cleanly without vertical stretching.
    const iwin = iframe.contentWindow;
    imgs.forEach((img) => {
      if (!img.naturalWidth || !img.naturalHeight) return;
      const computed = iwin?.getComputedStyle(img);
      if (computed?.objectFit !== 'cover') return;
      const rect = img.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      try {
        const targetAspect = rect.width / rect.height;
        const origAspect = img.naturalWidth / img.naturalHeight;
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;
        if (origAspect > targetAspect) {
          sw = img.naturalHeight * targetAspect;
          sx = (img.naturalWidth - sw) / 2;
        } else {
          sh = img.naturalWidth / targetAspect;
          sy = (img.naturalHeight - sh) / 2;
        }
        const outW = Math.min(1200, Math.round(rect.width * 2));
        const outH = Math.max(1, Math.round(outW / targetAspect));
        const c = document.createElement('canvas');
        c.width = outW;
        c.height = outH;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
          img.src = c.toDataURL('image/jpeg', 0.92);
          img.style.objectFit = 'fill';
        }
      } catch {
        // Ignore cross-origin canvas taint if any
      }
    });

    // Composite object-fit: contain architectural plans + their SVG overlays onto a single
    // aspect-accurate canvas before html2canvas runs, preventing mobile Safari/Chrome from
    // stretching the <img> or shifting the SVG border lines horizontally.
    const planBodies = Array.from(idoc.querySelectorAll<HTMLElement>('.plan-slot-body'));
    for (const body of planBodies) {
      const img = body.querySelector<HTMLImageElement>('img');
      if (!img || !img.naturalWidth || !img.naturalHeight) continue;
      const rect = body.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) continue;
      const svg = body.querySelector<SVGSVGElement>('svg');
      try {
        const boxW = rect.width;
        const boxH = rect.height;
        const dpr = 2;
        const outW = Math.min(1800, Math.round(boxW * dpr));
        const outH = Math.max(1, Math.round((outW / boxW) * boxH));
        const c = document.createElement('canvas');
        c.width = outW;
        c.height = outH;
        const ctx = c.getContext('2d');
        if (!ctx) continue;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outW, outH);

        const boxAspect = outW / outH;
        const imgAspect = img.naturalWidth / img.naturalHeight;
        let drawW = outW;
        let drawH = outH;
        let drawX = 0;
        let drawY = 0;
        if (imgAspect > boxAspect) {
          drawW = outW;
          drawH = outW / imgAspect;
          drawY = (outH - drawH) / 2;
        } else {
          drawH = outH;
          drawW = outH * imgAspect;
          drawX = (outW - drawW) / 2;
        }
        ctx.drawImage(img, drawX, drawY, drawW, drawH);

        if (svg) {
          const clone = svg.cloneNode(true) as SVGSVGElement;
          clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
          const vb = (clone.getAttribute('viewBox') || `0 0 ${img.naturalWidth} ${img.naturalHeight}`)
            .trim()
            .split(/[\s,]+/)
            .map(Number);
          const vbW = vb[2] || img.naturalWidth;
          const vbH = vb[3] || img.naturalHeight;
          clone.setAttribute('width', String(vbW));
          clone.setAttribute('height', String(vbH));
          clone.removeAttribute('style');
          const svgStr = new XMLSerializer().serializeToString(clone);
          const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
          await new Promise<void>((res) => {
            const svgImg = new Image();
            const timer = window.setTimeout(res, 2000);
            svgImg.onload = () => {
              window.clearTimeout(timer);
              ctx.drawImage(svgImg, drawX, drawY, drawW, drawH);
              res();
            };
            svgImg.onerror = () => {
              window.clearTimeout(timer);
              res();
            };
            svgImg.src = svgUrl;
          });
          svg.remove();
        }

        img.src = c.toDataURL('image/jpeg', 0.94);
        img.style.objectFit = 'fill';
        img.style.width = '100%';
        img.style.height = '100%';
      } catch {
        // Ignore cross-origin canvas taint if any
      }
    }

    await new Promise((r) => setTimeout(r, 80));

    const pages = Array.from(idoc.querySelectorAll<HTMLElement>('.a4-page'));
    if (pages.length === 0) throw new Error(`Missing ${missingLabel} page elements.`);

    const isMobileDevice =
      typeof navigator !== 'undefined' &&
      (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    const renderScale = isMobileDevice ? 1.65 : 2;
    const jpegQuality = isMobileDevice ? 0.90 : 0.94;

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    for (let i = 0; i < pages.length; i += 1) {
      const pageEl = pages[i];
      pageEl.style.boxShadow = 'none';
      pageEl.style.margin = '0';
      const canvas = await html2canvas(pageEl, {
        scale: renderScale,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      if (i > 0) doc.addPage();
      doc.addImage(
        canvas.toDataURL('image/jpeg', jpegQuality),
        'JPEG',
        0,
        0,
        210,
        297,
        undefined,
        'FAST'
      );
    }

    return { blob: doc.output('blob'), filename };
  } finally {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }
}

export async function buildProposalPdfBlob(
  currency: CurrencyCode,
  rawUnit: UnitDetails,
  origin: string = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf',
  gallerySeed?: number
): Promise<{ blob: Blob; filename: string }> {
  const html = buildProposalPreviewHtml(currency, rawUnit, origin, mode, gallerySeed);
  const suffix = mode === 'paper' ? ' - Plain' : mode === 'customer' ? ' - Customer Copy' : ' - Branded';
  const filename = `Veranda_${rawUnit.unitNo}_Unit_Proposal_${currency}${suffix}.pdf`;
  return renderA4HtmlDocumentToPdfBlob(html, filename, 'Unit Proposal');
}

export async function buildUnitSpecSheetPdfBlob(
  currency: CurrencyCode,
  rawUnit: UnitDetails,
  origin: string = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf',
  gallerySeed?: number
): Promise<{ blob: Blob; filename: string }> {
  const html = buildUnitSpecSheetPreviewHtml(currency, rawUnit, origin, mode, gallerySeed);
  const suffix = mode === 'paper' ? ' - Plain' : mode === 'customer' ? ' - Customer Copy' : ' - Branded';
  const filename = `Veranda_${rawUnit.unitNo}_Unit_Data_Sheet_${currency}${suffix}.pdf`;
  return renderA4HtmlDocumentToPdfBlob(html, filename, 'Unit Data Sheet');
}
