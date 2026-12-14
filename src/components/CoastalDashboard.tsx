import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  Building2,
  Briefcase,
  Calculator,
  Compass,
  FileSignature,
  FileText,
  Images,
  Layers,
  MapPin,
  ShieldCheck,
  TrendingUp,
  Users,
  BarChart3,
} from 'lucide-react';
import {
  CurrencyCode,
  VerandaUnit,
  formatCompactMoney,
  formatMoney,
} from '../data/verandaData';

export type VerandaNav =
  | 'dashboard'
  | 'inventory'
  | 'masterplan'
  | 'floorplans'
  | 'unitplans'
  | 'gallery'
  | 'specs'
  | 'roi'
  | 'contracts'
  | 'crm'
  | 'brokers'
  | 'reports'
  | 'ops';

interface CoastalDashboardProps {
  units: VerandaUnit[];
  selectedUnit: VerandaUnit;
  currency: CurrencyCode;
  pendingApprovalsCount: number;
  isDark?: boolean;
  onNavigate: (nav: VerandaNav) => void;
  onSelectModelFilter: (model: string) => void;
  onOpenProposal: (u: VerandaUnit) => void;
  onOpenPlan: (u: VerandaUnit) => void;
}

export const CoastalDashboard: React.FC<CoastalDashboardProps> = ({
  units,
  selectedUnit,
  currency,
  pendingApprovalsCount,
  isDark = false,
  onNavigate,
  onSelectModelFilter,
  onOpenProposal,
  onOpenPlan,
}) => {
  const stats = useMemo(() => {
    const avail = units.filter((u) => u.status === 'Available');
    const held = units.filter((u) => u.status === 'Hold');
    const sold = units.filter((u) => u.status === 'Sold');
    const totalVal = units.reduce((acc, u) => acc + u.finalPriceEGP, 0);
    const minAvail = avail.reduce((m, u) => (u.finalPriceEGP < m ? u.finalPriceEGP : m), Infinity);

    const byCourt: Record<string, { court: string; total: number; avail: number; minPrice: number }> = {};
    for (const u of units) {
      const k = u.court || 'Court D';
      if (!byCourt[k]) byCourt[k] = { court: k, total: 0, avail: 0, minPrice: Infinity };
      byCourt[k].total += 1;
      if (u.status === 'Available') {
        byCourt[k].avail += 1;
        if (u.finalPriceEGP < byCourt[k].minPrice) byCourt[k].minPrice = u.finalPriceEGP;
      }
    }

    const byModel: Record<string, { model: string; total: number; avail: number; minPrice: number }> = {};
    for (const u of units) {
      const k = u.model || 'Alexandra';
      if (!byModel[k]) byModel[k] = { model: k, total: 0, avail: 0, minPrice: Infinity };
      byModel[k].total += 1;
      if (u.status === 'Available') {
        byModel[k].avail += 1;
        if (u.finalPriceEGP < byModel[k].minPrice) byModel[k].minPrice = u.finalPriceEGP;
      }
    }

    return {
      total: units.length,
      availCount: avail.length,
      heldCount: held.length,
      soldCount: sold.length,
      totalVal,
      minAvail: Number.isFinite(minAvail) ? minAvail : selectedUnit.finalPriceEGP,
      courts: Object.values(byCourt).sort((a, b) => a.court.localeCompare(b.court)),
      models: Object.values(byModel).sort((a, b) => b.total - a.total),
    };
  }, [units, selectedUnit.finalPriceEGP]);

  return (
    <div className="space-y-6">
      {/* RICH FULL-COLOR COASTAL HERO BANNER — COMPACT HEIGHT MATCHING JAR REALTY */}
      <section className="relative rounded-3xl overflow-hidden shadow-lg border border-[#56CBE3]/25 bg-[#09172E] text-white">
        <div className="absolute inset-0">
          <img
            src="/assets/aistudio/VERANDA_002_AERIAL.jpg"
            alt="Veranda Sahl Hasheesh Aerial Resort"
            className="w-full h-full object-cover opacity-100"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09172E]/82 via-[#09172E]/45 to-[#09172E]/12" />
        </div>

        <div className="relative p-6 sm:p-8 min-h-[296px] sm:min-h-[320px] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#09172E]/85 backdrop-blur-sm border border-[#56CBE3]/65 text-[11px] font-bold uppercase tracking-widest text-[#9CEBFF] max-w-full shadow-sm">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#56CBE3]" />
              <span>Sahl Hasheesh Bay · Red Sea Riviera · Selena Development</span>
            </div>

            <h1 className="font-serif-coastal text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-white drop-shadow-sm">
              Veranda Sahl Hasheesh
              <span className="block text-lg sm:text-2xl font-sans font-semibold mt-1.5 text-[#56CBE3]">
                Full-Stack Sales &amp; Commercial Operating System
              </span>
            </h1>

            <p className="text-sm sm:text-[15px] font-medium max-w-xl leading-relaxed text-slate-100 drop-shadow-xs line-clamp-3">
              130,000 m² Mediterranean-inspired coastal sanctuary with cascading turquoise lagoons, private beach club, clock tower, and complete end-to-end commercial operations.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('inventory')}
                className="px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm tracking-wide transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-sm bg-[#0E8FA8] hover:bg-[#0C7A90] text-white"
              >
                <span>Live Inventory</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenProposal(selectedUnit)}
                className="px-4 py-2.5 rounded-xl border font-semibold text-xs sm:text-sm transition-colors cursor-pointer bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white border-white/25"
              >
                Unit Proposal
              </button>
              <button
                type="button"
                onClick={() => onOpenPlan(selectedUnit)}
                className="px-4 py-2.5 rounded-xl border font-semibold text-xs sm:text-sm transition-colors cursor-pointer bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white border-white/25"
              >
                Payment Schedule
              </button>
            </div>
          </div>

          {/* Active Featured Unit Glass Card (Unified Sobha Realty Pattern) */}
          <div
            className={`backdrop-blur-md border rounded-2xl p-4 sm:p-5 min-w-[270px] max-w-sm shrink-0 ${
              isDark
                ? 'bg-white/10 border-white/15 text-white'
                : 'bg-white/90 border-[#CBE6EC] text-[#163547] shadow-sm'
            }`}
          >
            <div
              className={`flex items-center justify-between text-[11px] uppercase tracking-widest font-semibold ${
                isDark ? 'text-[#56CBE3]' : 'text-[#0E8FA8]'
              }`}
            >
              <span>Active Featured Unit</span>
              <span
                className={`px-2 py-0.5 rounded-full border text-[10px] ${
                  isDark
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {selectedUnit.status}
              </span>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-3">
              <span
                className={`font-mono-num text-xl font-bold whitespace-nowrap ${
                  isDark ? 'text-white' : 'text-[#163547]'
                }`}
              >
                {selectedUnit.unitNo}
              </span>
              <span
                className={`font-mono-num text-base font-bold whitespace-nowrap ${
                  isDark ? 'text-[#56CBE3]' : 'text-[#0E8FA8]'
                }`}
              >
                {formatMoney(selectedUnit.finalPriceEGP, currency)}
              </span>
            </div>
            <div className={`mt-1 text-xs ${isDark ? 'text-slate-300' : 'text-[#4A6475]'}`}>
              {selectedUnit.court} · {selectedUnit.model} · {selectedUnit.buaSqm} m²
            </div>
            <div
              className={`mt-3 pt-3 border-t flex items-center justify-between text-[11px] ${
                isDark ? 'border-white/10 text-slate-300' : 'border-[#E7DFD1] text-[#516B7A]'
              }`}
            >
              <span>
                Plan: <strong className={isDark ? 'text-white' : 'text-[#163547]'}>15% DP · 6 Yrs</strong>
              </span>
              <span>
                Delivery: <strong className={isDark ? 'text-white' : 'text-[#163547]'}>{selectedUnit.deliveryDate}</strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* KPI SUMMARY STRIP — MATCHING SOBHA REALTY LAYOUT */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="text-left rounded-2xl bg-white border border-[#DCE5F2] hover:border-[#0E8FA8] p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Available Now</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-num text-2xl sm:text-3xl font-bold text-[#0E8FA8]">{stats.availCount}</span>
            <span className="text-xs text-slate-500">of {stats.total} units</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Ready for immediate reservation</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('ops')}
          className="text-left rounded-2xl bg-white border border-[#DCE5F2] hover:border-amber-500 p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Active Locks (Hold)</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-num text-2xl sm:text-3xl font-bold text-amber-600">{stats.heldCount}</span>
            <span className="text-xs text-slate-500">24h atomic hold</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Zero double-booking protection</div>
        </button>

        <button
          type="button"
          onClick={() => onOpenPlan(selectedUnit)}
          className="text-left rounded-2xl bg-white border border-[#DCE5F2] hover:border-[#0E8FA8] p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Starting From</div>
          <div className="mt-1.5 font-mono-num text-2xl sm:text-3xl font-bold text-[#09172E]">
            {formatCompactMoney(stats.minAvail, currency)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">15% Down · Up to 6 Years</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('contracts')}
          className="text-left rounded-2xl bg-white border border-[#DCE5F2] hover:border-[#0E8FA8] p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Portfolio Value</div>
          <div className="mt-1.5 font-mono-num text-2xl sm:text-3xl font-bold text-[#1B3B6F]">
            {formatCompactMoney(stats.totalVal, currency)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Live Mastersheet · {pendingApprovalsCount} Pending Ops
          </div>
        </button>
      </div>

      {/* SALES COMMAND SUITE — MATCHING SOBHA REALTY 5-COLUMN GRID */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-serif-coastal text-2xl font-semibold text-[#09172E]">
            Sales Command Suite
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            All SOS modules · 100% Selena Development native
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              title: 'Live Inventory & Locks',
              desc: `${stats.availCount} Available · ${stats.total} Total Veranda Units`,
              icon: Building2,
              accent: 'bg-[#09172E] text-[#56CBE3]',
              onClick: () => onNavigate('inventory'),
            },
            {
              title: 'Official Unit Proposal',
              desc: `Branded PDF for ${selectedUnit.unitNo}`,
              icon: FileText,
              accent: 'bg-[#0E8FA8]/15 text-[#0E8FA8]',
              onClick: () => onOpenProposal(selectedUnit),
            },
            {
              title: 'Payment Schedule',
              desc: 'Customize DP, Cash & Print Plan',
              icon: Calculator,
              accent: 'bg-emerald-50 text-emerald-800',
              onClick: () => onOpenPlan(selectedUnit),
            },
            {
              title: 'Bilingual SPA & Contracts',
              desc: 'EN/AR Legal Drafting & Approvals',
              icon: FileSignature,
              accent: 'bg-sky-50 text-sky-900',
              onClick: () => onNavigate('contracts'),
            },
            {
              title: 'Master Plans (01–29)',
              desc: 'Resort Map, Courts & Lagoon Pin',
              icon: Compass,
              accent: 'bg-cyan-50 text-cyan-900',
              onClick: () => onNavigate('masterplan'),
            },
            {
              title: 'Floor & Roof Plans',
              desc: 'All 12 Plates & Residence Layouts',
              icon: Layers,
              accent: 'bg-amber-50 text-amber-900',
              onClick: () => onNavigate('floorplans'),
            },
            {
              title: 'Red Sea ROI & Yield',
              desc: 'USD Short-Term & Annual Yield Study',
              icon: TrendingUp,
              accent: 'bg-indigo-50 text-indigo-900',
              onClick: () => onNavigate('roi'),
            },
            {
              title: 'Visual Gallery & Specs',
              desc: 'Resort Photography & Finishing',
              icon: Images,
              accent: 'bg-rose-50 text-rose-900',
              onClick: () => onNavigate('gallery'),
            },
            {
              title: 'Customer CRM & KYC',
              desc: 'Client Dossiers, Deals & Pipeline',
              icon: Users,
              accent: 'bg-teal-50 text-teal-900',
              onClick: () => onNavigate('crm'),
            },
            {
              title: 'Brokers & Exec Reports',
              desc: 'Commission Matrix & Court Analytics',
              icon: Briefcase,
              accent: 'bg-slate-100 text-slate-900',
              onClick: () => onNavigate('reports'),
            },
          ].map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.title}
                type="button"
                onClick={act.onClick}
                className="group text-left rounded-2xl bg-white hover:bg-[#FAFBFD] border border-[#DCE5F2] hover:border-[#0E8FA8] p-4 transition-all shadow-2xs hover:shadow-md cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${act.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#09172E] group-hover:text-[#0E8FA8] transition-colors">
                    {act.title}
                  </div>
                  <div className="text-[11.5px] text-slate-500 mt-0.5 leading-snug">{act.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ARCHITECTURAL COLLECTIONS (ALEXANDRA, ISABELLA, DANIELA, SOPHIA) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-2xl bg-white border border-[#DCE5F2] p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-widest text-[#168DA8]">
                Architectural Models
              </div>
              <h2 className="font-serif-coastal text-2xl font-semibold text-[#09172E]">
                Explore by Residence Collection
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                onSelectModelFilter('ALL');
                onNavigate('inventory');
              }}
              className="text-xs font-bold text-[#168DA8] hover:text-[#1B3B6F] inline-flex items-center gap-1 cursor-pointer"
            >
              All Inventory <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {stats.models.slice(0, 4).map((m) => (
              <button
                key={m.model}
                type="button"
                onClick={() => {
                  onSelectModelFilter(m.model);
                  onNavigate('inventory');
                }}
                className="group rounded-2xl bg-[#F7F9FC] hover:bg-[#1B3B6F] border border-[#DCE5F2] hover:border-[#1B3B6F] p-4 text-left transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif-coastal text-xl font-bold text-[#09172E] group-hover:text-white">
                    {m.model}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white group-hover:bg-[#168DA8] text-[#1B3B6F] group-hover:text-white text-[11px] font-mono-num font-bold">
                    {m.avail} Avail
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-600 group-hover:text-slate-200">
                  <span>{m.total} Total Units</span>
                  <span className="font-mono-num font-bold text-[#168DA8] group-hover:text-[#56CBE3]">
                    {Number.isFinite(m.minPrice) ? `From ${formatMoney(m.minPrice, currency)}` : 'Sold Out'}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Active Spotlight Unit */}
        <div className="lg:col-span-4 rounded-2xl bg-gradient-to-br from-white via-[#FAF6EE] to-[#EAF6F8] text-[#163547] p-5 border border-[#CBE6EC] flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-widest text-[#0E8FA8]">
                Active Deal Spotlight
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#E3F4F7] text-[#0C768C] text-[11px] font-mono-num font-bold">
                {selectedUnit.status}
              </span>
            </div>
            <div className="font-mono-num text-2xl font-bold text-[#163547] mt-2">{selectedUnit.unitNo}</div>
            <div className="text-xs text-[#4A6475] mt-0.5">
              {selectedUnit.court} · {selectedUnit.model} · {selectedUnit.floor} · {selectedUnit.buaSqm} m²
            </div>
            <div className="mt-4 pt-3 border-t border-[#E7DFD1]">
              <div className="text-[10px] uppercase tracking-wider text-[#5A7282]">Net Price ({currency})</div>
              <div className="font-mono-num text-2xl font-bold text-[#0E8FA8] mt-0.5">
                {formatMoney(selectedUnit.finalPriceEGP, currency)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-5">
            <button
              type="button"
              onClick={() => onOpenProposal(selectedUnit)}
              className="py-2 rounded-xl bg-[#0E8FA8] hover:bg-[#0C7A90] text-white text-xs font-bold cursor-pointer"
            >
              Executive Proposal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contracts')}
              className="py-2 rounded-xl bg-white hover:bg-[#FAF6EE] border border-[#D8CEBC] text-[#1D3E53] text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#0E8FA8]" /> Draft SPA
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
