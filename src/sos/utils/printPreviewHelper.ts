import { sanitizeShareFilename, formatShortShareTitle, isMobileOrTabletDevice, canWebShareFile } from '../components/ShareMenuButton';
import { triggerBlobDownload } from './pdfGenerator';

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia?.('(display-mode: standalone)')?.matches === true
  );
}

const staticAssetCache = new Map<string, { blob: Blob; filename: string; mime: string }>();

function resolveAbsoluteUrl(src: string): string {
  if (!src) return src;
  if (src.startsWith('http') || src.startsWith('data:') || src.startsWith('blob:')) {
    return src;
  }
  return `${window.location.origin}${src.startsWith('/') ? '' : '/'}${src}`;
}

function buildFileFromBlob(blob: Blob, rawFilename: string, fallbackExt: string, mime: string): File {
  const cleaned = sanitizeShareFilename(rawFilename);
  const safeName = cleaned.toLowerCase().endsWith(fallbackExt.toLowerCase())
    ? cleaned
    : `${cleaned}${fallbackExt}`;
  const typedBlob = blob.type === mime ? blob : new Blob([blob], { type: mime });
  return new File([typedBlob], safeName, {
    type: mime,
    lastModified: Date.now(),
  });
}

function showInstantPrintReadyBanner(file: File, shortTitle: string, fallbackUrl?: string): void {
  if (typeof document === 'undefined') return;
  document.getElementById('sos-mobile-print-ready-banner')?.remove();

  const wrap = document.createElement('div');
  wrap.id = 'sos-mobile-print-ready-banner';
  wrap.style.cssText =
    'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99999;max-width:92vw;' +
    'background:#142341;color:#ffffff;border:1px solid rgba(255,255,255,0.22);border-radius:14px;' +
    'padding:10px 14px;display:flex;align-items:center;gap:10px;box-shadow:0 12px 32px rgba(0,0,0,0.42);' +
    'font-family:-apple-system,BlinkMacSystemFont,Inter,sans-serif;font-size:12.5px;font-weight:600;';

  const actionBtn = document.createElement('button');
  actionBtn.type = 'button';
  actionBtn.textContent = 'Tap to Print / Save';
  actionBtn.style.cssText =
    'background:#2563eb;color:#ffffff;border:none;border-radius:9px;padding:7px 12px;' +
    'font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '×';
  closeBtn.setAttribute('aria-label', 'Dismiss');
  closeBtn.style.cssText =
    'background:transparent;color:#cbd5e1;border:none;font-size:18px;line-height:1;' +
    'padding:2px 6px;cursor:pointer;';

  const label = document.createElement('span');
  label.textContent = `${shortTitle} ready`;
  label.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:44vw;';

  const cleanup = () => wrap.remove();
  const autoHide = window.setTimeout(cleanup, 16000);

  closeBtn.onclick = () => {
    window.clearTimeout(autoHide);
    cleanup();
  };

  actionBtn.onclick = async () => {
    window.clearTimeout(autoHide);
    cleanup();
    if (canWebShareFile(file)) {
      try {
        await navigator.share(
          file.type.startsWith('image/')
            ? { files: [file] }
            : { files: [file], title: shortTitle }
        );
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    if (fallbackUrl) {
      window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    triggerBlobDownload(file, file.name);
  };

  wrap.appendChild(label);
  wrap.appendChild(actionBtn);
  wrap.appendChild(closeBtn);
  document.body.appendChild(wrap);
}

/**
 * Reliable mobile/iOS Save & Print launcher.
 * Uses the native iOS/Android system sheet (which exposes AirPrint Print Preview
 * and Save to Files / Save Image in Safari, Chrome, and Home Screen PWA standalone mode),
 * with automatic fallback to native PDF tab or direct download.
 */
export async function saveOrPrintFileOnMobile(options: {
  blob: Blob;
  filename: string;
  title: string;
  mimeType?: string;
  fallbackUrl?: string;
}): Promise<boolean> {
  const { blob, filename, title, fallbackUrl } = options;
  const mime =
    options.mimeType ||
    blob.type ||
    (filename.toLowerCase().endsWith('.png')
      ? 'image/png'
      : filename.toLowerCase().endsWith('.jpg') || filename.toLowerCase().endsWith('.jpeg')
      ? 'image/jpeg'
      : 'application/pdf');
  const ext =
    mime === 'image/png' ? '.png' : mime === 'image/jpeg' ? '.jpg' : '.pdf';
  const shortTitle = formatShortShareTitle(title);
  const file = buildFileFromBlob(blob, filename, ext, mime);

  if (canWebShareFile(file)) {
    try {
      await navigator.share(
        file.type.startsWith('image/')
          ? { files: [file] }
          : { files: [file], title: shortTitle }
      );
      return true;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return true;
      }
      // If iOS expired the user-gesture window while fetching/building asynchronously,
      // present a crisp 1-tap button that launches native Print / Save synchronously.
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        showInstantPrintReadyBanner(file, shortTitle, fallbackUrl);
        return true;
      }
    }
  }

  if (fallbackUrl && mime === 'application/pdf') {
    const opened = window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
    if (opened) return true;
  }

  triggerBlobDownload(file, file.name);
  return true;
}

/**
 * Prefetches a static PDF or image asset into memory so tapping Save / Print
 * on mobile opens the iOS Print / Save sheet instantaneously within the tap gesture.
 */
export function prefetchStaticPrintAsset(href: string, mimeType = 'application/pdf'): void {
  if (!href || typeof window === 'undefined' || staticAssetCache.has(href)) return;
  const cleanPath = href.split('?')[0];
  const rawName = sanitizeShareFilename(cleanPath.split('/').pop() || 'Veranda_Document.pdf');
  void fetch(href)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((buf) => {
      if (!buf) return;
      staticAssetCache.set(href, {
        blob: new Blob([buf], { type: mimeType }),
        filename: rawName,
        mime: mimeType,
      });
    })
    .catch(() => {});
}

async function renderImageWithOptionalOverlayToPng(
  absoluteSrc: string,
  overlaySvgMarkup?: string
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 1600;
      canvas.height = img.naturalHeight || 1100;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const finish = () => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Failed to encode image'))),
          'image/png'
        );
      };

      if (!overlaySvgMarkup) {
        finish();
        return;
      }

      const svgWithNs = overlaySvgMarkup.includes('xmlns=')
        ? overlaySvgMarkup
        : overlaySvgMarkup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      const svgBlob = new Blob([svgWithNs], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      const svgImg = new Image();
      svgImg.onload = () => {
        ctx.drawImage(svgImg, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(svgUrl);
        finish();
      };
      svgImg.onerror = () => {
        URL.revokeObjectURL(svgUrl);
        finish();
      };
      svgImg.src = svgUrl;
    };
    img.onerror = () => reject(new Error('Failed to load image for print'));
    img.src = absoluteSrc;
  });
}

