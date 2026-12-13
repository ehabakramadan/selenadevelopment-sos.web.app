export type CurrencyCode = 'EGP' | 'USD' | 'EUR' | 'GBP';

export interface CurrencyRate {
  code: CurrencyCode;
  symbol: string;
  name: string;
  buyRateEGP: number; // CIB Egypt Buy Rate: 1 Foreign Currency = X EGP
  rateFromEGP: number; // 1 EGP = 1 / buyRateEGP foreign currency
}

export interface PaymentItem {
  installmentNumber: number;
  dueDate: string;
  formattedDueDate: string;
  amountEGP: number;
  phase: string;
  quarter: string;
  isDeliveryMilestone?: boolean;
  postDelivery?: boolean;
  paymentType?: 'regular' | 'annual';
}

export type InstallmentFrequency =
  | 'Monthly'
  | 'Quarterly'
  | 'Semi-Annual'
  | 'Annual';

export interface PaymentPlanConfig {
  unitPriceEGP: number;
  discountPercent?: number; // Optional discount % off Base Price
  discountEGP?: number; // Optional explicit discount in EGP
  finalPriceEGP?: number; // Optional explicit Final Price in EGP
  downPaymentPercent: number; // Standard: 15%
  downPaymentEGP?: number; // Optional explicit EGP down payment override
  installmentYears: number; // Standard: 6 years
  totalQuarters: number; // Legacy alias for installments count
  installmentsCount?: number; // Explicit instalments count
  installmentFrequency?: InstallmentFrequency; // Standard: 'Quarterly'
  firstInstallmentMonthsOffset: number; // Standard: 3 months after contract date
  annualPaymentsCount?: number; // Number of annual payments (e.g. 1, 2, 3...)
  annualPaymentAmount?: number; // Value of each annual payment in EGP
  annualPaymentStartDate?: string; // Starting date of annual payments (YYYY-MM-DD, default 1 yr after contract)
  maintenancePercent: number; // Standard: 10% of unit price
  contractDate: string; // YYYY-MM-DD
  deliveryMonths?: number; // Scheduled delivery offset in months (e.g. 30)
  deliveryDateLabel?: string; // Optional manual label or duration (e.g. "30 months")
  paymentPlanLabel?: string;
  paymentMode?: 'installments' | 'cash'; // Cash = full payment at contract with cash discount
  cashDiscountPercent?: number; // Standard: 30%
  viewOverride?: string;
}

export interface FloorPlanSpec {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  imageSrc: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
  polygonPoints: string;
  polygonCoords: [number, number][];
  pergolaPoints?: string[];
  pergolaCoords?: [number, number][][];
  calloutLabel: string;
  calloutX: number;
  calloutY: number;
  /** Optional dedicated centered/unit asset & coordinates for Contract Annex No. (1) */
  annexImageSrc?: string;
  annexTitle?: string;
  annexBadge?: string;
  annexViewBoxWidth?: number;
  annexViewBoxHeight?: number;
  annexPolygonPoints?: string;
  annexCalloutX?: number;
  annexCalloutY?: number;
}

export interface MasterplanMarkerSpec {
  buildingCode: string;
  enclaveLabel: string;
  planTitle: string;
  imageSrc: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
  polygonPoints: string;
  polygonCoords: [number, number][];
  plotPoints?: string;
  plotCoords?: [number, number][];
  arrowFrom: [number, number];
  arrowTo: [number, number];
  badgeRect: [number, number, number, number]; // x, y, w, h
  secondaryPlan?: Omit<MasterplanMarkerSpec, 'secondaryPlan'>;
}

export interface RoomSpec {
  name: string;
  dimensions: string;
  areaApprox: string;
  description: string;
}

export interface UnitDetails {
  unitNo: string;
  offerType: 'Developer Offer';
  unitType: string;
  positionLabel: string;
  building: string;
  buildingCode: string;
  court: string;
  floor: string;
  view: string;
  builtUpAreaSqm: number;
  roofAreaSqm: number;
  gardenAreaSqm: number;
  totalAreaSqm: number;
  finishing: string;
  bedrooms: number;
  bathrooms: number;
  deliveryDate: string;
  formattedDeliveryDate: string;
  deliveryMonths: number;
  contractDate: string;
  formattedContractDate: string;
  unitPriceEGP: number;
  discountPercent: number;
  discountEGP: number;
  finalPriceEGP: number;
  downPaymentPercent: number;
  downPaymentEGP: number;
  remainingPercent: number;
  installmentsTotalEGP: number;
  quarterlyInstallmentEGP: number;
  installmentYears: number;
  numberOfInstallments: number;
  installmentFrequency: InstallmentFrequency;
  installmentFrequencyMonths: number;
  firstInstallmentMonthsOffset: number;
  annualPaymentsCount?: number;
  annualPaymentAmount?: number;
  annualPaymentStartDate?: string;
  annualPaymentsTotalEGP?: number;
  maintenancePercent: number;
  maintenanceDepositEGP: number;
  maintenanceDueDate: string;
  preDeliveryInstallmentsCount: number;
  postDeliveryInstallmentsCount: number;
  paidByDeliveryEGP: number;
  paidByDeliveryPercent: number;
  postDeliveryBalanceEGP: number;
  postDeliveryPercent: number;
  cashDiscountPercent: number;
  paymentMode: 'installments' | 'cash';
  cashPriceEGP: number;
  paymentPlanSummary: string;
  schedule: PaymentItem[];
  floorPlans: FloorPlanSpec[];
  masterplanMarker: MasterplanMarkerSpec;
  rooms: RoomSpec[];
  amenities: {
    category: string;
    items: string[];
  }[];
  mastersheetSource?: {
    spreadsheetId: string;
    spreadsheetName: string;
    sheetTabName: string;
    priceColumn?: string;
    priceCellRef?: string;
    webViewLink?: string;
    syncedAt: string;
  };
}

export interface MastersheetUnitMatch {
  unitNo: string;
  unitPriceEGP: number;
  priceColumnLabel?: string;
  priceCellRef?: string;
  downPaymentPercent?: number;
  installmentYears?: number;
  totalQuarters?: number;
  maintenancePercent?: number;
  paymentPlanLabel?: string;
  unitType?: string;
  buildingCode?: string;
  buildingName?: string;
  floor?: string;
  view?: string;
  builtUpAreaSqm?: number;
  roofAreaSqm?: number;
  gardenAreaSqm?: number;
  bedrooms?: number;
  deliveryDate?: string;
  deliveryMonths?: number;
  rawRow: Record<string, string>;
  source: {
    spreadsheetId: string;
    spreadsheetName: string;
    sheetTabName: string;
    webViewLink?: string;
  };
}
