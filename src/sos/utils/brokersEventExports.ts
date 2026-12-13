import { jsPDF } from 'jspdf';

/**
 * Selena Development — Saturday Brokers Summit & Annual Awards Gala 2026
 * Canonical Verified Dataset, Procedural Web Audio Soundtrack + Ceremony Chimes,
 * High-Resolution Widescreen 16:9 PDF Generator, Standards-Compliant Native Editable
 * OOXML (.pptx) Exporter for Apple Keynote / PowerPoint / Google Slides,
 * Drone MP4 Downloader, and Native Share Helpers.
 */

export type OverallThirdVariant = 'top10' | 'full';

export interface AwardWinnerEntry {
  rank: 1 | 2 | 3;
  agency: string;
  salesEgp: number;
  salesLabel: string;
  units?: number;
  unitsLabel?: string;
  badgeLabel: string;
}

export interface AnnualVelocityRow {
  year: string;
  salesBillionLabel: string;
  salesBillionValue: number;
  units: number;
  note: string;
}

export const SELENA_BRAND_COLORS = {
  navy: '#233D72',
  navyDeep: '#132347',
  navyDarker: '#0C1730',
  turquoise: '#199DBD',
  turquoiseSoft: '#38B6D3',
  gold: '#C8A24A',
  goldLight: '#E5C97B',
  silver: '#94A3B8',
  bronze: '#B87333',
  pearl: '#F8FAFC',
  alabaster: '#F1F5F9',
  ink: '#0F172A',
  muted: '#64748B',
} as const;

export const BROKERS_EVENT_ASSETS = {
  selenaLogoColor: '/assets/selena-logo-color.png',
  selenaLogoWhite: '/assets/presentation/selena-dev-logo-white.png',
  selenaBayLogoWhite: '/assets/presentation/selena-bay-logo-white.png',
  selenaBayLogoColor: '/assets/presentation/selena-bay-logo-color.png',
  verandaLogo: '/assets/veranda-logo.png',
  selenaBayPhotos: [
    '/assets/presentation/sb_hero_1.jpg',
    '/assets/presentation/sb_hero_2.jpg',
    '/assets/presentation/sb_hero_3.jpg',
    '/assets/presentation/sb_hero_4.jpg',
  ],
  verandaPhotos: [
    '/assets/presentation/veranda_v_5.jpg',
    '/assets/presentation/veranda_v_0099.jpg',
    '/assets/presentation/veranda_v_0082.jpg',
    '/assets/presentation/veranda_v_0042.jpg',
  ],
  verandaCoverAerial: '/assets/presentation/veranda_v_0042.jpg',
  verandaClosingSea: '/assets/presentation/veranda_v_0082.jpg',
  droneAerials: [
    {
      src: '/assets/presentation/drone_2025_1.jpg',
      label: '2025 · Phase II Groundwork',
      caption: 'Phase II structural framing underway beside the delivered Phase I resort',
    },
    {
      src: '/assets/presentation/drone_2026_1.jpg',
      label: 'Nov 2026 Drone View I',
      caption: '75% milestone — facades, pools & courts taking shape',
    },
    {
      src: '/assets/presentation/drone_2026_2.jpg',
      label: 'Nov 2026 Drone View II',
      caption: 'Delivered sanctuary seamlessly meeting active phases',
    },
  ],
  videos: {
    promo2026: {
      src: '/assets/presentation/veranda-drone-promo-2026.mp4',
      downloadName: 'Veranda_Drone_Promo_2026.mp4',
      title: 'Nov 2026 Drone & Construction Promo',
      subtitle: 'Aerial flyover of Sahl Hasheesh bay, ready courts & active phases',
      poster: '/assets/presentation/drone_2026_1.jpg',
    },
    progress75: {
      src: '/assets/presentation/veranda-construction-progress.mp4',
      downloadName: 'Veranda_Construction_Progress_75pct.mp4',
      title: 'Construction Progress 75% Reel',
      subtitle: 'On-ground structural, facade & landscaping execution momentum',
      poster: '/assets/presentation/drone_2026_2.jpg',
    },
  },
} as const;

export const ANNUAL_VELOCITY_DATA: AnnualVelocityRow[] = [
  {
    year: '2024',
    salesBillionLabel: 'EGP 1.40B',
    salesBillionValue: 1.4,
    units: 274,
    note: 'Record launch surge & rapid early-phase absorption',
  },
  {
    year: '2025',
    salesBillionLabel: 'EGP 1.18B',
    salesBillionValue: 1.18,
    units: 172,
    note: 'Sustained price appreciation & international demand',
  },
  {
    year: '2026 YTD',
    salesBillionLabel: 'EGP 1.14B',
    salesBillionValue: 1.14,
    units: 126,
    note: 'Premium release velocity at higher average ticket values',
  },
];

export const AWARDS_2024: AwardWinnerEntry[] = [
  {
    rank: 1,
    agency: 'Re/Max Relax',
    salesEgp: 108_972_101,
    salesLabel: '108,972,101 EGP',
    units: 22,
    unitsLabel: '22 Units',
    badgeLabel: '2024 #1 Champion Broker',
  },
  {
    rank: 2,
    agency: 'Hurghada Estate Investment',
    salesEgp: 74_630_029,
    salesLabel: '74,630,029 EGP',
    units: 12,
    unitsLabel: '12 Units',
    badgeLabel: '2024 #2 Excellence Award',
  },
  {
    rank: 3,
    agency: 'H.P.K.',
    salesEgp: 56_872_385,
    salesLabel: '56,872,385 EGP',
    units: 11,
    unitsLabel: '11 Units',
    badgeLabel: '2024 #3 Honor Award',
  },
];

export const AWARDS_2025: AwardWinnerEntry[] = [
  {
    rank: 1,
    agency: 'Lukmore Luiza Kraszewska',
    salesEgp: 115_644_223,
    salesLabel: '115,644,223 EGP',
    units: 17,
    unitsLabel: '17 Units',
    badgeLabel: '2025 #1 Champion Broker',
  },
  {
    rank: 2,
    agency: 'Hurghadians Properties',
    salesEgp: 109_929_138,
    salesLabel: '109,929,138 EGP',
    units: 17,
    unitsLabel: '17 Units',
    badgeLabel: '2025 #2 Excellence Award',
  },
  {
    rank: 3,
    agency: 'Viera Adel Vachulova Real Estate',
    salesEgp: 44_557_199,
    salesLabel: '44,557,199 EGP',
    units: 7,
    unitsLabel: '7 Units',
    badgeLabel: '2025 #3 Honor Award',
  },
];

export const AWARDS_2026: AwardWinnerEntry[] = [
  {
    rank: 1,
    agency: 'Aqar 4 U',
    salesEgp: 90_598_433,
    salesLabel: '90,598,433 EGP',
    badgeLabel: '2026 #1 Champion Broker',
  },
  {
    rank: 2,
    agency: 'Lukmore Luiza Kraszewska',
    salesEgp: 65_075_324,
    salesLabel: '65,075,324 EGP',
    badgeLabel: '2026 #2 Excellence Award',
  },
  {
    rank: 3,
    agency: 'Hurghadians Properties',
    salesEgp: 61_058_030,
    salesLabel: '61,058,030 EGP',
    badgeLabel: '2026 #3 Honor Award',
  },
];

export const AWARDS_2025_2026: AwardWinnerEntry[] = [
  {
    rank: 1,
    agency: 'Lukmore Luiza Kraszewska',
    salesEgp: 180_719_547,
    salesLabel: '180,719,547 EGP',
    units: 24,
    unitsLabel: '24 Units',
    badgeLabel: '2025–2026 #1 Champion Broker',
  },
  {
    rank: 2,
    agency: 'Hurghadians Properties',
    salesEgp: 170_987_168,
    salesLabel: '170,987,168 EGP',
    units: 26,
    unitsLabel: '26 Units',
    badgeLabel: '2025–2026 #2 Excellence Award',
  },
  {
    rank: 3,
    agency: 'Viera Adel Vachulova Real Estate',
    salesEgp: 95_698_678,
    salesLabel: '95,698,678 EGP',
    units: 14,
    unitsLabel: '14 Units',
    badgeLabel: '2025–2026 #3 Honor Award',
  },
];

let LIVE_OVERALL: Partial<Record<OverallThirdVariant, AwardWinnerEntry[]>> = {};

/** Replaces the built-in figures with live Sales Sheet results (arrays mutated in place). */
export function applyLiveBrokersAwards(live: {
  awards2024: AwardWinnerEntry[];
  awards2025: AwardWinnerEntry[];
  awards2026: AwardWinnerEntry[];
  awards2025_2026: AwardWinnerEntry[];
  overallTop10: AwardWinnerEntry[];
  overallFull: AwardWinnerEntry[];
  velocity: Record<string, { units: number; value: number }>;
}): void {
  AWARDS_2024.splice(0, AWARDS_2024.length, ...live.awards2024);
  AWARDS_2025.splice(0, AWARDS_2025.length, ...live.awards2025);
  AWARDS_2026.splice(0, AWARDS_2026.length, ...live.awards2026);
  AWARDS_2025_2026.splice(0, AWARDS_2025_2026.length, ...live.awards2025_2026);
  LIVE_OVERALL = {
    top10: live.overallTop10,
    full: live.overallFull.length >= 3 ? live.overallFull : live.overallTop10,
  };
  ANNUAL_VELOCITY_DATA.forEach((row) => {
    const v = live.velocity[row.year.slice(0, 4)];
    if (!v) return;
    row.units = v.units;
    row.salesBillionValue = Math.round(v.value / 1e7) / 100;
    row.salesBillionLabel = `EGP ${row.salesBillionValue.toFixed(2)}B`;
  });
}

export function getOverallHallOfFameWinners(
  variant: OverallThirdVariant
): AwardWinnerEntry[] {
  const liveSet = LIVE_OVERALL[variant];
  if (liveSet && liveSet.length >= 3) return liveSet;
  const thirdPlace: AwardWinnerEntry =
    variant === 'full'
      ? {
          rank: 3,
          agency: 'Real Estate World Investment LTD',
          salesEgp: 112_152_620,
          salesLabel: '112,152,620 EGP',
          badgeLabel: 'All-Time #3 Hall of Fame (Full Sheet)',
        }
      : {
          rank: 3,
          agency: 'Re/Max Relax',
          salesEgp: 108_972_101,
          salesLabel: '108,972,101 EGP',
          units: 22,
          unitsLabel: '22 Units',
          badgeLabel: 'All-Time #3 Hall of Fame',
        };

  return [
    {
      rank: 1,
      agency: 'Lukmore Luiza Kraszewska',
      salesEgp: 229_585_825,
      salesLabel: '229,585,825 EGP',
      units: 32,
      unitsLabel: '32 Units',
      badgeLabel: 'Grand Champion · 2024–2026 Overall #1',
    },
    {
      rank: 2,
      agency: 'Hurghadians Properties',
      salesEgp: 170_987_168,
      salesLabel: '170,987,168 EGP',
      units: 26,
      unitsLabel: '26 Units',
      badgeLabel: 'Silver Laureate · 2024–2026 Overall #2',
    },
    thirdPlace,
  ];
}

