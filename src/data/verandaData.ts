import inventoryRaw from './verandaInventory.json';

export type CurrencyCode = 'EGP' | 'USD' | 'EUR' | 'GBP';

export const FX_RATES: Record<CurrencyCode, { symbol: string; perEGP: number; label: string }> = {
  EGP: { symbol: 'EGP', perEGP: 1, label: 'Egyptian Pound' },
  USD: { symbol: 'USD', perEGP: 1 / 50.25, label: 'US Dollar (CIB Buy 50.25)' },
  EUR: { symbol: 'EUR', perEGP: 1 / 54.4, label: 'Euro' },
  GBP: { symbol: 'GBP', perEGP: 1 / 63.8, label: 'British Pound' },
};

export function formatMoney(amountEGP: number, currency: CurrencyCode): string {
  const rate = FX_RATES[currency];
  return `${rate.symbol} ${Math.round(amountEGP * rate.perEGP).toLocaleString('en-US')}`;
}

export function formatCompactMoney(amountEGP: number, currency: CurrencyCode): string {
  const rate = FX_RATES[currency];
  const val = amountEGP * rate.perEGP;
  if (val >= 1_000_000_000) return `${rate.symbol} ${(val / 1_000_000_000).toFixed(2)}B`;
  if (val >= 1_000_000) return `${rate.symbol} ${(val / 1_000_000).toFixed(2)}M`;
  return `${rate.symbol} ${Math.round(val).toLocaleString('en-US')}`;
}

export type UnitStatus = 'Available' | 'Hold' | 'Sold';

export interface VerandaUnit {
  unitNo: string;
  court: string;
  model: string;
  building: string;
  floor: string;
  unitType: string;
  description: string;
  buaSqm: number;
  gardenSqm: number;
  roofSqm: number;
  unitPriceEGP: number;
  finalPriceEGP: number;
  downPaymentPct: number;
  paymentTerms: string;
  deliveryDate: string;
  status: UnitStatus;
  rawStatus: string;
  floorPlanImg: string;
  heldBy?: string;
}

interface RawRow {
  [key: string]: string | number | undefined;
}

