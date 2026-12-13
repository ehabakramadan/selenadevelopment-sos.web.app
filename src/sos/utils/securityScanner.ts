/**
 * Client-side Antivirus, File Integrity, PDF Active-Threat & Malicious Link/Code Scanner.
 * Runs BEFORE any uploaded file or text field is accepted by AI OCR or saved to Firestore.
 */

export interface FileSecurityScanResult {
  safe: boolean;
  fileName: string;
  detectedType: 'JPEG' | 'PNG' | 'WEBP' | 'PDF' | 'UNKNOWN';
  sizeBytes: number;
  sha256: string;
  threats: string[];
  checksPassed: string[];
  sanitizedFile?: File;
}

export interface TextSecurityScanResult {
  safe: boolean;
  field: string;
  threats: string[];
}

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'pdf']);

const BLOCKED_EXTENSIONS = new Set([
  'exe', 'dll', 'msi', 'bat', 'cmd', 'com', 'scr', 'pif', 'vbs', 'vbe', 'js', 'jse', 'mjs',
  'cjs', 'ts', 'tsx', 'jsx', 'ps1', 'psm1', 'sh', 'bash', 'zsh', 'php', 'phtml', 'py', 'rb',
  'pl', 'jar', 'war', 'apk', 'ipa', 'dmg', 'pkg', 'app', 'iso', 'img', 'html', 'htm', 'xhtml',
  'svg', 'svgz', 'xml', 'xsl', 'swf', 'hta', 'lnk', 'reg', 'inf', 'docm', 'xlsm', 'pptm',
  'dotm', 'xltm', 'zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'cab',
]);

// Industry-standard EICAR antivirus test string
const EICAR_SIGNATURE = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';

// High-risk PDF active content / exploit tokens
const PDF_THREAT_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\/JavaScript\b/i, label: 'Embedded PDF JavaScript (/JavaScript)' },
  { pattern: /\/JS\s*(\(|<|\[|\d+\s+\d+\s+R)/i, label: 'Embedded PDF Script Action (/JS)' },
  { pattern: /\/Launch\b/i, label: 'PDF External Program Launch (/Launch)' },
  { pattern: /\/OpenAction\b/i, label: 'PDF Auto-Execute Action (/OpenAction)' },
  { pattern: /\/AA\s*(<<|\d+\s+\d+\s+R)/i, label: 'PDF Additional Auto-Trigger Action (/AA)' },
  { pattern: /\/RichMedia\b/i, label: 'PDF Embedded Flash/RichMedia (/RichMedia)' },
  { pattern: /\/EmbeddedFile\b/i, label: 'PDF Hidden Embedded File (/EmbeddedFile)' },
  { pattern: /\/XFA\b/i, label: 'PDF Active XFA Form Script (/XFA)' },
  { pattern: /\/SubmitForm\b/i, label: 'PDF Remote Form Exfiltration (/SubmitForm)' },
  { pattern: /\/GoToR\b/i, label: 'PDF Remote File Redirect (/GoToR)' },
  { pattern: /\/ImportData\b/i, label: 'PDF External Data Import (/ImportData)' },
];

// Embedded script / XSS / code injection signatures
const CODE_INJECTION_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /<\s*script\b/i, label: 'Embedded <script> tag' },
  { pattern: /<\s*iframe\b/i, label: 'Embedded <iframe> tag' },
  { pattern: /<\s*object\b|<\s*embed\b/i, label: 'Embedded <object>/<embed> payload' },
  { pattern: /<\s*svg\b[^>]*on\w+\s*=/i, label: 'Malicious SVG event handler' },
  { pattern: /\bjavascript\s*:/i, label: 'javascript: protocol injection' },
  { pattern: /\bvbscript\s*:/i, label: 'vbscript: protocol injection' },
  { pattern: /\bdata\s*:\s*text\/html/i, label: 'data:text/html payload' },
  { pattern: /\bon(error|load|click|mouseover|focus|submit)\s*=\s*['"`]/i, label: 'Inline HTML event handler' },
  { pattern: /\b(eval|Function|setTimeout|setInterval)\s*\(/i, label: 'Dynamic code execution call' },
  { pattern: /\bdocument\.(cookie|write|domain)\b/i, label: 'DOM/Cookie exfiltration attempt' },
  { pattern: /\bwindow\.(location|open)\s*=/i, label: 'Window redirect script' },
  { pattern: /<\?php\b/i, label: 'Embedded PHP script' },
  { pattern: /\b(UNION\s+ALL\s+SELECT|UNION\s+SELECT|DROP\s+TABLE|DELETE\s+FROM|INSERT\s+INTO|ALTER\s+TABLE)\b/i, label: 'SQL injection pattern' },
  { pattern: /(\|\||&&|;)\s*(rm\s+-rf|curl\s+|wget\s+|bash\s+|sh\s+-c|powershell|cmd\.exe)/i, label: 'Shell command injection' },
];

const URL_SHORTENER_DOMAINS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'adf.ly',
  'rb.gy', 'cutt.ly', 'shorturl.at', 'tiny.cc', 'rebrand.ly', 'bl.ink', 's.id', 'clck.ru',
]);

