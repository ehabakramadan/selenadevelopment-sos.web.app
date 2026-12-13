export type BuyerRole = 'Buyer' | 'Joint Buyer' | '2nd Joint Buyer';

export interface SplitBuyersResult {
  buyer: string;
  jointBuyer: string;
  secondJointBuyer: string;
  all: Array<{ name: string; role: BuyerRole }>;
}

const CORPORATE_ENTITY_RE =
  /\b(ltd\.?|l\.?l\.?c\.?|s\.?r\.?l\.?|s\.?a\.?e\.?|inc\.?|corp\.?|company|co\.|group|investment|investments|real\s+estate|properties|development|developments|holdings?|trading|enterprises?|international)\b/i;

/**
 * Cleanly parses a combined buyer string (e.g. "A & B", "A, B & C") into
 * Primary Buyer, Joint Buyer, and 2nd Joint Buyer while preserving corporate
 * entities (e.g. "HP International Investment & Real Estate Group SRL") and
 * care-of entries ("C/o ...").
 */
export function splitBuyerNames(raw: string | undefined | null): SplitBuyersResult {
  const clean = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) {
    return { buyer: '', jointBuyer: '', secondJointBuyer: '', all: [] };
  }

  // Never split corporate entities or C/o entries
  if (/^c\/o\b/i.test(clean) || CORPORATE_ENTITY_RE.test(clean)) {
    return {
      buyer: clean,
      jointBuyer: '',
      secondJointBuyer: '',
      all: [{ name: clean, role: 'Buyer' }],
    };
  }

  // Special case: "Alena Lempachova & Alena Lempachova (Mother & Daughter)"
  if (/alena\s+lempachova\s*&\s*alena\s+lempachova\s*\(mother\s*&\s*daughter\)/i.test(clean)) {
    const parts = ['Alena Lempachova (Mother)', 'Alena Lempachova (Daughter)'];
    return {
      buyer: parts[0],
      jointBuyer: parts[1],
      secondJointBuyer: '',
      all: [
        { name: parts[0], role: 'Buyer' },
        { name: parts[1], role: 'Joint Buyer' },
      ],
    };
  }

  // Special case: "Alaa & Aya & Karim Mohamed Essam" -> carry shared surname onto first two
  if (/^alaa\s*&\s*aya\s*&\s*karim\s+mohamed\s+essam$/i.test(clean)) {
    const parts = ['Alaa Mohamed Essam', 'Aya Mohamed Essam', 'Karim Mohamed Essam'];
    return {
      buyer: parts[0],
      jointBuyer: parts[1],
      secondJointBuyer: parts[2],
      all: [
        { name: parts[0], role: 'Buyer' },
        { name: parts[1], role: 'Joint Buyer' },
        { name: parts[2], role: '2nd Joint Buyer' },
      ],
    };
  }

  // Split on " & " or " + " or " and " (case-insensitive)
  let parts: string[] = [];
  if (/\s*(?:&|\+)\s*|\s+\band\b\s+/i.test(clean)) {
    const ampParts = clean
      .split(/\s*(?:&|\+)\s*|\s+\band\b\s+/i)
      .map((p) => p.trim())
      .filter(Boolean);
    // Also handle "Name 1, Name 2 & Name 3" where the first segment contains a comma separating two full names
    for (const seg of ampParts) {
      if (seg.includes(',')) {
        const sub = seg
          .split(/\s*,\s*/)
          .map((s) => s.trim())
          .filter(Boolean);
        // Only split on comma if each part looks like a full name (2+ words)
        if (sub.length >= 2 && sub.every((s) => s.split(/\s+/).length >= 2)) {
          parts.push(...sub);
          continue;
        }
      }
      parts.push(seg);
    }
  } else {
    parts = [clean];
  }

  const buyer = parts[0] || '';
  const jointBuyer = parts[1] || '';
  const secondJointBuyer = parts.slice(2).join(' & ');

  const all: Array<{ name: string; role: BuyerRole }> = [];
  if (buyer) all.push({ name: buyer, role: 'Buyer' });
  if (jointBuyer) all.push({ name: jointBuyer, role: 'Joint Buyer' });
  if (secondJointBuyer) all.push({ name: secondJointBuyer, role: '2nd Joint Buyer' });

  return { buyer, jointBuyer, secondJointBuyer, all };
}

export function combineBuyerNames(
  buyer?: string,
  jointBuyer?: string,
  secondJointBuyer?: string
): string {
  return [buyer, jointBuyer, secondJointBuyer]
    .map((s) => (s || '').trim())
    .filter(Boolean)
    .join(' & ');
}
