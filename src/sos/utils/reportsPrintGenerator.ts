import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandHeaderInnerHtml,
} from './letterhead';
import {
  BrokersPerformanceReport,
  LandlordProgressReport,
  LandlordShareRow,
  ReportDateBasis,
  ReportsDataset,
  SalesPerformanceReport,
  SalesTargetsMap,
  computeBrokersPerformanceReport,
  computeLandlordProgressReport,
  computeSalesPerformanceReport,
} from '../services/reportsService';
import type { RelationshipManagerKey } from '../services/accessControl';

export type ExecutiveReportKind = 'sales' | 'brokers' | 'landlord';

export interface ReportPrintParams {
  kind: ExecutiveReportKind;
  dataset: ReportsDataset;
  yearFilter: string;
  monthFilter: string;
  statusMode: 'ALL' | 'CONTRACTED' | 'RESERVED';
  cutoffYm: string;
  targets: SalesTargetsMap;
  includeSoldSchedule?: boolean;
  dateBasis?: ReportDateBasis;
  dateFrom?: string;
  dateTo?: string;
  restrictToRmKey?: RelationshipManagerKey | null;
}

/**
 * Calm, Low-Density Architectural Palette (4 harmonious desaturated tones)
 */
const SOFT_PALETTE = {
  steel: '#4A6FA5', // Primary Soft Steel Navy
  sky: '#7EA8BE', // Soft Sky Slate
  sage: '#8AB6A9', // Muted Sage Mist
  sand: '#C7B8A1', // Warm Architectural Sand
  mist: '#B8C4D0', // Cool Mist Slate
} as const;

const CHART_SLICES_4 = [
  SOFT_PALETTE.steel,
  SOFT_PALETTE.sky,
  SOFT_PALETTE.sage,
  SOFT_PALETTE.sand,
];

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const fmtEgp = (n: number) => Math.round(n).toLocaleString('en-US');
const fmtMillions = (n: number) => {
  if (Math.abs(n) >= 1_000_000_000) {
    return `${(n / 1_000_000_000).toFixed(2)}B`;
  }
  return `${(n / 1_000_000).toFixed(1)}M`;
};
const fmtUnits = (n: number) =>
  Number.isInteger(Math.round(n * 100) / 100)
    ? String(Math.round(n))
    : n.toFixed(1);
const fmtPct = (n: number) => `${n.toFixed(1)}%`;
const fmtPct2 = (n: number) => `${n.toFixed(2)}%`;

function rankPillStyle(rank: number): string {
  if (rank === 1) {
    return 'background:#f5f2eb;color:#5c4d38;border:1px solid #d6c8b4;';
  }
  if (rank === 2) {
    return 'background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;';
  }
  if (rank === 3) {
    return 'background:#f4f6f8;color:#475569;border:1px solid #cbd5e1;';
  }
  return 'background:#f8fafc;color:#64748b;border:1px solid #e2e8f0;';
}

/**
 * Full-Width, Half-Page Executive Donut Diagram (298px SVG ring + spacious callout cards)
 */
function buildLargeDonutDiagramSvg(
  slices: Array<{
    label: string;
    value: number;
    sub?: string;
    color: string;
  }>,
  centerTop: string,
  centerBottom: string,
  diameterPx = 296
): string {
  const activeSlices = slices.filter((s) => s.value > 0);
  const total = slices.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
  const cx = diameterPx / 2;
  const cy = diameterPx / 2;
  const strokeW = 36;
  const r = cx - strokeW / 2 - 6;
  const innerR = r - strokeW / 2 - 10;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const circles = activeSlices
    .map((s) => {
      const len = (s.value / total) * circ;
      const gap = activeSlices.length > 1 ? Math.min(3, len * 0.12) : 0;
      const drawLen = Math.max(0.5, len - gap);
      const dash = `${drawLen.toFixed(2)} ${(circ - drawLen).toFixed(2)}`;
      const rot = (offset / circ) * 360 - 90;
      offset += len;
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${
        s.color
      }" stroke-width="${strokeW}" stroke-dasharray="${dash}" transform="rotate(${rot.toFixed(
        2
      )} ${cx} ${cy})" />`;
    })
    .join('');

  const legendCards = slices
    .map((s) => {
      const pct = total > 0 ? (s.value / total) * 100 : 0;
      return `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 16px;border-radius:10px;border:1px solid #dde5ee;background:#f8fafc;">
        <div style="display:flex;align-items:center;gap:11px;min-width:0;">
          <span style="width:14px;height:14px;border-radius:4px;background:${
            s.color
          };display:inline-block;flex-shrink:0;"></span>
          <div>
            <div style="font-size:12.5px;font-weight:700;color:#1e293b;">${esc(
              s.label
            )}</div>
            ${
              s.sub
                ? `<div style="font-size:10.2px;color:#64748b;margin-top:2px;">${esc(
                    s.sub
                  )}</div>`
                : ''
            }
          </div>
        </div>
        <div style="text-align:right;font-variant-numeric:tabular-nums;flex-shrink:0;">
          <div style="font-size:13px;font-weight:700;color:#1e293b;">${fmtEgp(
            s.value
          )} <span style="font-size:9.5px;color:#64748b;font-weight:600;">EGP</span></div>
          <div style="display:inline-block;margin-top:3px;padding:2px 9px;border-radius:99px;background:#eef4fb;border:1px solid #d5e2f0;color:#365580;font-size:10.5px;font-weight:700;">${fmtPct(
            pct
          )}</div>
        </div>
      </div>`;
    })
    .join('');

  return `<div style="width:100%;display:grid;grid-template-columns:320px 1fr;align-items:center;gap:32px;padding:8px 12px;">
    <div style="display:flex;justify-content:center;">
      <svg width="${diameterPx}" height="${diameterPx}" viewBox="0 0 ${diameterPx} ${diameterPx}" style="display:block;">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="${strokeW}" />
        ${circles}
        <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#ffffff" stroke="#e2e8f0" stroke-width="1" />
        <text x="${cx}" y="${
    cy - 4
  }" text-anchor="middle" font-size="21" font-weight="700" fill="#1e293b">${esc(
    centerTop
  )}</text>
        <text x="${cx}" y="${
    cy + 18
  }" text-anchor="middle" font-size="11.5" font-weight="600" fill="#64748b">${esc(
    centerBottom
  )}</text>
      </svg>
    </div>
    <div style="display:grid;grid-template-columns:1fr;gap:10px;">
      ${legendCards}
    </div>
  </div>`;
}

/**
 * Full-Width, Half-Page Tall Vertical Bar Chart SVG (325px–345px height, 100% report width)
 */
function buildFullWidthVerticalBarsSvg(
  bars: Array<{
    label: string;
    value: number;
    secondaryValue?: number;
    unitsText?: string;
    color?: string;
    secondaryColor?: string;
  }>,
  heightPx = 335,
  defaultColor: string = SOFT_PALETTE.steel
): string {
  if (bars.length === 0) {
    return `<div style="padding:56px;text-align:center;color:#64748b;font-size:12.5px;">No chronological activity in selected filter period.</div>`;
  }
  const visible = bars.slice(-24);
  const maxVal = Math.max(
    1,
    ...visible.map((b) => b.value + (b.secondaryValue || 0))
  );
  const svgW = 1020;
  const padL = 62;
  const padR = 22;
  const padT = 32;
  const padB = 50;
  const plotW = svgW - padL - padR;
  const plotH = heightPx - padT - padB;
  const slotW = plotW / visible.length;
  const barW = Math.min(36, Math.max(15, slotW * 0.58));

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const gridLines = ticks
    .map((t) => {
      const y = padT + plotH * (1 - t);
      const val = maxVal * t;
      return `<g>
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${
        svgW - padR
      }" y2="${y.toFixed(1)}" stroke="${
        t === 0 ? '#cbd5e1' : '#edf2f7'
      }" stroke-width="${t === 0 ? '1.4' : '1'}" stroke-dasharray="${
        t === 0 ? 'none' : '4 4'
      }" />
        <text x="${padL - 10}" y="${(y + 3.5).toFixed(
        1
      )}" text-anchor="end" font-size="10" font-weight="600" fill="#64748b">${esc(
        t === 0 ? '0' : fmtMillions(val)
      )}</text>
      </g>`;
    })
    .join('');

  const barNodes = visible
    .map((b, idx) => {
      const prim = Math.max(0, b.value);
      const sec = Math.max(0, b.secondaryValue || 0);
      const tot = prim + sec;
      const totH = Math.max(3, (tot / maxVal) * plotH);
      const primH = tot > 0 ? (prim / tot) * totH : totH;
      const secH = Math.max(0, totH - primH);
      const x = padL + idx * slotW + (slotW - barW) / 2;
      const yTop = padT + (plotH - totH);
      const yPrim = yTop + secH;
      const col = b.color || defaultColor;
      const secCol = b.secondaryColor || SOFT_PALETTE.sand;

      return `<g>
        ${
          secH > 0.5
            ? `<rect x="${x.toFixed(1)}" y="${yTop.toFixed(
                1
              )}" width="${barW.toFixed(1)}" height="${secH.toFixed(
                1
              )}" rx="4" fill="${secCol}" />`
            : ''
        }
        <rect x="${x.toFixed(1)}" y="${yPrim.toFixed(
        1
      )}" width="${barW.toFixed(1)}" height="${primH.toFixed(
        1
      )}" rx="${secH > 0.5 ? '2' : '4'}" fill="${col}" />
        <text x="${(x + barW / 2).toFixed(1)}" y="${(yTop - 7).toFixed(
        1
      )}" text-anchor="middle" font-size="9.6" font-weight="700" fill="#334155">${esc(
        fmtMillions(tot)
      )}</text>
        ${
          b.unitsText && visible.length <= 16
            ? `<text x="${(x + barW / 2).toFixed(1)}" y="${(
                heightPx - 12
              ).toFixed(
                1
              )}" text-anchor="middle" font-size="8.6" font-weight="600" fill="#64748b">${esc(
                b.unitsText
              )}</text>`
            : ''
        }
        <text x="${(x + barW / 2).toFixed(1)}" y="${(
        heightPx - (b.unitsText && visible.length <= 16 ? 26 : 19)
      ).toFixed(1)}" text-anchor="middle" font-size="${
        visible.length > 18 ? '8.8' : '9.8'
      }" font-weight="700" fill="#475569">${esc(b.label)}</text>
      </g>`;
    })
    .join('');

  return `<svg width="100%" viewBox="0 0 ${svgW} ${heightPx}" style="display:block;">
    ${gridLines}
    ${barNodes}
  </svg>`;
}

/**
 * Full-Width, Half-Page Horizontal Leaderboard Comparison Bars
 */
function buildHorizontalLeaderboardSvg(
  items: Array<{
    rankLabel: string;
    name: string;
    subLabel?: string;
    primaryValue: number;
    secondaryValue?: number;
    rightNote: string;
    primaryColor?: string;
    secondaryColor?: string;
  }>,
  barHeightPx = 24,
  rowGapPx = 15
): string {
  if (items.length === 0) {
    return `<div style="padding:44px;text-align:center;color:#64748b;font-size:12px;">No ranked entries in selected filter period.</div>`;
  }
  const maxVal = Math.max(
    1,
    ...items.map((i) => i.primaryValue + (i.secondaryValue || 0))
  );

  return `<div style="width:100%;display:flex;flex-direction:column;gap:${rowGapPx}px;padding:8px 4px;">
    ${items
      .map((it, idx) => {
        const tot = it.primaryValue + (it.secondaryValue || 0);
        const primPct = Math.max(0, (it.primaryValue / maxVal) * 100);
        const secPct = Math.max(0, ((it.secondaryValue || 0) / maxVal) * 100);
        const pCol = it.primaryColor || SOFT_PALETTE.steel;
        const sCol = it.secondaryColor || SOFT_PALETTE.sand;
        return `<div style="display:grid;grid-template-columns:58px 245px 1fr 220px;align-items:center;gap:14px;">
          <div style="text-align:center;">
            <span style="display:inline-block;padding:3.5px 10px;border-radius:99px;font-size:10.5px;font-weight:700;${rankPillStyle(
              idx + 1
            )}">${esc(it.rankLabel)}</span>
          </div>
          <div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            <span style="font-size:12.5px;font-weight:700;color:#1e293b;">${esc(
              it.name
            )}</span>
            ${
              it.subLabel
                ? `<div style="font-size:10px;color:#64748b;margin-top:1px;">${esc(
                    it.subLabel
                  )}</div>`
                : ''
            }
          </div>
          <div style="height:${barHeightPx}px;background:#f1f5f9;border-radius:99px;overflow:hidden;display:flex;border:1px solid #e2e8f0;">
            ${
              primPct > 0
                ? `<div style="width:${primPct.toFixed(
                    2
                  )}%;height:100%;background:${pCol};"></div>`
                : ''
            }
            ${
              secPct > 0
                ? `<div style="width:${secPct.toFixed(
                    2
                  )}%;height:100%;background:${sCol};"></div>`
                : ''
            }
          </div>
          <div style="text-align:right;font-variant-numeric:tabular-nums;">
            <span style="font-size:12.5px;font-weight:700;color:#1e293b;">${fmtEgp(
              tot
            )} EGP</span>
            <div style="font-size:10px;color:#64748b;font-weight:600;">${esc(
              it.rightNote
            )}</div>
          </div>
        </div>`;
      })
      .join('')}
  </div>`;
}

