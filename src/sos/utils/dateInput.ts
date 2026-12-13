/**
 * Converts Arabic-Indic (٠-٩) or Eastern Arabic (۰-۹) digits to Western (0-9)
 * and provides automatic DD/MM/YYYY slash formatting and thousand-comma formatting.
 */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function formatAutoDateMask(nextRaw: string, prevFormatted = ''): string {
  const normalizedNext = normalizeDigits(nextRaw);
  const normalizedPrev = normalizeDigits(prevFormatted);

  const isDeleting = normalizedNext.length < normalizedPrev.length;

  // If the user pressed Backspace right after an auto-inserted slash, drop the preceding digit too
  let digitsSource = normalizedNext;
  if (
    isDeleting &&
    normalizedPrev.endsWith('/') &&
    normalizedNext === normalizedPrev.slice(0, -1)
  ) {
    digitsSource = normalizedNext.slice(0, -1);
  }

  const digits = digitsSource.replace(/\D/g, '').slice(0, 8);
  if (digits.length === 0) return '';

  if (digits.length < 2) {
    return digits;
  }
  if (digits.length === 2) {
    return isDeleting ? digits : `${digits}/`;
  }
  if (digits.length < 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  if (digits.length === 4) {
    const base = `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
    return isDeleting ? base : `${base}/`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

/**
 * Formats numeric amounts with automatic thousand commas (e.g. 1250000 -> "1,250,000")
 * as the user types digits. Supports optional decimal part.
 */
export function formatAutoAmountMask(raw: string): string {
  const normalized = normalizeDigits(raw);
  const cleaned = normalized.replace(/[^\d.]/g, '');
  if (!cleaned) return '';

  const [intPartRaw, ...decParts] = cleaned.split('.');
  const intDigits = intPartRaw.replace(/^0+(?=\d)/, '');
  const formattedInt = intDigits
    ? Number(intDigits).toLocaleString('en-US')
    : intPartRaw
    ? '0'
    : '';

  if (decParts.length > 0) {
    return `${formattedInt}.${decParts.join('').slice(0, 2)}`;
  }
  return formattedInt;
}

export function parseFormattedAmount(formatted: string): number {
  const clean = normalizeDigits(formatted).replace(/,/g, '').trim();
  const num = Number(clean);
  return Number.isFinite(num) ? num : 0;
}

export function todayDdMmYyyy(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/** True when the document is an Egyptian National ID (issue date is month/year only). */
export function isEgyptianNationalId(nationality: string, idType: string): boolean {
  if (idType !== 'National ID') return false;
  const n = (nationality || '').trim().toLowerCase();
  return n === 'egyptian' || n === 'egypt' || n === 'مصري' || n === 'مصرية' || n === 'مصر';
}

/** Auto-formats typing into MM/YYYY. */
export function formatAutoMonthYearMask(nextRaw: string, prevFormatted = ''): string {
  const next = normalizeDigits(nextRaw);
  const prev = normalizeDigits(prevFormatted);
  const isDeleting = next.length < prev.length;
  let src = next;
  if (isDeleting && prev.endsWith('/') && next === prev.slice(0, -1)) src = next.slice(0, -1);
  const digits = src.replace(/\D/g, '').slice(0, 6);
  if (digits.length === 0) return '';
  if (digits.length < 2) return digits;
  if (digits.length === 2) return isDeleting ? digits : `${digits}/`;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/** DD/MM/YYYY (or ISO) -> MM/YYYY; anything else is returned unchanged. */
export function toMonthYear(s: string): string {
  const v = (s || '').trim();
  const dmy = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) return `${dmy[2].padStart(2, '0')}/${dmy[3]}`;
  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[2]}/${iso[1]}`;
  return v;
}

/** Keeps an existing MM/YYYY value intact, otherwise applies the full date mask. */
export function formatIssueDateKeep(s: string): string {
  const v = (s || '').trim();
  return /^\d{2}\/\d{4}$/.test(v) ? v : formatAutoDateMask(v);
}
