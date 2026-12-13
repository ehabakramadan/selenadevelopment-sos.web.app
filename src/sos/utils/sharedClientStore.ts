import {
  findNationalityByAr,
  findNationalityByEn,
} from '../data/nationalities';
import { formatAutoDateMask, formatIssueDateKeep } from './dateInput';
import { ContractBuyer, emptyContractBuyer } from './contractGenerator';
import { UrfBuyerRecord } from './urfGenerator';
import customersSeed from '../data/customersSeed.json';
import { auth } from '../services/firebase';

export interface SharedClientRecord {
  fullName: string;
  nameEn: string;
  nameAr: string;
  nationality: string;
  nationalityEn: string;
  nationalityAr: string;
  idType: 'National ID' | 'Passport';
  idNumber: string;
  issueDate: string;
  expiryDate: string;
  phone: string;
  email: string;
  address: string;
  addressEn: string;
  addressAr: string;
}

export interface SharedUnitClientState {
  unitNo: string;
  updatedAt: string;
  buyers: SharedClientRecord[];
  lastRequestedAmountEGP?: number;
  lastPaidAmountEGP?: number;
  lastPaymentDate?: string;
  lastBankId?: string;
}

const isArabic = (s: string) => /[\u0600-\u06FF]/.test(s || '');

const normUnitKey = (unitNo: string) =>
  (unitNo || '').trim().toUpperCase();

const clientStorageKey = (unitNo: string) =>
  `sos-client:${normUnitKey(unitNo)}`;

const legacyUrfKey = (unitNo: string) =>
  `sos-urf:${(unitNo || '').trim()}`;

export const emptyUrfBuyer = (): UrfBuyerRecord => ({
  fullName: '',
  nationality: '',
  idType: 'Passport',
  idNumber: '',
  issueDate: '',
  expiryDate: '',
  phone: '',
  email: '',
  address: '',
});

export function urfBuyerToShared(
  b: UrfBuyerRecord,
  existing?: Partial<SharedClientRecord>
): SharedClientRecord {
  const full = (b.fullName || '').trim();
  const nat = (b.nationality || '').trim();
  const addr = (b.address || '').trim();
  const natEnMatch = findNationalityByEn(nat);
  const natArMatch = findNationalityByAr(nat);

  const nameEn = isArabic(full) ? existing?.nameEn || '' : full;
  const nameAr = isArabic(full) ? full : existing?.nameAr || '';
  const nationalityEn =
    natEnMatch?.en ||
    natArMatch?.en ||
    (isArabic(nat) ? existing?.nationalityEn || '' : nat);
  const nationalityAr =
    natEnMatch?.ar ||
    natArMatch?.ar ||
    (isArabic(nat) ? nat : existing?.nationalityAr || '');
  const addressEn = isArabic(addr) ? existing?.addressEn || '' : addr;
  const addressAr = isArabic(addr) ? addr : existing?.addressAr || '';

  return {
    fullName: full || nameEn || nameAr,
    nameEn,
    nameAr,
    nationality: nationalityEn || nat || nationalityAr,
    nationalityEn,
    nationalityAr,
    idType: b.idType === 'Passport' ? 'Passport' : 'National ID',
    idNumber: (b.idNumber || '').trim(),
    issueDate: formatIssueDateKeep((b.issueDate || '').trim()),
    expiryDate: formatAutoDateMask((b.expiryDate || '').trim()),
    phone: (b.phone || '').trim(),
    email: (b.email || '').trim(),
    address: addr || addressEn || addressAr,
    addressEn,
    addressAr,
  };
}

export function contractBuyerToShared(
  b: ContractBuyer,
  existing?: Partial<SharedClientRecord>
): SharedClientRecord {
  const nameEn = (b.nameEn || '').trim();
  const nameAr = (b.nameAr || '').trim();
  const natEn = (b.nationalityEn || '').trim();
  const natAr = (b.nationalityAr || '').trim();
  const addrEn = (b.addressEn || '').trim();
  const addrAr = (b.addressAr || '').trim();
  const pairEn = findNationalityByEn(natEn);
  const pairAr = findNationalityByAr(natAr);

  return {
    fullName: nameEn || nameAr || existing?.fullName || '',
    nameEn,
    nameAr,
    nationality: natEn || pairAr?.en || natAr || existing?.nationality || '',
    nationalityEn: natEn || pairAr?.en || '',
    nationalityAr: natAr || pairEn?.ar || '',
    idType: b.idType === 'Passport' ? 'Passport' : 'National ID',
    idNumber: (b.idNumber || '').trim(),
    issueDate: formatIssueDateKeep((b.issueDate || '').trim()),
    expiryDate: formatAutoDateMask((b.expiryDate || '').trim()),
    phone: (b.phone || '').trim(),
    email: (b.email || '').trim(),
    address: addrEn || addrAr || existing?.address || '',
    addressEn: addrEn,
    addressAr: addrAr,
  };
}