const YEAR_COLOR_MAP: Record<string, string> = {
  '2024': SOFT_PALETTE.mist,
  '2025': SOFT_PALETTE.sky,
  '2026': SOFT_PALETTE.steel,
};

/**
 * Full-Width Grouped Multi-Year SVG Comparison Chart (Dynamic Active Years)
 */
function buildGroupedMultiYearSvg(
  groups: Array<{
    name: string;
    byYear: Record<string, number>;
  }>,
  years: string[] = ['2024', '2025', '2026'],
  heightPx = 305
): string {
  const activeYears = years.length > 0 ? years : ['2024', '2025', '2026'];
  const maxVal = Math.max(
    1,
    ...groups.flatMap((g) => activeYears.map((yr) => g.byYear[yr] || 0))
  );
  const svgW = 1020;
  const padL = 62;
  const padR = 26;
  const padT = 32;
  const padB = 46;
  const plotW = svgW - padL - padR;
  const plotH = heightPx - padT - padB;
  const groupW = plotW / Math.max(1, groups.length);
  const barW =
    activeYears.length === 1 ? 64 : activeYears.length === 2 ? 52 : 46;
  const gap = 12;
  const clusterW =
    barW * activeYears.length + gap * Math.max(0, activeYears.length - 1);
  const fallbackColors = [
    SOFT_PALETTE.mist,
    SOFT_PALETTE.sky,
    SOFT_PALETTE.steel,
    SOFT_PALETTE.sage,
  ];
  const colorForYear = (yr: string, idx: number) =>
    YEAR_COLOR_MAP[yr] || fallbackColors[idx % fallbackColors.length];

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const grids = ticks
    .map((t) => {
      const y = padT + plotH * (1 - t);
      return `<g>
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${
        svgW - padR
      }" y2="${y.toFixed(1)}" stroke="${
        t === 0 ? '#cbd5e1' : '#edf2f7'
      }" stroke-width="${t === 0 ? '1.4' : '1'}" stroke-dasharray="${
        t === 0 ? 'none' : '4 4'
      }" />
        <text x="${padL - 10}" y="${(y + 3.5).toFixed(
        1
      )}" text-anchor="end" font-size="10" font-weight="600" fill="#64748b">${esc(
        t === 0 ? '0' : fmtMillions(maxVal * t)
      )}</text>
      </g>`;
    })
    .join('');

  const clusters = groups
    .map((g, gi) => {
      const startX = padL + gi * groupW + (groupW - clusterW) / 2;
      const rects = activeYears
        .map((yr, vi) => {
          const v = g.byYear[yr] || 0;
          const h = Math.max(2, (v / maxVal) * plotH);
          const x = startX + vi * (barW + gap);
          const y = padT + (plotH - h);
          return `<g>
            <rect x="${x.toFixed(1)}" y="${y.toFixed(
            1
          )}" width="${barW}" height="${h.toFixed(1)}" rx="5" fill="${colorForYear(
            yr,
            vi
          )}" />
            <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 7).toFixed(
            1
          )}" text-anchor="middle" font-size="10" font-weight="700" fill="#334155">${esc(
            fmtMillions(v)
          )}</text>
          </g>`;
        })
        .join('');
      return `<g>
        ${rects}
        <text x="${(startX + clusterW / 2).toFixed(1)}" y="${(
        heightPx - 16
      ).toFixed(
        1
      )}" text-anchor="middle" font-size="12" font-weight="700" fill="#1e293b">${esc(
        g.name
      )}</text>
      </g>`;
    })
    .join('');

  return `<svg width="100%" viewBox="0 0 ${svgW} ${heightPx}" style="display:block;">
    ${grids}
    ${clusters}
  </svg>`;
}

function renderShareTableRows(
  rows: LandlordShareRow[],
  totalRow?: LandlordShareRow
): string {
  const body = rows
    .map(
      (r) => `<tr>
      <td style="text-align:left;font-weight:700;">${esc(r.label)}</td>
      <td><b>${fmtUnits(r.count)}</b></td>
      <td class="num"><b>${fmtEgp(r.value)}</b></td>
      <td class="num" style="color:#3d6b60;font-weight:700;">${fmtEgp(
        r.selenaShare
      )}</td>
      <td class="num" style="color:#365580;font-weight:700;">${fmtEgp(
        r.rsrShare
      )}</td>
      <td>${fmtPct2(r.pctCount)}</td>
      <td><b>${fmtPct2(r.pctValue)}</b></td>
    </tr>`
    )
    .join('');

  const foot = totalRow
    ? `<tr class="tot-row">
      <td style="text-align:left;">${esc(totalRow.label)}</td>
      <td>${fmtUnits(totalRow.count)}</td>
      <td class="num">${fmtEgp(totalRow.value)}</td>
      <td class="num">${fmtEgp(totalRow.selenaShare)}</td>
      <td class="num">${fmtEgp(totalRow.rsrShare)}</td>
      <td>${fmtPct2(totalRow.pctCount)}</td>
      <td>${fmtPct2(totalRow.pctValue)}</td>
    </tr>`
    : '';

  return body + foot;
}