export const BROKERS_SLIDE_META: Array<{
  index: number;
  id: string;
  shortTitle: string;
  kicker: string;
  isAwardSlide?: boolean;
}> = [
  { index: 0, id: 'welcome', shortTitle: 'Welcome Gala 2026', kicker: 'BROKERS SUMMIT & ANNUAL AWARDS GALA 2026' },
  { index: 1, id: 'selena-bay', shortTitle: 'Selena Bay Legacy', kicker: 'DELIVERED BEACHFRONT LEGACY · HURGHADA' },
  { index: 2, id: 'veranda-ready', shortTitle: 'Veranda Lifestyle', kicker: 'READY SANCTUARY · SAHL HASHEESH' },
  { index: 3, id: 'veranda-75', shortTitle: '75% Built & Drone Cinema', kicker: 'CONSTRUCTION MILESTONE & DRONE CINEMA' },
  { index: 4, id: 'velocity', shortTitle: 'Sales Outperformance', kicker: 'VELOCITY & REVENUE OUTPERFORMANCE' },
  { index: 5, id: 'ecosystem', shortTitle: 'Partner Ecosystem', kicker: 'GLOBAL BROKER ECOSYSTEM IMPACT' },
  { index: 6, id: 'awards-2024', shortTitle: '2024 Top 3 Awards', kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2024', isAwardSlide: true },
  { index: 7, id: 'awards-2025', shortTitle: '2025 Top 3 Awards', kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2025', isAwardSlide: true },
  { index: 8, id: 'awards-2026', shortTitle: '2026 Top 3 Awards', kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2026', isAwardSlide: true },
  { index: 9, id: 'awards-2025-2026', shortTitle: '2025–2026 Top 3 Combined', kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2025 & 2026 COMBINED', isAwardSlide: true },
  { index: 10, id: 'hall-of-fame', shortTitle: 'Grand Hall of Fame', kicker: 'ALL-TIME HALL OF FAME · 2024 – 2026 OVERALL', isAwardSlide: true },
  { index: 11, id: 'closing', shortTitle: 'Final Release & Gala', kicker: 'FINAL RELEASE SPRINT & GALA CELEBRATION' },
];

// ============================================================================
// 1. PROCEDURAL AMBIENT COASTAL-GALA SOUNDTRACK & CEREMONY CHIMES (WEB AUDIO)
// ============================================================================

interface ChordStep {
  bass: number;
  pad: number[];
  arp: number[];
}

const COASTAL_GALA_PROGRESSION: ChordStep[] = [
  // Fmaj9 — Warm Red Sea Horizon
  { bass: 87.31, pad: [174.61, 220.0, 261.63, 329.63, 392.0], arp: [523.25, 659.25, 783.99, 659.25] },
  // Cadd9/E — Sunlit Lagoon
  { bass: 82.41, pad: [164.81, 196.0, 261.63, 293.66, 392.0], arp: [587.33, 659.25, 783.99, 523.25] },
  // Dm11 — Architectural Depth
  { bass: 73.42, pad: [146.83, 220.0, 261.63, 329.63, 349.23], arp: [523.25, 587.33, 698.46, 880.0] },
  // Bbmaj9 — Uplifting Gala Resolve
  { bass: 58.27, pad: [116.54, 174.61, 220.0, 261.63, 349.23], arp: [440.0, 523.25, 698.46, 587.33] },
];

class BrokersEventAudioController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private chimeBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private impulseBuffer: AudioBuffer | null = null;
  private loopTimer: number | null = null;
  private chordIndex = 0;
  private isPlaying = false;
  private userVolume = 0.42;
  private isDucked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx || this.ctx.state === 'closed') {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 20;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.01;
      compressor.release.value = 0.22;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.85;

      const musicBus = ctx.createGain();
      musicBus.gain.value = 0.0001;

      const chimeBus = ctx.createGain();
      chimeBus.gain.value = 0.72;

      const convolver = ctx.createConvolver();
      convolver.buffer = this.buildImpulse(ctx);

      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.46;

      musicBus.connect(compressor);
      musicBus.connect(reverbSend);
      chimeBus.connect(compressor);
      chimeBus.connect(reverbSend);
      reverbSend.connect(convolver);
      convolver.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.masterGain = masterGain;
      this.musicBus = musicBus;
      this.chimeBus = chimeBus;
      this.reverbSend = reverbSend;
    }
    return this.ctx;
  }

  private buildImpulse(ctx: AudioContext): AudioBuffer {
    if (this.impulseBuffer && this.impulseBuffer.sampleRate === ctx.sampleRate) {
      return this.impulseBuffer;
    }
    const seconds = 2.6;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.8) * (i < 512 ? i / 512 : 1);
        const w = Math.random() * 2 - 1;
        lp = lp * 0.75 + w * 0.25;
        ch[i] = lp * env * 0.5;
      }
    }
    this.impulseBuffer = buf;
    return buf;
  }

  private targetMusicGain(): number {
    if (!this.isPlaying) return 0.0001;
    const base = Math.max(0.0001, this.userVolume * 0.42);
    return this.isDucked ? Math.max(0.0001, base * 0.12) : base;
  }

  private applySmoothGain(rampSec = 0.55): void {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const target = this.targetMusicGain();
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(Math.max(0.0001, this.musicBus.gain.value), now);
    this.musicBus.gain.linearRampToValueAtTime(target, now + rampSec);
  }

  private scheduleChordBar(): void {
    if (!this.isPlaying || !this.ctx || !this.musicBus) return;
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const dest = this.musicBus;
    const step = COASTAL_GALA_PROGRESSION[this.chordIndex % COASTAL_GALA_PROGRESSION.length];
    this.chordIndex++;

    const now = ctx.currentTime + 0.05;
    const barDur = 6.4;

    // Warm deep sine bass foundation
    {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(step.bass, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 1.2);
      g.gain.setValueAtTime(0.18, now + barDur - 1.6);
      g.gain.exponentialRampToValueAtTime(0.0001, now + barDur + 0.8);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + barDur + 0.9);
    }

    // Lush analog warm pad voices
    step.pad.forEach((freq, idx) => {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const pan = ctx.createStereoPanner();
      const g = ctx.createGain();

      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(freq, now);
      oscA.detune.setValueAtTime(-5 + idx * 2, now);

      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(freq, now);
      oscB.detune.setValueAtTime(5 - idx * 1.5, now);

      lp.type = 'lowpass';
      lp.Q.setValueAtTime(0.9, now);
      lp.frequency.setValueAtTime(340, now);
      lp.frequency.exponentialRampToValueAtTime(1050, now + barDur * 0.48);
      lp.frequency.exponentialRampToValueAtTime(360, now + barDur + 0.7);

      pan.pan.setValueAtTime(((idx % 5) - 2) * 0.22, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.068, now + 1.5);
      g.gain.setValueAtTime(0.058, now + barDur - 1.4);
      g.gain.exponentialRampToValueAtTime(0.0001, now + barDur + 0.8);

      oscA.connect(lp);
      oscB.connect(lp);
      lp.connect(pan);
      pan.connect(g);
      g.connect(dest);

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + barDur + 0.9);
      oscB.stop(now + barDur + 0.9);
    });

    // Gentle sunlit felt-piano / harp droplets across the 6.4s bar
    step.arp.forEach((freq, i) => {
      const noteStart = now + 0.65 + i * 1.38;
      const noteDur = 2.4;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const harmGain = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      const pan = ctx.createStereoPanner();
      const env = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, noteStart);

      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 2, noteStart);
      harmGain.gain.setValueAtTime(0.04, noteStart);
      harmGain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.5);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2200, noteStart);
      lp.frequency.exponentialRampToValueAtTime(520, noteStart + noteDur);

      pan.pan.setValueAtTime((i % 2 === 0 ? -1 : 1) * 0.28, noteStart);

      env.gain.setValueAtTime(0.0001, noteStart);
      env.gain.linearRampToValueAtTime(0.095, noteStart + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, noteStart + noteDur);

      osc.connect(lp);
      harmonic.connect(harmGain);
      harmGain.connect(lp);
      lp.connect(pan);
      pan.connect(env);
      env.connect(dest);

      osc.start(noteStart);
      harmonic.start(noteStart);
      osc.stop(noteStart + noteDur + 0.05);
      harmonic.stop(noteStart + noteDur + 0.05);
    });
  }

  public async start(volume?: number): Promise<boolean> {
    if (typeof volume === 'number') {
      this.userVolume = Math.max(0, Math.min(1, volume));
    }
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }

    this.isPlaying = true;
    this.applySmoothGain(0.8);
    this.scheduleChordBar();
    this.loopTimer = window.setInterval(() => {
      this.scheduleChordBar();
    }, 6200);
    return true;
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.applySmoothGain(0.35);
  }

  public setVolume(vol: number): void {
    this.userVolume = Math.max(0, Math.min(1, vol));
    this.applySmoothGain(0.2);
  }

  public setDucked(ducked: boolean): void {
    if (this.isDucked === ducked) return;
    this.isDucked = ducked;
    this.applySmoothGain(ducked ? 0.4 : 0.85);
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public getIsDucked(): boolean {
    return this.isDucked;
  }

  /**
   * Plays a prestigious ceremony chime for 3rd, 2nd, or 1st place spotlight reveals.
   */
  public async playAwardChime(tier: 3 | 2 | 1 | 'all'): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx || !this.chimeBus) return;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }

    const dest = this.chimeBus;
    const t0 = ctx.currentTime + 0.02;

    const notes =
      tier === 3
        ? [293.66, 440.0, 587.33] // Noble Bronze fifth (D4 A4 D5)
        : tier === 2
        ? [329.63, 493.88, 659.25, 783.99] // Shimmering Silver Em9/Cmaj7 lift
        : [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5]; // Grand Championship Gold fanfare arpeggio!

    const spacing = tier === 1 || tier === 'all' ? 0.055 : 0.065;
    const dur = tier === 1 || tier === 'all' ? 2.6 : 1.75;

    notes.forEach((freq, idx) => {
      const start = t0 + idx * spacing;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const pan = ctx.createStereoPanner();
      const env = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, start);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, start);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.08, start);
      g2.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3400, start);
      lp.frequency.exponentialRampToValueAtTime(680, start + dur);

      pan.pan.setValueAtTime(((idx % 3) - 1) * 0.22, start);

      const peak = tier === 1 || tier === 'all' ? 0.14 : 0.11;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peak, start + 0.018);
      env.gain.exponentialRampToValueAtTime(peak * 0.35, start + 0.32);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc1.connect(lp);
      osc2.connect(g2);
      g2.connect(lp);
      lp.connect(pan);
      pan.connect(env);
      env.connect(dest);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + dur + 0.06);
      osc2.stop(start + dur + 0.06);
    });
  }
}

export const brokersEventAudio = new BrokersEventAudioController();

// ============================================================================
// 2. ASSET LOADING & COVER-CROPPING HELPERS FOR PDF & PPTX EXPORTERS
// ============================================================================

interface LoadedRasterAsset {
  dataUrl: string;
  bytes: Uint8Array;
  ext: 'png' | 'jpg';
  width: number;
  height: number;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const bin = window.atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Loads a PNG logo preserving full alpha transparency and natural aspect ratio.
 */
async function loadLogoAsset(src: string, maxWidth = 900): Promise<LoadedRasterAsset | null> {
  const img = await loadImageElement(src);
  if (!img) return null;
  try {
    const natW = img.naturalWidth || 600;
    const natH = img.naturalHeight || 200;
    const scale = Math.min(1, maxWidth / natW);
    const width = Math.max(1, Math.round(natW * scale));
    const height = Math.max(1, Math.round(natH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/png');
    return {
      dataUrl,
      bytes: dataUrlToBytes(dataUrl),
      ext: 'png',
      width,
      height,
    };
  } catch {
    return null;
  }
}

/**
 * Loads a photo and center-crops it (`object-fit: cover`) to the exact target aspect ratio
 * so neither jsPDF nor PowerPoint/Keynote ever stretches or distorts a photograph.
 */
async function loadCroppedPhotoAsset(
  src: string,
  targetWidthPx: number,
  targetHeightPx: number,
  quality = 0.88,
  darkenOverlayAlpha = 0
): Promise<LoadedRasterAsset | null> {
  const img = await loadImageElement(src);
  if (!img) return null;
  try {
    const natW = img.naturalWidth || targetWidthPx;
    const natH = img.naturalHeight || targetHeightPx;
    const srcRatio = natW / natH;
    const dstRatio = targetWidthPx / targetHeightPx;

    let sx = 0;
    let sy = 0;
    let sw = natW;
    let sh = natH;

    if (srcRatio > dstRatio) {
      sw = natH * dstRatio;
      sx = (natW - sw) / 2;
    } else {
      sh = natW / dstRatio;
      sy = (natH - sh) / 2;
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidthPx;
    canvas.height = targetHeightPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidthPx, targetHeightPx);
    if (darkenOverlayAlpha > 0) {
      ctx.fillStyle = `rgba(12, 23, 48, ${darkenOverlayAlpha})`;
      ctx.fillRect(0, 0, targetWidthPx, targetHeightPx);
    }

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    return {
      dataUrl,
      bytes: dataUrlToBytes(dataUrl),
      ext: 'jpg',
      width: targetWidthPx,
      height: targetHeightPx,
    };
  } catch {
    return null;
  }
}

export function triggerFileBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
}

export function downloadDroneVideoFile(which: 'promo2026' | 'progress75'): void {
  const meta = BROKERS_EVENT_ASSETS.videos[which];
  const a = document.createElement('a');
  a.href = meta.src;
  a.download = meta.downloadName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// ============================================================================
// 3. SHAREABLE WIDESCREEN 16:9 PDF GENERATOR (297mm x 167.06mm)
// ============================================================================

const PDF_W = 297;
const PDF_H = 167.0625;
const PDF_MARGIN = 14;

function drawPdfSlideChrome(
  doc: jsPDF,
  opts: {
    dark: boolean;
    slideNum: number;
    kicker: string;
    title: string;
    subtitle?: string;
    logoColor: LoadedRasterAsset | null;
    logoWhite: LoadedRasterAsset | null;
    rightBadge?: string;
  }
): number {
  const { dark, slideNum, kicker, title, subtitle, logoColor, logoWhite, rightBadge } = opts;

  if (dark) {
    doc.setFillColor(19, 35, 71);
    doc.rect(0, 0, PDF_W, PDF_H, 'F');
    // Subtle top gold accent rule
    doc.setFillColor(200, 162, 74);
    doc.rect(0, 0, PDF_W, 1.3, 'F');
  } else {
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, PDF_W, PDF_H, 'F');
    doc.setFillColor(35, 61, 114);
    doc.rect(0, 0, PDF_W, 1.3, 'F');
  }

  // Brand Logo (uniform top-left anchor)
  const logo = dark ? logoWhite || logoColor : logoColor;
  const logoTopY = 8.5;
  const logoH = 8.2;
  if (logo) {
    const logoW = logoH * (logo.width / logo.height);
    doc.addImage(logo.dataUrl, 'PNG', PDF_MARGIN, logoTopY, logoW, logoH);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    if (dark) doc.setTextColor(255, 255, 255);
    else doc.setTextColor(35, 61, 114);
    doc.text('SELENA DEVELOPMENT', PDF_MARGIN, logoTopY + 5.8);
  }

  // Right slide badge
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  if (dark) doc.setTextColor(200, 162, 74);
  else doc.setTextColor(25, 157, 189);
  const badgeTxt = rightBadge || `BROKERS SUMMIT & GALA 2026  |  ${String(slideNum).padStart(2, '0')} / 12`;
  doc.text(badgeTxt, PDF_W - PDF_MARGIN, logoTopY + 5.2, { align: 'right' });

  // Uniform spacing between logo and kicker/title
  const kickerY = 24.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  if (dark) doc.setTextColor(56, 182, 211);
  else doc.setTextColor(25, 157, 189);
  doc.text(kicker.toUpperCase(), PDF_MARGIN, kickerY);

  const titleY = 32.8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19.5);
  if (dark) doc.setTextColor(255, 255, 255);
  else doc.setTextColor(19, 35, 71);
  doc.text(title, PDF_MARGIN, titleY);

  let contentStartY = 38.5;
  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.8);
    if (dark) doc.setTextColor(203, 213, 225);
    else doc.setTextColor(100, 116, 139);
    doc.text(subtitle, PDF_MARGIN, 39.2);
    contentStartY = 44.5;
  }

  // Official Footer Line
  const footLineY = PDF_H - 8.2;
  if (dark) doc.setDrawColor(56, 82, 138);
  else doc.setDrawColor(35, 61, 114);
  doc.setLineWidth(0.32);
  doc.line(0, footLineY, PDF_W - 64, footLineY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  if (dark) doc.setTextColor(148, 163, 184);
  else doc.setTextColor(100, 116, 139);
  doc.text('www.selena-development.com', PDF_W - PDF_MARGIN, footLineY + 0.9, { align: 'right' });

  return contentStartY;
}

