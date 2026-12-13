import React, { useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  Map as MapIcon,
  Layers,
  LayoutGrid,
  Images,
  ShieldCheck,
  TrendingUp,
  FileText,
  FileSpreadsheet,
  Calculator,
  FileSignature,
  Users,
  Briefcase,
  Sliders,
  BarChart3,
  Bell,
  X,
} from 'lucide-react';
import { CurrencyCode, FX_RATES, INITIAL_VERANDA_UNITS, VerandaUnit } from './data/verandaData';
import { CoastalDashboard, VerandaNav } from './components/CoastalDashboard';
import { VerandaInventory } from './components/VerandaInventory';
import {
  VerandaFloorPlansView,
  VerandaGalleryView,
  VerandaMasterPlanView,
  VerandaSpecsView,
  VerandaUnitPlansView,
} from './components/VerandaShowcase';
import {
  VerandaPlanModal,
  VerandaProposalModal,
  VerandaRoiView,
} from './components/VerandaModalsAndRoi';
import {
  ContractRecord,
  CrmClientRecord,
  INITIAL_CLIENTS,
  INITIAL_CONTRACTS,
  VerandaBrokersView,
  VerandaContractsView,
  VerandaCrmView,
  VerandaOperationsHubView,
  VerandaReportsView,
} from './components/VerandaOperations';
import { openExactSosDataSheet } from './utils/sosExactTemplates';

const NAV_ITEMS: Array<{
  id: VerandaNav;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Command', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory', icon: Building2 },
  { id: 'masterplan', label: 'Master Plans', icon: MapIcon },
  { id: 'floorplans', label: 'Floor & Roofs', icon: Layers },
  { id: 'unitplans', label: 'Unit Plans', icon: LayoutGrid },
  { id: 'gallery', label: 'Gallery', icon: Images },
  { id: 'specs', label: 'Specs', icon: ShieldCheck },
  { id: 'roi', label: 'Red Sea ROI', icon: TrendingUp },
  { id: 'contracts', label: 'Contracts & SPA', icon: FileSignature },
  { id: 'crm', label: 'CRM', icon: Users },
  { id: 'brokers', label: 'Brokers', icon: Briefcase },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'ops', label: 'Ops & Studio', icon: Sliders },
];

