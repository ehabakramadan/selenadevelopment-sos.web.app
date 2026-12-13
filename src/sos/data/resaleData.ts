import {
  CurrencyCode,
  CurrencyRate,
  FloorPlanSpec,
  InstallmentFrequency,
  MasterplanMarkerSpec,
  MastersheetUnitMatch,
  PaymentItem,
  PaymentPlanConfig,
  RoomSpec,
  UnitDetails,
} from '../types/proposal';
import { getInstallmentFrequencyMeta } from '../utils/formatters';

export const CIB_FX_CONVERTER_URL = 'https://www.cibeg.com/en/currency-converter';

export const CURRENCY_RATES: Record<CurrencyCode, CurrencyRate> = {
  EGP: {
    code: 'EGP',
    symbol: 'EGP',
    name: 'Egyptian Pound',
    buyRateEGP: 1,
    rateFromEGP: 1,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar (CIB Buy Rate)',
    buyRateEGP: 53.42,
    rateFromEGP: 1 / 53.42,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro (CIB Buy Rate)',
    buyRateEGP: 59.1199,
    rateFromEGP: 1 / 59.1199,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound (CIB Buy Rate)',
    buyRateEGP: 70.7868,
    rateFromEGP: 1 / 70.7868,
  },
};

const MONTHS_SHORT_FX = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatFxRateDate(dateInput?: string | Date): string {
  const dt = dateInput ? new Date(dateInput) : new Date();
  const valid = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const day = String(valid.getDate()).padStart(2, '0');
  const mon = MONTHS_SHORT_FX[valid.getMonth()] || 'Nov';
  const yr = valid.getFullYear();
  return `${day} ${mon} ${yr}`;
}

let cibFxRateDateLabel: string = formatFxRateDate();

export function getCibFxRateDateLabel(): string {
  return cibFxRateDateLabel;
}

export function applyLiveCibBuyRates(
  buyRatesEGP: Partial<Record<CurrencyCode, number>>,
  updatedAtIso?: string
): boolean {
  let updated = false;
  if (updatedAtIso) {
    const nextLabel = formatFxRateDate(updatedAtIso);
    if (nextLabel !== cibFxRateDateLabel) {
      cibFxRateDateLabel = nextLabel;
      updated = true;
    }
  }
  (['USD', 'EUR', 'GBP'] as const).forEach((code) => {
    const buyRate = buyRatesEGP[code];
    if (typeof buyRate === 'number' && Number.isFinite(buyRate) && buyRate > 1) {
      CURRENCY_RATES[code] = {
        ...CURRENCY_RATES[code],
        buyRateEGP: buyRate,
        rateFromEGP: 1 / buyRate,
      };
      updated = true;
    }
  });
  return updated;
}

export const DEFAULT_UNIT_NO = 'GA11-202';
export const DEFAULT_DELIVERY_MONTHS = 30;

function getBrowserTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DEFAULT_CONTRACT_DATE = getBrowserTodayIso();

/**
 * Exact 1px-verified CAD wall coordinates on /assets/aistudio/Alexandra_Second_Floor_Type_D.png (1514 × 1073)
 * Outlining the Center-Right Studio Residence (Type C — Unit GA11-202 / template label DA202-)
 */
export const GA11_202_SECOND_FLOOR_COORDS: [number, number][] = [
  [1050, 96],  // Top-left corner of Sea-View Terrace on center party wall
  [1238, 96],  // Top-right corner of Sea-View Terrace (3.86m × 3.11m)
  [1238, 422], // Right party wall past Studio Suite & Wardrobe recess
  [1135, 422], // Step-in along bottom party wall of Wardrobe recess
  [1135, 521], // Kitchenette party wall down to air shaft
  [1113, 521], // Step around air circulation shaft (1114..1162, 523..547)
  [1113, 548],
  [1163, 548],
  [1163, 521],
  [1205, 521], // Top party wall of Unit Bathroom out to right bathroom wall
  [1205, 661], // Right party wall of Bathroom & Shower down to bottom shower wall
  [1124, 661], // Bottom exterior wall of walk-in Shower enclosure (1.79m)
  [1124, 635], // Left wall of Shower up to W.M. wall & entrance threshold
  [1050, 635], // Straight across W.M. wall & entrance threshold to center party wall
];

export const GA11_202_SECOND_FLOOR_POINTS = GA11_202_SECOND_FLOOR_COORDS.map(
  ([x, y]) => `${x},${y}`
).join(' ');

/**
 * Mirror Center-Left Studio Residence (Type C — Unit GA11-203 / template label DA203-)
 */
export const GA11_203_SECOND_FLOOR_COORDS: [number, number][] =
  GA11_202_SECOND_FLOOR_COORDS.map(([x, y]) => [x === 1050 ? 1050 : 2101 - x, y]);

export const GA11_203_SECOND_FLOOR_POINTS = GA11_203_SECOND_FLOOR_COORDS.map(
  ([x, y]) => `${x},${y}`
).join(' ');

/**
 * Exact CAD wall coordinates on /assets/aistudio/Alexandra_Second_Floor_Type_D.png (1514 × 1073)
 * Outlining the Left Corner 1-Bedroom Penthouse (Type D — Unit GA11-204), excluding outer air shafts
 */
export const GA11_204_SECOND_FLOOR_COORDS: [number, number][] = [
  [708, 180], // Top-left corner of Second-Floor Terrace
  [862, 180], // Top-right corner of Second-Floor Terrace
  [862, 422], // Party wall down past Master Bedroom to top of Bathroom
  [967, 422], // Top party wall of Bathroom (Shower + W.M.)
  [967, 521], // Right party wall of Bathroom
  [896, 521], // Bottom party wall of Bathroom back to Dining party wall
  [896, 661], // Party wall along Dining zone down to Entrance Foyer
  [971, 661], // Top wall of Unit Entrance Foyer (1.01m)
  [971, 708], // Entrance door threshold line
  [989, 708], // Right wall of private penthouse roof staircase
  [989, 804], // Bottom-right corner of private penthouse roof staircase
  [890, 804], // Bottom-left corner of private penthouse roof staircase
  [890, 758], // Step up to main bottom exterior wall (4.18m)
  [728, 758], // Bottom-left of Open Kitchen (excluding 1.01 x 2.90 air shaft)
  [728, 628], // Right wall of lower-left air shaft up to Living wall
  [683, 628], // Step out along Living Room exterior wall (3.63m)
  [683, 466], // Left exterior wall of Living up to bottom of upper-left air shaft
  [708, 466], // Step in around 0.54 x 2.37 air shaft along Master Bedroom wall
];

export const GA11_204_SECOND_FLOOR_POINTS = GA11_204_SECOND_FLOOR_COORDS.map(
  ([x, y]) => `${x},${y}`
).join(' ');

/**
 * Exact CAD parapet & private staircase coordinates on /assets/plans/alexandra/Alexandra_Roof_Floor_Plan_Redesigned.png (1514 × 1073)
 * Outlining the Left Corner Penthouse Private Rooftop Terrace (Type D — 75 m² net roof area)
 */
const ROOF_RAW_204_COORDS: [number, number][] = [
  [878, 313],  // Top-left of upper-center parapet (3.99m)
  [1038, 313], // Center party parapet dividing Left Roof from Right Roof
  [1038, 695], // Center party wall down to bottom roof parapet (2.80m)
  [931, 695],  // Bottom-right parapet over lobby
  [931, 733],  // Neck down to private staircase enclosure
  [990, 733],  // Top-right of private roof staircase enclosure
  [990, 835],  // Bottom-right of private roof staircase enclosure
  [829, 835],  // Bottom-left of private roof staircase enclosure
  [829, 725],  // Left wall of staircase enclosure
  [844, 725],  // Step in to roof landing neck
  [844, 693],  // Landing opening onto roof deck
  [758, 693],  // Bottom-left parapet (2.27m)
  [758, 668],  // Step around lower-left service shaft
  [716, 668],  // Outer lower-left parapet (1.23m)
  [716, 521],  // Left exterior parapet (3.93m)
  [741, 521],  // Step around mid-left service shaft (0.79m)
  [741, 380],  // Upper-left parapet (2.70m)
  [878, 380],  // Top-left pergola parapet (3.60m)
];

const scaleRoofPt = ([x, y]: [number, number]): [number, number] => [
  Number(((x * 1514) / 1517).toFixed(1)),
  Number(((y * 1073) / 1078).toFixed(1)),
];

export const GA11_204_ROOF_COORDS: [number, number][] =
  ROOF_RAW_204_COORDS.map(scaleRoofPt);

export const GA11_204_ROOF_POINTS = GA11_204_ROOF_COORDS.map(
  ([x, y]) => `${x},${y}`
).join(' ');

/**
 * Timber Pergola overhang contours above the Left Corner Roof Terrace
 */
const ROOF_RAW_204_PERGOLA_COORDS: [number, number][][] = [
  [
    [873, 313],
    [873, 188],
    [1038, 188],
    [1038, 313],
  ],
  [
    [728, 380],
    [728, 252],
    [873, 252],
  ],
];

export const GA11_204_ROOF_PERGOLA_COORDS: [number, number][][] =
  ROOF_RAW_204_PERGOLA_COORDS.map((seg) => seg.map(scaleRoofPt));

export const GA11_204_ROOF_PERGOLA_POINTS = GA11_204_ROOF_PERGOLA_COORDS.map((seg) =>
  seg.map(([x, y]) => `${x},${y}`).join(' ')
);

/**
 * Exact CAD wall coordinates on /assets/plans/alexandra/Alexandra_First_Floor_Plan_Redesigned.png (1514 × 1073)
 * and shifted by -257.3333 for the horizontally-centered Annex 1 asset (/assets/plans/alexandra/Alexandra_First_Floor_Plan_Centered.png)
 */
const FIRST_FLOOR_ANNEX_SHIFT_X = -386 / 1.5; // -257.333333

export const FIRST_FLOOR_104_COORDS: [number, number][] = [
  [630.4, 183.0],
  [806.2, 183.0],
  [806.2, 458.3],
  [913.4, 458.3],
  [913.4, 583.5],
  [842.9, 583.5],
  [842.9, 732.7],
  [949.2, 732.7],
  [949.2, 787.8],
  [824.5, 787.8],
  [824.5, 842.0],
  [655.0, 842.0],
  [655.0, 698.9],
  [599.8, 698.9],
  [599.8, 506.9],
  [630.4, 506.9],
];

export const FIRST_FLOOR_104_POINTS = FIRST_FLOOR_104_COORDS.map(
  ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`
).join(' ');

export const FIRST_FLOOR_104_ANNEX_POINTS = FIRST_FLOOR_104_COORDS.map(
  ([x, y]) => `${(x + FIRST_FLOOR_ANNEX_SHIFT_X).toFixed(1)},${y.toFixed(1)}`
).join(' ');

export const FIRST_FLOOR_101_COORDS: [number, number][] = [
  [1398.8, 183.0],
  [1223.1, 183.0],
  [1223.1, 458.3],
  [1115.8, 458.3],
  [1115.8, 583.5],
  [1186.3, 583.5],
  [1186.3, 732.7],
  [1080.1, 732.7],
  [1080.1, 787.8],
  [1204.7, 787.8],
  [1204.7, 842.0],
  [1374.3, 842.0],
  [1374.3, 698.9],
  [1429.5, 698.9],
  [1429.5, 506.9],
  [1398.8, 506.9],
];

export const FIRST_FLOOR_101_POINTS = FIRST_FLOOR_101_COORDS.map(
  ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`
).join(' ');

export const FIRST_FLOOR_101_ANNEX_POINTS = FIRST_FLOOR_101_COORDS.map(
  ([x, y]) => `${(x + FIRST_FLOOR_ANNEX_SHIFT_X).toFixed(1)},${y.toFixed(1)}`
).join(' ');

export const FIRST_FLOOR_102_COORDS: [number, number][] = [
  [1223.1, 84.9],
  [1014.6, 84.9],
  [1014.6, 706.1],
  [1080.1, 706.1],
  [1080.1, 732.7],
  [1186.3, 732.7],
  [1186.3, 583.5],
  [1115.8, 583.5],
  [1115.8, 458.3],
  [1223.1, 458.3],
];

export const FIRST_FLOOR_102_POINTS = FIRST_FLOOR_102_COORDS.map(
  ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`
).join(' ');

export const FIRST_FLOOR_102_ANNEX_POINTS = FIRST_FLOOR_102_COORDS.map(
  ([x, y]) => `${(x + FIRST_FLOOR_ANNEX_SHIFT_X).toFixed(1)},${y.toFixed(1)}`
).join(' ');

export const FIRST_FLOOR_103_COORDS: [number, number][] = [
  [806.2, 84.9],
  [1014.6, 84.9],
  [1014.6, 706.1],
  [949.2, 706.1],
  [949.2, 732.7],
  [842.9, 732.7],
  [842.9, 583.5],
  [913.4, 583.5],
  [913.4, 458.3],
  [806.2, 458.3],
];

export const FIRST_FLOOR_103_POINTS = FIRST_FLOOR_103_COORDS.map(
  ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`
).join(' ');

export const FIRST_FLOOR_103_ANNEX_POINTS = FIRST_FLOOR_103_COORDS.map(
  ([x, y]) => `${(x + FIRST_FLOOR_ANNEX_SHIFT_X).toFixed(1)},${y.toFixed(1)}`
).join(' ');

export const GA11_201_SECOND_FLOOR_COORDS: [number, number][] =
  GA11_204_SECOND_FLOOR_COORDS.map(([x, y]) => [2101 - x, y]);

export const GA11_201_SECOND_FLOOR_POINTS = GA11_201_SECOND_FLOOR_COORDS.map(
  ([x, y]) => `${x},${y}`
).join(' ');

export const GA11_201_ROOF_COORDS: [number, number][] = ROOF_RAW_204_COORDS.map(
  ([x, y]) => scaleRoofPt([x === 1038 ? 1042 : 2087 - x, y])
);

export const GA11_201_ROOF_POINTS = GA11_201_ROOF_COORDS.map(
  ([x, y]) => `${x},${y}`
).join(' ');

export const GA11_201_ROOF_PERGOLA_COORDS: [number, number][][] =
  ROOF_RAW_204_PERGOLA_COORDS.map((seg) =>
    seg.map(([x, y]) => scaleRoofPt([x === 1038 ? 1042 : 2087 - x, y]))
  );

export const GA11_201_ROOF_PERGOLA_POINTS = GA11_201_ROOF_PERGOLA_COORDS.map(
  (seg) => seg.map(([x, y]) => `${x},${y}`).join(' ')
);

/**
 * Exact 1px-verified CAD wall coordinates on /assets/plans/alexandra/Alexandra_Ground_Floor_Plan_Redesigned.png (1514 × 1073)
 * Outlining Left Ground-Floor 2-Bedroom Residence (Type A — Unit 002)
 * and Right Ground-Floor 2-Bedroom Residence (Type A — Unit 001), excluding outer air shafts & bathroom exterior recesses
 */
export const ALEXANDRA_GROUND_002_COORDS: [number, number][] = [
  [876, 124],
  [1062, 124],
  [1062, 731],
  [984, 731],
  [984, 685],
  [928, 685],
  [928, 784],
  [750, 784],
  [750, 658],
  [745, 658],
  [745, 524],
  [741, 524],
  [741, 475],
  [735, 475],
  [735, 376],
  [722, 376],
  [722, 206],
  [876, 206],
];

export const ALEXANDRA_GROUND_002_POINTS = ALEXANDRA_GROUND_002_COORDS.map(
  ([x, y]) => `${x},${y}`
).join(' ');

export const ALEXANDRA_GROUND_001_COORDS: [number, number][] =
  ALEXANDRA_GROUND_002_COORDS.map(([x, y]) => [x === 1062 ? 1063 : Math.round(2125 - x), y]);

export const ALEXANDRA_GROUND_001_POINTS = ALEXANDRA_GROUND_001_COORDS.map(
  ([x, y]) => `${x},${y}`
).join(' ');

export interface ResortLocationKeyItem {
  code: string;
  num: number;
  label: string;
  isResidential?: boolean;
}

export const RESORT_LOCATION_KEY_29: ResortLocationKeyItem[] = [
  { code: '01', num: 1, label: 'Club House' },
  { code: '02', num: 2, label: 'Health Spa' },
  { code: '03', num: 3, label: 'Garden' },
  { code: '04', num: 4, label: 'Main Swimming Pool' },
  { code: '05', num: 5, label: 'Pool Bar' },
  { code: '06', num: 6, label: 'Pool Surround' },
  { code: '07', num: 7, label: 'Reflection Pool' },
  { code: '08', num: 8, label: 'Swimming Pools & Lagoons' },
  { code: '09', num: 9, label: 'Palm Lagoons' },
  { code: '10', num: 10, label: 'Daniela', isResidential: true },
  { code: '11', num: 11, label: 'Shaded Terrace' },
  { code: '12', num: 12, label: 'Building Entrance' },
  { code: '13', num: 13, label: 'Shops' },
  { code: '14', num: 14, label: 'Clock Tower' },
  { code: '15', num: 15, label: 'Gate 1' },
  { code: '16', num: 16, label: 'Gate 2' },
  { code: '17', num: 17, label: 'Sports Courts' },
  { code: '18', num: 18, label: 'Kids Playgrounds' },
  { code: '19', num: 19, label: 'Electric Cars Station' },
  { code: '20', num: 20, label: 'Parking' },
  { code: '21', num: 21, label: 'Visitors Parking' },
  { code: '22', num: 22, label: 'Sophia', isResidential: true },
  { code: '23', num: 23, label: 'Isabella', isResidential: true },
  { code: '24', num: 24, label: 'Alexandra', isResidential: true },
  { code: '25', num: 25, label: 'Julietta', isResidential: true },
  { code: '26', num: 26, label: 'Croquet Lawn / Sports Court' },
  { code: '27', num: 27, label: 'Service Buildings' },
  { code: '28', num: 28, label: 'Restaurant' },
  { code: '29', num: 29, label: 'Administration Office' },
];

/**
 * Exact 1px-verified building centers on the High-Resolution Numbered Architectural Master Plan:
 * /assets/plans/masterplan/Veranda_Updated_Masterplan_Map.jpg?v=19 (2100 × 1743)
 * Includes 01–29 Resort Location Markers, Buildings GA12 & GA13, Daniela ED01, Isabella DI01 & EI02, Courts D–F, Court G, and Sophia Villas.
 */
export const MASTERPLAN_2100_BUILDINGS: Record<
  string,
  {
    cx: number;
    cy: number;
    angle45?: boolean;
    angleDeg?: number;
    l?: number;
    w?: number;
  }
