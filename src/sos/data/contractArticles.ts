export interface ContractArticleMeta {
  id: number;
  numEn: string;
  numAr: string;
  titleEn: string;
  titleAr: string;
  summary: string;
  category: 'core' | 'financial' | 'operational' | 'legal';
}

export interface ContractArticleOverride {
  enabled?: boolean;
  customEn?: string;
  customAr?: string;
}

export const CONTRACT_ARTICLES_META: ContractArticleMeta[] = [
  {
    id: 1,
    numEn: 'First',
    numAr: 'الأول',
    titleEn: 'First Article | The Preamble',
    titleAr: 'البند الأول | التمهيد',
    summary: 'Integral connection between preamble, annexes, architectural drawings, and contract articles.',
    category: 'core',
  },
  {
    id: 2,
    numEn: 'Second',
    numAr: 'الثاني',
    titleEn: 'Second Article | Subject of Contracting',
    titleAr: 'البند الثاني | محل التعاقد',
    summary: 'Unit identification, building code, floor level, gross built-up area, and undivided common land share.',
    category: 'core',
  },
  {
    id: 3,
    numEn: 'Third',
    numAr: 'Third Article | Selling Price',
    titleAr: 'البند الثالث | ثمن البيع',
    summary: 'Total price, contract payment receipt, remaining installments, maintenance deposit, and escrow bank details.',
    category: 'financial',
  },
  {
    id: 4,
    numEn: 'Fourth',
    numAr: 'الرابع',
    titleEn: 'Fourth Article | In-Kind Rights and Mortgages',
    titleAr: 'البند الرابع | الحقوق العينية و الرهونات',
    summary: 'Seller warranty that unit is free from mortgage, attachment, easements, and in-kind rights.',
    category: 'legal',
  },
  {
    id: 5,
    numEn: 'Fifth',
    numAr: 'الخامس',
    titleEn: 'Fifth Article | Inspection',
    titleAr: 'البند الخامس | المعاينة',
    summary: 'Buyer inspection of project drawings, specifications, location, and turnkey finishing standards.',
    category: 'core',
  },
  {
    id: 6,
    numEn: 'Sixth',
    numAr: 'السادس',
    titleEn: 'Sixth Article | Purpose of using the sold unit',
    titleAr: 'البند السادس | الغرض من استخدام الوحدة المبيعة',
    summary: 'Strict residential/touristic use and prohibition against non-conforming or hazardous commercial uses.',
    category: 'operational',
  },
  {
    id: 7,
    numEn: 'Seventh',
    numAr: 'السابع',
    titleEn: 'Seventh Article | Guaranteeing the Voidance of Defects',
    titleAr: 'البند السابع | ضمان الخلو من العيوب',
    summary: 'Warranty against hidden construction and structural defects pursuant to civil code obligations.',
    category: 'legal',
  },
  {
    id: 8,
    numEn: 'Eighth',
    numAr: 'الثامن',
    titleEn: 'Eighth Article | Delivery',
    titleAr: 'البند الثامن | التسليم',
    summary: 'Contractual delivery date, 30-month timeline terms, force majeure exceptions, and handover notice.',
    category: 'operational',
  },
  {
    id: 9,
    numEn: 'Ninth',
    numAr: 'التاسع',
    titleEn: 'Ninth Article | Receiving',
    titleAr: 'البند التاسع | الاستلام',
    summary: 'Physical handover procedure, snagging protocol, 3-month grace period, and deemed acceptance.',
    category: 'operational',
  },
  {
    id: 10,
    numEn: 'Tenth',
    numAr: 'العاشر',
    titleEn: 'Tenth Article | Preemption Right',
    titleAr: 'البند العاشر | الحق في الشفعة',
    summary: 'Mutual waiver of statutory preemption rights (شفعة) by co-owners and resort neighbors.',
    category: 'legal',
  },
  {
    id: 11,
    numEn: 'Eleventh',
    numAr: 'الحادي عشر',
    titleEn: 'Eleventh Article | Management and Burdens added to the unit',
    titleAr: 'البند الحادي عشر | الإدارة والأعباء المحملة على الوحدة',
    summary: 'Resort facility management company appointment, shared operating costs, and municipal utility fees.',
    category: 'operational',
  },
  {
    id: 12,
    numEn: 'Twelfth',
    numAr: 'الثاني عشر',
    titleEn: 'Twelfth Article | Utilization and The Use of Project Common Utilities',
    titleAr: 'البند الثاني عشر | الاستغلال والاستعمال لمرافق المشروع المشتركة',
    summary: 'Shared community infrastructure, pool courts, gardens, pathways, and homeowner access regulations.',
    category: 'operational',
  },
  {
    id: 13,
    numEn: 'Thirteenth',
    numAr: 'الثالث عشر',
    titleEn: 'Thirteenth Article | Maintaining the General Appearance of The Project',
    titleAr: 'البند الثالث عشر | المحافظة على المظهر العام للمشروع',
    summary: 'Architectural facade preservation, prohibited alterations, uniform pergolas, and exterior paint codes.',
    category: 'operational',
  },
  {
    id: 14,
    numEn: 'Fourteenth',
    numAr: 'الرابع عشر',
    titleEn: 'Fourteenth Article | Selected Domicile',
    titleAr: 'البند الرابع عشر | الموطن المختار',
    summary: 'Official notification addresses, registered courier delivery, and legal notice acknowledgment.',
    category: 'legal',
  },
  {
    id: 15,
    numEn: 'Fifteenth',
    numAr: 'الخامس عشر',
    titleEn: 'Fifteenth Article | Applicable Law and Judicial Jurisdiction',
    titleAr: 'البند الخامس عشر | القانون الواجب التطبيق والاختصاص القضائي',
    summary: 'Governing Egyptian law and Red Sea (Hurghada) primary judicial court jurisdiction.',
    category: 'legal',
  },
  {
    id: 16,
    numEn: 'Sixteenth',
    numAr: 'السادس عشر',
    titleEn: 'Sixteenth Article | Subheadings',
    titleAr: 'البند السادس عشر | العناوين الفرعية',
    summary: 'Headings and clause titles are for convenience of reference only without substantive legal effect.',
    category: 'legal',
  },
  {
    id: 17,
    numEn: 'Seventeenth',
    numAr: 'السابع عشر',
    titleEn: 'Seventeenth Article | Contract Counterparts',
    titleAr: 'البند السابع عشر | عدد النسخ',
    summary: 'Execution of identical original bilingual counterparts held by first party seller and second party buyer.',
    category: 'core',
  },
];

