// Amount-in-words helpers (English + Arabic) for Egyptian Pound contract amounts.

const EN_ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
  'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function enBelowThousand(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h) parts.push(`${EN_ONES[h]} hundred`);
  if (r) {
    if (r < 20) parts.push(EN_ONES[r]);
    else parts.push(EN_TENS[Math.floor(r / 10)] + (r % 10 ? `-${EN_ONES[r % 10]}` : ''));
  }
  return parts.join(' ');
}

export function numberToWordsEn(value: number): string {
  let n = Math.round(Math.abs(value));
  if (n === 0) return 'zero';
  const scales = [
    { v: 1_000_000_000, w: 'billion' },
    { v: 1_000_000, w: 'million' },
    { v: 1_000, w: 'thousand' },
  ];
  const parts: string[] = [];
  for (const s of scales) {
    if (n >= s.v) {
      parts.push(`${enBelowThousand(Math.floor(n / s.v))} ${s.w}`);
      n %= s.v;
    }
  }
  if (n) parts.push(enBelowThousand(n));
  return parts.join(', ');
}

export function amountInWordsEn(value: number): string {
  return `Only ${numberToWordsEn(value)} Egyptian Pounds`;
}

// ── Arabic ──────────────────────────────────────────────────
const AR_ONES = [
  '', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة',
  'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر',
  'ثمانية عشر', 'تسعة عشر',
];
const AR_TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const AR_HUNDREDS = [
  '', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة',
];

/** 1..999 as Arabic words (no scale word). */
function arBelowThousand(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h) parts.push(AR_HUNDREDS[h]);
  if (r) {
    if (r < 20) parts.push(AR_ONES[r]);
    else {
      const o = r % 10;
      parts.push(o ? `${AR_ONES[o]} و${AR_TENS[Math.floor(r / 10)]}` : AR_TENS[Math.floor(r / 10)]);
    }
  }
  return parts.join(' و');
}

/** Words for a count of a scale unit (ألف / مليون / مليار) with correct plural/dual form. */
function arScaled(count: number, singular: string, dual: string, plural: string): string {
  if (count === 1) return singular;
  if (count === 2) return dual;
  if (count >= 3 && count <= 10) return `${arBelowThousand(count)} ${plural}`;
  return `${arBelowThousand(count)} ${singular}${count % 100 >= 11 ? 'اً' : ''}`;
}

export function numberToWordsAr(value: number): string {
  let n = Math.round(Math.abs(value));
  if (n === 0) return 'صفر';
  const parts: string[] = [];
  const scales = [
    { v: 1_000_000_000, s: 'مليار', d: 'ملياران', p: 'مليارات' },
    { v: 1_000_000, s: 'مليون', d: 'مليونان', p: 'ملايين' },
    { v: 1_000, s: 'ألف', d: 'ألفان', p: 'آلاف' },
  ];
  for (const sc of scales) {
    if (n >= sc.v) {
      parts.push(arScaled(Math.floor(n / sc.v), sc.s, sc.d, sc.p));
      n %= sc.v;
    }
  }
  if (n) parts.push(arBelowThousand(n));
  return parts.join(' و');
}

export function amountInWordsAr(value: number): string {
  return `فقط ${numberToWordsAr(value)} جنيهاً مصرياً لا غير`;
}