> = {
  // Court G — Alexandra GA01..GA16 (1px-calibrated vertical building + label rectangles)
  GA01: { cx: 1255, cy: 487, angleDeg: 45, l: 64, w: 102 },
  GA02: { cx: 1316, cy: 541, angleDeg: 45, l: 72, w: 112 },
  GA03: { cx: 1396, cy: 574, angleDeg: 45, l: 72, w: 116 },
  GA04: { cx: 1453, cy: 620, angleDeg: 45, l: 77, w: 124 },
  GA05: { cx: 1503, cy: 679, angleDeg: 45, l: 79, w: 118 },
  GA06: { cx: 1557, cy: 742, angleDeg: 45, l: 79, w: 114 },
  GA07: { cx: 1613, cy: 797, angleDeg: 45, l: 79, w: 114 },
  GA08: { cx: 1668, cy: 971, angleDeg: 0, l: 76, w: 106 },
  GA09: { cx: 1748, cy: 971, angleDeg: 0, l: 76, w: 106 },
  GA10: { cx: 1945, cy: 972, angleDeg: 45, l: 64, w: 108 },
  GA11: { cx: 1894, cy: 912, angleDeg: 45, l: 64, w: 108 },
  GA12: { cx: 1841, cy: 851, angleDeg: 45, l: 72, w: 112 },
  GA13: { cx: 1753, cy: 798, angleDeg: 45, l: 74, w: 106 },
  GA14: { cx: 1785, cy: 686, angleDeg: 45, l: 72, w: 112 },
  GA15: { cx: 1871, cy: 700, angleDeg: 45, l: 64, w: 110 },
  GA16: { cx: 1929, cy: 758, angleDeg: 45, l: 64, w: 110 },
  // Court G — Sophia Coastal Villas GS16..GS26
  GS16: { cx: 1384, cy: 376, angleDeg: 17, l: 48, w: 72 },
  GS17: { cx: 1438, cy: 393, angleDeg: 17, l: 48, w: 72 },
  GS18: { cx: 1500, cy: 412, angleDeg: 17, l: 48, w: 72 },
  GS19: { cx: 1554, cy: 429, angleDeg: 17, l: 48, w: 72 },
  GS20: { cx: 1621, cy: 464, angleDeg: 45, l: 46, w: 70 },
  GS21: { cx: 1661, cy: 504, angleDeg: 45, l: 46, w: 70 },
  GS22: { cx: 1731, cy: 552, angleDeg: 0, l: 50, w: 70 },
  GS23: { cx: 1792, cy: 552, angleDeg: 0, l: 50, w: 70 },
  GS24: { cx: 1853, cy: 552, angleDeg: 0, l: 50, w: 70 },
  GS25: { cx: 1914, cy: 552, angleDeg: 0, l: 50, w: 70 },
  GS26: { cx: 1975, cy: 552, angleDeg: 0, l: 50, w: 70 },
  // Court F — Alexandra FA01..FA08
  FA01: { cx: 1189, cy: 653, angleDeg: 45, l: 70, w: 50 },
  FA02: { cx: 1243, cy: 707, angleDeg: 45, l: 70, w: 50 },
  FA03: { cx: 1297, cy: 761, angleDeg: 45, l: 70, w: 50 },
  FA04: { cx: 1392, cy: 861, angleDeg: 45, l: 70, w: 50 },
  FA05: { cx: 1445, cy: 915, angleDeg: 45, l: 70, w: 50 },
  FA06: { cx: 1476, cy: 1028, angleDeg: 90, l: 70, w: 50 },
  FA07: { cx: 1476, cy: 1104, angleDeg: 90, l: 70, w: 50 },
  FA08: { cx: 1476, cy: 1179, angleDeg: 90, l: 70, w: 50 },
  // Central Promenade — Isabella DI01, Daniela ED01, Isabella EI02
  DI01: { cx: 782, cy: 1391, angleDeg: 0, l: 204, w: 50 },
  ED01: { cx: 1089, cy: 1391, angleDeg: 0, l: 234, w: 50 },
  EI02: { cx: 1392, cy: 1391, angleDeg: 0, l: 204, w: 50 },
  // Court E — Alexandra EA01..EA12
  EA01: { cx: 1691, cy: 1297, angleDeg: 90, l: 70, w: 50 },
  EA02: { cx: 1691, cy: 1373, angleDeg: 90, l: 70, w: 50 },
  EA03: { cx: 1675, cy: 1449, angleDeg: 90, l: 70, w: 50 },
  EA04: { cx: 1708, cy: 1546, angleDeg: 45, l: 70, w: 50 },
  EA05: { cx: 1811, cy: 1584, angleDeg: 0, l: 71, w: 50 },
  EA06: { cx: 1913, cy: 1546, angleDeg: -45, l: 70, w: 50 },
  EA07: { cx: 1945, cy: 1441, angleDeg: 90, l: 70, w: 50 },
  EA08: { cx: 1931, cy: 1373, angleDeg: 90, l: 70, w: 50 },
  EA09: { cx: 1931, cy: 1297, angleDeg: 90, l: 70, w: 50 },
  EA10: { cx: 1914, cy: 1166, angleDeg: 45, l: 70, w: 50 },
  EA11: { cx: 1811, cy: 1131, angleDeg: 0, l: 71, w: 50 },
  EA12: { cx: 1708, cy: 1166, angleDeg: -45, l: 70, w: 50 },
  // Court D — Alexandra DA01..DA12
  DA01: { cx: 326, cy: 1129, angleDeg: 0, l: 71, w: 50 },
  DA02: { cx: 222, cy: 1170, angleDeg: -45, l: 70, w: 50 },
  DA03: { cx: 191, cy: 1291, angleDeg: 90, l: 70, w: 50 },
  DA04: { cx: 193, cy: 1380, angleDeg: 90, l: 70, w: 50 },
  DA05: { cx: 169, cy: 1461, angleDeg: 90, l: 70, w: 50 },
  DA06: { cx: 202, cy: 1557, angleDeg: 45, l: 70, w: 50 },
  DA07: { cx: 300, cy: 1611, angleDeg: 0, l: 71, w: 50 },
  DA08: { cx: 380, cy: 1611, angleDeg: 0, l: 71, w: 50 },
  DA09: { cx: 475, cy: 1557, angleDeg: -45, l: 70, w: 50 },
  DA10: { cx: 509, cy: 1461, angleDeg: 90, l: 70, w: 50 },
  DA11: { cx: 500, cy: 1380, angleDeg: 90, l: 70, w: 50 },
  DA12: { cx: 500, cy: 1302, angleDeg: 90, l: 70, w: 50 },
};

export function getCourtForBuilding(buildingCode: string): string {
  const norm = (buildingCode || 'GA11').trim().toUpperCase();
  if (norm.startsWith('GA') || norm.startsWith('GS') || norm.startsWith('G')) {
    return 'Court G';
  }
  if (norm.startsWith('FA') || norm.startsWith('FS') || norm.startsWith('F')) {
    return 'Court F';
  }
  if (norm.startsWith('EA') || norm.startsWith('ED') || norm.startsWith('EI') || norm.startsWith('ES') || norm.startsWith('E')) {
    return 'Court E';
  }
  if (norm.startsWith('DA') || norm.startsWith('DI') || norm.startsWith('DS') || norm.startsWith('D')) {
    return 'Court D';
  }
  if (norm.startsWith('CA') || norm.startsWith('CS') || norm.startsWith('C')) {
    return 'Court C';
  }
  if (norm.startsWith('BA') || norm.startsWith('BS') || norm.startsWith('B')) {
    return 'Court B';
  }
  if (norm.startsWith('AA') || norm.startsWith('AS') || norm.startsWith('A')) {
    return 'Court A';
  }
  return 'Court G';
}

export function formatBuildingDisplayName(
  buildingCode: string,
  rawModelName?: string
): string {
  const code = (buildingCode || 'GA11').trim().toUpperCase();
  const cleanedModel = (rawModelName || '')
    .replace(/\b(zone|enclave|building|bldg)\b/gi, '')
    .trim();

  if (cleanedModel) {
    if (cleanedModel.toUpperCase().includes(code)) {
      return cleanedModel;
    }
    return `${cleanedModel} ${code}`;
  }

  if (code.startsWith('ED')) return `Daniela ${code}`;
  if (code.startsWith('DI') || code.startsWith('EI')) return `Isabella ${code}`;
  const isSophia = code.length >= 2 && code[1] === 'S';
  return `${isSophia ? 'Sophia' : 'Alexandra'} ${code}`;
}

export function formatMasterplanBadgeLabel(buildingCode: string): string {
  const code = (buildingCode || 'GA11').trim().toUpperCase();
  if (code.startsWith('ED')) return `DANIELA ${code}`;
  if (code.startsWith('DI') || code.startsWith('EI')) return `ISABELLA ${code}`;
  if (code.length >= 2 && code[1] === 'S') return `SOPHIA ${code}`;
  return `ALEXANDRA ${code}`;
}