const HIGH_RISK_TLDS = new Set([
  'tk', 'ml', 'ga', 'cf', 'gq', 'zip', 'mov', 'exe', 'xyz', 'top', 'click', 'link',
]);

const DANGEROUS_DOWNLOAD_EXT_RE = /\.(exe|msi|bat|cmd|scr|vbs|js|ps1|sh|apk|dmg|zip|rar|7z|iso|php|hta)(\?|#|$)/i;
const RAW_IP_HOST_RE = /^(\d{1,3}\.){3}\d{1,3}$/;
const ANY_URL_RE = /(https?:\/\/[^\s"'<>]+|www\.[^\s"'<>]+\.[a-z]{2,}|[a-z0-9-]+\.(com|net|org|io|eg|ae|co|ly|ru|tk|xyz|top|app|dev|me|info)\/[^\s"'<>]*)/i;

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below if WebCrypto unavailable
  }
  const bytes = new Uint8Array(buffer);
  let acc = 2166136261;
  for (let i = 0; i < Math.min(bytes.length, 65536); i++) {
    acc ^= bytes[i];
    acc = Math.imul(acc, 16777619);
  }
  return `fnv-${(acc >>> 0).toString(16).padStart(8, '0')}`;
}

function detectMagicType(bytes: Uint8Array): 'JPEG' | 'PNG' | 'WEBP' | 'PDF' | 'UNKNOWN' {
  if (bytes.length < 12) return 'UNKNOWN';
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'JPEG';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'PNG';
  }
  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'WEBP';
  }
  // PDF: %PDF-
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return 'PDF';
  }
  return 'UNKNOWN';
}

function hasExecutableHeader(bytes: Uint8Array): string | null {
  if (bytes.length < 4) return null;
  // Windows PE/MZ executable
  if (bytes[0] === 0x4d && bytes[1] === 0x5a) return 'Windows Executable binary header (MZ/PE)';
  // Linux ELF binary
  if (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) {
    return 'Linux Executable binary header (ELF)';
  }
  // macOS Mach-O binary
  if (
    (bytes[0] === 0xcf && bytes[1] === 0xfa && bytes[2] === 0xed && bytes[3] === 0xfe) ||
    (bytes[0] === 0xfe && bytes[1] === 0xed && bytes[2] === 0xfa && bytes[3] === 0xcf)
  ) {
    return 'macOS Executable binary header (Mach-O)';
  }
  // ZIP / Office Macro / JAR archive (PK\x03\x04)
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return 'Compressed archive / Macro container header (PK/ZIP)';
  }
  return null;
}

/**
 * Re-encodes an image through an HTML5 Canvas so EXIF metadata, hidden comments,
 * and trailing polyglot payloads are completely stripped before OCR.
 */
