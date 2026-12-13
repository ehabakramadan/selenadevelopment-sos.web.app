import { UnitDetails } from '../types/proposal';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';
import { getCourtForBuilding } from '../data/resaleData';

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export interface CustomerServiceSnagItem {
  id: string;
  category: string;
  location: string;
  roomDimensions?: string;
  description: string;
  status: 'Passed' | 'Pending' | 'In Progress' | 'Rectified';
}

export interface RoomSnagProfile {
  roomName: string;
  roomDimensions: string;
  roomKind:
    | 'living'
    | 'studio'
    | 'bedroom'
    | 'kitchen'
    | 'bathroom'
    | 'terrace'
    | 'garden'
    | 'roof'
    | 'pool'
    | 'corridor';
}

function toTitleCaseRoom(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\bAnd\b/g, '&')
    .replace(/\bEn-Suite\b/gi, 'En-Suite')
    .replace(/\bL-Shaped\b/gi, 'L-Shaped')
    .replace(/\bBua\b/gi, 'BUA')
    .trim();
}

export function extractUnitRoomProfiles(unit: UnitDetails): RoomSnagProfile[] {
  const profiles: RoomSnagProfile[] = [];
  const seen = new Set<string>();
  const addRoom = (
    roomName: string,
    roomDimensions: string,
    roomKind: RoomSnagProfile['roomKind']
  ) => {
    const clean = roomName.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    profiles.push({
      roomName: clean,
      roomDimensions: (roomDimensions || '').trim(),
      roomKind,
    });
  };

  const rooms = Array.isArray(unit.rooms) ? unit.rooms : [];
  const isVilla =
    /villa|sophia/i.test(unit.unitType || '') ||
    /villa|sophia/i.test(unit.building || '') ||
    (unit.bedrooms || 0) >= 4;

  for (const rm of rooms) {
    const up = (rm.name || '').toUpperCase().trim();
    const dims = (rm.dimensions || '').trim();
    const desc = rm.description || '';

    // Skip generic turnkey summary rows
    if (
      up.includes('FINISHING SPECIFICATION') ||
      up.includes('TURNKEY FINISHING')
    ) {
      continue;
    }

    // Villa Sophia: Ground Living, Dining & Open Kitchen
    if (up.includes('GROUND LIVING') && up.includes('KITCHEN')) {
      const livingMatch = dims.match(/Living\s*([^·]+)/i);
      const kitchenMatch = dims.match(/Kitchen\s*([^·]+)/i);
      addRoom(
        'Ground Living & Dining',
        livingMatch ? livingMatch[1].trim() : dims,
        'living'
      );
      addRoom(
        'Open Kitchen',
        kitchenMatch ? kitchenMatch[1].trim() : '3.69m × 1.90m',
        'kitchen'
      );
      continue;
    }

    // Villa Sophia: 5 Bedroom Suites + Nanny Room
    if (up.includes('5 BEDROOM') || up.includes('NANNY ROOM')) {
      addRoom('Bedroom 1 (Ground Floor)', '5.17m × 3.59m', 'bedroom');
      addRoom('Master Bedroom 2 (First Floor)', '6.88m × 3.24m', 'bedroom');
      addRoom('Bedroom 3 (First Floor)', '3.69m × 3.02m', 'bedroom');
      addRoom('Bedroom 4 (First Floor)', '3.60m × 3.07m', 'bedroom');
      addRoom('Bedroom 5 (Roof Floor)', '4.46m × 3.58m', 'bedroom');
      addRoom('Nanny Suite', 'Service Bedroom', 'bedroom');
      addRoom('Upper Family Living Lounge', '4.29m × 4.00m', 'living');
      continue;
    }

    // Villa Sophia: 5 Bathrooms
    if (up.includes('5 BATHROOMS')) {
      addRoom('Master En-Suite Bathroom', '2.51m × 2.35m', 'bathroom');
      addRoom('Bedroom 2 En-Suite Bathroom', '2.51m × 1.90m', 'bathroom');
      addRoom('Family Bathroom (First Floor)', '2.51m × 2.35m', 'bathroom');
      addRoom('Guest Bathroom (Ground Floor)', '3.37m × 1.21m', 'bathroom');
      addRoom('Service / Nanny Bathroom', '2.03m × 1.20m', 'bathroom');
      continue;
    }

    // Villa Sophia: Roof Terrace, Pergola, Pool & Garden
    if (up.includes('WOODEN PERGOLA') && up.includes('GRILL')) {
      addRoom(
        'Private Roof Terrace, Pergola & Grill',
        dims || `${unit.roofAreaSqm || 57} m² Roof`,
        'roof'
      );
      addRoom('Private Swimming Pool', '5.33m × 3.19m', 'pool');
      addRoom(
        'Ground Covered Terrace & Landscaped Garden',
        `4.45m × 2.50m + ${unit.gardenAreaSqm || 152} m² Garden`,
        'garden'
      );
      continue;
    }

    // Isabella / Type A: Master Bedroom & En-Suite
    if (up.includes('MASTER BEDROOM') && up.includes('EN-SUITE')) {
      addRoom('Master Bedroom', dims, 'bedroom');
      const ensMatch = desc.match(/en-suite bathroom\s*\(([^)]+)\)/i);
      addRoom(
        'Master En-Suite Bathroom',
        ensMatch ? ensMatch[1].trim() : '2.41m × 2.05m',
        'bathroom'
      );
      continue;
    }

    // Isabella: Two Full Bathrooms & Laundry
    if (up.includes('TWO FULL BATHROOMS')) {
      const parts = dims.split('&').map((p) => p.trim());
      addRoom('Master Bathroom', parts[0] || '2.25m × 2.11m', 'bathroom');
      addRoom(
        'Guest Bathroom & Laundry',
        parts[1] || '2.10m × 2.04m',
        'bathroom'
      );
      continue;
    }

    // Type A: Guest Bathroom & Corridor
    if (up.includes('GUEST BATHROOM') && up.includes('CORRIDOR')) {
      addRoom('Guest Bathroom', dims, 'bathroom');
      const foyMatch = desc.match(/(\d+\.\d+m\s*×\s*\d+\.\d+m)\s*private entrance/i);
      addRoom(
        'Entrance Foyer & Corridor',
        foyMatch ? foyMatch[1].trim() : '2.30m × 1.54m',
        'corridor'
      );
      continue;
    }

    // Penthouse Type D: Bathroom & Roof Stair
    if (up.includes('BATHROOM') && up.includes('STAIR')) {
      addRoom('Bathroom & Laundry', dims, 'bathroom');
      addRoom('Entrance Lobby & Internal Roof Stair', 'Private Staircase', 'corridor');
      continue;
    }

    // Isabella I1: Private Swimming Pool & Garden
    if (up.includes('POOL') && up.includes('GARDEN')) {
      const poolMatch = dims.match(/(\d+\s*m²\s*Pool)/i);
      const gardenMatch = dims.match(/(\d+\s*m²\s*Garden)/i);
      addRoom(
        'Private Swimming Pool',
        poolMatch ? poolMatch[1] : '34 m² Pool',
        'pool'
      );
      addRoom(
        'Private Landscaped Garden',
        gardenMatch ? gardenMatch[1] : `${unit.gardenAreaSqm || 47} m² Garden`,
        'garden'
      );
      addRoom('Covered Dining Terrace', '3.39m × 1.69m', 'terrace');
      continue;
    }

    // Daniela F1 / E1: Covered Terrace & Private Garden
    if (up.includes('GARDEN') && up.includes('TERRACE')) {
      const parts = dims.split('+').map((p) => p.trim());
      addRoom(
        'Covered Terrace',
        parts.find((p) => !/garden/i.test(p)) || 'Covered Veranda',
        'terrace'
      );
      addRoom(
        'Private Landscaped Garden',
        parts.find((p) => /garden/i.test(p)) || `${unit.gardenAreaSqm || 22} m² Garden`,
        'garden'
      );
      continue;
    }

    // Standard single-room mapping
    if (up.includes('SLEEPING') || up.includes('STUDIO')) {
      addRoom(toTitleCaseRoom(rm.name), dims, 'studio');
    } else if (up.includes('LIVING') || up.includes('RECEPTION')) {
      addRoom(toTitleCaseRoom(rm.name), dims, 'living');
    } else if (up.includes('BEDROOM') || up.includes('MASTER')) {
      addRoom(toTitleCaseRoom(rm.name), dims, 'bedroom');
    } else if (up.includes('KITCHEN')) {
      addRoom(toTitleCaseRoom(rm.name), dims, 'kitchen');
    } else if (up.includes('BATHROOM') || up.includes('SHOWER')) {
      addRoom(toTitleCaseRoom(rm.name), dims, 'bathroom');
    } else if (up.includes('ROOF')) {
      addRoom(toTitleCaseRoom(rm.name), dims, 'roof');
    } else if (up.includes('GARDEN')) {
      addRoom(toTitleCaseRoom(rm.name), dims, 'garden');
    } else if (up.includes('POOL')) {
      addRoom(toTitleCaseRoom(rm.name), dims, 'pool');
    } else if (up.includes('TERRACE') || up.includes('BALCONY')) {
      addRoom(toTitleCaseRoom(rm.name), dims, 'terrace');
    } else if (up.includes('ENTRANCE') || up.includes('CORRIDOR') || up.includes('FOYER')) {
      addRoom(toTitleCaseRoom(rm.name), dims, 'corridor');
    } else {
      addRoom(toTitleCaseRoom(rm.name), dims, 'living');
    }
  }

  // Fallback if a unit has no rooms array populated
  if (profiles.length === 0) {
    const beds = Number(unit.bedrooms || 0);
    const baths = Math.max(1, Number(unit.bathrooms || (beds >= 2 ? 2 : 1)));
    const isStudio = beds === 0 || /studio/i.test(unit.unitType || '');
    if (isStudio) {
      addRoom('Entrance Corridor', 'Entry Foyer', 'corridor');
      addRoom('Sleeping & Living Area', 'Open Studio Suite', 'studio');
      addRoom('Open Kitchenette', 'Linear Kitchenette', 'kitchen');
      addRoom('Bathroom & Walk-in Shower', 'Full Turnkey Bathroom', 'bathroom');
      addRoom('Covered Terrace / Balcony', 'Private Balcony', 'terrace');
    } else {
      addRoom('Living & Dining Reception', 'Main Reception', 'living');
      addRoom('Open Kitchen', 'Kitchen Area', 'kitchen');
      addRoom('Master Bedroom', 'Primary Suite', 'bedroom');
      for (let i = 2; i <= beds; i++) {
        addRoom(`Bedroom ${i}`, 'Guest Bedroom', 'bedroom');
      }
      if (baths === 1) {
        addRoom('Bathroom & Laundry', 'Full Turnkey Bathroom', 'bathroom');
      } else {
        addRoom('Master En-Suite Bathroom', 'En-Suite Bathroom', 'bathroom');
        for (let b = 2; b <= baths; b++) {
          addRoom(
            b === 2 ? 'Guest Bathroom' : `Bathroom ${b}`,
            'Full Turnkey Bathroom',
            'bathroom'
          );
        }
      }
      addRoom('Covered Terrace / Balcony', 'Private Terrace', 'terrace');
    }
  }

  // Ensure outdoor Garden / Roof specs from unit metadata are always included
  if ((unit.gardenAreaSqm || 0) > 0 && !profiles.some((p) => p.roomKind === 'garden')) {
    addRoom('Private Landscaped Garden', `${unit.gardenAreaSqm} m² Garden`, 'garden');
  }
  if ((unit.roofAreaSqm || 0) > 0 && !profiles.some((p) => p.roomKind === 'roof')) {
    addRoom('Private Penthouse Roof Terrace', `${unit.roofAreaSqm} m² Roof`, 'roof');
  }

  // Ensure entrance door / foyer is covered when no corridor profile exists
  if (
    !isVilla &&
    !profiles.some((p) => p.roomKind === 'corridor') &&
    profiles.some((p) => p.roomKind === 'living' || p.roomKind === 'studio')
  ) {
    profiles.unshift({
      roomName: 'Main Entrance & Foyer',
      roomDimensions: 'Entry Zone',
      roomKind: 'corridor',
    });
  }

  return profiles;
}