function parseNum(v: unknown): number {
  const n = Number(String(v ?? '0').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function pickVerandaFloorPlan(model: string, floor: string): string {
  const m = (model || '').toLowerCase();
  const f = (floor || '').toLowerCase();
  if (m.includes('isabella')) {
    if (f.includes('g')) return '/assets/plans/isabella/Isabella_Ground_Floor_Plan.png';
    if (f.includes('2') || f.includes('roof')) return '/assets/plans/isabella/Isabella_Second_Floor_Plan.png';
    return '/assets/plans/isabella/Isabella_First_Floor_Plan.png';
  }
  if (m.includes('daniela')) {
    if (f.includes('g')) return '/assets/plans/daniela/Daniela_Ground_Floor_Plan.png';
    if (f.includes('2')) return '/assets/plans/daniela/Daniela_Second_Floor_Plan.png';
    return '/assets/plans/daniela/Daniela_First_Floor_Plan.png';
  }
  if (f.includes('g')) return '/assets/plans/alexandra/Alexandra_Ground_Floor_Plan_Redesigned.png';
  if (f.includes('2')) return '/assets/plans/alexandra/Alexandra_Second_Floor_Plan_Redesigned.png';
  return '/assets/plans/alexandra/Alexandra_First_Floor_Plan_Redesigned.png';
}

function loadVerandaUnits(): VerandaUnit[] {
  const rows = ((inventoryRaw as { rows?: RawRow[] }).rows || []) as RawRow[];
  const list: VerandaUnit[] = [];
  for (const r of rows) {
    const unitNo = String(r['Unit No.'] || '').trim();
    if (!unitNo) continue;
    const unitPrice = parseNum(r['Unit Price']);
    const finalPrice = parseNum(r['Final Price']) || unitPrice;
    if (finalPrice <= 0) continue;
    const rawSt = String(r['Status'] || 'Available').trim();
    const low = rawSt.toLowerCase();
    const status: UnitStatus =
      low.includes('avail') || low.includes('release') || low === ''
        ? 'Available'
        : low.includes('hold') || low.includes('reserv')
        ? 'Hold'
        : 'Sold';
    const model = String(r['Model'] || 'Alexandra').trim();
    const floor = String(r['Floor'] || 'G').trim();
    list.push({
      unitNo,
      court: String(r['Court'] || 'Court D').trim(),
      model,
      building: String(r['Building'] || unitNo.split('-')[0]).trim(),
      floor: floor === 'G' ? 'Ground' : floor === '1' ? '1st Floor' : floor === '2' ? '2nd Floor' : floor,
      unitType: String(r['Unit Type'] || 'Type A').trim(),
      description: String(r['Description'] || 'Lagoon View Residence').trim(),
      buaSqm: parseNum(r['Gross BUA']) || 73,
      gardenSqm: parseNum(r['Garden Area']),
      roofSqm: parseNum(r['Roof Area']),
      unitPriceEGP: unitPrice || finalPrice,
      finalPriceEGP: finalPrice,
      downPaymentPct: parseNum(r['Down Payment']) || 15,
      paymentTerms: String(r['Payment Terms'] || '6 Years Quarterly').trim(),
      deliveryDate: String(r['Delivery Date'] || 'Dec 2027').trim(),
      status,
      rawStatus: rawSt,
      floorPlanImg: pickVerandaFloorPlan(model, floor),
    });
  }
  // Sort Available first so sales advisors immediately see ready-to-sell inventory
  return list.sort((a, b) => {
    const rank = (s: UnitStatus) => (s === 'Available' ? 0 : s === 'Hold' ? 1 : 2);
    return rank(a.status) - rank(b.status);
  });
}

export const INITIAL_VERANDA_UNITS: VerandaUnit[] = loadVerandaUnits();

export interface VerandaMilestone {
  step: number;
  label: string;
  dueDate: string;
  percent: number;
  amountEGP: number;
  isDelivery?: boolean;
}

export function buildVerandaSchedule(
  unitPriceEGP: number,
  options: { mode: 'installments' | 'cash'; dpPct: number; years: number; discountPct: number }
): {
  finalPriceEGP: number;
  discountEGP: number;
  maintenanceEGP: number;
  milestones: VerandaMilestone[];
} {
  const discountEGP = Math.round(unitPriceEGP * (options.discountPct / 100));
  const finalPriceEGP = Math.max(0, unitPriceEGP - discountEGP);
  const maintenanceEGP = Math.round(unitPriceEGP * 0.1);

  if (options.mode === 'cash') {
    return {
      finalPriceEGP,
      discountEGP,
      maintenanceEGP,
      milestones: [
        { step: 1, label: 'Full Cash Settlement (Contract Signing)', dueDate: 'Immediate', percent: 100, amountEGP: finalPriceEGP },
      ],
    };
  }

  const dp = Math.min(50, Math.max(10, options.dpPct));
  const quarters = Math.max(4, options.years * 4);
  const dpAmt = Math.round(finalPriceEGP * (dp / 100));
  const remaining = Math.max(0, finalPriceEGP - dpAmt);
  const perQtr = Math.round(remaining / quarters);
  const perQtrPct = Number(((100 - dp) / quarters).toFixed(2));

  const milestones: VerandaMilestone[] = [
    { step: 1, label: `Contract Down Payment (${dp}%)`, dueDate: 'On Signing', percent: dp, amountEGP: dpAmt },
  ];

  const base = new Date(2027, 2, 15);
  let running = dpAmt;
  for (let q = 1; q <= quarters; q++) {
    const dt = new Date(base.getFullYear(), base.getMonth() + (q - 1) * 3, 15);
    const labelDate = dt.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
    const amt = q === quarters ? Math.max(0, finalPriceEGP - running) : perQtr;
    running += amt;
    milestones.push({
      step: q + 1,
      label: q === 8 ? `Quarterly Instalment #${q} · Target Handover` : `Quarterly Instalment #${q}`,
      dueDate: labelDate,
      percent: perQtrPct,
      amountEGP: amt,
      isDelivery: q === 8,
    });
  }

  return { finalPriceEGP, discountEGP, maintenanceEGP, milestones };
}

export const VERANDA_MASTERPLANS = [
  {
    id: 'overall',
    label: 'Resort Master Plan (01–29)',
    subtitle: 'Full-Resolution Veranda Resort Master Plan · Complete 29-Point Architectural Location Key (4.1 MB PNG)',
    src: '/assets/plans/masterplan/Veranda_Overall_Master_Plan.png',
    pdf: '/assets/plans/masterplan/Veranda_Overall_Master_Plan.pdf',
  },
  {
    id: 'courtD',
    label: 'Court D Enclave',
    subtitle: 'Alexandra DA01–DA12, Isabella DI01 & cascading swimming lagoons (High-Res PNG)',
    src: '/assets/plans/masterplan/Veranda_Court_D_Master_Plan.png',
    pdf: '/assets/plans/masterplan/Veranda_Court_D_Master_Plan.pdf',
  },
  {
    id: 'courtE',
    label: 'Court E Enclave',
    subtitle: 'Alexandra EA01–EA12, Daniela ED01, Isabella EI02 & botanical gardens (High-Res PNG)',
    src: '/assets/plans/masterplan/Veranda_Court_E_Master_Plan.png',
    pdf: '/assets/plans/masterplan/Veranda_Court_E_Master_Plan.pdf',
  },
  {
    id: 'courtF',
    label: 'Court F & Clubhouse',
    subtitle: 'Alexandra FA01–FA08, Central Clubhouse, Main Pool & Croquet Lawn (High-Res PNG)',
    src: '/assets/plans/masterplan/Veranda_Court_F_Master_Plan.png',
    pdf: '/assets/plans/masterplan/Veranda_Court_F_Master_Plan.pdf',
  },
  {
    id: 'courtG',
    label: 'Court G & Sophia Villas',
    subtitle: 'Alexandra GA01–GA16 & Standalone Sophia Coastal Villas (High-Res PNG)',
    src: '/assets/plans/masterplan/Veranda_Court_G_Master_Plan.png',
    pdf: '/assets/plans/masterplan/Veranda_Court_G_Master_Plan.pdf',
  },
  {
    id: 'zoneG',
    label: 'Zone G Detail',
    subtitle: 'Zone G Architectural Master Plan & Landscaping (High-Res PNG)',
    src: '/assets/plans/masterplan/Veranda_Zone_G_Master_Plan.png',
    pdf: '/assets/plans/masterplan/Veranda_Zone_G_Master_Plan.pdf',
  },
  {
    id: 'location',
    label: 'Sahl Hasheesh Map',
    subtitle: 'Sahl Hasheesh Bay Location & Red Sea Riviera Connectivity',
    src: '/assets/plans/masterplan/Veranda_Location_Map.jpg',
    pdf: '/assets/plans/masterplan/Veranda_Overall_Master_Plan.pdf',
  },
];

export const VERANDA_LOCATION_KEY = [
  '01 Club House', '02 Health Spa', '03 Botanical Garden', '04 Main Pool', '05 Pool Bar',
  '06 Pool Surround', '07 Reflection Pool', '08 Swimming Lagoons', '09 Palm Lagoons',
  '10 Daniela', '11 Shaded Terrace', '12 Entrance', '13 Retail Shops', '14 Clock Tower',
  '15 Gate 1', '16 Gate 2', '17 Sports Courts', '18 Kids Playgrounds', '19 EV Station',
  '20 Parking', '21 Visitors Parking', '22 Sophia Villas', '23 Isabella', '24 Alexandra',
  '25 Julietta', '26 Croquet Lawn', '27 Service Buildings', '28 Restaurant', '29 Admin Office',
];

export const VERANDA_GALLERY = [
  { id: 'g-bay', title: 'Sahl Hasheesh Crescent Bay Panorama', category: 'Aerials & Sea', src: '/assets/sahl-hasheesh-bay.jpg' },
  { id: 'g-a1', title: 'Veranda Resort Master Aerial I', category: 'Aerials & Sea', src: '/assets/aistudio/VERANDA_002_AERIAL.jpg' },
  { id: 'g-a2', title: 'Veranda Resort Master Aerial II', category: 'Aerials & Sea', src: '/assets/aistudio/VERANDA_003_AERIAL.jpg' },
  { id: 'g-a3', title: 'Veranda Lagoon & Courts Aerial III', category: 'Aerials & Sea', src: '/assets/aistudio/VERANDA_005_AERIAL.jpg' },
  { id: 'g-s1', title: 'Red Sea Coastline & Landscape I', category: 'Aerials & Sea', src: '/assets/aistudio/VERANDA_006_SEA_LANDSCAPE.jpg' },
  { id: 'g-s2', title: 'Red Sea Coastline & Landscape II', category: 'Aerials & Sea', src: '/assets/aistudio/VERANDA_007_SEA_LANDSCAPE.jpg' },
  { id: 'g-s3', title: 'Coastal Horizon & Promenade III', category: 'Aerials & Sea', src: '/assets/aistudio/VERANDA_008_SEA_LANDSCAPE_cca29f27.jpg' },
  { id: 'g-s4', title: 'Sahl Hasheesh Seafront Gardens IV', category: 'Aerials & Sea', src: '/assets/aistudio/VERANDA_009_SEA_LANDSCAPE_5ac0561a.jpg' },
  { id: 'g-s5', title: 'Red Sea Views from Veranda V', category: 'Aerials & Sea', src: '/assets/aistudio/VERANDA_010_SEA_LANDSCAPE_720de2d2.jpg' },
  { id: 'g-s6', title: 'Resort Coastal Pathway VI', category: 'Aerials & Sea', src: '/assets/aistudio/VERANDA_011_SEA_LANDSCAPE_d75ec772.jpg' },
  { id: 'g-s7', title: 'Sunset Bay Perspective VII', category: 'Aerials & Sea', src: '/assets/aistudio/VERANDA_012_SEA_LANDSCAPE_ac726551.jpg' },
  { id: 'g-d1', title: 'Drone Progress — Veranda 2025', category: 'Aerials & Sea', src: '/assets/presentation/drone_2025_1.jpg' },
  { id: 'g-d2', title: 'Drone Progress — Veranda 2026 I', category: 'Aerials & Sea', src: '/assets/presentation/drone_2026_1.jpg' },
  { id: 'g-d3', title: 'Drone Progress — Veranda 2026 II', category: 'Aerials & Sea', src: '/assets/presentation/drone_2026_2.jpg' },
  { id: 'g-p0', title: 'Aerial Turquoise Lagoons', category: 'Pools & Lagoons', src: '/assets/resale/aerial-lagoons.jpg' },
  { id: 'g-p1', title: 'Signature Resort Pool I', category: 'Pools & Lagoons', src: '/assets/aistudio/VERANDA_022_POOL_a1a10a15.jpg' },
  { id: 'g-p2', title: 'Courtyard Infinity Pool II', category: 'Pools & Lagoons', src: '/assets/aistudio/VERANDA_024_POOL_de3a86a3.jpg' },
  { id: 'g-p3', title: 'Palm-Lined Pool Deck III', category: 'Pools & Lagoons', src: '/assets/aistudio/VERANDA_025_POOL_390d76fa.jpg' },
  { id: 'g-p4', title: 'Resort Swimming Lagoon IV', category: 'Pools & Lagoons', src: '/assets/aistudio/VERANDA_026_POOL_eedee941.jpg' },
  { id: 'g-p5', title: 'Private Court Poolside V', category: 'Pools & Lagoons', src: '/assets/aistudio/VERANDA_027_POOL_99c464a2.jpg' },
  { id: 'g-p6', title: 'Poolside Residences Facade', category: 'Pools & Lagoons', src: '/assets/resale/resort-pool-facade.jpg' },
  { id: 'g-p7', title: 'Balcony Pool Panorama', category: 'Pools & Lagoons', src: '/assets/resale/balcony-pool-view.jpg' },
  { id: 'g-ar1', title: 'Veranda Signature Architecture', category: 'Architecture', src: '/assets/aistudio/VERANDA_014_ARCHITECTURE_1a7599b9.jpg' },
  { id: 'g-ar2', title: 'Bougainvillea Pergola Walkways', category: 'Architecture', src: '/assets/resale/bougainvillea-pergola.jpg' },
  { id: 'g-ar3', title: 'Evening Resort Illumination', category: 'Architecture', src: '/assets/resale/evening-architecture.jpg' },
  { id: 'g-ar4', title: 'Veranda Arrival Plaza', category: 'Architecture', src: '/assets/presentation/veranda_arrival.jpg' },
  { id: 'g-ph1', title: 'Phase 1 Completed Gardens I', category: 'Resort Life', src: '/assets/aistudio/_AAA--5_cb2131f9.jpg' },
  { id: 'g-ph2', title: 'Phase 1 Completed Gardens II', category: 'Resort Life', src: '/assets/aistudio/_AAA--9_c2293727.jpg' },
  { id: 'g-ph3', title: 'Courtyard Terraces III', category: 'Resort Life', src: '/assets/aistudio/_AAA--10_b8bd6410.jpg' },
  { id: 'g-ph4', title: 'Landscaped Promenade IV', category: 'Resort Life', src: '/assets/aistudio/_AAA--11_3b2d7612.jpg' },
  { id: 'g-ph5', title: 'Mediterranean Arches V', category: 'Resort Life', src: '/assets/aistudio/_AAA--14_7d032ce8.jpg' },
  { id: 'g-ph6', title: 'Resort Pathway & Palms VI', category: 'Resort Life', src: '/assets/aistudio/_AAA-0040_0de91104.jpg' },
  { id: 'g-ph7', title: 'Clock Tower & Lagoon View VII', category: 'Resort Life', src: '/assets/aistudio/_AAA-0042_38357d24.jpg' },
  { id: 'g-ph8', title: 'Veranda Residential Courts VIII', category: 'Resort Life', src: '/assets/aistudio/_AAA-0066_c48c3aed.jpg' },
  { id: 'g-ph9', title: 'Pool Lounge & Cabanas IX', category: 'Resort Life', src: '/assets/aistudio/_AAA-0081_d12979b2.jpg' },
  { id: 'g-ph10', title: 'Sunlit Courtyard Facade X', category: 'Resort Life', src: '/assets/aistudio/_AAA-0082_b27b50b6.jpg' },
  { id: 'g-ph11', title: 'Botanical Walkway XI', category: 'Resort Life', src: '/assets/aistudio/_AAA-0099_6b0898bd.jpg' },
  { id: 'g-ph12', title: 'Veranda Twilight Pool XII', category: 'Resort Life', src: '/assets/aistudio/_AAA-4999_1a8e93d1.jpg' },
  { id: 'g-ph13', title: 'Resort Clubhouse Terrace XIII', category: 'Resort Life', src: '/assets/aistudio/_AAA-5003_5d11fdc8.jpg' },
  { id: 'g-ph14', title: 'Elevated Garden Suite XIV', category: 'Resort Life', src: '/assets/aistudio/_AAA-5010_dc07aac6.jpg' },
  { id: 'g-ph15', title: 'Lagoon Bridge & Greenery XV', category: 'Resort Life', src: '/assets/aistudio/_AAA-5018_5e450af0.jpg' },
  { id: 'g-ph16', title: 'Sahl Hasheesh Resort Living XVI', category: 'Resort Life', src: '/assets/aistudio/_AAA-5077_9b8eea92.jpg' },
  { id: 'g-ph17', title: 'Poolside Pergola Shade XVII', category: 'Resort Life', src: '/assets/aistudio/_AAA-5079_fcd0d084.jpg' },
  { id: 'g-ph18', title: 'Mediterranean Courtyard XVIII', category: 'Resort Life', src: '/assets/aistudio/_AAA-5172_3cb9d697.jpg' },
  { id: 'g-ph19', title: 'Private Residence Balcony XIX', category: 'Resort Life', src: '/assets/aistudio/_AAA-5186_b1b280b6.jpg' },
  { id: 'g-ph20', title: 'Resort Evening Ambiance XX', category: 'Resort Life', src: '/assets/aistudio/_AAA-5250_a72d651c.jpg' },
];

export const VERANDA_FLOORPLANS = [
  { id: 'al-g', model: 'Alexandra', level: 'Ground Floor', title: 'Alexandra Ground Floor (Type A · 2BR Garden · 125 m²)', src: '/assets/plans/alexandra/Alexandra_Ground_Floor_Plan_Redesigned.png', pdf: '/assets/plans/alexandra/Alexandra_Ground_Floor_Plan_Redesigned.pdf' },
  { id: 'al-1', model: 'Alexandra', level: '1st Floor', title: 'Alexandra First Floor (Studio Type C 54 m² & 1BR Type B 73 m²)', src: '/assets/plans/alexandra/Alexandra_First_Floor_Plan_Redesigned.png', pdf: '/assets/plans/alexandra/Alexandra_First_Floor_Plan_Redesigned.pdf' },
  { id: 'al-2', model: 'Alexandra', level: '2nd Floor', title: 'Alexandra Second Floor (Penthouse Type D · 81 m²)', src: '/assets/plans/alexandra/Alexandra_Second_Floor_Plan_Redesigned.png', pdf: '/assets/plans/alexandra/Alexandra_Second_Floor_Plan_Redesigned.pdf' },
  { id: 'al-r', model: 'Alexandra', level: 'Roof Terrace', title: 'Alexandra Roof Floor Plan (Private Penthouse Roof Terrace)', src: '/assets/plans/alexandra/Alexandra_Roof_Floor_Plan_Redesigned.png', pdf: '/assets/plans/alexandra/Alexandra_Roof_Floor_Plan_Redesigned.pdf' },
  { id: 'is-g', model: 'Isabella', level: 'Ground Floor', title: 'Isabella Ground Floor (2BR Garden & Private Pool · 112 m²)', src: '/assets/plans/isabella/Isabella_Ground_Floor_Plan.png', pdf: '/assets/plans/isabella/Isabella_Ground_Floor_Plan.pdf' },
  { id: 'is-1', model: 'Isabella', level: '1st Floor', title: 'Isabella First Floor (2BR Pool View · 112 m²)', src: '/assets/plans/isabella/Isabella_First_Floor_Plan.png', pdf: '/assets/plans/isabella/Isabella_First_Floor_Plan.pdf' },
  { id: 'is-2', model: 'Isabella', level: '2nd Floor', title: 'Isabella Second Floor (Penthouse Suites)', src: '/assets/plans/isabella/Isabella_Second_Floor_Plan.png', pdf: '/assets/plans/isabella/Isabella_Second_Floor_Plan.pdf' },
  { id: 'is-r', model: 'Isabella', level: 'Roof Terrace', title: 'Isabella Roof Floor Plan (Private Rooftop Terrace)', src: '/assets/plans/isabella/Isabella_Roof_Floor_Plan.png', pdf: '/assets/plans/isabella/Isabella_Roof_Floor_Plan.pdf' },
  { id: 'da-g', model: 'Daniela', level: 'Ground Floor', title: 'Daniela Ground Floor (1BR & Studio Garden · ED01)', src: '/assets/plans/daniela/Daniela_Ground_Floor_Plan.png', pdf: '/assets/plans/daniela/Daniela_Ground_Floor_Plan.pdf' },
  { id: 'da-1', model: 'Daniela', level: '1st Floor', title: 'Daniela First Floor (Pool & Courtyard Residences)', src: '/assets/plans/daniela/Daniela_First_Floor_Plan.png', pdf: '/assets/plans/daniela/Daniela_First_Floor_Plan.pdf' },
  { id: 'da-2', model: 'Daniela', level: '2nd Floor', title: 'Daniela Second Floor (Elevated Penthouse Level)', src: '/assets/plans/daniela/Daniela_Second_Floor_Plan.png', pdf: '/assets/plans/daniela/Daniela_Second_Floor_Plan.pdf' },
  { id: 'da-r', model: 'Daniela', level: 'Roof Terrace', title: 'Daniela Roof Floor Plan (Private Rooftop Terrace)', src: '/assets/plans/daniela/Daniela_Roof_Floor_Plan.png', pdf: '/assets/plans/daniela/Daniela_Roof_Floor_Plan.pdf' },
];

export const VERANDA_SPECS = {
  apartments: {
    labelEn: 'Veranda Apartments & Penthouses — Turnkey Finishing Specifications',
    labelAr: 'مواصفات التشطيب — شقق وبنتهاوس فيراندا سهل حشيش',
    sections: [
      {
        titleEn: '1. Rooms & Living Area',
        titleAr: '١. الغرف والمعيشة',
        items: [
          { en: 'Walls finished with premium washable plastic paint.', ar: 'تشطيب الجدران بدهانات بلاستيك عالية الجودة.' },
          { en: 'Floors finished with first-grade ceramic / porcelain tiles.', ar: 'تشطيب الأرضيات ببلاط سيراميك درجة أولى.' },
          { en: 'Complete electrical wiring, conduits, outlets, and concealed A/C copper provisions.', ar: 'تنفيذ جميع الأعمال الكهربائية وتمديدات التكييف المدفونة.' },
        ],
      },
      {
        titleEn: '2. Kitchen & Bathrooms',
        titleAr: '٢. المطبخ والحمامات',
        items: [
          { en: 'Full plumbing outlets with control valves and first-grade sanitary fixtures.', ar: 'تأسيس السباكة بالكامل وتوريد وتركيب الأدوات الصحية درجة أولى.' },
          { en: 'Fixed tempered glass (Securit) shower enclosure and natural marble vanity countertop.', ar: 'كابينة دش زجاج سيكوريت وسطح رخامي للكونتر.' },
        ],
      },
      {
        titleEn: '3. Private Rooftop Terrace (Penthouses)',
        titleAr: '٣. السطح الخاص (البنتهاوس)',
        items: [
          { en: 'Ceramic outdoor flooring, shaded timber pergola, built-in BBQ grill, basin plumbing & lighting outlets.', ar: 'أرضيات سيراميك وبرجولة خشبية وشواية مبنية وتأسيس حوض ومخارج كهرباء.' },
        ],
      },
    ],
  },
  villas: {
    labelEn: 'Sophia Standalone Coastal Villas — Turnkey Finishing Specifications',
    labelAr: 'مواصفات تشطيب فيلات صوفيا المستقلة — فيراندا سهل حشيش',
    sections: [
      {
        titleEn: '1. Living, Bedrooms & Climate Control',
        titleAr: '١. المعيشة والغرف والتكييف',
        items: [
          { en: 'Natural marble flooring in reception & kitchen; HDF wood flooring in all bedrooms.', ar: 'أرضيات رخام طبيعي في الاستقبال والمطبخ و HDF في غرف النوم.' },
          { en: 'Full supply & installation of split A/C units sized for all rooms and living salons.', ar: 'توريد وتركيب أجهزة التكييف بالكامل بقدرات مناسبة لجميع الغرف.' },
        ],
      },
      {
        titleEn: '2. Fitted Kitchen, Bathrooms & Roof',
        titleAr: '٢. المطبخ والحمامات والسطح',
        items: [
          { en: 'Complete fitted kitchen cabinetry with marble countertop and full hardware.', ar: 'توريد وتركيب خزائن المطبخ بالكامل مع سطح رخامي.' },
          { en: 'Private rooftop terrace with timber pergola, built-in grill, water supply & power.', ar: 'سطح خاص ببرجولة خشبية وشواية مبنية وتغذية مياه وكهرباء.' },
        ],
      },
    ],
  },
};

export const VERANDA_UNITPLANS = [
  // ALEXANDRA (8 Unit Plans)
  { id: 'u-al-al', model: 'Alexandra', badge: 'Type A · Left', src: '/assets/plans/alexandra/Alexandra_Unit_Type_A_Left.png', pdf: '/assets/plans/alexandra/Alexandra_Unit_Type_A_Left.pdf' },
  { id: 'u-al-ar', model: 'Alexandra', badge: 'Type A · Right', src: '/assets/plans/alexandra/Alexandra_Unit_Type_A_Right.png', pdf: '/assets/plans/alexandra/Alexandra_Unit_Type_A_Right.pdf' },
  { id: 'u-al-bl', model: 'Alexandra', badge: 'Type B · Left', src: '/assets/plans/alexandra/Alexandra_Unit_Type_B_Left.png', pdf: '/assets/plans/alexandra/Alexandra_Unit_Type_B_Left.pdf' },
  { id: 'u-al-br', model: 'Alexandra', badge: 'Type B · Right', src: '/assets/plans/alexandra/Alexandra_Unit_Type_B_Right.png', pdf: '/assets/plans/alexandra/Alexandra_Unit_Type_B_Right.pdf' },
  { id: 'u-al-cl', model: 'Alexandra', badge: 'Type C · Left', src: '/assets/plans/alexandra/Alexandra_Unit_Type_C_Left.png', pdf: '/assets/plans/alexandra/Alexandra_Unit_Type_C_Left.pdf' },
  { id: 'u-al-cr', model: 'Alexandra', badge: 'Type C · Right', src: '/assets/plans/alexandra/Alexandra_Unit_Type_C_Right.png', pdf: '/assets/plans/alexandra/Alexandra_Unit_Type_C_Right.pdf' },
  { id: 'u-al-dl', model: 'Alexandra', badge: 'Type D · Left', src: '/assets/plans/alexandra/Alexandra_Unit_Type_D_Left.png', pdf: '/assets/plans/alexandra/Alexandra_Unit_Type_D_Left.pdf' },
  { id: 'u-al-dr', model: 'Alexandra', badge: 'Type D · Right', src: '/assets/plans/alexandra/Alexandra_Unit_Type_D_Right.png', pdf: '/assets/plans/alexandra/Alexandra_Unit_Type_D_Right.pdf' },
  // ISABELLA (12 Unit Plans)
  { id: 'u-is-1a', model: 'Isabella', badge: 'I1 · 001 / 005 / 009', src: '/assets/plans/isabella/Isabella_Unit_Type_I1_001_005_009.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I1_001_005_009.pdf' },
  { id: 'u-is-1b', model: 'Isabella', badge: 'I1 · 002 / 006 / 010', src: '/assets/plans/isabella/Isabella_Unit_Type_I1_002_006_010.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I1_002_006_010.pdf' },
  { id: 'u-is-1c', model: 'Isabella', badge: 'I1 · 003 / 007', src: '/assets/plans/isabella/Isabella_Unit_Type_I1_003_007.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I1_003_007.pdf' },
  { id: 'u-is-1d', model: 'Isabella', badge: 'I1 · 004 / 008', src: '/assets/plans/isabella/Isabella_Unit_Type_I1_004_008.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I1_004_008.pdf' },
  { id: 'u-is-2a', model: 'Isabella', badge: 'I2 · 101 / 105 / 109', src: '/assets/plans/isabella/Isabella_Unit_Type_I2_101_105_109.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I2_101_105_109.pdf' },
  { id: 'u-is-2b', model: 'Isabella', badge: 'I2 · 102 / 106 / 110', src: '/assets/plans/isabella/Isabella_Unit_Type_I2_102_106_110.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I2_102_106_110.pdf' },
  { id: 'u-is-2c', model: 'Isabella', badge: 'I2 · 103 / 107', src: '/assets/plans/isabella/Isabella_Unit_Type_I2_103_107.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I2_103_107.pdf' },
  { id: 'u-is-2d', model: 'Isabella', badge: 'I2 · 104 / 108', src: '/assets/plans/isabella/Isabella_Unit_Type_I2_104_108.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I2_104_108.pdf' },
  { id: 'u-is-3a', model: 'Isabella', badge: 'I3 · 201 / 205 / 209', src: '/assets/plans/isabella/Isabella_Unit_Type_I3_201_205_209.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I3_201_205_209.pdf' },
  { id: 'u-is-3b', model: 'Isabella', badge: 'I3 · 202 / 206 / 210', src: '/assets/plans/isabella/Isabella_Unit_Type_I3_202_206_210.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I3_202_206_210.pdf' },
  { id: 'u-is-3c', model: 'Isabella', badge: 'I3 · 203 / 207', src: '/assets/plans/isabella/Isabella_Unit_Type_I3_203_207.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I3_203_207.pdf' },
  { id: 'u-is-3d', model: 'Isabella', badge: 'I3 · 204 / 208', src: '/assets/plans/isabella/Isabella_Unit_Type_I3_204_208.png', pdf: '/assets/plans/isabella/Isabella_Unit_Type_I3_204_208.pdf' },
  // DANIELA (10 Unit Plans)
  { id: 'u-da-e1l', model: 'Daniela', badge: 'Type E1 · Left', src: '/assets/plans/daniela/Daniela_Unit_Type_E1_Left.png', pdf: '/assets/plans/daniela/Daniela_Unit_Type_E1_Left.pdf' },
  { id: 'u-da-e1r', model: 'Daniela', badge: 'Type E1 · Right', src: '/assets/plans/daniela/Daniela_Unit_Type_E1_Right.png', pdf: '/assets/plans/daniela/Daniela_Unit_Type_E1_Right.pdf' },
  { id: 'u-da-e2l', model: 'Daniela', badge: 'Type E2 · Left', src: '/assets/plans/daniela/Daniela_Unit_Type_E2_Left.png', pdf: '/assets/plans/daniela/Daniela_Unit_Type_E2_Left.pdf' },
  { id: 'u-da-e2r', model: 'Daniela', badge: 'Type E2 · Right', src: '/assets/plans/daniela/Daniela_Unit_Type_E2_Right.png', pdf: '/assets/plans/daniela/Daniela_Unit_Type_E2_Right.pdf' },
  { id: 'u-da-e3l', model: 'Daniela', badge: 'Type E3 · Left', src: '/assets/plans/daniela/Daniela_Unit_Type_E3_Left.png', pdf: '/assets/plans/daniela/Daniela_Unit_Type_E3_Left.pdf' },
  { id: 'u-da-e3r', model: 'Daniela', badge: 'Type E3 · Right', src: '/assets/plans/daniela/Daniela_Unit_Type_E3_Right.png', pdf: '/assets/plans/daniela/Daniela_Unit_Type_E3_Right.pdf' },
  { id: 'u-da-f1l', model: 'Daniela', badge: 'Type F1 · Left', src: '/assets/plans/daniela/Daniela_Unit_Type_F1_Left.png', pdf: '/assets/plans/daniela/Daniela_Unit_Type_F1_Left.pdf' },
  { id: 'u-da-f1r', model: 'Daniela', badge: 'Type F1 · Right', src: '/assets/plans/daniela/Daniela_Unit_Type_F1_Right.png', pdf: '/assets/plans/daniela/Daniela_Unit_Type_F1_Right.pdf' },
  { id: 'u-da-f2l', model: 'Daniela', badge: 'Type F2 · Left', src: '/assets/plans/daniela/Daniela_Unit_Type_F2_Left.png', pdf: '/assets/plans/daniela/Daniela_Unit_Type_F2_Left.pdf' },
  { id: 'u-da-f2r', model: 'Daniela', badge: 'Type F2 · Right', src: '/assets/plans/daniela/Daniela_Unit_Type_F2_Right.png', pdf: '/assets/plans/daniela/Daniela_Unit_Type_F2_Right.pdf' },
];