async function sanitizeImageViaCanvas(file: File): Promise<File | undefined> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return file;
  const objectUrl = URL.createObjectURL(file);
  try {
    const blob = await new Promise<Blob | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 2200;
          let w = img.naturalWidth || 1200;
          let h = img.naturalHeight || 900;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = objectUrl;
    });
    if (!blob) return undefined;
    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}_verified.jpg`, { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function validateUrlSafety(rawUrl: string): string[] {
  const threats: string[] = [];
  const trimmed = rawUrl.trim();
  if (!trimmed) return threats;

  if (/^(javascript|vbscript|data|file):/i.test(trimmed)) {
    threats.push('Blocked dangerous URL protocol (only https:// links are allowed).');
    return threats;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    threats.push('Invalid URL format — must start with https://');
    return threats;
  }

  if (parsed.protocol !== 'https:') {
    threats.push('Unencrypted URL rejected — only https:// links are permitted.');
  }

  const host = parsed.hostname.toLowerCase();
  if (RAW_IP_HOST_RE.test(host) || host === 'localhost' || host.endsWith('.local')) {
    threats.push(`Blocked raw IP or local network URL (${host}).`);
  }
  if (host.includes('xn--')) {
    threats.push('Blocked Punycode/IDN lookalike domain (phishing protection).');
  }
  if (URL_SHORTENER_DOMAINS.has(host)) {
    threats.push(`Blocked shortened URL (${host}) — full direct HTTPS URL required.`);
  }
  const tld = host.split('.').pop() || '';
  if (HIGH_RISK_TLDS.has(tld)) {
    threats.push(`Blocked high-risk domain extension (.${tld}).`);
  }
  if (DANGEROUS_DOWNLOAD_EXT_RE.test(parsed.pathname)) {
    threats.push('Blocked direct executable or archive download link.');
  }
  if (parsed.username || parsed.password) {
    threats.push('Blocked credential-embedded URL (@ phishing pattern).');
  }
  return threats;
}

export async function scanUploadedFile(file: File): Promise<FileSecurityScanResult> {
  const threats: string[] = [];
  const checksPassed: string[] = [];

  // 1. File size check
  if (file.size <= 0) {
    threats.push('Empty or corrupted 0-byte file rejected.');
  } else if (file.size > MAX_UPLOAD_BYTES) {
    threats.push(`File exceeds maximum 10 MB security limit (${(file.size / 1024 / 1024).toFixed(1)} MB).`);
  } else {
    checksPassed.push('Size within 10 MB limit');
  }

  // 2. Extension & double-extension check (e.g. license.pdf.exe)
  const parts = file.name.toLowerCase().split('.');
  const ext = parts.length > 1 ? parts[parts.length - 1] : '';
  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    threats.push(`Disallowed file extension ".${ext || 'none'}" — only PDF, JPG, PNG, and WEBP are accepted.`);
  }
  for (let i = 1; i < parts.length; i++) {
    if (BLOCKED_EXTENSIONS.has(parts[i])) {
      threats.push(`Blocked executable/script extension ".${parts[i]}" detected in filename.`);
      break;
    }
  }
  if (threats.length === 0) {
    checksPassed.push('Extension allowlist verified');
  }

  // 3. Read binary contents & compute SHA-256
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const sha256 = await computeSha256Hex(buffer);

  // 4. Executable binary header check
  const execThreat = hasExecutableHeader(bytes);
  if (execThreat) {
    threats.push(`Malware shield blocked: ${execThreat}.`);
  } else {
    checksPassed.push('No executable binary header');
  }

  // 5. Magic-byte verification (prevents renamed executables/HTML masquerading as PDF/JPG)
  const detectedType = detectMagicType(bytes);
  if (detectedType === 'UNKNOWN') {
    threats.push('File signature mismatch — file header is not a valid PDF, JPEG, PNG, or WEBP.');
  } else if (
    (ext === 'pdf' && detectedType !== 'PDF') ||
    ((ext === 'jpg' || ext === 'jpeg') && detectedType !== 'JPEG') ||
    (ext === 'png' && detectedType !== 'PNG') ||
    (ext === 'webp' && detectedType !== 'WEBP')
  ) {
    threats.push(`Spoofed file type detected: filename is .${ext} but binary header is ${detectedType}.`);
  } else {
    checksPassed.push(`Magic-byte verified (${detectedType})`);
  }

  // 6. Inspect raw text/strings for EICAR virus test, embedded scripts, and PDF active threats
  const sampleLength = Math.min(bytes.length, 2 * 1024 * 1024); // inspect up to first 2 MB as latin1
  let rawText = '';
  try {
    rawText = new TextDecoder('latin1').decode(bytes.subarray(0, sampleLength));
  } catch {
    rawText = '';
  }

  if (rawText.includes(EICAR_SIGNATURE)) {
    threats.push('ANTIVIRUS ALERT: EICAR Malware Test Signature detected and quarantined.');
  } else {
    checksPassed.push('Antivirus signature scan clean');
  }

  for (const { pattern, label } of CODE_INJECTION_PATTERNS) {
    if (pattern.test(rawText)) {
      threats.push(`Malicious code signature blocked: ${label}.`);
    }
  }

  if (detectedType === 'PDF') {
    for (const { pattern, label } of PDF_THREAT_PATTERNS) {
      if (pattern.test(rawText)) {
        threats.push(`Active PDF threat blocked: ${label}.`);
      }
    }
    // Check embedded PDF /URI links for malicious/shortened/non-HTTPS links
    const uriMatches = rawText.match(/\/URI\s*\(([^)]{1,500})\)/gi) || [];
    for (const match of uriMatches) {
      const inner = match.replace(/^\/URI\s*\(/i, '').replace(/\)$/, '').trim();
      const urlIssues = validateUrlSafety(inner);
      if (urlIssues.length > 0) {
        threats.push(`Malicious link inside PDF blocked (${inner.slice(0, 60)}): ${urlIssues[0]}`);
      }
    }
    if (threats.length === 0) {
      checksPassed.push('PDF active scripts & links clean');
    }
  }

  // 7. Re-encode images via Canvas to strip EXIF & polyglot trailing payloads
  let sanitizedFile: File | undefined = file;
  if (threats.length === 0 && (detectedType === 'JPEG' || detectedType === 'PNG' || detectedType === 'WEBP')) {
    const cleanImg = await sanitizeImageViaCanvas(file);
    if (!cleanImg) {
      threats.push('Image failed safe pixel decode — file may be malformed or corrupted.');
    } else {
      sanitizedFile = cleanImg;
      checksPassed.push('Image pixel-rebuilt (EXIF & hidden data stripped)');
    }
  }

  return {
    safe: threats.length === 0,
    fileName: file.name,
    detectedType,
    sizeBytes: file.size,
    sha256,
    threats,
    checksPassed,
    sanitizedFile: threats.length === 0 ? sanitizedFile : undefined,
  };
}

export function scanTextFieldForThreats(
  fieldLabel: string,
  value: string,
  options?: { allowHttpsUrl?: boolean }
): TextSecurityScanResult {
  const threats: string[] = [];
  const text = (value || '').trim();
  if (!text) return { safe: true, field: fieldLabel, threats };

  if (text.includes(EICAR_SIGNATURE)) {
    threats.push(`${fieldLabel}: Antivirus test signature rejected.`);
  }

  for (const { pattern, label } of CODE_INJECTION_PATTERNS) {
    if (pattern.test(text)) {
      threats.push(`${fieldLabel}: ${label} rejected.`);
    }
  }

  if (options?.allowHttpsUrl) {
    const urlIssues = validateUrlSafety(text);
    for (const issue of urlIssues) {
      threats.push(`${fieldLabel}: ${issue}`);
    }
  } else {
    // Reject any embedded links/URLs inside non-URL fields (names, addresses, CR numbers, notes)
    if (ANY_URL_RE.test(text)) {
      threats.push(`${fieldLabel}: External URLs/links are not permitted in this field.`);
    }
  }

  return {
    safe: threats.length === 0,
    field: fieldLabel,
    threats,
  };
}