/**
 * Opens an architectural plan or photo for Print / Save as PDF:
 * - On Mobile / Tablet (iOS Safari, iOS Home Screen PWA, Chrome, Android):
 *   opens the native system Print / Save sheet with the real PDF (when pdfHref is supplied)
 *   or high-res JPG/PNG so AirPrint & Save to Files work 100% reliably everywhere.
 * - On Desktop: opens the browser's native full-width Print Preview dialog directly.
 */
export function openImagePrintPreview(options: {
  title: string;
  imageSrc: string;
  pdfHref?: string;
  orientation?: 'landscape' | 'portrait';
  overlaySvgMarkup?: string;
}): void {
  const { title, imageSrc, pdfHref, orientation = 'landscape', overlaySvgMarkup = '' } = options;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const shortTitle = formatShortShareTitle(title);
  const absoluteSrc = resolveAbsoluteUrl(imageSrc);

  // Mobile / Tablet path (iPhone Safari, Home Screen PWA standalone, iPad, Android)
  if (isMobileOrTabletDevice()) {
    void (async () => {
      try {
        // 1. Prefer high-res static PDF whenever available (Master Plans, Floor Plans, Unit Plans)
        if (pdfHref && !overlaySvgMarkup) {
          const absolutePdf = resolveAbsoluteUrl(pdfHref);
          const cached = staticAssetCache.get(pdfHref);
          if (cached) {
            await saveOrPrintFileOnMobile({
              blob: cached.blob,
              filename: cached.filename,
              title: shortTitle,
              mimeType: 'application/pdf',
              fallbackUrl: absolutePdf,
            });
            return;
          }
          const res = await fetch(pdfHref);
          if (res.ok) {
            const buf = await res.arrayBuffer();
            const cleanPath = pdfHref.split('?')[0];
            const fname = sanitizeShareFilename(
              cleanPath.split('/').pop() || `${shortTitle.replace(/\s+/g, '_')}.pdf`
            );
            const blob = new Blob([buf], { type: 'application/pdf' });
            staticAssetCache.set(pdfHref, { blob, filename: fname, mime: 'application/pdf' });
            await saveOrPrintFileOnMobile({
              blob,
              filename: fname,
              title: shortTitle,
              mimeType: 'application/pdf',
              fallbackUrl: absolutePdf,
            });
            return;
          }
          window.open(absolutePdf, '_blank', 'noopener,noreferrer');
          return;
        }

        // 2. Building Locator (image + SVG pin overlay)
        if (overlaySvgMarkup) {
          const pngBlob = await renderImageWithOptionalOverlayToPng(absoluteSrc, overlaySvgMarkup);
          const fname = `${shortTitle.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_') || 'Veranda_Plan'}.png`;
          await saveOrPrintFileOnMobile({
            blob: pngBlob,
            filename: fname,
            title: shortTitle,
            mimeType: 'image/png',
          });
          return;
        }

        // 3. Direct Photo / Image (Gallery JPG / Print or Sales Kit plan)
        const isPng = imageSrc.split('?')[0].toLowerCase().endsWith('.png');
        const mime = isPng ? 'image/png' : 'image/jpeg';
        const ext = isPng ? '.png' : '.jpg';
        const cachedImg = staticAssetCache.get(imageSrc);
        if (cachedImg) {
          await saveOrPrintFileOnMobile({
            blob: cachedImg.blob,
            filename: cachedImg.filename,
            title: shortTitle,
            mimeType: cachedImg.mime,
            fallbackUrl: absoluteSrc,
          });
          return;
        }
        const res = await fetch(imageSrc);
        if (res.ok) {
          const buf = await res.arrayBuffer();
          const cleanPath = imageSrc.split('?')[0];
          const fname = sanitizeShareFilename(
            cleanPath.split('/').pop() || `${shortTitle.replace(/\s+/g, '_')}${ext}`
          );
          const blob = new Blob([buf], { type: mime });
          staticAssetCache.set(imageSrc, { blob, filename: fname, mime });
          await saveOrPrintFileOnMobile({
            blob,
            filename: fname,
            title: shortTitle,
            mimeType: mime,
            fallbackUrl: absoluteSrc,
          });
          return;
        }
        window.open(absoluteSrc, '_blank', 'noopener,noreferrer');
      } catch (err) {
        console.warn('Mobile print/save fallback:', err);
        if (pdfHref) {
          window.open(resolveAbsoluteUrl(pdfHref), '_blank', 'noopener,noreferrer');
        } else {
          window.open(absoluteSrc, '_blank', 'noopener,noreferrer');
        }
      }
    })();
    return;
  }

  // Desktop path: crisp native Print Preview dialog
  document.getElementById('sos-instant-print-sheet')?.remove();
  document.getElementById('sos-instant-print-style')?.remove();

  const pageSize = orientation === 'portrait' ? 'A4 portrait' : 'A4 landscape';
  const styleEl = document.createElement('style');
  styleEl.id = 'sos-instant-print-style';
  styleEl.textContent = `
    #sos-instant-print-sheet {
      display: none;
    }
    @media print {
      @page { size: ${pageSize}; margin: 0; }
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        height: auto !important;
        background: #ffffff !important;
        overflow: visible !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body > *:not(#sos-instant-print-sheet) {
        display: none !important;
      }
      #sos-instant-print-sheet {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 100% !important;
        min-height: 100vh !important;
        padding: 3mm !important;
        background: #ffffff !important;
        box-sizing: border-box !important;
      }
      #sos-instant-print-sheet .sos-print-frame {
        position: relative !important;
        width: 100% !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      #sos-instant-print-sheet img {
        width: 100% !important;
        height: auto !important;
        max-height: 96vh !important;
        object-fit: contain !important;
        display: block !important;
      }
      #sos-instant-print-sheet svg {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        pointer-events: none !important;
      }
    }
  `;

  const sheetEl = document.createElement('div');
  sheetEl.id = 'sos-instant-print-sheet';
  sheetEl.innerHTML = `<div class="sos-print-frame"><img src="${absoluteSrc.replace(/"/g, '&quot;')}" alt="${shortTitle.replace(/"/g, '&quot;')}" />${overlaySvgMarkup}</div>`;

  document.head.appendChild(styleEl);
  document.body.appendChild(sheetEl);

  const origTitle = document.title;
  document.title = shortTitle || title;

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.title = origTitle;
    sheetEl.remove();
    styleEl.remove();
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup, { once: true });

  try {
    window.print();
  } finally {
    setTimeout(cleanup, 60000);
  }
}

