import React, { useMemo, useState, useEffect } from 'react';
import { Search, Lock, Unlock, FileText, Calculator, TrendingUp, CheckCircle2 } from 'lucide-react';
import { CurrencyCode, UnitStatus, VerandaUnit, formatMoney } from '../data/verandaData';

interface VerandaInventoryProps {
  units: VerandaUnit[];
  currency: CurrencyCode;
  initialModelFilter: string;
  onToggleHold: (unitNo: string) => void;
  onSelectUnit: (unit: VerandaUnit) => void;
  onOpenProposal: (unit: VerandaUnit) => void;
  onOpenPlan: (unit: VerandaUnit) => void;
  onOpenRoi: (unit: VerandaUnit) => void;
}

export const VerandaInventory: React.FC<VerandaInventoryProps> = ({
  units,
  currency,
  initialModelFilter,
  onToggleHold,
  onSelectUnit,
  onOpenProposal,
  onOpenPlan,
  onOpenRoi,
}) => {
  const [search, setSearch] = useState('');
  const [modelFilter, setModelFilter] = useState(initialModelFilter || 'ALL');
  const [courtFilter, setCourtFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | UnitStatus>('Available');
  const [pageSize, setPageSize] = useState(60);

  useEffect(() => {
    setModelFilter(initialModelFilter || 'ALL');
  }, [initialModelFilter]);

  const models = useMemo(() => Array.from(new Set(units.map((u) => u.model))), [units]);
  const courts = useMemo(() => Array.from(new Set(units.map((u) => u.court))).sort(), [units]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return units.filter((u) => {
      if (modelFilter !== 'ALL' && u.model !== modelFilter) return false;
      if (courtFilter !== 'ALL' && u.court !== courtFilter) return false;
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (q) {
        const hay = `${u.unitNo} ${u.model} ${u.court} ${u.description} ${u.floor}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [units, search, modelFilter, courtFilter, statusFilter]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif-coastal text-3xl font-semibold text-[#1B3B6F]">
          Veranda Sahl Hasheesh — Live Resort Inventory
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          All {units.length} units synced from your Veranda Mastersheet with instant atomic holds and 2-page Selena proposals.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-[#DCE5F2] shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-[#EFE8DC] bg-[#FAFBFD] space-y-3">
          <div className="flex flex-col lg:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search unit code (e.g. GA12-101, ED01-004), collection, court, or typology..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#DDD5C7] text-sm focus:outline-none focus:border-[#168DA8]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['Available', 'Hold', 'Sold', 'ALL'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    statusFilter === st ? 'bg-[#1B3B6F] text-white' : 'bg-white border border-[#DDD5C7] text-slate-600'
                  }`}
                >
                  {st === 'ALL' ? 'All Status' : st}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setModelFilter('ALL')}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                modelFilter === 'ALL' ? 'bg-[#168DA8] text-white' : 'bg-white border border-[#DDD5C7] text-slate-600'
              }`}
            >
              All Collections ({filtered.length})
            </button>
            {models.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModelFilter(m)}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  modelFilter === m ? 'bg-[#168DA8] text-white' : 'bg-white border border-[#DDD5C7] text-slate-600'
                }`}
              >
                {m}
              </button>
            ))}
            <span className="mx-1 text-slate-300">|</span>
            <button
              type="button"
              onClick={() => setCourtFilter('ALL')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                courtFilter === 'ALL' ? 'bg-[#168DA8] text-white' : 'bg-white border border-[#DDD5C7] text-slate-600'
              }`}
            >
              All Courts
            </button>
            {courts.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCourtFilter(c)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  courtFilter === c ? 'bg-[#168DA8] text-white' : 'bg-white border border-[#DDD5C7] text-slate-600'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F9FC] text-[11px] uppercase tracking-wider text-slate-500 border-b border-[#DCE5F2]">
                <th className="py-3 px-4 font-bold">Unit</th>
                <th className="py-3 px-3 font-bold">Collection &amp; Court</th>
                <th className="py-3 px-3 font-bold">Typology &amp; Floor</th>
                <th className="py-3 px-3 font-bold text-right">BUA (m²)</th>
                <th className="py-3 px-3 font-bold text-right">Price ({currency})</th>
                <th className="py-3 px-3 font-bold">Delivery</th>
                <th className="py-3 px-3 font-bold">Status</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF0F7] text-sm">
              {filtered.slice(0, pageSize).map((u) => (
                <tr key={u.unitNo} className="hover:bg-[#FAFBFD] transition-colors">
                  <td className="py-2.5 px-4 font-mono-num font-bold text-[#1B3B6F] whitespace-nowrap">{u.unitNo}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-[#1B3B6F]">{u.model}</div>
                    <div className="text-[11px] text-slate-500">{u.court} · {u.building}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-[#1B3B6F]">{u.description}</div>
                    <div className="text-[11px] text-slate-500">{u.floor} · {u.unitType}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num whitespace-nowrap">
                    {u.buaSqm} m²
                    {u.gardenSqm > 0 && <div className="text-[10.5px] text-[#168DA8]">+{u.gardenSqm} m² Gdn</div>}
                    {u.roofSqm > 0 && <div className="text-[10.5px] text-[#168DA8]">+{u.roofSqm} m² Roof</div>}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num font-bold text-[#1B3B6F] whitespace-nowrap">
                    {formatMoney(u.finalPriceEGP, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">{u.deliveryDate}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {u.status === 'Available' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#168DA8] border border-emerald-200 text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" /> Available
                      </span>
                    )}
                    {u.status === 'Hold' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                        <Lock className="w-3 h-3" /> Hold
                      </span>
                    )}
                    {u.status === 'Sold' && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                        {u.rawStatus || 'Sold'}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      {u.status !== 'Sold' && (
                        <button
                          type="button"
                          onClick={() => onToggleHold(u.unitNo)}
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            u.status === 'Hold' ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-white border-[#DDD5C7] text-slate-700'
                          }`}
                          title={u.status === 'Hold' ? 'Release Hold' : 'Lock 24h'}
                        >
                          {u.status === 'Hold' ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => { onSelectUnit(u); onOpenPlan(u); }}
                        className="px-2 py-1.5 rounded-lg bg-white border border-[#DDD5C7] hover:border-[#1B3B6F] text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                      >
                        <Calculator className="w-3 h-3 text-[#168DA8]" /> Plan
                      </button>
                      <button
                        type="button"
                        onClick={() => { onSelectUnit(u); onOpenProposal(u); }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#1B3B6F] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3 text-[#56CBE3]" /> Proposal
                      </button>
                      <button
                        type="button"
                        onClick={() => { onSelectUnit(u); onOpenRoi(u); }}
                        className="p-1.5 rounded-lg bg-white border border-[#DDD5C7] text-slate-700 cursor-pointer"
                        title="Red Sea ROI Study"
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length > pageSize && (
          <div className="p-4 text-center border-t border-[#EFE8DC]">
            <button type="button" onClick={() => setPageSize((s) => s + 100)} className="px-4 py-2 rounded-xl bg-[#1B3B6F] text-white text-xs font-bold cursor-pointer">
              Load More Units ({filtered.length - pageSize} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