export function getMasterplanMarkerForBuilding(
  buildingCode: string
): MasterplanMarkerSpec {
  const normalized = (buildingCode || 'GA11').trim().toUpperCase();
  const courtName = getCourtForBuilding(normalized);
  const buildingTitle = formatBuildingDisplayName(normalized);
  const info = MASTERPLAN_2100_BUILDINGS[normalized] || MASTERPLAN_2100_BUILDINGS.GA11;

  const isPromenadeWide =
    normalized === 'ED01' || normalized === 'DI01' || normalized === 'EI02';

  const makeBoxCoords = (
    cx: number,
    cy: number,
    xMin: number,
    xMax: number,
    yMin: number,
    yMax: number,
    deg: number
  ): [number, number][] => {
    const rad = (deg * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return (
      [
        [xMin, yMin],
        [xMax, yMin],
        [xMax, yMax],
        [xMin, yMax],
      ] as [number, number][]
    ).map(([lx, ly]) => [
      Math.round(cx + lx * c - ly * s),
      Math.round(cy + lx * s + ly * c),
    ]);
  };

  let fullCoords: [number, number][];

  if (typeof info.angleDeg === 'number' && info.l && info.w) {
    fullCoords = makeBoxCoords(
      info.cx,
      info.cy,
      -info.l / 2,
      info.l / 2,
      -info.w / 2,
      info.w / 2,
      info.angleDeg
    );
  } else if (isPromenadeWide) {
    fullCoords = [
      [info.cx - 88, info.cy - 28],
      [info.cx + 88, info.cy - 28],
      [info.cx + 88, info.cy + 28],
      [info.cx - 88, info.cy + 28],
    ];
  } else if (info.angle45) {
    fullCoords = makeBoxCoords(info.cx, info.cy, -35, 35, -25, 25, 45);
  } else {
    fullCoords = [
      [info.cx - 35, info.cy - 25],
      [info.cx + 35, info.cy - 25],
      [info.cx + 35, info.cy + 25],
      [info.cx - 35, info.cy + 25],
    ];
  }

  const badgeW = 282;
  const badgeH = 52;
  const placeLeft = info.cx > 1580;
  const placeAbove = info.cy > 1420 || normalized === 'GA14' || normalized === 'GA15' || normalized === 'GA16';
  const rawBx = placeLeft ? info.cx - badgeW - 64 : info.cx - badgeW - 48;
  const rawBy = placeAbove ? info.cy - badgeH - 72 : info.cy + 58;
  const badgeX = Math.min(2100 - badgeW - 36, Math.max(36, rawBx));
  const badgeY = Math.min(1743 - badgeH - 36, Math.max(36, rawBy));

  const arrowFromX = placeLeft ? badgeX + badgeW * 0.72 : badgeX + badgeW * 0.28;
  const arrowFromY = placeAbove ? badgeY + badgeH : badgeY;
  const arrowToX = placeLeft ? info.cx - 18 : info.cx + 18;
  const arrowToY = placeAbove ? info.cy - 18 : info.cy + 14;

  return {
    buildingCode: normalized,
    enclaveLabel: `${courtName} · ${buildingTitle}`,
    planTitle: 'Veranda Resort Masterplan',
    imageSrc: '/assets/plans/masterplan/Veranda_Updated_Masterplan_Map.jpg?v=19',
    viewBoxWidth: 2100,
    viewBoxHeight: 1743,
    polygonCoords: fullCoords,
    polygonPoints: fullCoords.map(([x, y]) => `${x},${y}`).join(' '),
    arrowFrom: [Math.round(arrowFromX), Math.round(arrowFromY)],
    arrowTo: [Math.round(arrowToX), Math.round(arrowToY)],
    badgeRect: [badgeX, badgeY, badgeW, badgeH],
  };
}

export function getFloorPlansForUnit(
  unitNo: string,
  builtUpAreaSqm: number,
  roofAreaSqm: number,
  options?: {
    isStudio?: boolean;
    floorText?: string;
    buildingCode?: string;
  }
): FloorPlanSpec[] {
  const cleanUnit = unitNo.trim().toUpperCase();

  const unitDigitsMatch = cleanUnit.match(/(\d{3})$/);
  const unitDigits = unitDigitsMatch ? unitDigitsMatch[1] : '202';
  const lastDigit = unitDigits.slice(-1);

  const isStudioUnit =
    options?.isStudio !== undefined
      ? options.isStudio
      : lastDigit === '2' || lastDigit === '3';

  const floorLower = (options?.floorText || '').toLowerCase();
  const explicitGroundFloor =
    floorLower.includes('ground') || /\bgf\b|\bg\.\s*floor/i.test(floorLower);
  const explicitFirstFloor =
    floorLower.includes('first') || floorLower.includes('1st');
  const explicitSecondFloor =
    floorLower.includes('second') || floorLower.includes('2nd');

  const bldgUpper = (options?.buildingCode || '').trim().toUpperCase();
  const isSophiaBuilding =
    (bldgUpper.length >= 2 && bldgUpper[1] === 'S') ||
    /^GS[-\s]?\d+/i.test(cleanUnit);
  const isDanielaBuilding =
    bldgUpper.startsWith('ED') || /^ED\d*/i.test(cleanUnit);
  const isIsabellaBuilding =
    bldgUpper.startsWith('DI') ||
    bldgUpper.startsWith('EI') ||
    /^[DE]I\d*/i.test(cleanUnit);

  if (isSophiaBuilding) {
    const gsMatch = (cleanUnit + ' ' + bldgUpper).match(/GS[-\s]?(1[6-9]|2[0-6])/i);
    const vNum = gsMatch ? Number(gsMatch[1]) : 23;
    const vCode = `GS-${vNum}`;
    const sophiaGardenMap: Record<number, { garden: number; total: number }> = {
      16: { garden: 146, total: 269 },
      17: { garden: 146, total: 269 },
      18: { garden: 146, total: 269 },
      19: { garden: 195, total: 318 },
      20: { garden: 223, total: 346 },
      21: { garden: 208, total: 331 },
      22: { garden: 194, total: 317 },
      23: { garden: 152, total: 275 },
      24: { garden: 152, total: 275 },
      25: { garden: 152, total: 275 },
      26: { garden: 195, total: 318 },
    };
    const vMeta = sophiaGardenMap[vNum] || { garden: 152, total: 275 };
    const bArea = builtUpAreaSqm || 284;
    const rArea = roofAreaSqm || 57;
    return [
      {
        id: 'unit-plan-sophia-complete',
        title: `Villa Sophia ${vNum} Complete 3-Level Architectural Plan (${vCode})`,
        annexTitle: `Villa Sophia (${vCode}) — Complete 3-Floor Layout (Ground, First & Roof)`,
        subtitle: `Unit ${vCode} · 3 Floors · 284 m² BUA · ${vMeta.total} m² Plot · Ground Floor (Garden & Pool), First Floor (3 Bedroom Suites & Lounge) & Roof Floor (Bedroom 5 & BBQ Deck)`,
        badge: `Unit ${vCode} · 3 Levels · ${bArea} m² BUA + ${rArea} m² Roof`,
        annexBadge: `Unit ${vCode} · 3 Levels · ${bArea} m² BUA + ${rArea} m² Roof`,
        imageSrc: `/assets/plans/sophia/Sophia_Unit_GS23.png?v=4`,
        annexImageSrc: `/assets/plans/sophia/Sophia_Unit_GS23_Annex.png?v=4`,
        viewBoxWidth: 1000,
        viewBoxHeight: 707,
        annexViewBoxWidth: 560,
        annexViewBoxHeight: 745,
        polygonPoints: '',
        polygonCoords: [],
        calloutLabel: '',
        calloutX: 0,
        calloutY: 0,
      },
      {
        id: 'unit-plan-sophia-ground',
        title: `Villa Sophia ${vNum} Ground Floor Plan (${vCode})`,
        annexTitle: `Villa Sophia (${vCode}) — Ground Floor Plan (${vMeta.garden} m² Garden & Private Pool)`,
        subtitle: `Unit ${vCode} · 284 m² BUA · ${vMeta.total} m² Plot Size · ${vMeta.garden} m² Landscaped Garden · Private Pool (5.33 × 3.19 m), Living/Dining (Marble), Kitchen (Marble Floor, Cabinets & Marble Top), Bedroom 1 (HDF) & Nanny Suite`,
        badge: `Unit ${vCode} · ${bArea} m² BUA · ${vMeta.total} m² Plot (${vMeta.garden} m² Garden)`,
        annexBadge: `Unit ${vCode} · ${bArea} m² BUA · ${vMeta.total} m² Plot (${vMeta.garden} m² Garden)`,
        imageSrc: `/assets/plans/sophia/Sophia_${vCode}_Ground_Floor_Plan.png?v=5`,
        annexImageSrc: `/assets/plans/sophia/Sophia_${vCode}_Ground_Floor_Annex.png?v=5`,
        viewBoxWidth: 1500,
        viewBoxHeight: 1060,
        annexViewBoxWidth: 1860,
        annexViewBoxHeight: 1500,
        polygonPoints: '',
        polygonCoords: [],
        calloutLabel: '',
        calloutX: 0,
        calloutY: 0,
      },
      {
        id: 'unit-plan-sophia-first',
        title: `Villa Sophia ${vNum} First Floor Plan (${vCode})`,
        annexTitle: `Villa Sophia (${vCode}) — First Floor Plan (3 Bedroom Suites & Family Living)`,
        subtitle: `Unit ${vCode} · Master Suite 2 (6.88 × 3.24 m), Bedrooms 3 & 4 (HDF & A/Cs), Family Living (Marble) & Dual Wooden-Pergola Terraces`,
        badge: `Unit ${vCode} · ${bArea} m² BUA · First Floor Suites`,
        annexBadge: `Unit ${vCode} · ${bArea} m² BUA · First Floor Suites`,
        imageSrc: `/assets/plans/sophia/Sophia_${vCode}_First_Floor_Plan.png?v=5`,
        annexImageSrc: `/assets/plans/sophia/Sophia_${vCode}_First_Floor_Annex.png?v=5`,
        viewBoxWidth: 1500,
        viewBoxHeight: 1060,
        annexViewBoxWidth: 1860,
        annexViewBoxHeight: 1500,
        polygonPoints: '',
        polygonCoords: [],
        calloutLabel: '',
        calloutX: 0,
        calloutY: 0,
      },
      {
        id: 'unit-plan-sophia-roof',
        title: `Villa Sophia ${vNum} Roof Floor Plan (${vCode})`,
        annexTitle: `Villa Sophia (${vCode}) — Roof Floor Plan (Bedroom 5 Suite, Pergolas & Built-In Grill)`,
        subtitle: `Unit ${vCode} · Bedroom 5 Suite (HDF & A/C), En-Suite Bath, Built-In Grill, Wooden Pergola & ${rArea} m² Private Roof Terrace`,
        badge: `Unit ${vCode} · ${bArea} m² BUA + ${rArea} m² Private Roof`,
        annexBadge: `Unit ${vCode} · ${bArea} m² BUA + ${rArea} m² Private Roof`,
        imageSrc: `/assets/plans/sophia/Sophia_${vCode}_Roof_Floor_Plan.png?v=5`,
        annexImageSrc: `/assets/plans/sophia/Sophia_${vCode}_Roof_Floor_Annex.png?v=5`,
        viewBoxWidth: 1500,
        viewBoxHeight: 1060,
        annexViewBoxWidth: 1860,
        annexViewBoxHeight: 1500,
        polygonPoints: '',
        polygonCoords: [],
        calloutLabel: '',
        calloutX: 0,
        calloutY: 0,
      },
    ];
  }

  if (isDanielaBuilding) {
    const bayNum = Number(unitDigits.slice(-2)) || 1;
    const isGf =
      explicitGroundFloor ||
      (!explicitFirstFloor && !explicitSecondFloor && unitDigits.startsWith('0'));
    const is2f =
      explicitSecondFloor || unitDigits.startsWith('2') || roofAreaSqm > 0;

    if (isGf) {
      const isOneBedE1 = bayNum >= 1 && bayNum <= 6;
      if (isOneBedE1) {
        const side = bayNum <= 3 ? 'Right' : 'Left';
        return [
          {
            id: 'ground-floor-daniela',
            title: 'Daniela Ground Floor Plan (Units 001 – 018)',
            subtitle: `Unit ${cleanUnit} · Ground-Floor 1-Bedroom Garden Residence (Type E1 · ${side})`,
            badge: `${builtUpAreaSqm || 85} m² Gross BUA`,
            imageSrc: '/assets/plans/daniela/Daniela_Ground_Floor_Plan.png?v=9',
            annexImageSrc: '/assets/plans/daniela/Daniela_Ground_Floor_Plan_Centered.png?v=9',
            viewBoxWidth: 2271,
            viewBoxHeight: 1609,
            polygonPoints: '',
            polygonCoords: [],
            calloutLabel: '',
            calloutX: 0,
            calloutY: 0,
          },
          {
            id: 'unit-plan-daniela-e1',
            title: `Daniela 1-Bedroom Garden Unit Plan — Type E1 (${side})`,
            subtitle: `Unit ${cleanUnit} · Dedicated 1-Bedroom Garden Layout · 85 m² BUA + 52 m² Garden`,
            badge: `Unit ${cleanUnit} · ${builtUpAreaSqm || 85} m² + 52 m² Garden`,
            imageSrc: `/assets/plans/daniela/Daniela_Unit_Type_E1_${side}.png?v=9`,
            annexImageSrc: `/assets/plans/daniela/Daniela_Unit_Type_E1_${side}_Annex.png?v=9`,
            viewBoxWidth: 2271,
            viewBoxHeight: 1609,
            annexViewBoxWidth: 1380,
            annexViewBoxHeight: 1680,
            polygonPoints: '',
            polygonCoords: [],
            calloutLabel: '',
            calloutX: 0,
            calloutY: 0,
          },
        ];
      }

      const side = bayNum % 2 === 1 ? 'Left' : 'Right';
      return [
        {
          id: 'ground-floor-daniela',
          title: 'Daniela Ground Floor Plan (Units 001 – 018)',
          subtitle: `Unit ${cleanUnit} · Ground-Floor Studio Garden Residence (Type F1 · ${side})`,
          badge: `${builtUpAreaSqm || 54} m² Gross BUA`,
          imageSrc: '/assets/plans/daniela/Daniela_Ground_Floor_Plan.png?v=9',
          annexImageSrc: '/assets/plans/daniela/Daniela_Ground_Floor_Plan_Centered.png?v=9',
          viewBoxWidth: 2271,
          viewBoxHeight: 1609,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
        },
        {
          id: 'unit-plan-daniela-f1',
          title: `Daniela Studio Garden Unit Plan — Type F1 (${side})`,
          subtitle: `Unit ${cleanUnit} · Dedicated Studio Garden Layout · 54 m² BUA + 22 m² Garden`,
          badge: `Unit ${cleanUnit} · ${builtUpAreaSqm || 54} m² + 22 m² Garden`,
          imageSrc: `/assets/plans/daniela/Daniela_Unit_Type_F1_${side}.png?v=9`,
          annexImageSrc: `/assets/plans/daniela/Daniela_Unit_Type_F1_${side}_Annex.png?v=9`,
          viewBoxWidth: 2271,
          viewBoxHeight: 1609,
          annexViewBoxWidth: 1200,
          annexViewBoxHeight: 1740,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
        },
      ];
    }

    if (is2f) {
      const isPenthouseE3 = (bayNum >= 1 && bayNum <= 7 && !isStudioUnit) || roofAreaSqm > 0;
      if (isPenthouseE3) {
        const side = bayNum <= 3 ? 'Right' : 'Left';
        return [
          {
            id: 'second-floor-daniela',
            title: 'Daniela Second Floor Plan (Units 201 – 221)',
            subtitle: `Unit ${cleanUnit} · Second-Floor 1-Bedroom Penthouse (Type E3 · ${side})`,
            badge: `${builtUpAreaSqm || 85} m² Gross BUA`,
            imageSrc: '/assets/plans/daniela/Daniela_Second_Floor_Plan.png?v=9',
            annexImageSrc: '/assets/plans/daniela/Daniela_Second_Floor_Plan_Centered.png?v=9',
            viewBoxWidth: 2271,
            viewBoxHeight: 1609,
            polygonPoints: '',
            polygonCoords: [],
            calloutLabel: '',
            calloutX: 0,
            calloutY: 0,
          },
          {
            id: 'roof-floor-daniela',
            title: 'Daniela Roof Floor Plan (Type E3 Private Rooftops)',
            subtitle: `Unit ${cleanUnit} · Private 55 m² Shaded Pergola Rooftop Deck`,
            badge: `${roofAreaSqm || 55} m² Private Roof`,
            imageSrc: '/assets/plans/daniela/Daniela_Roof_Floor_Plan.png?v=9',
            annexImageSrc: '/assets/plans/daniela/Daniela_Roof_Floor_Plan_Centered.png?v=9',
            viewBoxWidth: 2271,
            viewBoxHeight: 1609,
            polygonPoints: '',
            polygonCoords: [],
            calloutLabel: '',
            calloutX: 0,
            calloutY: 0,
          },
          {
            id: 'unit-plan-daniela-e3',
            title: `Daniela 1-Bedroom Penthouse Unit Plan — Type E3 (${side})`,
            subtitle: `Unit ${cleanUnit} · Dedicated Penthouse & Private Roof Layout · 85 m² BUA + 55 m² Roof`,
            badge: `Unit ${cleanUnit} · ${builtUpAreaSqm || 85} m² + ${roofAreaSqm || 55} m² Roof`,
            imageSrc: `/assets/plans/daniela/Daniela_Unit_Type_E3_${side}.png?v=9`,
            annexImageSrc: `/assets/plans/daniela/Daniela_Unit_Type_E3_${side}_Annex.png?v=9`,
            viewBoxWidth: 2271,
            viewBoxHeight: 1609,
            annexViewBoxWidth: 1860,
            annexViewBoxHeight: 1500,
            polygonPoints: '',
            polygonCoords: [],
            calloutLabel: '',
            calloutX: 0,
            calloutY: 0,
          },
        ];
      }

      // Second-Floor Studio Type F2 (208–221): even = Left, odd = Right
      const side = bayNum % 2 === 0 ? 'Left' : 'Right';
      return [
        {
          id: 'second-floor-daniela',
          title: 'Daniela Second Floor Plan (Units 201 – 221)',
          subtitle: `Unit ${cleanUnit} · Second-Floor Studio Balcony Residence (Type F2 · ${side})`,
          badge: `${builtUpAreaSqm || 54} m² Gross BUA`,
          imageSrc: '/assets/plans/daniela/Daniela_Second_Floor_Plan.png?v=9',
          annexImageSrc: '/assets/plans/daniela/Daniela_Second_Floor_Plan_Centered.png?v=9',
          viewBoxWidth: 2271,
          viewBoxHeight: 1609,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
        },
        {
          id: 'unit-plan-daniela-f2',
          title: `Daniela Studio Typical-Floor Unit Plan — Type F2 (${side})`,
          subtitle: `Unit ${cleanUnit} · Dedicated Studio Balcony Layout · 54 m² Gross BUA`,
          badge: `Unit ${cleanUnit} · ${builtUpAreaSqm || 54} m²`,
          imageSrc: `/assets/plans/daniela/Daniela_Unit_Type_F2_${side}.png?v=9`,
          annexImageSrc: `/assets/plans/daniela/Daniela_Unit_Type_F2_${side}_Annex.png?v=9`,
          viewBoxWidth: 2271,
          viewBoxHeight: 1609,
          annexViewBoxWidth: 1200,
          annexViewBoxHeight: 1740,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
        },
      ];
    }

    // First Floor Daniela (Units 101–118)
    const isOneBedE2 = bayNum >= 1 && bayNum <= 6 && !isStudioUnit;
    if (isOneBedE2) {
      const side = bayNum <= 3 ? 'Right' : 'Left';
      return [
        {
          id: 'first-floor-daniela',
          title: 'Daniela First Floor Plan (Units 101 – 118)',
          subtitle: `Unit ${cleanUnit} · First-Floor 1-Bedroom Balcony Residence (Type E2 · ${side})`,
          badge: `${builtUpAreaSqm || 85} m² Gross BUA`,
          imageSrc: '/assets/plans/daniela/Daniela_First_Floor_Plan.png?v=9',
          annexImageSrc: '/assets/plans/daniela/Daniela_First_Floor_Plan_Centered.png?v=9',
          viewBoxWidth: 2271,
          viewBoxHeight: 1609,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
        },
        {
          id: 'unit-plan-daniela-e2',
          title: `Daniela 1-Bedroom Typical-Floor Unit Plan — Type E2 (${side})`,
          subtitle: `Unit ${cleanUnit} · Dedicated 1-Bedroom Balcony Layout · 85 m² Gross BUA`,
          badge: `Unit ${cleanUnit} · ${builtUpAreaSqm || 85} m²`,
          imageSrc: `/assets/plans/daniela/Daniela_Unit_Type_E2_${side}.png?v=9`,
          annexImageSrc: `/assets/plans/daniela/Daniela_Unit_Type_E2_${side}_Annex.png?v=9`,
          viewBoxWidth: 2271,
          viewBoxHeight: 1609,
          annexViewBoxWidth: 1380,
          annexViewBoxHeight: 1680,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
        },
      ];
    }

    const side = bayNum % 2 === 1 ? 'Left' : 'Right';
    return [
      {
        id: 'first-floor-daniela',
        title: 'Daniela First Floor Plan (Units 101 – 118)',
        subtitle: `Unit ${cleanUnit} · First-Floor Studio Balcony Residence (Type F2 · ${side})`,
        badge: `${builtUpAreaSqm || 54} m² Gross BUA`,
        imageSrc: '/assets/plans/daniela/Daniela_First_Floor_Plan.png?v=9',
        annexImageSrc: '/assets/plans/daniela/Daniela_First_Floor_Plan_Centered.png?v=9',
        viewBoxWidth: 2271,
        viewBoxHeight: 1609,
        polygonPoints: '',
        polygonCoords: [],
        calloutLabel: '',
        calloutX: 0,
        calloutY: 0,
      },
      {
        id: 'unit-plan-daniela-f2',
        title: `Daniela Studio Typical-Floor Unit Plan — Type F2 (${side})`,
        subtitle: `Unit ${cleanUnit} · Dedicated Studio Balcony Layout · 54 m² Gross BUA`,
        badge: `Unit ${cleanUnit} · ${builtUpAreaSqm || 54} m²`,
        imageSrc: `/assets/plans/daniela/Daniela_Unit_Type_F2_${side}.png?v=9`,
        annexImageSrc: `/assets/plans/daniela/Daniela_Unit_Type_F2_${side}_Annex.png?v=9`,
        viewBoxWidth: 2271,
        viewBoxHeight: 1609,
        annexViewBoxWidth: 1200,
        annexViewBoxHeight: 1740,
        polygonPoints: '',
        polygonCoords: [],
        calloutLabel: '',
        calloutX: 0,
        calloutY: 0,
      },
    ];
  }

  if (isIsabellaBuilding) {
    const bayNum = Number(unitDigits.slice(-2)) || 1;
    const isGf =
      explicitGroundFloor || (!explicitFirstFloor && !explicitSecondFloor && unitDigits.startsWith('0'));
    const is2f =
      explicitSecondFloor || unitDigits.startsWith('2') || roofAreaSqm > 0;

    const pickSuffix = (lvl: '0' | '1' | '2') => {
      if (bayNum === 1 || bayNum === 5 || bayNum === 9) return `${lvl}01_${lvl}05_${lvl}09`;
      if (bayNum === 2 || bayNum === 6 || bayNum === 10) return `${lvl}02_${lvl}06_${lvl === '0' ? '010' : `${lvl}10`}`;
      if (bayNum === 3 || bayNum === 7) return `${lvl}03_${lvl}07`;
      return `${lvl}04_${lvl}08`;
    };

    if (isGf) {
      const sfx = pickSuffix('0');
      return [
        {
          id: 'ground-floor-isabella',
          title: 'Isabella Ground Floor Plan (Units 001 – 010)',
          subtitle: `Unit ${cleanUnit} · Ground Floor 2-Bedroom Pool & Garden Residence (Type I1 · 112 m² BUA)`,
          badge: `${builtUpAreaSqm || 112} m² Gross BUA`,
          imageSrc: '/assets/plans/isabella/Isabella_Ground_Floor_Plan.png?v=8',
          annexImageSrc: '/assets/plans/isabella/Isabella_Ground_Floor_Plan_Centered.png?v=8',
          viewBoxWidth: 2271,
          viewBoxHeight: 1609,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
        },
        {
          id: 'unit-plan-isabella-i1',
          title: 'Isabella Two-Bedroom Pool & Garden Unit Plan (Type I1)',
          subtitle: `Unit ${cleanUnit} · Dedicated Unit Layout · 112 m² BUA + Garden & Private Pool`,
          badge: `Unit ${cleanUnit} · ${builtUpAreaSqm || 112} m²`,
          imageSrc: `/assets/plans/isabella/Isabella_Unit_Type_I1_${sfx}.png?v=8`,
          annexImageSrc: `/assets/plans/isabella/Isabella_Unit_Type_I1_${sfx}_Annex.png?v=8`,
          viewBoxWidth: 2271,
          viewBoxHeight: 1609,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
        },
      ];
    }

    if (is2f) {
      const sfx = pickSuffix('2');
      return [
        {
          id: 'second-floor-isabella',
          title: 'Isabella Second Floor Plan (Units 201 – 210)',
          subtitle: `Unit ${cleanUnit} · Second Floor 2-Bedroom Penthouse (Type I3 · 112 m² BUA)`,
          badge: `${builtUpAreaSqm || 112} m² Gross BUA`,
          imageSrc: '/assets/plans/isabella/Isabella_Second_Floor_Plan.png?v=8',
          annexImageSrc: '/assets/plans/isabella/Isabella_Second_Floor_Plan_Centered.png?v=8',
          viewBoxWidth: 2271,
          viewBoxHeight: 1609,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
        },
        {
          id: 'roof-floor-isabella',
          title: 'Isabella Roof Floor Plan (Type I3 Private Rooftops)',
          subtitle: `Unit ${cleanUnit} · Private 66 m² Pergola Rooftop Deck`,
          badge: `${roofAreaSqm || 66} m² Private Roof`,
          imageSrc: '/assets/plans/isabella/Isabella_Roof_Floor_Plan.png?v=8',
          annexImageSrc: '/assets/plans/isabella/Isabella_Roof_Floor_Plan_Centered.png?v=8',
          viewBoxWidth: 2271,
          viewBoxHeight: 1609,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
        },
        {
          id: 'unit-plan-isabella-i3',
          title: 'Isabella Two-Bedroom Penthouse Unit Plan (Type I3)',
          subtitle: `Unit ${cleanUnit} · Dedicated Penthouse & Private Roof Layout · 112 m² BUA + 66 m² Roof`,
          badge: `Unit ${cleanUnit} · 112 m² + 66 m² Roof`,
          imageSrc: `/assets/plans/isabella/Isabella_Unit_Type_I3_${sfx}.png?v=8`,
          annexImageSrc: `/assets/plans/isabella/Isabella_Unit_Type_I3_${sfx}_Annex.png?v=8`,
          viewBoxWidth: 2271,
          viewBoxHeight: 1609,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
        },
      ];
    }

    const sfx = pickSuffix('1');
    return [
      {
        id: 'first-floor-isabella',
        title: 'Isabella First Floor Plan (Units 101 – 110)',
        subtitle: `Unit ${cleanUnit} · Typical Floor 2-Bedroom Residence (Type I2 · 112 m² BUA)`,
        badge: `${builtUpAreaSqm || 112} m² Gross BUA`,
        imageSrc: '/assets/plans/isabella/Isabella_First_Floor_Plan.png?v=8',
        annexImageSrc: '/assets/plans/isabella/Isabella_First_Floor_Plan_Centered.png?v=8',
        viewBoxWidth: 2271,
        viewBoxHeight: 1609,
        polygonPoints: '',
        polygonCoords: [],
        calloutLabel: '',
        calloutX: 0,
        calloutY: 0,
      },
      {
        id: 'unit-plan-isabella-i2',
        title: 'Isabella Two-Bedroom Typical-Floor Unit Plan (Type I2)',
        subtitle: `Unit ${cleanUnit} · Dedicated 2-Bedroom Balcony Residence Layout · 112 m² Gross BUA`,
        badge: `Unit ${cleanUnit} · ${builtUpAreaSqm || 112} m²`,
        imageSrc: `/assets/plans/isabella/Isabella_Unit_Type_I2_${sfx}.png?v=8`,
        annexImageSrc: `/assets/plans/isabella/Isabella_Unit_Type_I2_${sfx}_Annex.png?v=8`,
        viewBoxWidth: 2271,
        viewBoxHeight: 1609,
        polygonPoints: '',
        polygonCoords: [],
        calloutLabel: '',
        calloutX: 0,
        calloutY: 0,
      },
    ];
  }

  const isGroundFloorLevel =
    explicitGroundFloor ||
    (!explicitFirstFloor &&
      !explicitSecondFloor &&
      unitDigits.startsWith('0') &&
      roofAreaSqm === 0);

  // Alexandra Ground Floor — Two-Bedrooms (Type A): 001 = Right, 002 = Left
  if (!isSophiaBuilding && isGroundFloorLevel && roofAreaSqm === 0) {
    const isRightGroundUnit = lastDigit === '1';
    return [
      {
        id: 'ground-floor-type-a',
        title: 'Alexandra Ground Floor Plan',
        subtitle: `2-Bedroom Residence (Type A) · ${
          isRightGroundUnit ? 'Right' : 'Left'
        } Unit Outlined in Blue`,
        badge: `${builtUpAreaSqm} m² Gross BUA`,
        imageSrc: '/assets/plans/alexandra/Alexandra_Ground_Floor_Plan_Redesigned.png?v=8',
        viewBoxWidth: 1514,
        viewBoxHeight: 1073,
        polygonPoints: isRightGroundUnit
          ? ALEXANDRA_GROUND_001_POINTS
          : ALEXANDRA_GROUND_002_POINTS,
        polygonCoords: isRightGroundUnit
          ? ALEXANDRA_GROUND_001_COORDS
          : ALEXANDRA_GROUND_002_COORDS,
        calloutLabel: `${cleanUnit} · ${
          isRightGroundUnit ? 'RIGHT UNIT' : 'LEFT UNIT'
        }`,
        calloutX: isRightGroundUnit ? 1156 : 969,
        calloutY: 92,
      },
      {
        id: 'unit-plan-type-a',
        title: `Alexandra 2-Bedroom Unit Plan — Type A (${
          isRightGroundUnit ? 'Right' : 'Left'
        })`,
        subtitle: `Individual 2-Bedroom Architectural Layout · ${
          isRightGroundUnit ? 'Unit 001' : 'Unit 002'
        }`,
        badge: `Unit ${cleanUnit} · ${builtUpAreaSqm} m²`,
        imageSrc: isRightGroundUnit
          ? '/assets/plans/alexandra/Alexandra_Unit_Type_A_Right.png?v=8'
          : '/assets/plans/alexandra/Alexandra_Unit_Type_A_Left.png?v=8',
        viewBoxWidth: 1514,
        viewBoxHeight: 1073,
        polygonPoints: '',
        polygonCoords: [],
        calloutLabel: '',
        calloutX: 0,
        calloutY: 0,
        annexImageSrc: isRightGroundUnit
          ? '/assets/plans/alexandra/Alexandra_Unit_Type_A_Right_Annex.png?v=8'
          : '/assets/plans/alexandra/Alexandra_Unit_Type_A_Left_Annex.png?v=8',
        annexViewBoxWidth: 1380,
        annexViewBoxHeight: 1680,
      },
    ];
  }

  const isFirstFloorLevel =
    explicitFirstFloor ||
    (!explicitSecondFloor && unitDigits.startsWith('1') && roofAreaSqm === 0);

  // Studio (Type C) — No Roof: 102/202 = Center-Right, 103/203 = Center-Left
  if (isStudioUnit && roofAreaSqm === 0) {
    const isCenterLeft = lastDigit === '3';

    if (isFirstFloorLevel) {
      return [
        {
          id: 'first-floor-type-c',
          title: 'Alexandra First Floor Plan',
          subtitle: `Studio Residence (Type C) · ${
            isCenterLeft ? 'Center-Left' : 'Center-Right'
          } Unit Outlined in Blue`,
          badge: `${builtUpAreaSqm} m² Gross BUA`,
          imageSrc: '/assets/plans/alexandra/Alexandra_First_Floor_Plan_Redesigned.png?v=8',
          viewBoxWidth: 1514,
          viewBoxHeight: 1073,
          polygonPoints: isCenterLeft
            ? FIRST_FLOOR_103_POINTS
            : FIRST_FLOOR_102_POINTS,
          polygonCoords: isCenterLeft
            ? FIRST_FLOOR_103_COORDS
            : FIRST_FLOOR_102_COORDS,
          calloutLabel: `${cleanUnit} · ${
            isCenterLeft ? 'CENTER-LEFT' : 'CENTER-RIGHT'
          }`,
          calloutX: isCenterLeft ? 910.4 : 1118.9,
          calloutY: 54.0,
          annexImageSrc: '/assets/plans/alexandra/Alexandra_First_Floor_Plan_Centered.png?v=8',
          annexPolygonPoints: isCenterLeft
            ? FIRST_FLOOR_103_ANNEX_POINTS
            : FIRST_FLOOR_102_ANNEX_POINTS,
          annexCalloutX: isCenterLeft ? 653.1 : 861.6,
          annexCalloutY: 48.0,
        },
        {
          id: 'unit-plan-type-c',
          title: `Alexandra Studio Unit Plan — Type C (${
            isCenterLeft ? 'Center-Left' : 'Center-Right'
          })`,
          subtitle: `Individual Studio Architectural Layout · ${
            isCenterLeft ? 'Units 103 & 203' : 'Units 102 & 202'
          }`,
          badge: `Unit ${cleanUnit} · ${builtUpAreaSqm} m²`,
          imageSrc: isCenterLeft
            ? '/assets/plans/alexandra/Alexandra_Unit_Type_C_Left.png?v=8'
            : '/assets/plans/alexandra/Alexandra_Unit_Type_C_Right.png?v=8',
          viewBoxWidth: 1514,
          viewBoxHeight: 1073,
          polygonPoints: '',
          polygonCoords: [],
          calloutLabel: '',
          calloutX: 0,
          calloutY: 0,
          annexImageSrc: isCenterLeft
            ? '/assets/plans/alexandra/Alexandra_Unit_Type_C_Left_Annex.png?v=8'
            : '/assets/plans/alexandra/Alexandra_Unit_Type_C_Right_Annex.png?v=8',
          annexViewBoxWidth: 1200,
          annexViewBoxHeight: 1740,
        },
      ];
    }

    return [
      {
        id: 'second-floor-type-c',
        title: 'Alexandra Second Floor Plan',
        subtitle: `Studio Residence (Type C) · ${
          isCenterLeft ? 'Center-Left' : 'Center-Right'
        } Unit Outlined in Blue`,
        badge: `${builtUpAreaSqm} m² Gross BUA`,
        imageSrc: '/assets/plans/alexandra/Alexandra_Second_Floor_Plan_Redesigned.png?v=8',
        viewBoxWidth: 1514,
        viewBoxHeight: 1073,
        polygonPoints: isCenterLeft
          ? GA11_203_SECOND_FLOOR_POINTS
          : GA11_202_SECOND_FLOOR_POINTS,
        polygonCoords: isCenterLeft
          ? GA11_203_SECOND_FLOOR_COORDS
          : GA11_202_SECOND_FLOOR_COORDS,
        calloutLabel: `${cleanUnit} · ${
          isCenterLeft ? 'CENTER-LEFT' : 'CENTER-RIGHT'
        }`,
        calloutX: isCenterLeft ? 956 : 1144,
        calloutY: 64,
      },
      {
        id: 'unit-plan-type-c',
        title: `Alexandra Studio Unit Plan — Type C (${
          isCenterLeft ? 'Center-Left' : 'Center-Right'
        })`,
        subtitle: `Individual Studio Architectural Layout · ${
          isCenterLeft ? 'Units 103 & 203' : 'Units 102 & 202'
        }`,
        badge: `Unit ${cleanUnit} · ${builtUpAreaSqm} m²`,
        imageSrc: isCenterLeft
          ? '/assets/plans/alexandra/Alexandra_Unit_Type_C_Left.png?v=8'
          : '/assets/plans/alexandra/Alexandra_Unit_Type_C_Right.png?v=8',
        viewBoxWidth: 1514,
        viewBoxHeight: 1073,
        polygonPoints: '',
        polygonCoords: [],
        calloutLabel: '',
        calloutX: 0,
        calloutY: 0,
        annexImageSrc: isCenterLeft
          ? '/assets/plans/alexandra/Alexandra_Unit_Type_C_Left_Annex.png?v=8'
          : '/assets/plans/alexandra/Alexandra_Unit_Type_C_Right_Annex.png?v=8',
        annexViewBoxWidth: 1200,
        annexViewBoxHeight: 1740,
      },
    ];
  }

  // 1-Bedroom Residence WITHOUT Roof (Type B) — Never show Penthouse Roof Plan!
  if (roofAreaSqm === 0) {
    const isRightSideCorner = lastDigit === '1';
    return [
      {
        id: 'one-bedroom-type-b',
        title: 'Alexandra First Floor Plan',
        subtitle: `1-Bedroom Residence (Type B) · ${
          isRightSideCorner ? 'Right Corner' : 'Left Corner'
        } Unit Outlined in Blue`,
        badge: `${builtUpAreaSqm} m² Gross BUA`,
        imageSrc: '/assets/plans/alexandra/Alexandra_First_Floor_Plan_Redesigned.png?v=8',
        viewBoxWidth: 1514,
        viewBoxHeight: 1073,
        polygonPoints: isRightSideCorner
          ? FIRST_FLOOR_101_POINTS
          : FIRST_FLOOR_104_POINTS,
        polygonCoords: isRightSideCorner
          ? FIRST_FLOOR_101_COORDS
          : FIRST_FLOOR_104_COORDS,
        calloutLabel: `${cleanUnit} · ${
          isRightSideCorner ? 'RIGHT CORNER' : 'LEFT CORNER'
        }`,
        calloutX: isRightSideCorner ? 1311.0 : 718.0,
        calloutY: 145.0,
        annexImageSrc: '/assets/plans/alexandra/Alexandra_First_Floor_Plan_Centered.png?v=8',
        annexPolygonPoints: isRightSideCorner
          ? FIRST_FLOOR_101_ANNEX_POINTS
          : FIRST_FLOOR_104_ANNEX_POINTS,
        annexCalloutX: isRightSideCorner ? 1053.7 : 460.7,
        annexCalloutY: 145.0,
      },
      {
        id: 'unit-plan-type-b',
        title: `Alexandra 1-Bedroom Unit Plan — Type B (${
          isRightSideCorner ? 'Right Corner' : 'Left Corner'
        })`,
        subtitle: `Individual 1-Bedroom Architectural Layout · ${
          isRightSideCorner ? 'Unit 101' : 'Unit 104'
        }`,
        badge: `Unit ${cleanUnit} · ${builtUpAreaSqm} m²`,
        imageSrc: isRightSideCorner
          ? '/assets/plans/alexandra/Alexandra_Unit_Type_B_Right.png?v=8'
          : '/assets/plans/alexandra/Alexandra_Unit_Type_B_Left.png?v=8',
        viewBoxWidth: 1514,
        viewBoxHeight: 1073,
        polygonPoints: '',
        polygonCoords: [],
        calloutLabel: '',
        calloutX: 0,
        calloutY: 0,
        annexImageSrc: isRightSideCorner
          ? '/assets/plans/alexandra/Alexandra_Unit_Type_B_Right_Annex.png?v=8'
          : '/assets/plans/alexandra/Alexandra_Unit_Type_B_Left_Annex.png?v=8',
        annexViewBoxWidth: 1380,
        annexViewBoxHeight: 1680,
      },
    ];
  }

  // 1-Bedroom Penthouse WITH Private Roof (Type D): 201 = Right Corner, 204 = Left Corner
  const isRightCorner = lastDigit === '1';
  return [
    {
      id: 'second-floor-type-d',
      title: 'Alexandra Second Floor Plan',
      subtitle: '1-Bedroom Penthouse · Selected Unit Outlined in Blue',
      badge: `${builtUpAreaSqm} m² Gross BUA`,
      imageSrc: '/assets/plans/alexandra/Alexandra_Second_Floor_Plan_Redesigned.png?v=8',
      viewBoxWidth: 1514,
      viewBoxHeight: 1073,
      polygonPoints: isRightCorner
        ? GA11_201_SECOND_FLOOR_POINTS
        : GA11_204_SECOND_FLOOR_POINTS,
      polygonCoords: isRightCorner
        ? GA11_201_SECOND_FLOOR_COORDS
        : GA11_204_SECOND_FLOOR_COORDS,
      calloutLabel: `${cleanUnit} · ${
        isRightCorner ? 'RIGHT CORNER' : 'LEFT CORNER'
      }`,
      calloutX: isRightCorner ? 1315 : 785,
      calloutY: 156,
      annexImageSrc: isRightCorner
        ? '/assets/plans/alexandra/Alexandra_Unit_Type_D_Right_Annex.png?v=8'
        : '/assets/plans/alexandra/Alexandra_Unit_Type_D_Left_Annex.png?v=8',
      annexTitle: `Alexandra Penthouse Unit Plan — Type D (${
        isRightCorner ? 'Right Corner' : 'Left Corner'
      })`,
      annexBadge: `Unit ${cleanUnit} · ${builtUpAreaSqm} m² + ${roofAreaSqm} m² Roof`,
      annexViewBoxWidth: 1860,
      annexViewBoxHeight: 1500,
    },
    {
      id: 'roof-type-d',
      title: 'Alexandra Roof Floor Plan (Type D)',
      subtitle: 'Private Rooftop Terrace & Pergolas Outlined in Blue',
      badge: `${roofAreaSqm} m² Private Roof`,
      imageSrc: '/assets/plans/alexandra/Alexandra_Roof_Floor_Plan_Redesigned.png?v=8',
      viewBoxWidth: 1514,
      viewBoxHeight: 1073,
      polygonPoints: isRightCorner ? GA11_201_ROOF_POINTS : GA11_204_ROOF_POINTS,
      polygonCoords: isRightCorner ? GA11_201_ROOF_COORDS : GA11_204_ROOF_COORDS,
      pergolaPoints: isRightCorner
        ? GA11_201_ROOF_PERGOLA_POINTS
        : GA11_204_ROOF_PERGOLA_POINTS,
      pergolaCoords: isRightCorner
        ? GA11_201_ROOF_PERGOLA_COORDS
        : GA11_204_ROOF_PERGOLA_COORDS,
      calloutLabel: `${cleanUnit} · PRIVATE ROOF`,
      calloutX: isRightCorner ? 1165.7 : 906.2,
      calloutY: 288.7,
    },
    {
      id: 'unit-plan-type-d',
      title: `Alexandra Penthouse Unit Plan — Type D (${
        isRightCorner ? 'Right Corner' : 'Left Corner'
      })`,
      subtitle: `Individual Penthouse & Private Roof Layout · ${
        isRightCorner ? 'Unit 201 + Private Roof' : 'Unit 204 + Private Roof'
      }`,
      badge: `Unit ${cleanUnit} · ${builtUpAreaSqm} m² + ${roofAreaSqm} m² Roof`,
      imageSrc: isRightCorner
        ? '/assets/plans/alexandra/Alexandra_Unit_Type_D_Right.png?v=8'
        : '/assets/plans/alexandra/Alexandra_Unit_Type_D_Left.png?v=8',
      viewBoxWidth: 1514,
      viewBoxHeight: 1073,
      polygonPoints: '',
      polygonCoords: [],
      calloutLabel: '',
      calloutX: 0,
      calloutY: 0,
      annexImageSrc: isRightCorner
        ? '/assets/plans/alexandra/Alexandra_Unit_Type_D_Right_Annex.png?v=8'
        : '/assets/plans/alexandra/Alexandra_Unit_Type_D_Left_Annex.png?v=8',
      annexViewBoxWidth: 1860,
      annexViewBoxHeight: 1500,
    },
  ];
}

/**
 * Returns only the individual Unit Plan(s) for a unit (replacing building floor plans in Unit Proposals).
 */
export function getProposalUnitPlans(floorPlans: FloorPlanSpec[]): FloorPlanSpec[] {
  return floorPlans || [];
}

/**
 * Swaps colored Alexandra Unit Plan PNGs to uncolored B&W versions (white carpet & terrace, gray walls, black ink)
 * when rendering Without Logo ('paper') or Customer Copy ('customer') documents.
 */
export function toPaperUnitPlanSrc(src: string, isPaper: boolean): string {
  if (!isPaper || !src) return src;
  if (
    (src.includes('/assets/plans/alexandra/Alexandra_Unit_Type_') ||
      src.includes('/assets/plans/isabella/Isabella_Unit_Type_') ||
      src.includes('/assets/plans/daniela/Daniela_Unit_Type_') ||
      src.includes('/assets/plans/sophia/Sophia_')) &&
    /\.png(\?.*)?$/.test(src) &&
    !/\_BW\.png(\?.*)?$/.test(src)
  ) {
    return src.replace(/\.png(\?.*)?$/, '_BW.png$1');
  }
  return src;
}

export function getSophiaVillaRooms(
  buaSqm = 284,
  gardenSqm = 152,
  roofSqm = 57
): RoomSpec[] {
  return [
    {
      name: 'GROUND LIVING, DINING & OPEN KITCHEN',
      dimensions: 'Living 7.71m × 7.68m · Kitchen 3.69m × 1.90m',
      areaApprox: `${buaSqm} m² Gross BUA`,
      description:
        'Living area & kitchen floors finished with marble; walls finished with plastic paint; all electrical works executed (wiring, conduits & outlets); supply & installation of A/C units sized for living area; kitchen cabinets supplied, delivered & installed complete with hardware, hinges, accessories & marble countertop, plus plumbing outlets with control valves.',
    },
    {
      name: '5 BEDROOM SUITES + NANNY ROOM (GROUND, FIRST & ROOF)',
      dimensions: 'Bed 1: 5.17×3.59m · Master 2: 6.88×3.24m · Bed 3: 3.69×3.02m · Bed 4: 3.60×3.07m · Bed 5: 4.46×3.58m',
      areaApprox: '5 Bedrooms + Nanny Room',
      description:
        'Bedroom floors finished with HDF; walls finished with plastic paint; all electrical works executed (wiring, conduits & outlets); supply & installation of A/C units with capacities suitable for each room size; upper family living lounge (4.29m × 4.00m) finished with marble flooring.',
    },
    {
      name: '5 BATHROOMS (EN-SUITE, FAMILY, GUEST & SERVICE)',
      dimensions: '2.51×2.35m · 2.51×1.90m · 2.51×2.35m · 3.37×1.21m · 3.02×1.41m · 2.03×1.20m',
      areaApprox: 'Full Turnkey Bathrooms',
      description:
        'Walls and floors finished with first-grade ceramic tiles; ceiling finished with gypsum board and plastic paint; fixed tempered glass shower partition; electrical works (wiring, conduits & outlets) and plumbing outlets with valves; all required sanitary fixtures supplied and installed.',
    },
    {
      name: 'PRIVATE ROOF TERRACE, WOODEN PERGOLA & BUILT-IN GRILL',
      dimensions: 'Deck 10.09m × 3.02m · Pergola 4.29m × 4.00m · South Terrace 1.86m × 1.68m',
      areaApprox: `${roofSqm} m² Roof + ${gardenSqm} m² Garden & Pool`,
      description:
        `Roof finished with ceramic tile floors, plastic paint walls, wooden pergola, built-in grill (Fixed Barbeque), water supply and drainage for the basin, and electrical outlets; plus ground covered terrace (4.45m × 2.50m), private swimming pool (5.33m × 3.19m) and ${gardenSqm} m² landscaped private garden.`,
    },
  ];
}

export function getDanielaRooms(
  typeCode: 'F1' | 'F2' | 'E1' | 'E2' | 'E3'
): RoomSpec[] {
  if (typeCode === 'F1' || typeCode === 'F2') {
    const rooms: RoomSpec[] = [
      {
        name: 'SLEEPING & LOUNGE SUITE',
        dimensions: '4.10m × 3.90m',
        areaApprox: '16.0 m²',
        description:
          'Bright open-plan studio living and sleeping zone with built-in wardrobe bay, first-grade ceramic flooring, split A/C conduits, and double-glazed sliding glass terrace doors.',
      },
      {
        name:
          typeCode === 'F1'
            ? 'COVERED TERRACE & PRIVATE GARDEN'
            : 'COVERED PROMENADE BALCONY',
        dimensions:
          typeCode === 'F1'
            ? '3.90m × 2.60m + 22 m² Garden'
            : '3.90m × 2.60m',
        areaApprox: typeCode === 'F1' ? '32.1 m² Outdoor' : '10.1 m²',
        description:
          typeCode === 'F1'
            ? 'Covered ceramic-tiled dining veranda opening directly onto a private 22 m² landscaped garden lawn along the Daniela promenade.'
            : 'Deep covered balcony overlooking the central promenade, landscaped gardens, and resort lagoons.',
      },
      {
        name: 'OPEN KITCHENETTE',
        dimensions: '2.70m × 1.75m',
        areaApprox: '4.7 m²',
        description:
          'Linear open kitchenette with stainless sink, cooktop & refrigerator bays, full electrical outlets, and hot/cold plumbing valves.',
      },
      {
        name: 'ENTRANCE FOYER & GALLERY',
        dimensions: '4.60m × 1.15m',
        areaApprox: '5.3 m²',
        description:
          'Private entrance hall from solid timber entry door linking the full bathroom, kitchenette, and studio living area.',
      },
      {
        name: 'BATHROOM & WALK-IN SHOWER',
        dimensions: '2.20m × 2.05m',
        areaApprox: '4.5 m²',
        description:
          'Turnkey bathroom featuring tempered-glass walk-in shower, marble vanity, first-grade sanitary ware, and W.M. plumbing/electrical provision.',
      },
      {
        name: 'TURNKEY FINISHING STANDARD',
        dimensions: '54 m² Gross BUA',
        areaApprox: 'Turnkey',
        description:
          'Delivered fully finished with first-grade ceramic floors, smooth washable wall paint, alumetal double-glazed windows, and MEP/AC conduits.',
      },
    ];
    return rooms;
  }

  const oneBedBase: RoomSpec[] = [
    {
      name: 'LIVING & DINING RECEPTION',
      dimensions: '5.35m × 3.85m',
      areaApprox: '20.6 m²',
      description:
        'Spacious open-plan living and dining room with wide double-glazed sliding glass doors opening onto the promenade-facing terrace.',
    },
    {
      name: 'MASTER BEDROOM SUITE',
      dimensions: '3.95m × 3.45m',
      areaApprox: '13.6 m²',
      description:
        'Private master bedroom featuring built-in wardrobe recess, generous natural light, first-grade ceramic flooring, and split A/C provisions.',
    },
    {
      name: 'OPEN L-SHAPED KITCHEN',
      dimensions: '3.10m × 2.15m',
      areaApprox: '6.7 m²',
      description:
        'Ergonomic open kitchen off the dining zone with sink, cooktop, refrigerator & appliance bays, power outlets, and hot/cold valves.',
    },
    {
      name: 'BATHROOM & LAUNDRY',
      dimensions: '2.35m × 2.05m',
      areaApprox: '4.8 m²',
      description:
        'Full turnkey bathroom with walk-in glass shower, marble vanity countertop, first-grade sanitary fixtures, and W.M. provision.',
    },
  ];

  if (typeCode === 'E1') {
    return [
      {
        name: 'PRIVATE LANDSCAPED GARDEN & TERRACE',
        dimensions: '52 m² Garden + Covered Terrace',
        areaApprox: '61.5 m² Outdoor',
        description:
          'Expansive ground-floor outdoor sanctuary combining a covered ceramic-tiled dining veranda with a private 52 m² landscaped garden.',
      },
      ...oneBedBase,
      {
        name: 'TURNKEY FINISHING STANDARD',
        dimensions: '85 m² Gross BUA',
        areaApprox: 'Turnkey',
        description:
          'Turnkey delivery with first-grade ceramic tiles, smooth wall paint, solid timber entrance door, and double-glazed aluminum joinery.',
      },
    ];
  }

  if (typeCode === 'E3') {
    return [
      {
        name: 'PRIVATE PENTHOUSE ROOFTOP DECK',
        dimensions: '55.0 m² Net Roof',
        areaApprox: '55.0 m²',
        description:
          'Private rooftop terrace accessed via internal staircase, featuring shaded timber pergola lounge, outdoor ceramic tiles, lighting, and water/power points.',
      },
      ...oneBedBase,
      {
        name: 'COVERED SECOND-FLOOR BALCONY',
        dimensions: '3.65m × 2.45m',
        areaApprox: '8.9 m²',
        description:
          'Elevated covered balcony terrace overlooking the central Clubhouse lagoons and landscaped resort courts.',
      },
    ];
  }

  return [
    ...oneBedBase,
    {
      name: 'COVERED PROMENADE TERRACE',
      dimensions: '3.65m × 2.45m',
      areaApprox: '8.9 m²',
      description:
        'Deep covered balcony terrace directly off the living reception enjoying open promenade and lagoon-court views.',
    },
    {
      name: 'TURNKEY FINISHING STANDARD',
      dimensions: '85 m² Gross BUA',
      areaApprox: 'Turnkey',
      description:
        'Turnkey delivery with first-grade ceramic tiles, smooth wall paint, solid timber entrance door, and double-glazed aluminum joinery.',
    },
  ];
}

export function getIsabellaRooms(typeCode: 'I1' | 'I2' | 'I3'): RoomSpec[] {
  const base: RoomSpec[] = [
    {
      name: 'LIVING & DINING RECEPTION',
      dimensions: '7.09m × 3.31m',
      areaApprox: '23.5 m²',
      description:
        'Expansive open-plan living and 6-seat dining room opening directly onto the covered lagoon/pool-facing terrace via wide double-glazed sliding glass doors.',
    },
    {
      name: 'MASTER BEDROOM SUITE',
      dimensions: '4.20m × 3.43m',
      areaApprox: '14.4 m²',
      description:
        'Spacious master suite with built-in wardrobe recess, en-suite access, split A/C conduits, and generous natural light.',
    },
    {
      name: 'SECOND BEDROOM',
      dimensions: '3.99m × 3.31m',
      areaApprox: '13.2 m²',
      description:
        'Full double/twin guest bedroom with wardrobe bay, first-grade ceramic flooring, smooth wall paint, and split A/C provisions.',
    },
    {
      name: 'OPEN KITCHEN',
      dimensions: '2.86m × 2.17m',
      areaApprox: '6.2 m²',
      description:
        'Ergonomic L-shaped open kitchen with sink, cooktop & refrigerator bays, full electrical outlets, and hot/cold plumbing valves.',
    },
    {
      name: 'TWO FULL BATHROOMS & LAUNDRY',
      dimensions: '2.25m × 2.11m & 2.10m × 2.04m',
      areaApprox: '9.0 m²',
      description:
        'Two turnkey bathrooms featuring walk-in glass showers, marble vanities, first-grade sanitary ware, and plumbing & electrical provision for a washing machine (W.M. — appliance not included).',
    },
  ];
  if (typeCode === 'I1') {
    base.unshift({
      name: 'PRIVATE SWIMMING POOL & GARDEN',
      dimensions: '34 m² Pool + 47 m² Garden',
      areaApprox: '81.0 m² Outdoor',
      description:
        'Ground-floor outdoor sanctuary with a private 34 m² swimming pool, 47 m² landscaped garden lawn, and 3.39m × 1.69m covered dining terrace.',
    });
  } else if (typeCode === 'I3') {
    base.unshift({
      name: 'PRIVATE PENTHOUSE ROOFTOP DECK',
      dimensions: '66.0 m² Net Roof',
      areaApprox: '66.0 m²',
      description:
        'Private open-air rooftop terrace featuring shaded timber pergola lounge, parapet privacy walls, ceramic outdoor flooring, lighting, and water/power points.',
    });
  } else {
    base.push({
      name: 'COVERED POOL-VIEW TERRACE',
      dimensions: '3.39m × 1.69m',
      areaApprox: '5.7 m²',
      description:
        'Elevated covered balcony overlooking the central courtyard swimming pools and botanical gardens.',
    });
  }
  return base;
}

export function getStudioTypeCRooms(builtUpAreaSqm = 54): RoomSpec[] {
  return [
    {
      name: 'SLEEPING & LIVING AREA',
      dimensions: '3.91m × 4.05m',
      areaApprox: '15.8 m²',
      description:
        'Open-plan sleeping and lounge area with built-in wardrobe recess, first-grade ceramic floor tiles, split A/C provisions, and 2.91m sliding glass terrace doors.',
    },
    {
      name: 'COVERED TERRACE',
      dimensions: '3.86m × 3.11m',
      areaApprox: '12.0 m²',
      description:
        'Deep covered private balcony terrace directly off the studio suite enjoying open coastal exposure, finished with non-slip ceramic floor tiles and exterior lighting.',
    },
    {
      name: 'OPEN KITCHENETTE',
      dimensions: '2.65m × 1.75m',
      areaApprox: '4.6 m²',
      description:
        'Fitted linear kitchenette zone along the gallery wall (cooktop, stainless sink, and refrigerator bay) with full electrical outlets and hot/cold plumbing valves.',
    },
    {
      name: 'ENTRANCE CORRIDOR',
      dimensions: '8.78m × 1.09m',
      areaApprox: '6.2 m²',
      description:
        'Private 8.78m entrance gallery from the solid timber entry door linking the full bathroom, open kitchenette, and studio living area with recessed lighting points.',
    },
    {
      name: 'BATHROOM & SHOWER',
      dimensions: '2.04m × 2.24m',
      areaApprox: '4.6 m²',
      description:
        'Full turnkey bathroom featuring a 1.79m tempered-glass walk-in shower enclosure, plumbing & electrical provision for a washing machine (W.M. — appliance not included), marble vanity countertop, and sanitary ware.',
    },
    {
      name: 'FINISHING SPECIFICATIONS',
      dimensions: `${builtUpAreaSqm} m² Gross`,
      areaApprox: 'Turnkey',
      description:
        'Turnkey delivery standard: first-grade ceramic flooring, smooth plastic wall paint, alumetal double-glazed windows & doors, sanitary fixtures, and A/C & MEP conduits.',
    },
  ];
}

export const STUDIO_TYPE_C_ROOMS: RoomSpec[] = getStudioTypeCRooms(54);

export function getOneBedroomTypeBRooms(builtUpAreaSqm = 73): RoomSpec[] {
  return [
    {
      name: 'LIVING & DINING',
      dimensions: '4.74m × 3.83m',
      areaApprox: '18.2 m²',
      description:
        'Bright corner reception and dining area finished with first-grade ceramic floor tiles, smooth plastic wall paint, full electrical outlets, and split A/C provisions.',
    },
    {
      name: 'MASTER BEDROOM',
      dimensions: '3.31m × 2.50m',
      areaApprox: '10.2 m²',
      description:
        'Private master bedroom with 2.37m × 0.54m side window bay, 2.19m built-in wardrobe recess, split A/C connections, and 2.91m sliding glass doors onto the terrace.',
    },
    {
      name: 'COVERED TERRACE',
      dimensions: '3.38m × 2.46m',
      areaApprox: '8.3 m²',
      description:
        'Covered private balcony terrace off the master suite finished with non-slip first-grade ceramic floor tiles, architectural balustrade, and exterior wall lighting.',
    },
    {
      name: 'OPEN KITCHEN',
      dimensions: '3.16m × 1.80m',
      areaApprox: '5.7 m²',
      description:
        'Corner L-shaped open kitchen (2.93m counter run with natural-light window and appliance bays) with full electrical outlets and hot/cold plumbing valves executed.',
    },
    {
      name: 'BATHROOM & LAUNDRY',
      dimensions: '2.03m × 1.80m',
      areaApprox: '4.5 m²',
      description:
        'Full turnkey bathroom equipped with tempered-glass walk-in shower, plumbing & electrical provision for a washing machine (W.M. — appliance not included), marble vanity countertop, and first-grade sanitary fixtures.',
    },
    {
      name: 'FINISHING SPECIFICATIONS',
      dimensions: `${builtUpAreaSqm} m² Gross`,
      areaApprox: 'Turnkey',
      description:
        'Turnkey delivery standard: first-grade ceramic flooring, smooth plastic wall paint, solid timber entry door, alumetal double-glazed joinery, and A/C & MEP conduits.',
    },
  ];
}

export function getTwoBedroomTypeARooms(builtUpAreaSqm = 125): RoomSpec[] {
  return [
    {
      name: 'LIVING & DINING',
      dimensions: '5.77m × 3.91m',
      areaApprox: '22.6 m²',
      description:
        'Spacious open-plan reception and 6-seat dining area with TV point, first-grade ceramic floor tiles, split A/C provisions, and 2.91m sliding glass terrace doors.',
    },
    {
      name: 'COVERED TERRACE',
      dimensions: '3.91m × 2.59m',
      areaApprox: '10.1 m²',
      description:
        'Deep covered ground-floor terrace off the main reception opening directly onto the garden, finished with non-slip ceramic floor tiles and exterior lighting.',
    },
    {
      name: 'MASTER BEDROOM & EN-SUITE',
      dimensions: '4.26m × 3.31m',
      areaApprox: '19.0 m²',
      description:
        'Private master suite with 1.80m garden access doors, 2.05m built-in wardrobe, and en-suite bathroom (2.41m × 2.05m) featuring walk-in shower, W.M. plumbing & electrical provision (appliance not included), and vanity.',
    },
    {
      name: 'SECOND BEDROOM',
      dimensions: '3.31m × 2.78m',
      areaApprox: '10.8 m²',
      description:
        'Bright twin/double guest bedroom (3.92m max width) with 2.27m built-in wardrobe recess, 1.50m natural-light window, and split A/C conduits.',
    },
    {
      name: 'OPEN KITCHEN',
      dimensions: '2.71m × 2.34m',
      areaApprox: '6.3 m²',
      description:
        'Fitted L-shaped kitchen off the dining zone equipped with cooktop, sink, refrigerator bay, dedicated 0.70m dishwasher bay, and full MEP & plumbing valves.',
    },
    {
      name: 'GUEST BATHROOM & CORRIDOR',
      dimensions: '2.81m × 1.70m',
      areaApprox: '8.3 m²',
      description:
        `Full second turnkey bathroom with walk-in shower, marble vanity, and sanitary ware, plus 2.30m × 1.54m private entrance foyer (${builtUpAreaSqm} m² Gross BUA).`,
    },
  ];
}

export const PENTHOUSE_TYPE_D_ROOMS: RoomSpec[] = [
  {
    name: 'PRIVATE ROOF TERRACE',
    dimensions: '8.21m × 9.98m',
    areaApprox: '75.0 m²',
    description:
      'Expansive open-air corner roof deck (South-East / North-East exposure) via private internal stair, with dual timber pergolas (3.99m & 3.60m), skylight, ceramic tiles, lighting, and water/power points.',
  },
  {
    name: 'LIVING & DINING',
    dimensions: '4.74m × 3.63m',
    areaApprox: '21.5 m²',
    description:
      'Bright North-East corner reception and 4-seat dining room finished with plastic wall paint, first-grade ceramic floor tiles, full electrical conduits/outlets, and split A/C provisions.',
  },
  {
    name: 'MASTER BEDROOM',
    dimensions: '3.31m × 3.19m',
    areaApprox: '12.4 m²',
    description:
      'Dual-aspect corner master bedroom with North-East 2.37m × 0.54m window bay, 2.19m wardrobe recess, A/C connections, and 2.91m South-East sliding glass doors onto the terrace.',
  },
  {
    name: 'SECOND-FLOOR TERRACE',
    dimensions: '3.38m × 2.46m',
    areaApprox: '8.3 m²',
    description:
      'South-East facing covered balcony terrace directly off the master bedroom enjoying sea views, finished with non-slip first-grade ceramic tiles and exterior lighting.',
  },
  {
    name: 'OPEN KITCHEN',
    dimensions: '4.18m × 2.90m',
    areaApprox: '9.5 m²',
    description:
      'L-shaped corner kitchen (2.93m counter run with 1.50m natural-light window and dishwasher bay) with full electrical outlets and hot/cold valve plumbing executed.',
  },
  {
    name: 'BATHROOM & ROOF STAIR',
    dimensions: '2.28m × 2.14m',
    areaApprox: '6.8 m²',
    description:
      'Full bathroom (2.03m tempered-glass walk-in shower, W.M. plumbing & electrical provision — appliance not included, marble vanity countertop & sanitary ware) plus 1.01m entrance lobby and private penthouse stair to the roof.',
  },
];

export const RESORT_AMENITIES = [
  {
    category: 'Resort Facilities',
    items: [
      'Private beach access with sunbeds and water sports center',
      'Multiple cascading lagoon pools & heated swimming pools',
      'State-of-the-art Wellness Spa, sauna, and fitness club',
      'Tennis courts, croquet lawn & clubhouse restaurant',
    ],
  },
  {
    category: 'Estate Services',
    items: [
      '24/7 Gated security with perimeter surveillance & access control',
      'Resort golf-cart shuttle to Sahl Hasheesh Promenade and Old Town',
      'Professional on-site property & rental management concierge',
      'Year-round landscape, pool, and facilities maintenance service',
    ],
  },
  {
    category: 'Destination Location',
    items: [
      'Sahl Hasheesh Bay — Red Sea Riviera premier coastal destination',
      '12 km continuous sea-front pedestrian & cycling corniche',
      '20 minutes from Hurghada International Airport (HRG)',
      'Direct proximity to international marina & sunken city coral dive sites',
    ],
  },
];

function addMonthsSafe(isoDate: string, monthsToAdd: number): Date {
  const parts = isoDate.split('-').map(Number);
  const year = parts[0] || 2026;
  const monthIdx = (parts[1] || 11) - 1;
  const day = parts[2] || 11;

  const targetMonth = monthIdx + monthsToAdd;
  const targetYear = year + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const maxDayInMonth = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  return new Date(targetYear, normalizedMonth, Math.min(day, maxDayInMonth));
}

function formatReadableDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

function toMonthEndIso(date: Date): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const lastDay = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPeriodLabel(date: Date, frequency: InstallmentFrequency): string {
  if (frequency === 'Monthly') {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });
  }
  if (frequency === 'Semi-Annual') {
    const h = date.getMonth() < 6 ? 1 : 2;
    return `H${h} ${date.getFullYear()}`;
  }
  if (frequency === 'Annual') {
    return `${date.getFullYear()}`;
  }
  const q = Math.floor(date.getMonth() / 3) + 1;
  return `Q${q} ${date.getFullYear()}`;
}