import { getContractTemplateEn, getContractTemplateAr, ContractItem } from './contractTemplate';

export function getDefaultArticleClauses(articleId: number, isCash = false, unitNo = 'GA11-102'): { en: string; ar: string; subArticlesEn: string[]; subArticlesAr: string[] } {
  const enItems = getContractTemplateEn(isCash, unitNo);
  const arItems = getContractTemplateAr(isCash, unitNo);

  const extractForArticle = (items: ContractItem[]) => {
    let currentArtId = 0;
    const subArticles: string[] = [];
    for (const it of items) {
      if (it.t === 'article') {
        currentArtId++;
        if (currentArtId > articleId) break;
      } else if (currentArtId === articleId && it.t === 'p' && it.x) {
        subArticles.push(it.x.trim());
      }
    }
    return subArticles;
  };

  const subArticlesEn = extractForArticle(enItems);
  const subArticlesAr = extractForArticle(arItems);

  return {
    en: subArticlesEn.join('\n\n'),
    ar: subArticlesAr.join('\n\n'),
    subArticlesEn,
    subArticlesAr,
  };
}

import { CONTRACT_EN, CONTRACT_AR, ContractItem } from './contractTemplate';

export interface SubClauseItem {
  number: string;
  en: string;
  ar: string;
}

export function extractStandardArticleData(articleId: number): {
  enFull: string;
  arFull: string;
  subClauses: SubClauseItem[];
} {
  function segment(items: ContractItem[]) {
    const segs: Array<{ id: number; title: string; items: ContractItem[] }> = [];
    let cur: { id: number; title: string; items: ContractItem[] } = { id: 0, title: '', items: [] };
    let artCount = 0;
    for (const it of items) {
      if (it.t === 'article') {
        artCount++;
        segs.push(cur);
        cur = { id: artCount, title: it.x, items: [] };
      } else {
        cur.items.push(it);
      }
    }
    segs.push(cur);
    return segs;
  }

  const enSegs = segment(CONTRACT_EN);
  const arSegs = segment(CONTRACT_AR);

  const eSeg = enSegs[articleId];
  const aSeg = arSegs[articleId];

  const enItems = eSeg ? eSeg.items : [];
  const arItems = aSeg ? aSeg.items : [];

  const enFull = enItems.map((i) => i.x).join('\n\n');
  const arFull = arItems.map((i) => i.x).join('\n\n');

  const subClauses: SubClauseItem[] = [];
  const maxLen = Math.max(enItems.length, arItems.length);
  for (let idx = 0; idx < maxLen; idx++) {
    const eText = enItems[idx]?.x || '';
    const aText = arItems[idx]?.x || '';
    const m = eText.match(/^(\d+\.\d+)/) || aText.match(/^(\d+\.\d+)/);
    const num = m ? m[1] : `${articleId}.${idx + 1}`;
    subClauses.push({
      number: num,
      en: eText,
      ar: aText,
    });
  }

  return { enFull, arFull, subClauses };
}
