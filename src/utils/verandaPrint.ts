import { CurrencyCode, VerandaMilestone, VerandaUnit, formatMoney } from '../data/verandaData';
import { openHtmlInSameWindow } from './sameWindowModal';

const esc = (s: string) =>
  String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function baseCss(): string {
  return `
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; font-family: 'Plus Jakarta Sans', -apple-system, Arial, sans-serif; color: #0b2d39; background: #ede8df; }
    .toolbar { position: sticky; top: 0; z-index: 20; background: #0b3b49; color: #fff; padding: 10px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #c68652; }
    .toolbar button { background: #c68652; color: #fff; border: none; border-radius: 8px; padding: 8px 16px; font-weight: 700; font-size: 13px; cursor: pointer; }
    .sheet { width: 210mm; min-height: 277mm; margin: 14px auto; background: #fff; padding: 11mm 13mm; box-shadow: 0 8px 28px rgba(11,59,73,0.14); display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; }
    .sheet:last-child { page-break-after: auto; }
    .lh-head { display: flex; justify-content: space-between; align-items: center; padding-bottom: 10px; border-bottom: 2px solid #c68652; margin-bottom: 12px; }
    .lh-head img { height: 34px; width: auto; }
    .lh-right { display: flex; align-items: center; gap: 14px; }
    .lh-doc { text-align: right; padding-right: 14px; border-right: 1.5px solid rgba(198,134,82,0.65); }
    .lh-doc-title { font-size: 9.5px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #12837b; }
    .lh-doc-unit { font-family: 'JetBrains Mono', monospace; font-size: 13px; font-weight: 700; color: #0b3b49; white-space: nowrap; }
    .lh-contact { text-align: right; font-size: 10px; line-height: 1.45; }
    .lh-foot { margin-top: 14px; padding-top: 8px; }
    .lh-foot-bar { display: flex; align-items: center; gap: 10px; }
    .lh-foot-rule { flex: 1; height: 2px; background: linear-gradient(90deg, #0b3b49, #12837b, #c68652); }
    .lh-foot-url { font-family: Georgia, serif; font-size: 11.5px; font-weight: 700; color: #0b3b49; }
    .lh-foot-meta { display: flex; justify-content: space-between; font-size: 9.5px; color: #64748b; margin-top: 4px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
    .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .card { border: 1px solid #e7e0d4; border-radius: 10px; padding: 9px 11px; background: #fcfaf6; }
    .card-teal { border-radius: 10px; padding: 10px 12px; background: #0b3b49; color: #fff; }
    .kicker { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.14em; color: #12837b; }
    .kicker-sand { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.14em; color: #e8be98; }
    .val { font-family: 'JetBrains Mono', monospace; font-size: 14px; font-weight: 700; margin-top: 2px; white-space: nowrap; }
    .sub { font-size: 9.5px; color: #64748b; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 10px; }
    th { background: #0b3b49; color: #fff; text-align: left; padding: 5.5px 8px; font-size: 9px; text-transform: uppercase; }
    td { padding: 4.5px 8px; border-bottom: 1px solid #efe9de; }
    .r { text-align: right; }
    .mono { font-family: 'JetBrains Mono', monospace; white-space: nowrap; }
    @media print { body { background: #fff; } .toolbar { display: none !important; } .sheet { width: auto; min-height: 277mm; margin: 0; box-shadow: none; padding: 0; } }
  `;
}

function header(origin: string, docTitle: string, unitNo: string) {
  return `
    <div class="lh-head">
      <img src="${origin}/assets/selena-logo-color.png" alt="Selena Development" />
      <div class="lh-right">
        <div class="lh-doc">
          <div class="lh-doc-title">${esc(docTitle)}</div>
          <div class="lh-doc-unit">Unit ${esc(unitNo)}</div>
        </div>
        <div class="lh-contact">
          <div style="font-weight:700;color:#0b3b49;">Sahl Hasheesh, Red Sea, Egypt</div>
          <div style="color:#12837b;font-weight:600;">sales@selenadevelopment.com</div>
        </div>
      </div>
    </div>`;
}

function footer(meta: string, pageLabel: string) {
  return `
    <div class="lh-foot">
      <div class="lh-foot-bar">
        <div class="lh-foot-rule"></div>
        <div class="lh-foot-url">www.selenadevelopment.com</div>
      </div>
      <div class="lh-foot-meta">
        <span>${esc(meta)}</span>
        <strong class="mono" style="color:#0b3b49">${esc(pageLabel)}</strong>
      </div>
    </div>`;
}

function openWin(title: string, body: string) {
  const html = `<!doctype html><html><head><meta charset="utf-8" /><title>${esc(title)}</title><link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet" /><style>${baseCss()}</style></head><body><div class="toolbar"><div style="font-weight:700;font-size:13px;">SELENA DEVELOPMENT · VERANDA SAHL HASHEESH — ${esc(title)}</div><button onclick="window.print()">Print / Save PDF</button></div>${body}</body></html>`;
  openHtmlInSameWindow(title, html, {
    brandLabel: 'Selena Development · Veranda Sahl Hasheesh',
    accentColor: '#168DA8',
    headerBg: '#1B3B6F',
  });
}

