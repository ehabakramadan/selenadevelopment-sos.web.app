import React, { useState } from 'react';
import {
  FileSignature,
  CheckCircle2,
  Clock,
  AlertCircle,
  Printer,
  Users,
  Plus,
  Briefcase,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  Unlock,
  Send,
  FolderArchive,
} from 'lucide-react';
import { CurrencyCode, VerandaUnit, formatMoney } from '../data/verandaData';
import initialReportsRaw from '../sos/data/initialReportsDataset.json';
import {
  SELENA_BANK_OPTIONS,
  VerandaDocTemplateType,
} from '../utils/verandaContractsPrint';
import {
  openExactSosOperationalDocument,
  openExactSosPartnerAgreement,
  toSosUnitDetails,
} from '../utils/sosExactTemplates';
import type { PaymentPlanConfig } from '../sos/types/proposal';
import type { LetterheadOutputMode } from '../sos/utils/letterhead';
import { PaymentPlanCustomizer } from './PaymentPlanCustomizer';

export interface ContractRecord {
  id: string;
  docType: 'SPA' | 'RF' | 'Payment Request' | 'CCS' | 'Waiver' | 'Receipt' | 'Partner Agreement';
  unitNo: string;
  partyName: string;
  amountEGP: number;
  status: 'Pending Approval' | 'Approved' | 'Revision Requested';
  createdAt: string;
  advisor: string;
}

export interface CrmClientRecord {
  id: string;
  name: string;
  nationality: string;
  idNumber: string;
  phone: string;
  email: string;
  stage: 'Lead' | 'Site Visit' | 'Reserved' | 'SPA Signed' | 'Handover';
  kycStatus: 'Verified' | 'Passport Pending';
  unitNo: string;
  dealValueEGP: number;
  advisor: string;
}

export interface VerandaBroker {
  id: string;
  name: string;
  type: 'Company' | 'Individual';
  regNo: string;
  rep: string;
  email: string;
  tier: 'Platinum' | 'Gold' | 'Partner';
  commissionPct: number;
  dealsCount: number;
}

export const INITIAL_CONTRACTS: ContractRecord[] = [
  {
    id: 'SPA-2026-0412',
    docType: 'SPA',
    unitNo: 'D1-102',
    partyName: 'Dr. Karim El-Sayed',
    amountEGP: 6450000,
    status: 'Pending Approval',
    createdAt: 'Today, 08:40',
    advisor: 'Nadia Mansour',
  },
  {
    id: 'RF-2026-0398',
    docType: 'RF',
    unitNo: 'E3-G04',
    partyName: 'Elena Lindqvist',
    amountEGP: 5280000,
    status: 'Approved',
    createdAt: 'Yesterday, 16:15',
    advisor: 'Omar Sherif',
  },
  {
    id: 'SPA-2026-0385',
    docType: 'SPA',
    unitNo: 'F2-201',
    partyName: 'Markus Weber',
    amountEGP: 7820000,
    status: 'Approved',
    createdAt: '10 Dec 2026',
    advisor: 'Nadia Mansour',
  },
];

export const INITIAL_CLIENTS: CrmClientRecord[] = [
  {
    id: 'CL-101',
    name: 'Dr. Karim El-Sayed',
    nationality: 'Egyptian',
    idNumber: '28604120102938',
    phone: '+20 100 542 8810',
    email: 'k.elsayed@cairoclinic.eg',
    stage: 'Reserved',
    kycStatus: 'Verified',
    unitNo: 'D1-102',
    dealValueEGP: 6450000,
    advisor: 'Nadia Mansour',
  },
  {
    id: 'CL-102',
    name: 'Elena Lindqvist',
    nationality: 'Swedish',
    idNumber: 'SE-99412830',
    phone: '+46 70 812 4419',
    email: 'elena.lindqvist@nordic.se',
    stage: 'SPA Signed',
    kycStatus: 'Verified',
    unitNo: 'E3-G04',
    dealValueEGP: 5280000,
    advisor: 'Omar Sherif',
  },
  {
    id: 'CL-103',
    name: 'Markus Weber',
    nationality: 'German',
    idNumber: 'DE-C01X8821',
    phone: '+49 171 920 3314',
    email: 'm.weber@munichcapital.de',
    stage: 'SPA Signed',
    kycStatus: 'Verified',
    unitNo: 'F2-201',
    dealValueEGP: 7820000,
    advisor: 'Nadia Mansour',
  },
  {
    id: 'CL-104',
    name: 'Sarah Al-Otaibi',
    nationality: 'Saudi',
    idNumber: 'SA-1088429103',
    phone: '+966 55 812 9044',
    email: 's.alotaibi@riyadhgroup.sa',
    stage: 'Site Visit',
    kycStatus: 'Passport Pending',
    unitNo: 'G4-101',
    dealValueEGP: 8900000,
    advisor: 'Tarek Hassan',
  },
];

const INITIAL_BROKERS: VerandaBroker[] = [
  { id: 'BR-01', name: 'Coldwell Banker Egypt', type: 'Company', regNo: 'CR-48291-EG', rep: 'Hisham Farid', email: 'redsea@cb-egypt.com', tier: 'Platinum', commissionPct: 5, dealsCount: 14 },
  { id: 'BR-02', name: 'Nawy Real Estate', type: 'Company', regNo: 'CR-99104-EG', rep: 'Salma Hegazy', email: 'partners@nawy.com', tier: 'Platinum', commissionPct: 5, dealsCount: 19 },
  { id: 'BR-03', name: 'Red Sea Homes International', type: 'Company', regNo: 'CR-31082-RS', rep: 'Klaus Richter', email: 'sales@redseahomes.eu', tier: 'Gold', commissionPct: 4.5, dealsCount: 11 },
  { id: 'BR-04', name: 'Bold Routes Egypt', type: 'Company', regNo: 'CR-77312-EG', rep: 'Youssef Nabil', email: 'channel@boldroutes.eg', tier: 'Gold', commissionPct: 4.5, dealsCount: 8 },
  { id: 'BR-05', name: 'Sahl Hasheesh Luxury Advisory', type: 'Individual', regNo: 'TAX-554-190-221', rep: 'Mona El-Gamal', email: 'mona@shluxury.com', tier: 'Partner', commissionPct: 4, dealsCount: 5 },
];