export default function App() {
  const [nav, setNav] = useState<VerandaNav>('dashboard');
  const [currency, setCurrency] = useState<CurrencyCode>('EGP');
  const [units, setUnits] = useState<VerandaUnit[]>(INITIAL_VERANDA_UNITS);
  const [selectedUnit, setSelectedUnit] = useState<VerandaUnit>(INITIAL_VERANDA_UNITS[0]);
  const [modelFilter, setModelFilter] = useState('ALL');
  const [planUnit, setPlanUnit] = useState<VerandaUnit | null>(null);
  const [proposalUnit, setProposalUnit] = useState<VerandaUnit | null>(null);
  const [contracts, setContracts] = useState<ContractRecord[]>(INITIAL_CONTRACTS);
  const [clients, setClients] = useState<CrmClientRecord[]>(INITIAL_CLIENTS);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleToggleHold = (unitNo: string) => {
    setUnits((prev) =>
      prev.map((u) =>
        u.unitNo === unitNo && u.status !== 'Sold'
          ? { ...u, status: u.status === 'Hold' ? 'Available' : 'Hold' }
          : u
      )
    );
  };

  const pendingContractsCount = contracts.filter((c) => c.status === 'Pending Approval').length;
  const activeHoldsCount = units.filter((u) => u.status === 'Hold').length;
  const totalNotifications = pendingContractsCount + activeHoldsCount;

  const navigate = (next: VerandaNav) => {
    setNav(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#09172E]">
      {/* UNIFIED ULTRA-LUXURIOUS ABYSSAL NAVY SELENA HEADER (MATCHING SOBHA'S REFINEMENT) */}
      <header className="no-print sticky top-0 z-40 bg-[#09172E] text-white border-b border-[#56CBE3]/25 shadow-lg">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-4">
            {/* Refined Selena Brand Lockup */}
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="flex items-center gap-3.5 text-left cursor-pointer shrink-0"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#56CBE3] via-[#168DA8] to-[#1B3B6F] flex items-center justify-center shadow-md border border-white/20">
                <span className="font-serif-coastal text-xl font-bold text-white tracking-tight">S</span>
              </div>
              <div>
                <div className="font-serif-coastal text-xl font-semibold tracking-[0.16em] text-white leading-none">
                  SELENA <span className="text-[#56CBE3] font-normal">DEVELOPMENT</span>
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400 mt-1">
                  Veranda Sahl Hasheesh · Red Sea Riviera
                </div>
              </div>
            </button>

            {/* Sleek Executive Action Bar */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openExactSosDataSheet(selectedUnit, currency)}
                className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-xs font-semibold text-slate-100 cursor-pointer transition-colors"
                title="Print 1-Page Official Unit Data Sheet"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#56CBE3]" /> Data Sheet
              </button>
              <button
                type="button"
                onClick={() => setPlanUnit(selectedUnit)}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-xs font-semibold text-slate-100 cursor-pointer transition-colors"
              >
                <Calculator className="w-3.5 h-3.5 text-[#56CBE3]" /> Payment Plan
              </button>
              <button
                type="button"
                onClick={() => setProposalUnit(selectedUnit)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#168DA8] to-[#1CA3BE] hover:from-[#137a92] hover:to-[#168da8] text-white text-xs font-bold cursor-pointer shadow-sm transition-all"
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="whitespace-nowrap">Proposal · {selectedUnit.unitNo}</span>
              </button>

              <div className="inline-flex p-0.5 rounded-lg bg-white/10 border border-white/15">
                {(Object.keys(FX_RATES) as CurrencyCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    className={`px-2 py-1 rounded-md text-[11px] font-mono-num font-bold cursor-pointer transition-colors ${
                      currency === code ? 'bg-[#56CBE3] text-[#09172E]' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-slate-200 hover:text-white cursor-pointer transition-colors"
                title="Approvals & Notifications"
              >
                <Bell className="w-4 h-4" />
                {totalNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#56CBE3] text-[#09172E] text-[9.5px] font-mono-num font-bold flex items-center justify-center">
                    {totalNotifications}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Unified Single-Piece Bottom Navigation Ribbon */}
          <nav className="flex items-center gap-0.5 overflow-x-auto pb-2.5 pt-1 scrollbar-thin border-t border-white/8">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = nav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#56CBE3]/18 text-[#7EE0F2] border border-[#56CBE3]/40'
                      : 'text-slate-300 hover:text-white hover:bg-white/8 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* NOTIFICATION CENTER SLIDE-DOWN */}
      {notifOpen && (
        <div className="no-print fixed top-16 right-4 z-50 w-80 sm:w-96 rounded-2xl bg-white border border-[#DCE5F2] shadow-2xl overflow-hidden">
          <div className="px-4 py-3 bg-[#152547] text-white flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider">Selena Ops Notification Center</span>
            <button type="button" onClick={() => setNotifOpen(false)} className="p-1 rounded bg-white/10 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-4 space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5F2] flex items-center justify-between">
              <strong className="text-[#233D72]">{pendingContractsCount} Pending Contract Approval(s)</strong>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  navigate('contracts');
                }}
                className="text-[#199DBD] font-bold cursor-pointer"
              >
                Review →
              </button>
            </div>
            <div className="p-3 rounded-xl bg-[#F5F8FC] border border-[#DCE5F2] flex items-center justify-between">
              <strong className="text-[#233D72]">{activeHoldsCount} Active 24h Unit Hold(s)</strong>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  navigate('ops');
                }}
                className="text-[#199DBD] font-bold cursor-pointer"
              >
                Manage →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL-WIDTH MAIN WORKSPACE */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {nav === 'dashboard' && (
          <CoastalDashboard
            units={units}
            selectedUnit={selectedUnit}
            currency={currency}
            pendingApprovalsCount={totalNotifications}
            onNavigate={navigate}
            onSelectModelFilter={setModelFilter}
            onOpenProposal={setProposalUnit}
            onOpenPlan={setPlanUnit}
          />
        )}
        {nav === 'inventory' && (
          <VerandaInventory
            units={units}
            currency={currency}
            initialModelFilter={modelFilter}
            onToggleHold={handleToggleHold}
            onSelectUnit={setSelectedUnit}
            onOpenProposal={setProposalUnit}
            onOpenPlan={setPlanUnit}
            onOpenRoi={(u) => {
              setSelectedUnit(u);
              navigate('roi');
            }}
          />
        )}
        {nav === 'masterplan' && <VerandaMasterPlanView />}
        {nav === 'floorplans' && <VerandaFloorPlansView />}
        {nav === 'unitplans' && <VerandaUnitPlansView />}
        {nav === 'gallery' && <VerandaGalleryView />}
        {nav === 'specs' && <VerandaSpecsView />}
        {nav === 'roi' && <VerandaRoiView unit={selectedUnit} currency={currency} />}
        {nav === 'contracts' && (
          <VerandaContractsView
            units={units}
            selectedUnit={selectedUnit}
            currency={currency}
            contracts={contracts}
            onAddContract={(rec) => setContracts((prev) => [rec, ...prev])}
            onUpdateStatus={(id, status) =>
              setContracts((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)))
            }
          />
        )}
        {nav === 'crm' && (
          <VerandaCrmView
            clients={clients}
            currency={currency}
            onAddClient={(c) => setClients((prev) => [c, ...prev])}
            onJumpToContracts={() => navigate('contracts')}
          />
        )}
        {nav === 'brokers' && (
          <VerandaBrokersView selectedUnit={selectedUnit} currency={currency} />
        )}
        {nav === 'reports' && <VerandaReportsView units={units} currency={currency} />}
        {nav === 'ops' && (
          <VerandaOperationsHubView
            units={units}
            selectedUnit={selectedUnit}
            currency={currency}
            onReleaseHold={handleToggleHold}
            onJumpToContracts={() => navigate('contracts')}
          />
        )}
      </main>

      <footer className="no-print border-t border-[#DCE5F2] bg-white py-4 px-6 text-center text-xs text-slate-500">
        <strong className="text-[#233D72]">Veranda Sahl Hasheesh · Selena Development S.A.E.</strong> · Full-Width Sales Operating System V2 · www.selenadevelopment.com
      </footer>

      <VerandaPlanModal unit={planUnit} currency={currency} onClose={() => setPlanUnit(null)} />
      <VerandaProposalModal unit={proposalUnit} currency={currency} onClose={() => setProposalUnit(null)} />
    </div>
  );
}