export function openVerandaPlanPrint(params: {
  unit: VerandaUnit;
  currency: CurrencyCode;
  mode: 'installments' | 'cash';
  finalPriceEGP: number;
  maintenanceEGP: number;
  milestones: VerandaMilestone[];
}) {
  const origin = window.location.origin;
  const { unit, currency, mode, finalPriceEGP, maintenanceEGP, milestones } = params;
  const rows = milestones
    .map(
      (m) => `
      <tr style="${m.isDelivery ? 'background:#f0faf9;font-weight:700;' : ''}">
        <td class="mono">${m.step}</td>
        <td>${esc(m.label)}</td>
        <td style="white-space:nowrap">${esc(m.dueDate)}</td>
        <td class="r mono" style="color:#12837b;font-weight:700">${m.percent.toFixed(1)}%</td>
        <td class="r mono" style="font-weight:700">${esc(formatMoney(m.amountEGP, currency))}</td>
      </tr>`
    )
    .join('');

  const html = `
    <section class="sheet">
      <div>
        ${header(origin, 'Official Payment Schedule', unit.unitNo)}
        <div class="grid-4">
          <div class="card"><div class="kicker">Unit &amp; Court</div><div class="val" style="font-size:12.5px">${esc(unit.unitNo)}</div><div class="sub">${esc(unit.court)} · ${esc(unit.model)}</div></div>
          <div class="card-teal"><div class="kicker-sand">Net Purchase Price</div><div class="val" style="font-size:12.5px">${esc(formatMoney(finalPriceEGP, currency))}</div><div class="sub" style="color:#cbd5e1">${unit.buaSqm} m² BUA · ${esc(unit.floor)}</div></div>
          <div class="card"><div class="kicker">Payment Terms</div><div class="val" style="font-size:12.5px">${mode === 'cash' ? 'Full Cash' : esc(unit.paymentTerms)}</div><div class="sub">Delivery: ${esc(unit.deliveryDate)}</div></div>
          <div class="card"><div class="kicker">Maintenance (10%)</div><div class="val" style="font-size:12.5px;color:#c68652">${esc(formatMoney(maintenanceEGP, currency))}</div><div class="sub">Payable on Delivery</div></div>
        </div>
        <table>
          <thead><tr><th>#</th><th>Milestone</th><th>Due Date</th><th class="r">%</th><th class="r">Amount (${esc(currency)})</th></tr></thead>
          <tbody>
            ${rows}
            <tr style="background:#f9f6f0;font-weight:700;border-top:2px solid #0b3b49;">
              <td colspan="3">Total Net Price (Excl. 10% Maintenance Deposit)</td>
              <td class="r mono">100.0%</td>
              <td class="r mono">${esc(formatMoney(finalPriceEGP, currency))}</td>
            </tr>
          </tbody>
        </table>
      </div>
      ${footer(`Veranda Sahl Hasheesh · Unit ${unit.unitNo} Payment Plan`, 'Page 1 of 1')}
    </section>`;
  openWin(`Veranda Payment Plan - ${unit.unitNo}`, html);
}