export function generateTypeSpecificSnaggingList(
  unit: UnitDetails
): CustomerServiceSnagItem[] {
  const profiles = extractUnitRoomProfiles(unit);
  const isVilla =
    /villa|sophia/i.test(unit.unitType || '') ||
    /villa|sophia/i.test(unit.building || '') ||
    (unit.bedrooms || 0) >= 4;

  const items: CustomerServiceSnagItem[] = [];
  let seq = 1;

  const pushItem = (
    room: RoomSnagProfile,
    category: string,
    description: string
  ) => {
    items.push({
      id: `${unit.unitNo || 'unit'}-${seq++}`,
      category,
      location: room.roomName,
      roomDimensions: room.roomDimensions,
      description,
      status: 'Pending',
    });
  };

  for (const room of profiles) {
    switch (room.roomKind) {
      case 'corridor':
        pushItem(
          room,
          'Carpentry & Doors',
          'Check solid timber main entrance door leaf, hinges, lockset, handle, stopper & frame alignment'
        );
        pushItem(
          room,
          'Paint & Walls',
          'Inspect entrance walls, ceiling finish, corners & skirting paint touch-ups'
        );
        pushItem(
          room,
          'Tiles & Flooring',
          'Check floor tile levelness, hollow spots, threshold transition & grout uniformity'
        );
        pushItem(
          room,
          'Electrical & Lighting',
          'Test main electrical distribution board (MCBs/RCD), intercom, lighting & switches'
        );
        break;

      case 'studio':
        pushItem(
          room,
          'Paint & Walls',
          'Inspect sleeping & lounge walls, ceiling, wardrobe recess & corner joints for smooth plastic paint'
        );
        pushItem(
          room,
          'Aluminum & Glass',
          'Check double-glazed sliding glass terrace doors, track smoothness, rubber seals & locking latches'
        );
        pushItem(
          room,
          'Tiles & Flooring',
          'Check first-grade ceramic floor tiles, skirting alignment & grout lines across open suite'
        );
        pushItem(
          room,
          'Electrical & Lighting',
          'Test all power sockets, bedside points, TV/data outlet & ceiling lighting circuits'
        );
        pushItem(
          room,
          'HVAC & AC Units',
          'Verify split A/C copper/drain conduits, electrical isolator & indoor mounting provision'
        );
        break;

      case 'living':
        pushItem(
          room,
          'Paint & Walls',
          'Check reception & dining walls, ceiling flatness, corners & skirting paint finish'
        );
        pushItem(
          room,
          'Aluminum & Glass',
          'Test double-glazed sliding terrace/garden doors, tracks, seals, screens & handles'
        );
        pushItem(
          room,
          'Tiles & Flooring',
          isVilla
            ? 'Inspect marble floor slabs levelness, polishing, joints & skirting finish'
            : 'Inspect first-grade ceramic floor tiles levelness, hollow spots & grout uniformity'
        );
        pushItem(
          room,
          'Electrical & Lighting',
          'Test all reception/dining sockets, TV/internet outlets, dimmers & lighting circuits'
        );
        pushItem(
          room,
          'HVAC & AC Units',
          isVilla
            ? 'Test installed split A/C units cooling performance, drainage, thermostat & vibration'
            : 'Verify split A/C conduits, drainage slope & power isolator box'
        );
        break;

      case 'bedroom':
        pushItem(
          room,
          'Paint & Walls',
          'Check smooth plastic wall paint, ceiling finish & wardrobe bay plaster alignment'
        );
        pushItem(
          room,
          'Carpentry & Doors',
          'Test interior bedroom door alignment, hinges, lockset, handle & rubber door stopper'
        );
        pushItem(
          room,
          'Aluminum & Glass',
          'Inspect double-glazed window / terrace doors, mosquito screens, sealing & latches'
        );
        pushItem(
          room,
          'Tiles & Flooring',
          isVilla
            ? 'Check HDF wooden flooring joints, levelness, squeaks & perimeter skirting'
            : 'Check first-grade ceramic floor tiles, skirting & grout lines'
        );
        pushItem(
          room,
          'Electrical & Lighting',
          'Test bedside power sockets, switches, ceiling light points & TV/data outlet'
        );
        pushItem(
          room,
          'HVAC & AC Units',
          isVilla
            ? 'Test installed bedroom A/C unit cooling, condensation drain & remote controls'
            : 'Verify split A/C conduits, condensate drain & power isolator'
        );
        break;

      case 'kitchen':
        pushItem(
          room,
          'Plumbing & Sanitary',
          'Test hot/cold angle valves, sink water supply, drainage flow, traps & dishwasher/appliance valves'
        );
        pushItem(
          room,
          'Tiles & Flooring',
          'Check kitchen floor & wall backsplash tiles, grout uniformity & waterproof silicone seals'
        );
        pushItem(
          room,
          'Electrical & Lighting',
          'Test appliance power sockets (cooktop, hood, fridge, dishwasher), switches & kitchen lighting'
        );
        pushItem(
          room,
          'Paint & Walls',
          'Inspect kitchen ceiling paint, exhaust duct sleeve & exposed wall surfaces'
        );
        if (isVilla) {
          pushItem(
            room,
            'Carpentry & Doors',
            'Inspect installed kitchen cabinets, doors, soft-close hinges, handles & marble countertop'
          );
        }
        break;

      case 'bathroom':
        pushItem(
          room,
          'Plumbing & Sanitary',
          'Test WC flush, basin & shower mixers, water pressure, floor drain slope & washing machine valve/drain'
        );
        pushItem(
          room,
          'Aluminum & Glass',
          'Inspect fixed tempered-glass walk-in shower partition, stability & waterproof silicone perimeter'
        );
        pushItem(
          room,
          'Tiles & Flooring',
          'Check first-grade ceramic wall & floor tiles, hollow spots, grouting & waterproofing seals'
        );
        pushItem(
          room,
          'Carpentry & Doors',
          'Check bathroom door moisture gap, hinges, privacy lockset & marble vanity countertop finish'
        );
        pushItem(
          room,
          'Electrical & Lighting',
          'Test waterproof ceiling lights, mirror/shaver socket, exhaust fan & W.M. electrical outlet'
        );
        break;

      case 'terrace':
        pushItem(
          room,
          'Tiles & Flooring',
          'Check non-slip exterior ceramic tiles, positive rainwater drainage slope & floor drain'
        );
        pushItem(
          room,
          'Aluminum & Glass',
          'Inspect balcony balustrade/railing anchoring, finish & glass/handrail joints'
        );
        pushItem(
          room,
          'Paint & Walls',
          'Inspect exterior facade paint, ceiling soffit & waterproofing edges'
        );
        pushItem(
          room,
          'Electrical & Lighting',
          'Test weatherproof exterior balcony wall light & outdoor power point'
        );
        break;

      case 'roof':
        pushItem(
          room,
          'Tiles & Flooring',
          'Check rooftop ceramic tiles, waterproofing flashing along parapets & rainwater drains'
        );
        pushItem(
          room,
          'Carpentry & Doors',
          'Inspect wooden pergola framing/finish, roof access door & internal staircase handrail'
        );
        pushItem(
          room,
          'Plumbing & Sanitary',
          isVilla
            ? 'Test rooftop water supply tap, basin drainage & built-in fixed BBQ grill finish'
            : 'Test rooftop water supply point & drainage outlets'
        );
        pushItem(
          room,
          'Electrical & Lighting',
          'Test weatherproof rooftop lighting fixtures & IP-rated outdoor sockets'
        );
        break;

      case 'garden':
        pushItem(
          room,
          'Tiles & Flooring',
          'Check garden boundary walls, exterior plaster/paint, walkways & terrace steps'
        );
        pushItem(
          room,
          'Plumbing & Sanitary',
          'Test garden irrigation water supply valve, drainage & exterior hose bib'
        );
        pushItem(
          room,
          'Electrical & Lighting',
          'Test garden perimeter lighting fixtures & weatherproof power sockets'
        );
        break;

      case 'pool':
        pushItem(
          room,
          'Tiles & Flooring',
          'Inspect private swimming pool tiles, grouting, coping stones & anti-slip pool deck'
        );
        pushItem(
          room,
          'Plumbing & Sanitary',
          'Test pool circulation pump, filtration system, skimmer, drains & underwater lighting'
        );
        break;
    }
  }

  return items;
}

