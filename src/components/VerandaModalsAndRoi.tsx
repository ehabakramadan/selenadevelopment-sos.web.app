import React, { useEffect, useMemo, useState } from 'react';
import { X, Printer, TrendingUp, CheckCircle2, FileSpreadsheet, Sliders } from 'lucide-react';
import {
  CurrencyCode,
  VerandaUnit,
  formatMoney,
} from '../data/verandaData';
import {
  openExactSosDataSheet,
  openExactSosPaymentPlan,
  openExactSosProposal,
  toSosUnitDetails,
} from '../utils/sosExactTemplates';
import { buildProposalPreviewHtml } from '../sos/utils/proposalPreview';
import type { LetterheadOutputMode } from '../sos/utils/letterhead';
import type { PaymentPlanConfig } from '../sos/types/proposal';
import { PaymentPlanCustomizer } from './PaymentPlanCustomizer';
import {
  calculateRentalYield,
  getMarketScenarioMatrix,
  getRecommendedNightlyRate,
  getUnitBenchmarks,
  YieldParams,
} from '../sos/utils/yieldCalculator';

/* ===================== PAYMENT PLAN MODAL ===================== */
export const VerandaPlanModal: React.FC<{
  unit: VerandaUnit | null;
  currency: CurrencyCode;
  planOverrides: Partial<PaymentPlanConfig>;
  onUpdatePlanOverrides: (next: Partial<PaymentPlanConfig>) => void;
  onClose: () => void;
}> = ({ unit, currency, planOverrides, onUpdatePlanOverrides, onClose }) => {
  const [mode, setMode] = useState<'pdf' | 'paper'>('pdf');
  const [showCustomizer, setShowCustomizer] = useState(false);
  const hasCustom = Object.values(planOverrides).some((v) => v !== undefined);

  const sosUnit = useMemo(() => {
    if (!unit) return null;
    return toSosUnitDetails(unit, planOverrides);
  }, [unit, planOverrides]);

  if (!unit || !sosUnit) return null;

  const dpAmount = Number.isFinite(sosUnit.downPaymentEGP) ? sosUnit.downPaymentEGP : 0;
  const dpPctDisplay = Number.isFinite(sosUnit.downPaymentPercent) ? sosUnit.downPaymentPercent : 0;
  const finalPrice = Number.isFinite(sosUnit.finalPriceEGP) ? sosUnit.finalPriceEGP : 0;
  const maintenance = Number.isFinite(sosUnit.maintenanceEGP) ? sosUnit.maintenanceEGP : 0;
  const firstInstallment = sosUnit.installmentRows?.[0]?.amountEGP ?? sosUnit.periodicInstallmentEGP ?? 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#09172E]/80 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#DCE5F2]" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3.5 bg-[#09172E] text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-serif-coastal text-xl font-semibold">Official Payment Plan</span>
            <span className="px-2.5 py-0.5 rounded bg-[#56CBE3]/20 text-[#56CBE3] font-mono-num text-xs font-bold">{unit.unitNo}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCustomizer((v) => !v)}
              title="Customize Unit Price, Discount, Down Payment & Instalments"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                showCustomizer || hasCustom
                  ? 'bg-[#56CBE3] text-[#09172E] border-[#56CBE3]'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/15'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Customize</span>
              {hasCustom && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />}
            </button>
            <div className="inline-flex p-0.5 rounded-lg bg-white/10 border border-white/15">
              {(
                [
                  { id: 'pdf', label: 'Branded' },
                  { id: 'paper', label: 'Plain' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                    mode === m.id ? 'bg-[#56CBE3] text-[#09172E]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => openExactSosPaymentPlan(unit, currency, planOverrides, mode)}
              className="px-3.5 py-1.5 rounded-lg bg-[#168DA8] hover:bg-[#137a92] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save PDF
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg bg-white/10 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {showCustomizer && (
            <PaymentPlanCustomizer
              unit={sosUnit}
              planOverrides={planOverrides}
              onUpdatePlanOverrides={onUpdatePlanOverrides}
            />
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#09172E] text-white p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-[#56CBE3] font-bold">Net Price</div>
              <div className="font-mono-num text-base font-bold mt-0.5">{formatMoney(finalPrice, currency)}</div>
            </div>
            <div className="rounded-xl bg-[#F7F9FC] border border-[#DCE5F2] p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                {sosUnit.paymentMode === 'cash' ? 'Full Cash Payment (100%)' : `Down Payment (${dpPctDisplay.toFixed(1)}%)`}
              </div>
              <div className="font-mono-num text-base font-bold text-[#09172E] mt-0.5">
                {formatMoney(sosUnit.paymentMode === 'cash' ? finalPrice : dpAmount, currency)}
              </div>
            </div>
            <div className="rounded-xl bg-[#F7F9FC] border border-[#DCE5F2] p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                {sosUnit.paymentMode === 'cash' ? 'Cash Discount' : 'Periodic Instalment'}
              </div>
              <div className="font-mono-num text-base font-bold text-[#168DA8] mt-0.5">
                {sosUnit.paymentMode === 'cash'
                  ? `${sosUnit.cashDiscountPercent ?? 30}%`
                  : formatMoney(firstInstallment, currency)}
              </div>
            </div>
            <div className="rounded-xl bg-[#F7F9FC] border border-[#DCE5F2] p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                {sosUnit.maintenancePercent || 10}% Maintenance
              </div>
              <div className="font-mono-num text-base font-bold text-[#09172E] mt-0.5">{formatMoney(maintenance, currency)}</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#DCE5F2] overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#09172E] text-white uppercase tracking-wider text-[10.5px]">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Milestone</th>
                  <th className="py-2.5 px-3">Due Date</th>
                  <th className="py-2.5 px-3 text-right">%</th>
                  <th className="py-2.5 px-3 text-right">Amount ({currency})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAF0F7]">
                {sosUnit.paymentMode === 'cash' ? (
                  <tr className="bg-[#F0FAFC] font-bold">
                    <td className="py-2 px-3 font-mono-num text-slate-500">1</td>
                    <td className="py-2 px-3 text-[#09172E]">Full Cash Settlement (Contract Signing)</td>
                    <td className="py-2 px-3 whitespace-nowrap">On Signing</td>
                    <td className="py-2 px-3 text-right font-mono-num text-[#168DA8]">100.0%</td>
                    <td className="py-2 px-3 text-right font-mono-num font-bold whitespace-nowrap">{formatMoney(finalPrice, currency)}</td>
                  </tr>
                ) : (
                  <>
                    <tr className="bg-[#F0FAFC] font-semibold">
                      <td className="py-2 px-3 font-mono-num text-slate-500">1</td>
                      <td className="py-2 px-3 text-[#09172E]">Contract Down Payment</td>
                      <td className="py-2 px-3 whitespace-nowrap">On Signing</td>
                      <td className="py-2 px-3 text-right font-mono-num text-[#168DA8]">{dpPctDisplay.toFixed(1)}%</td>
                      <td className="py-2 px-3 text-right font-mono-num font-bold whitespace-nowrap">{formatMoney(dpAmount, currency)}</td>
                    </tr>
                    {(sosUnit.installmentRows || []).map((row, idx) => {
                      const pct = finalPrice > 0 ? (row.amountEGP / finalPrice) * 100 : 0;
                      return (
                        <tr key={`${row.label}-${idx}`} className={row.isAnnual ? 'bg-[#FAF6EE] font-semibold' : ''}>
                          <td className="py-2 px-3 font-mono-num text-slate-500">{idx + 2}</td>
                          <td className="py-2 px-3 text-[#09172E]">{row.label}</td>
                          <td className="py-2 px-3 whitespace-nowrap">{row.dueDate}</td>
                          <td className="py-2 px-3 text-right font-mono-num text-[#168DA8]">{pct.toFixed(1)}%</td>
                          <td className="py-2 px-3 text-right font-mono-num font-bold whitespace-nowrap">{formatMoney(row.amountEGP, currency)}</td>
                        </tr>
                      );
                    })}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===================== UNIT PROPOSAL MODAL ===================== */
export const VerandaProposalModal: React.FC<{
  unit: VerandaUnit | null;
  currency: CurrencyCode;
  planOverrides: Partial<PaymentPlanConfig>;
  onUpdatePlanOverrides: (next: Partial<PaymentPlanConfig>) => void;
  onClose: () => void;
}> = ({ unit, currency, planOverrides, onUpdatePlanOverrides, onClose }) => {
  const [mode, setMode] = useState<'pdf' | 'paper'>('pdf');
  const [showCustomizer, setShowCustomizer] = useState(false);
  const hasCustom = Object.values(planOverrides).some((v) => v !== undefined);

  const sosUnit = useMemo(() => {
    if (!unit) return null;
    return toSosUnitDetails(unit, planOverrides);
  }, [unit, planOverrides]);

  const proposalHtml = useMemo(() => {
    if (!unit || !sosUnit) return '';
    return buildProposalPreviewHtml(currency, sosUnit, window.location.origin, mode, 0);
  }, [unit, sosUnit, currency, mode]);

  if (!unit || !sosUnit) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#09172E]/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4" onClick={onClose}>
      <div className="bg-[#0f1b30] rounded-2xl max-w-6xl w-full h-[94vh] flex flex-col overflow-hidden shadow-2xl border border-[#56CBE3]/30" onClick={(e) => e.stopPropagation()}>
        <div className="px-4 sm:px-5 py-3 bg-[#09172E] text-white flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="font-serif-coastal text-lg sm:text-xl font-semibold">
              Official Veranda Unit Proposal
            </span>
            <span className="px-2.5 py-0.5 rounded bg-[#56CBE3]/20 text-[#56CBE3] font-mono-num text-xs font-bold">
              {unit.unitNo}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCustomizer((v) => !v)}
              title="Customize Unit Price, Discount, Down Payment & Instalments"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                showCustomizer || hasCustom
                  ? 'bg-[#56CBE3] text-[#09172E] border-[#56CBE3]'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/15'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Customize</span>
              {hasCustom && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />}
            </button>
            <div className="inline-flex p-0.5 rounded-lg bg-white/10 border border-white/15">
              {(
                [
                  { id: 'pdf', label: 'Branded' },
                  { id: 'paper', label: 'Plain' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                    mode === m.id ? 'bg-[#56CBE3] text-[#09172E]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => openExactSosDataSheet(unit, currency, mode, planOverrides)}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#56CBE3]" /> Unit Data Sheet
            </button>
            <button
              type="button"
              onClick={() => openExactSosProposal(unit, currency, mode, planOverrides)}
              className="px-3.5 py-1.5 rounded-lg bg-[#168DA8] hover:bg-[#137a92] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save PDF
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {showCustomizer && (
          <div className="p-4 bg-[#FAF6EE] border-b border-[#DCE5F2] max-h-[42vh] overflow-y-auto">
            <PaymentPlanCustomizer
              unit={sosUnit}
              planOverrides={planOverrides}
              onUpdatePlanOverrides={onUpdatePlanOverrides}
            />
          </div>
        )}

        {/* Live Unit Proposal HTML Document Preview */}
        <div className="flex-1 bg-[#1b263b] overflow-hidden">
          <iframe
            title={`Veranda Unit Proposal ${unit.unitNo}`}
            srcDoc={proposalHtml}
            className="w-full h-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  );
};

/* ===================== EXACT SOS-MAIN RED SEA RENTAL YIELD & ROI VIEW ===================== */
export const VerandaRoiView: React.FC<{ unit: VerandaUnit; currency: CurrencyCode }> = ({
  unit,
  currency,
}) => {
  const sosUnit = useMemo(() => toSosUnitDetails(unit), [unit]);
  const benchmarks = useMemo(() => getUnitBenchmarks(sosUnit), [sosUnit]);
  const recRates = useMemo(() => getRecommendedNightlyRate(sosUnit), [sosUnit]);

  const [params, setParams] = useState<YieldParams>({
    nightlyRateUSD: recRates.midSeason,
    occupancyRate: benchmarks.marketBaselineOccupancy,
    managementFeePercent: 20,
    includeFurnishingCost: true,
  });

  useEffect(() => {
    setParams((prev) => ({
      ...prev,
      nightlyRateUSD: recRates.midSeason,
      occupancyRate: benchmarks.marketBaselineOccupancy,
    }));
  }, [unit.unitNo, recRates.midSeason, benchmarks.marketBaselineOccupancy]);

  const result = useMemo(() => calculateRentalYield(params, sosUnit), [params, sosUnit]);
  const scenarios = useMemo(
    () => getMarketScenarioMatrix(params.managementFeePercent, params.includeFurnishingCost, sosUnit),
    [params.managementFeePercent, params.includeFurnishingCost, sosUnit]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
            Calibrated Sahl Hasheesh Market Benchmarks (Booking.com / Airbnb / AirDNA)
          </div>
          <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
            Veranda Red Sea Rental Yield &amp; ROI Study
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Active Unit: <strong className="font-mono-num text-[#09172E]">{unit.unitNo}</strong> · {unit.court} · {unit.model} ({unit.buaSqm} m²) · {formatMoney(unit.finalPriceEGP, currency)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openExactSosProposal(unit, currency, 'pdf')}
          className="px-4 py-2 rounded-xl bg-[#09172E] hover:bg-[#1B3B6F] text-[#56CBE3] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Printer className="w-3.5 h-3.5" /> Export Full Proposal with ROI
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Controls */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#DCE5F2] p-5 space-y-4 shadow-2xs">
          <div className="text-xs font-bold uppercase tracking-wider text-[#1B3B6F]">
            Interactive Yield Drivers (SOS Engine)
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span>Blended Nightly ADR (USD)</span>
              <span className="font-mono-num font-bold text-[#168DA8]">${params.nightlyRateUSD} / night</span>
            </div>
            <input
              type="range"
              min={Math.max(30, recRates.lowSeason - 15)}
              max={recRates.peakSeason + 80}
              step={5}
              value={params.nightlyRateUSD}
              onChange={(e) => setParams({ ...params, nightlyRateUSD: Number(e.target.value) })}
              className="w-full accent-[#168DA8]"
            />
            <div className="flex justify-between text-[10.5px] text-slate-400 mt-1">
              <span>Low: ${recRates.lowSeason}</span>
              <span>Market: ${recRates.midSeason}</span>
              <span>Peak: ${recRates.peakSeason}</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span>Annual Occupancy ({result.annualNightsBooked} nights/yr)</span>
              <span className="font-mono-num font-bold text-[#168DA8]">{params.occupancyRate}%</span>
            </div>
            <input
              type="range"
              min={30}
              max={85}
              step={1}
              value={params.occupancyRate}
              onChange={(e) => setParams({ ...params, occupancyRate: Number(e.target.value) })}
              className="w-full accent-[#168DA8]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span>Hospitality Management &amp; Ops Fee</span>
              <span className="font-mono-num font-bold text-[#168DA8]">{params.managementFeePercent}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={30}
              step={1}
              value={params.managementFeePercent}
              onChange={(e) => setParams({ ...params, managementFeePercent: Number(e.target.value) })}
              className="w-full accent-[#168DA8]"
            />
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F7F9FC] border border-[#DCE5F2] cursor-pointer">
            <div className="text-xs">
              <div className="font-bold text-[#09172E]">Include Turnkey Furnishing Package</div>
              <div className="text-[11px] text-slate-500">
                +{formatMoney(benchmarks.furnishingPackageEGP, currency)} (Furniture, A/C &amp; Terrace)
              </div>
            </div>
            <input
              type="checkbox"
              checked={params.includeFurnishingCost}
              onChange={(e) => setParams({ ...params, includeFurnishingCost: e.target.checked })}
              className="w-4 h-4 accent-[#168DA8]"
            />
          </label>
        </div>

        {/* Right KPI Output + 4 Market Scenarios */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-[#09172E] text-white p-4">
              <div className="text-[10px] uppercase tracking-widest text-[#56CBE3] font-bold">Net Annual Yield</div>
              <div className="font-mono-num text-2xl font-bold mt-1">{result.netYieldAllInPercent.toFixed(1)}%</div>
              <div className="text-[10.5px] text-slate-300 mt-0.5">All-in Capital Basis</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE5F2] p-4">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Net Annual Income</div>
              <div className="font-mono-num text-lg font-bold text-emerald-700 mt-1">{formatMoney(result.netAnnualEGP, currency)}</div>
              <div className="text-[10.5px] text-slate-500 mt-0.5">${Math.round(result.netAnnualUSD).toLocaleString()}/yr USD</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE5F2] p-4">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Instalment Coverage</div>
              <div className="font-mono-num text-2xl font-bold text-[#168DA8] mt-1">{Math.round(result.installmentCoveragePercent)}%</div>
              <div className="text-[10.5px] text-slate-500 mt-0.5">Post-Delivery Offset</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE5F2] p-4">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-[#168DA8]" /> Payback
              </div>
              <div className="font-mono-num text-2xl font-bold text-[#09172E] mt-1">{result.paybackYears.toFixed(1)} yrs</div>
              <div className="text-[10.5px] text-slate-500 mt-0.5">Cash-on-Cash: {result.cashOnCashDownPaymentPercent.toFixed(0)}%</div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs">
            <div className="px-4 py-3 bg-[#F7F9FC] border-b border-[#DCE5F2] text-xs font-bold uppercase tracking-wider text-[#1B3B6F]">
              4-Scenario Veranda Sahl Hasheesh Market Comparison
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#09172E] text-white uppercase tracking-wider text-[10.5px] whitespace-nowrap">
                    <th className="py-2.5 px-3.5">Scenario</th>
                    <th className="py-2.5 px-3.5">Rate / Occ.</th>
                    <th className="py-2.5 px-3.5 text-right">Net Annual</th>
                    <th className="py-2.5 px-3.5 text-right">Net Yield</th>
                    <th className="py-2.5 px-3.5 text-right">Coverage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAF0F7]">
                  {scenarios.map((s) => (
                    <tr key={s.id} className={s.isBaseline ? 'bg-[#F0FAFC] font-semibold' : ''}>
                      <td className="py-2.5 px-3.5 text-[#09172E] font-bold flex items-center gap-1.5">
                        {s.isBaseline && <CheckCircle2 className="w-3.5 h-3.5 text-[#168DA8]" />}
                        {s.label}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600">{s.rateLabel} · {s.occupancyLabel}</td>
                      <td className="py-2.5 px-3.5 text-right font-mono-num font-bold text-emerald-700 whitespace-nowrap">
                        {formatMoney(s.netAnnualEGP, currency)}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono-num font-bold text-[#168DA8]">
                        {s.netYieldPercent.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono-num font-bold text-[#09172E]">
                        {Math.round(s.installmentCoveragePercent)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