export function buildExecutiveReportHtml(
  params: ReportPrintParams,
  origin: string,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const isPaper = mode !== 'pdf';
  const isCustomer = mode === 'customer';
  const padTop = isPaper ? '40mm' : '35mm';
  const padSideL = isCustomer ? '30mm' : '14mm';
  const padSideR = isCustomer ? '12mm' : '14mm';

  const rawPages: Array<{ inner: string; sectionLabel: string }> = [];
  const pushPage = (inner: string, sectionLabel: string) => {
    rawPages.push({ inner, sectionLabel });
  };

  // ==========================================================================
  // REPORT 1: SALES PERFORMANCE REPORT (FULL-WIDTH HALF-PAGE DIAGRAMS)
  // ==========================================================================
  if (params.kind === 'sales') {
    const rep: SalesPerformanceReport = computeSalesPerformanceReport(
      params.dataset,
      params.yearFilter,
      params.monthFilter,
      params.statusMode,
      params.targets,
      {
        dateBasis: params.dateBasis,
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
        restrictToRmKey: params.restrictToRmKey,
      }
    );

    const ownPct =
      rep.totals.totalValue > 0
        ? (rep.totals.ownValue / rep.totals.totalValue) * 100
        : 0;
    const sharedPct = 100 - ownPct;

    // PAGE 1: Executive Header + 4 Soft KPI Cards + Salesperson Leaderboard Table
    const leaderboardRowsHtml = rep.rows
      .map(
        (r) => `<tr>
        <td>
          <span class="rank-pill" style="${rankPillStyle(r.rank)}">${esc(
          r.rankLabel
        )}</span>
        </td>
        <td style="text-align:left;">
          <div style="font-size:12.5px;font-weight:700;color:#1e293b;">${esc(
            r.fullName
          )}</div>
        </td>
        <td><b>${fmtUnits(r.ownUnits)}</b></td>
        <td class="num">${fmtEgp(r.ownValue)}</td>
        <td style="background:#faf9f6;"><b>${fmtUnits(r.sharedUnits)}</b>${
          r.sharedDealsRaw > 0
            ? ` <span style="font-size:9.5px;color:#64748b;">(${r.sharedDealsRaw}×½)</span>`
            : ''
        }</td>
        <td class="num" style="background:#faf9f6;">${fmtEgp(r.sharedValue)}</td>
        <td style="background:#f4f7fb;"><b>${fmtUnits(r.totalUnits)}</b></td>
        <td class="num" style="background:#f4f7fb;font-size:12px;"><b>${fmtEgp(
          r.totalValue
        )}</b></td>
        <td class="num">${fmtEgp(r.targetValue)}</td>
        <td>
          <div style="display:flex;align-items:center;gap:8px;justify-content:center;">
            <div style="width:68px;height:7px;background:#e2e8f0;border-radius:99px;overflow:hidden;">
              <div style="width:${Math.min(100, r.attainmentPct).toFixed(
                0
              )}%;height:100%;background:${
          r.attainmentPct >= 100 ? SOFT_PALETTE.sage : SOFT_PALETTE.steel
        };"></div>
            </div>
            <b>${fmtPct(r.attainmentPct)}</b>
          </div>
        </td>
      </tr>`
      )
      .join('');

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">VERANDA SAHL HASHEESH · EXECUTIVE SALES INTELLIGENCE</div>
          <h1>Sales Performance Report</h1>
          <div class="sub">${esc(
            rep.periodLabel
          )} · Shared Deals Credited 50% Value &amp; 0.5 Unit per Salesperson</div>
        </div>
        <div class="head-badge">
          <div class="hb-top">${fmtEgp(rep.totals.totalValue)} EGP</div>
          <div class="hb-sub">${fmtUnits(
            rep.totals.totalUnits
          )} Total Units (${fmtUnits(
        rep.totals.contractedUnits
      )} Contracted · ${fmtUnits(rep.totals.reservedUnits)} Reserved)</div>
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-box kpi-steel">
          <div class="k-lbl">Total Sales Volume</div>
          <div class="k-val">${fmtEgp(rep.totals.totalValue)} EGP</div>
          <div class="k-sub">${fmtUnits(
            rep.totals.totalUnits
          )} Units Across 4 Salespersons</div>
        </div>
        <div class="kpi-box kpi-neutral">
          <div class="k-lbl">Own Sales (100% Solo Credit)</div>
          <div class="k-val">${fmtEgp(rep.totals.ownValue)} EGP</div>
          <div class="k-sub">${fmtUnits(rep.totals.ownUnits)} Solo Units (${fmtPct(
        ownPct
      )} of Volume)</div>
        </div>
        <div class="kpi-box kpi-sand">
          <div class="k-lbl">Shared Sales (÷ 2 Split)</div>
          <div class="k-val">${fmtEgp(rep.totals.sharedValue)} EGP</div>
          <div class="k-sub">${fmtUnits(
            rep.totals.sharedUnits
          )} Weighted Units (${fmtPct(sharedPct)} of Volume)</div>
        </div>
        <div class="kpi-box kpi-sage">
          <div class="k-lbl">Target Achievement</div>
          <div class="k-val">${fmtPct(rep.totals.attainmentPct)}</div>
          <div class="k-sub">Period Target: ${fmtEgp(
            rep.totals.totalTarget
          )} EGP</div>
        </div>
      </div>

      <div class="sec-title">Section 1 — Salesperson Performance Leaderboard (Own Sales vs. Shared Sales ÷ 2)</div>
      <table class="exec-tbl">
        <thead>
          <tr>
            <th rowspan="2">Ranking</th>
            <th rowspan="2" style="text-align:left;">Salesperson</th>
            <th colspan="2">Own Sales (Solo)</th>
            <th colspan="2" style="background:#f8f6f2;">Shared Sales (÷ 2)</th>
            <th colspan="2" style="background:#eef4fb;">Total Sales</th>
            <th rowspan="2">Period Target (EGP)</th>
            <th rowspan="2">Achievement</th>
          </tr>
          <tr>
            <th>Units</th>
            <th>Value (EGP)</th>
            <th style="background:#faf9f6;">Units</th>
            <th style="background:#faf9f6;">Value (EGP)</th>
            <th style="background:#f4f7fb;">Units</th>
            <th style="background:#f4f7fb;">Value (EGP)</th>
          </tr>
        </thead>
        <tbody>
          ${leaderboardRowsHtml}
          <tr class="tot-row">
            <td>Total</td>
            <td style="text-align:left;">Total Salespersons</td>
            <td>${fmtUnits(rep.totals.ownUnits)}</td>
            <td class="num">${fmtEgp(rep.totals.ownValue)}</td>
            <td>${fmtUnits(rep.totals.sharedUnits)}</td>
            <td class="num">${fmtEgp(rep.totals.sharedValue)}</td>
            <td>${fmtUnits(rep.totals.totalUnits)}</td>
            <td class="num">${fmtEgp(rep.totals.totalValue)}</td>
            <td class="num">${fmtEgp(rep.totals.totalTarget)}</td>
            <td>${fmtPct(rep.totals.attainmentPct)}</td>
          </tr>
        </tbody>
      </table>

      <div class="chart-card-compact" style="margin-top:4mm;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;">
          <div class="c-title" style="margin:0;">Portfolio Attribution Split — Own Solo Sales vs. Co-Sold Shared Deals</div>
          <div style="font-size:11px;font-weight:700;color:#475569;">Own: ${fmtPct(
            ownPct
          )} (${fmtUnits(rep.totals.ownUnits)} u) · Shared: ${fmtPct(
        sharedPct
      )} (${fmtUnits(rep.totals.sharedUnits)} u)</div>
        </div>
        <div style="height:16px;border-radius:99px;overflow:hidden;display:flex;background:#f1f5f9;border:1px solid #cbd5e1;">
          <div style="width:${ownPct.toFixed(2)}%;background:${
        SOFT_PALETTE.steel
      };height:100%;"></div>
          <div style="width:${sharedPct.toFixed(2)}%;background:${
        SOFT_PALETTE.sand
      };height:100%;"></div>
        </div>
      </div>
      `,
      'Page 1 · Executive Leaderboard'
    );

    // PAGE 2: Full-Width, Half-Page Donut Diagram — Revenue Share by Salesperson
    const rmDonut = buildLargeDonutDiagramSvg(
      rep.rows.map((r, i) => ({
        label: r.fullName,
        value: r.totalValue,
        sub: `${r.rankLabel} Place · ${fmtUnits(
          r.totalUnits
        )} Units (${fmtUnits(r.ownUnits)} Own + ${fmtUnits(
          r.sharedUnits
        )} Shared)`,
        color: CHART_SLICES_4[i % CHART_SLICES_4.length],
      })),
      fmtMillions(rep.totals.totalValue),
      `${fmtUnits(rep.totals.totalUnits)} Total Units`,
      302
    );

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">FULL-WIDTH REVENUE SHARE DIAGRAM</div>
          <h1>Section 2 — Revenue Share Distribution by Salesperson</h1>
          <div class="sub">${esc(rep.periodLabel)}</div>
        </div>
        <div class="head-badge">
          <div class="hb-top">${fmtMillions(rep.totals.totalValue)} EGP</div>
          <div class="hb-sub">${fmtUnits(rep.totals.totalUnits)} Weighted Units</div>
        </div>
      </div>

      <div class="chart-card-halfpage">
        <div class="c-title">Salesperson Portfolio Share (Solo + 50% Shared Attribution)</div>
        ${rmDonut}
      </div>
      `,
      'Page 2 · Revenue Share Diagram'
    );

    // PAGE 3: Full-Width, Half-Page Horizontal Volume Comparison Diagram
    const rmHorizontalBars = buildHorizontalLeaderboardSvg(
      rep.rows.map((r) => ({
        rankLabel: r.rankLabel,
        name: r.fullName,
        subLabel: `${fmtPct(r.attainmentPct)} Target Achievement`,
        primaryValue: r.ownValue,
        secondaryValue: r.sharedValue,
        rightNote: `${fmtUnits(r.ownUnits)} Own + ${fmtUnits(
          r.sharedUnits
        )} Shared = ${fmtUnits(r.totalUnits)} Units`,
        primaryColor: SOFT_PALETTE.steel,
        secondaryColor: SOFT_PALETTE.sand,
      })),
      32,
      24
    );

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">FULL-WIDTH VOLUME &amp; DEAL SPLIT DIAGRAM</div>
          <h1>Section 3 — Own Solo Sales vs. Shared Deals per Salesperson</h1>
          <div class="sub">${esc(rep.periodLabel)}</div>
        </div>
        <div style="display:flex;gap:16px;align-items:center;font-size:11px;font-weight:700;color:#475569;">
          <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border-radius:3px;background:${
            SOFT_PALETTE.steel
          };display:inline-block;"></span>Own Solo Sales (100%)</span>
          <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border-radius:3px;background:${
            SOFT_PALETTE.sand
          };display:inline-block;"></span>Shared Sales (÷ 2)</span>
        </div>
      </div>

      <div class="chart-card-halfpage">
        <div class="c-title">Horizontal Volume Comparison Across All 4 Salespersons</div>
        ${rmHorizontalBars}
      </div>
      `,
      'Page 3 · Volume Comparison Diagram'
    );

    // PAGE 4: Full-Width, Half-Page Multi-Year Grouped Bar Diagram (Active Selected Years)
    const groupedMultiYearChart = buildGroupedMultiYearSvg(
      rep.rows.map((r) => ({
        name: r.fullName,
        byYear: Object.fromEntries(
          rep.selectedYears.map((yr) => [yr, r.byYear[yr]?.value || 0])
        ),
      })),
      rep.selectedYears,
      315
    );

    const yearLegendHtml = rep.selectedYears
      .map(
        (yr) =>
          `<span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border-radius:3px;background:${
            YEAR_COLOR_MAP[yr] || SOFT_PALETTE.steel
          };display:inline-block;"></span>${esc(yr)}</span>`
      )
      .join('');

    const yearsSpanHeading =
      rep.selectedYears.length >= 3
        ? `${rep.selectedYears[0]} – ${rep.selectedYears[rep.selectedYears.length - 1]}`
        : rep.selectedYears.join(' + ');

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">FULL-WIDTH ANNUAL COMPARISON DIAGRAM</div>
          <h1>Section 4 — Multi-Year Contract Value Comparison (${esc(
            yearsSpanHeading
          )})</h1>
          <div class="sub">Annual Performance Trajectory per Salesperson (${
            rep.dateBasis === 'RESERVATION'
              ? 'By Reservation Year'
              : 'By Contract Year'
          })</div>
        </div>
        <div style="display:flex;gap:16px;align-items:center;font-size:11px;font-weight:700;color:#475569;">
          ${yearLegendHtml}
        </div>
      </div>

      <div class="chart-card-halfpage">
        <div class="c-title">Annual Contract Value per Salesperson (Million EGP)</div>
        ${groupedMultiYearChart}
      </div>
      `,
      'Page 4 · Annual Comparison Diagram'
    );

    // PAGE 5: Spacious Multi-Year Comparison Matrix Table (Selected Years + Selected Years Total)
    const rmYearTopHeadHtml = rep.selectedYears
      .map((yr) => `<th colspan="3">${esc(yr)}</th>`)
      .join('');
    const rmYearSubHeadHtml = rep.selectedYears
      .map(() => `<th>Rank</th><th>Units</th><th>Value (EGP)</th>`)
      .join('');

    const matrixRowsHtml = rep.rows
      .map((r) => {
        const yearCellsHtml = rep.selectedYears
          .map((yr) => {
            const c = r.byYear[yr] || { rankLabel: '—', units: 0, value: 0 };
            return `<td><b>${esc(c.rankLabel)}</b></td>
              <td>${fmtUnits(c.units)}</td>
              <td class="num">${fmtEgp(c.value)}</td>`;
          })
          .join('');
        return `<tr>
          <td style="text-align:left;font-weight:700;">${esc(r.fullName)}</td>
          ${yearCellsHtml}
          <td style="background:#f2f7f5;"><b>${esc(r.cumAll.rankLabel)}</b></td>
          <td style="background:#f2f7f5;"><b>${fmtUnits(r.cumAll.units)}</b></td>
          <td class="num" style="background:#f2f7f5;"><b>${fmtEgp(
            r.cumAll.value
          )}</b></td>
        </tr>`;
      })
      .join('');

    const rmTotYearCellsHtml = rep.selectedYears
      .map((yr) => {
        const ym = rep.yearMatrixTotals.byYear[yr] || { units: 0, value: 0 };
        return `<td>—</td><td>${fmtUnits(ym.units)}</td><td class="num">${fmtEgp(
          ym.value
        )}</td>`;
      })
      .join('');

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">MULTI-YEAR PERFORMANCE MATRIX · ${esc(
            yearsSpanHeading
          )}</div>
          <h1>Section 4 — Multi-Year Salesperson Matrix (${
            rep.dateBasis === 'RESERVATION'
              ? 'Reservation Year'
              : 'Contract Year'
          })</h1>
          <div class="sub">Annual Rank, Units &amp; Contract Value across ${esc(
            rep.selectedYears.join(', ')
          )} &amp; ${esc(rep.selectedYearsTotalLabel)}</div>
        </div>
        <div class="head-badge">
          <div class="hb-top">${fmtUnits(
            rep.yearMatrixTotals.cumAll.units
          )} Units</div>
          <div class="hb-sub">${fmtEgp(
            rep.yearMatrixTotals.cumAll.value
          )} EGP (${esc(rep.selectedYearsTotalLabel)})</div>
        </div>
      </div>

      <table class="exec-tbl" style="font-size:11px;">
        <thead>
          <tr>
            <th rowspan="2" style="text-align:left;">Salesperson</th>
            ${rmYearTopHeadHtml}
            <th colspan="3" style="background:#edf5f2;">${esc(
              rep.selectedYearsTotalLabel
            )}</th>
          </tr>
          <tr>
            ${rmYearSubHeadHtml}
            <th style="background:#f2f7f5;">Rank</th><th style="background:#f2f7f5;">Units</th><th style="background:#f2f7f5;">Value (EGP)</th>
          </tr>
        </thead>
        <tbody>
          ${matrixRowsHtml}
          <tr class="tot-row">
            <td style="text-align:left;">Total</td>
            ${rmTotYearCellsHtml}
            <td>—</td><td>${fmtUnits(
              rep.yearMatrixTotals.cumAll.units
            )}</td><td class="num">${fmtEgp(
        rep.yearMatrixTotals.cumAll.value
      )}</td>
          </tr>
        </tbody>
      </table>
      `,
      'Page 5 · Multi-Year Matrix'
    );

    // PAGE 6: Full-Width, Half-Page Chronological Monthly Trajectory Diagram
    const monthlyChartSvg = buildFullWidthVerticalBarsSvg(
      rep.monthlySeries.map((m) => ({
        label: m.label,
        value: m.contractedValue,
        secondaryValue: m.reservedValue,
        unitsText: `${fmtUnits(m.totalUnits)}u`,
        color: SOFT_PALETTE.steel,
        secondaryColor: SOFT_PALETTE.sand,
      })),
      340,
      SOFT_PALETTE.steel
    );

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">FULL-WIDTH MONTHLY TRAJECTORY DIAGRAM</div>
          <h1>Section 5 — Chronological Monthly Sales Volume</h1>
          <div class="sub">${esc(rep.periodLabel)}</div>
        </div>
        <div style="display:flex;gap:16px;align-items:center;font-size:11px;font-weight:700;color:#475569;">
          <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border-radius:3px;background:${
            SOFT_PALETTE.steel
          };display:inline-block;"></span>Contracted Revenue</span>
          <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border-radius:3px;background:${
            SOFT_PALETTE.sand
          };display:inline-block;"></span>Reserved Pipeline</span>
        </div>
      </div>

      <div class="chart-card-halfpage">
        <div class="c-title">Chronological Monthly Sales Trajectory (Million EGP · Full Report Width)</div>
        ${monthlyChartSvg}
      </div>
      `,
      'Page 6 · Monthly Sales Diagram'
    );

    // PAGE 7+: Paginated Monthly Breakdown Schedule (~13 spacious rows per page)
    const renderSalesMonthTable = (
      rowsChunk: typeof rep.monthlySeries,
      includeTotal: boolean
    ) => `
      <table class="exec-tbl">
        <thead>
          <tr>
            <th style="text-align:left;">Period Month</th>
            <th>Own Units</th>
            <th>Own Value (EGP)</th>
            <th>Shared Units (÷2)</th>
            <th>Shared Value (EGP)</th>
            <th>Contracted Units</th>
            <th>Contracted Value (EGP)</th>
            <th>Reserved Units</th>
            <th>Total Units</th>
            <th>Total Value (EGP)</th>
            <th>Share %</th>
          </tr>
        </thead>
        <tbody>
          ${rowsChunk
            .map(
              (m) => `<tr>
              <td style="text-align:left;font-weight:700;">${esc(m.label)}</td>
              <td>${fmtUnits(m.ownUnits)}</td>
              <td class="num">${fmtEgp(m.ownValue)}</td>
              <td>${fmtUnits(m.sharedUnits)}</td>
              <td class="num">${fmtEgp(m.sharedValue)}</td>
              <td>${fmtUnits(m.contractedUnits)}</td>
              <td class="num">${fmtEgp(m.contractedValue)}</td>
              <td>${fmtUnits(m.reservedUnits)}</td>
              <td><b>${fmtUnits(m.totalUnits)}</b></td>
              <td class="num"><b>${fmtEgp(m.totalValue)}</b></td>
              <td>${fmtPct(m.sharePct)}</td>
            </tr>`
            )
            .join('')}
          ${
            includeTotal
              ? `<tr class="tot-row">
                <td style="text-align:left;">Total Period</td>
                <td>${fmtUnits(rep.totals.ownUnits)}</td>
                <td class="num">${fmtEgp(rep.totals.ownValue)}</td>
                <td>${fmtUnits(rep.totals.sharedUnits)}</td>
                <td class="num">${fmtEgp(rep.totals.sharedValue)}</td>
                <td>${fmtUnits(rep.totals.contractedUnits)}</td>
                <td class="num">${fmtEgp(rep.totals.contractedValue)}</td>
                <td>${fmtUnits(rep.totals.reservedUnits)}</td>
                <td>${fmtUnits(rep.totals.totalUnits)}</td>
                <td class="num">${fmtEgp(rep.totals.totalValue)}</td>
                <td>100.0%</td>
              </tr>`
              : ''
          }
        </tbody>
      </table>`;

    const perMonthPage = 13;
    for (let i = 0; i < rep.monthlySeries.length; i += perMonthPage) {
      const slice = rep.monthlySeries.slice(i, i + perMonthPage);
      const isLast = i + perMonthPage >= rep.monthlySeries.length;
      pushPage(
        `
        <div class="rep-head">
          <div>
            <div class="eyebrow">CHRONOLOGICAL MONTHLY SCHEDULE</div>
            <h1>Section 5 — Monthly Sales Breakdown (Months ${i + 1} – ${
          i + slice.length
        } of ${rep.monthlySeries.length})</h1>
            <div class="sub">${esc(rep.periodLabel)}</div>
          </div>
          <div class="head-badge">
            <div class="hb-top">${fmtUnits(rep.totals.totalUnits)} Total Units</div>
            <div class="hb-sub">${fmtEgp(rep.totals.totalValue)} EGP</div>
          </div>
        </div>
        ${renderSalesMonthTable(slice, isLast)}
        `,
        'Monthly Sales Breakdown'
      );
    }
  }

  // ==========================================================================
  // REPORT 2: BROKERS & AGENCIES PERFORMANCE REPORT (FULL-WIDTH DIAGRAMS)
  // ==========================================================================
  else if (params.kind === 'brokers') {
    const rep: BrokersPerformanceReport = computeBrokersPerformanceReport(
      params.dataset,
      params.yearFilter,
      params.monthFilter,
      params.statusMode,
      {
        dateBasis: params.dateBasis,
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
        restrictToRmKey: params.restrictToRmKey,
      }
    );

    const channelDonut = buildLargeDonutDiagramSvg(
      rep.channelSplit.map((c) => ({
        label: c.label,
        value: c.value,
        sub: `${fmtUnits(c.units)} Units (${fmtUnits(
          c.contractedUnits
        )} Contracted · ${fmtUnits(c.reservedUnits)} Reserved)`,
        color:
          c.type === 'Agency'
            ? SOFT_PALETTE.steel
            : c.type === 'Ambassador'
            ? SOFT_PALETTE.sand
            : SOFT_PALETTE.sage,
      })),
      fmtMillions(rep.totals.allTotalValue),
      `${fmtUnits(rep.totals.allTotalUnits)} Total Deals`,
      292
    );

    // PAGE 1: Executive Channel Overview + Full-Width Half-Page Channel Mix Donut
    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">VERANDA SAHL HASHEESH · CHANNEL &amp; BROKERAGE INTELLIGENCE</div>
          <h1>Brokers &amp; Agencies Performance Report</h1>
          <div class="sub">${esc(
            rep.periodLabel
          )} · Pulled Live from Veranda Sales Sheet · Co-Brokered Deals Split 50%</div>
        </div>
        <div class="head-badge">
          <div class="hb-top">${fmtEgp(rep.totals.brokerTotalValue)} EGP</div>
          <div class="hb-sub">${fmtUnits(
            rep.totals.brokerTotalUnits
          )} Indirect Units across ${rep.totals.activePartnersCount} Partners</div>
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-box kpi-steel">
          <div class="k-lbl">Real Estate Agencies</div>
          <div class="k-val">${fmtEgp(rep.totals.agencyValue)} EGP</div>
          <div class="k-sub">${fmtUnits(rep.totals.agencyUnits)} Units · ${
        rep.totals.activeAgenciesCount
      } Active Agencies</div>
        </div>
        <div class="kpi-box kpi-sand">
          <div class="k-lbl">Ambassadors &amp; Referrals</div>
          <div class="k-val">${fmtEgp(rep.totals.ambassadorValue)} EGP</div>
          <div class="k-sub">${fmtUnits(rep.totals.ambassadorUnits)} Units · ${
        rep.totals.activeAmbassadorsCount
      } Active Partners</div>
        </div>
        <div class="kpi-box kpi-sage">
          <div class="k-lbl">Direct &amp; In-House Sales</div>
          <div class="k-val">${fmtEgp(rep.totals.directValue)} EGP</div>
          <div class="k-sub">${fmtUnits(rep.totals.directUnits)} Units (${fmtPct(
        rep.totals.allTotalValue > 0
          ? (rep.totals.directValue / rep.totals.allTotalValue) * 100
          : 0
      )} Share)</div>
        </div>
        <div class="kpi-box kpi-neutral">
          <div class="k-lbl">Total Portfolio Sales</div>
          <div class="k-val">${fmtEgp(rep.totals.allTotalValue)} EGP</div>
          <div class="k-sub">${fmtUnits(
            rep.totals.allTotalUnits
          )} Total Sales Sheet Deals</div>
        </div>
      </div>

      <div class="chart-card-halfpage">
        <div class="c-title">Section 1 — Channel Mix Distribution (Real Estate Agencies vs. Ambassadors vs. Direct Sales)</div>
        ${channelDonut}
      </div>
      `,
      'Page 1 · Channel Mix Diagram'
    );

    // PAGE 2: Full-Width, Half-Page Top 10 Agencies Horizontal Leaderboard Diagram
    const top10Agencies = rep.agencyRows.slice(0, 10);
    const agenciesLeaderboardSvg = buildHorizontalLeaderboardSvg(
      top10Agencies.map((a) => ({
        rankLabel: a.rankLabel,
        name: a.brokerName,
        primaryValue: a.contractedValue,
        secondaryValue: a.reservedValue,
        rightNote: `${fmtUnits(a.totalUnits)} Units · ${fmtPct(
          a.shareOfChannelValuePct
        )} of Agency Volume`,
        primaryColor: SOFT_PALETTE.steel,
        secondaryColor: SOFT_PALETTE.sand,
      })),
      21,
      12
    );

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">FULL-WIDTH AGENCY VOLUME DIAGRAM</div>
          <h1>Section 2 — Top 10 Agencies Volume Leaderboard</h1>
          <div class="sub">${esc(rep.periodLabel)}</div>
        </div>
        <div style="display:flex;gap:16px;align-items:center;font-size:11px;font-weight:700;color:#475569;">
          <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border-radius:3px;background:${
            SOFT_PALETTE.steel
          };display:inline-block;"></span>Contracted Sales</span>
          <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border-radius:3px;background:${
            SOFT_PALETTE.sand
          };display:inline-block;"></span>Reserved Pipeline</span>
        </div>
      </div>

      <div class="chart-card-halfpage">
        <div class="c-title">Top 10 Ranked Agencies by Contract Value (Full Report Width)</div>
        ${agenciesLeaderboardSvg}
      </div>
      `,
      'Page 2 · Top 10 Agencies Diagram'
    );

    // PAGE 3: Channel Summary Table + Multi-Year Top 10 Agencies Matrix
    const top10MultiYear = [...rep.agencyRows]
      .filter((a) => a.cumAll.value > 0 || a.cumAll.units > 0)
      .sort((a, b) => b.cumAll.value - a.cumAll.value)
      .slice(0, 10);

    const agYearTopHeadHtml = rep.selectedYears
      .map((yr) => `<th colspan="3">${esc(yr)}</th>`)
      .join('');
    const agYearSubHeadHtml = rep.selectedYears
      .map(() => `<th>Rank</th><th>Units</th><th>Value (EGP)</th>`)
      .join('');

    const agMatrixHtml = top10MultiYear
      .map((a) => {
        const yearCellsHtml = rep.selectedYears
          .map((yr) => {
            const c = a.byYear[yr] || { rankLabel: '—', units: 0, value: 0 };
            return `<td>${c.value > 0 ? `<b>${esc(c.rankLabel)}</b>` : '—'}</td>
              <td>${fmtUnits(c.units)}</td>
              <td class="num">${c.value > 0 ? fmtEgp(c.value) : '—'}</td>`;
          })
          .join('');
        return `<tr>
          <td style="text-align:left;font-weight:700;">${esc(a.brokerName)}</td>
          ${yearCellsHtml}
          <td style="background:#f2f7f5;"><b>${esc(a.cumAll.rankLabel)}</b></td>
          <td style="background:#f2f7f5;"><b>${fmtUnits(a.cumAll.units)}</b></td>
          <td class="num" style="background:#f2f7f5;"><b>${fmtEgp(
            a.cumAll.value
          )}</b></td>
        </tr>`;
      })
      .join('');

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">CHANNEL SUMMARY &amp; MULTI-YEAR AGENCY MATRIX</div>
          <h1>Section 3 — Channel Summary &amp; Top 10 Multi-Year Matrix (${
            rep.dateBasis === 'RESERVATION'
              ? 'Reservation Year'
              : 'Contract Year'
          })</h1>
          <div class="sub">Ranked by ${esc(
            rep.selectedYearsTotalLabel
          )} Contract Value · Annual Rank, Units &amp; Contract Value (${esc(
        rep.selectedYears.join(', ')
      )})</div>
        </div>
        <div class="head-badge">
          <div class="hb-top">Top 10 Agencies</div>
          <div class="hb-sub">${esc(rep.selectedYears.join(' · '))} · Total</div>
        </div>
      </div>

      <table class="exec-tbl" style="font-size:10px;margin-bottom:3mm;">
        <thead>
          <tr>
            <th style="text-align:left;">Sales Channel</th>
            <th>Contracted Units</th>
            <th>Contracted Value (EGP)</th>
            <th>Reserved Units</th>
            <th>Reserved Value (EGP)</th>
            <th>Total Units</th>
            <th>Total Value (EGP)</th>
            <th>% by Units</th>
            <th>% by Value</th>
          </tr>
        </thead>
        <tbody>
          ${rep.channelSplit
            .map(
              (c) => `<tr>
              <td style="text-align:left;font-weight:700;">${esc(c.label)}</td>
              <td>${fmtUnits(c.contractedUnits)}</td>
              <td class="num">${fmtEgp(c.contractedValue)}</td>
              <td>${fmtUnits(c.reservedUnits)}</td>
              <td class="num">${fmtEgp(c.reservedValue)}</td>
              <td><b>${fmtUnits(c.units)}</b></td>
              <td class="num"><b>${fmtEgp(c.value)}</b></td>
              <td>${fmtPct(c.pctUnits)}</td>
              <td><b>${fmtPct(c.pct)}</b></td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>

      <table class="exec-tbl" style="font-size:9.8px;">
        <thead>
          <tr>
            <th rowspan="2" style="text-align:left;">Agency</th>
            ${agYearTopHeadHtml}
            <th colspan="3" style="background:#edf5f2;">${esc(
              rep.selectedYearsTotalLabel
            )}</th>
          </tr>
          <tr>
            ${agYearSubHeadHtml}
            <th style="background:#f2f7f5;">Rank</th><th style="background:#f2f7f5;">Units</th><th style="background:#f2f7f5;">Value (EGP)</th>
          </tr>
        </thead>
        <tbody>
          ${agMatrixHtml}
        </tbody>
      </table>
      `,
      'Page 3 · Multi-Year Agency Matrix'
    );

    // PAGE 4: Full-Width, Half-Page Monthly Broker vs. Direct Trajectory Diagram
    const brokerMonthlyChart = buildFullWidthVerticalBarsSvg(
      rep.monthlySeries.map((m) => ({
        label: m.label,
        value: m.brokerValue,
        secondaryValue: m.directValue,
        unitsText: `${fmtUnits(m.totalUnits)}u`,
        color: SOFT_PALETTE.steel,
        secondaryColor: SOFT_PALETTE.sage,
      })),
      330,
      SOFT_PALETTE.steel
    );

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">FULL-WIDTH CHANNEL TRAJECTORY DIAGRAM</div>
          <h1>Section 4 — Chronological Monthly Broker vs. Direct Sales</h1>
          <div class="sub">${esc(rep.periodLabel)}</div>
        </div>
        <div style="display:flex;gap:16px;align-items:center;font-size:11px;font-weight:700;color:#475569;">
          <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border-radius:3px;background:${
            SOFT_PALETTE.steel
          };display:inline-block;"></span>Indirect (Agencies &amp; Ambassadors)</span>
          <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border-radius:3px;background:${
            SOFT_PALETTE.sage
          };display:inline-block;"></span>Direct &amp; In-House</span>
        </div>
      </div>

      <div class="chart-card-halfpage">
        <div class="c-title">Monthly Channel Sales Trajectory (Million EGP · Full Report Width)</div>
        ${brokerMonthlyChart}
      </div>
      `,
      'Page 4 · Monthly Channel Diagram'
    );

    // PAGE 5+: Paginated Complete Agency & Ambassador Register (13 spacious rows per page)
    const activePartners = rep.brokerRows.filter((b) => b.totalUnits > 0);
    const partnerYearHeadHtml = rep.selectedYears
      .map((yr) => `<th>${esc(yr)} Value</th>`)
      .join('');
    const perPartnerPage = 13;
    for (let i = 0; i < activePartners.length; i += perPartnerPage) {
      const chunk = activePartners.slice(i, i + perPartnerPage);
      pushPage(
        `
        <div class="rep-head">
          <div>
            <div class="eyebrow">COMPLETE PARTNER REGISTER</div>
            <h1>Section 5 — Ranked Agencies &amp; Ambassadors Register (Partners ${
              i + 1
            } – ${i + chunk.length} of ${activePartners.length})</h1>
            <div class="sub">${esc(rep.periodLabel)}</div>
          </div>
          <div class="head-badge">
            <div class="hb-top">${activePartners.length} Active Partners</div>
            <div class="hb-sub">${fmtEgp(rep.totals.brokerTotalValue)} EGP Total</div>
          </div>
        </div>

        <table class="exec-tbl">
          <thead>
            <tr>
              <th>Rank</th>
              <th style="text-align:left;">Agency / Ambassador Partner</th>
              <th>Channel</th>
              ${partnerYearHeadHtml}
              <th>Contracted</th>
              <th>Reserved</th>
              <th>Total Units</th>
              <th>Period Value (EGP)</th>
              <th>Share %</th>
            </tr>
          </thead>
          <tbody>
            ${chunk
              .map((b) => {
                const yrCols = rep.selectedYears
                  .map(
                    (yr) =>
                      `<td class="num">${
                        b.byYear[yr]?.value ? fmtEgp(b.byYear[yr].value) : '—'
                      }</td>`
                  )
                  .join('');
                return `<tr>
                <td><span class="rank-pill" style="${rankPillStyle(b.rank)}">${esc(
                  b.rankLabel
                )}</span></td>
                <td style="text-align:left;font-weight:700;">${esc(
                  b.brokerName
                )}</td>
                <td>${esc(b.channelType)}</td>
                ${yrCols}
                <td>${fmtUnits(b.contractedUnits)}</td>
                <td>${fmtUnits(b.reservedUnits)}</td>
                <td><b>${fmtUnits(b.totalUnits)}</b></td>
                <td class="num"><b>${fmtEgp(b.totalValue)}</b></td>
                <td><b>${fmtPct(b.shareOfBrokerValuePct)}</b></td>
              </tr>`;
              })
              .join('')}
          </tbody>
        </table>
        `,
        'Partner Register'
      );
    }
  }

  // ==========================================================================
  // REPORT 3: LANDLORD PROGRESS REPORT (PHASE 2 · SELENA 68% / RSR 32%)
  // ==========================================================================
  else {
    const rep: LandlordProgressReport = computeLandlordProgressReport(
      params.dataset,
      params.cutoffYm
    );

    const statusColors: Record<string, string> = {
      Contracted: SOFT_PALETTE.steel,
      Reserved: SOFT_PALETTE.sand,
      Available: SOFT_PALETTE.sky,
      Unreleased: SOFT_PALETTE.mist,
    };
    const contractedRow = rep.statusRows.find((s) => s.label === 'Contracted')!;

    // PAGE 1: Section 1 — By Unit Status Table + Full-Width Half-Page Donut Diagram
    const statusDonut = buildLargeDonutDiagramSvg(
      rep.statusRows.map((s) => ({
        label: s.label,
        value: s.value,
        sub: `${s.count} Units (${fmtPct2(
          s.pctCount
        )} of Phase 2 Count) · RSR 32%: ${fmtEgp(s.rsrShare)} EGP`,
        color: statusColors[s.label] || SOFT_PALETTE.mist,
      })),
      fmtMillions(rep.portfolioTotal.value),
      `${rep.portfolioTotal.count} Phase 2 Units`,
      isPaper ? 264 : 276
    );

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">VERANDA SAHL HASHEESH PHASE 2 · SHAREHOLDER &amp; LANDLORD REPORT</div>
          <h1>Landlord Executive Progress Report — 1. By Unit Status</h1>
          <div class="sub">${esc(
            rep.cutoffLabel
          )} · Selena Development Share (68%) &amp; RSR Landlord Share (32%)</div>
        </div>
        <div class="head-badge">
          <div class="hb-top">${fmtEgp(contractedRow.value)} EGP</div>
          <div class="hb-sub">${contractedRow.count} Contracted Units (${fmtPct2(
        contractedRow.pctCount
      )} of ${rep.portfolioTotal.count})</div>
        </div>
      </div>

      <table class="exec-tbl" style="margin-bottom:3mm;">
        <thead>
          <tr>
            <th style="text-align:left;">Unit Status</th>
            <th>Count</th>
            <th>Value (EGP)</th>
            <th>Selena Share (68%)</th>
            <th>RSR Share (32%)</th>
            <th>% by Count</th>
            <th>% by Value</th>
          </tr>
        </thead>
        <tbody>
          ${renderShareTableRows(rep.statusRows, rep.portfolioTotal)}
        </tbody>
      </table>

      <div class="chart-card-halfpage" style="min-height:${isPaper ? '75mm' : '82mm'};">
        <div class="c-title">Phase 2 Portfolio Valuation &amp; Unit Status Distribution</div>
        ${statusDonut}
      </div>
      `,
      'Section 1 · By Unit Status'
    );

    // PAGE 2: Section 2 — Sold Units By Unit Type Table + Full-Width Half-Page Donut Diagram
    const typeDonut = buildLargeDonutDiagramSvg(
      rep.typologyRows.map((t, i) => ({
        label: t.label,
        value: t.value,
        sub: `${t.count} Sold Units (${fmtPct2(
          t.pctCount
        )} of Sold Count) · RSR 32%: ${fmtEgp(t.rsrShare)} EGP`,
        color: CHART_SLICES_4[i % CHART_SLICES_4.length],
      })),
      fmtMillions(rep.contractedTotal.value),
      `${rep.contractedTotal.count} Sold Units`,
      isPaper ? 264 : 276
    );

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">SOLD UNITS TYPOLOGY MIX · SELENA 68% / RSR 32%</div>
          <h1>Landlord Progress Report — 2. Sold Units By Unit Type</h1>
          <div class="sub">${esc(
            rep.cutoffLabel
          )} · Breakdown across Studio, 1 Bedroom, 2 Bedrooms &amp; Coastal Villas</div>
        </div>
        <div class="head-badge">
          <div class="hb-top">${rep.contractedTotal.count} Sold Units</div>
          <div class="hb-sub">RSR 32% Share: ${fmtEgp(
            rep.contractedTotal.rsrShare
          )} EGP</div>
        </div>
      </div>

      <table class="exec-tbl" style="margin-bottom:3mm;">
        <thead>
          <tr>
            <th style="text-align:left;">Unit Type</th>
            <th>Count</th>
            <th>Value (EGP)</th>
            <th>Selena Share (68%)</th>
            <th>RSR Share (32%)</th>
            <th>% by Count</th>
            <th>% by Value</th>
          </tr>
        </thead>
        <tbody>
          ${renderShareTableRows(rep.typologyRows, rep.contractedTotal)}
        </tbody>
      </table>

      <div class="chart-card-halfpage" style="min-height:${isPaper ? '75mm' : '82mm'};">
        <div class="c-title">Sold Units Valuation Distribution by Residence Typology</div>
        ${typeDonut}
      </div>
      `,
      'Section 2 · Sold Units By Type'
    );

    // PAGE 3: Full-Width Enclave Progress Diagram + Enclave & Annual Tables
    const courtLeaderboard = buildHorizontalLeaderboardSvg(
      rep.courtRows.map((c, idx) => ({
        rankLabel: `Court ${c.court}`,
        name: `${c.label} Enclave`,
        subLabel: `${c.count} Total Units`,
        primaryValue: c.value,
        rightNote: `${c.contracted} Contr · ${c.reserved} Resv · ${
          c.available + c.unreleased
        } Unsold`,
        primaryColor: CHART_SLICES_4[idx % CHART_SLICES_4.length],
      })),
      22,
      14
    );

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">ENCLAVE &amp; ANNUAL PERFORMANCE SUMMARY</div>
          <h1>Landlord Progress Report — Enclave Breakdown &amp; Annual Summary</h1>
          <div class="sub">${esc(rep.cutoffLabel)}</div>
        </div>
        <div class="head-badge">
          <div class="hb-top">Courts D · E · F · G</div>
          <div class="hb-sub">${rep.portfolioTotal.count} Total Residences &amp; Villas</div>
        </div>
      </div>

      <div class="chart-card-halfpage" style="min-height:76mm;margin-bottom:3.5mm;">
        <div class="c-title">Phase 2 Valuation &amp; Absorption across Courts D, E, F &amp; G</div>
        ${courtLeaderboard}
      </div>

      <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:5mm;align-items:start;">
        <div>
          <div class="sec-title">Enclave / Court Status &amp; Share Summary</div>
          <table class="exec-tbl" style="font-size:10.4px;">
            <thead>
              <tr>
                <th style="text-align:left;">Court</th>
                <th>Contr.</th>
                <th>Resv.</th>
                <th>Avail.</th>
                <th>Unrel.</th>
                <th>Total</th>
                <th>Value (EGP)</th>
                <th>RSR (32%)</th>
              </tr>
            </thead>
            <tbody>
              ${rep.courtRows
                .map(
                  (c) => `<tr>
                  <td style="text-align:left;font-weight:700;">${esc(c.label)}</td>
                  <td><b>${c.contracted}</b></td>
                  <td>${c.reserved}</td>
                  <td>${c.available}</td>
                  <td>${c.unreleased}</td>
                  <td><b>${c.count}</b></td>
                  <td class="num">${fmtEgp(c.value)}</td>
                  <td class="num" style="color:#365580;font-weight:700;">${fmtEgp(
                    c.rsrShare
                  )}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <div>
          <div class="sec-title">Annual Contracted Revenue Summary</div>
          <table class="exec-tbl" style="font-size:10.4px;">
            <thead>
              <tr>
                <th style="text-align:left;">Year</th>
                <th>Count</th>
                <th>Value (EGP)</th>
                <th>Selena (68%)</th>
                <th>RSR (32%)</th>
              </tr>
            </thead>
            <tbody>
              ${rep.yearlyRows
                .map(
                  (y) => `<tr>
                  <td style="text-align:left;font-weight:700;">${esc(y.label)}</td>
                  <td><b>${y.count}</b></td>
                  <td class="num">${fmtEgp(y.value)}</td>
                  <td class="num" style="color:#3d6b60;font-weight:700;">${fmtEgp(
                    y.selenaShare
                  )}</td>
                  <td class="num" style="color:#365580;font-weight:700;">${fmtEgp(
                    y.rsrShare
                  )}</td>
                </tr>`
                )
                .join('')}
              <tr class="tot-row">
                <td style="text-align:left;">Total</td>
                <td>${rep.monthlyTotal.count}</td>
                <td class="num">${fmtEgp(rep.monthlyTotal.value)}</td>
                <td class="num">${fmtEgp(rep.monthlyTotal.selenaShare)}</td>
                <td class="num">${fmtEgp(rep.monthlyTotal.rsrShare)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      `,
      'Enclave & Annual Summary'
    );

    // PAGE 4: Full-Width, Half-Page+ Monthly Revenue Trajectory SVG Chart
    const landlordMonthlyChart = buildFullWidthVerticalBarsSvg(
      rep.monthlyRows.map((m) => ({
        label: m.label,
        value: m.value,
        unitsText: `${m.count}u`,
        color: SOFT_PALETTE.steel,
      })),
      345,
      SOFT_PALETTE.steel
    );

    pushPage(
      `
      <div class="rep-head">
        <div>
          <div class="eyebrow">FULL-WIDTH MONTHLY REVENUE DIAGRAM</div>
          <h1>Landlord Progress Report — 3. Monthly Sales Trajectory</h1>
          <div class="sub">${esc(
            rep.cutoffLabel
          )} · Monthly Contracted Revenue in Million EGP</div>
        </div>
        <div class="head-badge">
          <div class="hb-top">${rep.monthlyRows.length} Reporting Months</div>
          <div class="hb-sub">RSR 32% Total: ${fmtEgp(
            rep.monthlyTotal.rsrShare
          )} EGP</div>
        </div>
      </div>

      <div class="chart-card-halfpage">
        <div class="c-title">Monthly Contracted Revenue Trajectory (Million EGP · Full Report Width)</div>
        ${landlordMonthlyChart}
      </div>
      `,
      'Section 3 · Monthly Trajectory Diagram'
    );

    // PAGE 5+: Paginated Monthly Contract Schedule (18 rows per page to maximize layout efficiency and reduce page count)
    const perMonthRows = 18;
    for (let i = 0; i < rep.monthlyRows.length; i += perMonthRows) {
      const slice = rep.monthlyRows.slice(i, i + perMonthRows);
      const isLast = i + perMonthRows >= rep.monthlyRows.length;
      pushPage(
        `
        <div class="rep-head">
          <div>
            <div class="eyebrow">CHRONOLOGICAL MONTHLY SCHEDULE</div>
            <h1>Landlord Progress Report — 3. By Month (Months ${i + 1} – ${
          i + slice.length
        } of ${rep.monthlyRows.length})</h1>
            <div class="sub">${esc(
              rep.cutoffLabel
            )} · % by Count &amp; % by Value Denominated Against Total Phase 2 Portfolio (${
          rep.portfolioTotal.count
        } Units)</div>
          </div>
          <div class="head-badge">
            <div class="hb-top">${rep.monthlyTotal.count} Sold Units</div>
            <div class="hb-sub">${fmtPct2(
              rep.monthlyTotal.pctCount
            )} Count · ${fmtPct2(rep.monthlyTotal.pctValue)} Value</div>
          </div>
        </div>

        <table class="exec-tbl">
          <thead>
            <tr>
              <th style="text-align:left;">Month</th>
              <th>Count</th>
              <th>Value (EGP)</th>
              <th>Selena Share (68%)</th>
              <th>RSR Share (32%)</th>
              <th>% by Count</th>
              <th>% by Value</th>
            </tr>
          </thead>
          <tbody>
            ${renderShareTableRows(
              slice,
              isLast ? rep.monthlyTotal : undefined
            )}
          </tbody>
        </table>
        `,
        'Section 3 · By Month Schedule'
      );
    }

    // OPTIONAL SECTION 4: Paginated Sold Units Report (dynamic line-aware pagination for clean 2-line wrapping)
    if (params.includeSoldSchedule) {
      const formatPctCompact = (pct: number): string => {
        if (!pct || pct <= 0) return '—';
        const rounded = Math.round(pct * 10) / 10;
        return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
      };

      const planBadgeHtml = (plan: string): string => {
        const cleanPlan = (plan || '').trim();
        if (!cleanPlan) return '—';
        if (isPaper) return `<b>${esc(cleanPlan)}</b>`;
        const cls = /cash/i.test(cleanPlan)
          ? 'plan-pill plan-cash'
          : /month|1\s*year|2\s*year|3\s*year|4\s*year/i.test(cleanPlan)
          ? 'plan-pill plan-short'
          : 'plan-pill plan-std';
        return `<span class="${cls}">${esc(cleanPlan)}</span>`;
      };

      // Pack rows dynamically by estimated height so 2-line wrapped rows never clip the footer
      const maxPageWeight = isPaper ? 17.5 : 18.5;
      const chunks: Array<{ startIdx: number; rows: typeof rep.soldSchedule }> = [];
      let curRows: typeof rep.soldSchedule = [];
      let curStart = 0;
      let curWeight = 0;

      for (let idx = 0; idx < rep.soldSchedule.length; idx++) {
        const row = rep.soldSchedule[idx];
        const isTwoLine =
          (row.clientName || '').length > 42 ||
          (row.discountReason || '').length > 30;
        const w = isTwoLine ? 1.55 : 1.0;
        if (curRows.length > 0 && curWeight + w > maxPageWeight) {
          chunks.push({ startIdx: curStart, rows: curRows });
          curRows = [row];
          curStart = idx;
          curWeight = w;
        } else {
          curRows.push(row);
          curWeight += w;
        }
      }
      if (curRows.length > 0) {
        // Ensure final page also has room for the Total row (weight ~1.4)
        if (curRows.length > 1 && curWeight + 1.4 > maxPageWeight) {
          const lastRow = curRows.pop()!;
          chunks.push({ startIdx: curStart, rows: curRows });
          chunks.push({
            startIdx: rep.soldSchedule.length - 1,
            rows: [lastRow],
          });
        } else {
          chunks.push({ startIdx: curStart, rows: curRows });
        }
      }

      const totalDiscPct =
        rep.soldScheduleTotals.unitPrice > 0
          ? (rep.soldScheduleTotals.difference /
              rep.soldScheduleTotals.unitPrice) *
            100
          : 0;

      chunks.forEach(({ startIdx, rows: chunk }, pageIdx) => {
        const isLast = pageIdx === chunks.length - 1;
        pushPage(
          `
          <div class="rep-head">
            <div>
              <div class="eyebrow">SOLD UNITS REGISTER</div>
              <h1>Landlord Progress Report — 4. Sold Units Report (Units ${
                startIdx + 1
              } – ${startIdx + chunk.length} of ${rep.soldSchedule.length})</h1>
              <div class="sub">${esc(rep.cutoffLabel)} · All Monetary Values in EGP</div>
            </div>
            <div class="head-badge">
              <div class="hb-top">${rep.soldSchedule.length} Sold Units</div>
              <div class="hb-sub">${fmtEgp(
                rep.soldScheduleTotals.contractPrice
              )} EGP Contracted</div>
            </div>
          </div>

          <table class="exec-tbl sold-reg-tbl">
            <colgroup>
              <col style="width:3.0%;" />
              <col style="width:7.0%;" />
              <col style="width:26.6%;" />
              <col style="width:9.0%;" />
              <col style="width:4.8%;" />
              <col style="width:8.2%;" />
              <col style="width:9.2%;" />
              <col style="width:5.0%;" />
              <col style="width:8.2%;" />
              <col style="width:19.0%;" />
            </colgroup>
            <thead>
              <tr>
                <th>SN</th>
                <th>Unit Code</th>
                <th class="wrap-left">Client Name</th>
                <th>Unit Price</th>
                <th>Disc. %</th>
                <th>Discount</th>
                <th>Final Price</th>
                <th>D/P</th>
                <th>Payment Plan</th>
                <th class="wrap-left">Discount Reason</th>
              </tr>
            </thead>
            <tbody>
              ${chunk
                .map((s) => {
                  const rowDiscPct =
                    s.unitPrice > 0 && s.difference > 0
                      ? (s.difference / s.unitPrice) * 100
                      : 0;
                  return `<tr>
                  <td>${s.sn}</td>
                  <td><b>${esc(s.unitNo)}</b></td>
                  <td class="wrap-left">${esc(s.clientName)}</td>
                  <td class="num">${fmtEgp(s.unitPrice)}</td>
                  <td style="font-variant-numeric:tabular-nums;font-weight:${
                    rowDiscPct > 0 ? '700' : '400'
                  };color:${rowDiscPct > 0 ? '#3d6b60' : '#94a3b8'};">${formatPctCompact(
                    rowDiscPct
                  )}</td>
                  <td class="num" style="color:${
                    s.difference > 0 ? '#3d6b60' : '#94a3b8'
                  };">${fmtEgp(s.difference)}</td>
                  <td class="num"><b>${fmtEgp(s.contractPrice)}</b></td>
                  <td style="font-weight:600;font-variant-numeric:tabular-nums;">${formatPctCompact(
                    s.dpPct
                  )}</td>
                  <td>${planBadgeHtml(s.paymentPlan)}</td>
                  <td class="wrap-left" style="color:#475569;">${esc(
                    s.discountReason
                  )}</td>
                </tr>`;
                })
                .join('')}
              ${
                isLast
                  ? `<tr class="tot-row">
                    <td>—</td>
                    <td colspan="2" class="wrap-left">Total Sold Units (${
                      rep.soldSchedule.length
                    })</td>
                    <td class="num">${fmtEgp(
                      rep.soldScheduleTotals.unitPrice
                    )}</td>
                    <td>${formatPctCompact(totalDiscPct)}</td>
                    <td class="num">${fmtEgp(
                      rep.soldScheduleTotals.difference
                    )}</td>
                    <td class="num">${fmtEgp(
                      rep.soldScheduleTotals.contractPrice
                    )}</td>
                    <td>—</td>
                    <td></td>
                    <td></td>
                  </tr>`
                  : ''
              }
            </tbody>
          </table>
          `,
          'Section 4 · Sold Units Report'
        );
      });
    }
  }

  const totalPages = rawPages.length;
  const pagesHtml = rawPages
    .map(
      (p, idx) => `
    <div class="report-page">
      <div>
        <div class="lh-top" dir="ltr">
          ${renderBrandHeaderInnerHtml(origin)}
        </div>
        ${p.inner}
      </div>
      <div class="lh-foot" dir="ltr">Selena Development · Veranda Sahl Hasheesh · Executive Sales Report · Page ${idx + 1} of ${totalPages}</div>
    </div>`
    )
    .join('');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Executive Report — Selena Development</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: ${isPaper ? '#000000' : '#1e293b'};
    font-family: 'Carlito', Calibri, Arial, Helvetica, sans-serif;
    font-size: 11px;
    line-height: 1.38;
  }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? 'body, body * { color: #000000 !important; }' : ''}

  .report-page {
    --lh-bleed-left: ${padSideL};
    position: relative;
    width: 297mm;
    height: 210mm;
    margin: 0 auto;
    padding: ${padTop} ${padSideR} 8mm ${padSideL};
    background: #fff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
  }
  .report-page:last-child { page-break-after: auto; break-after: auto; }

  .lh-top {
    position: absolute;
    top: 15mm;
    left: 14mm;
    right: 14mm;
    min-height: 10mm;
    display: flex;
    visibility: ${isPaper ? 'hidden' : 'visible'};
    align-items: center;
    justify-content: space-between;
  }

  .rep-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: 2.4mm;
    border-bottom: 1.5px solid #cbd5e1;
    margin-bottom: 3.4mm;
  }
  .eyebrow {
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.13em;
    color: #5b789c;
    text-transform: uppercase;
  }
  .rep-head h1 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 19px;
    font-weight: 700;
    margin: 2px 0 2px 0;
    color: #1e293b;
  }
  .rep-head .sub { font-size: 10.5px; color: #64748b; }
  .head-badge {
    text-align: right;
    background: #f8fafc;
    border: 1px solid #d5dfe9;
    border-radius: 10px;
    padding: 5.5px 14px;
    flex-shrink: 0;
  }
  .hb-top { font-size: 14.5px; font-weight: 700; color: #2c4468; font-variant-numeric: tabular-nums; }
  .hb-sub { font-size: 9.5px; color: #64748b; margin-top: 1px; }

  .kpi-strip {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 4mm;
    margin-bottom: 3.4mm;
  }
  .kpi-box {
    border-radius: 11px;
    padding: 9.5px 13px;
    border: 1px solid #dde5ee;
    background: #f8fafc;
  }
  .kpi-steel { background: #f3f7fb; border-color: #d4e1ef; }
  .kpi-sage { background: #f3f8f6; border-color: #d6e5df; }
  .kpi-sand { background: #faf8f4; border-color: #e6ded0; }
  .kpi-neutral { background: #f8fafc; border-color: #e2e8f0; }
  .k-lbl { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; color: #64748b; }
  .k-val { font-size: 15px; font-weight: 700; color: #1e293b; margin: 3px 0 2px 0; font-variant-numeric: tabular-nums; }
  .k-sub { font-size: 9.5px; color: #64748b; }

  .chart-card-halfpage {
    width: 100%;
    min-height: ${isPaper ? '82mm' : '88mm'};
    border: 1px solid #d8e1eb;
    border-radius: 12px;
    padding: 12px 16px;
    background: #ffffff;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .chart-card-compact {
    width: 100%;
    border: 1px solid #d8e1eb;
    border-radius: 11px;
    padding: 10px 15px;
    background: #fcfdfe;
  }

  .c-title {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #365580;
    margin-bottom: 9px;
  }

  .sec-title {
    font-size: 10.8px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #365580;
    margin-bottom: 2mm;
  }

  .rank-pill {
    display: inline-block;
    padding: 2px 9px;
    border-radius: 99px;
    font-size: 10px;
    font-weight: 700;
  }

  table.exec-tbl {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid #d5dfe9;
    font-size: 11px;
  }
  table.exec-tbl th, table.exec-tbl td {
    padding: 6.2px 9px;
    border-bottom: 1px solid #e7edf4;
    border-right: 1px solid #f1f5f9;
    text-align: center;
    white-space: nowrap;
  }
  table.exec-tbl th {
    background: ${isPaper ? '#f8fafc' : '#f3f7fb'};
    color: #2c4468;
    font-weight: 700;
    font-size: 9.6px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    border-bottom: 1.2px solid #cbd8e6;
  }
  table.exec-tbl td.num { font-variant-numeric: tabular-nums; text-align: right; }
  table.exec-tbl tr.tot-row td {
    background: #f3f6fa;
    font-weight: 700;
    border-top: 1.6px solid #94a3b8;
    color: #1e293b;
    font-size: 11.2px;
  }

  /* Sold Units Register (9-column full-visibility layout with clean 2-line wrapping) */
  table.exec-tbl.sold-reg-tbl {
    table-layout: fixed;
    font-size: 9.5px;
  }
  table.exec-tbl.sold-reg-tbl th,
  table.exec-tbl.sold-reg-tbl td {
    padding: 4.5px 5px;
    vertical-align: middle;
  }
  table.exec-tbl.sold-reg-tbl th {
    font-size: 8.2px;
    letter-spacing: 0.03em;
    white-space: normal;
    line-height: 1.18;
  }
  table.exec-tbl.sold-reg-tbl th.wrap-left,
  table.exec-tbl.sold-reg-tbl td.wrap-left {
    text-align: left;
    white-space: normal;
    word-break: break-word;
    line-height: 1.24;
  }
  table.exec-tbl.sold-reg-tbl tr.tot-row td {
    font-size: 9.6px;
    white-space: nowrap;
  }
  .plan-pill {
    display: inline-block;
    padding: 1.5px 6px;
    border-radius: 4px;
    font-size: 8.4px;
    font-weight: 700;
    line-height: 1.2;
  }
  .plan-cash {
    background: #ecfdf5;
    color: #065f46;
    border: 1px solid #a7f3d0;
  }
  .plan-short {
    background: #eff6ff;
    color: #1e40af;
    border: 1px solid #bfdbfe;
  }
  .plan-std {
    background: #f1f5f9;
    color: #334155;
    border: 1px solid #cbd5e1;
  }

  .lh-foot {
    visibility: visible;
    text-align: right;
    font-size: 9.5px;
    font-weight: 600;
    color: ${isPaper ? '#000000' : '#64748b'};
    line-height: 1.2;
    padding-top: 1.2mm;
  }

  @media screen {
    html, body { background: #64748b; padding: 5mm 0; }
    .report-page { margin: 5mm auto; box-shadow: 0 8px 32px rgba(15,23,42,0.22); }
  }
  @media print {
    html, body { background: #fff; padding: 0; }
    .report-page { margin: 0; box-shadow: none; }
  }
</style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`;
}

export async function buildExecutiveReportPdfBlob(
  params: ReportPrintParams,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const html = buildExecutiveReportHtml(params, origin, mode);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '310mm';
  iframe.style.height = '1800mm';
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
      throw new Error('Could not initialize Executive Report PDF renderer.');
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

    const pages = Array.from(idoc.querySelectorAll<HTMLElement>('.report-page'));
    if (pages.length === 0) throw new Error('Missing report pages.');

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      p.style.boxShadow = 'none';
      p.style.margin = '0';
      const canvas = await html2canvas(p, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      if (i > 0) doc.addPage();
      doc.addImage(
        canvas.toDataURL('image/jpeg', 0.94),
        'JPEG',
        0,
        0,
        297,
        210,
        undefined,
        'FAST'
      );
    }

    const base =
      params.kind === 'sales'
        ? 'Veranda_Sales_Performance_Report'
        : params.kind === 'brokers'
        ? 'Veranda_Brokers_Performance_Report'
        : `Veranda_Landlord_Progress_Report_${params.cutoffYm}`;
    const suffix = mode !== 'pdf' ? ' - Plain' : ' - Branded';
    return {
      blob: doc.output('blob'),
      filename: `${base}${suffix}.pdf`,
    };
  } finally {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }
}