function drawPdfAwardSlide(
  doc: jsPDF,
  opts: {
    slideNum: number;
    kicker: string;
    title: string;
    subtitle: string;
    winners: AwardWinnerEntry[];
    isGrandHall?: boolean;
    logoColor: LoadedRasterAsset | null;
    logoWhite: LoadedRasterAsset | null;
  }
): void {
  const startY = drawPdfSlideChrome(doc, {
    dark: true,
    slideNum: opts.slideNum,
    kicker: opts.kicker,
    title: opts.title,
    subtitle: opts.subtitle,
    logoColor: opts.logoColor,
    logoWhite: opts.logoWhite,
  });

  // Podium layout: #2 on Left, #1 Elevated Center, #3 on Right
  const byRank = {
    1: opts.winners.find((w) => w.rank === 1)!,
    2: opts.winners.find((w) => w.rank === 2)!,
    3: opts.winners.find((w) => w.rank === 3)!,
  };

  const gap = 7;
  const totalW = PDF_W - PDF_MARGIN * 2;
  const sideW = (totalW - gap * 2) * 0.31;
  const centerW = totalW - sideW * 2 - gap * 2;

  const cards: Array<{
    entry: AwardWinnerEntry;
    x: number;
    y: number;
    w: number;
    h: number;
    accent: [number, number, number];
    rankTag: string;
  }> = [
    {
      entry: byRank[2],
      x: PDF_MARGIN,
      y: startY + 11,
      w: sideW,
      h: 95,
      accent: [148, 163, 184],
      rankTag: '#2 RUNNER-UP',
    },
    {
      entry: byRank[1],
      x: PDF_MARGIN + sideW + gap,
      y: startY + 3,
      w: centerW,
      h: 103,
      accent: [200, 162, 74],
      rankTag: opts.isGrandHall ? '#1 ALL-TIME CHAMPION' : '#1 CHAMPION BROKER',
    },
    {
      entry: byRank[3],
      x: PDF_MARGIN + sideW + centerW + gap * 2,
      y: startY + 15,
      w: sideW,
      h: 91,
      accent: [184, 115, 51],
      rankTag: '#3 THIRD PLACE',
    },
  ];

  cards.forEach(({ entry, x, y, w, h, accent, rankTag }) => {
    const isFirst = entry.rank === 1;
    doc.setFillColor(isFirst ? 28 : 23, isFirst ? 48 : 40, isFirst ? 92 : 79);
    doc.setDrawColor(accent[0], accent[1], accent[2]);
    doc.setLineWidth(isFirst ? 0.85 : 0.45);
    doc.roundedRect(x, y, w, h, 3.2, 3.2, 'FD');

    // Top accent strip
    doc.setFillColor(accent[0], accent[1], accent[2]);
    doc.roundedRect(x, y, w, 3.2, 1.5, 1.5, 'F');

    // Rank pill
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(accent[0], accent[1], accent[2]);
    doc.text(rankTag, x + w / 2, y + 13, { align: 'center' });

    // Big medal circle
    doc.setFillColor(accent[0], accent[1], accent[2]);
    doc.circle(x + w / 2, y + 26.5, isFirst ? 8.2 : 6.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isFirst ? 15 : 12.5);
    doc.setTextColor(12, 23, 48);
    doc.text(`#${entry.rank}`, x + w / 2, y + (isFirst ? 28.5 : 28.2), { align: 'center' });

    // Agency Name (wrapped nicely)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isFirst ? 14.5 : 12.2);
    doc.setTextColor(255, 255, 255);
    const agencyLines = doc.splitTextToSize(entry.agency, w - 12);
    doc.text(agencyLines, x + w / 2, y + 44, { align: 'center' });

    // Verified Sales Box
    const boxY = y + h - 33;
    doc.setFillColor(14, 26, 54);
    doc.roundedRect(x + 6, boxY, w - 12, 25, 2.2, 2.2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(148, 163, 184);
    doc.text('VERIFIED CONTRACTED SALES', x + w / 2, boxY + 6.5, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isFirst ? 13.8 : 11.8);
    doc.setTextColor(accent[0], accent[1], accent[2]);
    doc.text(entry.salesLabel, x + w / 2, boxY + 15.2, { align: 'center' });

    if (entry.unitsLabel) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(56, 182, 211);
      doc.text(entry.unitsLabel, x + w / 2, boxY + 21.8, { align: 'center' });
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(56, 182, 211);
      doc.text('2026 YTD Verified Production', x + w / 2, boxY + 21.8, { align: 'center' });
    }
  });
}