export function sharedToUrfBuyer(s: SharedClientRecord): UrfBuyerRecord {
  return {
    fullName: s.nameEn || s.fullName || s.nameAr || '',
    nationality: s.nationalityEn || s.nationality || s.nationalityAr || '',
    idType: s.idType === 'Passport' ? 'Passport' : 'National ID',
    idNumber: s.idNumber || '',
    issueDate: s.issueDate || '',
    expiryDate: s.expiryDate || '',
    phone: s.phone || '',
    email: s.email || '',
    address: s.addressEn || s.address || s.addressAr || '',
  };
}

export function sharedToContractBuyer(s: SharedClientRecord): ContractBuyer {
  const full = (s.fullName || '').trim();
  const nat = (s.nationality || '').trim();
  const addr = (s.address || '').trim();
  const pairEn = findNationalityByEn(s.nationalityEn || nat);
  const pairAr = findNationalityByAr(s.nationalityAr || nat);
  return {
    ...emptyContractBuyer(),
    nameEn: (s.nameEn || (!isArabic(full) ? full : '') || '').trim(),
    nameAr: (s.nameAr || (isArabic(full) ? full : '') || '').trim(),
    nationalityEn:
      (
        s.nationalityEn ||
        pairEn?.en ||
        pairAr?.en ||
        (!isArabic(nat) ? nat : '') ||
        ''
      ).trim(),
    nationalityAr:
      (
        s.nationalityAr ||
        pairEn?.ar ||
        pairAr?.ar ||
        (isArabic(nat) ? nat : '') ||
        ''
      ).trim(),
    idType: s.idType === 'Passport' ? 'Passport' : 'National ID',
    idNumber: (s.idNumber || '').trim(),
    issueDate: formatIssueDateKeep(s.issueDate || ''),
    expiryDate: formatAutoDateMask(s.expiryDate || ''),
    addressEn: (s.addressEn || (!isArabic(addr) ? addr : '') || '').trim(),
    addressAr: (s.addressAr || (isArabic(addr) ? addr : '') || '').trim(),
    phone: (s.phone || '').trim(),
    email: (s.email || '').trim(),
  };
}

export function hasAnyBuyerData(b: Partial<UrfBuyerRecord | ContractBuyer>): boolean {
  return Object.entries(b).some(([k, v]) => {
    if (k === 'idType') return false;
    return typeof v === 'string' && v.trim() !== '';
  });
}

export function loadSharedUnitClient(unitNo: string): SharedUnitClientState | null {
  // Never expose stored or seeded confidential customer details to unauthenticated guests
  if (!auth.currentUser) return null;
  try {
    const raw = localStorage.getItem(clientStorageKey(unitNo));
    if (raw) {
      const parsed = JSON.parse(raw) as SharedUnitClientState;
      if (parsed && Array.isArray(parsed.buyers) && parsed.buyers.length > 0) {
        return parsed;
      }
    }
    const legacyRaw = localStorage.getItem(legacyUrfKey(unitNo));
    if (legacyRaw) {
      const leg = JSON.parse(legacyRaw) as {
        buyer?: UrfBuyerRecord;
        joints?: UrfBuyerRecord[];
        paid?: number;
        paymentDate?: string;
      };
      const all = [leg.buyer, ...(leg.joints || [])].filter(Boolean) as UrfBuyerRecord[];
      if (all.some((b) => hasAnyBuyerData(b))) {
        return {
          unitNo: normUnitKey(unitNo),
          updatedAt: new Date().toISOString(),
          buyers: all.map((b) => urfBuyerToShared(b)),
          lastPaidAmountEGP: leg.paid,
          lastPaymentDate: leg.paymentDate,
        };
      }
    }

    // Fallback: Check customers seed database for ALL buyers matching this unit number (supports co-buyers!)
    const targetUnit = normUnitKey(unitNo);
    const matchingSeeds = (customersSeed as any[]).filter((c) => {
      if (!c || !(c.nameEn || c.nameAr)) return false;
      const units = (c.interestedUnits || '')
        .split(/[,\s/]+/)
        .map((u: string) => normUnitKey(u));
      return units.includes(targetUnit);
    });
    if (matchingSeeds.length > 0) {
      return {
        unitNo: targetUnit,
        updatedAt: new Date().toISOString(),
        buyers: matchingSeeds.map((seed) => ({
          fullName: seed.nameEn || seed.nameAr,
          nameEn: seed.nameEn || '',
          nameAr: seed.nameAr || '',
          nationality: seed.nationalityEn || seed.nationalityAr || '',
          nationalityEn: seed.nationalityEn || '',
          nationalityAr: seed.nationalityAr || '',
          idType: seed.idType === 'National ID' ? 'National ID' : 'Passport',
          idNumber: seed.idNumber || '',
          issueDate: seed.issueDate || '',
          expiryDate: seed.expiryDate || '',
          address: seed.addressEn || seed.addressAr || '',
          addressEn: seed.addressEn || '',
          addressAr: seed.addressAr || '',
          phone: seed.phone || '',
          email: seed.email || '',
        })),
      };
    }
  } catch {
    // Ignore localStorage parse errors
  }
  return null;
}

