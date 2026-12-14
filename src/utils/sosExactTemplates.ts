import { CurrencyCode, VerandaUnit } from '../data/verandaData';
import { openHtmlInSameWindow } from './sameWindowModal';
import { buildPrimaryUnitDetails } from '../sos/data/resaleData';
import type { MastersheetUnitMatch, PaymentPlanConfig, UnitDetails } from '../sos/types/proposal';
import {
  buildProposalPreviewHtml,
  buildUnitSpecSheetPreviewHtml,
} from '../sos/utils/proposalPreview';
import { buildPaymentPlanPreviewHtml } from '../sos/utils/paymentPlanPreview';
import {
  buildContractHtml,
  ContractBuyer,
  ContractOptions,
} from '../sos/utils/contractGenerator';
import {
  buildUrfPreviewHtml,
  UrfDocumentPayload,
} from '../sos/utils/urfGenerator';
import {
  buildPaymentRequestHtml,
  PaymentRequestData,
} from '../sos/utils/paymentRequestGenerator';
import {
  buildPartnerAgreementHtml,
  PartnerAgreementData,
} from '../sos/utils/partnerAgreementGenerator';
import {
  buildFinishingSpecsHtml,
  FinishingSpecVariant,
} from '../sos/utils/finishingSpecsGenerator';
import { buildCcsHtml, CCS_ROUND1_ITEMS } from '../sos/utils/ccsGenerator';
import { buildWaiverHtml, emptyWaiverParty } from '../sos/utils/waiverGenerator';
import { buildContractReceiptHtml } from '../sos/utils/contractReceiptGenerator';
import type { LetterheadOutputMode } from '../sos/utils/letterhead';

/**
 * Converts a Veranda V2 inventory unit into the exact SOS-main UnitDetails structure
 * so every single document template (4-page Proposal, 1-page Data Sheet, Payment Plan,
 * Bilingual SPA, URF, Payment Request, CCS, Waiver, Receipt, Finishing Specs) renders
 * 100% identically to SOS-main with zero layout drift.
 */
export function toSosUnitDetails(
  unit: VerandaUnit,
  planOverrides: Partial<PaymentPlanConfig> = {}
): UnitDetails {
  const match: MastersheetUnitMatch = {
    unitNo: unit.unitNo,
    unitPriceEGP: unit.unitPriceEGP || unit.finalPriceEGP,
    finalPriceEGP: unit.finalPriceEGP,
    builtUpAreaSqm: unit.buaSqm || undefined,
    gardenAreaSqm: unit.gardenSqm || undefined,
    roofAreaSqm: unit.roofSqm || undefined,
    floorLabel: unit.floor,
    viewLabel: unit.description,
    unitTypeLabel: `${unit.model} · ${unit.unitType}`,
    deliveryDateLabel: unit.deliveryDate,
    downPaymentPercent: unit.downPaymentPct || 15,
    statusLabel: unit.status,
  };
  return buildPrimaryUnitDetails(unit.unitNo, match, planOverrides);
}

/**
 * Opens an exact SOS-main HTML document in a crisp A4 Print Preview window
 * with a floating print toolbar (hidden when printing to PDF).
 */
export function openExactSosHtmlWindow(title: string, rawHtml: string) {
  openHtmlInSameWindow(title, rawHtml, {
    brandLabel: 'Selena Development · Veranda Sahl Hasheesh',
    accentColor: '#168DA8',
    headerBg: '#1B3B6F',
  });
}

export function openExactSosProposal(
  unit: VerandaUnit,
  currency: CurrencyCode,
  mode: LetterheadOutputMode = 'pdf',
  planOverrides: Partial<PaymentPlanConfig> = {}
) {
  const u = toSosUnitDetails(unit, planOverrides);
  const html = buildProposalPreviewHtml(currency, u, window.location.origin, mode, 0);
  openExactSosHtmlWindow(`Unit Proposal — ${unit.unitNo}`, html);
}

export function openExactSosDataSheet(
  unit: VerandaUnit,
  currency: CurrencyCode,
  mode: LetterheadOutputMode = 'pdf',
  planOverrides: Partial<PaymentPlanConfig> = {}
) {
  const u = toSosUnitDetails(unit, planOverrides);
  const html = buildUnitSpecSheetPreviewHtml(currency, u, window.location.origin, mode);
  openExactSosHtmlWindow(`Unit Data Sheet — ${unit.unitNo}`, html);
}

export function openExactSosPaymentPlan(
  unit: VerandaUnit,
  currency: CurrencyCode,
  overrides: Partial<PaymentPlanConfig> = {},
  mode: LetterheadOutputMode = 'pdf'
) {
  const u = toSosUnitDetails(unit, overrides);
  const html = buildPaymentPlanPreviewHtml(currency, u, window.location.origin, mode);
  openExactSosHtmlWindow(`Payment Plan — ${unit.unitNo}`, html);
}