export function openVerandaProposalPrint(params: {
  unit: VerandaUnit;
  currency: CurrencyCode;
  finalPriceEGP: number;
  maintenanceEGP: number;
  milestones: VerandaMilestone[];
}) {
  const origin = window.location.origin;
  const { unit, currency, finalPriceEGP, maintenanceEGP, milestones } = params;
  const estAnnualRentEGP = Math.round(finalPriceEGP * 0.092);
  const rows = milestones
    .slice(0, 12)
    .map(
      (m) => `
      <tr style="${m.isDelivery ? 'background:#f0faf9;font-weight:700;' : ''}">
        <td class="mono">${m.step}</td>
        <td>${esc(m.label)}</td>
        <td>${esc(m.dueDate)}</td>
        <td class="r mono" style="color:#12837b;font-weight:700">${m.percent.toFixed(1)}%</td>
        <td class="r mono" style="font-weight:700">${esc(formatMoney(m.amountEGP, currency))}</td>
      </tr>`
    )
    .join('');

  const html = `
    <section class="sheet">
      <div>
        ${header(origin, 'Executive Property Proposal', unit.unitNo)}
        <div class="grid-2" style="grid-template-columns:1.35fr 1fr;">
          <div style="position:relative;border-radius:10px;overflow:hidden;height:165px;background:#0b3b49;">
            <img src="${origin}/assets/sahl-hasheesh-bay.jpg" style="width:100%;height:100%;object-fit:cover;" />
            <div style="position:absolute;inset:auto 0 0 0;padding:10px 12px;background:linear-gradient(transparent,rgba(11,59,73,0.92));color:#fff;">
              <div class="kicker-sand">Sahl Hasheesh · Red Sea</div>
              <div style="font-family:Georgia,serif;font-size:17px;font-weight:700;">Veranda — ${esc(unit.model)} (${esc(unit.court)})</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;justify-content:space-between;">
            <div class="card-teal">
              <div class="kicker-sand">Final Price (${esc(currency)})</div>
              <div class="val" style="font-size:17px">${esc(formatMoney(finalPriceEGP, currency))}</div>
              <div class="sub" style="color:#cbd5e1">${esc(unit.paymentTerms)} · Delivery ${esc(unit.deliveryDate)}</div>
            </div>
            <div class="card" style="font-size:9.8px;line-height:1.55;">
              <div style="display:flex;justify-content:space-between;"><span>Unit &amp; Floor</span><strong class="mono">${esc(unit.unitNo)} · ${esc(unit.floor)}</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>BUA / Garden</span><strong class="mono">${unit.buaSqm} m²${unit.gardenSqm ? ` + ${unit.gardenSqm} m² Gdn` : ''}</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Type</span><strong>${esc(unit.description)}</strong></div>
            </div>
          </div>
        </div>
        <div class="grid-2" style="margin-top:9px;">
          <div class="card"><div class="kicker">Sahl Hasheesh Bay Sanctuary</div><p style="font-size:9.5px;line-height:1.45;margin:4px 0 0;color:#334155;">130,000 m² gated Mediterranean resort dedicating 80% to cascading swimming lagoons, botanical gardens, private beach access, clubhouse, spa &amp; croquet lawn — 20 minutes from Hurghada International Airport.</p></div>
          <div class="card"><div class="kicker">Turnkey Coastal Delivery</div><p style="font-size:9.5px;line-height:1.45;margin:4px 0 0;color:#334155;">First-grade ceramic tiles, tempered glass showers, marble vanity counters, full MEP &amp; A/C provisions, plus private shaded timber pergolas on penthouse rooftops.</p></div>
        </div>
        <div class="grid-2" style="margin-top:9px;">
          <div class="card"><div class="kicker" style="margin-bottom:5px;">${esc(unit.model)} Architectural Floor Plan</div><img src="${origin}${unit.floorPlanImg}" style="width:100%;height:245px;object-fit:contain;background:#fff;border-radius:6px;" /></div>
          <div class="card"><div class="kicker" style="margin-bottom:5px;">Veranda Master Plan (${esc(unit.court)})</div><img src="${origin}/assets/plans/masterplan/Veranda_Updated_Masterplan_Map.jpg" style="width:100%;height:245px;object-fit:contain;background:#fff;border-radius:6px;" /></div>
        </div>
      </div>
      ${footer(`Veranda Sahl Hasheesh · Unit ${unit.unitNo} Proposal`, 'Page 1 of 2')}
    </section>

    <section class="sheet">
      <div>
        ${header(origin, 'Payment Plan & Red Sea Rental Yield', unit.unitNo)}
        <table>
          <thead><tr><th>#</th><th>Milestone</th><th>Due Date</th><th class="r">%</th><th class="r">Amount (${esc(currency)})</th></tr></thead>
          <tbody>
            ${rows}
            <tr style="background:#f9f6f0;font-weight:700;border-top:2px solid #0b3b49;">
              <td colspan="3">Total Price (+ 10% Maintenance on Delivery: ${esc(formatMoney(maintenanceEGP, currency))})</td>
              <td class="r mono">100.0%</td>
              <td class="r mono">${esc(formatMoney(finalPriceEGP, currency))}</td>
            </tr>
          </tbody>
        </table>
        <div class="grid-3" style="margin-top:12px;">
          <div class="card-teal"><div class="kicker-sand">Est. Gross Annual Rent</div><div class="val">${esc(formatMoney(estAnnualRentEGP, currency))}</div><div class="sub" style="color:#cbd5e1">Red Sea Holiday Home Avg</div></div>
          <div class="card"><div class="kicker">Est. Net Annual Yield</div><div class="val" style="color:#12837b">7.6% p.a.</div><div class="sub">USD / EUR Tourist Demand</div></div>
          <div class="card"><div class="kicker">Target Handover</div><div class="val" style="color:#c68652">${esc(unit.deliveryDate)}</div><div class="sub">Phase 2 Turnkey Delivery</div></div>
        </div>
        <div class="card" style="margin-top:12px;">
          <div class="kicker" style="margin-bottom:6px;">Sahl Hasheesh Resort Aerial View</div>
          <img src="${origin}/assets/resale/aerial-lagoons.jpg" style="width:100%;max-height:240px;object-fit:cover;border-radius:8px;" />
        </div>
      </div>
      ${footer(`Veranda Sahl Hasheesh · Unit ${unit.unitNo} Financial Summary`, 'Page 2 of 2')}
    </section>`;
  openWin(`Veranda Proposal - ${unit.unitNo}`, html);
}
