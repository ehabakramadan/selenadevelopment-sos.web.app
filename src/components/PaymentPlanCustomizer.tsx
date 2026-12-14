import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  InstallmentFrequency,
  PaymentPlanConfig,
  UnitDetails,
} from '../sos/types/proposal';
import {
  formatInstallmentLabelEn,
  formatPrice,
  getInstallmentFrequencyMeta,
} from '../sos/utils/formatters';

interface PaymentPlanCustomizerProps {
  unit: UnitDetails;
  planOverrides: Partial<PaymentPlanConfig>;
  onUpdatePlanOverrides: (next: Partial<PaymentPlanConfig>) => void;
}

export const PaymentPlanCustomizer: React.FC<PaymentPlanCustomizerProps> = ({
  unit,
  planOverrides,
  onUpdatePlanOverrides,
}) => {
  const [activeEditField, setActiveEditField] = useState<{
    key: string;
    raw: string;
  } | null>(null);

  const getFieldDisplayValue = (
    key: string,
    numericVal: number
  ): string | number =>
    activeEditField?.key === key ? activeEditField.raw : numericVal;

  const hasOverrides = Object.values(planOverrides).some(
    (v) => v !== undefined
  );

  return (
    <div
      className={`p-3.5 rounded-xl bg-white border border-zinc-200 shadow-xs space-y-3 text-xs ${
        planOverrides.paymentMode === 'cash'
          ? '[&>div:not(.cash-panel)]:hidden'
          : ''
      }`}
    >
      {/* Payment mode: Installments | Cash */}
      <div className="cash-panel flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Payment
          </span>
          <div className="inline-flex p-0.5 rounded-lg bg-zinc-100 border border-zinc-200">
            {(['installments', 'cash'] as const).map((m) => {
              const active = (planOverrides.paymentMode ?? 'installments') === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() =>
                    onUpdatePlanOverrides({ ...planOverrides, paymentMode: m })
                  }
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {m === 'cash' ? 'Cash' : 'Installments'}
                </button>
              );
            })}
          </div>
          {planOverrides.paymentMode === 'cash' && (
            <>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600">
                Cash discount %
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  value={planOverrides.cashDiscountPercent ?? 30}
                  onChange={(e) =>
                    onUpdatePlanOverrides({
                      ...planOverrides,
                      cashDiscountPercent: Math.min(
                        100,
                        Math.max(0, Number(e.target.value) || 0)
                      ),
                    })
                  }
                  className="w-16 px-2 py-1 rounded-md border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>
              <span className="text-[11px] text-zinc-600">
                Base {Math.round(unit.unitPriceEGP).toLocaleString('en-US')} →
                Full payment{' '}
                <b className="text-zinc-950">
                  {Math.round(unit.finalPriceEGP).toLocaleString('en-US')} EGP
                </b>
              </span>
            </>
          )}
        </div>

        {hasOverrides && (
          <button
            type="button"
            onClick={() => {
              setActiveEditField(null);
              onUpdatePlanOverrides({});
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[11px] font-semibold cursor-pointer transition-colors"
            title="Reset payment plan to unit's default inventory terms"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Row 1 (6 Fields): Base Price -> DISCOUNT (%) -> DISCOUNT (EGP) -> Final Price -> Down Payment (%) -> Down Payment (EGP) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Unit Price (EGP)
          </label>
          <input
            type="number"
            min={0}
            step="any"
            value={getFieldDisplayValue('basePrice', unit.unitPriceEGP)}
            onFocus={() =>
              setActiveEditField({
                key: 'basePrice',
                raw: String(unit.unitPriceEGP),
              })
            }
            onBlur={() => setActiveEditField(null)}
            onChange={(e) => {
              const raw = e.target.value;
              setActiveEditField({ key: 'basePrice', raw });
              const nextBase = Math.max(0, Number(raw) || 0);
              if (planOverrides.discountEGP !== undefined) {
                const clampedDisc = Math.min(nextBase, unit.discountEGP);
                const pct =
                  nextBase > 0
                    ? Number(((clampedDisc / nextBase) * 100).toFixed(2))
                    : 0;
                onUpdatePlanOverrides({
                  ...planOverrides,
                  unitPriceEGP: nextBase,
                  discountEGP: clampedDisc,
                  discountPercent: pct,
                  finalPriceEGP: undefined,
                  downPaymentEGP: undefined,
                });
              } else {
                onUpdatePlanOverrides({
                  ...planOverrides,
                  unitPriceEGP: nextBase,
                  discountEGP: undefined,
                  finalPriceEGP: undefined,
                  downPaymentEGP: undefined,
                });
              }
            }}
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-mono font-semibold text-zinc-900"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            DISCOUNT (%)
          </label>
          <input
            type="number"
            min={0}
            max={100}
            step="any"
            value={getFieldDisplayValue('discountPct', unit.discountPercent)}
            onFocus={() =>
              setActiveEditField({
                key: 'discountPct',
                raw:
                  unit.discountPercent === 0
                    ? ''
                    : String(unit.discountPercent),
              })
            }
            onBlur={() => setActiveEditField(null)}
            onChange={(e) => {
              const raw = e.target.value;
              setActiveEditField({ key: 'discountPct', raw });
              const pct = Math.min(100, Math.max(0, Number(raw) || 0));
              onUpdatePlanOverrides({
                ...planOverrides,
                discountPercent: pct,
                discountEGP: undefined,
                finalPriceEGP: undefined,
                downPaymentEGP: undefined,
              });
            }}
            placeholder="0"
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-mono font-semibold text-zinc-900"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            DISCOUNT (EGP)
          </label>
          <input
            type="number"
            min={0}
            max={unit.unitPriceEGP}
            step="any"
            value={getFieldDisplayValue('discountEgp', unit.discountEGP)}
            onFocus={() =>
              setActiveEditField({
                key: 'discountEgp',
                raw: unit.discountEGP === 0 ? '' : String(unit.discountEGP),
              })
            }
            onBlur={() => setActiveEditField(null)}
            onChange={(e) => {
              const raw = e.target.value;
              setActiveEditField({ key: 'discountEgp', raw });
              const discEgp = Math.min(
                unit.unitPriceEGP,
                Math.max(0, Number(raw) || 0)
              );
              const pct =
                unit.unitPriceEGP > 0
                  ? Number(((discEgp / unit.unitPriceEGP) * 100).toFixed(2))
                  : 0;
              onUpdatePlanOverrides({
                ...planOverrides,
                discountEGP: discEgp,
                discountPercent: pct,
                finalPriceEGP: undefined,
                downPaymentEGP: undefined,
              });
            }}
            placeholder="0"
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-mono font-semibold text-zinc-900"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-blue-700 mb-1">
            Final Price
          </label>
          <input
            type="number"
            min={0}
            step="any"
            value={getFieldDisplayValue('finalPrice', unit.finalPriceEGP)}
            onFocus={() =>
              setActiveEditField({
                key: 'finalPrice',
                raw: String(unit.finalPriceEGP),
              })
            }
            onBlur={() => setActiveEditField(null)}
            onChange={(e) => {
              const raw = e.target.value;
              setActiveEditField({ key: 'finalPrice', raw });
              const nextFinal = Math.max(0, Number(raw) || 0);
              const discEgp = Math.max(0, unit.unitPriceEGP - nextFinal);
              const pct =
                unit.unitPriceEGP > 0
                  ? Number(((discEgp / unit.unitPriceEGP) * 100).toFixed(2))
                  : 0;
              onUpdatePlanOverrides({
                ...planOverrides,
                finalPriceEGP: nextFinal,
                discountEGP: discEgp,
                discountPercent: pct,
                downPaymentEGP: undefined,
              });
            }}
            className="w-full px-2.5 py-1.5 rounded-md border border-blue-300 bg-blue-50/50 font-mono font-bold text-blue-950"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Down Payment (%)
          </label>
          <input
            type="number"
            min={0}
            max={95}
            step="any"
            value={getFieldDisplayValue('dpPct', unit.downPaymentPercent)}
            onFocus={() =>
              setActiveEditField({
                key: 'dpPct',
                raw: String(unit.downPaymentPercent),
              })
            }
            onBlur={() => setActiveEditField(null)}
            onChange={(e) => {
              const raw = e.target.value;
              setActiveEditField({ key: 'dpPct', raw });
              onUpdatePlanOverrides({
                ...planOverrides,
                downPaymentPercent: Math.min(
                  95,
                  Math.max(0, Number(raw) || 0)
                ),
                downPaymentEGP: undefined,
              });
            }}
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-mono font-semibold text-zinc-900"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Down Payment (EGP)
          </label>
          <input
            type="number"
            min={0}
            max={unit.finalPriceEGP}
            step="any"
            value={getFieldDisplayValue('dpEgp', unit.downPaymentEGP)}
            onFocus={() =>
              setActiveEditField({
                key: 'dpEgp',
                raw: String(unit.downPaymentEGP),
              })
            }
            onBlur={() => setActiveEditField(null)}
            onChange={(e) => {
              const raw = e.target.value;
              setActiveEditField({ key: 'dpEgp', raw });
              const nextDpEgp = Math.min(
                unit.finalPriceEGP,
                Math.max(0, Number(raw) || 0)
              );
              const pct =
                unit.finalPriceEGP > 0
                  ? Number(((nextDpEgp / unit.finalPriceEGP) * 100).toFixed(2))
                  : 0;
              onUpdatePlanOverrides({
                ...planOverrides,
                downPaymentEGP: nextDpEgp,
                downPaymentPercent: pct,
              });
            }}
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-mono font-semibold text-zinc-900"
          />
        </div>
      </div>

      {/* Row 2 (6 Fields): Instalment Period -> INSTALMENT FREQUENCY -> INSTALMENTS COUNT -> Maintenance (%) -> Contract Date -> Delivery Date */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2.5 border-t border-zinc-100">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Instalment Period
          </label>
          <div className="relative">
            <input
              type="number"
              min={0.25}
              max={30}
              step="any"
              value={getFieldDisplayValue('period', unit.installmentYears)}
              onFocus={() =>
                setActiveEditField({
                  key: 'period',
                  raw: String(unit.installmentYears),
                })
              }
              onBlur={() => setActiveEditField(null)}
              title="Total instalment period in years"
              onChange={(e) => {
                const raw = e.target.value;
                setActiveEditField({ key: 'period', raw });
                const parsed = Number(raw);
                if (!raw || Number.isNaN(parsed) || parsed <= 0) return;
                const years = Math.min(30, Math.max(0.25, parsed));
                const freqMeta = getInstallmentFrequencyMeta(
                  unit.installmentFrequency
                );
                const count = Math.max(1, Math.round(years * freqMeta.perYear));
                onUpdatePlanOverrides({
                  ...planOverrides,
                  installmentYears: years,
                  installmentsCount: count,
                  totalQuarters: count,
                });
              }}
              className="w-full pl-2.5 pr-9 py-1.5 rounded-md border border-zinc-300 font-mono font-semibold text-zinc-900"
            />
            <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] font-medium text-zinc-400">
              Yrs
            </span>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1 whitespace-nowrap">
            FREQUENCY
          </label>
          <select
            value={unit.installmentFrequency}
            onChange={(e) => {
              const nextFreq = e.target.value as InstallmentFrequency;
              const freqMeta = getInstallmentFrequencyMeta(nextFreq);
              const targetYears =
                planOverrides.installmentYears ?? unit.installmentYears;
              const nextCount = Math.max(
                1,
                Math.round(targetYears * freqMeta.perYear)
              );
              setActiveEditField(null);
              onUpdatePlanOverrides({
                ...planOverrides,
                installmentFrequency: nextFreq,
                installmentYears: targetYears,
                firstInstallmentMonthsOffset: 3,
                installmentsCount: nextCount,
                totalQuarters: nextCount,
              });
            }}
            className="w-full px-2 py-1.5 rounded-md border border-zinc-300 bg-white font-semibold text-zinc-900 cursor-pointer"
          >
            <option value="Monthly">Monthly</option>
            <option value="Quarterly">Quarterly</option>
            <option value="Semi-Annual">Semi-Annual</option>
            <option value="Annual">Annual</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            INSTALMENTS COUNT
          </label>
          <input
            type="number"
            min={1}
            max={360}
            step={1}
            value={getFieldDisplayValue('count', unit.numberOfInstallments)}
            onFocus={() =>
              setActiveEditField({
                key: 'count',
                raw: String(unit.numberOfInstallments),
              })
            }
            onBlur={() => setActiveEditField(null)}
            onChange={(e) => {
              const raw = e.target.value;
              setActiveEditField({ key: 'count', raw });
              const parsed = Number(raw);
              if (!raw || Number.isNaN(parsed) || parsed < 1) return;
              const count = Math.min(360, Math.max(1, Math.round(parsed)));
              const freqMeta = getInstallmentFrequencyMeta(
                unit.installmentFrequency
              );
              onUpdatePlanOverrides({
                ...planOverrides,
                installmentsCount: count,
                totalQuarters: count,
                installmentYears: Number(
                  ((count * freqMeta.months) / 12).toFixed(2)
                ),
              });
            }}
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-mono font-semibold text-zinc-900"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Maintenance (%)
          </label>
          <input
            type="number"
            min={0}
            max={20}
            step="any"
            value={getFieldDisplayValue('maint', unit.maintenancePercent)}
            onFocus={() =>
              setActiveEditField({
                key: 'maint',
                raw: String(unit.maintenancePercent),
              })
            }
            onBlur={() => setActiveEditField(null)}
            onChange={(e) => {
              const raw = e.target.value;
              setActiveEditField({ key: 'maint', raw });
              onUpdatePlanOverrides({
                ...planOverrides,
                maintenancePercent: Math.max(0, Number(raw) || 0),
              });
            }}
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-mono font-semibold text-zinc-900"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Contract Date
          </label>
          <input
            type="date"
            value={unit.contractDate}
            onChange={(e) =>
              onUpdatePlanOverrides({
                ...planOverrides,
                contractDate: e.target.value,
              })
            }
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-mono text-zinc-900"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Delivery Date
          </label>
          <input
            type="text"
            value={
              planOverrides.deliveryDateLabel !== undefined
                ? planOverrides.deliveryDateLabel
                : unit.formattedDeliveryDate
            }
            placeholder="e.g. 30 months"
            title={`Calculated as Contract Date + ${unit.deliveryMonths} months (${unit.formattedDeliveryDate}). Enter months (e.g. 30 months) or clear to auto-calculate.`}
            onChange={(e) => {
              const nextVal = e.target.value;
              onUpdatePlanOverrides({
                ...planOverrides,
                deliveryDateLabel: nextVal === '' ? undefined : nextVal,
              });
            }}
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-semibold text-blue-700"
          />
        </div>
      </div>

      {/* Row 3 (Annual Payments): Number of Annual Payments, Value of each Annual Payment, Starting Date, and Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2.5 border-t border-zinc-100">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Annual Payments (Count)
          </label>
          <input
            type="number"
            min={0}
            max={20}
            step={1}
            value={getFieldDisplayValue('annualCount', planOverrides.annualPaymentsCount ?? unit.annualPaymentsCount ?? 0)}
            onFocus={() =>
              setActiveEditField({
                key: 'annualCount',
                raw: String(planOverrides.annualPaymentsCount ?? unit.annualPaymentsCount ?? 0),
              })
            }
            onBlur={() => setActiveEditField(null)}
            onChange={(e) => {
              const raw = e.target.value;
              setActiveEditField({ key: 'annualCount', raw });
              const count = Math.max(0, Math.round(Number(raw) || 0));
              onUpdatePlanOverrides({
                ...planOverrides,
                annualPaymentsCount: count,
              });
            }}
            placeholder="0"
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-mono font-semibold text-zinc-900"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Annual Payment Value (EGP)
          </label>
          <input
            type="number"
            min={0}
            step={10000}
            value={getFieldDisplayValue('annualAmount', planOverrides.annualPaymentAmount ?? unit.annualPaymentAmount ?? 0)}
            onFocus={() =>
              setActiveEditField({
                key: 'annualAmount',
                raw: String(planOverrides.annualPaymentAmount ?? unit.annualPaymentAmount ?? 0),
              })
            }
            onBlur={() => setActiveEditField(null)}
            onChange={(e) => {
              const raw = e.target.value;
              setActiveEditField({ key: 'annualAmount', raw });
              const amt = Math.max(0, Number(raw) || 0);
              onUpdatePlanOverrides({
                ...planOverrides,
                annualPaymentAmount: amt,
              });
            }}
            placeholder="0"
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-mono font-semibold text-zinc-900"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            1st Annual Payment Date
          </label>
          <input
            type="date"
            value={
              planOverrides.annualPaymentStartDate ||
              unit.annualPaymentStartDate ||
              (unit.contractDate ? (() => {
                const parts = unit.contractDate.split('-');
                if (parts.length === 3) {
                  const yr = parseInt(parts[0], 10) + 1;
                  return `${yr}-${parts[1]}-${parts[2]}`;
                }
                return '';
              })() : '')
            }
            onChange={(e) =>
              onUpdatePlanOverrides({
                ...planOverrides,
                annualPaymentStartDate: e.target.value,
              })
            }
            className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 font-mono text-zinc-900"
          />
        </div>

        <div className="flex flex-col justify-center">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            Annual Total &amp; Balance
          </span>
          <div className="text-[11px] font-mono text-zinc-700">
            Total Annual: <strong className="text-zinc-950 font-bold">{((planOverrides.annualPaymentsCount ?? unit.annualPaymentsCount ?? 0) * (planOverrides.annualPaymentAmount ?? unit.annualPaymentAmount ?? 0)).toLocaleString()} EGP</strong>
          </div>
          <div className="text-[10px] text-zinc-500">
            Remaining regular: {Math.max(0, unit.installmentsTotalEGP - (planOverrides.annualPaymentsCount ?? unit.annualPaymentsCount ?? 0) * (planOverrides.annualPaymentAmount ?? unit.annualPaymentAmount ?? 0)).toLocaleString()} EGP
          </div>
        </div>
      </div>

      {unit.schedule.length > 0 && (
        <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
          <span>
            <strong className="text-zinc-800">{formatInstallmentLabelEn(1)}:</strong>{' '}
            <span className="font-mono">{unit.schedule[0].formattedDueDate}</span> ·{' '}
            <strong className="font-mono text-zinc-900">
              {formatPrice(unit.schedule[0].amountEGP, 'EGP')}
            </strong>
          </span>
          {unit.schedule.length > 1 && (
            <span>
              <strong className="text-zinc-800">
                {formatInstallmentLabelEn(unit.schedule.length)}:
              </strong>{' '}
              <span className="font-mono">
                {unit.schedule[unit.schedule.length - 1].formattedDueDate}
              </span>{' '}
              ·{' '}
              <strong className="font-mono text-zinc-900">
                {formatPrice(unit.schedule[unit.schedule.length - 1].amountEGP, 'EGP')}
              </strong>
            </span>
          )}
        </div>
      )}
    </div>
  );
};