export async function generateBrokersEventPdfBlob(
  overallThirdVariant: OverallThirdVariant = 'top10',
  onProgress?: (label: string) => void
): Promise<{ blob: Blob; filename: string }> {
  onProgress?.('Loading high-resolution brand emblems & coastal photography...');

  const [
    logoColor,
    logoWhite,
    sbLogoWhite,
    sbLogoColor,
    verandaLogo,
    coverAerial,
    closingSea,
    sb1,
    sb2,
    sb3,
    sb4,
    vArrival,
    vPool,
    vArch,
    vSea,
    drone25,
    drone26A,
    drone26B,
  ] = await Promise.all([
    loadLogoAsset(BROKERS_EVENT_ASSETS.selenaLogoColor, 900),
    loadLogoAsset(BROKERS_EVENT_ASSETS.selenaLogoWhite, 900),
    loadLogoAsset(BROKERS_EVENT_ASSETS.selenaBayLogoWhite, 700),
    loadLogoAsset(BROKERS_EVENT_ASSETS.selenaBayLogoColor, 700),
    loadLogoAsset(BROKERS_EVENT_ASSETS.verandaLogo, 700),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaCoverAerial, 1600, 900, 0.86, 0.66),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaClosingSea, 1600, 900, 0.86, 0.68),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.selenaBayPhotos[0], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.selenaBayPhotos[1], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.selenaBayPhotos[2], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.selenaBayPhotos[3], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaPhotos[0], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaPhotos[1], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaPhotos[2], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaPhotos[3], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.droneAerials[0].src, 800, 450, 0.86),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.droneAerials[1].src, 1280, 720, 0.9),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.droneAerials[2].src, 800, 450, 0.86),
  ]);

  onProgress?.('Rendering 11 widescreen 16:9 presentation slides...');

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [PDF_W, PDF_H],
    compress: true,
  });

  // -------------------------------------------------------------------------
  // SLIDE 1 — GRAND WELCOME COVER
  // -------------------------------------------------------------------------
  doc.setFillColor(12, 23, 48);
  doc.rect(0, 0, PDF_W, PDF_H, 'F');
  if (coverAerial) {
    doc.addImage(coverAerial.dataUrl, 'JPEG', 0, 0, PDF_W, PDF_H);
  }
  doc.setDrawColor(200, 162, 74);
  doc.setLineWidth(0.5);
  doc.roundedRect(9, 9, PDF_W - 18, PDF_H - 18, 3, 3, 'S');

  // Emblem bar
  let logoCursorX = 20;
  if (logoWhite) {
    const w = 10.5 * (logoWhite.width / logoWhite.height);
    doc.addImage(logoWhite.dataUrl, 'PNG', logoCursorX, 18, w, 10.5);
    logoCursorX += w + 10;
  }
  if (sbLogoWhite) {
    const w = 10.5 * (sbLogoWhite.width / sbLogoWhite.height);
    doc.addImage(sbLogoWhite.dataUrl, 'PNG', logoCursorX, 18, w, 10.5);
    logoCursorX += w + 10;
  }
  if (verandaLogo) {
    doc.setFillColor(255, 255, 255);
    const w = 9.5 * (verandaLogo.width / verandaLogo.height);
    doc.roundedRect(logoCursorX - 2.5, 17, w + 5, 12.2, 2, 2, 'F');
    doc.addImage(verandaLogo.dataUrl, 'PNG', logoCursorX, 18.2, w, 9.5);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(200, 162, 74);
  doc.text('SATURDAY BROKERS SUMMIT & ANNUAL AWARDS GALA  ·  2026', 20, 52);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(255, 255, 255);
  doc.text('Celebrating Shared Milestones', 20, 67);
  doc.text('Across the Red Sea Coast', 20, 79.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(226, 232, 240);
  doc.text(
    'Selena Bay Hurghada  ·  Veranda Sahl Hasheesh  ·  Honoring Our Top Performing Broker Partners (2024 – 2026)',
    20,
    92
  );

  // 4 Hero Cover Metrics
  const coverPills = [
    { k: 'RED SEA LEGACY', v: 'Selena Bay + Veranda', s: 'Delivered & Expanding' },
    { k: 'CONSTRUCTION', v: '75% Completed', s: 'Veranda Sahl Hasheesh' },
    { k: 'SALES REACHED', v: 'EGP 3.74 Billion', s: '574 Active Units Sold' },
    { k: 'VELOCITY', v: '1 Year Ahead', s: 'EGP 4.00B+ Closing Target' },
  ];
  const pillW = (PDF_W - 40 - 18) / 4;
  coverPills.forEach((p, idx) => {
    const px = 20 + idx * (pillW + 6);
    const py = 114;
    doc.setFillColor(19, 35, 71);
    doc.setDrawColor(56, 182, 211);
    doc.setLineWidth(0.35);
    doc.roundedRect(px, py, pillW, 30, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(56, 182, 211);
    doc.text(p.k, px + 5, py + 7.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(255, 255, 255);
    doc.text(p.v, px + 5, py + 17.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(200, 162, 74);
    doc.text(p.s, px + 5, py + 24.8);
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(203, 213, 225);
  doc.text('www.selena-development.com', PDF_W - 20, PDF_H - 13, { align: 'right' });

  // -------------------------------------------------------------------------
  // SLIDE 2 — SELENA BAY, HURGHADA (DELIVERED BEACHFRONT LEGACY)
  // -------------------------------------------------------------------------
  doc.addPage([PDF_W, PDF_H], 'landscape');
  const s2Y = drawPdfSlideChrome(doc, {
    dark: false,
    slideNum: 2,
    kicker: 'PROVEN RED SEA TRACK RECORD · HURGHADA',
    title: 'Selena Bay — Delivered Beachfront Living',
    subtitle: 'Turnkey Red Sea beachfront residences setting our benchmark for coastal delivery & lasting value.',
    logoColor,
    logoWhite,
  });

  if (sbLogoColor) {
    const w = 9 * (sbLogoColor.width / sbLogoColor.height);
    doc.addImage(sbLogoColor.dataUrl, 'PNG', PDF_W - PDF_MARGIN - w, 20, w, 9);
  }

  // Left narrative cards
  const s2Highlights = [
    { t: '100% Delivered & Living Community', d: 'Handed-over beachfront villas, chalets & apartments enjoying full resort operations.' },
    { t: 'Direct Private Red Sea Beachfront', d: 'Uninterrupted sea panoramas, private sandy beach club, and curated coastal dining.' },
    { t: 'Resort-Scale Pools & Lush Grounds', d: 'Multiple cascading swimming pools, manicured palm promenades & family amenities.' },
    { t: 'Proven Capital & Rental Trust', d: 'Established international homeowner base anchoring broker confidence across Europe & MENA.' },
  ];
  s2Highlights.forEach((h, i) => {
    const cy = s2Y + 3 + i * 26.2;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.roundedRect(PDF_MARGIN, cy, 108, 23, 2.2, 2.2, 'FD');
    doc.setFillColor(25, 157, 189);
    doc.rect(PDF_MARGIN, cy, 2.2, 23, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.8);
    doc.setTextColor(19, 35, 71);
    doc.text(h.t, PDF_MARGIN + 6, cy + 8.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.1);
    doc.setTextColor(100, 116, 139);
    const lines = doc.splitTextToSize(h.d, 98);
    doc.text(lines, PDF_MARGIN + 6, cy + 14.2);
  });

  // Right 2x2 photo grid
  const gridX = PDF_MARGIN + 114;
  const cellW = (PDF_W - PDF_MARGIN - gridX - 4) / 2;
  const cellH = 49.5;
  [sb1, sb2, sb3, sb4].forEach((img, idx) => {
    const gx = gridX + (idx % 2) * (cellW + 4);
    const gy = s2Y + 3 + Math.floor(idx / 2) * (cellH + 4);
    doc.setFillColor(226, 232, 240);
    doc.roundedRect(gx, gy, cellW, cellH, 2, 2, 'F');
    if (img) {
      doc.addImage(img.dataUrl, 'JPEG', gx, gy, cellW, cellH);
    }
  });

  // -------------------------------------------------------------------------
  // SLIDE 3 — VERANDA SAHL HASHEESH (READY SANCTUARY & COASTAL LIFESTYLE)
  // -------------------------------------------------------------------------
  doc.addPage([PDF_W, PDF_H], 'landscape');
  const s3Y = drawPdfSlideChrome(doc, {
    dark: false,
    slideNum: 3,
    kicker: 'SAHL HASHEESH · DELIVERED PHASES & RESORT LIFESTYLE',
    title: 'Veranda Sahl Hasheesh — Ready Coastal Sanctuary',
    subtitle: 'Intimate English-Mediterranean architecture, lagoon pools, lush gardens & vibrant operational phases.',
    logoColor,
    logoWhite,
  });

  if (verandaLogo) {
    const w = 9 * (verandaLogo.width / verandaLogo.height);
    doc.addImage(verandaLogo.dataUrl, 'PNG', PDF_W - PDF_MARGIN - w, 20, w, 9);
  }

  // Left 2x2 photo grid
  const s3CellW = 76;
  const s3CellH = 49.5;
  [vArrival, vPool, vArch, vSea].forEach((img, idx) => {
    const gx = PDF_MARGIN + (idx % 2) * (s3CellW + 4);
    const gy = s3Y + 3 + Math.floor(idx / 2) * (s3CellH + 4);
    doc.setFillColor(226, 232, 240);
    doc.roundedRect(gx, gy, s3CellW, s3CellH, 2, 2, 'F');
    if (img) {
      doc.addImage(img.dataUrl, 'JPEG', gx, gy, s3CellW, s3CellH);
    }
  });

  // Right lifestyle pillars
  const s3RightX = PDF_MARGIN + s3CellW * 2 + 10;
  const s3RightW = PDF_W - PDF_MARGIN - s3RightX;
  const s3Items = [
    { t: 'Signature Arrival & Clocktower Plaza', d: 'Iconic architectural landmark welcoming homeowners & guests into Sahl Hasheesh.' },
    { t: 'Delivered Courts & Lagoon Pools', d: 'Operational phases surrounded by interconnected swimming lagoons & sun decks.' },
    { t: 'Clubhouse, Spa, Gym & Beach Access', d: 'Boutique hospitality services, sports facilities, and curated Red Sea beach lifestyle.' },
    { t: 'Low-Density Botanical Masterplan', d: 'Over 80% open landscaped gardens, shaded pathways, and elevated sea-breeze terraces.' },
  ];
  s3Items.forEach((h, i) => {
    const cy = s3Y + 3 + i * 26.2;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.roundedRect(s3RightX, cy, s3RightW, 23, 2.2, 2.2, 'FD');
    doc.setFillColor(200, 162, 74);
    doc.rect(s3RightX, cy, 2.2, 23, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(19, 35, 71);
    doc.text(h.t, s3RightX + 5.5, cy + 8.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(doc.splitTextToSize(h.d, s3RightW - 10), s3RightX + 5.5, cy + 14.2);
  });

  // -------------------------------------------------------------------------
  // SLIDE 4 — VERANDA CONSTRUCTION PROGRESS: 75% MILESTONE & DRONE CINEMA
  // -------------------------------------------------------------------------
  doc.addPage([PDF_W, PDF_H], 'landscape');
  const s4Y = drawPdfSlideChrome(doc, {
    dark: true,
    slideNum: 4,
    kicker: 'ON-GROUND ENGINEERING MOMENTUM · NOVEMBER 2026',
    title: 'Veranda Construction Progress: 75% Milestone Reached',
    subtitle: 'Rapid site execution captured across our 2025 -> 2026 drone aerials & live HD construction reels.',
    logoColor,
    logoWhite,
  });

  // Left Card: 75% Milestone Gauge + Court Progress Bars
  doc.setFillColor(25, 45, 86);
  doc.setDrawColor(56, 182, 211);
  doc.setLineWidth(0.4);
  doc.roundedRect(PDF_MARGIN, s4Y + 3, 112, 103, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(56, 182, 211);
  doc.text('OVERALL RESORT CONSTRUCTION COMPLETION', PDF_MARGIN + 7, s4Y + 12);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(34);
  doc.setTextColor(200, 162, 74);
  doc.text('75%', PDF_MARGIN + 7, s4Y + 28);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text('Milestone Achieved', PDF_MARGIN + 40, s4Y + 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(203, 213, 225);
  doc.text('Final 25% sprint underway toward full completion', PDF_MARGIN + 40, s4Y + 28);

  // Full width 75% bar
  doc.setFillColor(12, 23, 48);
  doc.roundedRect(PDF_MARGIN + 7, s4Y + 33.5, 98, 5.2, 2.2, 2.2, 'F');
  doc.setFillColor(25, 157, 189);
  doc.roundedRect(PDF_MARGIN + 7, s4Y + 33.5, 98 * 0.75, 5.2, 2.2, 2.2, 'F');

  const courtBars = [
    { label: 'Delivered & Operational Living Phases', pct: 100, color: [16, 185, 129] as [number, number, number] },
    { label: 'Active Courts — Facades, MEP & Finishes', pct: 82, color: [56, 182, 211] as [number, number, number] },
    { label: 'Expansion Courts — Structure & Lagoon Works', pct: 65, color: [200, 162, 74] as [number, number, number] },
  ];
  courtBars.forEach((cb, i) => {
    const by = s4Y + 47 + i * 18.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(241, 245, 249);
    doc.text(cb.label, PDF_MARGIN + 7, by);
    doc.setTextColor(cb.color[0], cb.color[1], cb.color[2]);
    doc.text(`${cb.pct}%`, PDF_MARGIN + 105, by, { align: 'right' });

    doc.setFillColor(12, 23, 48);
    doc.roundedRect(PDF_MARGIN + 7, by + 2.5, 98, 4, 1.8, 1.8, 'F');
    doc.setFillColor(cb.color[0], cb.color[1], cb.color[2]);
    doc.roundedRect(PDF_MARGIN + 7, by + 2.5, (98 * cb.pct) / 100, 4, 1.8, 1.8, 'F');
  });

  // Right: High-Res Aerial Poster Frame for Drone Cinema + 2025->2026 Thumbnails
  const cinemaX = PDF_MARGIN + 118;
  const cinemaW = PDF_W - PDF_MARGIN - cinemaX;
  if (drone26A) {
    doc.addImage(drone26A.dataUrl, 'JPEG', cinemaX, s4Y + 3, cinemaW, 72);
  }
  doc.setDrawColor(200, 162, 74);
  doc.setLineWidth(0.5);
  doc.rect(cinemaX, s4Y + 3, cinemaW, 72, 'S');

  // Cinema badge overlay
  doc.setFillColor(12, 23, 48);
  doc.roundedRect(cinemaX + 4, s4Y + 7, 90, 9, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(200, 162, 74);
  doc.text('HD DRONE CINEMA  ·  NOV 2026 AERIAL & PROGRESS REELS', cinemaX + 8, s4Y + 12.8);

  const subW = (cinemaW - 4) / 2;
  if (drone25) doc.addImage(drone25.dataUrl, 'JPEG', cinemaX, s4Y + 78, subW, 28);
  if (drone26B) doc.addImage(drone26B.dataUrl, 'JPEG', cinemaX + subW + 4, s4Y + 78, subW, 28);
  doc.setFillColor(12, 23, 48);
  doc.roundedRect(cinemaX + 2.5, s4Y + 80.5, 36, 6.2, 1.4, 1.4, 'F');
  doc.roundedRect(cinemaX + subW + 6.5, s4Y + 80.5, 42, 6.2, 1.4, 1.4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(255, 255, 255);
  doc.text('2025 AERIAL BASELINE', cinemaX + 5, s4Y + 84.8);
  doc.text('2026 ACTIVE COURTS AERIAL', cinemaX + subW + 9, s4Y + 84.8);

  // -------------------------------------------------------------------------
  // SLIDE 5 — VELOCITY & REVENUE OUTPERFORMANCE
  // -------------------------------------------------------------------------
  doc.addPage([PDF_W, PDF_H], 'landscape');
  const s5Y = drawPdfSlideChrome(doc, {
    dark: false,
    slideNum: 5,
    kicker: 'RECORD SALES VELOCITY & CAPITAL APPRECIATION',
    title: 'Sold 1 Full Year Ahead  ·  +EGP 1.50B+ Above Forecast',
    subtitle: 'Actual contracted sales reached EGP 3,737,319,526 across 574 active units — tracking past EGP 4.00 Billion+.',
    logoColor,
    logoWhite,
  });

  // Top 3 KPI cards
  const s5Kpis = [
    { k: 'TIMELINE OUTPERFORMANCE', v: '3 Years vs. 4 Years', s: 'Selling Out 1 Full Year Ahead of Schedule', c: [25, 157, 189] as [number, number, number] },
    { k: 'REVENUE OUTPERFORMANCE', v: 'EGP 4.00B+ vs. 2.50B', s: '+EGP 1.50 Billion+ Above Original Forecast (+60%+)', c: [200, 162, 74] as [number, number, number] },
    { k: 'ACTUAL SALES REACHED TO DATE', v: 'EGP 3,737,319,526', s: 'EGP 3.74B Contracted Across 574 Active Units', c: [35, 61, 114] as [number, number, number] },
  ];
  const kpiW = (PDF_W - PDF_MARGIN * 2 - 10) / 3;
  s5Kpis.forEach((k, idx) => {
    const kx = PDF_MARGIN + idx * (kpiW + 5);
    const ky = s5Y + 2;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.roundedRect(kx, ky, kpiW, 27, 2.5, 2.5, 'FD');
    doc.setFillColor(k.c[0], k.c[1], k.c[2]);
    doc.rect(kx, ky, kpiW, 2.2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(k.c[0], k.c[1], k.c[2]);
    doc.text(k.k, kx + 5, ky + 8.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(19, 35, 71);
    doc.text(k.v, kx + 5, ky + 17.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(100, 116, 139);
    doc.text(k.s, kx + 5, ky + 23.8);
  });

  // Left Bottom: Comparison Bar Chart (2.50B -> 3.74B -> 4.00B+)
  const chartY = s5Y + 33;
  const chartW = 156;
  const chartH = 73;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(PDF_MARGIN, chartY, chartW, chartH, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(19, 35, 71);
  doc.text('Project Revenue Trajectory Comparison (EGP Billions)', PDF_MARGIN + 6, chartY + 9);

  const compBars = [
    { label: 'Original Project Forecast (4-Yr Plan)', val: 'EGP 2.50B', ratio: 2.5 / 4.2, color: [148, 163, 184] as [number, number, number] },
    { label: 'Actual Sales Reached to Date (574 Units)', val: 'EGP 3.74B', ratio: 3.74 / 4.2, color: [25, 157, 189] as [number, number, number] },
    { label: 'Closing Forecast (+EGP 1.50B+ Gain)', val: 'EGP 4.00B+', ratio: 4.05 / 4.2, color: [200, 162, 74] as [number, number, number] },
  ];
  compBars.forEach((b, i) => {
    const by = chartY + 18 + i * 18.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    doc.text(b.label, PDF_MARGIN + 6, by);
    doc.setTextColor(19, 35, 71);
    doc.text(b.val, PDF_MARGIN + chartW - 6, by, { align: 'right' });

    doc.setFillColor(241, 245, 249);
    doc.roundedRect(PDF_MARGIN + 6, by + 2.5, chartW - 12, 7, 2, 2, 'F');
    doc.setFillColor(b.color[0], b.color[1], b.color[2]);
    doc.roundedRect(PDF_MARGIN + 6, by + 2.5, (chartW - 12) * b.ratio, 7, 2, 2, 'F');
  });

  // Right Bottom: Annual Breakdown (2024, 2025, 2026 YTD)
  const annX = PDF_MARGIN + chartW + 5;
  const annW = PDF_W - PDF_MARGIN - annX;
  doc.setFillColor(19, 35, 71);
  doc.roundedRect(annX, chartY, annW, chartH, 2.5, 2.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(200, 162, 74);
  doc.text('Annual Contracted Momentum', annX + 6, chartY + 9);

  ANNUAL_VELOCITY_DATA.forEach((row, i) => {
    const ry = chartY + 15 + i * 18.5;
    doc.setFillColor(29, 51, 98);
    doc.roundedRect(annX + 6, ry, annW - 12, 15.2, 2, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(56, 182, 211);
    doc.text(row.year, annX + 10, ry + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`${row.salesBillionLabel}  ·  ${row.units} Units`, annX + annW - 10, ry + 6.5, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(203, 213, 225);
    doc.text(row.note, annX + 10, ry + 12.2);
  });

  // -------------------------------------------------------------------------
  // SLIDE 6 — BROKER PARTNER ECOSYSTEM IMPACT
  // -------------------------------------------------------------------------
  doc.addPage([PDF_W, PDF_H], 'landscape');
  const s6Y = drawPdfSlideChrome(doc, {
    dark: false,
    slideNum: 6,
    kicker: 'POWERED BY TRUSTED PARTNERSHIPS',
    title: 'Broker Partner Ecosystem Impact',
    subtitle: '57+ active partner agencies connecting buyers across 25+ nationalities to Red Sea coastal living.',
    logoColor,
    logoWhite,
  });

  const ecoStats = [
    { v: '57+', l: 'Active Partner Agencies (2026)', s: 'Premier Red Sea, Cairo & international brokerages' },
    { v: '25+', l: 'Buyer Nationalities', s: 'Strong European, UK, Gulf & Egyptian homeowner mix' },
    { v: '574', l: 'Active Units Contracted', s: 'Verified multi-year sales momentum at Veranda' },
    { v: 'SOS Live', l: 'Instant Digital Enablement', s: 'Live unit availability, CIB FX rates & branded proposals' },
  ];
  const ecoW = (PDF_W - PDF_MARGIN * 2 - 12) / 4;
  ecoStats.forEach((st, idx) => {
    const ex = PDF_MARGIN + idx * (ecoW + 4);
    doc.setFillColor(19, 35, 71);
    doc.roundedRect(ex, s6Y + 2, ecoW, 34, 2.5, 2.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(200, 162, 74);
    doc.text(st.v, ex + 6, s6Y + 15.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(255, 255, 255);
    doc.text(st.l, ex + 6, s6Y + 23.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(203, 213, 225);
    doc.text(doc.splitTextToSize(st.s, ecoW - 12), ex + 6, s6Y + 29.2);
  });

  const pillars = [
    { t: '1. Tangible On-Ground Delivery', d: 'Ready beachfront living at Selena Bay plus 75% construction completion at Veranda gives clients undeniable physical proof on every site tour.' },
    { t: '2. Proven Buyer Capital Growth', d: 'Outperforming from EGP 2.50B to EGP 4.00B+ rewarded early and mid-phase buyers with consistent value appreciation across every court.' },
    { t: '3. Seamless Multi-Currency Closing', d: 'International-friendly contracts, live CIB foreign-exchange transparency, and tailored installment structures accelerate client sign-off.' },
    { t: '4. Dedicated Broker Partnership & SOS Tools', d: 'Transparent lead protection, instant bilingual unit proposals, HD drone media kits, and reliable commission settlement.' },
  ];
  const pilW = (PDF_W - PDF_MARGIN * 2 - 6) / 2;
  pillars.forEach((p, idx) => {
    const px = PDF_MARGIN + (idx % 2) * (pilW + 6);
    const py = s6Y + 42 + Math.floor(idx / 2) * 32;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(px, py, pilW, 28, 2.5, 2.5, 'FD');
    doc.setFillColor(25, 157, 189);
    doc.rect(px, py, 2.5, 28, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(19, 35, 71);
    doc.text(p.t, px + 7, py + 9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.1);
    doc.setTextColor(100, 116, 139);
    doc.text(doc.splitTextToSize(p.d, pilW - 13), px + 7, py + 15.5);
  });

  // -------------------------------------------------------------------------
  // SLIDES 7, 8, 9, 10 — BROKER AWARDS PODIUMS
  // -------------------------------------------------------------------------
  doc.addPage([PDF_W, PDF_H], 'landscape');
  drawPdfAwardSlide(doc, {
    slideNum: 7,
    kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2024',
    title: '2024 Top 3 Performing Brokers',
    subtitle: 'Honoring the partner agencies that ignited Veranda’s record EGP 1.40B (274-unit) 2024 surge.',
    winners: AWARDS_2024,
    logoColor,
    logoWhite,
  });

  doc.addPage([PDF_W, PDF_H], 'landscape');
  drawPdfAwardSlide(doc, {
    slideNum: 8,
    kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2025',
    title: '2025 Top 3 Performing Brokers',
    subtitle: 'Celebrating sustained international reach & EGP 1.18B (172-unit) verified 2025 performance.',
    winners: AWARDS_2025,
    logoColor,
    logoWhite,
  });

  doc.addPage([PDF_W, PDF_H], 'landscape');
  drawPdfAwardSlide(doc, {
    slideNum: 9,
    kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2026 YTD',
    title: '2026 Top 3 Performing Brokers',
    subtitle: 'Leading our accelerated 2026 sprint with EGP 1.14B across 126 prime residences YTD.',
    winners: AWARDS_2026,
    logoColor,
    logoWhite,
  });

  doc.addPage([PDF_W, PDF_H], 'landscape');
  drawPdfAwardSlide(doc, {
    slideNum: 10,
    kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2025 & 2026 COMBINED',
    title: '2025 & 2026 Combined Top 3 Performing Brokers',
    subtitle: 'Two record years of momentum, combined: the partners who led Veranda from 2025 through 2026 YTD.',
    winners: AWARDS_2025_2026,
    logoColor,
    logoWhite,
  });

  doc.addPage([PDF_W, PDF_H], 'landscape');
  drawPdfAwardSlide(doc, {
    slideNum: 11,
    kicker: 'GRAND HALL OF FAME · CUMULATIVE EXCELLENCE (2024 – 2026)',
    title: 'Top 3 Brokers Overall (2024 – 2026)',
    subtitle: 'Our all-time championship podium across Veranda’s EGP 3.74 Billion milestone journey.',
    winners: getOverallHallOfFameWinners(overallThirdVariant),
    isGrandHall: true,
    logoColor,
    logoWhite,
  });

  // -------------------------------------------------------------------------
  // SLIDE 11 — FINAL RELEASE OPPORTUNITY & GALA CLOSING
  // -------------------------------------------------------------------------
  doc.addPage([PDF_W, PDF_H], 'landscape');
  doc.setFillColor(12, 23, 48);
  doc.rect(0, 0, PDF_W, PDF_H, 'F');
  if (closingSea) {
    doc.addImage(closingSea.dataUrl, 'JPEG', 0, 0, PDF_W, PDF_H);
  }
  doc.setDrawColor(200, 162, 74);
  doc.setLineWidth(0.5);
  doc.roundedRect(9, 9, PDF_W - 18, PDF_H - 18, 3, 3, 'S');

  if (logoWhite) {
    const w = 9.5 * (logoWhite.width / logoWhite.height);
    doc.addImage(logoWhite.dataUrl, 'PNG', 20, 18, w, 9.5);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(56, 182, 211);
  doc.text('FINAL RELEASE OPPORTUNITY  ·  THE ROAD PAST EGP 4.00 BILLION+', 20, 44);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(25);
  doc.setTextColor(255, 255, 255);
  doc.text('The Final 25% Construction Sprint', 20, 57);
  doc.text('& Prime Veranda Closeout Release', 20, 68.5);

  const closeCards = [
    { k: 'FINAL 25% TO HANDOVER', v: '75% -> 100% Completion', d: 'Active facade, pool & interior finishing advancing toward full resort handover.' },
    { k: 'PRIME REMAINING INVENTORY', v: 'Toward EGP 4.00B+ Closeout', d: 'Curated final release residences offering maximum near-delivery appreciation.' },
    { k: 'THANK YOU, PARTNERS!', v: 'Enjoy Tonight’s Gala!', d: 'Here’s to new milestones together across Sahl Hasheesh & the Red Sea coast.' },
  ];
  const cCardW = (PDF_W - 40 - 12) / 3;
  closeCards.forEach((cc, i) => {
    const cx = 20 + i * (cCardW + 6);
    const cy = 86;
    doc.setFillColor(19, 35, 71);
    doc.setDrawColor(200, 162, 74);
    doc.setLineWidth(0.4);
    doc.roundedRect(cx, cy, cCardW, 42, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(200, 162, 74);
    doc.text(cc.k, cx + 5.5, cy + 8.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.2);
    doc.setTextColor(255, 255, 255);
    doc.text(cc.v, cx + 5.5, cy + 18);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.1);
    doc.setTextColor(203, 213, 225);
    doc.text(doc.splitTextToSize(cc.d, cCardW - 11), cx + 5.5, cy + 25.5);
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(200, 162, 74);
  doc.text(
    'Veranda Sahl Hasheesh Resort  ·  info@selena-development.com  ·  www.selena-development.com',
    PDF_W / 2,
    PDF_H - 15,
    { align: 'center' }
  );

  const filename = 'Selena_Development_Brokers_Summit_2026.pdf';
  const blob = doc.output('blob');
  return { blob, filename };
}

// ============================================================================
// 4. PURE-TS CRC32 + STORE ZIP WRITER & NATIVE EDITABLE OOXML (.PPTX) EXPORTER
// ============================================================================

const CRC32_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntryInput {
  path: string;
  data: Uint8Array;
}

function buildStoreZipBytes(entries: ZipEntryInput[]): Uint8Array {
  const enc = new TextEncoder();
  const prepared = entries.map((e) => {
    const nameBytes = enc.encode(e.path);
    const crc = computeCrc32(e.data);
    return { nameBytes, data: e.data, crc };
  });

  let localTotal = 0;
  let centralTotal = 0;
  for (const p of prepared) {
    localTotal += 30 + p.nameBytes.length + p.data.length;
    centralTotal += 46 + p.nameBytes.length;
  }
  const totalSize = localTotal + centralTotal + 22;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);

  const dosTime = 0x5800; // 11:00:00
  const dosDate = 0x5d72; // 2026-11-18
  const offsets: number[] = [];

  let pos = 0;
  for (const p of prepared) {
    offsets.push(pos);
    view.setUint32(pos, 0x04034b50, true); // Local file header signature
    view.setUint16(pos + 4, 20, true); // Version needed (2.0)
    view.setUint16(pos + 6, 0x0800, true); // UTF-8 filename bit
    view.setUint16(pos + 8, 0, true); // Compression method 0 = STORE
    view.setUint16(pos + 10, dosTime, true);
    view.setUint16(pos + 12, dosDate, true);
    view.setUint32(pos + 14, p.crc, true);
    view.setUint32(pos + 18, p.data.length, true);
    view.setUint32(pos + 22, p.data.length, true);
    view.setUint16(pos + 26, p.nameBytes.length, true);
    view.setUint16(pos + 28, 0, true);
    pos += 30;
    out.set(p.nameBytes, pos);
    pos += p.nameBytes.length;
    out.set(p.data, pos);
    pos += p.data.length;
  }

  const cdStart = pos;
  for (let i = 0; i < prepared.length; i++) {
    const p = prepared[i];
    view.setUint32(pos, 0x02014b50, true); // Central directory file header signature
    view.setUint16(pos + 4, 20, true); // Version made by
    view.setUint16(pos + 6, 20, true); // Version needed
    view.setUint16(pos + 8, 0x0800, true); // UTF-8 flag
    view.setUint16(pos + 10, 0, true); // STORE
    view.setUint16(pos + 12, dosTime, true);
    view.setUint16(pos + 14, dosDate, true);
    view.setUint32(pos + 16, p.crc, true);
    view.setUint32(pos + 20, p.data.length, true);
    view.setUint32(pos + 24, p.data.length, true);
    view.setUint16(pos + 28, p.nameBytes.length, true);
    view.setUint16(pos + 30, 0, true); // Extra len
    view.setUint16(pos + 32, 0, true); // Comment len
    view.setUint16(pos + 34, 0, true); // Disk number start
    view.setUint16(pos + 36, 0, true); // Internal attrs
    view.setUint32(pos + 38, 0, true); // External attrs
    view.setUint32(pos + 42, offsets[i], true); // Relative offset of local header
    pos += 46;
    out.set(p.nameBytes, pos);
    pos += p.nameBytes.length;
  }

  const cdSize = pos - cdStart;
  view.setUint32(pos, 0x06054b50, true); // End of central directory signature
  view.setUint16(pos + 4, 0, true);
  view.setUint16(pos + 6, 0, true);
  view.setUint16(pos + 8, prepared.length, true);
  view.setUint16(pos + 10, prepared.length, true);
  view.setUint32(pos + 12, cdSize, true);
  view.setUint32(pos + 16, cdStart, true);
  view.setUint16(pos + 20, 0, true);

  return out;
}

function escXml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function cleanHex(hex: string): string {
  return hex.replace(/^#/, '').toUpperCase();
}

// 13.3333" x 7.5" widescreen = 12192000 x 6858000 EMU
// Convert millimeters on our 297mm x 167.0625mm grid directly to EMUs!
const EMU_PER_MM = 12192000 / PDF_W;
function mmToEmu(mm: number): number {
  return Math.round(mm * EMU_PER_MM);
}

interface PptxParagraphSpec {
  text: string;
  fontSizePt: number;
  colorHex: string;
  bold?: boolean;
  align?: 'l' | 'ctr' | 'r';
  spaceAfterPt?: number;
  letterSpacingPt?: number;
}

class OoxmlSlideBuilder {
  private bgHex = 'F8FAFC';
  private elements: string[] = [];
  private nextShapeId = 2;
  private mediaRels: Array<{ rId: string; target: string }> = [];

  constructor(
    private readonly registerMedia: (asset: LoadedRasterAsset) => string
  ) {}

  public setBackground(hex: string): void {
    this.bgHex = cleanHex(hex);
  }

  public addRect(opts: {
    xMm: number;
    yMm: number;
    wMm: number;
    hMm: number;
    fillHex?: string;
    lineHex?: string;
    lineWidthPt?: number;
    rounded?: boolean;
  }): void {
    const id = this.nextShapeId++;
    const x = mmToEmu(opts.xMm);
    const y = mmToEmu(opts.yMm);
    const cx = Math.max(1, mmToEmu(opts.wMm));
    const cy = Math.max(1, mmToEmu(opts.hMm));
    const geom = opts.rounded
      ? `<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 6500"/></a:avLst></a:prstGeom>`
      : `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>`;
    const fillXml = opts.fillHex
      ? `<a:solidFill><a:srgbClr val="${cleanHex(opts.fillHex)}"/></a:solidFill>`
      : `<a:noFill/>`;
    const lineXml = opts.lineHex
      ? `<a:ln w="${Math.round((opts.lineWidthPt ?? 1) * 12700)}"><a:solidFill><a:srgbClr val="${cleanHex(opts.lineHex)}"/></a:solidFill></a:ln>`
      : '';

    this.elements.push(
      `<p:sp>` +
        `<p:nvSpPr><p:cNvPr id="${id}" name="Shape ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
        `<p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>${geom}${fillXml}${lineXml}</p:spPr>` +
        `<p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody>` +
      `</p:sp>`
    );
  }

  public addTextBox(opts: {
    xMm: number;
    yMm: number;
    wMm: number;
    hMm: number;
    paragraphs: PptxParagraphSpec[];
    anchor?: 't' | 'ctr' | 'b';
    fillHex?: string;
    lineHex?: string;
    lineWidthPt?: number;
    rounded?: boolean;
    padMm?: number;
  }): void {
    const id = this.nextShapeId++;
    const x = mmToEmu(opts.xMm);
    const y = mmToEmu(opts.yMm);
    const cx = Math.max(1, mmToEmu(opts.wMm));
    const cy = Math.max(1, mmToEmu(opts.hMm));
    const pad = mmToEmu(opts.padMm ?? 1.5);
    const geom = opts.rounded
      ? `<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 6500"/></a:avLst></a:prstGeom>`
      : `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>`;
    const fillXml = opts.fillHex
      ? `<a:solidFill><a:srgbClr val="${cleanHex(opts.fillHex)}"/></a:solidFill>`
      : `<a:noFill/>`;
    const lineXml = opts.lineHex
      ? `<a:ln w="${Math.round((opts.lineWidthPt ?? 1) * 12700)}"><a:solidFill><a:srgbClr val="${cleanHex(opts.lineHex)}"/></a:solidFill></a:ln>`
      : '';

    const pXml = opts.paragraphs
      .map((p) => {
        const algn = p.align ?? 'l';
        const sz = Math.round(p.fontSizePt * 100);
        const boldAttr = p.bold ? ' b="1"' : '';
        const spcAttr = p.letterSpacingPt ? ` spc="${Math.round(p.letterSpacingPt * 100)}"` : '';
        const spcAftXml = p.spaceAfterPt
          ? `<a:spcAft><a:spcPts val="${Math.round(p.spaceAfterPt * 100)}"/></a:spcAft>`
          : '';
        // Strict OOXML CT_TextCharacterProperties sequence: solidFill BEFORE latin/ea/cs!
        return (
          `<a:p>` +
            `<a:pPr algn="${algn}">${spcAftXml}</a:pPr>` +
            `<a:r>` +
              `<a:rPr lang="en-US" sz="${sz}"${boldAttr}${spcAttr} dirty="0">` +
                `<a:solidFill><a:srgbClr val="${cleanHex(p.colorHex)}"/></a:solidFill>` +
                `<a:latin typeface="Calibri"/>` +
                `<a:ea typeface="Calibri"/>` +
                `<a:cs typeface="Calibri"/>` +
              `</a:rPr>` +
              `<a:t>${escXml(p.text)}</a:t>` +
            `</a:r>` +
            `<a:endParaRPr lang="en-US" sz="${sz}" dirty="0"/>` +
          `</a:p>`
        );
      })
      .join('');

    this.elements.push(
      `<p:sp>` +
        `<p:nvSpPr><p:cNvPr id="${id}" name="TextBox ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
        `<p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>${geom}${fillXml}${lineXml}</p:spPr>` +
        `<p:txBody>` +
          `<a:bodyPr wrap="square" lIns="${pad}" tIns="${pad}" rIns="${pad}" bIns="${pad}" anchor="${opts.anchor ?? 't'}"/>` +
          `<a:lstStyle/>` +
          `${pXml}` +
        `</p:txBody>` +
      `</p:sp>`
    );
  }

  public addImage(
    asset: LoadedRasterAsset | null,
    xMm: number,
    yMm: number,
    wMm: number,
    hMm: number
  ): void {
    if (!asset) {
      this.addRect({ xMm, yMm, wMm, hMm, fillHex: '1E293B', rounded: true });
      return;
    }
    const mediaFileName = this.registerMedia(asset);
    const rId = `rId${this.mediaRels.length + 2}`; // rId1 is slideLayout1.xml
    this.mediaRels.push({ rId, target: `../media/${mediaFileName}` });

    const id = this.nextShapeId++;
    const x = mmToEmu(xMm);
    const y = mmToEmu(yMm);
    const cx = Math.max(1, mmToEmu(wMm));
    const cy = Math.max(1, mmToEmu(hMm));

    this.elements.push(
      `<p:pic>` +
        `<p:nvPicPr>` +
          `<p:cNvPr id="${id}" name="Picture ${id}"/>` +
          `<p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr>` +
          `<p:nvPr/>` +
        `</p:nvPicPr>` +
        `<p:blipFill>` +
          `<a:blip r:embed="${rId}"/>` +
          `<a:stretch><a:fillRect/></a:stretch>` +
        `</p:blipFill>` +
        `<p:spPr>` +
          `<a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>` +
          `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>` +
        `</p:spPr>` +
      `</p:pic>`
    );
  }

  public buildSlideXml(): { slideXml: string; relsXml: string } {
    const slideXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
             `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
             `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">` +
        `<p:cSld>` +
          `<p:bg><p:bgPr><a:solidFill><a:srgbClr val="${this.bgHex}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>` +
          `<p:spTree>` +
            `<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>` +
            `<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>` +
            `${this.elements.join('')}` +
          `</p:spTree>` +
        `</p:cSld>` +
        `<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>` +
      `</p:sld>`;

    const relLines = [
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`,
      ...this.mediaRels.map(
        (m) =>
          `<Relationship Id="${m.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${m.target}"/>`
      ),
    ];

    const relsXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `${relLines.join('')}` +
      `</Relationships>`;

    return { slideXml, relsXml };
  }
}

function addPptxChrome(
  sb: OoxmlSlideBuilder,
  opts: {
    dark: boolean;
    slideNum: number;
    kicker: string;
    title: string;
    subtitle: string;
    logoColor: LoadedRasterAsset | null;
    logoWhite: LoadedRasterAsset | null;
  }
): number {
  sb.setBackground(opts.dark ? '132347' : 'F8FAFC');
  sb.addRect({
    xMm: 0,
    yMm: 0,
    wMm: PDF_W,
    hMm: 1.5,
    fillHex: opts.dark ? 'C8A24A' : '233D72',
  });

  const logo = opts.dark ? opts.logoWhite || opts.logoColor : opts.logoColor;
  if (logo) {
    const lw = 8.4 * (logo.width / logo.height);
    sb.addImage(logo, PDF_MARGIN, 8.2, lw, 8.4);
  } else {
    sb.addTextBox({
      xMm: PDF_MARGIN,
      yMm: 8,
      wMm: 85,
      hMm: 9,
      paragraphs: [
        {
          text: 'SELENA DEVELOPMENT',
          fontSizePt: 13,
          bold: true,
          colorHex: opts.dark ? 'FFFFFF' : '233D72',
        },
      ],
    });
  }

  sb.addTextBox({
    xMm: PDF_W - PDF_MARGIN - 95,
    yMm: 8.5,
    wMm: 95,
    hMm: 8,
    paragraphs: [
      {
        text: `BROKERS SUMMIT & GALA 2026  |  ${String(opts.slideNum).padStart(2, '0')} / 12`,
        fontSizePt: 9,
        bold: true,
        align: 'r',
        colorHex: opts.dark ? 'C8A24A' : '199DBD',
        letterSpacingPt: 0.6,
      },
    ],
  });

  sb.addTextBox({
    xMm: PDF_MARGIN,
    yMm: 21,
    wMm: PDF_W - PDF_MARGIN * 2,
    hMm: 23,
    padMm: 0,
    paragraphs: [
      {
        text: opts.kicker.toUpperCase(),
        fontSizePt: 9.5,
        bold: true,
        colorHex: opts.dark ? '38B6D3' : '199DBD',
        letterSpacingPt: 0.8,
        spaceAfterPt: 2,
      },
      {
        text: opts.title,
        fontSizePt: 22,
        bold: true,
        colorHex: opts.dark ? 'FFFFFF' : '132347',
        spaceAfterPt: 2,
      },
      {
        text: opts.subtitle,
        fontSizePt: 11,
        colorHex: opts.dark ? 'CBD5E1' : '64748B',
      },
    ],
  });

  // Footer Rule + Domain
  sb.addRect({
    xMm: 0,
    yMm: PDF_H - 8.5,
    wMm: PDF_W - 68,
    hMm: 0.4,
    fillHex: opts.dark ? '38528A' : '233D72',
  });
  sb.addTextBox({
    xMm: PDF_W - 66,
    yMm: PDF_H - 11.5,
    wMm: 52,
    hMm: 6,
    padMm: 0,
    paragraphs: [
      {
        text: 'www.selena-development.com',
        fontSizePt: 9,
        align: 'r',
        colorHex: opts.dark ? '94A3B8' : '64748B',
        letterSpacingPt: 0.6,
      },
    ],
  });

  return 46;
}

function buildPptxAwardSlide(
  sb: OoxmlSlideBuilder,
  opts: {
    slideNum: number;
    kicker: string;
    title: string;
    subtitle: string;
    winners: AwardWinnerEntry[];
    isGrandHall?: boolean;
    logoColor: LoadedRasterAsset | null;
    logoWhite: LoadedRasterAsset | null;
  }
): void {
  const startY = addPptxChrome(sb, {
    dark: true,
    slideNum: opts.slideNum,
    kicker: opts.kicker,
    title: opts.title,
    subtitle: opts.subtitle,
    logoColor: opts.logoColor,
    logoWhite: opts.logoWhite,
  });

  const byRank = {
    1: opts.winners.find((w) => w.rank === 1)!,
    2: opts.winners.find((w) => w.rank === 2)!,
    3: opts.winners.find((w) => w.rank === 3)!,
  };

  const gap = 7;
  const totalW = PDF_W - PDF_MARGIN * 2;
  const sideW = (totalW - gap * 2) * 0.31;
  const centerW = totalW - sideW * 2 - gap * 2;

  const podium = [
    {
      entry: byRank[2],
      x: PDF_MARGIN,
      y: startY + 9,
      w: sideW,
      h: 94,
      accent: '94A3B8',
      fill: '17284F',
      tag: '#2 RUNNER-UP',
    },
    {
      entry: byRank[1],
      x: PDF_MARGIN + sideW + gap,
      y: startY + 2,
      w: centerW,
      h: 101,
      accent: 'C8A24A',
      fill: '1C305C',
      tag: opts.isGrandHall ? '#1 ALL-TIME CHAMPION' : '#1 CHAMPION BROKER',
    },
    {
      entry: byRank[3],
      x: PDF_MARGIN + sideW + centerW + gap * 2,
      y: startY + 13,
      w: sideW,
      h: 90,
      accent: 'B87333',
      fill: '17284F',
      tag: '#3 THIRD PLACE',
    },
  ];

  podium.forEach((p) => {
    const isFirst = p.entry.rank === 1;
    sb.addRect({
      xMm: p.x,
      yMm: p.y,
      wMm: p.w,
      hMm: p.h,
      fillHex: p.fill,
      lineHex: p.accent,
      lineWidthPt: isFirst ? 2 : 1.2,
      rounded: true,
    });
    sb.addRect({
      xMm: p.x,
      yMm: p.y,
      wMm: p.w,
      hMm: 3,
      fillHex: p.accent,
    });

    sb.addTextBox({
      xMm: p.x + 4,
      yMm: p.y + 7,
      wMm: p.w - 8,
      hMm: 46,
      anchor: 'ctr',
      paragraphs: [
        {
          text: p.tag,
          fontSizePt: 9.5,
          bold: true,
          align: 'ctr',
          colorHex: p.accent,
          letterSpacingPt: 0.8,
          spaceAfterPt: 4,
        },
        {
          text: `#${p.entry.rank}`,
          fontSizePt: isFirst ? 26 : 21,
          bold: true,
          align: 'ctr',
          colorHex: 'FFFFFF',
          spaceAfterPt: 4,
        },
        {
          text: p.entry.agency,
          fontSizePt: isFirst ? 17 : 14.5,
          bold: true,
          align: 'ctr',
          colorHex: 'FFFFFF',
        },
      ],
    });

    sb.addTextBox({
      xMm: p.x + 5,
      yMm: p.y + p.h - 33,
      wMm: p.w - 10,
      hMm: 27,
      fillHex: '0E1A36',
      rounded: true,
      anchor: 'ctr',
      paragraphs: [
        {
          text: 'VERIFIED CONTRACTED SALES',
          fontSizePt: 8,
          bold: true,
          align: 'ctr',
          colorHex: '94A3B8',
          letterSpacingPt: 0.6,
          spaceAfterPt: 2,
        },
        {
          text: p.entry.salesLabel,
          fontSizePt: isFirst ? 16 : 13.5,
          bold: true,
          align: 'ctr',
          colorHex: p.accent,
          spaceAfterPt: 2,
        },
        {
          text: p.entry.unitsLabel || '2026 YTD Verified Production',
          fontSizePt: 9.5,
          bold: true,
          align: 'ctr',
          colorHex: '38B6D3',
        },
      ],
    });
  });
}

export async function generateBrokersEventPptxBlob(
  overallThirdVariant: OverallThirdVariant = 'top10',
  onProgress?: (label: string) => void
): Promise<{ blob: Blob; filename: string }> {
  onProgress?.('Preparing high-resolution photos & native editable Keynote/PowerPoint shapes...');

  const [
    logoColor,
    logoWhite,
    sbLogoWhite,
    sbLogoColor,
    verandaLogo,
    coverAerial,
    closingSea,
    sb1,
    sb2,
    sb3,
    sb4,
    vArrival,
    vPool,
    vArch,
    vSea,
    drone25,
    drone26A,
    drone26B,
  ] = await Promise.all([
    loadLogoAsset(BROKERS_EVENT_ASSETS.selenaLogoColor, 900),
    loadLogoAsset(BROKERS_EVENT_ASSETS.selenaLogoWhite, 900),
    loadLogoAsset(BROKERS_EVENT_ASSETS.selenaBayLogoWhite, 700),
    loadLogoAsset(BROKERS_EVENT_ASSETS.selenaBayLogoColor, 700),
    loadLogoAsset(BROKERS_EVENT_ASSETS.verandaLogo, 700),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaCoverAerial, 1600, 900, 0.86, 0.66),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaClosingSea, 1600, 900, 0.86, 0.68),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.selenaBayPhotos[0], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.selenaBayPhotos[1], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.selenaBayPhotos[2], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.selenaBayPhotos[3], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaPhotos[0], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaPhotos[1], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaPhotos[2], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.verandaPhotos[3], 900, 560, 0.88),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.droneAerials[0].src, 800, 450, 0.86),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.droneAerials[1].src, 1280, 720, 0.9),
    loadCroppedPhotoAsset(BROKERS_EVENT_ASSETS.droneAerials[2].src, 800, 450, 0.86),
  ]);

  const mediaMap = new Map<LoadedRasterAsset, string>();
  const mediaEntries: Array<{ fileName: string; bytes: Uint8Array }> = [];
  const registerMedia = (asset: LoadedRasterAsset): string => {
    const existing = mediaMap.get(asset);
    if (existing) return existing;
    const fileName = `image${mediaEntries.length + 1}.${asset.ext}`;
    mediaMap.set(asset, fileName);
    mediaEntries.push({ fileName, bytes: asset.bytes });
    return fileName;
  };

  const slides: OoxmlSlideBuilder[] = [];
  const newSlide = () => {
    const s = new OoxmlSlideBuilder(registerMedia);
    slides.push(s);
    return s;
  };

  onProgress?.('Assembling 11 native editable OOXML slides...');

  // SLIDE 1 — COVER
  {
    const s = newSlide();
    s.setBackground('0C1730');
    if (coverAerial) s.addImage(coverAerial, 0, 0, PDF_W, PDF_H);
    s.addRect({ xMm: 9, yMm: 9, wMm: PDF_W - 18, hMm: PDF_H - 18, lineHex: 'C8A24A', lineWidthPt: 1.2, rounded: true });

    let lx = 20;
    if (logoWhite) {
      const w = 10.5 * (logoWhite.width / logoWhite.height);
      s.addImage(logoWhite, lx, 18, w, 10.5);
      lx += w + 10;
    }
    if (sbLogoWhite) {
      const w = 10.5 * (sbLogoWhite.width / sbLogoWhite.height);
      s.addImage(sbLogoWhite, lx, 18, w, 10.5);
      lx += w + 10;
    }
    if (verandaLogo) {
      const w = 9.5 * (verandaLogo.width / verandaLogo.height);
      s.addRect({ xMm: lx - 2.5, yMm: 17, wMm: w + 5, hMm: 12.2, fillHex: 'FFFFFF', rounded: true });
      s.addImage(verandaLogo, lx, 18.2, w, 9.5);
    }

    s.addTextBox({
      xMm: 20,
      yMm: 44,
      wMm: PDF_W - 40,
      hMm: 58,
      padMm: 0,
      paragraphs: [
        {
          text: 'SATURDAY BROKERS SUMMIT & ANNUAL AWARDS GALA · 2026',
          fontSizePt: 11,
          bold: true,
          colorHex: 'C8A24A',
          letterSpacingPt: 1.2,
          spaceAfterPt: 6,
        },
        {
          text: 'Celebrating Shared Milestones Across the Red Sea Coast',
          fontSizePt: 34,
          bold: true,
          colorHex: 'FFFFFF',
          spaceAfterPt: 8,
        },
        {
          text: 'Selena Bay Hurghada · Veranda Sahl Hasheesh · Honoring Our Top Broker Partners (2024 – 2026)',
          fontSizePt: 13.5,
          colorHex: 'E2E8F0',
        },
      ],
    });

    const coverCards = [
      { k: 'RED SEA LEGACY', v: 'Selena Bay + Veranda', sub: 'Delivered & Expanding' },
      { k: 'CONSTRUCTION', v: '75% Completed', sub: 'Veranda Sahl Hasheesh' },
      { k: 'SALES REACHED', v: 'EGP 3.74 Billion', sub: '574 Active Units Sold' },
      { k: 'VELOCITY', v: '1 Year Ahead', sub: 'EGP 4.00B+ Closing Target' },
    ];
    const cw = (PDF_W - 40 - 18) / 4;
    coverCards.forEach((c, i) => {
      s.addTextBox({
        xMm: 20 + i * (cw + 6),
        yMm: 114,
        wMm: cw,
        hMm: 31,
        fillHex: '132347',
        lineHex: '38B6D3',
        lineWidthPt: 1,
        rounded: true,
        anchor: 'ctr',
        padMm: 3,
        paragraphs: [
          { text: c.k, fontSizePt: 8.5, bold: true, colorHex: '38B6D3', letterSpacingPt: 0.6, spaceAfterPt: 2 },
          { text: c.v, fontSizePt: 14.5, bold: true, colorHex: 'FFFFFF', spaceAfterPt: 2 },
          { text: c.sub, fontSizePt: 9.5, colorHex: 'C8A24A' },
        ],
      });
    });
  }

  // SLIDE 2 — SELENA BAY
  {
    const s = newSlide();
    const y0 = addPptxChrome(s, {
      dark: false,
      slideNum: 2,
      kicker: 'PROVEN RED SEA TRACK RECORD · HURGHADA',
      title: 'Selena Bay — Delivered Beachfront Living',
      subtitle: 'Turnkey Red Sea beachfront residences setting our benchmark for coastal delivery & lasting value.',
      logoColor,
      logoWhite,
    });
    if (sbLogoColor) {
      const w = 9 * (sbLogoColor.width / sbLogoColor.height);
      s.addImage(sbLogoColor, PDF_W - PDF_MARGIN - w, 20, w, 9);
    }

    const items = [
      { t: '100% Delivered & Living Community', d: 'Handed-over beachfront villas, chalets & apartments enjoying full resort operations.' },
      { t: 'Direct Private Red Sea Beachfront', d: 'Uninterrupted sea panoramas, private sandy beach club, and curated coastal dining.' },
      { t: 'Resort-Scale Pools & Lush Grounds', d: 'Multiple cascading swimming pools, manicured palm promenades & family amenities.' },
      { t: 'Proven Capital & Rental Trust', d: 'Established international homeowner base anchoring broker confidence across Europe & MENA.' },
    ];
    items.forEach((it, idx) => {
      const cy = y0 + 2 + idx * 26;
      s.addTextBox({
        xMm: PDF_MARGIN,
        yMm: cy,
        wMm: 108,
        hMm: 23,
        fillHex: 'FFFFFF',
        lineHex: 'E2E8F0',
        rounded: true,
        anchor: 'ctr',
        padMm: 3,
        paragraphs: [
          { text: it.t, fontSizePt: 11, bold: true, colorHex: '132347', spaceAfterPt: 2 },
          { text: it.d, fontSizePt: 9, colorHex: '64748B' },
        ],
      });
    });

    const gx0 = PDF_MARGIN + 114;
    const gw = (PDF_W - PDF_MARGIN - gx0 - 4) / 2;
    const gh = 49;
    [sb1, sb2, sb3, sb4].forEach((img, idx) => {
      s.addImage(img, gx0 + (idx % 2) * (gw + 4), y0 + 2 + Math.floor(idx / 2) * (gh + 4), gw, gh);
    });
  }

  // SLIDE 3 — VERANDA READY SANCTUARY
  {
    const s = newSlide();
    const y0 = addPptxChrome(s, {
      dark: false,
      slideNum: 3,
      kicker: 'SAHL HASHEESH · DELIVERED PHASES & RESORT LIFESTYLE',
      title: 'Veranda Sahl Hasheesh — Ready Coastal Sanctuary',
      subtitle: 'Intimate English-Mediterranean architecture, lagoon pools, lush gardens & vibrant operational phases.',
      logoColor,
      logoWhite,
    });
    if (verandaLogo) {
      const w = 9 * (verandaLogo.width / verandaLogo.height);
      s.addImage(verandaLogo, PDF_W - PDF_MARGIN - w, 20, w, 9);
    }

    const gw = 76;
    const gh = 49;
    [vArrival, vPool, vArch, vSea].forEach((img, idx) => {
      s.addImage(img, PDF_MARGIN + (idx % 2) * (gw + 4), y0 + 2 + Math.floor(idx / 2) * (gh + 4), gw, gh);
    });

    const rx = PDF_MARGIN + gw * 2 + 10;
    const rw = PDF_W - PDF_MARGIN - rx;
    const items = [
      { t: 'Signature Arrival & Clocktower Plaza', d: 'Iconic architectural landmark welcoming homeowners & guests into Sahl Hasheesh.' },
      { t: 'Delivered Courts & Lagoon Pools', d: 'Operational phases surrounded by interconnected swimming lagoons & sun decks.' },
      { t: 'Clubhouse, Spa, Gym & Beach Access', d: 'Boutique hospitality services, sports facilities, and curated Red Sea beach lifestyle.' },
      { t: 'Low-Density Botanical Masterplan', d: 'Over 80% open landscaped gardens, shaded pathways, and elevated sea-breeze terraces.' },
    ];
    items.forEach((it, idx) => {
      s.addTextBox({
        xMm: rx,
        yMm: y0 + 2 + idx * 26,
        wMm: rw,
        hMm: 23,
        fillHex: 'FFFFFF',
        lineHex: 'E2E8F0',
        rounded: true,
        anchor: 'ctr',
        padMm: 3,
        paragraphs: [
          { text: it.t, fontSizePt: 11, bold: true, colorHex: '132347', spaceAfterPt: 2 },
          { text: it.d, fontSizePt: 9, colorHex: '64748B' },
        ],
      });
    });
  }

  // SLIDE 4 — 75% CONSTRUCTION & DRONE CINEMA
  {
    const s = newSlide();
    const y0 = addPptxChrome(s, {
      dark: true,
      slideNum: 4,
      kicker: 'ON-GROUND ENGINEERING MOMENTUM · NOVEMBER 2026',
      title: 'Veranda Construction Progress: 75% Milestone Reached',
      subtitle: 'Rapid site execution captured across our 2025 -> 2026 drone aerials & live HD construction reels.',
      logoColor,
      logoWhite,
    });

    s.addRect({
      xMm: PDF_MARGIN,
      yMm: y0 + 2,
      wMm: 112,
      hMm: 102,
      fillHex: '192D56',
      lineHex: '38B6D3',
      rounded: true,
    });
    s.addTextBox({
      xMm: PDF_MARGIN + 6,
      yMm: y0 + 6,
      wMm: 100,
      hMm: 30,
      paragraphs: [
        { text: 'OVERALL RESORT CONSTRUCTION COMPLETION', fontSizePt: 9, bold: true, colorHex: '38B6D3', spaceAfterPt: 2 },
        { text: '75% Milestone Achieved', fontSizePt: 24, bold: true, colorHex: 'C8A24A', spaceAfterPt: 2 },
        { text: 'Final 25% sprint underway toward full resort completion', fontSizePt: 9.5, colorHex: 'CBD5E1' },
      ],
    });
    s.addRect({ xMm: PDF_MARGIN + 6, yMm: y0 + 37, wMm: 100, hMm: 5.5, fillHex: '0C1730', rounded: true });
    s.addRect({ xMm: PDF_MARGIN + 6, yMm: y0 + 37, wMm: 75, hMm: 5.5, fillHex: '199DBD', rounded: true });

    const phases = [
      { l: 'Delivered & Operational Living Phases — 100%', w: 100, hex: '10B981' },
      { l: 'Active Courts (Facades, MEP & Finishes) — 82%', w: 82, hex: '38B6D3' },
      { l: 'Expansion Courts (Structure & Lagoons) — 65%', w: 65, hex: 'C8A24A' },
    ];
    phases.forEach((ph, i) => {
      const py = y0 + 48 + i * 18;
      s.addTextBox({
        xMm: PDF_MARGIN + 6,
        yMm: py,
        wMm: 100,
        hMm: 7,
        padMm: 0,
        paragraphs: [{ text: ph.l, fontSizePt: 9.5, bold: true, colorHex: 'F1F5F9' }],
      });
      s.addRect({ xMm: PDF_MARGIN + 6, yMm: py + 7.5, wMm: 100, hMm: 4.2, fillHex: '0C1730', rounded: true });
      s.addRect({ xMm: PDF_MARGIN + 6, yMm: py + 7.5, wMm: ph.w, hMm: 4.2, fillHex: ph.hex, rounded: true });
    });

    const cx = PDF_MARGIN + 118;
    const cw = PDF_W - PDF_MARGIN - cx;
    s.addImage(drone26A, cx, y0 + 2, cw, 70);
    s.addTextBox({
      xMm: cx + 4,
      yMm: y0 + 6,
      wMm: 105,
      hMm: 9,
      fillHex: '0C1730',
      rounded: true,
      anchor: 'ctr',
      paragraphs: [
        { text: 'HD DRONE CINEMA · NOV 2026 PROMO & PROGRESS REELS', fontSizePt: 8.5, bold: true, colorHex: 'C8A24A' },
      ],
    });
    const sw = (cw - 4) / 2;
    s.addImage(drone25, cx, y0 + 75, sw, 29);
    s.addImage(drone26B, cx + sw + 4, y0 + 75, sw, 29);
  }

  // SLIDE 5 — VELOCITY & REVENUE OUTPERFORMANCE
  {
    const s = newSlide();
    const y0 = addPptxChrome(s, {
      dark: false,
      slideNum: 5,
      kicker: 'RECORD SALES VELOCITY & CAPITAL APPRECIATION',
      title: 'Sold 1 Full Year Ahead · +EGP 1.50B+ Above Forecast',
      subtitle: 'Actual contracted sales reached EGP 3,737,319,526 across 574 active units — tracking past EGP 4.00 Billion+.',
      logoColor,
      logoWhite,
    });

    const kpis = [
      { k: 'TIMELINE OUTPERFORMANCE', v: '3 Years vs. 4 Years', sub: 'Selling Out 1 Full Year Ahead of Schedule', hex: '199DBD' },
      { k: 'REVENUE OUTPERFORMANCE', v: 'EGP 4.00B+ vs. 2.50B', sub: '+EGP 1.50 Billion+ Above Original Forecast (+60%+)', hex: 'C8A24A' },
      { k: 'ACTUAL SALES REACHED TO DATE', v: 'EGP 3,737,319,526', sub: 'EGP 3.74B Contracted Across 574 Active Units', hex: '233D72' },
    ];
    const kw = (PDF_W - PDF_MARGIN * 2 - 10) / 3;
    kpis.forEach((k, idx) => {
      s.addTextBox({
        xMm: PDF_MARGIN + idx * (kw + 5),
        yMm: y0 + 1,
        wMm: kw,
        hMm: 27,
        fillHex: 'FFFFFF',
        lineHex: k.hex,
        lineWidthPt: 1.4,
        rounded: true,
        anchor: 'ctr',
        padMm: 3,
        paragraphs: [
          { text: k.k, fontSizePt: 8.5, bold: true, colorHex: k.hex, spaceAfterPt: 2 },
          { text: k.v, fontSizePt: 15.5, bold: true, colorHex: '132347', spaceAfterPt: 2 },
          { text: k.sub, fontSizePt: 8.8, colorHex: '64748B' },
        ],
      });
    });

    const cy = y0 + 32;
    const cw = 156;
    const ch = 72;
    s.addRect({ xMm: PDF_MARGIN, yMm: cy, wMm: cw, hMm: ch, fillHex: 'FFFFFF', lineHex: 'E2E8F0', rounded: true });
    s.addTextBox({
      xMm: PDF_MARGIN + 5,
      yMm: cy + 3,
      wMm: cw - 10,
      hMm: 9,
      padMm: 0,
      paragraphs: [{ text: 'Project Revenue Trajectory Comparison (EGP Billions)', fontSizePt: 11, bold: true, colorHex: '132347' }],
    });

    const bars = [
      { l: 'Original Project Forecast (4-Year Plan) — EGP 2.50B', ratio: 2.5 / 4.2, hex: '94A3B8' },
      { l: 'Actual Sales Reached to Date (574 Units) — EGP 3.74B', ratio: 3.74 / 4.2, hex: '199DBD' },
      { l: 'Closing Forecast (+EGP 1.50B+ Outperformance) — EGP 4.00B+', ratio: 4.05 / 4.2, hex: 'C8A24A' },
    ];
    bars.forEach((b, i) => {
      const by = cy + 14 + i * 18.5;
      s.addTextBox({
        xMm: PDF_MARGIN + 6,
        yMm: by,
        wMm: cw - 12,
        hMm: 7,
        padMm: 0,
        paragraphs: [{ text: b.l, fontSizePt: 9.5, bold: true, colorHex: '334155' }],
      });
      s.addRect({ xMm: PDF_MARGIN + 6, yMm: by + 7.5, wMm: cw - 12, hMm: 6.5, fillHex: 'F1F5F9', rounded: true });
      s.addRect({ xMm: PDF_MARGIN + 6, yMm: by + 7.5, wMm: (cw - 12) * b.ratio, hMm: 6.5, fillHex: b.hex, rounded: true });
    });

    const ax = PDF_MARGIN + cw + 5;
    const aw = PDF_W - PDF_MARGIN - ax;
    s.addRect({ xMm: ax, yMm: cy, wMm: aw, hMm: ch, fillHex: '132347', rounded: true });
    s.addTextBox({
      xMm: ax + 5,
      yMm: cy + 3,
      wMm: aw - 10,
      hMm: 9,
      padMm: 0,
      paragraphs: [{ text: 'Annual Contracted Momentum (2024 – 2026)', fontSizePt: 10.5, bold: true, colorHex: 'C8A24A' }],
    });
    ANNUAL_VELOCITY_DATA.forEach((row, idx) => {
      s.addTextBox({
        xMm: ax + 5,
        yMm: cy + 14 + idx * 18.5,
        wMm: aw - 10,
        hMm: 16,
        fillHex: '1D3362',
        rounded: true,
        anchor: 'ctr',
        padMm: 2.5,
        paragraphs: [
          { text: `${row.year}:  ${row.salesBillionLabel}  ·  ${row.units} Units`, fontSizePt: 11, bold: true, colorHex: 'FFFFFF', spaceAfterPt: 1 },
          { text: row.note, fontSizePt: 8.5, colorHex: 'CBD5E1' },
        ],
      });
    });
  }

  // SLIDE 6 — PARTNER ECOSYSTEM IMPACT
  {
    const s = newSlide();
    const y0 = addPptxChrome(s, {
      dark: false,
      slideNum: 6,
      kicker: 'POWERED BY TRUSTED PARTNERSHIPS',
      title: 'Broker Partner Ecosystem Impact',
      subtitle: '57+ active partner agencies connecting buyers across 25+ nationalities to Red Sea coastal living.',
      logoColor,
      logoWhite,
    });

    const stats = [
      { v: '57+', l: 'Active Agencies (2026)', sub: 'Premier Red Sea, Cairo & global brokerages' },
      { v: '25+', l: 'Buyer Nationalities', sub: 'European, UK, Gulf & Egyptian buyers' },
      { v: '574', l: 'Active Units Sold', sub: 'Sustained multi-year Veranda absorption' },
      { v: 'SOS Live', l: 'Digital Sales Suite', sub: 'Instant availability, CIB FX & proposals' },
    ];
    const sw = (PDF_W - PDF_MARGIN * 2 - 12) / 4;
    stats.forEach((st, idx) => {
      s.addTextBox({
        xMm: PDF_MARGIN + idx * (sw + 4),
        yMm: y0 + 1,
        wMm: sw,
        hMm: 33,
        fillHex: '132347',
        rounded: true,
        anchor: 'ctr',
        padMm: 3,
        paragraphs: [
          { text: st.v, fontSizePt: 22, bold: true, colorHex: 'C8A24A', spaceAfterPt: 2 },
          { text: st.l, fontSizePt: 10.5, bold: true, colorHex: 'FFFFFF', spaceAfterPt: 1 },
          { text: st.sub, fontSizePt: 8.5, colorHex: 'CBD5E1' },
        ],
      });
    });

    const pillars = [
      { t: '1. Tangible On-Ground Delivery', d: 'Ready beachfront living at Selena Bay plus 75% construction completion at Veranda converts site tours with undeniable physical confidence.' },
      { t: '2. Proven Buyer Capital Growth', d: 'Scaling from EGP 2.50B forecast to EGP 4.00B+ rewarded buyers with strong appreciation across every phase.' },
      { t: '3. Seamless Multi-Currency Closing', d: 'International contracts, live CIB FX transparency, and flexible payment schedules streamline global buyer sign-off.' },
      { t: '4. Dedicated Broker Support & SOS Suite', d: 'Transparent lead registration, instant bilingual proposals, HD drone media assets, and reliable commission protection.' },
    ];
    const pw = (PDF_W - PDF_MARGIN * 2 - 6) / 2;
    pillars.forEach((p, idx) => {
      s.addTextBox({
        xMm: PDF_MARGIN + (idx % 2) * (pw + 6),
        yMm: y0 + 40 + Math.floor(idx / 2) * 32,
        wMm: pw,
        hMm: 28,
        fillHex: 'FFFFFF',
        lineHex: 'E2E8F0',
        rounded: true,
        anchor: 'ctr',
        padMm: 3.5,
        paragraphs: [
          { text: p.t, fontSizePt: 11.5, bold: true, colorHex: '132347', spaceAfterPt: 2 },
          { text: p.d, fontSizePt: 9.2, colorHex: '64748B' },
        ],
      });
    });
  }

  // SLIDES 7..10 — AWARDS PODIUMS
  buildPptxAwardSlide(newSlide(), {
    slideNum: 7,
    kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2024',
    title: '2024 Top 3 Performing Brokers',
    subtitle: 'Honoring the partner agencies that ignited Veranda’s record EGP 1.40B (274-unit) 2024 surge.',
    winners: AWARDS_2024,
    logoColor,
    logoWhite,
  });

  buildPptxAwardSlide(newSlide(), {
    slideNum: 8,
    kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2025',
    title: '2025 Top 3 Performing Brokers',
    subtitle: 'Celebrating sustained international reach & EGP 1.18B (172-unit) verified 2025 performance.',
    winners: AWARDS_2025,
    logoColor,
    logoWhite,
  });

  buildPptxAwardSlide(newSlide(), {
    slideNum: 9,
    kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2026 YTD',
    title: '2026 Top 3 Performing Brokers',
    subtitle: 'Leading our accelerated 2026 sprint with EGP 1.14B across 126 prime residences YTD.',
    winners: AWARDS_2026,
    logoColor,
    logoWhite,
  });

  buildPptxAwardSlide(newSlide(), {
    slideNum: 10,
    kicker: 'ANNUAL BROKER EXCELLENCE AWARDS · 2025 & 2026 COMBINED',
    title: '2025 & 2026 Combined Top 3 Performing Brokers',
    subtitle: 'Two record years of momentum, combined: the partners who led Veranda from 2025 through 2026 YTD.',
    winners: AWARDS_2025_2026,
    logoColor,
    logoWhite,
  });

  buildPptxAwardSlide(newSlide(), {
    slideNum: 11,
    kicker: 'GRAND HALL OF FAME · CUMULATIVE EXCELLENCE (2024 – 2026)',
    title: 'Top 3 Brokers Overall (2024 – 2026)',
    subtitle: 'Our all-time championship podium across Veranda’s EGP 3.74 Billion milestone journey.',
    winners: getOverallHallOfFameWinners(overallThirdVariant),
    isGrandHall: true,
    logoColor,
    logoWhite,
  });

  // SLIDE 11 — FINAL RELEASE & GALA CLOSING
  {
    const s = newSlide();
    s.setBackground('0C1730');
    if (closingSea) s.addImage(closingSea, 0, 0, PDF_W, PDF_H);
    s.addRect({ xMm: 9, yMm: 9, wMm: PDF_W - 18, hMm: PDF_H - 18, lineHex: 'C8A24A', lineWidthPt: 1.2, rounded: true });

    if (logoWhite) {
      const w = 9.5 * (logoWhite.width / logoWhite.height);
      s.addImage(logoWhite, 20, 18, w, 9.5);
    }

    s.addTextBox({
      xMm: 20,
      yMm: 36,
      wMm: PDF_W - 40,
      hMm: 44,
      padMm: 0,
      paragraphs: [
        {
          text: 'FINAL RELEASE OPPORTUNITY · THE ROAD PAST EGP 4.00 BILLION+',
          fontSizePt: 10.5,
          bold: true,
          colorHex: '38B6D3',
          letterSpacingPt: 1,
          spaceAfterPt: 5,
        },
        {
          text: 'The Final 25% Construction Sprint & Prime Veranda Closeout Release',
          fontSizePt: 28,
          bold: true,
          colorHex: 'FFFFFF',
        },
      ],
    });

    const cards = [
      { k: 'FINAL 25% TO HANDOVER', v: '75% -> 100% Completion', d: 'Active facade, lagoon & interior finishing advancing toward full resort handover.' },
      { k: 'PRIME REMAINING INVENTORY', v: 'Toward EGP 4.00B+ Closeout', d: 'Curated final release residences offering maximum near-delivery appreciation.' },
      { k: 'THANK YOU, PARTNERS!', v: 'Enjoy Tonight’s Gala!', d: 'Here’s to new milestones together across Sahl Hasheesh & the Red Sea coast.' },
    ];
    const cw = (PDF_W - 40 - 12) / 3;
    cards.forEach((c, i) => {
      s.addTextBox({
        xMm: 20 + i * (cw + 6),
        yMm: 88,
        wMm: cw,
        hMm: 44,
        fillHex: '132347',
        lineHex: 'C8A24A',
        lineWidthPt: 1.2,
        rounded: true,
        anchor: 'ctr',
        padMm: 3.5,
        paragraphs: [
          { text: c.k, fontSizePt: 8.5, bold: true, colorHex: 'C8A24A', spaceAfterPt: 3 },
          { text: c.v, fontSizePt: 14.5, bold: true, colorHex: 'FFFFFF', spaceAfterPt: 3 },
          { text: c.d, fontSizePt: 9.5, colorHex: 'CBD5E1' },
        ],
      });
    });

    s.addTextBox({
      xMm: 20,
      yMm: PDF_H - 22,
      wMm: PDF_W - 40,
      hMm: 8,
      padMm: 0,
      paragraphs: [
        {
          text: 'Veranda Sahl Hasheesh Resort  ·  info@selena-development.com  ·  www.selena-development.com',
          fontSizePt: 10.5,
          bold: true,
          align: 'ctr',
          colorHex: 'C8A24A',
        },
      ],
    });
  }

  // Package full standards-compliant OOXML archive
  const enc = new TextEncoder();
  const zipEntries: ZipEntryInput[] = [];
  const addXml = (path: string, xml: string) => {
    zipEntries.push({ path, data: enc.encode(xml) });
  };

  const slideOverrides = slides
    .map(
      (_, i) =>
        `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    )
    .join('');

  addXml(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Default Extension="jpg" ContentType="image/jpeg"/>` +
        `<Default Extension="jpeg" ContentType="image/jpeg"/>` +
        `<Default Extension="png" ContentType="image/png"/>` +
        `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>` +
        `<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>` +
        `<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>` +
        `<Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/>` +
        `<Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/>` +
        `<Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/>` +
        `<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>` +
        `<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>` +
        `<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>` +
        `${slideOverrides}` +
      `</Types>`
  );

  addXml(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>` +
        `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>` +
        `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>` +
      `</Relationships>`
  );

  addXml(
    'docProps/core.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ` +
        `xmlns:dc="http://purl.org/dc/elements/1.1/" ` +
        `xmlns:dcterms="http://purl.org/dc/terms/" ` +
        `xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">` +
        `<dc:title>Selena Development — Brokers Summit &amp; Awards Gala 2026</dc:title>` +
        `<dc:creator>Selena Development SOS</dc:creator>` +
        `<dcterms:created xsi:type="dcterms:W3CDTF">2026-11-18T10:00:00Z</dcterms:created>` +
        `<dcterms:modified xsi:type="dcterms:W3CDTF">2026-11-18T10:00:00Z</dcterms:modified>` +
      `</cp:coreProperties>`
  );

  addXml(
    'docProps/app.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">` +
        `<Application>Selena Development SOS</Application>` +
        `<PresentationFormat>Widescreen</PresentationFormat>` +
        `<Slides>${slides.length}</Slides>` +
        `<Notes>0</Notes>` +
        `<HiddenSlides>0</HiddenSlides>` +
        `<Company>Selena Development</Company>` +
      `</Properties>`
  );

  const sldIdEntries = slides
    .map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`)
    .join('');

  addXml(
    'ppt/presentation.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
        `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
        `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" saveSubsetFonts="1">` +
        `<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>` +
        `<p:sldIdLst>${sldIdEntries}</p:sldIdLst>` +
        `<p:sldSz cx="12192000" cy="6858000"/>` +
        `<p:notesSz cx="6858000" cy="9144000"/>` +
        `<p:defaultTextStyle>` +
          `<a:defPPr><a:defRPr lang="en-US"/></a:defPPr>` +
        `</p:defaultTextStyle>` +
      `</p:presentation>`
  );

  const presRels = [
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>`,
    ...slides.map(
      (_, i) =>
        `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
    ),
    `<Relationship Id="rId${slides.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps" Target="presProps.xml"/>`,
    `<Relationship Id="rId${slides.length + 3}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/viewProps" Target="viewProps.xml"/>`,
    `<Relationship Id="rId${slides.length + 4}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/tableStyles" Target="tableStyles.xml"/>`,
    `<Relationship Id="rId${slides.length + 5}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>`,
  ].join('');

  addXml(
    'ppt/_rels/presentation.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${presRels}</Relationships>`
  );

  addXml(
    'ppt/presProps.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:presentationPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
        `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
        `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"/>`
  );

  addXml(
    'ppt/viewProps.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:viewPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
        `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
        `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">` +
        `<p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr>` +
        `<p:slideViewPr><p:cSldViewPr><p:cViewPr varScale="1"><p:scale><a:sx n="100" d="100"/><a:sy n="100" d="100"/></p:scale><p:origin x="0" y="0"/></p:cViewPr></p:cSldViewPr></p:slideViewPr>` +
      `</p:viewPr>`
  );

  addXml(
    'ppt/tableStyles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`
  );

  addXml(
    'ppt/theme/theme1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Selena Development Theme">` +
        `<a:themeElements>` +
          `<a:clrScheme name="SelenaRedSea">` +
            `<a:dk1><a:srgbClr val="132347"/></a:dk1>` +
            `<a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>` +
            `<a:dk2><a:srgbClr val="233D72"/></a:dk2>` +
            `<a:lt2><a:srgbClr val="F8FAFC"/></a:lt2>` +
            `<a:accent1><a:srgbClr val="199DBD"/></a:accent1>` +
            `<a:accent2><a:srgbClr val="C8A24A"/></a:accent2>` +
            `<a:accent3><a:srgbClr val="233D72"/></a:accent3>` +
            `<a:accent4><a:srgbClr val="38B6D3"/></a:accent4>` +
            `<a:accent5><a:srgbClr val="94A3B8"/></a:accent5>` +
            `<a:accent6><a:srgbClr val="B87333"/></a:accent6>` +
            `<a:hlink><a:srgbClr val="199DBD"/></a:hlink>` +
            `<a:folHlink><a:srgbClr val="233D72"/></a:folHlink>` +
          `</a:clrScheme>` +
          `<a:fontScheme name="SelenaFonts">` +
            `<a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>` +
            `<a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont>` +
          `</a:fontScheme>` +
          `<a:fmtScheme name="SelenaFmt">` +
            `<a:fillStyleLst>` +
              `<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>` +
              `<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>` +
              `<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>` +
            `</a:fillStyleLst>` +
            `<a:lnStyleLst>` +
              `<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>` +
              `<a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>` +
              `<a:ln w="25400"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>` +
            `</a:lnStyleLst>` +
            `<a:effectStyleLst>` +
              `<a:effectStyle><a:effectLst/></a:effectStyle>` +
              `<a:effectStyle><a:effectLst/></a:effectStyle>` +
              `<a:effectStyle><a:effectLst/></a:effectStyle>` +
            `</a:effectStyleLst>` +
            `<a:bgFillStyleLst>` +
              `<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>` +
              `<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>` +
              `<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>` +
            `</a:bgFillStyleLst>` +
          `</a:fmtScheme>` +
        `</a:themeElements>` +
        `<a:objectDefaults/>` +
        `<a:extraClrSchemeLst/>` +
      `</a:theme>`
  );

  addXml(
    'ppt/slideMasters/slideMaster1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
        `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
        `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">` +
        `<p:cSld>` +
          `<p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg>` +
          `<p:spTree>` +
            `<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>` +
            `<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>` +
          `</p:spTree>` +
        `</p:cSld>` +
        `<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>` +
        `<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>` +
        `<p:txStyles>` +
          `<p:titleStyle><a:lvl1pPr algn="l"><a:defRPr sz="3200" b="1"/></a:lvl1pPr></p:titleStyle>` +
          `<p:bodyStyle><a:lvl1pPr algn="l"><a:defRPr sz="1800"/></a:lvl1pPr></p:bodyStyle>` +
          `<p:otherStyle><a:defPPr><a:defRPr lang="en-US"/></a:defPPr></p:otherStyle>` +
        `</p:txStyles>` +
      `</p:sldMaster>`
  );

  addXml(
    'ppt/slideMasters/_rels/slideMaster1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>` +
        `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>` +
      `</Relationships>`
  );

  addXml(
    'ppt/slideLayouts/slideLayout1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
        `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
        `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">` +
        `<p:cSld name="Blank">` +
          `<p:spTree>` +
            `<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>` +
            `<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>` +
          `</p:spTree>` +
        `</p:cSld>` +
        `<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>` +
      `</p:sldLayout>`
  );

  addXml(
    'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>` +
      `</Relationships>`
  );

  slides.forEach((sb, idx) => {
    const { slideXml, relsXml } = sb.buildSlideXml();
    addXml(`ppt/slides/slide${idx + 1}.xml`, slideXml);
    addXml(`ppt/slides/_rels/slide${idx + 1}.xml.rels`, relsXml);
  });

  for (const m of mediaEntries) {
    zipEntries.push({ path: `ppt/media/${m.fileName}`, data: m.bytes });
  }

  const zipBytes = buildStoreZipBytes(zipEntries);
  const filename = 'Selena_Development_Brokers_Summit_2026.pptx';
  const blob = new Blob([zipBytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
  return { blob, filename };
}

// ============================================================================
// 5. NATIVE WEB SHARE HELPER (LINK OR ATTACHED PDF FILE)
// ============================================================================

export const BROKERS_EVENT_PUBLIC_URL = 'https://sos-ai.web.app/#brokers-event';

export async function shareBrokersPresentation(
  mode: 'link' | 'pdf',
  overallThirdVariant: OverallThirdVariant = 'top10',
  onProgress?: (label: string) => void
): Promise<{ status: 'shared' | 'copied' | 'downloaded'; message: string }> {
  const shareTitle = 'Selena Development — Brokers Summit & Awards Gala 2026';
  const shareText =
    'Celebrating Shared Milestones Across the Red Sea Coast · Veranda 75% Construction Milestone & EGP 3.74B+ Sales Reached.';

  if (mode === 'pdf') {
    const { blob, filename } = await generateBrokersEventPdfBlob(overallThirdVariant, onProgress);
    const pdfFile = new File([blob], filename, { type: 'application/pdf' });
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
    };

    if (typeof nav.share === 'function' && nav.canShare?.({ files: [pdfFile] })) {
      try {
        await nav.share({
          title: shareTitle,
          text: shareText,
          files: [pdfFile],
        });
        return { status: 'shared', message: 'Presentation PDF shared successfully.' };
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return { status: 'shared', message: 'Share sheet closed.' };
        }
      }
    }

    triggerFileBlobDownload(blob, filename);
    return {
      status: 'downloaded',
      message: 'PDF downloaded and ready to share.',
    };
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        url: BROKERS_EVENT_PUBLIC_URL,
      });
      return { status: 'shared', message: 'Presentation link shared.' };
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return { status: 'shared', message: 'Share dialog dismissed.' };
      }
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(BROKERS_EVENT_PUBLIC_URL);
      return {
        status: 'copied',
        message: 'Live link copied: https://sos-ai.web.app/#brokers-event',
      };
    } catch {
      // Ignore clipboard failure
    }
  }

  return { status: 'copied', message: BROKERS_EVENT_PUBLIC_URL };
}