/**
 * Prints a full HTML document synchronously from the top-level window (Desktop)
 * or launches native Mobile PDF Save / AirPrint (iPhone Safari, Home Screen PWA, Android).
 */
export function printHtmlInTopWindow(
  rawHtml: string,
  title?: string,
  orientation: 'landscape' | 'portrait' = 'portrait',
  mobilePdfOptions?: {
    readyPdfAsset?: { blob: Blob; filename: string } | null;
    buildPdfBlob?: () => Promise<{ blob: Blob; filename: string }>;
  }
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const shortTitle = formatShortShareTitle(title || 'Veranda Document');

  // Mobile / Tablet: route to native iOS/Android Print & Save to Files using the real PDF
  if (isMobileOrTabletDevice() && (mobilePdfOptions?.readyPdfAsset || mobilePdfOptions?.buildPdfBlob)) {
    const ready = mobilePdfOptions.readyPdfAsset;
    if (ready && ready.blob) {
      void saveOrPrintFileOnMobile({
        blob: ready.blob,
        filename: ready.filename,
        title: shortTitle,
        mimeType: 'application/pdf',
      });
      return;
    }
    if (mobilePdfOptions.buildPdfBlob) {
      void mobilePdfOptions
        .buildPdfBlob()
        .then((asset) =>
          saveOrPrintFileOnMobile({
            blob: asset.blob,
            filename: asset.filename,
            title: shortTitle,
            mimeType: 'application/pdf',
          })
        )
        .catch((err) => {
          console.warn('Mobile PDF build for print failed:', err);
        });
      return;
    }
  }

  document.getElementById('sos-instant-print-sheet')?.remove();
  document.getElementById('sos-instant-print-style')?.remove();
  document.getElementById('sos-instant-print-doc-style')?.remove();

  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml, 'text/html');

  const docCss = Array.from(parsed.querySelectorAll('style'))
    .filter(
      (s) =>
        s.id !== 'responsive-doc-preview-styles' &&
        s.id !== 'finishing-specs-fit-styles'
    )
    .map((s) => s.textContent || '')
    .join('\n');

  parsed.querySelectorAll('script').forEach((sc) => sc.remove());
  const bodyMarkup = parsed.body?.innerHTML || rawHtml;

  const pageSize = orientation === 'landscape' ? 'A4 landscape' : 'A4 portrait';

  const baseStyleEl = document.createElement('style');
  baseStyleEl.id = 'sos-instant-print-style';
  baseStyleEl.textContent = `
    #sos-instant-print-sheet {
      display: none;
    }
    @media print {
      @page { size: ${pageSize}; margin: 0; }
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        height: auto !important;
        background: #ffffff !important;
        overflow: visible !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body > *:not(#sos-instant-print-sheet) {
        display: none !important;
      }
      #sos-instant-print-sheet {
        display: block !important;
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }
      #sos-instant-print-sheet .a4-page,
      #sos-instant-print-sheet .page,
      #sos-instant-print-sheet .report-page,
      #sos-instant-print-sheet .lh-sheet-wrap,
      #sos-instant-print-sheet .print-page {
        transform: none !important;
        -webkit-transform: none !important;
        left: 0 !important;
        margin: 0 auto !important;
        margin-bottom: 0 !important;
        box-shadow: none !important;
        max-width: 100% !important;
      }
      #sos-instant-print-sheet .a4-page {
        height: ${orientation === 'landscape' ? '209mm' : '296.2mm'} !important;
        min-height: 0 !important;
        max-height: ${orientation === 'landscape' ? '209mm' : '296.2mm'} !important;
        overflow: hidden !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      #sos-instant-print-sheet .a4-page:last-of-type,
      #sos-instant-print-sheet .a4-page:last-child,
      #sos-instant-print-sheet .page:last-of-type,
      #sos-instant-print-sheet .page:last-child,
      #sos-instant-print-sheet .report-page:last-of-type,
      #sos-instant-print-sheet .report-page:last-child,
      #sos-instant-print-sheet .print-page:last-of-type,
      #sos-instant-print-sheet .print-page:last-child {
        page-break-after: auto !important;
        break-after: auto !important;
      }
    }
  `;

  const docStyleEl = document.createElement('style');
  docStyleEl.id = 'sos-instant-print-doc-style';
  docStyleEl.setAttribute('media', 'print');
  docStyleEl.textContent = docCss;

  const sheetEl = document.createElement('div');
  sheetEl.id = 'sos-instant-print-sheet';
  sheetEl.innerHTML = bodyMarkup;

  document.head.appendChild(docStyleEl);
  document.head.appendChild(baseStyleEl);
  document.body.appendChild(sheetEl);

  const origTitle = document.title;
  document.title = shortTitle;

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.title = origTitle;
    sheetEl.remove();
    baseStyleEl.remove();
    docStyleEl.remove();
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup, { once: true });

  try {
    window.print();
  } finally {
    setTimeout(cleanup, 60000);
  }
}

/**
 * Prints an arbitrary HTML document string directly in the browser's native Print Preview dialog.
 */
export function openHtmlPrintPreview(html: string, title?: string): void {
  printHtmlInTopWindow(html, title, 'portrait');
}