function parseDeliveryEndIso(deliveryLabel: string, fallbackIso: string): string {
  const raw = (deliveryLabel || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  const slashMatch = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (slashMatch) {
    const a = Number(slashMatch[1]);
    const b = Number(slashMatch[2]);
    const yr = Number(slashMatch[3]);
    const month = a > 12 ? b : b > 12 ? a : b;
    const day = a > 12 ? a : b > 12 ? b : a;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${yr}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  const monthNames: Record<string, number> = {
    jan: 1,
    january: 1,
    feb: 2,
    february: 2,
    mar: 3,
    march: 3,
    apr: 4,
    april: 4,
    may: 5,
    jun: 6,
    june: 6,
    jul: 7,
    july: 7,
    aug: 8,
    august: 8,
    sep: 9,
    sept: 9,
    september: 9,
    oct: 10,
    october: 10,
    nov: 11,
    november: 11,
    dec: 12,
    december: 12,
  };

  const quarterMatch = raw.match(/Q([1-4])\s*(\d{4})/i);
  if (quarterMatch) {
    const q = Number(quarterMatch[1]);
    const yr = Number(quarterMatch[2]);
    const endMonth = q * 3;
    const lastDay = new Date(yr, endMonth, 0).getDate();
    return `${yr}-${String(endMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  }

  const monthDayYearMatch = raw.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (monthDayYearMatch) {
    const m = monthNames[monthDayYearMatch[1].toLowerCase()];
    const day = Number(monthDayYearMatch[2]);
    const yr = Number(monthDayYearMatch[3]);
    if (m && day >= 1 && day <= 31 && yr >= 2024 && yr <= 2050) {
      return `${yr}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  const dayMonthYearMatch = raw.match(/(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})/);
  if (dayMonthYearMatch) {
    const day = Number(dayMonthYearMatch[1]);
    const m = monthNames[dayMonthYearMatch[2].toLowerCase()];
    const yr = Number(dayMonthYearMatch[3]);
    if (m && day >= 1 && day <= 31 && yr >= 2024 && yr <= 2050) {
      return `${yr}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  const monthYearMatch = raw.match(/([A-Za-z]+)\s+(\d{4})/);
  if (monthYearMatch) {
    const m = monthNames[monthYearMatch[1].toLowerCase()];
    const yr = Number(monthYearMatch[2]);
    if (m && yr >= 2024 && yr <= 2050) {
      const lastDay = new Date(yr, m, 0).getDate();
      return `${yr}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    }
  }

  return fallbackIso;
}

export function parseDeliveryDurationMonths(raw?: string): number | undefined {
  if (!raw) return undefined;
  const str = raw.trim();
  if (!str) return undefined;

  const monthMatch = str.match(/(?:^|\b)(\d+(?:\.\d+)?)\s*(?:months?|mos?\.?|m\b)/i);
  if (monthMatch) {
    const m = Math.round(Number(monthMatch[1]));
    if (m >= 1 && m <= 120) return m;
  }

  const yearMatch = str.match(/(?:^|\b)(\d+(?:\.\d+)?)\s*(?:years?|yrs?\.?|y\b)/i);
  if (yearMatch) {
    const m = Math.round(Number(yearMatch[1]) * 12);
    if (m >= 1 && m <= 120) return m;
  }

  if (/^\+?\s*\d+(?:\.\d+)?\s*$/.test(str)) {
    const plain = Math.round(Number(str));
    if (plain >= 1 && plain <= 120) return plain;
  }

  return undefined;
}

function resolveScheduledDelivery(
  contractDateIso: string,
  rawScheduleSpec?: string,
  explicitMonths?: number,
  isUserOverride = false
): {
  deliveryIsoDate: string;
  formattedDeliveryDate: string;
  deliveryMonths: number;
} {
  const defaultMonths =
    explicitMonths && explicitMonths > 0 ? explicitMonths : DEFAULT_DELIVERY_MONTHS;
  const defaultDateObj = addMonthsSafe(contractDateIso, defaultMonths);
  const defaultIso = toMonthEndIso(defaultDateObj);
  const defaultLabel = formatMonthYear(defaultDateObj);

  if (explicitMonths && explicitMonths > 0 && !rawScheduleSpec) {
    return {
      deliveryIsoDate: defaultIso,
      formattedDeliveryDate: defaultLabel,
      deliveryMonths: explicitMonths,
    };
  }

  let trimmed = (rawScheduleSpec || '').trim();
  // Auto-roll stale November 2026 "May 2029" placeholder to dynamic 30 months (e.g. June 2029 in Dec 2026)
  if (!isUserOverride && /^may\s+2029$/i.test(trimmed) && contractDateIso >= '2026-12-01') {
    trimmed = '';
  }

  if (trimmed) {
    const parsedMos = parseDeliveryDurationMonths(trimmed);
    if (parsedMos !== undefined) {
      const calcDate = addMonthsSafe(contractDateIso, parsedMos);
      return {
        deliveryIsoDate: toMonthEndIso(calcDate),
        formattedDeliveryDate: formatMonthYear(calcDate),
        deliveryMonths: parsedMos,
      };
    }

    const parsedExplicitIso = parseDeliveryEndIso(trimmed, '');
    if (parsedExplicitIso) {
      const isRawIsoOrSlash =
        /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ||
        /^\d{1,2}[/-]\d{1,2}[/-]\d{4}$/.test(trimmed);
      const isMonthYearOnly = /^[A-Za-z]+\s+\d{4}$/.test(trimmed);
      const formattedExplicit = isRawIsoOrSlash
        ? formatReadableDate(addMonthsSafe(parsedExplicitIso, 0))
        : trimmed;
      const [cy, cm, cd] = contractDateIso.split('-').map(Number);
      const [dy, dm, dd] = parsedExplicitIso.split('-').map(Number);
      const computedMonths =
        cy && cm && dy && dm
          ? isMonthYearOnly
            ? Math.max(1, (dy - cy) * 12 + (dm - cm))
            : Math.max(
                1,
                Math.round((dy - cy) * 12 + (dm - cm) + ((dd || 1) - (cd || 1)) / 30)
              )
          : defaultMonths;
      return {
        deliveryIsoDate: parsedExplicitIso,
        formattedDeliveryDate: formattedExplicit,
        deliveryMonths: computedMonths,
      };
    }
  }

  return {
    deliveryIsoDate: defaultIso,
    formattedDeliveryDate: defaultLabel,
    deliveryMonths: defaultMonths,
  };
}

/**
 * Normalizes a UnitDetails snapshot (including previously archived My Documents payloads)
 * so stale "May 2029" 30-month quotes from Dec 2026+ roll forward to dynamic 30-month
 * delivery (June 2029) and the handover milestone aligns accurately to the delivery installment
 * (10th installment for 30-month / 2.5-year quarterly units, 4th installment for 12-month units).
 */
export function normalizeUnitDeliveryAndSchedule(unit: UnitDetails): UnitDetails {
  if (!unit) return unit;

  const contractDate = unit.contractDate || DEFAULT_CONTRACT_DATE;
  let deliveryDate = unit.deliveryDate;
  let formattedDeliveryDate = unit.formattedDeliveryDate;
  let deliveryMonths = unit.deliveryMonths;
  let deliveryChanged = false;

  const isStaleMay2029 =
    contractDate >= '2026-12-01' &&
    (/^may\s+2029$/i.test((formattedDeliveryDate || '').trim()) ||
      deliveryDate === '2029-05-31');

  if (isStaleMay2029) {
    const resolved = resolveScheduledDelivery(contractDate, undefined, DEFAULT_DELIVERY_MONTHS);
    deliveryDate = resolved.deliveryIsoDate;
    formattedDeliveryDate = resolved.formattedDeliveryDate;
    deliveryMonths = resolved.deliveryMonths;
    deliveryChanged = true;
  } else if (
    formattedDeliveryDate &&
    /^[A-Za-z]+\s+\d{4}$/.test(formattedDeliveryDate.trim())
  ) {
    const endIso = parseDeliveryEndIso(formattedDeliveryDate.trim(), deliveryDate);
    if (endIso && endIso !== deliveryDate) {
      deliveryDate = endIso;
      deliveryChanged = true;
    }
  }

  if (!Array.isArray(unit.schedule) || unit.schedule.length === 0) {
    if (!deliveryChanged) return unit;
    return {
      ...unit,
      deliveryDate,
      formattedDeliveryDate,
      deliveryMonths,
      maintenanceDueDate: `${unit.maintenancePercent}% · Due on Delivery (${formattedDeliveryDate})`,
    };
  }

  let lastPreDeliveryIdx = -1;
  const updatedSchedule = unit.schedule.map((it, idx) => {
    const isPost = Boolean(it.dueDate && deliveryDate && it.dueDate > deliveryDate);
    if (!isPost) {
      lastPreDeliveryIdx = idx;
    }
    return {
      ...it,
      postDelivery: isPost,
      isDeliveryMilestone: false,
    };
  });

  if (lastPreDeliveryIdx >= 0 && lastPreDeliveryIdx < updatedSchedule.length) {
    updatedSchedule[lastPreDeliveryIdx] = {
      ...updatedSchedule[lastPreDeliveryIdx],
      isDeliveryMilestone: true,
    };
  }

  const preDeliveryItems = updatedSchedule.filter((it) => !it.postDelivery);
  const preDeliveryInstallmentsCount = preDeliveryItems.length;
  const postDeliveryInstallmentsCount =
    updatedSchedule.length - preDeliveryInstallmentsCount;
  const preDeliveryInstallmentsSumEGP = preDeliveryItems.reduce(
    (sum, it) => sum + (Number(it.amountEGP) || 0),
    0
  );
  const paidByDeliveryEGP = (Number(unit.downPaymentEGP) || 0) + preDeliveryInstallmentsSumEGP;
  const paidByDeliveryPercent = Number(
    ((paidByDeliveryEGP / Math.max(1, unit.finalPriceEGP)) * 100).toFixed(1)
  );
  const postDeliveryBalanceEGP = Math.max(0, unit.finalPriceEGP - paidByDeliveryEGP);
  const postDeliveryPercent = Number(
    Math.max(0, 100 - paidByDeliveryPercent).toFixed(1)
  );

  return {
    ...unit,
    deliveryDate,
    formattedDeliveryDate,
    deliveryMonths,
    maintenanceDueDate: `${unit.maintenancePercent}% · Due on Delivery (${formattedDeliveryDate})`,
    schedule: updatedSchedule,
    preDeliveryInstallmentsCount,
    postDeliveryInstallmentsCount,
    paidByDeliveryEGP,
    paidByDeliveryPercent,
    postDeliveryBalanceEGP,
    postDeliveryPercent,
  };
}

/**
 * Generates the equal instalment schedule from Final Price balance
 * supporting Monthly, Quarterly, Semi-Annual, and Annual frequencies.
 */
export function generatePrimaryPaymentSchedule(
  installmentsTotalEGP: number,
  totalInstallments: number,
  contractDate: string,
  firstInstallmentMonthsOffset = 3,
  deliveryIsoDate = '2029-06-30',
  installmentFrequency: InstallmentFrequency = 'Quarterly',
  annualPaymentsCount = 0,
  annualPaymentAmount = 0,
  annualPaymentStartDate?: string
): PaymentItem[] {
  const safeCount = Math.max(1, Math.round(totalInstallments));
  const freqMeta = getInstallmentFrequencyMeta(installmentFrequency);
  const stepMonths = freqMeta.months;

  const validAnnualCount = Math.max(0, Math.round(annualPaymentsCount || 0));
  const validAnnualAmount = Math.max(0, annualPaymentAmount || 0);
  const totalAnnual = validAnnualCount * validAnnualAmount;
  const regularTotal = Math.max(0, installmentsTotalEGP - totalAnnual);
  const baseInstallmentAmount = Math.round(regularTotal / safeCount);
  const items: PaymentItem[] = [];

  for (let i = 1; i <= safeCount; i++) {
    const monthsFromContract = firstInstallmentMonthsOffset + (i - 1) * stepMonths;
    const due = addMonthsSafe(contractDate, monthsFromContract);
    const dueIso = toIsoDate(due);
    const amountEGP =
      i === safeCount
        ? regularTotal - baseInstallmentAmount * (safeCount - 1)
        : baseInstallmentAmount;

    items.push({
      installmentNumber: i,
      dueDate: dueIso,
      formattedDueDate: formatReadableDate(due),
      amountEGP,
      phase: `Year ${Math.max(1, Math.ceil(((i - 1) * stepMonths + 1) / 12))}`,
      quarter: getPeriodLabel(due, installmentFrequency),
      paymentType: 'regular',
    });
  }

  // Include annual payments if configured
  if (validAnnualCount > 0 && validAnnualAmount > 0) {
    const defaultAnnualStart = addMonthsSafe(contractDate, 12);
    const baseStartDate = annualPaymentStartDate || toIsoDate(defaultAnnualStart);
    for (let a = 1; a <= validAnnualCount; a++) {
      const due = addMonthsSafe(baseStartDate, (a - 1) * 12);
      const dueIso = toIsoDate(due);
      items.push({
        installmentNumber: safeCount + a,
        dueDate: dueIso,
        formattedDueDate: formatReadableDate(due),
        amountEGP: validAnnualAmount,
        phase: `Year ${a}`,
        quarter: `Annual Payment ${a}`,
        paymentType: 'annual',
      });
    }
  }

  // Sort chronologically by due date
  items.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  let lastPreDeliveryIdx = -1;
  items.forEach((it, idx) => {
    it.installmentNumber = idx + 1;
    const isPost = it.dueDate > deliveryIsoDate;
    it.postDelivery = isPost;
    if (!isPost) {
      lastPreDeliveryIdx = idx;
    }
  });

  if (lastPreDeliveryIdx >= 0 && lastPreDeliveryIdx < items.length) {
    items[lastPreDeliveryIdx].isDeliveryMilestone = true;
  }

  return items;
}

function parseRawRowNumber(val?: string): number | undefined {
  if (!val) return undefined;
  const cleaned = val.replace(/[^0-9.-]/g, '');
  if (!cleaned) return undefined;
  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.round(num * 10) / 10 : undefined;
}

function enrichMastersheetMatch(
  match?: MastersheetUnitMatch | null
): {
  builtUpAreaSqm?: number;
  landAreaSqm?: number;
  roofAreaSqm?: number;
  gardenAreaSqm?: number;
  bedrooms?: number;
  unitType?: string;
  floor?: string;
  court?: string;
  buildingModel?: string;
} {
  if (!match) return {};
  const entries = Object.entries(match.rawRow || {}).map(([k, v]) => ({
    key: k.trim(),
    keyLower: k.trim().toLowerCase(),
    val: String(v || '').trim(),
    valLower: String(v || '').trim().toLowerCase(),
  }));

  // 1. Roof Area: Strictly 0 unless an explicit positive roof area (>= 1 m²) is recorded in the Mastersheet
  let roofAreaSqm =
    match.roofAreaSqm !== undefined && match.roofAreaSqm >= 1
      ? Math.round(match.roofAreaSqm)
      : 0;
  for (const e of entries) {
    if (
      (e.keyLower.includes('roof') || e.keyLower.includes('penthouse terrace')) &&
      !e.keyLower.includes('price') &&
      !e.keyLower.includes('rate') &&
      !e.keyLower.includes('view')
    ) {
      const n = parseRawRowNumber(e.val);
      roofAreaSqm = n && n >= 1 && n <= 1000 ? Math.round(n) : 0;
      break;
    }
  }

  // 2. Garden Area: Strictly 0 unless an explicit positive garden area (>= 1 m²) is recorded
  let gardenAreaSqm =
    match.gardenAreaSqm !== undefined && match.gardenAreaSqm >= 1
      ? Math.round(match.gardenAreaSqm)
      : 0;
  for (const e of entries) {
    if (
      e.keyLower.includes('garden') &&
      !e.keyLower.includes('price') &&
      !e.keyLower.includes('rate') &&
      !e.keyLower.includes('view')
    ) {
      const n = parseRawRowNumber(e.val);
      gardenAreaSqm = n && n >= 1 && n <= 2000 ? Math.round(n) : 0;
      break;
    }
  }

  // 2b. Land Area: Strictly 0 unless an explicit positive land area (>= 1 m²) is recorded (Sophia Villas)
  let landAreaSqm =
    match.landAreaSqm !== undefined && match.landAreaSqm >= 1
      ? Math.round(match.landAreaSqm)
      : 0;
  for (const e of entries) {
    if (
      (e.keyLower.includes('land') || e.keyLower.includes('plot')) &&
      !e.keyLower.includes('price') &&
      !e.keyLower.includes('rate') &&
      !e.keyLower.includes('lord')
    ) {
      const n = parseRawRowNumber(e.val);
      if (n && n >= 1 && n <= 5000) {
        landAreaSqm = Math.round(n);
      }
      break;
    }
  }

  // 3. Gross Built-Up Area (prioritizing Gross BUA over Net/Indoor)
  const findBuaInRaw = (
    predicate: (k: string) => boolean
  ): number | undefined => {
    for (const e of entries) {
      if (e.keyLower.startsWith('col_')) continue;
      if (predicate(e.keyLower)) {
        const n = parseRawRowNumber(e.val);
        if (n && n >= 25 && n <= 600) return n;
      }
    }
    return undefined;
  };

  const rawGrossBua =
    findBuaInRaw(
      (k) =>
        k.includes('gross') &&
        !k.includes('price') &&
        !k.includes('rate')
    ) ??
    findBuaInRaw(
      (k) =>
        (k === 'bua' ||
          k.includes('bua') ||
          k.includes('built up') ||
          k.includes('built-up')) &&
        !k.includes('net') &&
        !k.includes('price') &&
        !k.includes('rate')
    ) ??
    findBuaInRaw(
      (k) =>
        (k === 'area' ||
          k.includes('unit area') ||
          k.includes('area') ||
          k.includes('sqm') ||
          k.includes('m2') ||
          k.includes('m²')) &&
        !k.includes('net') &&
        !k.includes('indoor') &&
        !k.includes('roof') &&
        !k.includes('garden') &&
        !k.includes('terrace') &&
        !k.includes('land') &&
        !k.includes('plot') &&
        !k.includes('open') &&
        !k.includes('price') &&
        !k.includes('rate')
    );

  const builtUpAreaSqm = rawGrossBua ?? match.builtUpAreaSqm;

  // 4. Bedrooms & Unit Typology
  let bedrooms: number | undefined = match.bedrooms;
  for (const e of entries) {
    if (
      e.keyLower.includes('bedroom') ||
      e.keyLower === 'beds' ||
      e.keyLower === 'br' ||
      e.keyLower === 'rooms' ||
      e.keyLower.includes('no. of bed')
    ) {
      if (e.valLower.includes('studio')) {
        bedrooms = 0;
      } else {
        const n = parseRawRowNumber(e.val);
        if (n !== undefined && n >= 0 && n <= 6) {
          bedrooms = Math.round(n);
        }
      }
      break;
    }
  }

  let rawTypeText = match.unitType || '';
  for (const e of entries) {
    if (
      e.keyLower.includes('unit type') ||
      e.keyLower.includes('property type') ||
      e.keyLower.includes('typology') ||
      e.keyLower === 'type' ||
      e.keyLower.includes('layout')
    ) {
      if (e.val) {
        rawTypeText = `${rawTypeText} ${e.val}`.trim();
      }
    }
  }
  const typeLower = rawTypeText.toLowerCase();
  if (bedrooms === undefined) {
    if (
      typeLower.includes('studio') ||
      typeLower.includes('type c') ||
      typeLower.includes('0 bed') ||
      typeLower.includes('0br')
    ) {
      bedrooms = 0;
    } else if (
      typeLower.includes('2 bed') ||
      typeLower.includes('2-bed') ||
      typeLower.includes('2bed') ||
      typeLower.includes('2br') ||
      typeLower.includes('two bed') ||
      typeLower.includes('two-bed') ||
      typeLower.includes('type a')
    ) {
      bedrooms = 2;
    } else if (
      typeLower.includes('1 bed') ||
      typeLower.includes('1-bed') ||
      typeLower.includes('1bed') ||
      typeLower.includes('1br') ||
      typeLower.includes('one bed') ||
      typeLower.includes('one-bed') ||
      typeLower.includes('type b') ||
      typeLower.includes('type d')
    ) {
      bedrooms = 1;
    } else if (builtUpAreaSqm !== undefined) {
      if (builtUpAreaSqm <= 63) bedrooms = 0;
      else if (builtUpAreaSqm <= 92) bedrooms = 1;
      else bedrooms = 2;
    }
  }

  // 5. Floor & Court / Building Model
  let floor = match.floor;
  if (!floor) {
    for (const e of entries) {
      if (e.keyLower === 'floor' || e.keyLower.includes('floor') || e.keyLower === 'level') {
        if (e.val) {
          floor = e.val;
          break;
        }
      }
    }
  }

  let court: string | undefined;
  let buildingModel: string | undefined = match.buildingName;
  for (const e of entries) {
    if (e.keyLower === 'court' || e.keyLower === 'zone' || e.keyLower.includes('court')) {
      const cleaned = e.val.replace(/^(zone|enclave|court)\s*/i, '').trim();
      if (cleaned && /^[A-Z0-9]{1,3}$/i.test(cleaned)) {
        const up = cleaned.toUpperCase();
        court = up === 'G' ? 'Court G' : `Court ${up}`;
      }
    }
    if (
      !buildingModel &&
      (e.keyLower === 'model' ||
        e.keyLower === 'building name' ||
        e.keyLower === 'building type')
    ) {
      if (/alexandra|sophia|isabella|daniela/i.test(e.val)) {
        buildingModel = e.val;
      }
    }
  }

  return {
    builtUpAreaSqm,
    landAreaSqm,
    roofAreaSqm,
    gardenAreaSqm,
    bedrooms,
    unitType: match.unitType,
    floor,
    court,
    buildingModel,
  };
}

/**
 * Known verified primary developer baseline specs for Veranda Resort units,
 * with automatic unit-code & rawRow parsing for any unit entered or synced from Google Drive.
 */
export function buildPrimaryUnitDetails(
  unitNoInput: string,
  planOverrides?: Partial<PaymentPlanConfig>,
  mastersheetMatch?: MastersheetUnitMatch | null
): UnitDetails {
  const cleanUnitNo = (mastersheetMatch?.unitNo || unitNoInput || DEFAULT_UNIT_NO)
    .trim()
    .toUpperCase();

  const enriched = enrichMastersheetMatch(mastersheetMatch);

  const codeParts = cleanUnitNo.split(/[-\s]+/);
  const rawBuildingFromMatch = (mastersheetMatch?.buildingCode || '').trim().toUpperCase();
  const inferredBuildingCode =
    rawBuildingFromMatch && /^[A-Z]{1,3}\d{1,3}$/.test(rawBuildingFromMatch)
      ? rawBuildingFromMatch
      : codeParts.length > 1
      ? codeParts[0]
      : 'GA11';
  const unitSuffix = codeParts.length > 1 ? codeParts[codeParts.length - 1] : cleanUnitNo;

  const isSecondFloorLevel = unitSuffix.startsWith('2');
  const isGroundFloor =
    unitSuffix.startsWith('0') ||
    /\bground\b|\bgf\b/i.test(enriched.floor || '');

  const isSophiaBuilding =
    (inferredBuildingCode.length >= 2 && inferredBuildingCode[1] === 'S') ||
    /^GS[-\s]?\d+/i.test(cleanUnitNo) ||
    /sophia/i.test(enriched.buildingModel || '');
  const isDanielaModel =
    inferredBuildingCode.toUpperCase().startsWith('ED') ||
    /daniela/i.test(enriched.buildingModel || '');
  const isIsabellaModel =
    inferredBuildingCode.toUpperCase().startsWith('DI') ||
    inferredBuildingCode.toUpperCase().startsWith('EI') ||
    /isabella/i.test(enriched.buildingModel || '');
  const isAlexandraGroundTypeA =
    !isSophiaBuilding && !isDanielaModel && !isIsabellaModel && isGroundFloor;

  const suffixBayNum = Number(unitSuffix.slice(-2)) || 1;
  const isCornerLeft = unitSuffix.endsWith('4');
  const isCornerRight = unitSuffix.endsWith('1');
  const isCenterLeft = unitSuffix.endsWith('3');
  const isCenterRight = unitSuffix.endsWith('2');

  const roofAreaSqm = mastersheetMatch
    ? enriched.roofAreaSqm ?? (isSophiaBuilding ? 57 : 0)
    : isSophiaBuilding
    ? 57
    : isDanielaModel
    ? isSecondFloorLevel && suffixBayNum >= 1 && suffixBayNum <= 7
      ? 55
      : 0
    : isIsabellaModel
    ? isSecondFloorLevel
      ? 66
      : 0
    : isSecondFloorLevel && (isCornerLeft || isCornerRight)
    ? 75
    : 0;

  const isStudioUnit =
    isSophiaBuilding || isAlexandraGroundTypeA || isIsabellaModel
      ? false
      : enriched.bedrooms !== undefined
      ? enriched.bedrooms === 0
      : isDanielaModel
      ? isSecondFloorLevel
        ? suffixBayNum >= 8
        : suffixBayNum >= 7
      : (isCenterLeft || isCenterRight) && roofAreaSqm === 0;

  const isSecondFloorPenthouse = !isSophiaBuilding && roofAreaSqm > 0;

  const builtUpAreaSqm =
    enriched.builtUpAreaSqm ??
    (isSophiaBuilding
      ? 284
      : isIsabellaModel
      ? 112
      : isDanielaModel
      ? isStudioUnit
        ? 54
        : 85
      : isAlexandraGroundTypeA
      ? 125
      : isStudioUnit
      ? 54
      : isSecondFloorPenthouse
      ? 81
      : 73);

  const gardenAreaSqm = mastersheetMatch
    ? enriched.gardenAreaSqm ?? (isSophiaBuilding ? 152 : 0)
    : isSophiaBuilding
    ? 152
    : isGroundFloor
    ? isDanielaModel
      ? isStudioUnit
        ? 22
        : 52
      : isIsabellaModel
      ? 47
      : isStudioUnit
      ? 32
      : 48
    : 0;

  const sophiaLandAreaMap: Record<string, number> = {
    'GS-16': 269,
    'GS-17': 269,
    'GS-18': 269,
    'GS-19': 318,
    'GS-20': 346,
    'GS-21': 331,
    'GS-22': 317,
    'GS-23': 275,
    'GS-24': 275,
    'GS-25': 275,
    'GS-26': 318,
  };

  const landAreaSqm =
    enriched.landAreaSqm && enriched.landAreaSqm > 0
      ? enriched.landAreaSqm
      : isSophiaBuilding
      ? sophiaLandAreaMap[cleanUnitNo] ?? 275
      : 0;

  const totalAreaSqm = builtUpAreaSqm + roofAreaSqm + gardenAreaSqm;

  const sophiaBasePriceMap: Record<string, number> = {
    'GS-16': 27373500,
    'GS-17': 27373500,
    'GS-18': 27373500,
    'GS-19': 29089500,
    'GS-20': 29628500,
    'GS-21': 29743175,
    'GS-22': 29469825,
    'GS-23': 26045250,
    'GS-24': 28649775,
    'GS-25': 28649775,
    'GS-26': 29489350,
  };

  // Verified Selena Development Base Price baselines (prior to syncing live Column AJ from Mastersheet)
  const defaultPriceEGP = isSophiaBuilding
    ? sophiaBasePriceMap[cleanUnitNo] ?? 26045250
    : isAlexandraGroundTypeA
    ? 12450000
    : isStudioUnit
    ? isGroundFloor
      ? 6215000
      : 5819184
    : isSecondFloorPenthouse
    ? 10164448
    : isGroundFloor
    ? 9450000
    : 8630952;

  const unitPriceEGP = Math.round(
    planOverrides?.unitPriceEGP ??
      mastersheetMatch?.unitPriceEGP ??
      defaultPriceEGP
  );

  // Discount & Final Price resolution (Payment Plan uses Final Price)
  const paymentMode: 'installments' | 'cash' =
    planOverrides?.paymentMode === 'cash' ? 'cash' : 'installments';
  const isCash = paymentMode === 'cash';
  const cashPct = Math.min(100, Math.max(0, planOverrides?.cashDiscountPercent ?? 30));
  let discountPercent = 0;
  let discountEGP = 0;
  let finalPriceEGP = unitPriceEGP;

  if (isCash) {
    // Cash: standard cash discount off the base price, whole amount payable at contract.
    discountPercent = cashPct;
    discountEGP = Math.round(unitPriceEGP * (cashPct / 100));
    finalPriceEGP = Math.max(0, unitPriceEGP - discountEGP);
  } else if (
    planOverrides?.finalPriceEGP !== undefined &&
    Number.isFinite(planOverrides.finalPriceEGP)
  ) {
    finalPriceEGP = Math.max(0, Math.round(planOverrides.finalPriceEGP));
    discountEGP = Math.max(0, unitPriceEGP - finalPriceEGP);
    discountPercent =
      unitPriceEGP > 0
        ? Number(((discountEGP / unitPriceEGP) * 100).toFixed(2))
        : 0;
  } else if (
    planOverrides?.discountEGP !== undefined &&
    Number.isFinite(planOverrides.discountEGP)
  ) {
    discountEGP = Math.min(
      unitPriceEGP,
      Math.max(0, Math.round(planOverrides.discountEGP))
    );
    finalPriceEGP = Math.max(0, unitPriceEGP - discountEGP);
    discountPercent =
      unitPriceEGP > 0
        ? Number(((discountEGP / unitPriceEGP) * 100).toFixed(2))
        : 0;
  } else if (
    planOverrides?.discountPercent !== undefined &&
    Number.isFinite(planOverrides.discountPercent)
  ) {
    discountPercent = Math.min(
      100,
      Math.max(0, Number(planOverrides.discountPercent))
    );
    discountEGP = Math.round(unitPriceEGP * (discountPercent / 100));
    finalPriceEGP = Math.max(0, unitPriceEGP - discountEGP);
  }

  const hasExplicitDownPaymentEGP =
    isCash ||
    (planOverrides?.downPaymentEGP !== undefined &&
      Number.isFinite(planOverrides.downPaymentEGP));

  const downPaymentEGP = hasExplicitDownPaymentEGP
    ? isCash
      ? finalPriceEGP
      : Math.min(
          finalPriceEGP,
          Math.max(0, Math.round(planOverrides!.downPaymentEGP!))
        )
    : Math.round(
        finalPriceEGP *
          ((planOverrides?.downPaymentPercent ??
            mastersheetMatch?.downPaymentPercent ??
            15) /
            100)
      );

  const downPaymentPercent = hasExplicitDownPaymentEGP
    ? finalPriceEGP > 0
      ? Number(((downPaymentEGP / finalPriceEGP) * 100).toFixed(2))
      : 0
    : planOverrides?.downPaymentPercent ??
      mastersheetMatch?.downPaymentPercent ??
      15;

  const installmentFrequency: InstallmentFrequency =
    planOverrides?.installmentFrequency ?? 'Quarterly';
  const freqMeta = getInstallmentFrequencyMeta(installmentFrequency);

  const baseYears =
    planOverrides?.installmentYears ??
    mastersheetMatch?.installmentYears ??
    6;

  const hasExplicitInstallmentsCount =
    planOverrides?.installmentsCount !== undefined &&
    Number.isFinite(planOverrides.installmentsCount);

  const installmentsCount = Math.max(
    1,
    Math.round(
      hasExplicitInstallmentsCount
        ? planOverrides!.installmentsCount!
        : planOverrides?.installmentYears !== undefined ||
          planOverrides?.installmentFrequency !== undefined
        ? baseYears * freqMeta.perYear
        : mastersheetMatch?.totalQuarters && installmentFrequency === 'Quarterly'
        ? mastersheetMatch.totalQuarters
        : baseYears * freqMeta.perYear
    )
  );

  const installmentYears =
    planOverrides?.installmentYears !== undefined && !hasExplicitInstallmentsCount
      ? Number(planOverrides.installmentYears.toFixed(2))
      : Number(((installmentsCount * freqMeta.months) / 12).toFixed(2));

  // First instalment always starts 3 months after Contract Date regardless of frequency
  const firstInstallmentMonthsOffset = 3;

  const maintenancePercent =
    planOverrides?.maintenancePercent ??
    mastersheetMatch?.maintenancePercent ??
    10;

  const contractDate = planOverrides?.contractDate || getBrowserTodayIso();
  const parsedContractDate = addMonthsSafe(contractDate, 0);
  const formattedContractDate = formatReadableDate(parsedContractDate);

  const remainingPercent = Number(Math.max(0, 100 - downPaymentPercent).toFixed(2));
  const installmentsTotalEGP = Math.max(0, finalPriceEGP - downPaymentEGP);
  const quarterlyInstallmentEGP = Math.round(
    installmentsTotalEGP / Math.max(1, installmentsCount)
  );
  // Maintenance is always calculated from the Base Price (unitPriceEGP)
  const maintenanceDepositEGP = Math.round(
    unitPriceEGP * (maintenancePercent / 100)
  );

  const bedrooms =
    enriched.bedrooms ??
    (isSophiaBuilding ? 5 : isAlexandraGroundTypeA || isIsabellaModel ? 2 : isStudioUnit ? 0 : 1);
  const bathrooms = isSophiaBuilding ? 6 : isAlexandraGroundTypeA || isIsabellaModel || bedrooms >= 2 ? 2 : 1;

  const canonicalUnitType = isSophiaBuilding
    ? '5-Bedroom Coastal Villa (Sophia)'
    : isAlexandraGroundTypeA
    ? gardenAreaSqm > 0
      ? '2-Bedroom Garden Residence (Type A)'
      : '2-Bedroom Residence (Type A)'
    : isStudioUnit
    ? gardenAreaSqm > 0
      ? 'Studio Garden Residence (Type C)'
      : 'Studio Residence (Type C)'
    : isSecondFloorPenthouse
    ? '1-Bedroom Penthouse (Type D)'
    : bedrooms >= 2
    ? '2-Bedroom Residence (Type A)'
    : gardenAreaSqm > 0
    ? '1-Bedroom Garden Residence'
    : '1-Bedroom Residence (Type B)';

  const rawSheetType = (enriched.unitType || '').trim();
  const danielaTypeCode: 'F1' | 'F2' | 'E1' | 'E2' | 'E3' = isStudioUnit
    ? isGroundFloor
      ? 'F1'
      : 'F2'
    : isGroundFloor
    ? 'E1'
    : isSecondFloorLevel || roofAreaSqm > 0
    ? 'E3'
    : 'E2';
  const inferredTypeCode = isIsabellaModel
    ? isGroundFloor
      ? 'Type I1'
      : isSecondFloorLevel || roofAreaSqm > 0
      ? 'Type I3'
      : 'Type I2'
    : isDanielaModel
    ? `Type ${danielaTypeCode}`
    : isSophiaBuilding
    ? ''
    : isAlexandraGroundTypeA
    ? 'Type A'
    : isStudioUnit || bedrooms === 0
    ? 'Type C'
    : isSecondFloorPenthouse
    ? 'Type D'
    : 'Type B';

  const unitDescPrefix = isSophiaBuilding
    ? 'Coastal Villa'
    : isIsabellaModel
    ? isGroundFloor
      ? '2-Bedroom Pool & Garden'
      : isSecondFloorLevel || roofAreaSqm > 0
      ? '2-Bedroom Penthouse'
      : '2-Bedroom Residence'
    : isDanielaModel
    ? isStudioUnit
      ? isGroundFloor
        ? 'Studio Garden Residence'
        : 'Studio Residence'
      : isGroundFloor
      ? '1-Bedroom Garden Residence'
      : isSecondFloorLevel || roofAreaSqm > 0
      ? '1-Bedroom Penthouse'
      : '1-Bedroom Residence'
    : isAlexandraGroundTypeA || bedrooms >= 2
    ? `${Math.max(2, bedrooms)}-Bedroom`
    : isStudioUnit || bedrooms === 0
    ? 'Studio'
    : isSecondFloorPenthouse
    ? '1-Bedroom Penthouse'
    : '1-Bedroom';

  const unitType =
    rawSheetType &&
    !/^(chalet|apartment|unit|alexandra|sophia|isabella|daniela)$/i.test(rawSheetType)
      ? /^type\b/i.test(rawSheetType)
        ? `${unitDescPrefix} · ${rawSheetType}`
        : /\btype\s*[a-z0-9]+/i.test(rawSheetType)
        ? rawSheetType
        : inferredTypeCode
        ? `${unitDescPrefix} · ${inferredTypeCode}`
        : rawSheetType
      : inferredTypeCode
      ? `${unitDescPrefix} · ${inferredTypeCode}`
      : canonicalUnitType;

  const positionLabel = isAlexandraGroundTypeA
    ? isCornerRight
      ? 'Right Ground Unit'
      : 'Left Ground Unit'
    : isCornerLeft
    ? 'Left Corner Unit'
    : isCornerRight
    ? 'Right Corner Unit'
    : isCenterLeft
    ? 'Center-Left Unit'
    : isCenterRight
    ? 'Center-Right Unit'
    : 'Center Courtyard Unit';

  const rawFloor = (enriched.floor || '').trim();
  const floor =
    rawFloor && !(roofAreaSqm === 0 && /roof/i.test(rawFloor))
      ? rawFloor
      : isSophiaBuilding
      ? 'Ground, First & Roof'
      : isSecondFloorPenthouse
      ? 'Second Floor + Private Roof'
      : isSecondFloorLevel
      ? 'Second Floor (with Terrace)'
      : gardenAreaSqm > 0 || isGroundFloor
      ? 'Ground Floor + Private Garden'
      : 'First Floor (with Terrace)';

  const building = formatBuildingDisplayName(
    inferredBuildingCode,
    enriched.buildingModel
  );
  const court = enriched.court || getCourtForBuilding(inferredBuildingCode);

  const getOrientationAndView = (): string => {
    const bldg = inferredBuildingCode.toUpperCase();

    // Magnetic North on Veranda Masterplan (10.08.2025) points Left (←):
    // Left = North, Up = East (Red Sea / Golf Course), Right = South, Down = West
    if (bldg === 'GA10' || bldg === 'GA11') {
      return gardenAreaSqm > 0 || isGroundFloor
        ? 'South-East'
        : 'South-East (Sea View)';
    }

    if (bldg === 'GA12' || bldg === 'GA13') {
      return isCornerLeft
        ? 'North-West / South-West · Pool & Gardens'
        : 'North-West · Courtyard Pool & Gardens';
    }

    if (bldg === 'GA08' || bldg === 'GA09') {
      return isCornerLeft
        ? 'East / North · Courtyard Pool & Gardens'
        : 'East · Courtyard Pool & Gardens';
    }

    if (bldg === 'GA14' || bldg === 'GA15' || bldg === 'GA16') {
      return isCornerLeft
        ? 'South-East / North-East · Gardens & Open View'
        : 'South-East · Landscaped Gardens';
    }

    if (bldg.startsWith('GA')) {
      return isCornerLeft
        ? 'South-East / North-East · Palm Lagoon & Gardens'
        : 'South-East · Palm Lagoon & Gardens';
    }

    if (bldg.startsWith('FA')) {
      return 'North-West · Main Lagoon & Gardens';
    }

    if (bldg.startsWith('ED') || bldg.startsWith('DI') || bldg.startsWith('EI')) {
      return 'East · Central Clubhouse Lagoons & Promenade';
    }

    if (bldg.startsWith('EA')) {
      return 'Courtyard Pool & Landscaped Gardens';
    }

    return 'North / East · Courtyard Pool & Gardens';
  };

  const resolvedDefaultView = mastersheetMatch?.view || getOrientationAndView();
  const view =
    planOverrides?.viewOverride?.trim() ||
    (gardenAreaSqm > 0 || isGroundFloor
      ? resolvedDefaultView.replace(/\s*\(sea view\)/gi, '').trim()
      : resolvedDefaultView);

  const overrideDeliverySpec = planOverrides?.deliveryDateLabel?.trim();
  const resolvedDelivery = overrideDeliverySpec
    ? resolveScheduledDelivery(
        contractDate,
        overrideDeliverySpec,
        planOverrides?.deliveryMonths ?? mastersheetMatch?.deliveryMonths,
        true
      )
    : planOverrides?.deliveryMonths
    ? resolveScheduledDelivery(contractDate, undefined, planOverrides.deliveryMonths)
    : resolveScheduledDelivery(
        contractDate,
        mastersheetMatch?.deliveryDate,
        mastersheetMatch?.deliveryMonths
      );

  const deliveryDate = resolvedDelivery.deliveryIsoDate;
  const formattedDeliveryDate = resolvedDelivery.formattedDeliveryDate;
  const deliveryMonths = resolvedDelivery.deliveryMonths;

  const schedule = isCash
    ? []
    : generatePrimaryPaymentSchedule(
        installmentsTotalEGP,
        installmentsCount,
        contractDate,
        firstInstallmentMonthsOffset,
        deliveryDate,
        installmentFrequency,
        planOverrides?.annualPaymentsCount,
        planOverrides?.annualPaymentAmount,
        planOverrides?.annualPaymentStartDate
      );

  const preDeliveryItems = schedule.filter((it) => !it.postDelivery);
  const preDeliveryInstallmentsCount = preDeliveryItems.length;
  const postDeliveryInstallmentsCount =
    schedule.length - preDeliveryInstallmentsCount;
  const preDeliveryInstallmentsSumEGP = preDeliveryItems.reduce(
    (sum, it) => sum + it.amountEGP,
    0
  );
  const paidByDeliveryEGP = downPaymentEGP + preDeliveryInstallmentsSumEGP;
  const paidByDeliveryPercent = Number(
    ((paidByDeliveryEGP / Math.max(1, finalPriceEGP)) * 100).toFixed(1)
  );
  const postDeliveryBalanceEGP = Math.max(0, finalPriceEGP - paidByDeliveryEGP);
  const postDeliveryPercent = Number(
    Math.max(0, 100 - paidByDeliveryPercent).toFixed(1)
  );

  const cashDiscountPercent = cashPct;
  const cashPriceEGP = isCash
    ? finalPriceEGP
    : Math.round(unitPriceEGP * (1 - cashDiscountPercent / 100));

  const paymentPlanSummary = isCash
    ? `Cash Payment · ${cashDiscountPercent}% Cash Discount · Full Payment at Contract`
    : planOverrides?.paymentPlanLabel ||
    mastersheetMatch?.paymentPlanLabel ||
    `${downPaymentPercent}% Down Payment · ${installmentsCount} Equal ${freqMeta.adjective} Instalments (${installmentYears} Years, 0% Interest)`;

  const rooms = isSophiaBuilding
    ? getSophiaVillaRooms(builtUpAreaSqm, gardenAreaSqm, roofAreaSqm)
    : isDanielaModel
    ? getDanielaRooms(danielaTypeCode)
    : isIsabellaModel
    ? getIsabellaRooms(
        isGroundFloor ? 'I1' : isSecondFloorLevel || roofAreaSqm > 0 ? 'I3' : 'I2'
      )
    : isAlexandraGroundTypeA || bedrooms >= 2
    ? getTwoBedroomTypeARooms(builtUpAreaSqm)
    : isStudioUnit
    ? getStudioTypeCRooms(builtUpAreaSqm)
    : isSecondFloorPenthouse
    ? PENTHOUSE_TYPE_D_ROOMS
    : getOneBedroomTypeBRooms(builtUpAreaSqm);

  return {
    unitNo: cleanUnitNo,
    offerType: 'Developer Offer',
    unitType,
    positionLabel,
    building,
    buildingCode: inferredBuildingCode,
    court,
    floor,
    view,
    builtUpAreaSqm,
    landAreaSqm,
    roofAreaSqm,
    gardenAreaSqm,
    totalAreaSqm,
    finishing: 'Fully Finished (Turnkey Standard)',
    bedrooms,
    bathrooms,
    deliveryDate,
    formattedDeliveryDate,
    deliveryMonths,
    contractDate,
    formattedContractDate,
    unitPriceEGP,
    discountPercent,
    discountEGP,
    finalPriceEGP,
    downPaymentPercent,
    downPaymentEGP,
    remainingPercent,
    installmentsTotalEGP,
    quarterlyInstallmentEGP,
    installmentYears,
    numberOfInstallments: isCash ? 0 : installmentsCount,
    installmentFrequency,
    installmentFrequencyMonths: freqMeta.months,
    firstInstallmentMonthsOffset,
    annualPaymentsCount: planOverrides?.annualPaymentsCount ?? 0,
    annualPaymentAmount: planOverrides?.annualPaymentAmount ?? 0,
    annualPaymentStartDate: planOverrides?.annualPaymentStartDate,
    annualPaymentsTotalEGP: (planOverrides?.annualPaymentsCount ?? 0) * (planOverrides?.annualPaymentAmount ?? 0),
    maintenancePercent,
    maintenanceDepositEGP,
    maintenanceDueDate: `${maintenancePercent}% · Due on Delivery (${formattedDeliveryDate})`,
    preDeliveryInstallmentsCount,
    postDeliveryInstallmentsCount,
    paidByDeliveryEGP,
    paidByDeliveryPercent,
    postDeliveryBalanceEGP,
    postDeliveryPercent,
    cashDiscountPercent,
    paymentMode,
    cashPriceEGP,
    paymentPlanSummary,
    schedule,
    floorPlans: getFloorPlansForUnit(cleanUnitNo, builtUpAreaSqm, roofAreaSqm, {
      isStudio: isStudioUnit,
      floorText: floor,
      buildingCode: inferredBuildingCode,
    }),
    masterplanMarker: getMasterplanMarkerForBuilding(inferredBuildingCode),
    rooms,
    amenities: RESORT_AMENITIES,
    mastersheetSource: mastersheetMatch?.source
      ? {
          ...mastersheetMatch.source,
          priceColumn:
            mastersheetMatch.priceColumnLabel || 'Base Price (Col AJ)',
          priceCellRef: mastersheetMatch.priceCellRef,
          syncedAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        }
      : undefined,
  };
}

export const PRIMARY_UNIT: UnitDetails = buildPrimaryUnitDetails(DEFAULT_UNIT_NO);
// Alias kept for backwards compatibility in imports
export const RESALE_UNIT: UnitDetails = PRIMARY_UNIT;

export const SALES_KIT_DOCUMENTS = [
  {
    page: 1,
    title: 'Alexandra Second Floor — Studio (Type C) & Penthouse (Type D)',
    description:
      'Alexandra Second Floor architectural plan showing Studio Residence (Type C — 54 m² Gross BUA) and 1-Bedroom Penthouse (Type D — 81 m² Gross BUA).',
    image: '/assets/plans/alexandra/Alexandra_Second_Floor_Plan_Redesigned.png?v=8',
  },
  {
    page: 2,
    title: 'Alexandra Ground Floor — Two-Bedrooms (Type A)',
    description:
      'Alexandra Ground Floor architectural plan showing Two-Bedroom Residences (Type A — 125 m² Gross BUA).',
    image: '/assets/plans/alexandra/Alexandra_Ground_Floor_Plan_Redesigned.png?v=8',
  },
  {
    page: 3,
    title: 'Alexandra First Floor — Residence Plans',
    description:
      'Alexandra First Floor architectural plan showing Studio (Type C) and 1-Bedroom (Type B) layouts.',
    image: '/assets/plans/alexandra/Alexandra_First_Floor_Plan_Redesigned.png?v=8',
  },
  {
    page: 4,
    title: 'Alexandra Roof Floor — Penthouse Private Rooftops (Type D)',
    description:
      'Alexandra Roof Floor architectural plan showing private rooftop terraces and timber pergolas (Type D — 75 m² Net Roof).',
    image: '/assets/plans/alexandra/Alexandra_Roof_Floor_Plan_Redesigned.png?v=8',
  },
  {
    page: 5,
    title: 'Veranda Resort — Numbered Architectural Master Plan & Location Key (01–29)',
    description:
      'High-resolution numbered architectural master plan & 29-point resort location key including Buildings GA12 & GA13, Daniela ED01, Isabella DI01/EI02, and Sophia Villas.',
    image: '/assets/plans/masterplan/Veranda_Updated_Masterplan_Map.jpg?v=19',
  },
];

export const RESALE_DOCUMENTS = SALES_KIT_DOCUMENTS;

export type PhotoFolderId = 'Phase 1' | 'Phase 2';
export type PhotoAlbumId =
  | 'Phase 1 · Delivered'
  | 'Phase 2 · Under Construction'
  | 'Amenities'
  | 'Facilities';

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  src: string;
  category: 'photography';
  folder: PhotoFolderId;
  album: PhotoAlbumId;
  aspect: 'landscape';
  courts?: string[];
}

export interface PhotoFolderMeta {
  id: PhotoFolderId;
  name: string;
  subtitle: string;
  description: string;
  coverImage: string;
  previewImages: string[];
  photoCount: number;
}

export const PHASE_1_PHOTOS: GalleryItem[] = [
  {
    id: 'phase1-aaa-0040',
    title: 'Clock Tower Piazza & Main Lagoon Aerial',
    caption:
      'Bird’s-eye perspective of Veranda’s signature terracotta clock tower, swim-up gazebo bar, and interconnected lagoon pools',
    src: '/assets/aistudio/_AAA-0040_0de91104.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'phase1-aaa-0042',
    title: 'Cascading Pool Network & Delivered Phase 1 Gardens',
    caption:
      'Elevated aerial panorama of the multi-basin swimming lagoons, pedestrian bridges, and delivered Phase 1 residential clusters',
    src: '/assets/aistudio/_AAA-0042_38357d24.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Phase 1 · Delivered',
    aspect: 'landscape',
    courts: ['A', 'B', 'C'],
  },
  {
    id: 'phase1-aaa-0066',
    title: 'Top-Down Main Lagoon & Swim-Up Pavilion',
    caption:
      'Vertical aerial view of the freeform main swimming pool, circular relaxation basin, and palm-lined sun decks',
    src: '/assets/aistudio/_AAA-0066_c48c3aed.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'phase1-aaa-0081',
    title: 'Central Croquet Lawn, Lazy-River Lagoon & Clock Tower',
    caption:
      'Aerial vista across the manicured central croquet lawn, winding lazy-river pools, and clubhouse pavilion',
    src: '/assets/aistudio/_AAA-0081_d12979b2.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'phase1-aaa-0082',
    title: 'Palm-Framed Ground-Floor Private Pools & Courtyards',
    caption:
      'Delivered Phase 1 interior courtyard featuring ground-floor private pools, pedestrian bridges, and bougainvillea-draped terraces',
    src: '/assets/aistudio/_AAA-0082_b27b50b6.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Phase 1 · Delivered',
    aspect: 'landscape',
    courts: ['A', 'B', 'C'],
  },
  {
    id: 'phase1-aaa-0099',
    title: 'Ground-Floor Private Pools & Pergola Walkways',
    caption:
      'High-angle view over the turquoise ground-floor private pools, shaded timber pergolas, and landscaped courtyard gardens',
    src: '/assets/aistudio/_AAA-0099_6b0898bd.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Phase 1 · Delivered',
    aspect: 'landscape',
    courts: ['A', 'B', 'C'],
  },
  {
    id: 'phase1-aaa-5',
    title: 'Terrace Balcony Overlooking Ground-Floor Private Pools',
    caption:
      'Private shaded pergola balcony view overlooking ground-floor private pools, date palms, and delivered Mediterranean residences',
    src: '/assets/aistudio/_AAA--5_cb2131f9.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Phase 1 · Delivered',
    aspect: 'landscape',
    courts: ['A', 'B', 'C'],
  },
  {
    id: 'phase1-aaa-14',
    title: 'Main Lagoon Pool at Sunset',
    caption:
      'Golden-hour twilight reflections across the main resort swimming pool ringed by silhouette date palms',
    src: '/assets/aistudio/_AAA--14_7d032ce8.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'phase1-aaa-5233',
    title: 'Lagoon Pedestrian Bridge & Pergola Crossing',
    caption:
      'Picturesque arched stone bridge topped with a timber pergola spanning the crystal-clear resort lagoon',
    src: '/assets/aistudio/_AAA-5233_fc8f98b7.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'phase1-aaa-5010',
    title: 'Delivered Mediterranean Residence & Poolside Palms',
    caption:
      'Classic low-rise Veranda residence framed by towering date palms, vibrant bougainvillea, and tranquil pool waters',
    src: '/assets/aistudio/_AAA-5010_dc07aac6.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Phase 1 · Delivered',
    aspect: 'landscape',
    courts: ['A', 'B', 'C'],
  },
  {
    id: 'phase1-aaa-5018',
    title: 'Arched Verandas & Cascading Bougainvillea',
    caption:
      'Architectural detail of deeply recessed arched balconies, timber roof pergolas, and crimson bougainvillea vines',
    src: '/assets/aistudio/_AAA-5018_5e450af0.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Phase 1 · Delivered',
    aspect: 'landscape',
    courts: ['A', 'B', 'C'],
  },
  {
    id: 'phase1-aaa-5231',
    title: 'Upper Terrace Pergolas & Spanish-Mediterranean Architecture',
    caption:
      'Warm stucco residential elevation with timber sun-breaker pergolas, wrought-iron railings, and tropical palms',
    src: '/assets/aistudio/_AAA-5231_fcf95ce0.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Phase 1 · Delivered',
    aspect: 'landscape',
    courts: ['A', 'B', 'C'],
  },
  {
    id: 'phase1-aaa-10',
    title: 'Illuminated Residential Facade at Dusk',
    caption:
      'Warm architectural lighting along the arched colonnades, private terraces, and paved promenade at twilight',
    src: '/assets/aistudio/_AAA--10_b8bd6410.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Phase 1 · Delivered',
    aspect: 'landscape',
    courts: ['A', 'B', 'C'],
  },
  {
    id: 'phase1-aaa-11',
    title: 'Cobblestone Resort Driveway & Palm Boulevard',
    caption:
      'Curving stone resort avenue lined with manicured hedges, glowing garden lanterns, and Phase 1 residences at dusk',
    src: '/assets/aistudio/_AAA--11_3b2d7612.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Facilities',
    aspect: 'landscape',
  },
  {
    id: 'phase1-aaa-4999',
    title: 'Central Croquet Lawn & Clubhouse Pavilion',
    caption:
      'Expansive manicured green croquet lawn with morning palm shadows looking toward the central clubhouse pavilion',
    src: '/assets/aistudio/_AAA-4999_1a8e93d1.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'phase1-aaa-5240',
    title: 'Shaded Pergola Seating by the Central Croquet Lawn',
    caption:
      'Outdoor teak garden seating beneath shaded pergolas overlooking the manicured central croquet lawn and hedged resort gardens',
    src: '/assets/aistudio/_AAA-5240_b6a6f42b.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'phase1-aaa-5079',
    title: 'Residential Wayfinding & Bougainvillea Wall',
    caption:
      'Traditional wrought-iron lantern and residential wayfinding plaque framed by warm stucco and blooming bougainvillea',
    src: '/assets/aistudio/_AAA-5079_fcd0d084.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Facilities',
    aspect: 'landscape',
  },
  {
    id: 'phase1-aaa-9',
    title: 'Wellness & Cardio Fitness Studio',
    caption:
      'Sunlit resort fitness center equipped with commercial treadmills, elliptical trainers, and floor-to-ceiling mirrors',
    src: '/assets/aistudio/_AAA--9_c2293727.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Facilities',
    aspect: 'landscape',
  },
  {
    id: 'phase1-aaa-5196',
    title: 'Fitness Club Strength & Cardio Wing',
    caption:
      'Spacious air-conditioned gymnasium featuring cardio machines, strength benches, and natural skylight illumination',
    src: '/assets/aistudio/_AAA-5196_ed1a0af1.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Facilities',
    aspect: 'landscape',
  },
  {
    id: 'phase1-aaa-5197',
    title: 'Free-Weight Area & Architectural Spiral Staircase',
    caption:
      'Modern dumbbell rack and glass-balustrade spiral staircase inside the Veranda wellness and fitness club',
    src: '/assets/aistudio/_AAA-5197_fc989efe.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Facilities',
    aspect: 'landscape',
  },
];

export const PHASE_2_PHOTOS: GalleryItem[] = [
  {
    id: 'veranda-008-sea-landscape',
    title: 'Court D & Isabella DI01 Construction Toward Sahl Hasheesh Bay',
    caption:
      'Elevated aerial view over Court D residences (DA01–DA12), Isabella DI01, and the courtyard lagoon looking east to Sahl Hasheesh Bay',
    src: '/assets/aistudio/VERANDA_008_SEA_LANDSCAPE_cca29f27.jpg',
    category: 'photography',
    folder: 'Phase 2',
    album: 'Phase 2 · Under Construction',
    aspect: 'landscape',
    courts: ['D', 'DI01'],
  },
  {
    id: 'veranda-009-sea-landscape',
    title: 'Master Phase 2 Panorama & Red Sea Coastline',
    caption:
      'Expansive aerial showcasing Court D, Central Promenade (DI01, Daniela ED01, EI02), Court E, and Court G looking across Phase 1 to the Red Sea',
    src: '/assets/aistudio/VERANDA_009_SEA_LANDSCAPE_5ac0561a.jpg',
    category: 'photography',
    folder: 'Phase 2',
    album: 'Phase 2 · Under Construction',
    aspect: 'landscape',
    courts: ['D', 'E', 'F', 'G', 'DI01', 'ED01', 'EI02'],
  },
  {
    id: 'veranda-006-sea-landscape',
    title: 'Court E & Promenade Construction Overlooking Sahl Hasheesh Bay',
    caption:
      'Direct aerial view of Court E buildings (EA01–EA12), Isabella EI02, Daniela ED01, and Court F with Sahl Hasheesh Bay across the horizon',
    src: '/assets/aistudio/VERANDA_006_SEA_LANDSCAPE.jpg',
    category: 'photography',
    folder: 'Phase 2',
    album: 'Phase 2 · Under Construction',
    aspect: 'landscape',
    courts: ['E', 'F', 'ED01', 'EI02'],
  },
  {
    id: 'veranda-007-sea-landscape',
    title: 'Promenade, Court E & Court F Aerial Toward the Red Sea',
    caption:
      'Panoramic view of Daniela ED01, Isabella DI01 & EI02, Court E, and Court F rising immediately beside the delivered Clubhouse lagoons',
    src: '/assets/aistudio/VERANDA_007_SEA_LANDSCAPE.jpg',
    category: 'photography',
    folder: 'Phase 2',
    album: 'Phase 2 · Under Construction',
    aspect: 'landscape',
    courts: ['E', 'F', 'D', 'ED01', 'EI02', 'DI01'],
  },
  {
    id: 'veranda-010-sea-landscape',
    title: 'Court G, Court F & Delivered Sophia Villas Aerial',
    caption:
      'Aerial progress view of Court G (GA01–GA16), Court F (FA01–FA08), and Court E adjacent to delivered Sophia Villas and Red Sea mountains',
    src: '/assets/aistudio/VERANDA_010_SEA_LANDSCAPE_720de2d2.jpg',
    category: 'photography',
    folder: 'Phase 2',
    album: 'Phase 2 · Under Construction',
    aspect: 'landscape',
    courts: ['G', 'F', 'E'],
  },
  {
    id: 'veranda-011-sea-landscape',
    title: 'Court G, Court F & Delivered Phase 1 Courts Aerial',
    caption:
      'Elevated view showing Court G and Court F construction directly adjoining the lush delivered Phase 1 courts, pools, and sports facilities',
    src: '/assets/aistudio/VERANDA_011_SEA_LANDSCAPE_d75ec772.jpg',
    category: 'photography',
    folder: 'Phase 2',
    album: 'Phase 2 · Under Construction',
    aspect: 'landscape',
    courts: ['G', 'F', 'ED01', 'DI01'],
  },
  {
    id: 'veranda-012-sea-landscape',
    title: 'Central Promenade (DI01 · ED01 · EI02), Court F & Court G',
    caption:
      'Close-up construction progress across Isabella DI01, Daniela ED01, Isabella EI02, Court F, and Court G bordering the delivered lagoons',
    src: '/assets/aistudio/VERANDA_012_SEA_LANDSCAPE_ac726551.jpg',
    category: 'photography',
    folder: 'Phase 2',
    album: 'Phase 2 · Under Construction',
    aspect: 'landscape',
    courts: ['G', 'F', 'E', 'D', 'ED01', 'DI01', 'EI02'],
  },
  {
    id: 'veranda-005-aerial',
    title: 'Clubhouse Lagoons, Clock Tower & Promenade Construction',
    caption:
      'Turquoise Clubhouse pools and Central Croquet Lawn directly fronting Isabella DI01, Daniela ED01, Isabella EI02, and Court E',
    src: '/assets/aistudio/VERANDA_005_AERIAL.jpg',
    category: 'photography',
    folder: 'Phase 2',
    album: 'Phase 2 · Under Construction',
    aspect: 'landscape',
    courts: ['D', 'E', 'ED01', 'DI01', 'EI02'],
  },
  {
    id: 'veranda-003-aerial',
    title: 'Clock Tower Piazza, Lagoons & Phase 2 Promenade',
    caption:
      'Aerial view of the delivered Clubhouse colonnade, cascading pools, and surrounding Phase 2 residential buildings under construction',
    src: '/assets/aistudio/VERANDA_003_AERIAL.jpg',
    category: 'photography',
    folder: 'Phase 2',
    album: 'Phase 2 · Under Construction',
    aspect: 'landscape',
    courts: ['D', 'E', 'F', 'ED01', 'DI01', 'EI02'],
  },
  {
    id: 'veranda-002-aerial',
    title: 'Cascading Clubhouse Pools, Ground-Floor Private Pools & Gardens',
    caption:
      'Vibrant overhead view of Veranda’s delivered multi-tier swimming lagoons, ground-floor private pools, and blooming bougainvillea',
    src: '/assets/aistudio/VERANDA_002_AERIAL.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'veranda-014-architecture',
    title: 'il Punto Restaurant & Clock Tower Piazza',
    caption:
      'Outdoor dining terrace and shaded wooden pergolas at il Punto Restaurant beneath Veranda’s signature clock tower',
    src: '/assets/aistudio/VERANDA_014_ARCHITECTURE_1a7599b9.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Facilities',
    aspect: 'landscape',
  },
  {
    id: 'veranda-022-pool',
    title: 'Main Lagoon Pool & Sunken Gazebo Pool Bar',
    caption:
      'Crystal-clear main swimming lagoon featuring the tiled gazebo swim-up bar and iconic resort clock tower',
    src: '/assets/aistudio/VERANDA_022_POOL_a1a10a15.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'veranda-024-pool',
    title: 'Central Croquet Lawn & Interconnected Lagoons',
    caption:
      'Expansive green croquet lawn, towering date palms, and winding turquoise pools at the heart of the resort',
    src: '/assets/aistudio/VERANDA_024_POOL_de3a86a3.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'veranda-025-pool',
    title: 'Clubhouse Colonnade & Freeform Swimming Pool',
    caption:
      'Top-down aerial view of the main resort pool, sunbed decks, swim-up pavilion, and curved clubhouse terrace',
    src: '/assets/aistudio/VERANDA_025_POOL_390d76fa.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'veranda-026-pool',
    title: 'Sun-Shelf Lounge & Swim-Up Pool Pavilion',
    caption:
      'Inviting shallow sun-shelf waters and poolside lounging decks surrounded by warm Mediterranean architecture',
    src: '/assets/aistudio/VERANDA_026_POOL_eedee941.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
  {
    id: 'veranda-027-pool',
    title: 'Tiered Circular Pool & Ground-Floor Private Pools',
    caption:
      'Tiered circular relaxation pools, wooden sun decks, and tranquil ground-floor private pools fronting the delivered residences',
    src: '/assets/aistudio/VERANDA_027_POOL_99c464a2.jpg',
    category: 'photography',
    folder: 'Phase 1',
    album: 'Amenities',
    aspect: 'landscape',
  },
];

export const PHOTO_FOLDERS: PhotoFolderMeta[] = [
  {
    id: 'Phase 1',
    name: 'Phase 1 · Delivered',
    subtitle: 'Delivered Residences, Lagoons & Amenities',
    description:
      'On-ground and aerial photography of delivered Phase 1 architecture, bougainvillea courtyards, ground-floor private pools, il Punto Restaurant, and wellness club.',
    coverImage: '/assets/aistudio/_AAA-0040_0de91104.jpg',
    previewImages: [
      '/assets/aistudio/_AAA-0040_0de91104.jpg',
      '/assets/aistudio/_AAA--5_cb2131f9.jpg',
      '/assets/aistudio/_AAA-5233_fc8f98b7.jpg',
    ],
    photoCount: [...PHASE_1_PHOTOS, ...PHASE_2_PHOTOS].filter((p) => p.folder === 'Phase 1').length,
  },
  {
    id: 'Phase 2',
    name: 'Phase 2 · Under Construction',
    subtitle: 'Court G, Courts D–F & Promenade Progress Aerials',
    description:
      'High-altitude Red Sea coastline panoramas and real construction progress photography across Court G, Courts D, E, F, Daniela ED01, and Isabella DI01/EI02.',
    coverImage: '/assets/aistudio/VERANDA_008_SEA_LANDSCAPE_cca29f27.jpg',
    previewImages: [
      '/assets/aistudio/VERANDA_008_SEA_LANDSCAPE_cca29f27.jpg',
      '/assets/aistudio/VERANDA_006_SEA_LANDSCAPE.jpg',
      '/assets/aistudio/VERANDA_010_SEA_LANDSCAPE_720de2d2.jpg',
    ],
    photoCount: PHASE_2_PHOTOS.filter((p) => p.folder === 'Phase 2').length,
  },
];

export const GALLERY_PHOTOS: GalleryItem[] = [
  ...PHASE_1_PHOTOS,
  ...PHASE_2_PHOTOS,
];

export const FEATURED_9_GALLERY_PHOTOS: GalleryItem[] = [
  PHASE_1_PHOTOS[0], // Clock Tower Piazza & Main Lagoon Aerial
  PHASE_2_PHOTOS[11], // Main Lagoon Pool & Sunken Gazebo Pool Bar (VERANDA_022)
  PHASE_2_PHOTOS[10], // il Punto Restaurant & Clock Tower Piazza (VERANDA_014)
  PHASE_1_PHOTOS[8], // Lagoon Pedestrian Bridge & Pergola Crossing (_AAA-5233)
  PHASE_1_PHOTOS[9], // Delivered Mediterranean Residence & Poolside Palms (_AAA-5010)
  PHASE_2_PHOTOS[0], // Court D & Isabella DI01 Toward Sahl Hasheesh Bay
  PHASE_2_PHOTOS[2], // Court E & Promenade Overlooking Sahl Hasheesh Bay
  PHASE_2_PHOTOS[4], // Court G, Court F & Delivered Sophia Villas
  PHASE_1_PHOTOS[6], // Terrace Balcony Overlooking Ground-Floor Private Pools
];

/**
 * Curated A-List of visually audited, high-impact landscape delivered Veranda shots
 * (turquoise lagoons, swim-up gazebo, lush palm gardens, pergola bridge, il Punto Restaurant).
 */
const CURATED_DELIVERED_HERO_IDS = [
  'phase1-aaa-0040',
  'veranda-022-pool',
  'veranda-024-pool',
  'veranda-025-pool',
  'veranda-014-architecture',
  'phase1-aaa-5233',
  'phase1-aaa-5010',
  'phase1-aaa-0042',
  'phase1-aaa-0066',
  'phase1-aaa-14',
  'veranda-027-pool',
];

function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = (Math.abs(Math.floor(seed)) || 1) >>> 0;
  const nextRand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Dynamically selects 2 rows of 3 visually evaluated landscape photographs (6 total)
 * for the end of every Unit Proposal, shuffling combinations on each fresh generation:
 * - Row 1 (3 photos): Delivered Veranda Resort — Pools, Lagoons, Gardens & Amenities
 * - Row 2 (3 photos): Court/Zone-matched Construction Progress (or Delivered Courtyard views for Phase 1)
 */
export function pickProposalGallery6Photos(
  target: { court?: string; buildingCode?: string; unitNo?: string } | string,
  seed?: number
): {
  deliveredRow: GalleryItem[];
  courtRow: GalleryItem[];
  deliveredRowLabel: string;
  courtRowLabel: string;
} {
  const activeSeed =
    typeof seed === 'number' && Number.isFinite(seed) ? seed : Date.now();
  const byId = new Map<string, GalleryItem>(
    GALLERY_PHOTOS.map((p) => [p.id, p])
  );

  const deliveredPool = CURATED_DELIVERED_HERO_IDS.map((id) => byId.get(id)).filter(
    (x): x is GalleryItem => Boolean(x)
  );
  const deliveredRow = seededShuffle(deliveredPool, activeSeed).slice(0, 3);

  const rawBldg =
    typeof target === 'string'
      ? target.trim().toUpperCase()
      : (target.buildingCode || target.unitNo || '').trim().toUpperCase();
  const rawCourt =
    typeof target === 'string'
      ? getCourtForBuilding(rawBldg)
      : (target.court || getCourtForBuilding(rawBldg)).trim();

  const bldgPrefix = rawBldg.split(/[-\s]/)[0] || '';
  const courtUpper = rawCourt.toUpperCase();

  let zoneIds: string[];
  let courtRowLabel: string;

  if (bldgPrefix.startsWith('ED')) {
    zoneIds = [
      'veranda-006-sea-landscape',
      'veranda-012-sea-landscape',
      'veranda-005-aerial',
      'veranda-007-sea-landscape',
      'veranda-003-aerial',
    ];
    courtRowLabel = 'Daniela ED01 & Court E — Construction Progress';
  } else if (bldgPrefix.startsWith('DI')) {
    zoneIds = [
      'veranda-008-sea-landscape',
      'veranda-012-sea-landscape',
      'veranda-005-aerial',
      'veranda-009-sea-landscape',
      'veranda-007-sea-landscape',
    ];
    courtRowLabel = 'Isabella DI01 & Court D — Construction Progress';
  } else if (bldgPrefix.startsWith('EI')) {
    zoneIds = [
      'veranda-006-sea-landscape',
      'veranda-012-sea-landscape',
      'veranda-005-aerial',
      'veranda-007-sea-landscape',
      'veranda-009-sea-landscape',
    ];
    courtRowLabel = 'Isabella EI02 & Court E — Construction Progress';
  } else if (
    bldgPrefix.startsWith('G') ||
    courtUpper.includes('ZONE G') ||
    courtUpper.includes('COURT G')
  ) {
    zoneIds = [
      'veranda-010-sea-landscape',
      'veranda-011-sea-landscape',
      'veranda-012-sea-landscape',
      'veranda-009-sea-landscape',
    ];
    courtRowLabel = 'Court G — Construction Progress';
  } else if (bldgPrefix.startsWith('F') || courtUpper.includes('COURT F')) {
    zoneIds = [
      'veranda-012-sea-landscape',
      'veranda-011-sea-landscape',
      'veranda-007-sea-landscape',
      'veranda-010-sea-landscape',
      'veranda-006-sea-landscape',
    ];
    courtRowLabel = 'Court F — Construction Progress';
  } else if (bldgPrefix.startsWith('E') || courtUpper.includes('COURT E')) {
    zoneIds = [
      'veranda-006-sea-landscape',
      'veranda-007-sea-landscape',
      'veranda-005-aerial',
      'veranda-012-sea-landscape',
      'veranda-003-aerial',
    ];
    courtRowLabel = 'Court E — Construction Progress';
  } else if (bldgPrefix.startsWith('D') || courtUpper.includes('COURT D')) {
    zoneIds = [
      'veranda-008-sea-landscape',
      'veranda-009-sea-landscape',
      'veranda-005-aerial',
      'veranda-007-sea-landscape',
      'veranda-003-aerial',
    ];
    courtRowLabel = 'Court D — Construction Progress';
  } else {
    // Delivered Phase 1 Courts (A, B, C)
    zoneIds = [
      'phase1-aaa-0082',
      'phase1-aaa-5',
      'phase1-aaa-5018',
      'phase1-aaa-5231',
      'phase1-aaa-10',
      'phase1-aaa-0099',
    ];
    courtRowLabel = `${rawCourt || 'Phase 1'} — Delivered Courtyards & Residences`;
  }

  const usedSrcs = new Set(deliveredRow.map((p) => p.src));
  const zoneCandidates = zoneIds
    .map((id) => byId.get(id))
    .filter((x): x is GalleryItem => x !== undefined && !usedSrcs.has(x.src));
  const courtRow = seededShuffle(zoneCandidates, activeSeed + 7919).slice(0, 3);

  return {
    deliveredRow,
    courtRow,
    deliveredRowLabel: 'Delivered Veranda Resort — Pools, Lagoons & Botanical Gardens',
    courtRowLabel,
  };
}


/** Delivered Phase 1 photos that clearly show completed buildings (no construction shots) */
export const PHASE_1_BUILDING_PHOTOS: GalleryItem[] = [
  'phase1-aaa-5010',
  'phase1-aaa-5018',
  'phase1-aaa-5231',
  'phase1-aaa-10',
  'phase1-aaa-0082',
  'phase1-aaa-0099',
  'phase1-aaa-5',
]
  .map((id) => PHASE_1_PHOTOS.find((p) => p.id === id))
  .filter((p): p is GalleryItem => Boolean(p));