export function buildCustomerServiceHtml(
  type: 'handover' | 'snagging',
  unit: UnitDetails,
  client: {
    fullName?: string;
    nationalId?: string;
    phone?: string;
    email?: string;
  },
  snagItems: CustomerServiceSnagItem[] = [],
  origin: string = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): string {
  const isPaper = mode !== 'pdf';
  const courtName = unit.court || getCourtForBuilding(unit.buildingCode || unit.building || 'GA11');
  const todayStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  if (type === 'handover') {
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Unit Handover Certificate — Unit ${esc(unit.unitNo)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" />
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    color: #09090b;
    font-size: 11px;
    line-height: 1.4;
  }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? `
    * { color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; }
  ` : ''}
  .ar {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, sans-serif;
    direction: rtl;
  }
  .a4-page {
    width: 210mm;
    min-height: 297mm;
    margin: 0 auto;
    background: #ffffff;
    box-sizing: border-box;
    padding: ${isPaper ? '40mm 20mm 25mm 20mm' : '0 20mm 25mm 20mm'};
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
  }
  .lh-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 15mm;
    box-sizing: border-box;
    width: 100%;
    min-height: 25mm;
    margin-bottom: 10mm;
  }
  .doc-hdr {
    border-bottom: 2px solid #0f766e;
    padding-bottom: 3mm;
    margin-bottom: 4mm;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
  }
  .doc-hdr h1 {
    margin: 0;
    font-size: 17px;
    font-weight: 700;
    color: #0f766e;
    font-family: 'Times New Roman', Times, serif;
    letter-spacing: 0.02em;
  }
  .doc-hdr .ar-title {
    font-size: 16px;
    font-weight: 700;
    color: #0f766e;
  }
  .sub-strip {
    display: flex;
    justify-content: space-between;
    font-size: 10.5px;
    color: #52525b;
    margin-top: 1.5mm;
  }
  .sec-title {
    font-size: 11px;
    font-weight: 700;
    color: #0f766e;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    border-bottom: 1px solid #ccfbf1;
    padding-bottom: 1mm;
    margin: 3.5mm 0 2mm 0;
    display: flex;
    justify-content: space-between;
  }
  .table-data {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 3.5mm;
    font-size: 10.5px;
  }
  .table-data td, .table-data th {
    border: 1px solid #e2e8f0;
    padding: 2mm 2.8mm;
  }
  .table-data .lbl {
    background: #f8fafc;
    font-weight: 600;
    color: #475569;
    width: 25%;
  }
  .table-data .val {
    font-weight: 700;
    color: #0f172a;
    width: 25%;
  }
  .declaration-box {
    background: #f0fdfa;
    border: 1.2px solid #99f6e4;
    border-radius: 6px;
    padding: 3.5mm 4mm;
    margin-top: 3.5mm;
    font-size: 10.5px;
    color: #115e59;
    line-height: 1.55;
  }
  .sig-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8mm;
    margin-top: 6mm;
  }
  .sig-col {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 3mm 4mm;
    background: #fafafa;
  }
  .sig-col h4 {
    margin: 0 0 2mm 0;
    font-size: 11px;
    font-weight: 700;
    color: #0f172a;
    border-bottom: 1px dashed #cbd5e1;
    padding-bottom: 1.5mm;
  }
  .sig-line {
    margin-top: 14mm;
    border-top: 1px solid #94a3b8;
    padding-top: 1.5mm;
    display: flex;
    justify-content: space-between;
    font-size: 9.5px;
    color: #64748b;
  }
