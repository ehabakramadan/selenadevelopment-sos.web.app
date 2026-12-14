import React, { useState } from 'react';
import { Download, Maximize2, X, ShieldCheck, Printer, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  VERANDA_FLOORPLANS,
  VERANDA_GALLERY,
  VERANDA_LOCATION_KEY,
  VERANDA_MASTERPLANS,
  VERANDA_SPECS,
  VERANDA_UNITPLANS,
} from '../data/verandaData';
import { openExactSosFinishingSpecs } from '../utils/sosExactTemplates';

export const VerandaMasterPlanView: React.FC = () => {
  const [activeId, setActiveId] = useState(VERANDA_MASTERPLANS[0].id);
  const [zoomOpen, setZoomOpen] = useState(false);
  const active = VERANDA_MASTERPLANS.find((m) => m.id === activeId) || VERANDA_MASTERPLANS[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
            Selena Development · Full-Resolution Architectural Plates
          </div>
          <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
            Veranda Master Plans &amp; Enclave Locator
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{active.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {VERANDA_MASTERPLANS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveId(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                activeId === m.id
                  ? 'bg-[#1B3B6F] text-white shadow-2xs'
                  : 'bg-white border border-[#DCE5F2] text-slate-600 hover:border-[#168DA8]'
              }`}
            >
              {m.label}
            </button>
          ))}
          <a
            href={active.pdf}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-lg bg-[#168DA8] hover:bg-[#1486a3] text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> Full PDF
          </a>
        </div>
      </div>

      <div
        onClick={() => setZoomOpen(true)}
        className="relative group rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs cursor-zoom-in"
      >
        <img src={active.src} alt={active.label} className="w-full h-auto block" />
        <div className="absolute top-4 right-4 px-3 py-1.5 rounded-lg bg-[#09172E]/90 text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1.5">
          <Maximize2 className="w-3.5 h-3.5 text-[#56CBE3]" /> Inspect Full-Res
        </div>
      </div>

      {activeId === 'overall' && (
        <div className="rounded-2xl bg-white border border-[#DCE5F2] p-5 shadow-2xs">
          <div className="text-xs font-bold uppercase tracking-wider text-[#168DA8] mb-3">
            Resort Architectural Location Key (01–29)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
            {VERANDA_LOCATION_KEY.map((item) => {
              const [num, ...rest] = item.split(' ');
              return (
                <div key={item} className="flex items-center gap-2 py-1">
                  <span className="w-5 h-5 rounded-full bg-[#1B3B6F] text-white font-mono-num text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                    {num}
                  </span>
                  <span className="text-slate-700 font-medium truncate">{rest.join(' ')}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {zoomOpen && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setZoomOpen(false)}>
          <div className="bg-white rounded-2xl max-w-6xl w-full max-h-[94vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3 bg-[#09172E] text-white flex items-center justify-between">
              <span className="font-serif-coastal text-xl font-semibold">{active.label} — Full Resolution</span>
              <div className="flex items-center gap-2">
                <a href={active.pdf} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-[#168DA8] text-white text-xs font-bold inline-flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </a>
                <button type="button" onClick={() => setZoomOpen(false)} className="p-1.5 rounded-lg bg-white/10 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-auto flex-1 bg-[#F7F9FC] flex items-center justify-center">
              <img src={active.src} alt={active.label} className="max-w-full h-auto" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const VerandaFloorPlansView: React.FC = () => {
  const [model, setModel] = useState<'ALL' | 'Alexandra' | 'Isabella' | 'Daniela'>('ALL');
  const [zoom, setZoom] = useState<{ title: string; src: string; pdf: string } | null>(null);
  const visible = VERANDA_FLOORPLANS.filter((f) => model === 'ALL' || f.model === model);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
            Complete Building Plates · Ground, 1st, 2nd &amp; Roof Levels
          </div>
          <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
            Architectural Floor &amp; Roof Plans ({VERANDA_FLOORPLANS.length} Plates)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            All 4 levels (Ground, First, Second &amp; Roof) for Alexandra, Isabella, and Daniela models.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-white border border-[#DCE5F2] self-start">
          {(['ALL', 'Alexandra', 'Isabella', 'Daniela'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModel(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                model === m ? 'bg-[#1B3B6F] text-white' : 'text-slate-600 hover:text-[#1B3B6F]'
              }`}
            >
              {m === 'ALL' ? `All Models (${VERANDA_FLOORPLANS.length})` : `${m} (4)`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visible.map((f) => (
          <div key={f.id} className="rounded-2xl bg-white border border-[#DCE5F2] hover:border-[#168DA8] overflow-hidden shadow-2xs transition-colors">
            <div className="px-4 py-2.5 border-b border-[#EAF0F7] flex items-center justify-between gap-2 bg-[#FAFBFD]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded-md bg-[#1B3B6F] text-white text-[10.5px] font-bold uppercase tracking-wider whitespace-nowrap">
                  {f.model}
                </span>
                <span className="text-xs font-bold text-[#09172E] whitespace-nowrap truncate">
                  {f.level}
                </span>
              </div>
              <a
                href={f.pdf}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 rounded-lg bg-white border border-[#DCE5F2] hover:border-[#168DA8] text-[11px] font-bold text-[#1B3B6F] inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <Download className="w-3 h-3 text-[#168DA8]" /> PDF
              </a>
            </div>
            <div onClick={() => setZoom(f)} className="relative group p-2.5 bg-white cursor-zoom-in">
              <img src={f.src} alt={`${f.model} ${f.level}`} className="w-full h-[360px] object-contain" />
              <div className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-lg bg-[#09172E]/85 text-white text-[11px] font-bold opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1">
                <Maximize2 className="w-3 h-3 text-[#56CBE3]" /> Zoom
              </div>
            </div>
          </div>
        ))}
      </div>

      {zoom && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4" onClick={() => setZoom(null)}>
          <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3 bg-[#09172E] text-white flex items-center justify-between">
              <span className="font-serif-coastal text-xl font-semibold">{zoom.title}</span>
              <div className="flex items-center gap-2">
                <a href={zoom.pdf} target="_blank" rel="noreferrer" className="px-3 py-1 rounded-lg bg-[#168DA8] text-white text-xs font-bold">
                  Download PDF
                </a>
                <button type="button" onClick={() => setZoom(null)} className="p-1.5 rounded-lg bg-white/10 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-[#F7F9FC]">
              <img src={zoom.src} alt={zoom.title} className="max-h-[78vh] w-auto object-contain" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const VerandaUnitPlansView: React.FC = () => {
  const [model, setModel] = useState<'ALL' | 'Alexandra' | 'Isabella' | 'Daniela'>('ALL');
  const [zoom, setZoom] = useState<{ title: string; src: string; pdf: string } | null>(null);
  const visible = VERANDA_UNITPLANS.filter((u) => model === 'ALL' || u.model === model);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
            Individual Residence Architectural Plates · {VERANDA_UNITPLANS.length} Layouts
          </div>
          <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
            Individual Unit Plans
          </h1>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-white border border-[#DCE5F2] self-start">
          {(['ALL', 'Alexandra', 'Isabella', 'Daniela'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModel(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                model === m ? 'bg-[#1B3B6F] text-white' : 'text-slate-600 hover:text-[#1B3B6F]'
              }`}
            >
              {m === 'ALL' ? `All Units (${VERANDA_UNITPLANS.length})` : m}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visible.map((u) => (
          <div key={u.id} className="rounded-2xl bg-white border border-[#DCE5F2] hover:border-[#168DA8] overflow-hidden shadow-2xs transition-colors">
            <div className="px-4 py-2.5 border-b border-[#EAF0F7] flex items-center justify-between gap-2 bg-[#FAFBFD]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded-md bg-[#1B3B6F] text-white text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">
                  {u.model}
                </span>
                <span className="text-xs font-bold text-[#09172E] whitespace-nowrap truncate">{u.badge}</span>
              </div>
              <a
                href={u.pdf}
                target="_blank"
                rel="noreferrer"
                className="px-2 py-1 rounded-lg bg-white border border-[#DCE5F2] hover:border-[#168DA8] text-[11px] font-bold text-[#1B3B6F] inline-flex items-center gap-1 shrink-0"
              >
                <Download className="w-3 h-3 text-[#168DA8]" /> PDF
              </a>
            </div>
            <div
              onClick={() => setZoom({ title: `${u.model} — ${u.badge}`, src: u.src, pdf: u.pdf })}
              className="relative group p-2.5 bg-white cursor-zoom-in"
            >
              <img src={u.src} alt={`${u.model} ${u.badge}`} loading="lazy" className="w-full h-[300px] object-contain" />
              <div className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-lg bg-[#09172E]/85 text-white text-[11px] font-bold opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1">
                <Maximize2 className="w-3 h-3 text-[#56CBE3]" /> Zoom
              </div>
            </div>
          </div>
        ))}
      </div>

      {zoom && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4" onClick={() => setZoom(null)}>
          <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3 bg-[#09172E] text-white flex items-center justify-between">
              <span className="font-serif-coastal text-xl font-semibold">{zoom.title}</span>
              <div className="flex items-center gap-2">
                <a href={zoom.pdf} target="_blank" rel="noreferrer" className="px-3 py-1 rounded-lg bg-[#168DA8] text-white text-xs font-bold">
                  Download PDF
                </a>
                <button type="button" onClick={() => setZoom(null)} className="p-1.5 rounded-lg bg-white/10 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-[#F7F9FC]">
              <img src={zoom.src} alt={zoom.title} className="max-h-[78vh] w-auto object-contain" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const VerandaGalleryView: React.FC = () => {
  const [cat, setCat] = useState<string>('ALL');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const categories = ['ALL', 'Aerials & Sea', 'Pools & Lagoons', 'Architecture', 'Resort Life'];
  const visible = VERANDA_GALLERY.filter((g) => cat === 'ALL' || g.category === cat);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
            Official Resort Photography &amp; Drone Library
          </div>
          <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
            Veranda Sahl Hasheesh Gallery ({VERANDA_GALLERY.length} High-Res Photos)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Complete resort collection — aerial drone progress, turquoise pools, architecture, and Phase 1 completed gardens.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-white border border-[#DCE5F2] overflow-x-auto self-start">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCat(c);
                setLightboxIdx(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                cat === c ? 'bg-[#1B3B6F] text-white' : 'text-slate-600 hover:text-[#1B3B6F]'
              }`}
            >
              {c === 'ALL' ? `All (${VERANDA_GALLERY.length})` : c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {visible.map((g, idx) => (
          <div
            key={g.id}
            onClick={() => setLightboxIdx(idx)}
            className="group rounded-2xl bg-white border border-[#DCE5F2] hover:border-[#168DA8] overflow-hidden shadow-2xs cursor-pointer transition-all"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-[#09172E]">
              <img
                src={g.src}
                alt={g.title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#09172E]/85 text-[#56CBE3] text-[10px] font-bold uppercase tracking-wider">
                {g.category}
              </span>
            </div>
            <div className="p-4 flex items-center justify-between">
              <div className="font-serif-coastal text-base font-bold text-[#09172E] truncate pr-2">{g.title}</div>
              <Maximize2 className="w-4 h-4 text-[#168DA8] shrink-0" />
            </div>
          </div>
        ))}
      </div>

      {lightboxIdx !== null && visible[lightboxIdx] && (
        <div className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-4" onClick={() => setLightboxIdx(null)}>
          <div className="max-w-5xl w-full bg-[#09172E] rounded-2xl overflow-hidden border border-[#168DA8]/40" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3 flex items-center justify-between text-white border-b border-white/10">
              <div>
                <div className="font-serif-coastal text-xl font-semibold">{visible[lightboxIdx].title}</div>
                <div className="text-xs text-[#56CBE3]">{visible[lightboxIdx].category} · {lightboxIdx + 1} / {visible.length}</div>
              </div>
              <div className="flex items-center gap-2">
                <a href={visible[lightboxIdx].src} download className="px-3 py-1 rounded-lg bg-[#168DA8] text-white text-xs font-bold inline-flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" /> Save
                </a>
                <button type="button" onClick={() => setLightboxIdx(null)} className="p-1.5 rounded-lg bg-white/10 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="relative bg-black flex items-center justify-center">
              <img src={visible[lightboxIdx].src} alt={visible[lightboxIdx].title} className="max-h-[78vh] w-auto object-contain" />
              <button
                type="button"
                onClick={() => setLightboxIdx((lightboxIdx - 1 + visible.length) % visible.length)}
                className="absolute left-3 p-2 rounded-full bg-white/15 hover:bg-white/30 text-white cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % visible.length)}
                className="absolute right-3 p-2 rounded-full bg-white/15 hover:bg-white/30 text-white cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const VerandaSpecsView: React.FC = () => {
  const [tier, setTier] = useState<'apartments' | 'villas'>('apartments');
  const activeSpec = VERANDA_SPECS[tier];

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#168DA8]">
            Contract Annex B · Selena Development
          </div>
          <h1 className="font-serif-coastal text-3xl font-semibold text-[#09172E] mt-0.5">
            Finishing Specifications (Bilingual EN / AR)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Official Selena Development Sahl Hasheesh Super-Lux coastal delivery standard.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <div className="inline-flex p-1 rounded-xl bg-white border border-[#DCE5F2]">
            <button
              type="button"
              onClick={() => setTier('apartments')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                tier === 'apartments' ? 'bg-[#1B3B6F] text-white' : 'text-slate-600'
              }`}
            >
              Apartments &amp; Penthouses
            </button>
            <button
              type="button"
              onClick={() => setTier('villas')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                tier === 'villas' ? 'bg-[#1B3B6F] text-white' : 'text-slate-600'
              }`}
            >
              Sophia Coastal Villas
            </button>
          </div>
          <button
            type="button"
            onClick={() => openExactSosFinishingSpecs(tier === 'villas' ? 'villas' : 'apartments')}
            className="px-3.5 py-2 rounded-xl bg-[#168DA8] hover:bg-[#1486a3] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print / Save Specs PDF
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-[#DCE5F2] overflow-hidden shadow-2xs">
        <div className="px-5 py-4 bg-[#09172E] text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#56CBE3]" />
            <span className="text-sm font-bold">{activeSpec.labelEn}</span>
          </div>
          <span dir="rtl" className="text-sm font-bold text-[#56CBE3]">{activeSpec.labelAr}</span>
        </div>
        <div className="p-5 space-y-4">
          {activeSpec.sections.map((sec) => (
            <div key={sec.titleEn} className="rounded-xl border border-[#DCE5F2] overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F7F9FC] border-b border-[#DCE5F2] flex items-center justify-between gap-4">
                <span className="text-xs sm:text-sm font-bold text-[#1B3B6F]">{sec.titleEn}</span>
                <span dir="rtl" className="text-xs sm:text-sm font-bold text-[#1B3B6F]">{sec.titleAr}</span>
              </div>
              <div className="divide-y divide-[#EAF0F7]">
                {sec.items.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#EAF0F7]">
                    <div className="p-3.5 text-xs text-slate-700 leading-relaxed flex gap-2">
                      <span className="text-[#168DA8] font-bold">◆</span>
                      <span>{it.en}</span>
                    </div>
                    <div dir="rtl" className="p-3.5 text-xs text-slate-800 leading-relaxed flex gap-2 text-right bg-[#FAFBFD]">
                      <span className="text-[#168DA8] font-bold">◆</span>
                      <span>{it.ar}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
