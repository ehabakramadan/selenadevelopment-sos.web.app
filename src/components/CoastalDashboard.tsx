import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  Building2,
  Calculator,
  Compass,
  FileSignature,
  FileText,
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
      {/* BESPOKE SELENA DEVELOPMENT RED SEA RIVIERA HERO BANNER */}
      <section className="relative rounded-3xl overflow-hidden bg-[#09172E] text-white shadow-xl border border-[#1B3B6F]">
        <div className="absolute inset-0">
          <img
            src="/assets/aistudio/VERANDA_002_AERIAL.jpg"
            alt="Veranda Sahl Hasheesh Aerial Resort"
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09172E] via-[#09172E]/85 to-[#168DA8]/25" />
        </div>

        <div className="relative p-6 sm:p-9 lg:p-11 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-[#56CBE3]/40 text-xs font-semibold text-[#A5E5F5]">
              <MapPin className="w-3.5 h-3.5 text-[#56CBE3]" />
              <span>Sahl Hasheesh Bay · Red Sea Riviera · Selena Development</span>
            </div>

            <h1 className="font-serif-coastal text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
              Veranda Sahl Hasheesh
              <span className="block text-xl sm:text-2xl font-sans font-medium text-[#56CBE3] mt-2">
                Full-Stack Sales &amp; Commercial Operating System
              </span>
            </h1>

            <p className="text-sm text-slate-200 max-w-2xl leading-relaxed">
              130,000 m² Mediterranean-inspired coastal sanctuary with cascading turquoise lagoons, private beach club, clock tower, and complete end-to-end commercial operations — from Live Mastersheet Inventory &amp; Resale to Bilingual SPA Contracts, CRM &amp; Approvals.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('inventory')}
                className="px-4 py-2.5 rounded-xl bg-[#168DA8] hover:bg-[#1589a6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Building2 className="w-4 h-4" />
                <span>Live Inventory ({stats.availCount} Available)</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contracts')}
                className="px-4 py-2.5 rounded-xl bg-white text-[#09172E] hover:bg-[#F7F9FC] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <FileSignature className="w-4 h-4 text-[#168DA8]" />
                <span>Draft Bilingual SPA</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenProposal(selectedUnit)}
                className="px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#56CBE3]" />
                <span>Proposal · {selectedUnit.unitNo}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPlan(selectedUnit)}
                className="px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Calculator className="w-4 h-4 text-[#56CBE3]" />
                <span>Payment Schedule</span>
              </button>
            </div>
          </div>

          {/* Right Frosted Executive KPI Dock */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/18 p-4">
              <div className="text-[10px] uppercase tracking-widest text-[#A5E5F5] font-bold">Total Inventory</div>
              <div className="font-mono-num text-2xl font-bold mt-1">{stats.total}</div>
              <div className="text-[11px] text-slate-200 mt-0.5">{stats.availCount} Avail · {stats.heldCount} Hold</div>
            </div>
            <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/18 p-4">
              <div className="text-[10px] uppercase tracking-widest text-[#A5E5F5] font-bold">Starting From</div>
              <div className="font-mono-num text-xl font-bold mt-1">{formatCompactMoney(stats.minAvail, currency)}</div>
              <div className="text-[11px] text-slate-200 mt-0.5">15% Down · 6 Yrs</div>
            </div>
            <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/18 p-4">
              <div className="text-[10px] uppercase tracking-widest text-[#A5E5F5] font-bold">Gross Value</div>
              <div className="font-mono-num text-xl font-bold mt-1">{formatCompactMoney(stats.totalVal, currency)}</div>
              <div className="text-[11px] text-slate-200 mt-0.5">Live Mastersheet</div>
            </div>
            <div
              onClick={() => onNavigate('contracts')}
              className="rounded-2xl bg-[#168DA8]/30 backdrop-blur-md border border-[#56CBE3]/50 p-4 cursor-pointer hover:bg-[#168DA8]/40 transition-colors"
            >
              <div className="text-[10px] uppercase tracking-widest text-white font-bold">Pending Ops</div>
              <div className="font-mono-num text-2xl font-bold mt-1">{pendingApprovalsCount}</div>
              <div className="text-[11px] text-[#E0F7FC] mt-0.5">Approvals &amp; Holds →</div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK OPERATIONAL COMMAND SHORTCUTS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {[
          { nav: 'contracts' as VerandaNav, label: 'Bilingual SPA', sub: 'Legal Drafting', icon: FileSignature },
          { nav: 'crm' as VerandaNav, label: 'Customer CRM', sub: 'KYC & Pipeline', icon: Users },
          { nav: 'roi' as VerandaNav, label: 'Red Sea ROI', sub: 'USD Yield Study', icon: TrendingUp },
          { nav: 'masterplan' as VerandaNav, label: 'Master Plans', sub: 'Full-Res 01–29', icon: Compass },
          { nav: 'floorplans' as VerandaNav, label: 'Floor & Roofs', sub: 'All 12 Plates', icon: Layers },
          { nav: 'reports' as VerandaNav, label: 'Exec Reports', sub: 'Court & Model', icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.nav}
              type="button"
              onClick={() => onNavigate(item.nav)}
              className="group rounded-2xl bg-white border border-[#DCE5F2] hover:border-[#168DA8] p-4 text-left shadow-2xs hover:shadow-md transition-all cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[#F7F9FC] group-hover:bg-[#168DA8] text-[#1B3B6F] group-hover:text-white flex items-center justify-center transition-colors">
                <Icon className="w-4 h-4" />
              </div>
              <div className="text-sm font-bold text-[#09172E] mt-3">{item.label}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{item.sub}</div>
            </button>
          );
        })}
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
        <div className="lg:col-span-4 rounded-2xl bg-[#09172E] text-white p-5 border border-[#1B3B6F] flex flex-col justify-between shadow-md">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-widest text-[#56CBE3]">
                Active Deal Spotlight
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#168DA8]/30 text-[#A5E5F5] text-[11px] font-mono-num font-bold">
                {selectedUnit.status}
              </span>
            </div>
            <div className="font-mono-num text-2xl font-bold mt-2">{selectedUnit.unitNo}</div>
            <div className="text-xs text-slate-300 mt-0.5">
              {selectedUnit.court} · {selectedUnit.model} · {selectedUnit.floor} · {selectedUnit.buaSqm} m²
            </div>
            <div className="mt-4 pt-3 border-t border-white/10">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Net Price ({currency})</div>
              <div className="font-mono-num text-2xl font-bold text-[#56CBE3] mt-0.5">
                {formatMoney(selectedUnit.finalPriceEGP, currency)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-5">
            <button
              type="button"
              onClick={() => onOpenProposal(selectedUnit)}
              className="py-2 rounded-xl bg-[#168DA8] hover:bg-[#1486a3] text-white text-xs font-bold cursor-pointer"
            >
              Executive Proposal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contracts')}
              className="py-2 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#56CBE3]" /> Draft SPA
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