</style>
</head>
<body>
  <div class="a4-page">
    <div>
      ${!isPaper ? `<div class="lh-top">${renderBrandHeaderInnerHtml(origin)}</div>` : ''}

      <div class="doc-hdr">
        <div>
          <h1>Unit Handover Certificate</h1>
          <div class="sub-strip">
            <span>Project: <b>Veranda Sahl Hasheesh</b></span>
            <span>Date: <b>${esc(todayStr)}</b></span>
          </div>
        </div>
        <div style="text-align: right;">
          <div class="ar-title ar">محضر استلام وحدة عقارية</div>
          <div style="font-size: 9.5px; color: #64748b; margin-top: 1.5mm;" class="ar">شركة السيلينا للفنادق والتطوير العقاري (ذ.م.م)</div>
        </div>
      </div>

      <div class="sec-title">
        <span>1. Unit &amp; Property Details</span>
        <span class="ar">١. بيانات الوحدة العقارية</span>
      </div>
      <table class="table-data">
        <tbody>
          <tr>
            <td class="lbl">Unit Number / رقم الوحدة</td>
            <td class="val mono">${esc(unit.unitNo)}</td>
            <td class="lbl">Building / المبنى</td>
            <td class="val">${esc(unit.building)} (${esc(courtName)})</td>
          </tr>
          <tr>
            <td class="lbl">Unit Type / نوع الوحدة</td>
            <td class="val">${esc(unit.unitType)}</td>
            <td class="lbl">Floor Level / الطابق</td>
            <td class="val">${esc(unit.floor)}</td>
          </tr>
          <tr>
            <td class="lbl">Gross BUA Area / المساحة الإجمالية</td>
            <td class="val mono">${esc(String(unit.builtUpAreaSqm))} m²</td>
            <td class="lbl">Contract Delivery / تاريخ التسليم</td>
            <td class="val">${esc(unit.formattedDeliveryDate || 'Completed')}</td>
          </tr>
        </tbody>
      </table>

      <div class="sec-title">
        <span>2. Buyer &amp; Client Details</span>
        <span class="ar">٢. بيانات المشتري / العميل</span>
      </div>
      <table class="table-data">
        <tbody>
          <tr>
            <td class="lbl">Buyer Full Name / اسم العميل</td>
            <td class="val" colspan="3">${esc(client.fullName || 'Valued Selena Client')}</td>
          </tr>
          <tr>
            <td class="lbl">National ID / Passport / الرقم القومي</td>
            <td class="val mono">${esc(client.nationalId || '—')}</td>
            <td class="lbl">Mobile Phone / رقم الهاتف</td>
            <td class="val mono">${esc(client.phone || '—')}</td>
          </tr>
          <tr>
            <td class="lbl">Email / البريد الإلكتروني</td>
            <td class="val" colspan="3">${esc(client.email || '—')}</td>
          </tr>
        </tbody>
      </table>

      <div class="sec-title">
        <span>3. Handover Items &amp; Meter Readings</span>
        <span class="ar">٣. متعلقات التسليم وقراءات العدادات</span>
      </div>
      <table class="table-data">
        <tbody>
          <tr>
            <td class="lbl">Door Keys &amp; Access Cards / المفاتيح والكروت</td>
            <td class="val">Main (3) + Interior (4) + Keycards (2)</td>
            <td class="lbl">Remote Controls / أجهزة التحكم</td>
            <td class="val">AC Remotes &amp; Gate Transponders</td>
          </tr>
          <tr>
            <td class="lbl">Electricity Meter / عداد الكهرباء</td>
            <td class="val mono">Serial: ____________ · Read: 0000</td>
            <td class="lbl">Water Meter / عداد المياه</td>
            <td class="val mono">Serial: ____________ · Read: 0000</td>
          </tr>
        </tbody>
      </table>

      <div class="declaration-box">
        <div style="font-weight: 700; margin-bottom: 1.5mm;">Handover Confirmation &amp; Acceptance / إقرار الاستلام والمعاينة:</div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4mm;">
          <div dir="ltr">
            I, the undersigned buyer, hereby declare that I have inspected Unit <b>${esc(unit.unitNo)}</b> at Veranda Sahl Hasheesh along with its architectural finishes, fittings, and fixtures in accordance with the purchase agreement and find it delivered in satisfactory condition.
          </div>
          <div class="ar" dir="rtl">
            أقر أنا الموقع أدناه بصفتي المشتري، بأنني قد عاينت الوحدة رقم <b>${esc(unit.unitNo)}</b> بمشروع فيراندا سهل حشيش، وتأكدت من مطابقة التشطيبات المعمارية والمرافق للمواصفات التعاقدية، واستلمت مفاتيح الوحدة بحالة ممتازة وخالية من أية عيوب جوهرية.
          </div>
        </div>
      </div>

      <div class="sig-row">
        <div class="sig-col">
          <h4>Client / Buyer Sign-off · توقيع العميل المشتري</h4>
          <div style="font-size: 10px; color: #475569;">Name / الاسم: <b>${esc(client.fullName || 'Buyer Name')}</b></div>
          <div class="sig-line">
            <span>Signature / التوقيع: ____________________</span>
            <span>Date: ${esc(todayStr)}</span>
          </div>
        </div>

        <div class="sig-col">
          <h4>Customer Service Specialist · مهندس / مسؤول التسليمات</h4>
          <div style="font-size: 10px; color: #475569;">Al Selena Hotels &amp; Development L.L.C. · شركة السيلينا للفنادق والتطوير العقاري (ذ.م.م)</div>
          <div class="sig-line">
            <span>Authorized Signature: ____________________</span>
            <span>Official Stamp / الختم</span>
          </div>
        </div>
      </div>
    </div>

    <div class="lh-foot" style="margin-top: 3mm;">
      ${renderBrandFooterLineHtml(
        `Selena Development · Veranda Sahl Hasheesh · Customer Service Request · Unit ${esc(unit.unitNo)} · Page 1 of 1`,
        `سيلينا للتطوير العقاري · فيراندا سهل حشيش · طلب خدمة العملاء والاستلام · الوحدة ${esc(unit.unitNo)} · صفحة 1 من 1`
      )}
    </div>
  </div>
