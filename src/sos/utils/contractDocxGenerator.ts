import JSZip from 'jszip';
import { UnitDetails } from '../types/proposal';
import { ContractBuyer, ContractOptions, buildContractHtml } from './contractGenerator';
import { LetterheadOutputMode, SELENA_LOGO_COLOR_PATH } from './letterhead';

const xmlEsc = (s: string): string =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

// 1 mm = 56.6929 twips; 1 mm = 36000 EMUs
const mmToTwips = (mm: number) => Math.round(mm * 56.6929);
const mmToEmu = (mm: number) => Math.round(mm * 36000);

interface RunFragment {
  text: string;
  bold?: boolean;
  italic?: boolean;
  color?: string;
}

function extractInlineFragments(
  node: Node,
  inherited: { bold?: boolean; italic?: boolean; color?: string } = {}
): RunFragment[] {
  const out: RunFragment[] = [];
  if (node.nodeType === Node.TEXT_NODE) {
    const raw = (node.textContent || '').replace(/\s+/g, ' ');
    if (raw) out.push({ text: raw, ...inherited });
    return out;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return out;
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (tag === 'br') {
    out.push({ text: '\n', ...inherited });
    return out;
  }
  if (tag === 'script' || tag === 'style' || tag === 'svg') return out;

  const next = {
    bold: inherited.bold || tag === 'b' || tag === 'strong' || tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'th',
    italic: inherited.italic || tag === 'i' || tag === 'em',
    color: inherited.color,
  };
  for (let i = 0; i < el.childNodes.length; i++) {
    out.push(...extractInlineFragments(el.childNodes[i], next));
  }
  return out;
}

function renderRunsXml(
  fragments: RunFragment[],
  opts: {
    sizeHalfPt: number;
    fontEn?: string;
    fontAr?: string;
    rtl?: boolean;
    defaultBold?: boolean;
    defaultColor?: string;
  }
): string {
  const fontEn = opts.fontEn || 'Calibri';
  const fontAr = opts.fontAr || 'Calibri';
  const sz = Math.round(opts.sizeHalfPt);
  const parts: string[] = [];

  for (const frag of fragments) {
    if (!frag.text) continue;
    const lines = frag.text.split('\n');
    lines.forEach((line, idx) => {
      if (idx > 0) {
        parts.push('<w:r><w:br/></w:r>');
      }
      if (!line) return;
      const isBold = frag.bold || opts.defaultBold;
      const color = frag.color || opts.defaultColor || '09090B';
      const rPr = [
        `<w:rFonts w:ascii="${fontEn}" w:hAnsi="${fontEn}" w:cs="${fontAr}"/>`,
        isBold ? '<w:b/><w:bCs/>' : '',
        frag.italic ? '<w:i/><w:iCs/>' : '',
        `<w:color w:val="${color}"/>`,
        `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`,
        opts.rtl ? '<w:rtl/>' : '',
      ]
        .filter(Boolean)
        .join('');
      parts.push(`<w:r><w:rPr>${rPr}</w:rPr><w:t xml:space="preserve">${xmlEsc(line)}</w:t></w:r>`);
    });
  }
  return parts.join('');
}

function makeParagraphXml(
  fragments: RunFragment[],
  opts: {
    rtl?: boolean;
    align?: 'left' | 'right' | 'center' | 'both';
    sizeHalfPt?: number;
    bold?: boolean;
    color?: string;
    spaceBefore?: number;
    spaceAfter?: number;
    line?: number;
    keepNext?: boolean;
    borderBottomColor?: string;
  } = {}
): string {
  const jc = opts.align || (opts.rtl ? 'both' : 'both');
  const pPr = [
    opts.rtl ? '<w:bidi/>' : '',
    opts.keepNext ? '<w:keepNext/>' : '',
    `<w:spacing w:before="${opts.spaceBefore ?? 0}" w:after="${opts.spaceAfter ?? 60}" w:line="${opts.line ?? 276}" w:lineRule="auto"/>`,
    opts.borderBottomColor
      ? `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="3" w:color="${opts.borderBottomColor}"/></w:pBdr>`
      : '',
    `<w:jc w:val="${jc}"/>`,
  ]
    .filter(Boolean)
    .join('');

  const trimmed: RunFragment[] = fragments.map((f, idx) => {
    let t = f.text;
    if (idx === 0) t = t.replace(/^\s+/, '');
    if (idx === fragments.length - 1) t = t.replace(/\s+$/, '');
    return { ...f, text: t };
  });

  const runs = renderRunsXml(trimmed, {
    sizeHalfPt: opts.sizeHalfPt ?? (opts.rtl ? 20 : 21),
    rtl: opts.rtl,
    defaultBold: opts.bold,
    defaultColor: opts.color,
  });

  return `<w:p><w:pPr>${pPr}</w:pPr>${runs}</w:p>`;
}

function makePlainParagraphXml(
  text: string,
  opts: Parameters<typeof makeParagraphXml>[1] = {}
): string {
  return makeParagraphXml([{ text }], opts);
}

function makeInlineDrawingXml(
  rId: string,
  docPrId: number,
  name: string,
  widthEmu: number,
  heightEmu: number
): string {
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${widthEmu}" cy="${heightEmu}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${docPrId}" name="${xmlEsc(name)}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${xmlEsc(name)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${widthEmu}" cy="${heightEmu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

async function fetchImageAsPngOrJpegBytes(
  url: string
): Promise<{ bytes: Uint8Array; ext: 'png' | 'jpg'; widthPx: number; heightPx: number } | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const mime = (blob.type || '').toLowerCase();
    const ext: 'png' | 'jpg' = mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : 'png';
    const arrBuf = await blob.arrayBuffer();
    const bytes = new Uint8Array(arrBuf);

    const dims = await new Promise<{ w: number; h: number }>((resolve) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(blob);
      img.onload = () => {
        const w = img.naturalWidth || 900;
        const h = img.naturalHeight || 600;
        URL.revokeObjectURL(objUrl);
        resolve({ w, h });
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve({ w: 900, h: 600 });
      };
      img.src = objUrl;
    });

    return { bytes, ext, widthPx: dims.w, heightPx: dims.h };
  } catch {
    return null;
  }
}

function buildQuadTableXml(tableEl: HTMLTableElement, contentWidthTwips: number, isPaper: boolean): string {
  const colWidths = [
    Math.round(contentWidthTwips * 0.2),
    Math.round(contentWidthTwips * 0.3),
    Math.round(contentWidthTwips * 0.3),
    contentWidthTwips -
      Math.round(contentWidthTwips * 0.2) -
      Math.round(contentWidthTwips * 0.3) -
      Math.round(contentWidthTwips * 0.3),
  ];
  const isBoxed =
    tableEl.classList.contains('bank-quad') || tableEl.classList.contains('annex-spec-tbl');
  const borderColor = isPaper ? '000000' : 'D4D4D8';
  const tblBorders = isBoxed
    ? `<w:tblBorders>
        <w:top w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
        <w:bottom w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
        <w:left w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
        <w:right w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
        <w:insideV w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
      </w:tblBorders>`
    : `<w:tblBorders>
        <w:top w:val="none"/><w:left w:val="none"/><w:right w:val="none"/><w:insideV w:val="none"/>
        <w:bottom w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
      </w:tblBorders>`;

  const rowsXml: string[] = [];
  const trs = Array.from(tableEl.querySelectorAll('tr'));
  for (const tr of trs) {
    const cells = Array.from(tr.children).filter(
      (c) => c.tagName.toLowerCase() === 'td' || c.tagName.toLowerCase() === 'th'
    ) as HTMLTableCellElement[];
    if (!cells.length) continue;

    let colCursor = 0;
    const cellsXml: string[] = [];
    for (const cell of cells) {
      const span = Math.max(1, Number(cell.getAttribute('colspan') || '1'));
      let cellW = 0;
      for (let s = 0; s < span && colCursor + s < colWidths.length; s++) {
        cellW += colWidths[colCursor + s];
      }
      const isAr =
        cell.classList.contains('q-lbl-ar') ||
        cell.classList.contains('q-val-ar') ||
        cell.getAttribute('dir') === 'rtl';
      const isMid = cell.classList.contains('q-val-mid') || span === 2;
      const isLbl = cell.tagName.toLowerCase() === 'th';
      const frags = extractInlineFragments(cell, { bold: isLbl || isMid });
      const pXml = makeParagraphXml(frags, {
        rtl: isAr && !isMid,
        align: isMid ? 'center' : isAr ? 'right' : 'left',
        sizeHalfPt: isAr ? 18 : 19,
        bold: isLbl || isMid,
        spaceBefore: 20,
        spaceAfter: 20,
        line: 240,
      });

      const tcPr = [
        `<w:tcW w:w="${cellW}" w:type="dxa"/>`,
        span > 1 ? `<w:gridSpan w:val="${span}"/>` : '',
        '<w:vAlign w:val="center"/>',
        '<w:tcMar><w:top w:w="40" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tcMar>',
      ]
        .filter(Boolean)
        .join('');
      cellsXml.push(`<w:tc><w:tcPr>${tcPr}</w:tcPr>${pXml}</w:tc>`);
      colCursor += span;
    }
    rowsXml.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cellsXml.join('')}</w:tr>`);
  }

  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="${contentWidthTwips}" w:type="dxa"/>
      <w:tblLayout w:type="fixed"/>
      ${tblBorders}
    </w:tblPr>
    <w:tblGrid>${colWidths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
    ${rowsXml.join('')}
  </w:tbl>`;
}

function buildBilingualCellParagraphs(
  el: HTMLElement,
  isRtl: boolean,
  opts: { isHead?: boolean; compact?: boolean; isPaper: boolean }
): string {
  const paragraphs: string[] = [];
  const children = Array.from(el.children) as HTMLElement[];

  if (children.length === 0) {
    const frags = extractInlineFragments(el, { bold: opts.isHead });
    if (frags.length > 0) {
      paragraphs.push(
        makeParagraphXml(frags, {
          rtl: isRtl,
          align: opts.isHead ? (isRtl ? 'right' : 'left') : 'both',
          sizeHalfPt: opts.isHead ? (isRtl ? 21 : 22) : isRtl ? 19 : 20,
          bold: opts.isHead,
          spaceBefore: opts.isHead ? 100 : 20,
          spaceAfter: opts.compact ? 40 : 70,
          line: opts.compact ? 250 : 268,
          keepNext: opts.isHead,
        })
      );
    }
    return paragraphs.join('') || makePlainParagraphXml('', { rtl: isRtl });
  }

  for (const ch of children) {
    const tag = ch.tagName.toLowerCase();
    const isH2 = tag === 'h2';
    const isH3 = tag === 'h3';
    const isPreambleHead = ch.classList.contains('preamble');
    const isNote = ch.classList.contains('note');
    const isLi = ch.classList.contains('bi-li');
    const frags = extractInlineFragments(ch, { bold: isH2 || isH3 || opts.isHead });
    if (!frags.length) continue;

    paragraphs.push(
      makeParagraphXml(frags, {
        rtl: isRtl,
        align: isPreambleHead
          ? 'center'
          : isH2 || isH3
          ? isRtl
            ? 'right'
            : 'left'
          : 'both',
        sizeHalfPt: isPreambleHead
          ? isRtl
            ? 23
            : 24
          : isH2
          ? isRtl
            ? 21
            : 22
          : isH3
          ? isRtl
            ? 20
            : 21
          : isNote
          ? isRtl
            ? 18
            : 19
          : isRtl
          ? 19
          : 20,
        bold: isH2 || isH3 || opts.isHead,
        color: isNote && !opts.isPaper ? '3F3F46' : '09090B',
        spaceBefore: isH2 ? 100 : isH3 ? 60 : isLi ? 20 : 20,
        spaceAfter: isH2 ? 40 : opts.compact ? 40 : 65,
        line: opts.compact ? 248 : 268,
        keepNext: isH2 || isH3 || opts.isHead,
      })
    );
  }

  return paragraphs.join('') || makePlainParagraphXml('', { rtl: isRtl });
}

function buildBilingualRowsTableXml(
  rows: HTMLTableRowElement[],
  contentWidthTwips: number,
  opts: { compact?: boolean; isPaper: boolean }
): string {
  if (!rows.length) return '';
  const halfW = Math.floor(contentWidthTwips / 2);
  const rightW = contentWidthTwips - halfW;
  const gutterTwips = 160; // ~2.8mm inner padding each side -> 5.6mm center gutter

  const trXmls: string[] = [];
  for (const tr of rows) {
    const tds = Array.from(tr.children).filter(
      (c) => c.tagName.toLowerCase() === 'td'
    ) as HTMLTableCellElement[];
    if (!tds.length) continue;

    // Full-span head row (.head-span-cell containing .bi-head-pair)
    if (tds.length === 1 && tds[0].classList.contains('head-span-cell')) {
      const enCol = tds[0].querySelector('.bi-head-col.en') as HTMLElement | null;
      const arCol = tds[0].querySelector('.bi-head-col.ar') as HTMLElement | null;
      const enXml = enCol
        ? buildBilingualCellParagraphs(enCol, false, { isHead: true, compact: opts.compact, isPaper: opts.isPaper })
        : makePlainParagraphXml('');
      const arXml = arCol
        ? buildBilingualCellParagraphs(arCol, true, { isHead: true, compact: opts.compact, isPaper: opts.isPaper })
        : makePlainParagraphXml('', { rtl: true });

      trXmls.push(`<w:tr>
        <w:trPr><w:cantSplit/></w:trPr>
        <w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:tcMar><w:top w:w="30" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:right w:w="${gutterTwips}" w:type="dxa"/></w:tcMar></w:tcPr>${enXml}</w:tc>
        <w:tc><w:tcPr><w:tcW w:w="${rightW}" w:type="dxa"/><w:tcMar><w:top w:w="30" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/><w:left w:w="${gutterTwips}" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar></w:tcPr>${arXml}</w:tc>
      </w:tr>`);
      continue;
    }

    // Full-span embedded table row (.span-cell containing table.quad-tbl)
    if (tds.length === 1 && tds[0].classList.contains('span-cell')) {
      const quadTbl = tds[0].querySelector('table.quad-tbl') as HTMLTableElement | null;
      const inner = quadTbl
        ? `${buildQuadTableXml(quadTbl, contentWidthTwips, opts.isPaper)}${makePlainParagraphXml('', { spaceBefore: 0, spaceAfter: 40, sizeHalfPt: 8 })}`
        : buildBilingualCellParagraphs(tds[0], false, { compact: opts.compact, isPaper: opts.isPaper });
      trXmls.push(`<w:tr>
        <w:trPr><w:cantSplit/></w:trPr>
        <w:tc><w:tcPr><w:tcW w:w="${contentWidthTwips}" w:type="dxa"/><w:gridSpan w:val="2"/><w:tcMar><w:top w:w="20" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar></w:tcPr>${inner}</w:tc>
      </w:tr>`);
      continue;
    }

    // Standard 2-column bilingual clause row (.col-en + .col-ar)
    if (tds.length >= 2) {
      const enXml = buildBilingualCellParagraphs(tds[0], false, { compact: opts.compact, isPaper: opts.isPaper });
      const arXml = buildBilingualCellParagraphs(tds[1], true, { compact: opts.compact, isPaper: opts.isPaper });
      const isShortRow = (tds[0].textContent || '').length < 650;
      trXmls.push(`<w:tr>
        <w:trPr>${isShortRow ? '<w:cantSplit/>' : ''}</w:trPr>
        <w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:tcMar><w:top w:w="25" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:right w:w="${gutterTwips}" w:type="dxa"/></w:tcMar></w:tcPr>${enXml}</w:tc>
        <w:tc><w:tcPr><w:tcW w:w="${rightW}" w:type="dxa"/><w:tcMar><w:top w:w="25" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:left w:w="${gutterTwips}" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar></w:tcPr>${arXml}</w:tc>
      </w:tr>`);
    }
  }

  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="${contentWidthTwips}" w:type="dxa"/>
      <w:tblLayout w:type="fixed"/>
      <w:tblBorders>
        <w:top w:val="none"/><w:bottom w:val="none"/><w:left w:val="none"/><w:right w:val="none"/>
        <w:insideH w:val="none"/><w:insideV w:val="none"/>
      </w:tblBorders>
    </w:tblPr>
    <w:tblGrid><w:gridCol w:w="${halfW}"/><w:gridCol w:w="${rightW}"/></w:tblGrid>
    ${trXmls.join('')}
  </w:tbl>`;
}

function buildMastheadXml(
  titleEn: string,
  titleAr: string,
  sub1En: string,
  sub1Ar: string,
  sub2En: string,
  sub2Ar: string,
  contentWidthTwips: number,
  isPaper: boolean
): string {
  const halfW = Math.floor(contentWidthTwips / 2);
  const rightW = contentWidthTwips - halfW;
  const accentColor = isPaper ? '000000' : '233D72';
  const mutedColor = isPaper ? '000000' : '52525B';

  const leftParas = [
    makePlainParagraphXml(titleEn, { align: 'left', sizeHalfPt: 28, bold: true, color: '09090B', spaceBefore: 0, spaceAfter: 25, line: 240 }),
    sub1En ? makePlainParagraphXml(sub1En, { align: 'left', sizeHalfPt: 17, bold: true, color: accentColor, spaceBefore: 0, spaceAfter: 15, line: 220 }) : '',
    sub2En ? makePlainParagraphXml(sub2En, { align: 'left', sizeHalfPt: 17, color: mutedColor, spaceBefore: 0, spaceAfter: 30, line: 220 }) : '',
  ]
    .filter(Boolean)
    .join('');

  const rightParas = [
    makePlainParagraphXml(titleAr, { rtl: true, align: 'right', sizeHalfPt: 28, bold: true, color: '09090B', spaceBefore: 0, spaceAfter: 25, line: 240 }),
    sub1Ar ? makePlainParagraphXml(sub1Ar, { rtl: true, align: 'right', sizeHalfPt: 17, bold: true, color: accentColor, spaceBefore: 0, spaceAfter: 15, line: 220 }) : '',
    sub2Ar ? makePlainParagraphXml(sub2Ar, { rtl: true, align: 'right', sizeHalfPt: 17, color: mutedColor, spaceBefore: 0, spaceAfter: 30, line: 220 }) : '',
  ]
    .filter(Boolean)
    .join('');

  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="${contentWidthTwips}" w:type="dxa"/>
      <w:tblLayout w:type="fixed"/>
      <w:tblBorders>
        <w:top w:val="none"/><w:left w:val="none"/><w:right w:val="none"/>
        <w:insideH w:val="none"/><w:insideV w:val="none"/>
        <w:bottom w:val="single" w:sz="10" w:space="0" w:color="${isPaper ? '000000' : '27272A'}"/>
      </w:tblBorders>
    </w:tblPr>
    <w:tblGrid><w:gridCol w:w="${halfW}"/><w:gridCol w:w="${rightW}"/></w:tblGrid>
    <w:tr>
      <w:trPr><w:cantSplit/></w:trPr>
      <w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:tcMar><w:top w:w="0" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tcMar></w:tcPr>${leftParas}</w:tc>
      <w:tc><w:tcPr><w:tcW w:w="${rightW}" w:type="dxa"/><w:tcMar><w:top w:w="0" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar></w:tcPr>${rightParas}</w:tc>
    </w:tr>
  </w:tbl>${makePlainParagraphXml('', { spaceBefore: 0, spaceAfter: 60, sizeHalfPt: 8 })}`;
}

function buildAnnex2TableXml(annex2El: HTMLElement, contentWidthTwips: number, isPaper: boolean): string {
  const parts: string[] = [];
  const borderColor = isPaper ? '000000' : 'D4D4D8';

  // KPI 4-card summary row
  const kpiCells = Array.from(annex2El.querySelectorAll('.a2-kpi-cell')) as HTMLElement[];
  if (kpiCells.length > 0) {
    const colW = Math.floor(contentWidthTwips / kpiCells.length);
    const cols = kpiCells.map((_, idx) =>
      idx === kpiCells.length - 1 ? contentWidthTwips - colW * (kpiCells.length - 1) : colW
    );
    const tds = kpiCells.map((cell, idx) => {
      const lblEn = (cell.querySelector('.a2-kpi-lbl > span:first-child')?.textContent || '').trim();
      const lblAr = (cell.querySelector('.a2-kpi-lbl .ar')?.textContent || '').trim();
      const val = (cell.querySelector('.a2-kpi-val')?.textContent || '').trim();
      const sub = (cell.querySelector('.a2-kpi-sub')?.textContent || '').trim();
      const body = [
        lblEn ? makePlainParagraphXml(lblEn, { align: 'left', sizeHalfPt: 15, bold: true, color: isPaper ? '000000' : '52525B', spaceBefore: 0, spaceAfter: 10, line: 210 }) : '',
        lblAr ? makePlainParagraphXml(lblAr, { rtl: true, align: 'right', sizeHalfPt: 15, bold: true, color: isPaper ? '000000' : '52525B', spaceBefore: 0, spaceAfter: 20, line: 210 }) : '',
        val ? makePlainParagraphXml(val, { align: 'left', sizeHalfPt: 20, bold: true, color: '09090B', spaceBefore: 0, spaceAfter: 15, line: 220 }) : '',
        sub ? makePlainParagraphXml(sub, { align: 'left', sizeHalfPt: 14, color: isPaper ? '000000' : '71717A', spaceBefore: 0, spaceAfter: 0, line: 200 }) : '',
      ]
        .filter(Boolean)
        .join('');
      return `<w:tc><w:tcPr><w:tcW w:w="${cols[idx]}" w:type="dxa"/><w:tcMar><w:top w:w="50" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tcMar></w:tcPr>${body}</w:tc>`;
    });

    parts.push(`<w:tbl>
      <w:tblPr>
        <w:tblW w:w="${contentWidthTwips}" w:type="dxa"/>
        <w:tblLayout w:type="fixed"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
          <w:bottom w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
          <w:left w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
          <w:right w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
          <w:insideH w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
          <w:insideV w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tblGrid>${cols.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
      <w:tr><w:trPr><w:cantSplit/></w:trPr>${tds.join('')}</w:tr>
    </w:tbl>${makePlainParagraphXml('', { spaceBefore: 0, spaceAfter: 40, sizeHalfPt: 6 })}`);
  }

  // Delivery milestone strip or cash banner
  const delivStrip = annex2El.querySelector('.a2-deliv-strip') as HTMLElement | null;
  if (delivStrip) {
    const divs = Array.from(delivStrip.children) as HTMLElement[];
    const enTxt = (divs[0]?.textContent || '').replace(/\s+/g, ' ').trim();
    const arTxt = (divs[1]?.textContent || '').replace(/\s+/g, ' ').trim();
    const halfW = Math.floor(contentWidthTwips / 2);
    const rightW = contentWidthTwips - halfW;
    parts.push(`<w:tbl>
      <w:tblPr>
        <w:tblW w:w="${contentWidthTwips}" w:type="dxa"/>
        <w:tblLayout w:type="fixed"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
          <w:bottom w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
          <w:left w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tblGrid><w:gridCol w:w="${halfW}"/><w:gridCol w:w="${rightW}"/></w:tblGrid>
      <w:tr><w:trPr><w:cantSplit/></w:trPr>
        <w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/><w:tcMar><w:top w:w="40" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:left w:w="40" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tcMar></w:tcPr>${makePlainParagraphXml(enTxt, { align: 'left', sizeHalfPt: 17, spaceBefore: 0, spaceAfter: 0 })}</w:tc>
        <w:tc><w:tcPr><w:tcW w:w="${rightW}" w:type="dxa"/><w:tcMar><w:top w:w="40" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:left w:w="40" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tcMar></w:tcPr>${makePlainParagraphXml(arTxt, { rtl: true, align: 'right', sizeHalfPt: 17, spaceBefore: 0, spaceAfter: 0 })}</w:tc>
      </w:tr>
    </w:tbl>${makePlainParagraphXml('', { spaceBefore: 0, spaceAfter: 40, sizeHalfPt: 6 })}`);
  }

  const cashNote = annex2El.querySelector('.a2-cash-note') as HTMLElement | null;
  if (cashNote) {
    const divs = Array.from(cashNote.children) as HTMLElement[];
    for (const d of divs) {
      const isAr = d.classList.contains('ar') || d.getAttribute('dir') === 'rtl';
      parts.push(
        makeParagraphXml(extractInlineFragments(d), {
          rtl: isAr,
          align: isAr ? 'right' : 'left',
          sizeHalfPt: 19,
          spaceBefore: 40,
          spaceAfter: 60,
        })
      );
    }
  }

  // Installment schedule table
  const schedTbl = annex2El.querySelector('table.a2-sched-tbl') as HTMLTableElement | null;
  if (schedTbl) {
    const trs = Array.from(schedTbl.querySelectorAll('tr'));
    const firstRowCells = trs[0]?.children.length || 4;
    const ratios =
      firstRowCells === 4
        ? [0.44, 0.2, 0.14, 0.22]
        : Array.from({ length: firstRowCells }, () => 1 / firstRowCells);
    const colWidths = ratios.map((r, i) =>
      i === ratios.length - 1
        ? contentWidthTwips - ratios.slice(0, -1).reduce((s, x) => s + Math.round(contentWidthTwips * x), 0)
        : Math.round(contentWidthTwips * r)
    );
    const isDense = trs.length > 22;
    const fontSz = isDense ? 16 : 18;
    const cellPadY = isDense ? 24 : 36;

    const rowsXml: string[] = [];
    for (const tr of trs) {
      const isHead = tr.parentElement?.tagName.toLowerCase() === 'thead';
      const isTot = tr.classList.contains('a2-tot-row');
      const isDeliv = tr.classList.contains('deliv-ms');
      const cells = Array.from(tr.children) as HTMLTableCellElement[];
      let colIdx = 0;
      const tdsXml: string[] = [];
      for (const c of cells) {
        const span = Math.max(1, Number(c.getAttribute('colspan') || '1'));
        let w = 0;
        for (let s = 0; s < span && colIdx + s < colWidths.length; s++) w += colWidths[colIdx + s];

        const align: 'left' | 'center' | 'right' = c.classList.contains('a2-c-amt')
          ? 'right'
          : c.classList.contains('a2-c-date') || c.classList.contains('a2-c-pct')
          ? 'center'
          : 'left';

        const splitEl = c.querySelector('.a2-inst-split') as HTMLElement | null;
        let pXml: string;
        if (splitEl) {
          const leftTxt = (splitEl.children[0]?.textContent || '').trim();
          const rightTxt = (splitEl.children[1]?.textContent || '').trim();
          const combined = rightTxt ? `${leftTxt}  |  ${rightTxt}` : leftTxt;
          pXml = makePlainParagraphXml(combined, {
            align: 'left',
            sizeHalfPt: fontSz,
            bold: isHead || isTot || isDeliv,
            spaceBefore: 0,
            spaceAfter: 0,
            line: 210,
          });
        } else {
          const txt = (c.textContent || '').replace(/\s+/g, ' ').trim();
          pXml = makePlainParagraphXml(txt, {
            align,
            sizeHalfPt: fontSz,
            bold: isHead || isTot || isDeliv || c.classList.contains('a2-c-amt'),
            spaceBefore: 0,
            spaceAfter: 0,
            line: 210,
          });
        }

        const shd = isHead || isTot ? `<w:shd w:val="clear" w:color="auto" w:fill="${isPaper ? 'F4F4F5' : 'F1F5F9'}"/>` : '';
        tdsXml.push(
          `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${shd}<w:vAlign w:val="center"/><w:tcMar><w:top w:w="${cellPadY}" w:type="dxa"/><w:bottom w:w="${cellPadY}" w:type="dxa"/><w:left w:w="55" w:type="dxa"/><w:right w:w="55" w:type="dxa"/></w:tcMar></w:tcPr>${pXml}</w:tc>`
        );
        colIdx += span;
      }
      rowsXml.push(`<w:tr><w:trPr><w:cantSplit/>${isHead ? '<w:tblHeader/>' : ''}</w:trPr>${tdsXml.join('')}</w:tr>`);
    }

    parts.push(`<w:tbl>
      <w:tblPr>
        <w:tblW w:w="${contentWidthTwips}" w:type="dxa"/>
        <w:tblLayout w:type="fixed"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="8" w:space="0" w:color="18181B"/>
          <w:bottom w:val="single" w:sz="8" w:space="0" w:color="18181B"/>
          <w:left w:val="none"/><w:right w:val="none"/>
          <w:insideH w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
          <w:insideV w:val="single" w:sz="4" w:space="0" w:color="${borderColor}"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tblGrid>${colWidths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
      ${rowsXml.join('')}
    </w:tbl>`);
  }

  return parts.join('');
}

function buildHeaderXml(
  contentWidthTwips: number,
  isPaper: boolean,
  logoMeta: { rId: string; widthPx: number; heightPx: number } | null
): string {
  if (isPaper) {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p/></w:hdr>`;
  }

  const leftW = Math.round(contentWidthTwips * 0.52);
  const rightW = contentWidthTwips - leftW;
  const logoH = mmToEmu(10.0);
  const logoW = logoMeta
    ? Math.round(logoH * (logoMeta.widthPx / Math.max(1, logoMeta.heightPx)))
    : mmToEmu(37.8);

  const leftCellContent = logoMeta
    ? `<w:p><w:pPr><w:spacing w:before="0" w:after="0"/><w:jc w:val="left"/></w:pPr>${makeInlineDrawingXml(
        logoMeta.rId,
        1,
        'Selena Development Logo',
        logoW,
        logoH
      )}</w:p>`
    : makePlainParagraphXml('SELENA DEVELOPMENT', {
        align: 'left',
        sizeHalfPt: 22,
        bold: true,
        color: '233D72',
        spaceBefore: 0,
        spaceAfter: 0,
      });

  const rightCellContent = `
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="3600" w:type="dxa"/>
        <w:jc w:val="right"/>
        <w:tblBorders>
          <w:top w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/>
          <w:insideH w:val="none"/><w:insideV w:val="none"/>
          <w:left w:val="single" w:sz="10" w:space="0" w:color="233D72"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tblGrid><w:gridCol w:w="3600"/></w:tblGrid>
      <w:tr>
        <w:tc>
          <w:tcPr>
            <w:tcW w:w="3600" w:type="dxa"/>
            <w:vAlign w:val="center"/>
            <w:tcMar><w:top w:w="10" w:type="dxa"/><w:bottom w:w="10" w:type="dxa"/><w:left w:w="160" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar>
          </w:tcPr>
          ${makePlainParagraphXml('Veranda Sahl Hasheesh Resort', { align: 'left', sizeHalfPt: 18, color: '686969', spaceBefore: 0, spaceAfter: 30, line: 220 })}
          ${makePlainParagraphXml('info@selena-development.com', { align: 'left', sizeHalfPt: 18, color: '686969', spaceBefore: 0, spaceAfter: 0, line: 220 })}
        </w:tc>
      </w:tr>
    </w:tbl>`;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
       xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
  <w:tbl>
    <w:tblPr>
      <w:tblW w:w="${contentWidthTwips}" w:type="dxa"/>
      <w:tblLayout w:type="fixed"/>
      <w:tblBorders>
        <w:top w:val="none"/><w:bottom w:val="none"/><w:left w:val="none"/><w:right w:val="none"/>
        <w:insideH w:val="none"/><w:insideV w:val="none"/>
      </w:tblBorders>
    </w:tblPr>
    <w:tblGrid><w:gridCol w:w="${leftW}"/><w:gridCol w:w="${rightW}"/></w:tblGrid>
    <w:tr>
      <w:tc><w:tcPr><w:tcW w:w="${leftW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${leftCellContent}</w:tc>
      <w:tc><w:tcPr><w:tcW w:w="${rightW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${rightCellContent}</w:tc>
    </w:tr>
  </w:tbl>
  <w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>
</w:hdr>`;
}

function buildFooterXml(
  unitNo: string,
  buyers: ContractBuyer[],
  contentWidthTwips: number,
  isPaper: boolean
): string {
  const sigCount = Math.max(1, buyers.length) + 1;
  const colW = Math.floor(contentWidthTwips / sigCount);
  const sigCols = Array.from({ length: sigCount }, (_, i) =>
    i === sigCount - 1 ? contentWidthTwips - colW * (sigCount - 1) : colW
  );

  const sigLabels: Array<{ en: string; ar: string }> = [
    { en: 'First Party (Seller)', ar: 'الطرف الأول (البائع)' },
    ...(buyers.length <= 1
      ? [{ en: 'Second Party (Buyer)', ar: 'الطرف الثاني (المشتري)' }]
      : buyers.map((_, idx) => ({
          en: `Second Party (${idx + 1})`,
          ar: `الطرف الثاني (${idx + 1})`,
        }))),
  ];

  const sigCells = sigLabels.map((lbl, idx) => {
    const gap = sigCount > 2 ? 120 : 260;
    const leftPad = idx === 0 ? 0 : gap;
    const rightPad = idx === sigLabels.length - 1 ? 0 : gap;
    const fontSz = sigCount > 2 ? 15 : 18;
    const labelXml = `<w:p>
      <w:pPr>
        <w:spacing w:before="60" w:after="40" w:line="220" w:lineRule="auto"/>
        <w:pBdr><w:top w:val="single" w:sz="6" w:space="4" w:color="000000"/></w:pBdr>
        <w:jc w:val="center"/>
      </w:pPr>
      <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:b/><w:sz w:val="${fontSz}"/><w:szCs w:val="${fontSz}"/></w:rPr><w:t xml:space="preserve">${xmlEsc(lbl.en)}  |  </w:t></w:r>
      <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:b/><w:bCs/><w:sz w:val="${fontSz}"/><w:szCs w:val="${fontSz}"/><w:rtl/></w:rPr><w:t xml:space="preserve">${xmlEsc(lbl.ar)}</w:t></w:r>
    </w:p>`;
    return `<w:tc><w:tcPr><w:tcW w:w="${sigCols[idx]}" w:type="dxa"/><w:tcMar><w:top w:w="220" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/><w:left w:w="${leftPad}" w:type="dxa"/><w:right w:w="${rightPad}" w:type="dxa"/></w:tcMar></w:tcPr>${labelXml}</w:tc>`;
  });

  const sigTable = `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="${contentWidthTwips}" w:type="dxa"/>
      <w:tblLayout w:type="fixed"/>
      <w:tblBorders>
        <w:top w:val="none"/><w:bottom w:val="none"/><w:left w:val="none"/><w:right w:val="none"/>
        <w:insideH w:val="none"/><w:insideV w:val="none"/>
      </w:tblBorders>
    </w:tblPr>
    <w:tblGrid>${sigCols.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
    <w:tr><w:trPr><w:cantSplit/></w:trPr>${sigCells.join('')}</w:tr>
  </w:tbl>`;

  const brandLine = !isPaper
    ? `<w:tbl>
        <w:tblPr>
          <w:tblW w:w="${contentWidthTwips}" w:type="dxa"/>
          <w:tblLayout w:type="fixed"/>
          <w:tblBorders>
            <w:top w:val="none"/><w:bottom w:val="none"/><w:left w:val="none"/><w:right w:val="none"/>
            <w:insideH w:val="none"/><w:insideV w:val="none"/>
          </w:tblBorders>
        </w:tblPr>
        <w:tblGrid><w:gridCol w:w="${contentWidthTwips - 3100}"/><w:gridCol w:w="3100"/></w:tblGrid>
        <w:tr>
          <w:tc><w:tcPr><w:tcW w:w="${contentWidthTwips - 3100}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>
            <w:p><w:pPr><w:spacing w:before="40" w:after="20"/><w:pBdr><w:bottom w:val="single" w:sz="10" w:space="1" w:color="233D72"/></w:pBdr></w:pPr></w:p>
          </w:tc>
          <w:tc><w:tcPr><w:tcW w:w="3100" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>
            ${makePlainParagraphXml('www.selena-development.com', { align: 'right', sizeHalfPt: 18, color: '686969', spaceBefore: 20, spaceAfter: 20, line: 200 })}
          </w:tc>
        </w:tr>
      </w:tbl>`
    : '';

  const halfW = Math.floor(contentWidthTwips / 2);
  const rightW = contentWidthTwips - halfW;
  const metaColor = isPaper ? '000000' : '71717A';
  const fieldRun = (instr: string) =>
    `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="${metaColor}"/><w:sz w:val="15"/><w:szCs w:val="15"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="${metaColor}"/><w:sz w:val="15"/><w:szCs w:val="15"/></w:rPr><w:instrText xml:space="preserve"> ${instr} </w:instrText></w:r><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="${metaColor}"/><w:sz w:val="15"/><w:szCs w:val="15"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="${metaColor}"/><w:sz w:val="15"/><w:szCs w:val="15"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="${metaColor}"/><w:sz w:val="15"/><w:szCs w:val="15"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>`;

  const metaRow = `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="${contentWidthTwips}" w:type="dxa"/>
      <w:tblLayout w:type="fixed"/>
      <w:tblBorders>
        <w:top w:val="none"/><w:bottom w:val="none"/><w:left w:val="none"/><w:right w:val="none"/>
        <w:insideH w:val="none"/><w:insideV w:val="none"/>
      </w:tblBorders>
    </w:tblPr>
    <w:tblGrid><w:gridCol w:w="${halfW}"/><w:gridCol w:w="${rightW}"/></w:tblGrid>
    <w:tr>
      <w:tc><w:tcPr><w:tcW w:w="${halfW}" w:type="dxa"/></w:tcPr>
        <w:p><w:pPr><w:spacing w:before="20" w:after="0"/><w:jc w:val="left"/></w:pPr>
          <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="${metaColor}"/><w:sz w:val="15"/><w:szCs w:val="15"/></w:rPr><w:t xml:space="preserve">Selena Development · Unit Sale Contract · Unit ${xmlEsc(unitNo)} · Page </w:t></w:r>
          ${fieldRun('PAGE')}
          <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="${metaColor}"/><w:sz w:val="15"/><w:szCs w:val="15"/></w:rPr><w:t xml:space="preserve"> of </w:t></w:r>
          ${fieldRun('NUMPAGES')}
        </w:p>
      </w:tc>
      <w:tc><w:tcPr><w:tcW w:w="${rightW}" w:type="dxa"/></w:tcPr>
        <w:p><w:pPr><w:bidi/><w:spacing w:before="20" w:after="0"/><w:jc w:val="right"/></w:pPr>
          <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="${metaColor}"/><w:sz w:val="15"/><w:szCs w:val="15"/><w:rtl/></w:rPr><w:t xml:space="preserve">سيلينا للتطوير العقاري · عقد بيع وحدة · ${xmlEsc(unitNo)} · صفحة </w:t></w:r>
          ${fieldRun('PAGE')}
          <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="${metaColor}"/><w:sz w:val="15"/><w:szCs w:val="15"/><w:rtl/></w:rPr><w:t xml:space="preserve"> من </w:t></w:r>
          ${fieldRun('NUMPAGES')}
        </w:p>
      </w:tc>
    </w:tr>
  </w:tbl>`;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  ${sigTable}
  ${brandLine}
  ${metaRow}
</w:ftr>`;
}

/**
 * Generates a true native, editable Microsoft Word (.docx) Sale Contract matching the
 * exact bilingual two-column structure, Selena Development letterhead spacing
 * (15mm top / 10mm logo / 10mm gap = 35mm Branded, 40mm Plain/Customer Copy),
 * dynamic page numbering, signatures on every page, Annex 1 Floor/Unit Plan, and Annex 2 Schedule.
 */
export async function buildContractDocxBlob(
  unit: UnitDetails,
  buyers: ContractBuyer[],
  opts: ContractOptions,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const isPaper = mode !== 'pdf';
  const isCustomer = mode === 'customer';
  const html = buildContractHtml(unit, buyers, opts, origin, mode);
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // Page geometry (A4 Portrait: 210mm x 297mm)
  const pageW = mmToTwips(210);
  const pageH = mmToTwips(297);
  const leftMargin = isCustomer ? 2160 : mmToTwips(16); // 1.5" for Customer Copy, 16mm standard
  const rightMargin = isCustomer ? 720 : mmToTwips(16); // 0.5" for Customer Copy, 16mm standard
  const topMargin = isPaper ? mmToTwips(40) : mmToTwips(35); // 15mm + 10mm logo + 10mm gap = 35mm Branded; 40mm Plain
  const bottomMargin = isPaper ? mmToTwips(28) : mmToTwips(25);
  const headerDist = mmToTwips(15);
  const footerDist = isPaper ? mmToTwips(14) : mmToTwips(8.5);
  const contentW = pageW - leftMargin - rightMargin;

  // Fetch brand logo (for Branded mode) and Annex 1 floor/unit plan image
  const baseOrigin = origin ? origin.replace(/\/$/, '') : '';
  const annex1Page = doc.getElementById('annex-1-page');
  const annex1ImgEl = annex1Page?.querySelector('img') as HTMLImageElement | null;
  const annex1ImgSrc = annex1ImgEl?.getAttribute('src') || '';

  const [logoImg, annex1Img] = await Promise.all([
    !isPaper ? fetchImageAsPngOrJpegBytes(`${baseOrigin}${SELENA_LOGO_COLOR_PATH}`) : Promise.resolve(null),
    annex1ImgSrc ? fetchImageAsPngOrJpegBytes(annex1ImgSrc) : Promise.resolve(null),
  ]);

  // Extract structured sections from buildContractHtml output
  const stagingRows = Array.from(
    doc.querySelectorAll('#staging-tbody > tr')
  ) as HTMLTableRowElement[];
  const partyRows = stagingRows.filter((r) => r.getAttribute('data-section') === 'parties');
  const preambleRows = stagingRows.filter((r) => r.getAttribute('data-section') === 'preamble');
  const articleRows = stagingRows.filter(
    (r) => r.getAttribute('data-section') !== 'parties' && r.getAttribute('data-section') !== 'preamble'
  );

  const isoDate = (opts.contractDate || '').trim();
  const formattedDateEn = /^\d{4}-\d{2}-\d{2}$/.test(isoDate)
    ? `${isoDate.slice(8, 10)}/${isoDate.slice(5, 7)}/${isoDate.slice(0, 4)}`
    : isoDate;
  const mhEnTitle = 'Unit Sale Contract';
  const mhArTitle = 'عقد بيع وحدة';
  const mhEnSub1 = `Veranda Sahl Hasheesh · Unit ${unit.unitNo}`;
  const mhArSub1 = `فيراندا سهل حشيش · وحدة ${unit.unitNo}`;
  const mhEnSub2 = formattedDateEn ? `Date: ${formattedDateEn}` : '';
  const mhArSub2 = formattedDateEn ? `التاريخ: ${formattedDateEn}` : '';

  const pageBreakXml = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';

  const bodyBlocks: string[] = [];

  // PAGE 1: Masthead + Parties
  bodyBlocks.push(
    buildMastheadXml(
      mhEnTitle,
      mhArTitle,
      mhEnSub1,
      mhArSub1,
      mhEnSub2,
      mhArSub2,
      contentW,
      isPaper
    )
  );
  bodyBlocks.push(
    buildBilingualRowsTableXml(partyRows, contentW, { compact: buyers.length > 1, isPaper })
  );

  // PAGE 2: Preamble
  if (preambleRows.length > 0) {
    bodyBlocks.push(pageBreakXml);
    bodyBlocks.push(buildBilingualRowsTableXml(preambleRows, contentW, { compact: true, isPaper }));
  }

  // PAGE 3+: Articles 1..17
  if (articleRows.length > 0) {
    bodyBlocks.push(pageBreakXml);
    bodyBlocks.push(buildBilingualRowsTableXml(articleRows, contentW, { isPaper }));
  }

  // ANNEX 1: Unit Specifications & Floor/Unit Plan
  if (annex1Page) {
    bodyBlocks.push(pageBreakXml);
    const a1TitleEn = (annex1Page.querySelector('h1.mh-en')?.textContent || 'ANNEX 1 — UNIT FLOOR PLAN').trim();
    const a1TitleAr = (annex1Page.querySelector('h1.mh-ar')?.textContent || 'ملحق (1) — مسقط الوحدة').trim();
    const a1SubEn = Array.from(annex1Page.querySelectorAll('.hsub.mh-en')).map((e) =>
      (e.textContent || '').trim()
    );
    const a1SubAr = Array.from(annex1Page.querySelectorAll('.hsub.mh-ar')).map((e) =>
      (e.textContent || '').trim()
    );
    bodyBlocks.push(
      buildMastheadXml(a1TitleEn, a1TitleAr, a1SubEn[0] || '', a1SubAr[0] || '', a1SubEn[1] || '', a1SubAr[1] || '', contentW, isPaper)
    );
    const specTbl = annex1Page.querySelector('table.annex-spec-tbl') as HTMLTableElement | null;
    if (specTbl) {
      bodyBlocks.push(buildQuadTableXml(specTbl, contentW, isPaper));
      bodyBlocks.push(makePlainParagraphXml('', { spaceBefore: 0, spaceAfter: 80, sizeHalfPt: 8 }));
    }
    if (annex1Img) {
      const maxW = mmToEmu(isCustomer ? 156 : 174);
      const maxH = mmToEmu(148);
      const ratio = annex1Img.widthPx / Math.max(1, annex1Img.heightPx);
      let drawW = maxW;
      let drawH = Math.round(drawW / ratio);
      if (drawH > maxH) {
        drawH = maxH;
        drawW = Math.round(drawH * ratio);
      }
      bodyBlocks.push(
        `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="80" w:after="40"/></w:pPr>${makeInlineDrawingXml(
          'rIdAnnex1',
          2,
          `Annex 1 Plan Unit ${unit.unitNo}`,
          drawW,
          drawH
        )}</w:p>`
      );
    }
  }

  // ANNEX 2: Payment Plan Schedule
  const annex2Page = doc.querySelector('.annex-2-page') as HTMLElement | null;
  if (annex2Page) {
    bodyBlocks.push(pageBreakXml);
    const a2TitleEn = (annex2Page.querySelector('h1.mh-en')?.textContent || 'ANNEX 2 — PAYMENT SCHEDULE').trim();
    const a2TitleAr = (annex2Page.querySelector('h1.mh-ar')?.textContent || 'ملحق (2) — جدول السداد').trim();
    const a2SubEn = Array.from(annex2Page.querySelectorAll('.hsub.mh-en')).map((e) =>
      (e.textContent || '').trim()
    );
    const a2SubAr = Array.from(annex2Page.querySelectorAll('.hsub.mh-ar')).map((e) =>
      (e.textContent || '').trim()
    );
    bodyBlocks.push(
      buildMastheadXml(a2TitleEn, a2TitleAr, a2SubEn[0] || '', a2SubAr[0] || '', a2SubEn[1] || '', a2SubAr[1] || '', contentW, isPaper)
    );
    bodyBlocks.push(buildAnnex2TableXml(annex2Page, contentW, isPaper));
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
            xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
  <w:body>
    ${bodyBlocks.join('\n')}
    <w:sectPr>
      <w:headerReference w:type="default" r:id="rIdHeader1"/>
      <w:footerReference w:type="default" r:id="rIdFooter1"/>
      <w:pgSz w:w="${pageW}" w:h="${pageH}"/>
      <w:pgMar w:top="${topMargin}" w:right="${rightMargin}" w:bottom="${bottomMargin}" w:left="${leftMargin}" w:header="${headerDist}" w:footer="${footerDist}" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
        <w:sz w:val="20"/>
        <w:szCs w:val="20"/>
        <w:color w:val="09090B"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:before="0" w:after="60" w:line="268" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>
</w:styles>`;

  const settingsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:updateFields w:val="true"/>
</w:settings>`;

  const docRels: string[] = [
    '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
    '<Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>',
    '<Relationship Id="rIdHeader1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>',
    '<Relationship Id="rIdFooter1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>',
  ];
  if (annex1Img) {
    docRels.push(
      `<Relationship Id="rIdAnnex1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/annex1.${annex1Img.ext}"/>`
    );
  }

  const hdrRels: string[] = [];
  if (logoImg) {
    hdrRels.push(
      `<Relationship Id="rIdLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.${logoImg.ext}"/>`
    );
  }

  const headerXml = buildHeaderXml(
    contentW,
    isPaper,
    logoImg ? { rId: 'rIdLogo', widthPx: logoImg.widthPx, heightPx: logoImg.heightPx } : null
  );
  const footerXml = buildFooterXml(unit.unitNo, buyers, contentW, isPaper);

  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>
  <Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
  <Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
</Types>`
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );
  zip.file('word/document.xml', documentXml);
  zip.file('word/styles.xml', stylesXml);
  zip.file('word/settings.xml', settingsXml);
  zip.file('word/header1.xml', headerXml);
  zip.file('word/footer1.xml', footerXml);
  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${docRels.join('\n  ')}
</Relationships>`
  );
  if (hdrRels.length > 0) {
    zip.file(
      'word/_rels/header1.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${hdrRels.join('\n  ')}
</Relationships>`
    );
  }
  if (logoImg) zip.file(`word/media/logo.${logoImg.ext}`, logoImg.bytes);
  if (annex1Img) zip.file(`word/media/annex1.${annex1Img.ext}`, annex1Img.bytes);

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  const buyerLabel = buyers
    .map((b) => (b.nameEn || b.nameAr || '').trim())
    .filter(Boolean)
    .join(' & ')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const modeSuffix =
    mode === 'customer'
      ? ' - Customer Copy'
      : mode === 'paper'
      ? ' - Plain'
      : ' - Branded';
  const filename = `Sale Contract - Unit ${unit.unitNo}${buyerLabel ? ` - ${buyerLabel}` : ''}${modeSuffix}.docx`;

  return { blob, filename };
}