export function saveSharedUnitClientFromUrf(
  unitNo: string,
  primaryBuyer: UrfBuyerRecord,
  jointBuyers: UrfBuyerRecord[],
  meta?: {
    requestedAmountEGP?: number;
    paidAmountEGP?: number;
    paymentDate?: string;
    bankId?: string;
    ref?: string;
  }
): void {
  if (!auth.currentUser) return;
  try {
    const prev = loadSharedUnitClient(unitNo);
    const list = [primaryBuyer, ...jointBuyers].filter((b, i) =>
      i === 0 ? true : hasAnyBuyerData(b)
    );
    if (!list.some((b) => hasAnyBuyerData(b))) return;

    const buyers = list.map((b, idx) => urfBuyerToShared(b, prev?.buyers?.[idx]));
    const next: SharedUnitClientState = {
      unitNo: normUnitKey(unitNo),
      updatedAt: new Date().toISOString(),
      buyers,
      lastRequestedAmountEGP: meta?.requestedAmountEGP ?? prev?.lastRequestedAmountEGP,
      lastPaidAmountEGP: meta?.paidAmountEGP ?? prev?.lastPaidAmountEGP,
      lastPaymentDate: meta?.paymentDate || prev?.lastPaymentDate,
      lastBankId: meta?.bankId || prev?.lastBankId,
    };
    localStorage.setItem(clientStorageKey(unitNo), JSON.stringify(next));
    localStorage.setItem(
      legacyUrfKey(unitNo),
      JSON.stringify({
        ref: meta?.ref || '',
        buyer: sharedToUrfBuyer(buyers[0]),
        joints: buyers.slice(1).map(sharedToUrfBuyer),
        paid: next.lastPaidAmountEGP ?? next.lastRequestedAmountEGP ?? 0,
        paymentDate: next.lastPaymentDate || '',
      })
    );
  } catch {
    // Ignore storage errors
  }
}

export function saveSharedUnitClientFromContract(
  unitNo: string,
  contractBuyers: ContractBuyer[],
  meta?: {
    paidAmountEGP?: number;
    paymentDate?: string;
  }
): void {
  if (!auth.currentUser) return;
  try {
    const prev = loadSharedUnitClient(unitNo);
    const list = contractBuyers.filter((b, i) => (i === 0 ? true : hasAnyBuyerData(b)));
    if (!list.some((b) => hasAnyBuyerData(b))) return;

    const buyers = list.map((b, idx) => contractBuyerToShared(b, prev?.buyers?.[idx]));
    const next: SharedUnitClientState = {
      unitNo: normUnitKey(unitNo),
      updatedAt: new Date().toISOString(),
      buyers,
      lastRequestedAmountEGP: prev?.lastRequestedAmountEGP,
      lastPaidAmountEGP: meta?.paidAmountEGP ?? prev?.lastPaidAmountEGP,
      lastPaymentDate: meta?.paymentDate || prev?.lastPaymentDate,
      lastBankId: prev?.lastBankId,
    };
    localStorage.setItem(clientStorageKey(unitNo), JSON.stringify(next));
    localStorage.setItem(
      legacyUrfKey(unitNo),
      JSON.stringify({
        buyer: sharedToUrfBuyer(buyers[0]),
        joints: buyers.slice(1).map(sharedToUrfBuyer),
        paid: next.lastPaidAmountEGP ?? next.lastRequestedAmountEGP ?? 0,
        paymentDate: next.lastPaymentDate || '',
      })
    );
  } catch {
    // Ignore storage errors
  }
}