</body>
</html>`;
  }

  // Snagging List Tab — Grouped by Room with Unit-Type Room Dimensions
  const groupedRooms: Array<{
    location: string;
    roomDimensions: string;
    items: CustomerServiceSnagItem[];
  }> = [];
  const roomIndex = new Map<string, number>();
  for (const item of snagItems) {
    const loc = (item.location || 'General').trim();
    const key = loc.toLowerCase();
    if (!roomIndex.has(key)) {
      roomIndex.set(key, groupedRooms.length);
      groupedRooms.push({
        location: loc,
        roomDimensions: item.roomDimensions || '',
        items: [],
      });
    }
    const grp = groupedRooms[roomIndex.get(key)!];
    if (!grp.roomDimensions && item.roomDimensions) {
      grp.roomDimensions = item.roomDimensions;
    }
    grp.items.push(item);
  }

  let runningRowNo = 1;
  const rowsHtml =
    groupedRooms.length > 0
      ? groupedRooms
          .map((grp) => {
            const headerRow = `
              <tr class="room-hdr-row">
                <td colspan="5">
                  <span style="font-weight: 700; color: #0f766e;">${esc(grp.location)}</span>
                  ${
                    grp.roomDimensions
                      ? `<span style="margin-left: 6px; font-weight: 600; color: #475569; font-size: 9px;">(${esc(grp.roomDimensions)})</span>`
                      : ''
                  }
                </td>
              </tr>`;
            const itemRows = grp.items
              .map((item) => {
                const idx = runningRowNo++;
                const badgeStyle =
                  item.status === 'Passed'
                    ? 'background: #e0f2fe; color: #0369a1; border: 1px solid #7dd3fc;'
                    : item.status === 'Rectified'
                    ? 'background: #dcfce7; color: #15803d; border: 1px solid #86efac;'
                    : item.status === 'In Progress'
                    ? 'background: #fef3c7; color: #b45309; border: 1px solid #fde68a;'
                    : 'background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5;';
                return `
                  <tr>
                    <td style="text-align: center; font-weight: 700; font-family: monospace;">${idx}</td>
                    <td><b>${esc(item.category)}</b></td>
                    <td>${esc(item.description)}</td>
                    <td style="text-align: center;">
                      <span style="font-size: 8.5px; font-weight: 700; padding: 1px 2mm; border-radius: 3px; ${badgeStyle}">
                        ${esc(item.status)}
                      </span>
                    </td>
                    <td style="width: 24mm; border-bottom: 1px dashed #cbd5e1;"></td>
                  </tr>`;
              })
              .join('');
            return headerRow + itemRows;
          })
          .join('')
      : `
      <tr>
        <td colspan="5" style="text-align: center; padding: 6mm; color: #64748b; font-style: italic;">
          No technical snags or defects noted. All finishes verified to Selena Development delivery standards.
        </td>
      </tr>
    `;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Technical Snagging List — Unit ${esc(unit.unitNo)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" />
<style>
  @page { size: A4 portrait; margin: 12mm 16mm 14mm 16mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    color: #09090b;
    font-size: 10.5px;
    line-height: 1.35;
  }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? `
    * { color: #000000 !important; }
    .lh-brand-foot-line { display: none !important; }
    .lh-brand-foot-meta { color: #000000 !important; }
  ` : ''}
  .ar {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, sans-serif;
    direction: rtl;
  }
  .a4-page {
    width: 210mm;
    min-height: 297mm;
    margin: 0 auto;
    background: #ffffff;
    box-sizing: border-box;
    padding: ${isPaper ? '32mm 16mm 16mm 16mm' : '0 16mm 16mm 16mm'};
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
  }
  @media print {
    .a4-page {
      width: 100%;
      min-height: auto;
      padding: ${isPaper ? '22mm 0 0 0' : '0'};
    }
  }
  .lh-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 10mm;
    box-sizing: border-box;
    width: 100%;
    min-height: 20mm;
    margin-bottom: 5mm;
  }
  .doc-hdr {
    border-bottom: 2px solid #0f766e;
    padding-bottom: 2.5mm;
    margin-bottom: 3mm;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
  }
  .doc-hdr h1 {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    color: #0f766e;
    font-family: 'Times New Roman', Times, serif;
    letter-spacing: 0.02em;
  }
  .doc-hdr .ar-title {
    font-size: 15px;
    font-weight: 700;
    color: #0f766e;
  }
  .sub-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    font-size: 10px;
    color: #52525b;
    margin-top: 1.5mm;
  }
  .snag-tbl {
    width: 100%;
    border-collapse: collapse;
    margin-top: 2.5mm;
    font-size: 9.5px;
  }
  .snag-tbl thead { display: table-header-group; }
  .snag-tbl tr { page-break-inside: avoid; break-inside: avoid; }
  .snag-tbl th {
    background: #f1f5f9;
    color: #334155;
    font-weight: 700;
    text-transform: uppercase;
    font-size: 8.5px;
    letter-spacing: 0.04em;
    border: 1px solid #cbd5e1;
    padding: 1.8mm 2mm;
    text-align: left;
  }
  .snag-tbl td {
    border: 1px solid #e2e8f0;
    padding: 1.6mm 2mm;
    vertical-align: middle;
  }
  .snag-tbl tr.room-hdr-row td {
    background: #f0fdfa;
    border-top: 1.5px solid #99f6e4;
    border-bottom: 1px solid #99f6e4;
    padding: 1.8mm 2.5mm;
    font-size: 10px;
    page-break-after: avoid;
    break-after: avoid;
  }
  .sig-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8mm;
    margin-top: 6mm;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .sig-col {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 3mm 4mm;
    background: #fafafa;
  }
  .sig-col h4 {
    margin: 0 0 2mm 0;
    font-size: 10.5px;
    font-weight: 700;
    color: #0f172a;
    border-bottom: 1px dashed #cbd5e1;
    padding-bottom: 1.5mm;
  }
  .sig-line {
    margin-top: 12mm;
    border-top: 1px solid #94a3b8;
    padding-top: 1.5mm;
    display: flex;
    justify-content: space-between;
    font-size: 9px;
    color: #64748b;
  }
</style>
</head>
<body>
  <div class="a4-page">
    <div>
      ${!isPaper ? `<div class="lh-top">${renderBrandHeaderInnerHtml(origin)}</div>` : ''}

      <div class="doc-hdr">
        <div>
          <h1>Technical Snagging &amp; Room Inspection List</h1>
          <div class="sub-strip">
            <span>Unit: <b>${esc(unit.unitNo)}</b> (${esc(unit.unitType)})</span>
            <span>BUA: <b>${unit.builtUpAreaSqm} m²</b></span>
            <span>Rooms: <b>${groupedRooms.length} Spaces · ${snagItems.length} Checks</b></span>
            <span>Building: <b>${esc(unit.building)} · ${esc(courtName)}</b></span>
            <span>Date: <b>${esc(todayStr)}</b></span>
          </div>
        </div>
        <div style="text-align: right;">
          <div class="ar-title ar">قائمة المعاينة والملاحظات الفنية للوحدة</div>
          <div style="font-size: 9.5px; color: #64748b; margin-top: 1.5mm;" class="ar">شركة السيلينا للفنادق والتطوير العقاري (ذ.م.م)</div>
        </div>
      </div>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 2mm 3.5mm; display: flex; justify-content: space-between; font-size: 9.5px; color: #334155; margin-bottom: 2.5mm;">
        <span>Client: <b>${esc(client.fullName || 'Valued Client')}</b></span>
        <span>Phone: <b>${esc(client.phone || '—')}</b></span>
        <span>National ID: <b>${esc(client.nationalId || '—')}</b></span>
      </div>

      <table class="snag-tbl">
        <thead>
          <tr>
            <th style="width: 8mm; text-align: center;">#</th>
            <th style="width: 30mm;">Discipline / المجال</th>
            <th>Inspection Item &amp; Technical Observation / بنود الفحص والملاحظة الفنية</th>
            <th style="width: 22mm; text-align: center;">Status / الحالة</th>
            <th style="width: 24mm; text-align: center;">Sign-off / الاعتماد</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="sig-row">
        <div class="sig-col">
          <h4>Client / Buyer Sign-off · توقيع العميل المشتري</h4>
          <div style="font-size: 10px; color: #475569;">Name / الاسم: <b>${esc(client.fullName || 'Buyer Name')}</b></div>
          <div class="sig-line">
            <span>Signature: ____________________</span>
            <span>Date: ${esc(todayStr)}</span>
          </div>
        </div>

        <div class="sig-col">
          <h4>Technical Engineer · مهندس الموقع والتسليمات</h4>
          <div style="font-size: 10px; color: #475569;">Site Engineering &amp; Quality Control</div>
          <div class="sig-line">
            <span>Authorized Signature: ____________________</span>
            <span>Rectification Target: 14 Days</span>
          </div>
        </div>
      </div>
    </div>

    <div class="lh-foot" style="margin-top: 4mm;">
      ${renderBrandFooterLineHtml(
        `Selena Development · Veranda Sahl Hasheesh · Room-by-Room Snagging List · Unit ${esc(unit.unitNo)} (${esc(unit.unitType)})`,
        `سيلينا للتطوير العقاري · فيراندا سهل حشيش · قائمة المعاينة الفنية حسب الغرف · الوحدة ${esc(unit.unitNo)}`
      )}
    </div>
  </div>
</body>
</html>`;
}