export function openExactSosFinishingSpecs(
  variant: FinishingSpecVariant,
  mode: LetterheadOutputMode = 'pdf'
) {
  const html = buildFinishingSpecsHtml(variant, window.location.origin, mode);
  openExactSosHtmlWindow(`Finishing Specifications (${variant})`, html);
}

export function openExactSosPartnerAgreement(params: {
  agencyName: string;
  variant: 'Company' | 'Individual';
  regNumber: string;
  representative: string;
  email: string;
  commissionPct: number;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const data: PartnerAgreementData = {
    variant: params.variant === 'Company' ? 'agency' : 'individual',
    agreementDate: today,
    commissionPercent: params.commissionPct,
    minDownPaymentPercent: 15,
    partyNameEn: params.agencyName,
    partyNameAr: params.agencyName,
    repNameEn: params.representative,
    repNameAr: params.representative,
    repTitleEn: 'Authorized Signatory',
    repTitleAr: 'المفوض بالتوقيع',
    commercialRegNo: params.regNumber,
    taxCardNo: params.regNumber,
    nationalIdNo: params.regNumber,
    addressEn: 'Cairo / Hurghada, Egypt',
    addressAr: 'القاهرة / الغردقة، مصر',
    email: params.email,
    phone: '+20 100 000 0000',
  };
  const html = buildPartnerAgreementHtml(data, window.location.origin, 'pdf');
  openExactSosHtmlWindow(`Partner Agreement — ${params.agencyName}`, html);
}

export interface ExactDocumentFormInput {
  contractRef: string;
  docType: 'SPA' | 'RF' | 'PAYMENT_REQUEST' | 'CCS' | 'WAIVER' | 'RECEIPT';
  unit: VerandaUnit;
  currency: CurrencyCode;
  bankId: 'kfh-escrow' | 'cib';
  buyerName: string;
  buyerNameAr?: string;
  nationality: string;
  nationalityAr?: string;
  idType?: 'National ID' | 'Passport';
  idNumber: string;
  idIssueDate?: string;
  idExpiryDate?: string;
  email: string;
  phone: string;
  address: string;
  addressAr?: string;
  coBuyerName?: string;
  coBuyerNameAr?: string;
  coBuyerNationality?: string;
  coBuyerIdNumber?: string;
  contractDate?: string;
  deliveryMonths?: number;
  outputMode?: LetterheadOutputMode;
  reservationDepositEGP: number;
  downPaymentPct: number;
  years: number;
  discountPct: number;
  paymentPurpose?: string;
  planOverrides?: Partial<PaymentPlanConfig>;
}

export function openExactSosOperationalDocument(input: ExactDocumentFormInput) {
  const origin = window.location.origin;
  const todayIso = input.contractDate || new Date().toISOString().slice(0, 10);
  const todayDmy = new Date().toLocaleDateString('en-GB');
  const effectiveOverrides: Partial<PaymentPlanConfig> = {
    downPaymentPercent: input.downPaymentPct,
    installmentYears: input.years,
    discountPercent: input.discountPct,
    ...(input.planOverrides || {}),
  };
  const u = toSosUnitDetails(input.unit, effectiveOverrides);
  const outMode: LetterheadOutputMode =
    input.docType === 'SPA'
      ? input.outputMode || 'pdf'
      : input.outputMode === 'paper'
      ? 'paper'
      : 'pdf';

  if (input.docType === 'SPA') {
    const buyer: ContractBuyer = {
      nameEn: input.buyerName,
      nameAr: input.buyerNameAr?.trim() || input.buyerName,
      nationalityEn: input.nationality,
      nationalityAr: input.nationalityAr?.trim() || input.nationality,
      idType:
        input.idType ||
        (/^\d{14}$/.test(input.idNumber.replace(/\D/g, '')) ? 'National ID' : 'Passport'),
      idNumber: input.idNumber,
      issueDate: input.idIssueDate || '',
      expiryDate: input.idExpiryDate || '',
      addressEn: input.address,
      addressAr: input.addressAr?.trim() || input.address,
      phone: input.phone,
      email: input.email,
    };
    const buyers: ContractBuyer[] = [buyer];
    if (input.coBuyerName) {
      buyers.push({
        ...buyer,
        nameEn: input.coBuyerName,
        nameAr: input.coBuyerNameAr?.trim() || input.coBuyerName,
        nationalityEn: input.coBuyerNationality?.trim() || input.nationality,
        nationalityAr: input.coBuyerNationality?.trim() || input.nationality,
        idNumber: input.coBuyerIdNumber?.trim() || '',
      });
    }
    const opts: ContractOptions = {
      contractDate: todayIso,
      deliveryMonths: input.deliveryMonths ?? 30,
      paidEGP:
        u.paymentMode === 'cash'
          ? u.finalPriceEGP
          : u.downPaymentEGP || Math.round(u.finalPriceEGP * ((u.downPaymentPercent || input.downPaymentPct) / 100)),
    };
    const html = buildContractHtml(u, buyers, opts, origin, outMode);
    openExactSosHtmlWindow(`Veranda Sales Contract (SPA) — ${u.unitNo}`, html);
    return;
  }

  if (input.docType === 'RF') {
    const payload: UrfDocumentPayload = {
      ref: input.contractRef,
      date: todayDmy,
      primaryBuyer: {
        fullName: input.buyerName,
        nationality: input.nationality,
        idType: /^\d{14}$/.test(input.idNumber.replace(/\D/g, '')) ? 'National ID' : 'Passport',
        idNumber: input.idNumber,
        issueDate: '',
        expiryDate: '',
        phone: input.phone,
        email: input.email,
        address: input.address,
      },
      jointBuyers: input.coBuyerName
        ? [
            {
              fullName: input.coBuyerName,
              nationality: input.nationality,
              idType: 'Passport',
              idNumber: '',
              issueDate: '',
              expiryDate: '',
              phone: input.phone,
              email: input.email,
              address: input.address,
            },
          ]
        : [],
      amountPaidEGP: input.reservationDepositEGP,
      paymentDate: todayDmy,
      paymentMethod: 'Bank Transfer',
      notes: '',
      currency: 'ALL',
      currencies: ['EGP', 'USD', 'EUR', 'GBP'],
      bankId: input.bankId,
    };
    const html = buildUrfPreviewHtml(u, payload, origin, 'pdf');
    openExactSosHtmlWindow(`Unit Reservation Form (URF) — ${u.unitNo}`, html);
    return;
  }

  if (input.docType === 'PAYMENT_REQUEST') {
    const dpEGP = Math.round(u.finalPriceEGP * (input.downPaymentPct / 100));
    const reqAmt =
      input.paymentPurpose === 'Maintenance Deposit (10%)'
        ? Math.round(u.finalPriceEGP * 0.1)
        : input.paymentPurpose === 'Reservation Earnest Deposit'
        ? input.reservationDepositEGP
        : dpEGP;
    const data: PaymentRequestData = {
      ref: input.contractRef,
      issueDate: todayDmy,
      dueDate: todayDmy,
      clientName: input.buyerName,
      clientNationality: input.nationality,
      clientIdNumber: input.idNumber,
      clientPhone: input.phone,
      clientEmail: input.email,
      purpose: input.paymentPurpose || 'Down Payment',
      amountEGP: reqAmt,
      currency: 'ALL',
      currencies: ['EGP', 'USD', 'EUR', 'GBP'],
      bankId: input.bankId,
      notes: '',
    };
    const html = buildPaymentRequestHtml(u, data, origin, 'pdf');
    openExactSosHtmlWindow(`Payment Request — ${u.unitNo}`, html);
    return;
  }

  if (input.docType === 'CCS') {
    const checklist: Record<string, boolean> = {};
    for (const it of CCS_ROUND1_ITEMS) checklist[it.key] = true;
    const html = buildCcsHtml(
      u,
      {
        ref: input.contractRef,
        date: todayDmy,
        buyerName: input.buyerName,
        nationality: input.nationality,
        idNumber: input.idNumber,
        phone: input.phone,
        email: input.email,
        salesAdvisor: 'Al Selena Commercial Desk',
        checklist,
        notes: '',
      } as never,
      origin,
      'pdf'
    );
    openExactSosHtmlWindow(`Contract Confirmation Sheet (CCS) — ${u.unitNo}`, html);
    return;
  }

  if (input.docType === 'WAIVER') {
    const assignor = {
      ...emptyWaiverParty(),
      nameEn: input.buyerName,
      nameAr: input.buyerName,
      nationalityEn: input.nationality,
      nationalityAr: input.nationality,
      idNumber: input.idNumber,
      phone: input.phone,
      email: input.email,
      addressEn: input.address,
      addressAr: input.address,
    };
    const assignee = {
      ...emptyWaiverParty(),
      nameEn: input.coBuyerName || 'New Assignee',
      nameAr: input.coBuyerName || 'المتنازل إليه',
    };
    const html = buildWaiverHtml(
      u,
      {
        waiverDate: todayIso,
        originalContractDate: todayIso,
        assignors: [assignor],
        assignees: [assignee],
        transferFeeEGP: 0,
        paidToDateEGP: input.reservationDepositEGP,
        notes: '',
      } as never,
      origin,
      'pdf'
    );
    openExactSosHtmlWindow(`Waiver Agreement — ${u.unitNo}`, html);
    return;
  }

  // RECEIPT
  const html = buildContractReceiptHtml(
    u,
    {
      ref: input.contractRef,
      receiptDate: todayDmy,
      lang: 'en',
      buyerNameEn: input.buyerName,
      buyerNameAr: input.buyerName,
      idNumber: input.idNumber,
      phone: input.phone,
      notes: '',
    } as never,
    origin,
    'pdf'
  );
  openExactSosHtmlWindow(`Contract Receipt — ${u.unitNo}`, html);
}