/* ===================== 1. CONTRACTS & SPA DESK ===================== */
export const VerandaContractsView: React.FC<{
  units: VerandaUnit[];
  selectedUnit: VerandaUnit;
  currency: CurrencyCode;
  contracts: ContractRecord[];
  planOverrides: Partial<PaymentPlanConfig>;
  onUpdatePlanOverrides: (next: Partial<PaymentPlanConfig>) => void;
  onAddContract: (rec: ContractRecord) => void;
  onUpdateStatus: (id: string, status: ContractRecord['status']) => void;
}> = ({
  units,
  selectedUnit,
  currency,
  contracts,
  planOverrides,
  onUpdatePlanOverrides,
  onAddContract,
  onUpdateStatus,
}) => {
  const [docType, setDocType] = useState<VerandaDocTemplateType>('SPA');
  const [bankId, setBankId] = useState<'kfh-escrow' | 'cib'>('kfh-escrow');
  const [outputMode, setOutputMode] = useState<LetterheadOutputMode>('pdf');
  const [paymentPurpose, setPaymentPurpose] = useState('Contract Down Payment');
  const [unitNo, setUnitNo] = useState(selectedUnit.unitNo);
  const [buyerName, setBuyerName] = useState('Dr. Karim El-Sayed');
  const [buyerNameAr, setBuyerNameAr] = useState('');
  const [nationality, setNationality] = useState('Egyptian');
  const [nationalityAr, setNationalityAr] = useState('مصري');
  const [idType, setIdType] = useState<'National ID' | 'Passport'>('National ID');
  const [idNumber, setIdNumber] = useState('28604120102938');
  const [idIssueDate, setIdIssueDate] = useState('');
  const [idExpiryDate, setIdExpiryDate] = useState('');
  const [email, setEmail] = useState('k.elsayed@cairoclinic.eg');
  const [phone, setPhone] = useState('+20 100 542 8810');
  const [address, setAddress] = useState('18 El-Thawra St., Heliopolis, Cairo, Egypt');
  const [addressAr, setAddressAr] = useState('');
  const [coBuyerName, setCoBuyerName] = useState('');
  const [coBuyerNameAr, setCoBuyerNameAr] = useState('');
  const [coBuyerNationality, setCoBuyerNationality] = useState('');
  const [coBuyerIdNumber, setCoBuyerIdNumber] = useState('');
  const [contractDate, setContractDate] = useState(new Date().toISOString().slice(0, 10));
  const [deliveryMonths, setDeliveryMonths] = useState(30);
  const [downPaymentPct, setDownPaymentPct] = useState(15);
  const [years, setYears] = useState(6);
  const [discountPct, setDiscountPct] = useState(0);
  const [depositEGP, setDepositEGP] = useState(100000);

  const unit = units.find((u) => u.unitNo === unitNo) || selectedUnit;

  const DOC_LABELS: Record<VerandaDocTemplateType, { short: string; recordType: ContractRecord['docType']; full: string }> = {
    SPA: { short: 'Sales Contract (SPA)', recordType: 'SPA', full: 'Bilingual Veranda Sales Contract (SPA)' },
    RF: { short: 'Reservation Form (URF)', recordType: 'RF', full: 'Official Unit Reservation Form (URF)' },
    PAYMENT_REQUEST: { short: 'Payment Request', recordType: 'Payment Request', full: 'Official Bank Payment Request Notice' },
    CCS: { short: 'Confirmation (CCS)', recordType: 'CCS', full: 'Contract Confirmation Sheet (CCS)' },
    WAIVER: { short: 'Waiver Form', recordType: 'Waiver', full: 'Official Unit Waiver & Assignment Form' },
    RECEIPT: { short: 'Contract Receipt', recordType: 'Receipt', full: 'Signed Contract Handover Receipt' },
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const ref = `${docType === 'PAYMENT_REQUEST' ? 'PR' : docType}-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    onAddContract({
      id: ref,
      docType: DOC_LABELS[docType].recordType,
      unitNo: unit.unitNo,
      partyName: buyerName,
      amountEGP: Math.round(unit.finalPriceEGP * (1 - discountPct / 100)),
      status: 'Pending Approval',
      createdAt: 'Just now',
      advisor: 'Al Selena Commercial Ops',
    });
    openExactSosOperationalDocument({
      contractRef: ref,
      docType,
      unit,
      currency,
      bankId,
      buyerName,
      buyerNameAr,
      nationality,
      nationalityAr,
      idType,
      idNumber,
      idIssueDate,
      idExpiryDate,
      email,
      phone,
      address,
      addressAr,
      coBuyerName: coBuyerName.trim() || undefined,
      coBuyerNameAr: coBuyerNameAr.trim() || undefined,
      coBuyerNationality: coBuyerNationality.trim() || undefined,
      coBuyerIdNumber: coBuyerIdNumber.trim() || undefined,
      contractDate,
      deliveryMonths,
      outputMode: docType === 'SPA' ? outputMode : outputMode === 'paper' ? 'paper' : 'pdf',
      reservationDepositEGP: depositEGP,
      downPaymentPct,
      years,
      discountPct,
      paymentPurpose,
      planOverrides,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
            Al Selena Hotels &amp; Development · Official Document Suite
          </div>
          <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
            Veranda Sales Contract (SPA), Reservation Form &amp; Payment Requests
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            All official Veranda Sahl Hasheesh templates wired to Kuwait Finance House Escrow &amp; CIB Sunrise Hurghada bank accounts.
          </p>
        </div>

        <div className="inline-flex flex-wrap p-1 rounded-xl bg-white border border-[#DCE5F2] shadow-2xs self-start gap-1">
          {(Object.keys(DOC_LABELS) as VerandaDocTemplateType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setDocType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                docType === t ? 'bg-[#09172E] text-[#56CBE3]' : 'text-slate-600 hover:text-[#09172E]'
              }`}
            >
              {DOC_LABELS[t].short}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Official Veranda Template Generator Form */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-7 rounded-2xl bg-white border border-[#DCE5F2] p-5 sm:p-6 shadow-2xs space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#EAF0F7] pb-3">
            <div className="flex items-center gap-2">
              <FileSignature className="w-5 h-5 text-[#168DA8]" />
              <h2 className="font-serif-coastal text-xl font-bold text-[#09172E]">
                {DOC_LABELS[docType].full}
              </h2>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#F7F9FC] border border-[#DCE5F2] font-mono-num text-xs font-bold text-[#1B3B6F]">
              {formatMoney(Math.round(unit.finalPriceEGP * (1 - discountPct / 100)), currency)}
            </span>
          </div>

          {/* Official Bank Account Selector (KFH Escrow vs CIB Sunrise) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F7F9FC] p-3 rounded-xl border border-[#DCE5F2]">
            <div>
              <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">Official Escrow / Remittance Bank</label>
              <select
                value={bankId}
                onChange={(e) => setBankId(e.target.value as 'kfh-escrow' | 'cib')}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#DCE5F2] bg-white text-xs font-bold text-[#09172E]"
              >
                {SELENA_BANK_OPTIONS.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
            </div>
            {docType === 'PAYMENT_REQUEST' ? (
              <div>
                <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">Payment Request Purpose</label>
                <select
                  value={paymentPurpose}
                  onChange={(e) => setPaymentPurpose(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#DCE5F2] bg-white text-xs font-bold text-[#09172E]"
                >
                  <option>Contract Down Payment</option>
                  <option>Reservation Earnest Deposit</option>
                  <option>Quarterly Instalment</option>
                  <option>Maintenance Deposit (10%)</option>
                </select>
              </div>
            ) : (
              <div className="flex flex-col justify-center text-[11px] text-slate-600 px-1">
                <strong className="text-[#09172E]">Multi-Currency IBANs Included</strong>
                <span>EGP · USD · EUR · GBP official SWIFT remittance block auto-embedded.</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Select Veranda Unit</label>
              <select
                value={unit.unitNo}
                onChange={(e) => setUnitNo(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DCE5F2] bg-[#F7F9FC] text-sm font-mono-num font-bold text-[#09172E]"
              >
                {units.slice(0, 60).map((u) => (
                  <option key={u.unitNo} value={u.unitNo}>
                    {u.unitNo} · {u.court} · {u.model} ({u.buaSqm} m²) — {u.status}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Buyer Full Name (English)</label>
              <input
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Buyer Full Name (Arabic)</label>
              <input
                dir="rtl"
                value={buyerNameAr}
                onChange={(e) => setBuyerNameAr(e.target.value)}
                placeholder="الاسم الكامل للمشتري بالعربية"
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Nationality (EN / AR)</label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <input
                  required
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  placeholder="Egyptian"
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm"
                />
                <input
                  dir="rtl"
                  value={nationalityAr}
                  onChange={(e) => setNationalityAr(e.target.value)}
                  placeholder="مصري"
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">ID Type &amp; Number</label>
              <div className="grid grid-cols-5 gap-2 mt-1">
                <select
                  value={idType}
                  onChange={(e) => setIdType(e.target.value as 'National ID' | 'Passport')}
                  className="col-span-2 px-2 py-2 rounded-xl border border-[#DCE5F2] bg-[#F7F9FC] text-xs font-bold"
                >
                  <option value="National ID">National ID</option>
                  <option value="Passport">Passport</option>
                </select>
                <input
                  required
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  className="col-span-3 px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm font-mono-num"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">ID Issue / Expiry Date</label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <input
                  type="date"
                  value={idIssueDate}
                  onChange={(e) => setIdIssueDate(e.target.value)}
                  title="Issue Date"
                  className="w-full px-2.5 py-2 rounded-xl border border-[#DCE5F2] text-xs"
                />
                <input
                  type="date"
                  value={idExpiryDate}
                  onChange={(e) => setIdExpiryDate(e.target.value)}
                  title="Expiry Date"
                  className="w-full px-2.5 py-2 rounded-xl border border-[#DCE5F2] text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Contract Date &amp; Delivery (Months)</label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <input
                  type="date"
                  value={contractDate}
                  onChange={(e) => setContractDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#DCE5F2] text-xs"
                />
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={deliveryMonths}
                  onChange={(e) => setDeliveryMonths(Number(e.target.value) || 0)}
                  placeholder="30 months"
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm font-mono-num"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Mobile / WhatsApp</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Email Address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Residential Address (EN / AR)</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Buyer Legal Address (English)"
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm"
                />
                <input
                  dir="rtl"
                  value={addressAr}
                  onChange={(e) => setAddressAr(e.target.value)}
                  placeholder="العنوان القانوني للمشتري بالعربية"
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Co-Buyer Details (Optional)</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-1">
                <input
                  value={coBuyerName}
                  onChange={(e) => setCoBuyerName(e.target.value)}
                  placeholder="Co-Buyer Full Name (English)"
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm"
                />
                <input
                  dir="rtl"
                  value={coBuyerNameAr}
                  onChange={(e) => setCoBuyerNameAr(e.target.value)}
                  placeholder="اسم الشريك بالعربية"
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm"
                />
                <input
                  value={coBuyerNationality}
                  onChange={(e) => setCoBuyerNationality(e.target.value)}
                  placeholder="Co-Buyer Nationality"
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm"
                />
                <input
                  value={coBuyerIdNumber}
                  onChange={(e) => setCoBuyerIdNumber(e.target.value)}
                  placeholder="Co-Buyer National ID / Passport"
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm font-mono-num"
                />
              </div>
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Document Print Format</span>
              <div className="inline-flex p-0.5 rounded-lg bg-[#F7F9FC] border border-[#DCE5F2]">
                {(
                  docType === 'SPA'
                    ? [
                        { id: 'pdf' as const, label: 'Branded' },
                        { id: 'paper' as const, label: 'Plain' },
                        { id: 'customer' as const, label: 'Customer Copy' },
                      ]
                    : [
                        { id: 'pdf' as const, label: 'Branded' },
                        { id: 'paper' as const, label: 'Plain' },
                      ]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setOutputMode(m.id)}
                    className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                      (docType !== 'SPA' && outputMode === 'customer' ? 'pdf' : outputMode) === m.id
                        ? 'bg-[#09172E] text-[#56CBE3]'
                        : 'text-slate-600 hover:text-[#09172E]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Full SOS AI Payment Plan Customizer (Cash, Discount %/EGP, Down Payment %/EGP, Annual Payments, Frequency, Years) */}
          <div className="pt-2 border-t border-[#EAF0F7]">
            <PaymentPlanCustomizer
              unit={toSosUnitDetails(unit, {
                downPaymentPercent: downPaymentPct,
                installmentYears: years,
                discountPercent: discountPct,
                ...planOverrides,
              })}
              planOverrides={planOverrides}
              onUpdatePlanOverrides={onUpdatePlanOverrides}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#EAF0F7]">
            <div>
              <label className="text-[10.5px] font-bold uppercase text-slate-500">Down Payment %</label>
              <input
                type="number"
                min={10}
                max={50}
                value={downPaymentPct}
                onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#DCE5F2] font-mono-num text-sm font-bold"
              />
            </div>
            <div>
              <label className="text-[10.5px] font-bold uppercase text-slate-500">Installment Years</label>
              <input
                type="number"
                min={1}
                max={8}
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
                className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#DCE5F2] font-mono-num text-sm font-bold"
              />
            </div>
            <div>
              <label className="text-[10.5px] font-bold uppercase text-slate-500">Discount %</label>
              <input
                type="number"
                min={0}
                max={25}
                value={discountPct}
                onChange={(e) => setDiscountPct(Number(e.target.value))}
                className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#DCE5F2] font-mono-num text-sm font-bold"
              />
            </div>
            <div>
              <label className="text-[10.5px] font-bold uppercase text-slate-500">Deposit (EGP)</label>
              <input
                type="number"
                step={25000}
                value={depositEGP}
                onChange={(e) => setDepositEGP(Number(e.target.value))}
                className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#DCE5F2] font-mono-num text-sm font-bold"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#09172E] hover:bg-[#1B3B6F] text-[#56CBE3] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Generate &amp; Print {DOC_LABELS[docType].short} (Official A4 PDF)</span>
          </button>
        </form>

        {/* Right: Contract Approval Queue & Generated Documents Archive */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs">
          <div className="px-5 py-4 bg-[#09172E] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderArchive className="w-4 h-4 text-[#168DA8]" />
              <span className="text-sm font-bold">Contract Approvals &amp; Document Archive</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#168DA8]/20 text-[#56CBE3] text-[11px] font-mono-num font-bold">
              {contracts.length} Docs
            </span>
          </div>
          <div className="divide-y divide-[#EAF0F7] max-h-[540px] overflow-y-auto">
            {contracts.map((c) => (
              <div key={c.id} className="p-4 space-y-2.5 hover:bg-[#F7F9FC]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs font-bold text-[#09172E]">{c.id}</span>
                      <span className="px-2 py-0.5 rounded bg-[#F7F9FC] border border-[#DCE5F2] text-[10px] font-bold text-[#168DA8]">
                        {c.docType}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#09172E] mt-0.5">{c.partyName}</div>
                    <div className="text-[11px] text-slate-500">
                      Unit <strong className="font-mono-num">{c.unitNo}</strong> · {formatMoney(c.amountEGP, currency)} · {c.createdAt}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap ${
                      c.status === 'Approved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : c.status === 'Pending Approval'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {c.status === 'Approved' && <CheckCircle2 className="w-3 h-3" />}
                    {c.status === 'Pending Approval' && <Clock className="w-3 h-3" />}
                    {c.status === 'Revision Requested' && <AlertCircle className="w-3 h-3" />}
                    {c.status}
                  </span>
                </div>

                {c.status !== 'Approved' && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(c.id, 'Approved')}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Approve Contract
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(c.id, 'Revision Requested')}
                      className="px-3 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer"
                    >
                      Request Revision
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===================== 2. CUSTOMER CRM & DEAL PIPELINE ===================== */
export const VerandaCrmView: React.FC<{
  clients: CrmClientRecord[];
  currency: CurrencyCode;
  onAddClient: (c: CrmClientRecord) => void;
  onJumpToContracts: () => void;
}> = ({ clients, currency, onAddClient, onJumpToContracts }) => {
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [nationality, setNationality] = useState('Egyptian');
  const [idNumber, setIdNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [unitNo, setUnitNo] = useState('D2-104');

  const visible = clients.filter((c) => stageFilter === 'ALL' || c.stage === stageFilter);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    onAddClient({
      id: `CL-${Math.floor(200 + Math.random() * 800)}`,
      name,
      nationality,
      idNumber: idNumber || 'KYC-PENDING',
      phone,
      email,
      stage: 'Lead',
      kycStatus: idNumber ? 'Verified' : 'Passport Pending',
      unitNo,
      dealValueEGP: 6200000,
      advisor: 'Sales Desk',
    });
    setName('');
    setIdNumber('');
    setPhone('');
    setEmail('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
            Buyer KYC &amp; Pipeline Directory
          </div>
          <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
            Customer CRM &amp; Deal Tracker
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="px-4 py-2 rounded-xl bg-[#09172E] text-[#56CBE3] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Plus className="w-4 h-4 text-[#168DA8]" /> Register New Client / Lead
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="rounded-2xl bg-white border border-[#168DA8]/50 p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 shadow-sm">
          <input required placeholder="Full Client Name" value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm" />
          <input required placeholder="Nationality" value={nationality} onChange={(e) => setNationality(e.target.value)} className="px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm" />
          <input placeholder="Passport / National ID" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} className="px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm font-mono-num" />
          <input required placeholder="Phone / WhatsApp" value={phone} onChange={(e) => setPhone(e.target.value)} className="px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm" />
          <input required type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm" />
          <div className="flex gap-2">
            <input placeholder="Target Unit" value={unitNo} onChange={(e) => setUnitNo(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm font-mono-num" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#168DA8] text-[#09172E] text-xs font-bold cursor-pointer whitespace-nowrap">Save</button>
          </div>
        </form>
      )}

      <div className="inline-flex p-1 rounded-xl bg-white border border-[#DCE5F2] shadow-2xs overflow-x-auto">
        {['ALL', 'Lead', 'Site Visit', 'Reserved', 'SPA Signed', 'Handover'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStageFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
              stageFilter === st ? 'bg-[#09172E] text-[#56CBE3]' : 'text-slate-600'
            }`}
          >
            {st === 'ALL' ? `All Clients (${clients.length})` : st}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#09172E] text-[#56CBE3] text-[11px] uppercase tracking-wider whitespace-nowrap">
                <th className="py-3 px-4">Client &amp; Nationality</th>
                <th className="py-3 px-4">KYC / ID</th>
                <th className="py-3 px-4">Target Unit</th>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-4 text-right">Deal Value</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF0F7] text-sm">
              {visible.map((c) => (
                <tr key={c.id} className="hover:bg-[#F7F9FC]">
                  <td className="py-3 px-4">
                    <div className="font-bold text-[#09172E]">{c.name}</div>
                    <div className="text-[11px] text-slate-500">{c.nationality} · {c.phone}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-mono-num text-xs text-slate-700">{c.idNumber}</div>
                    <span className={`text-[10px] font-bold ${c.kycStatus === 'Verified' ? 'text-emerald-700' : 'text-amber-700'}`}>
                      ● {c.kycStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono-num font-bold text-[#09172E]">{c.unitNo}</td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F7F9FC] border border-[#DCE5F2] text-xs font-bold text-[#168DA8]">
                      {c.stage}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num font-bold text-[#09172E] whitespace-nowrap">
                    {formatMoney(c.dealValueEGP, currency)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={onJumpToContracts}
                      className="px-3 py-1.5 rounded-lg bg-[#09172E] text-[#56CBE3] text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      Draft SPA
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ===================== 3. BROKERS & PARTNER AGREEMENTS ===================== */
export const VerandaBrokersView: React.FC<{
  selectedUnit: VerandaUnit;
  currency: CurrencyCode;
}> = ({ selectedUnit, currency }) => {
  const [brokers] = useState<VerandaBroker[]>(INITIAL_BROKERS);
  const [commPct, setCommPct] = useState(5);
  const commAmtEGP = Math.round(selectedUnit.finalPriceEGP * (commPct / 100));

  return (
    <div className="space-y-5">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
          Selena Development Channel Desk
        </div>
        <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
          Brokerage Directory &amp; Official Partner Agreements
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Manage Red Sea &amp; international channel partners, calculate commissions, and print official bilingual Brokerage Agreements.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 rounded-2xl bg-[#09172E] text-white p-5 border border-[#168DA8]/35 space-y-4">
          <div className="flex items-center gap-2 text-[#56CBE3] text-xs font-bold uppercase tracking-widest">
            <Briefcase className="w-4 h-4 text-[#168DA8]" /> Commission Desk · {selectedUnit.unitNo}
          </div>
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Brokerage Rate</span>
              <strong className="font-mono-num text-[#56CBE3]">{commPct}%</strong>
            </div>
            <input
              type="range"
              min={2}
              max={8}
              step={0.5}
              value={commPct}
              onChange={(e) => setCommPct(Number(e.target.value))}
              className="w-full accent-[#168DA8]"
            />
          </div>
          <div className="rounded-xl bg-white/8 p-4 border border-white/10">
            <div className="text-[10.5px] uppercase tracking-wider text-slate-400">Net Commission Payout</div>
            <div className="font-mono-num text-2xl font-bold text-[#56CBE3] mt-1">
              {formatMoney(commAmtEGP, currency)}
            </div>
            <div className="text-[11px] text-slate-300 mt-1">
              Unit Price: {formatMoney(selectedUnit.finalPriceEGP, currency)}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F9FC] border-b border-[#DCE5F2] text-[11px] uppercase tracking-wider text-slate-500 whitespace-nowrap">
                  <th className="py-3 px-4">Agency / Partner</th>
                  <th className="py-3 px-4">Type &amp; CR</th>
                  <th className="py-3 px-4">Rate</th>
                  <th className="py-3 px-4 text-right">Official Agreement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAF0F7] text-sm">
                {brokers.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F7F9FC]">
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#09172E]">{b.name}</div>
                      <div className="text-[11px] text-slate-500">{b.rep} · {b.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-xs font-semibold text-[#09172E]">{b.type}</div>
                      <div className="font-mono-num text-[11px] text-slate-500">{b.regNo}</div>
                    </td>
                    <td className="py-3 px-4 font-mono-num font-bold text-[#168DA8]">{b.commissionPct}%</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          openExactSosPartnerAgreement({
                            agencyName: b.name,
                            variant: b.type,
                            regNumber: b.regNo,
                            representative: b.rep,
                            email: b.email,
                            commissionPct: b.commissionPct,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#09172E] hover:bg-[#1e293b] text-[#56CBE3] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#168DA8]" /> Print Agreement
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===================== 4. OPERATIONS, HOLD APPROVALS & SOCIAL STUDIO ===================== */
export const VerandaOperationsHubView: React.FC<{
  units: VerandaUnit[];
  selectedUnit: VerandaUnit;
  currency: CurrencyCode;
  onReleaseHold: (unitNo: string) => void;
  onJumpToContracts: () => void;
}> = ({ units, selectedUnit, currency, onReleaseHold, onJumpToContracts }) => {
  const heldUnits = units.filter((u) => u.status === 'Hold');
  const [aspect, setAspect] = useState<'square' | 'story'>('square');
  const [cardStyle, setCardStyle] = useState<'split' | 'glass' | 'gallery' | 'sunlit'>('split');
  const [photoSrc, setPhotoSrc] = useState<string>('/assets/sahl-hasheesh-bay.jpg');
  const [copied, setCopied] = useState(false);
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  const verandaPhotos = [
    { label: 'Sahl Hasheesh Bay', src: '/assets/sahl-hasheesh-bay.jpg' },
    { label: 'Lagoon Pool', src: '/assets/presentation/veranda_pool.jpg' },
    { label: 'Aerial Lagoons', src: '/assets/resale/aerial-lagoons.jpg' },
    { label: 'Balcony Pool View', src: '/assets/resale/balcony-pool-view.jpg' },
    { label: 'Pergola Courtyard', src: '/assets/resale/bougainvillea-pergola.jpg' },
    { label: 'Veranda Arrival', src: '/assets/presentation/veranda_arrival.jpg' },
  ];

  const caption = `✨ ${selectedUnit.unitNo} · Veranda Sahl Hasheesh (${selectedUnit.court})\n🏖️ ${selectedUnit.model} Model · ${selectedUnit.buaSqm} m² · ${selectedUnit.description}\n💎 Starting from ${formatMoney(selectedUnit.finalPriceEGP, currency)} · ${selectedUnit.downPaymentPct}% Down Payment\n📩 DM or WhatsApp Selena Development Sales Desk for private viewing.`;

  const copyCaption = () => {
    navigator.clipboard?.writeText(caption);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadVerandaCard = () => {
    const isStory = aspect === 'story';
    const W = 1080;
    const H = isStory ? 1920 : 1080;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const priceStr = formatMoney(selectedUnit.finalPriceEGP, currency);
    const drawCover = (img: HTMLImageElement, dx: number, dy: number, dw: number, dh: number) => {
      const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
      const dr = dw / Math.max(1, dh);
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (ir > dr) { sw = img.naturalHeight * dr; sx = (img.naturalWidth - sw) / 2; }
      else { sh = img.naturalWidth / dr; sy = (img.naturalHeight - sh) / 2; }
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    };

    const render = (img: HTMLImageElement | null) => {
      ctx.fillStyle = '#F7F3EB';
      ctx.fillRect(0, 0, W, H);
      if (cardStyle === 'split') {
        const imgH = isStory ? Math.round(H * 0.6) : Math.round(H * 0.58);
        if (img) drawCover(img, 0, 0, W, imgH);
        ctx.fillStyle = '#0E7C94';
        ctx.fillRect(0, imgH, W, 6);
        const py = imgH + 68;
        ctx.fillStyle = '#0F2C3D';
        ctx.font = 'bold 54px -apple-system, sans-serif';
        ctx.fillText('Veranda Sahl Hasheesh', 56, py);
        ctx.fillStyle = '#476274';
        ctx.font = '600 28px -apple-system, sans-serif';
        ctx.fillText(`${selectedUnit.unitNo} · ${selectedUnit.court} · ${selectedUnit.model} · ${selectedUnit.buaSqm} m²`, 56, py + 48);
        ctx.fillStyle = '#0E7C94';
        ctx.font = 'bold 56px monospace';
        ctx.fillText(priceStr, 56, py + 132);
        ctx.fillStyle = '#476274';
        ctx.font = '600 26px -apple-system, sans-serif';
        ctx.fillText(`${selectedUnit.downPaymentPct}% Down · Delivery ${selectedUnit.deliveryDate} · selena-sos.web.app`, 56, H - 56);
      } else if (cardStyle === 'gallery') {
        ctx.fillStyle = '#FAF7F1';
        ctx.fillRect(0, 0, W, H);
        const imgH = isStory ? H - 520 : H - 410;
        if (img) drawCover(img, 56, 110, W - 112, imgH);
        ctx.fillStyle = '#0F2C3D';
        ctx.font = 'bold 34px -apple-system, sans-serif';
        ctx.fillText('VERANDA SAHL HASHEESH', 56, 76);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#0E7C94';
        ctx.font = 'bold 28px monospace';
        ctx.fillText(selectedUnit.unitNo, W - 56, 76);
        ctx.textAlign = 'left';
        const cy = 110 + imgH + 74;
        ctx.fillStyle = '#0F2C3D';
        ctx.font = 'bold 52px -apple-system, sans-serif';
        ctx.fillText(`${selectedUnit.model} · ${selectedUnit.buaSqm} m²`, 56, cy);
        ctx.fillStyle = '#0E7C94';
        ctx.font = 'bold 50px monospace';
        ctx.fillText(priceStr, 56, cy + 72);
      } else if (cardStyle === 'glass') {
        if (img) drawCover(img, 0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,0.93)';
        const ch = isStory ? 360 : 300;
        const cy = H - ch - 44;
        ctx.fillRect(44, cy, W - 88, ch);
        ctx.fillStyle = '#0E7C94';
        ctx.font = 'bold 24px -apple-system, sans-serif';
        ctx.fillText(`VERANDA SAHL HASHEESH  ·  ${selectedUnit.unitNo}`, 80, cy + 56);
        ctx.fillStyle = '#0F2C3D';
        ctx.font = 'bold 52px -apple-system, sans-serif';
        ctx.fillText(`${selectedUnit.court} · ${selectedUnit.model}`, 80, cy + 124);
        ctx.fillStyle = '#0E7C94';
        ctx.font = 'bold 52px monospace';
        ctx.fillText(priceStr, 80, cy + 206);
        ctx.fillStyle = '#476274';
        ctx.font = '600 24px -apple-system, sans-serif';
        ctx.fillText(`${selectedUnit.buaSqm} m² · ${selectedUnit.downPaymentPct}% Down · Delivery ${selectedUnit.deliveryDate}`, 80, cy + 258);
      } else {
        if (img) drawCover(img, 0, 0, W, H);
        const grad = ctx.createLinearGradient(0, Math.round(H * 0.65), 0, H);
        grad.addColorStop(0, 'rgba(15,44,61,0)');
        grad.addColorStop(1, 'rgba(15,44,61,0.84)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, Math.round(H * 0.65), W, H - Math.round(H * 0.65));
        ctx.fillStyle = '#9CEBFF';
        ctx.font = 'bold 24px -apple-system, sans-serif';
        ctx.fillText(`VERANDA SAHL HASHEESH · ${selectedUnit.unitNo}`, 56, H - 200);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 58px -apple-system, sans-serif';
        ctx.fillText(`${selectedUnit.model} · ${selectedUnit.buaSqm} m²`, 56, H - 130);
        ctx.fillStyle = '#E2F6FA';
        ctx.font = 'bold 42px monospace';
        ctx.fillText(`${priceStr}  ·  ${selectedUnit.downPaymentPct}% Down`, 56, H - 64);
      }
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `Veranda_${selectedUnit.unitNo}_${cardStyle}_${isStory ? '9x16' : '1x1'}.png`;
      a.click();
    };
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => render(img);
    img.onerror = () => render(null);
    img.src = photoSrc;
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
          Sales Operations Center &amp; Marketing Suite
        </div>
        <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
          Hold Approvals, Developer Submissions &amp; Social Media Studio
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Hold Approval Queue + Submission Center */}
        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs">
            <div className="px-5 py-4 bg-[#09172E] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#168DA8]" />
                <span className="text-sm font-bold">Live 24h Unit Hold Approval Queue</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 text-xs font-mono-num font-bold">
                {heldUnits.length} Active Holds
              </span>
            </div>
            <div className="divide-y divide-[#EAF0F7]">
              {heldUnits.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No units currently on hold. Lock any unit from Live Inventory to review it here.
                </div>
              ) : (
                heldUnits.slice(0, 8).map((u) => (
                  <div key={u.unitNo} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-mono-num text-sm font-bold text-[#09172E]">
                        {u.unitNo} · <span className="text-[#168DA8]">{u.court}</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {u.model} · {u.buaSqm} m² · {formatMoney(u.finalPriceEGP, currency)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onJumpToContracts}
                        className="px-3 py-1.5 rounded-lg bg-[#09172E] text-[#56CBE3] text-xs font-bold cursor-pointer"
                      >
                        Convert to SPA
                      </button>
                      <button
                        type="button"
                        onClick={() => onReleaseHold(u.unitNo)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#DCE5F2] hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5" /> Release
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#DCE5F2] p-5 space-y-3 shadow-2xs">
            <div className="flex items-center gap-2 text-sm font-bold text-[#09172E]">
              <Send className="w-4 h-4 text-[#168DA8]" /> Developer Submission Center (Selena HQ)
            </div>
            <p className="text-xs text-slate-500">
              Submit verified buyer KYC packet, deposit slip, and signed Reservation Form for unit <strong className="font-mono-num text-[#09172E]">{selectedUnit.unitNo}</strong> directly to Selena Development Commercial Ops.
            </p>
            <button
              type="button"
              onClick={() =>
                setSubmittedNote(`Packet for ${selectedUnit.unitNo} logged to Selena Development HQ queue (${new Date().toLocaleTimeString()}).`)
              }
              className="px-4 py-2.5 rounded-xl bg-[#168DA8] hover:bg-[#1486a3] text-[#09172E] text-xs font-bold cursor-pointer"
            >
              Submit Deal Packet to Selena HQ
            </button>
            {submittedNote && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
                ✓ {submittedNote}
              </div>
            )}
          </div>
        </div>

        {/* Social Media Studio */}
        <div className="lg:col-span-6 rounded-2xl bg-white border border-[#DCE5F2] p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#168DA8]" />
              <h2 className="font-serif-coastal text-xl font-bold text-[#09172E]">Social Media Studio · Unit Posts</h2>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-[#F7F9FC] border border-[#DCE5F2]">
              {(['square', 'story'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAspect(a)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                    aspect === a ? 'bg-[#09172E] text-[#56CBE3]' : 'text-slate-600'
                  }`}
                >
                  {a === 'square' ? 'IG Post 1:1' : 'Story / Reel 9:16'}
                </button>
              ))}
            </div>
          </div>

          {/* Bright photo-visible layout selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {([
                { id: 'split', label: 'Clean Split' },
                { id: 'glass', label: 'Floating Glass' },
                { id: 'gallery', label: 'Gallery Frame' },
                { id: 'sunlit', label: 'Sunlit Minimal' },
              ] as const).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCardStyle(s.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border ${
                    cardStyle === s.id
                      ? 'bg-[#0E7C94] text-white border-[#0E7C94]'
                      : 'bg-[#F7F9FC] text-[#09172E] border-[#DCE5F2]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={downloadVerandaCard}
              className="px-3 py-1 rounded-lg bg-[#09172E] text-[#9CEBFF] text-[11px] font-bold cursor-pointer"
            >
              Download HD PNG
            </button>
          </div>

          {/* Photo picker */}
          <div className="grid grid-cols-6 gap-1.5">
            {verandaPhotos.map((p) => (
              <button
                key={p.src}
                type="button"
                onClick={() => setPhotoSrc(p.src)}
                title={p.label}
                className={`rounded-lg overflow-hidden border-2 cursor-pointer ${
                  photoSrc === p.src ? 'border-[#0E7C94] ring-2 ring-[#0E7C94]/25' : 'border-transparent'
                }`}
              >
                <img src={p.src} alt={p.label} className="w-full h-10 object-cover" />
              </button>
            ))}
          </div>

          {/* 1. CLEAN SPLIT */}
          {cardStyle === 'split' && (
            <div
              className={`mx-auto rounded-2xl overflow-hidden flex flex-col bg-[#F7F3EB] text-[#0F2C3D] border border-[#DFD6C7] shadow-lg ${
                aspect === 'square' ? 'aspect-square max-w-[360px]' : 'aspect-[9/14] max-w-[270px]'
              }`}
            >
              <div className="relative flex-[1.35] overflow-hidden">
                <img src={photoSrc} alt="Veranda Promo" className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#0F2C3D] text-[9.5px] font-bold uppercase tracking-wider shadow-xs">
                  Veranda Sahl Hasheesh
                </span>
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#0F2C3D]/90 text-[#9CEBFF] font-mono-num text-[10px] font-bold">
                  {selectedUnit.unitNo}
                </span>
              </div>
              <div className="h-[3px] bg-[#0E7C94]" />
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#0E7C94]">
                      {selectedUnit.court} · {selectedUnit.model} Model
                    </div>
                    <div className="font-serif-coastal text-lg font-bold leading-tight mt-0.5">
                      Red Sea Riviera Living
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[8.5px] font-bold uppercase text-slate-500">Price</div>
                    <div className="font-mono-num text-sm font-bold text-[#0E7C94]">
                      {formatMoney(selectedUnit.finalPriceEGP, currency)}
                    </div>
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-[#E5DEC9] px-2.5 py-1.5 text-[10px] font-semibold text-[#0F2C3D] flex items-center justify-between">
                  <span>{selectedUnit.buaSqm} m² · {selectedUnit.downPaymentPct}% Down</span>
                  <span>Delivery {selectedUnit.deliveryDate}</span>
                </div>
              </div>
            </div>
          )}

          {/* 2. FLOATING GLASS */}
          {cardStyle === 'glass' && (
            <div
              className={`mx-auto rounded-2xl overflow-hidden relative border border-[#DFD6C7] shadow-lg ${
                aspect === 'square' ? 'aspect-square max-w-[360px]' : 'aspect-[9/14] max-w-[270px]'
              }`}
            >
              <img src={photoSrc} alt="Veranda Promo" className="w-full h-full object-cover" />
              <div className="absolute top-3 inset-x-3 rounded-xl bg-white/92 backdrop-blur-md px-3 py-1.5 flex items-center justify-between text-[#0F2C3D]">
                <span className="text-[10px] font-bold uppercase tracking-wider">Veranda Sahl Hasheesh</span>
                <span className="font-mono-num text-[10.5px] font-bold text-[#0E7C94]">{selectedUnit.unitNo}</span>
              </div>
              <div className="absolute bottom-3 inset-x-3 rounded-2xl bg-white/93 backdrop-blur-md p-3.5 text-[#0F2C3D] shadow-md">
                <div className="text-[9.5px] uppercase tracking-wider text-[#0E7C94] font-bold">
                  {selectedUnit.court} · {selectedUnit.model} Model
                </div>
                <div className="font-serif-coastal text-lg font-bold leading-tight mt-0.5">Red Sea Riviera Living</div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="font-mono-num text-sm font-bold text-[#0E7C94]">
                    {formatMoney(selectedUnit.finalPriceEGP, currency)}
                  </span>
                  <span className="text-[10px] text-slate-600 font-semibold">
                    {selectedUnit.buaSqm} m² · {selectedUnit.downPaymentPct}% Down
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 3. GALLERY FRAME */}
          {cardStyle === 'gallery' && (
            <div
              className={`mx-auto rounded-2xl p-3 bg-[#FAF7F1] text-[#0F2C3D] border border-[#DFD6C7] shadow-lg flex flex-col justify-between ${
                aspect === 'square' ? 'aspect-square max-w-[360px]' : 'aspect-[9/14] max-w-[270px]'
              }`}
            >
              <div className="flex items-center justify-between pb-2">
                <span className="text-[10px] font-bold uppercase tracking-widest">Veranda Sahl Hasheesh</span>
                <span className="font-mono-num text-[10.5px] font-bold text-[#0E7C94]">{selectedUnit.unitNo}</span>
              </div>
              <div className="flex-1 rounded-xl overflow-hidden border border-[#E5DEC9]">
                <img src={photoSrc} alt="Veranda Promo" className="w-full h-full object-cover" />
              </div>
              <div className="pt-2.5 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[9.5px] font-bold uppercase text-[#0E7C94]">{selectedUnit.court} · {selectedUnit.model}</div>
                  <div className="text-[11px] text-slate-600 font-medium">{selectedUnit.buaSqm} m² · {selectedUnit.downPaymentPct}% Down</div>
                </div>
                <div className="font-mono-num text-sm font-bold text-[#0F2C3D]">
                  {formatMoney(selectedUnit.finalPriceEGP, currency)}
                </div>
              </div>
            </div>
          )}

          {/* 4. SUNLIT MINIMAL */}
          {cardStyle === 'sunlit' && (
            <div
              className={`mx-auto rounded-2xl overflow-hidden relative text-white border border-[#DFD6C7] shadow-lg ${
                aspect === 'square' ? 'aspect-square max-w-[360px]' : 'aspect-[9/14] max-w-[270px]'
              }`}
            >
              <img src={photoSrc} alt="Veranda Promo" className="w-full h-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-[#0F2C3D]/85 via-[#0F2C3D]/40 to-transparent" />
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/92 text-[#0F2C3D] text-[10px] font-bold uppercase tracking-wider">
                Veranda · {selectedUnit.unitNo}
              </span>
              <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[9.5px] uppercase tracking-wider text-[#9CEBFF] font-bold">
                    {selectedUnit.court} · {selectedUnit.model}
                  </div>
                  <div className="font-serif-coastal text-lg font-bold leading-tight">Red Sea Riviera Living</div>
                  <div className="text-[10px] text-slate-100">{selectedUnit.buaSqm} m² · {selectedUnit.downPaymentPct}% Down</div>
                </div>
                <div className="px-2.5 py-1 rounded-lg bg-white text-[#0F2C3D] font-mono-num text-xs font-bold shrink-0">
                  {formatMoney(selectedUnit.finalPriceEGP, currency)}
                </div>
              </div>
            </div>
          )}

          <div className="rounded-xl bg-[#F7F9FC] border border-[#DCE5F2] p-3 text-xs text-slate-700 whitespace-pre-line font-medium">
            {caption}
          </div>

          <button
            type="button"
            onClick={copyCaption}
            className="w-full py-2.5 rounded-xl bg-[#09172E] text-[#56CBE3] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-[#168DA8]" />}
            <span>{copied ? 'Copied Post Caption!' : 'Copy Instagram / WhatsApp Caption'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ===================== 5. RESALE MARKETPLACE (SECONDARY MARKET) ===================== */
export const VerandaResaleView: React.FC<{ currency: CurrencyCode }> = ({ currency }) => {
  const resaleListings = [
    {
      unitNo: 'DA10-104',
      title: 'Signature 1BR Lagoon-View Residence (Alexandra · 1st Floor)',
      court: 'Court D · Building DA10',
      buaSqm: 73,
      askingEGP: 5650000,
      paidToDateEGP: 2825000,
      remainingEGP: 2825000,
      delivery: 'Ready / Immediate Transfer',
      img: '/assets/resale/balcony-pool-view.jpg',
      layoutImg: '/assets/resale/unit-da10-104-layout.jpg',
      pdfHref: '/assets/aistudio/Veranda_DA10-104_Resale_Offer_95cb0d23.pdf',
      proposalPdf: '/assets/aistudio/Veranda_DA10-104_Executive_Proposal_EGP__4__9ae74adf.pdf',
    },
    {
      unitNo: 'EA04-G02',
      title: '2BR Private Garden Suite (Alexandra · Ground Floor)',
      court: 'Court E · Building EA04',
      buaSqm: 125,
      askingEGP: 9450000,
      paidToDateEGP: 4725000,
      remainingEGP: 4725000,
      delivery: 'Q4 2026 · Assignment Ready',
      img: '/assets/resale/resort-pool-facade.jpg',
      layoutImg: '/assets/plans/alexandra/Alexandra_Ground_Floor_Plan_Redesigned.png',
      pdfHref: '/assets/plans/alexandra/Alexandra_Ground_Floor_Plan_Redesigned.pdf',
      proposalPdf: '/assets/aistudio/Veranda_DA10-104_Executive_Proposal_EGP__4__9ae74adf.pdf',
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
          Verified Owner Assignments · Selena Resale Desk
        </div>
        <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
          Veranda Resale &amp; Secondary Market
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Developer-verified resale opportunities including official DA10-104 Resale Offer dossier and instant transfer schedules.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {resaleListings.map((r) => (
          <div key={r.unitNo} className="rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs flex flex-col">
            <div className="relative aspect-[16/9] bg-[#09172E]">
              <img src={r.img} alt={r.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09172E]/90 via-transparent to-transparent" />
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#168DA8] text-white text-[10.5px] font-bold uppercase tracking-wider">
                Verified Resale · {r.unitNo}
              </span>
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <div className="font-serif-coastal text-xl font-bold">{r.title}</div>
                <div className="text-xs text-[#A5E5F5]">{r.court} · {r.buaSqm} m² · {r.delivery}</div>
              </div>
            </div>
            <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl bg-[#09172E] text-white p-3">
                  <div className="text-[10px] uppercase text-[#56CBE3] font-bold">Total Resale</div>
                  <div className="font-mono-num text-sm font-bold mt-0.5">{formatMoney(r.askingEGP, currency)}</div>
                </div>
                <div className="rounded-xl bg-[#F7F9FC] border border-[#DCE5F2] p-3">
                  <div className="text-[10px] uppercase text-slate-500 font-bold">Over / Paid</div>
                  <div className="font-mono-num text-sm font-bold text-[#1B3B6F] mt-0.5">{formatMoney(r.paidToDateEGP, currency)}</div>
                </div>
                <div className="rounded-xl bg-[#F7F9FC] border border-[#DCE5F2] p-3">
                  <div className="text-[10px] uppercase text-slate-500 font-bold">To Developer</div>
                  <div className="font-mono-num text-sm font-bold text-[#168DA8] mt-0.5">{formatMoney(r.remainingEGP, currency)}</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={r.pdfHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#1B3B6F] hover:bg-[#192f5c] text-white text-xs font-bold text-center"
                >
                  Open Resale Offer PDF
                </a>
                <a
                  href={r.proposalPdf}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#168DA8] hover:bg-[#1486a3] text-white text-xs font-bold text-center"
                >
                  Executive Proposal PDF
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ===================== 6. EXECUTIVE SALES, BROKERS & LANDLORDS PROGRESS REPORTS ===================== */
interface RawReportUnit {
  u: string;
  z?: string;
  m?: string;
  st?: string;
  up?: number;
  cp?: number;
  ch?: string;
  cn?: string;
  sd?: string;
  cl?: string;
  dpPct?: number;
}

export const VerandaReportsView: React.FC<{
  units: VerandaUnit[];
  currency: CurrencyCode;
}> = ({ units, currency }) => {
  const [reportTab, setReportTab] = useState<'sales' | 'brokers' | 'landlords'>('sales');
  const byCourt: Record<string, { court: string; total: number; avail: number; hold: number; sold: number; valueEGP: number }> = {};
  for (const u of units) {
    const k = u.court || 'Court D';
    if (!byCourt[k]) byCourt[k] = { court: k, total: 0, avail: 0, hold: 0, sold: 0, valueEGP: 0 };
    byCourt[k].total += 1;
    if (u.status === 'Available') byCourt[k].avail += 1;
    else if (u.status === 'Hold') byCourt[k].hold += 1;
    else byCourt[k].sold += 1;
    byCourt[k].valueEGP += u.finalPriceEGP;
  }
  const courtRows = Object.values(byCourt).sort((a, b) => a.court.localeCompare(b.court));
  const totalVal = units.reduce((a, u) => a + u.finalPriceEGP, 0);
  const availVal = units.filter((u) => u.status === 'Available').reduce((a, u) => a + u.finalPriceEGP, 0);

  // Real Landlord Progress metrics computed directly from SOS-main initialReportsDataset.json
  const datasetUnits = ((initialReportsRaw as { units?: RawReportUnit[] }).units || []);
  const landlordZones: Record<
    string,
    { zone: string; total: number; contracted: number; reserved: number; available: number; contractedEGP: number; availableEGP: number }
  > = {};
  let totalContractedCount = 0;
  let totalContractedEGP = 0;
  let totalAgencyDeals = 0;
  let totalDirectDeals = 0;
  const topAgencies: Record<string, { name: string; deals: number; volumeEGP: number }> = {};

  for (const r of datasetUnits) {
    const z = `Court ${r.z || 'D'}`;
    if (!landlordZones[z]) {
      landlordZones[z] = { zone: z, total: 0, contracted: 0, reserved: 0, available: 0, contractedEGP: 0, availableEGP: 0 };
    }
    const st = (r.st || '').toLowerCase();
    const price = r.cp || r.up || 0;
    landlordZones[z].total += 1;
    if (st.includes('contract') || st.includes('sold')) {
      landlordZones[z].contracted += 1;
      landlordZones[z].contractedEGP += price;
      totalContractedCount += 1;
      totalContractedEGP += price;
      if ((r.ch || '').toLowerCase().includes('agency') || (r.ch || '').toLowerCase().includes('broker')) {
        totalAgencyDeals += 1;
        const ag = (r.cn || 'Agency Partner').trim();
        if (!topAgencies[ag]) topAgencies[ag] = { name: ag, deals: 0, volumeEGP: 0 };
        topAgencies[ag].deals += 1;
        topAgencies[ag].volumeEGP += price;
      } else {
        totalDirectDeals += 1;
      }
    } else if (st.includes('reserv') || st.includes('hold')) {
      landlordZones[z].reserved += 1;
    } else {
      landlordZones[z].available += 1;
      landlordZones[z].availableEGP += r.up || price;
    }
  }
  const landlordZoneRows = Object.values(landlordZones).sort((a, b) => a.zone.localeCompare(b.zone));
  const topAgencyRows = Object.values(topAgencies).sort((a, b) => b.volumeEGP - a.volumeEGP).slice(0, 8);
  const overallProgressPct = datasetUnits.length ? Math.round((totalContractedCount / datasetUnits.length) * 100) : 0;

  const brokerReportRows = INITIAL_BROKERS.map((b) => {
    const avgDeal = 6850000;
    const grossVolume = b.dealsCount * avgDeal;
    const totalComm = Math.round(grossVolume * (b.commissionPct / 100));
    return { ...b, grossVolume, totalComm };
  });
  const totalBrokerVolume = brokerReportRows.reduce((a, r) => a + r.grossVolume, 0);
  const totalBrokerComm = brokerReportRows.reduce((a, r) => a + r.totalComm, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
            Commercial Intelligence · Al Selena Hotels &amp; Development
          </div>
          <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
            {reportTab === 'sales'
              ? 'Sales & Inventory Executive Report'
              : reportTab === 'brokers'
              ? 'Brokers Performance & Commission Report'
              : 'Landlords Progress & Revenue Report'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <div className="inline-flex p-1 rounded-xl bg-white border border-[#DCE5F2]">
            <button
              type="button"
              onClick={() => setReportTab('sales')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                reportTab === 'sales' ? 'bg-[#09172E] text-[#56CBE3]' : 'text-slate-600'
              }`}
            >
              Sales Report
            </button>
            <button
              type="button"
              onClick={() => setReportTab('brokers')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                reportTab === 'brokers' ? 'bg-[#09172E] text-[#56CBE3]' : 'text-slate-600'
              }`}
            >
              Brokers Report
            </button>
            <button
              type="button"
              onClick={() => setReportTab('landlords')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                reportTab === 'landlords' ? 'bg-[#09172E] text-[#56CBE3]' : 'text-slate-600'
              }`}
            >
              Landlords Progress
            </button>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-[#09172E] hover:bg-[#1B3B6F] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#56CBE3]" /> Print Report (PDF)
          </button>
        </div>
      </div>

      {reportTab === 'landlords' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#09172E] text-white p-5">
              <div className="text-[10.5px] uppercase tracking-widest text-[#56CBE3] font-bold">Total Contracted Revenue</div>
              <div className="font-mono-num text-2xl font-bold mt-1">{formatMoney(totalContractedEGP, currency)}</div>
              <div className="text-xs text-slate-300 mt-1">{totalContractedCount.toLocaleString()} Contracted Units</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE5F2] p-5">
              <div className="text-[10.5px] uppercase tracking-widest text-[#168DA8] font-bold">Project Sales Progress</div>
              <div className="font-mono-num text-2xl font-bold text-[#09172E] mt-1">{overallProgressPct}%</div>
              <div className="text-xs text-slate-500 mt-1">{totalContractedCount} of {datasetUnits.length} Tracked Units</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE5F2] p-5">
              <div className="text-[10.5px] uppercase tracking-widest text-[#168DA8] font-bold">Agency vs. Direct Mix</div>
              <div className="font-mono-num text-2xl font-bold text-[#1B3B6F] mt-1">
                {totalContractedCount ? Math.round((totalAgencyDeals / totalContractedCount) * 100) : 0}% / {totalContractedCount ? Math.round((totalDirectDeals / totalContractedCount) * 100) : 0}%
              </div>
              <div className="text-xs text-slate-500 mt-1">{totalAgencyDeals} Agency · {totalDirectDeals} Direct</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE5F2] p-5">
              <div className="text-[10.5px] uppercase tracking-widest text-[#168DA8] font-bold">Unsold Inventory Value</div>
              <div className="font-mono-num text-xl font-bold text-emerald-700 mt-1">{formatMoney(availVal, currency)}</div>
              <div className="text-xs text-slate-500 mt-1">Active Release Balance</div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 bg-[#F7F9FC] border-b border-[#DCE5F2] text-xs font-bold uppercase tracking-wider text-[#1B3B6F]">
              Landlord Progress by Enclave / Court (Live SOS Dataset)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#09172E] text-white text-[11px] uppercase tracking-wider whitespace-nowrap">
                    <th className="py-3 px-4">Enclave</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Contracted</th>
                    <th className="py-3 px-4 text-right">Reserved</th>
                    <th className="py-3 px-4 text-right">Available</th>
                    <th className="py-3 px-4">Progress %</th>
                    <th className="py-3 px-4 text-right">Contracted Revenue ({currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAF0F7]">
                  {landlordZoneRows.map((z) => {
                    const pct = z.total ? Math.round((z.contracted / z.total) * 100) : 0;
                    return (
                      <tr key={z.zone} className="hover:bg-[#F7F9FC]">
                        <td className="py-3 px-4 font-bold text-[#09172E]">{z.zone}</td>
                        <td className="py-3 px-4 text-right font-mono-num">{z.total}</td>
                        <td className="py-3 px-4 text-right font-mono-num font-bold text-emerald-700">{z.contracted}</td>
                        <td className="py-3 px-4 text-right font-mono-num text-amber-600">{z.reserved}</td>
                        <td className="py-3 px-4 text-right font-mono-num text-[#168DA8]">{z.available}</td>
                        <td className="py-3 px-4 min-w-[140px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 rounded-full bg-[#EAF0F7] overflow-hidden">
                              <div className="h-full bg-[#168DA8] rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="font-mono-num text-xs font-bold text-[#09172E] w-9 text-right">{pct}%</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-bold text-[#09172E] whitespace-nowrap">
                          {formatMoney(z.contractedEGP, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 bg-[#F7F9FC] border-b border-[#DCE5F2] text-xs font-bold uppercase tracking-wider text-[#1B3B6F]">
              Top Contributing Brokerage Partners (Verified Contracted Sales)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#09172E] text-white text-[11px] uppercase tracking-wider whitespace-nowrap">
                    <th className="py-3 px-4">Agency / Channel Partner</th>
                    <th className="py-3 px-4 text-right">Contracted Units</th>
                    <th className="py-3 px-4 text-right">Contracted Sales Volume ({currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAF0F7]">
                  {topAgencyRows.map((a) => (
                    <tr key={a.name} className="hover:bg-[#F7F9FC]">
                      <td className="py-3 px-4 font-bold text-[#09172E]">{a.name}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-[#168DA8]">{a.deals}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-[#09172E] whitespace-nowrap">
                        {formatMoney(a.volumeEGP, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : reportTab === 'sales' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#09172E] text-white p-5">
              <div className="text-[10.5px] uppercase tracking-widest text-[#56CBE3] font-bold">Total Mastersheet Value</div>
              <div className="font-mono-num text-2xl font-bold mt-1">{formatMoney(totalVal, currency)}</div>
              <div className="text-xs text-slate-300 mt-1">{units.length} Total Units Tracked</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE5F2] p-5">
              <div className="text-[10.5px] uppercase tracking-widest text-[#168DA8] font-bold">Available Unsold Stock</div>
              <div className="font-mono-num text-2xl font-bold text-[#09172E] mt-1">{formatMoney(availVal, currency)}</div>
              <div className="text-xs text-slate-500 mt-1">{units.filter((u) => u.status === 'Available').length} Units Ready to Sell</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE5F2] p-5">
              <div className="text-[10.5px] uppercase tracking-widest text-[#168DA8] font-bold">Absorption Rate</div>
              <div className="font-mono-num text-2xl font-bold text-emerald-700 mt-1">
                {units.length ? Math.round((units.filter((u) => u.status === 'Sold').length / units.length) * 100) : 0}%
              </div>
              <div className="text-xs text-slate-500 mt-1">{units.filter((u) => u.status === 'Sold').length} Sold · {units.filter((u) => u.status === 'Hold').length} On Hold</div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 bg-[#F7F9FC] border-b border-[#DCE5F2] text-xs font-bold uppercase tracking-wider text-[#1B3B6F]">
              Sales &amp; Stock Breakdown by Enclave / Court
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#09172E] text-white text-[11px] uppercase tracking-wider whitespace-nowrap">
                    <th className="py-3 px-4">Court / Enclave</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Available</th>
                    <th className="py-3 px-4 text-right">On Hold</th>
                    <th className="py-3 px-4 text-right">Sold</th>
                    <th className="py-3 px-4 text-right">Gross Value ({currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAF0F7]">
                  {courtRows.map((row) => (
                    <tr key={row.court} className="hover:bg-[#F7F9FC]">
                      <td className="py-3 px-4 font-bold text-[#09172E]">{row.court}</td>
                      <td className="py-3 px-4 text-right font-mono-num">{row.total}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-[#168DA8]">{row.avail}</td>
                      <td className="py-3 px-4 text-right font-mono-num text-amber-600">{row.hold}</td>
                      <td className="py-3 px-4 text-right font-mono-num text-emerald-700">{row.sold}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-[#09172E] whitespace-nowrap">
                        {formatMoney(row.valueEGP, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#09172E] text-white p-5">
              <div className="text-[10.5px] uppercase tracking-widest text-[#56CBE3] font-bold">Channel Closed Volume</div>
              <div className="font-mono-num text-2xl font-bold mt-1">{formatMoney(totalBrokerVolume, currency)}</div>
              <div className="text-xs text-slate-300 mt-1">{brokerReportRows.reduce((a, r) => a + r.dealsCount, 0)} Verified Broker Deals (Sample)</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE5F2] p-5">
              <div className="text-[10.5px] uppercase tracking-widest text-[#168DA8] font-bold">Total Commission Accrued</div>
              <div className="font-mono-num text-2xl font-bold text-[#09172E] mt-1">{formatMoney(totalBrokerComm, currency)}</div>
              <div className="text-xs text-slate-500 mt-1">Across {brokerReportRows.length} Active Partner Agencies</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE5F2] p-5">
              <div className="text-[10.5px] uppercase tracking-widest text-[#168DA8] font-bold">Average Commission Rate</div>
              <div className="font-mono-num text-2xl font-bold text-[#1B3B6F] mt-1">4.6%</div>
              <div className="text-xs text-slate-500 mt-1">Payable within 14 days of SPA &amp; DP clearance</div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 bg-[#F7F9FC] border-b border-[#DCE5F2] text-xs font-bold uppercase tracking-wider text-[#1B3B6F]">
              Brokerage Channel Leaderboard &amp; Commission Ledger
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#09172E] text-white text-[11px] uppercase tracking-wider whitespace-nowrap">
                    <th className="py-3 px-4">Brokerage Partner</th>
                    <th className="py-3 px-4">Tier</th>
                    <th className="py-3 px-4 text-right">Closed Deals</th>
                    <th className="py-3 px-4 text-right">Comm. %</th>
                    <th className="py-3 px-4 text-right">Gross Volume ({currency})</th>
                    <th className="py-3 px-4 text-right">Commission ({currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAF0F7]">
                  {brokerReportRows.map((b) => (
                    <tr key={b.id} className="hover:bg-[#F7F9FC]">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#09172E]">{b.name}</div>
                        <div className="text-[11px] text-slate-500">{b.rep} · {b.regNo}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F7F9FC] border border-[#DCE5F2] text-xs font-bold text-[#1B3B6F]">
                          {b.tier}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold">{b.dealsCount}</td>
                      <td className="py-3 px-4 text-right font-mono-num text-[#168DA8] font-bold">{b.commissionPct}%</td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-[#09172E] whitespace-nowrap">
                        {formatMoney(b.grossVolume, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-emerald-700 whitespace-nowrap">
                        {formatMoney(b.totalComm, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
