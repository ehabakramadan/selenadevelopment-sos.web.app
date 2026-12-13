// Studio-grade frame-synchronized spatial audio & motion timeline engine for SOS

export type SosIntroPreset = 'cinema' | 'symphony' | 'obsidian';

export interface SosIntroTimeline {
  iconAppear: number;
  sweepStart: number;
  sweepDuration: number;
  accentBar: number;
  kickerAppear: number;
  headlineLine1: number;
  headlineLine2: number;
  aiTaglineAppear: number;
  ctaAppear: number;
  completeAt: number;
}

export const SOS_INTRO_PRESETS: Array<{
  id: SosIntroPreset;
  label: string;
  description: string;
}> = [
  {
    id: 'cinema',
    label: 'Cinema',
    description: 'Deep keynote sub-bloom & warm strings with architectural curtain reveal',
  },
  {
    id: 'symphony',
    label: 'Symphony',
    description: 'Grand cello & French-horn crescendo with widescreen horizontal wipe reveal',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    description: 'Dark luxury CS-80 analog synth-brass & sub-glide with laser-shutter reveal',
  },
];

export const SOS_INTRO_TIMELINES: Record<SosIntroPreset, SosIntroTimeline> = {
  cinema: {
    iconAppear: 0.06,
    sweepStart: 0.28,
    sweepDuration: 1.1,
    accentBar: 0.42,
    kickerAppear: 0.74,
    headlineLine1: 1.12,
    headlineLine2: 1.56,
    aiTaglineAppear: 2.02,
    ctaAppear: 2.38,
    completeAt: 4.0,
  },
  symphony: {
    iconAppear: 0.06,
    sweepStart: 0.26,
    sweepDuration: 1.2,
    accentBar: 0.44,
    kickerAppear: 0.78,
    headlineLine1: 1.18,
    headlineLine2: 1.66,
    aiTaglineAppear: 2.14,
    ctaAppear: 2.50,
    completeAt: 4.25,
  },
  obsidian: {
    iconAppear: 0.05,
    sweepStart: 0.24,
    sweepDuration: 1.0,
    accentBar: 0.38,
    kickerAppear: 0.70,
    headlineLine1: 1.06,
    headlineLine2: 1.48,
    aiTaglineAppear: 1.94,
    ctaAppear: 2.28,
    completeAt: 3.9,
  },
};

export const SOS_INTRO_TIMELINE = SOS_INTRO_TIMELINES.cinema;

const PRESET_STORAGE_KEY = 'sos_intro_preset_v2';
const SCHEDULE_AHEAD_SEC = 0.03;
const VISUAL_ATTACK_COMPENSATION_SEC = 0.035;

let sharedAudioCtx: AudioContext | null = null;
let cachedImpulseBuffer: AudioBuffer | null = null;
let cachedImpulseSampleRate = 0;
let activeStopCallbacks: Array<() => void> = [];

export function getSavedSosIntroPreset(): SosIntroPreset {
  if (typeof window === 'undefined') return 'cinema';
  try {
    const raw = window.localStorage.getItem(PRESET_STORAGE_KEY);
    if (raw === 'cinema' || raw === 'symphony' || raw === 'obsidian') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'cinema';
}

export function saveSosIntroPreset(preset: SosIntroPreset): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRESET_STORAGE_KEY, preset);
  } catch {
    // Ignore storage access errors
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Generates a silky stereo concert-hall impulse response so synthesized notes
 * bloom in warm 3D space without harsh digital ringing.
 */
function getLushReverbImpulse(ctx: AudioContext): AudioBuffer {
  if (cachedImpulseBuffer && cachedImpulseSampleRate === ctx.sampleRate) {
    return cachedImpulseBuffer;
  }
  const duration = 2.55;
  const length = Math.floor(ctx.sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, 2.75) * (i < 480 ? i / 480 : 1);
      const white = Math.random() * 2 - 1;
      lp = lp * 0.70 + white * 0.30;
      data[i] = lp * env * 0.56;
    }
  }

  cachedImpulseBuffer = impulse;
  cachedImpulseSampleRate = ctx.sampleRate;
  return impulse;
}

export function getSosIntroVisualLead(): number {
  const ctx = getAudioContext();
  if (!ctx) return 0;
  const outLatency =
    (ctx as AudioContext & { outputLatency?: number }).outputLatency ||
    ctx.baseLatency ||
    0;
  return Math.max(0, SCHEDULE_AHEAD_SEC + outLatency - VISUAL_ATTACK_COMPENSATION_SEC);
}

export function stopSosIntroSound(): void {
  activeStopCallbacks.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore already-stopped nodes
    }
  });
  activeStopCallbacks = [];
}

if (typeof document !== 'undefined') {
  const silenceOnLock = () => {
    if (document.visibilityState === 'hidden') {
      stopSosIntroSound();
      if (sharedAudioCtx && sharedAudioCtx.state === 'running') {
        void sharedAudioCtx.suspend().catch(() => {});
      }
    }
  };
  document.addEventListener('visibilitychange', silenceOnLock);
  window.addEventListener('pagehide', () => {
    stopSosIntroSound();
    if (sharedAudioCtx && sharedAudioCtx.state === 'running') {
      void sharedAudioCtx.suspend().catch(() => {});
    }
  });
}

export async function unlockSosAudioContext(): Promise<boolean> {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
    return false;
  }
  const ctx = getAudioContext();
  if (!ctx) return false;

  if (ctx.state === 'running') {
    return true;
  }

  if (ctx.state === 'suspended') {
    try {
      await Promise.race([
        ctx.resume(),
        new Promise<void>((resolve) => window.setTimeout(resolve, 90)),
      ]);
    } catch {
      return false;
    }
  }

  return (ctx.state as AudioContextState) === 'running';
}

interface OutputChain {
  dryBus: GainNode;
  reverbSend: GainNode;
  masterGain: GainNode;
}

function createMasterChain(
  ctx: AudioContext,
  t0: number,
  completeAt: number,
  reverbWet = 0.44
): OutputChain {
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-14, t0);
  compressor.knee.setValueAtTime(18, t0);
  compressor.ratio.setValueAtTime(3.2, t0);
  compressor.attack.setValueAtTime(0.006, t0);
  compressor.release.setValueAtTime(0.18, t0);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, t0);
  masterGain.gain.linearRampToValueAtTime(0.45, t0 + 0.04);
  masterGain.gain.setValueAtTime(0.45, t0 + completeAt - 0.55);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, t0 + completeAt + 0.65);

  const dryBus = ctx.createGain();
  dryBus.gain.setValueAtTime(0.88, t0);

  const convolver = ctx.createConvolver();
  convolver.buffer = getLushReverbImpulse(ctx);

  const reverbSend = ctx.createGain();
  reverbSend.gain.setValueAtTime(reverbWet, t0);

  dryBus.connect(compressor);
  reverbSend.connect(convolver);
  convolver.connect(compressor);
  compressor.connect(masterGain);
  masterGain.connect(ctx.destination);

  let stopped = false;
  activeStopCallbacks.push(() => {
    if (stopped) return;
    stopped = true;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    window.setTimeout(() => {
      try {
        masterGain.disconnect();
      } catch {
        // Ignore disconnect error
      }
    }, 120);
  });

  return { dryBus, reverbSend, masterGain };
}

function playWarmFeltVoice(
  ctx: AudioContext,
  chain: OutputChain,
  start: number,
  freq: number,
  peak: number,
  duration: number,
  pan = 0,
  brightness = 2100
) {
  const panner = ctx.createStereoPanner();
  panner.pan.setValueAtTime(pan, start);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(brightness * 1.45, start);
  filter.frequency.exponentialRampToValueAtTime(Math.max(300, brightness * 0.34), start + duration);
  filter.Q.setValueAtTime(0.85, start);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  env.gain.linearRampToValueAtTime(peak, start + 0.016);
  env.gain.exponentialRampToValueAtTime(peak * 0.38, start + 0.28);
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  const oscA = ctx.createOscillator();
  const oscB = ctx.createOscillator();
  const tine = ctx.createOscillator();
  const tineGain = ctx.createGain();

  oscA.type = 'triangle';
  oscA.frequency.setValueAtTime(freq, start);
  oscA.detune.setValueAtTime(-4.5, start);

  oscB.type = 'sine';
  oscB.frequency.setValueAtTime(freq, start);
  oscB.detune.setValueAtTime(4.5, start);

  tine.type = 'sine';
  tine.frequency.setValueAtTime(freq * 3, start);
  tineGain.gain.setValueAtTime(0.055, start);
  tineGain.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(0.45, duration * 0.45));

  oscA.connect(filter);
  oscB.connect(filter);
  tine.connect(tineGain);
  tineGain.connect(filter);

  filter.connect(env);
  env.connect(panner);
  panner.connect(chain.dryBus);
  panner.connect(chain.reverbSend);

  oscA.start(start);
  oscB.start(start);
  tine.start(start);
  oscA.stop(start + duration + 0.05);
  oscB.stop(start + duration + 0.05);
  tine.stop(start + duration + 0.05);
}

function playSilkAirSweep(
  ctx: AudioContext,
  chain: OutputChain,
  start: number,
  duration: number,
  fStart: number,
  fEnd: number,
  peak: number
) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    prev = prev * 0.74 + w * 0.26;
    ch[i] = prev;
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.setValueAtTime(3.6, start);
  bp.frequency.setValueAtTime(fStart, start);
  bp.frequency.exponentialRampToValueAtTime(fEnd, start + duration);

  const pan = ctx.createStereoPanner();
  pan.pan.setValueAtTime(-0.55, start);
  pan.pan.linearRampToValueAtTime(0.55, start + duration);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(peak, start + duration * 0.42);
  g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  src.connect(bp);
  bp.connect(pan);
  pan.connect(g);
  g.connect(chain.dryBus);
  g.connect(chain.reverbSend);

  src.start(start);
  src.stop(start + duration + 0.03);
}

/**
 * PRESET 1 — CINEMA (Kept Favorite: Deep Keynote Sub-Drop + Warm Analog String Swell in Fmaj9)
 */
function scheduleCinemaPreset(ctx: AudioContext, t0: number, T: SosIntroTimeline) {
  const chain = createMasterChain(ctx, t0, T.completeAt, 0.48);

  // Beat 1 (0.06s): Deep theatrical sub-drop (98Hz -> 43.65Hz F1)
  {
    const start = t0 + T.iconAppear;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(98, start);
    sub.frequency.exponentialRampToValueAtTime(43.65, start + 0.48);

    subGain.gain.setValueAtTime(0.0001, start);
    subGain.gain.linearRampToValueAtTime(0.28, start + 0.035);
    subGain.gain.exponentialRampToValueAtTime(0.0001, start + 1.45);

    sub.connect(subGain);
    subGain.connect(chain.dryBus);
    sub.start(start);
    sub.stop(start + 1.5);
  }

  // Warm 6-voice analog sawtooth string ensemble opening across the stage
  const stringNotes = [
    { f: 87.31, p: 0.0, det: -3, pk: 0.11 },
    { f: 174.61, p: -0.35, det: -7, pk: 0.085 },
    { f: 220.0, p: 0.35, det: 6, pk: 0.08 },
    { f: 261.63, p: -0.22, det: 5, pk: 0.08 },
    { f: 329.63, p: 0.22, det: -5, pk: 0.075 },
    { f: 392.0, p: 0.0, det: 4, pk: 0.075 },
  ];

  stringNotes.forEach(({ f, p, det, pk }) => {
    const start = t0 + T.sweepStart;
    const end = t0 + T.completeAt + 0.35;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const pan = ctx.createStereoPanner();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, start);
    osc.detune.setValueAtTime(det, start);

    lp.type = 'lowpass';
    lp.Q.setValueAtTime(1.4, start);
    lp.frequency.setValueAtTime(220, start);
    lp.frequency.exponentialRampToValueAtTime(1850, t0 + T.headlineLine2 + 0.18);
    lp.frequency.exponentialRampToValueAtTime(380, end);

    pan.pan.setValueAtTime(p, start);

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(pk * 0.55, t0 + T.kickerAppear);
    g.gain.linearRampToValueAtTime(pk, t0 + T.headlineLine2 + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(lp);
    lp.connect(pan);
    pan.connect(g);
    g.connect(chain.dryBus);
    g.connect(chain.reverbSend);

    osc.start(start);
    osc.stop(end + 0.05);
  });

  playSilkAirSweep(ctx, chain, t0 + T.sweepStart, T.sweepDuration, 420, 1950, 0.065);

  playWarmFeltVoice(ctx, chain, t0 + T.accentBar, 261.63, 0.10, 1.5, -0.2, 1600);
  playWarmFeltVoice(ctx, chain, t0 + T.kickerAppear, 349.23, 0.11, 1.6, 0.2, 1900);
  playWarmFeltVoice(ctx, chain, t0 + T.headlineLine1, 440.0, 0.13, 1.8, -0.18, 2300);

  [349.23, 440.0, 523.25, 659.25, 783.99].forEach((f, idx) => {
    playWarmFeltVoice(
      ctx,
      chain,
      t0 + T.headlineLine2 + idx * 0.038,
      f,
      0.105,
      2.3,
      (idx - 2) * 0.16,
      3000
    );
  });

  playWarmFeltVoice(ctx, chain, t0 + T.aiTaglineAppear, 1046.5, 0.065, 1.65, 0.12, 3500);
  playWarmFeltVoice(ctx, chain, t0 + T.aiTaglineAppear + 0.05, 1567.98, 0.045, 1.55, -0.12, 3600);

  playWarmFeltVoice(ctx, chain, t0 + T.ctaAppear, 349.23, 0.095, 1.45, -0.1, 2000);
  playWarmFeltVoice(ctx, chain, t0 + T.ctaAppear + 0.03, 523.25, 0.085, 1.45, 0.1, 2200);
}

/**
 * Rich bowed cello / noble French-horn voice with warm body resonance
 */
function playOrchestralHornCelloVoice(
  ctx: AudioContext,
  chain: OutputChain,
  start: number,
  end: number,
  freqStart: number,
  freqResolve: number,
  resolveAt: number,
  pan: number,
  detune: number,
  peak: number
) {
  const oscSaw = ctx.createOscillator();
  const oscTri = ctx.createOscillator();
  const bodyFilter = ctx.createBiquadFilter();
  const formant = ctx.createBiquadFilter();
  const panner = ctx.createStereoPanner();
  const g = ctx.createGain();

  oscSaw.type = 'sawtooth';
  oscSaw.detune.setValueAtTime(detune, start);
  oscSaw.frequency.setValueAtTime(freqStart, start);
  if (freqResolve !== freqStart) {
    oscSaw.frequency.setValueAtTime(freqStart, resolveAt - 0.04);
    oscSaw.frequency.exponentialRampToValueAtTime(freqResolve, resolveAt + 0.06);
  }

  oscTri.type = 'triangle';
  oscTri.detune.setValueAtTime(-detune * 0.7, start);
  oscTri.frequency.setValueAtTime(freqStart, start);
  if (freqResolve !== freqStart) {
    oscTri.frequency.setValueAtTime(freqStart, resolveAt - 0.04);
    oscTri.frequency.exponentialRampToValueAtTime(freqResolve, resolveAt + 0.06);
  }

  // Warm French-horn / cello wood-brass formant around 520 Hz
  formant.type = 'peaking';
  formant.frequency.setValueAtTime(520, start);
  formant.Q.setValueAtTime(1.2, start);
  formant.gain.setValueAtTime(4.5, start);

  bodyFilter.type = 'lowpass';
  bodyFilter.Q.setValueAtTime(0.95, start);
  bodyFilter.frequency.setValueAtTime(260, start);
  bodyFilter.frequency.exponentialRampToValueAtTime(920, resolveAt - 0.08);
  bodyFilter.frequency.exponentialRampToValueAtTime(2250, resolveAt + 0.24);
  bodyFilter.frequency.exponentialRampToValueAtTime(460, end);

  panner.pan.setValueAtTime(pan, start);

  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(peak * 0.55, start + 0.45);
  g.gain.linearRampToValueAtTime(peak, resolveAt + 0.14);
  g.gain.exponentialRampToValueAtTime(0.0001, end);

  oscSaw.connect(formant);
  oscTri.connect(formant);
  formant.connect(bodyFilter);
  bodyFilter.connect(panner);
  panner.connect(g);
  g.connect(chain.dryBus);
  g.connect(chain.reverbSend);

  oscSaw.start(start);
  oscTri.start(start);
  oscSaw.stop(end + 0.06);
  oscTri.stop(end + 0.06);
}

/**
 * PRESET 2 — SYMPHONY (Grand Orchestral Cello/Horn Fifths -> Sunlit Dadd9 Resolution + Concert Grand)
 */
function scheduleSymphonyPreset(ctx: AudioContext, t0: number, T: SosIntroTimeline) {
  const chain = createMasterChain(ctx, t0, T.completeAt, 0.54);

  // Beat 1 (0.06s): Soft orchestral concert timpani / contrabass swell on D1/D2 (36.71Hz & 73.42Hz)
  {
    const start = t0 + T.iconAppear;
    const timp = ctx.createOscillator();
    const timpFilter = ctx.createBiquadFilter();
    const timpGain = ctx.createGain();

    timp.type = 'sine';
    timp.frequency.setValueAtTime(82.41, start);
    timp.frequency.exponentialRampToValueAtTime(36.71, start + 0.32);

    timpFilter.type = 'lowpass';
    timpFilter.frequency.setValueAtTime(160, start);

    timpGain.gain.setValueAtTime(0.0001, start);
    timpGain.gain.linearRampToValueAtTime(0.26, start + 0.028);
    timpGain.gain.exponentialRampToValueAtTime(0.0001, start + 1.55);

    timp.connect(timpFilter);
    timpFilter.connect(timpGain);
    timpGain.connect(chain.dryBus);
    timpGain.connect(chain.reverbSend);
    timp.start(start);
    timp.stop(start + 1.6);
  }

  // Noble orchestral cello & French-horn choir: Dsus2/Dm9 gliding into triumphant Dadd9 on "End to end."
  const resolveAt = t0 + T.headlineLine2;
  const endAt = t0 + T.completeAt + 0.45;
  const ensemble = [
    { fs: 73.42, fr: 73.42, p: 0.0, det: -4, pk: 0.115 },     // D2 Contrabass
    { fs: 146.83, fr: 146.83, p: -0.38, det: -6, pk: 0.085 }, // D3 Cello I
    { fs: 220.0, fr: 220.0, p: 0.38, det: 6, pk: 0.082 },     // A3 Horn I
    { fs: 293.66, fr: 293.66, p: -0.24, det: 5, pk: 0.075 },  // D4 Viola
    { fs: 329.63, fr: 329.63, p: 0.24, det: -5, pk: 0.072 },  // E4 9th suspension
    { fs: 349.23, fr: 369.99, p: -0.14, det: 4, pk: 0.078 },  // F4 -> F#4 Picardy sunlight lift!
    { fs: 440.0, fr: 440.0, p: 0.14, det: -4, pk: 0.072 },    // A4 Violin harmonic
  ];

  ensemble.forEach((v) =>
    playOrchestralHornCelloVoice(
      ctx,
      chain,
      t0 + T.iconAppear + 0.08,
      endAt,
      v.fs,
      v.fr,
      resolveAt,
      v.p,
      v.det,
      v.pk
    )
  );

  // Beat 2B (0.44s): Concert grand A3 + E4 fifth
  playWarmFeltVoice(ctx, chain, t0 + T.accentBar, 220.0, 0.10, 1.6, -0.22, 1800);
  playWarmFeltVoice(ctx, chain, t0 + T.accentBar + 0.04, 329.63, 0.09, 1.6, 0.22, 2000);

  // Beat 3 (0.78s): "Sales Operations System" — Noble D4 + A4
  playWarmFeltVoice(ctx, chain, t0 + T.kickerAppear, 293.66, 0.11, 1.75, -0.18, 2100);
  playWarmFeltVoice(ctx, chain, t0 + T.kickerAppear + 0.035, 440.0, 0.10, 1.75, 0.18, 2300);

  // Beat 4A (1.18s): "One intelligence." — Resonant concert-grand Bbmaj7 -> Asus4 tension
  playWarmFeltVoice(ctx, chain, t0 + T.headlineLine1, 116.54, 0.13, 1.85, 0.0, 1900); // Bb2
  playWarmFeltVoice(ctx, chain, t0 + T.headlineLine1 + 0.03, 293.66, 0.11, 1.85, -0.22, 2400); // D4
  playWarmFeltVoice(ctx, chain, t0 + T.headlineLine1 + 0.06, 440.0, 0.11, 1.85, 0.22, 2600); // A4

  // Beat 4B (1.66s): "End to end." — Sunlit Dadd9 orchestral & concert-harp bloom
  [146.83, 293.66, 369.99, 440.0, 587.33, 659.25, 739.99].forEach((f, idx) => {
    playWarmFeltVoice(
      ctx,
      chain,
      resolveAt + idx * 0.032,
      f,
      idx === 0 ? 0.14 : 0.095,
      2.45,
      (idx - 3) * 0.13,
      3200
    );
  });

  // Beat 5 (2.14s): "AI-POWERED" — Golden high harmonic A5 + D6
  playWarmFeltVoice(ctx, chain, t0 + T.aiTaglineAppear, 880.0, 0.065, 1.7, -0.14, 3400);
  playWarmFeltVoice(ctx, chain, t0 + T.aiTaglineAppear + 0.045, 1174.66, 0.052, 1.7, 0.16, 3600);

  // Beat 6 (2.50s): "Open Workspace" — Grounded D4 + A4 concert cadence
  playWarmFeltVoice(ctx, chain, t0 + T.ctaAppear, 293.66, 0.095, 1.55, -0.08, 2100);
  playWarmFeltVoice(ctx, chain, t0 + T.ctaAppear + 0.03, 440.0, 0.085, 1.55, 0.08, 2300);
}

/**
 * PRESET 3 — OBSIDIAN (Dark Luxury CS-80 Analog Brass-Pad & Sub-Bass Glide in Cm9 -> Abmaj9 -> Ebmaj9)
 */
function scheduleObsidianPreset(ctx: AudioContext, t0: number, T: SosIntroTimeline) {
  const chain = createMasterChain(ctx, t0, T.completeAt, 0.46);

  // Beat 1 (0.05s): Deep precision titanium sub-glide (C2 65.41Hz -> Ab1 51.91Hz -> Eb1 38.89Hz)
  {
    const start = t0 + T.iconAppear;
    const end = t0 + T.completeAt + 0.25;
    const sub = ctx.createOscillator();
    const subHarm = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();

    sub.type = 'sine';
    sub.frequency.setValueAtTime(65.41, start); // C2
    sub.frequency.exponentialRampToValueAtTime(51.91, t0 + T.headlineLine1); // Ab1
    sub.frequency.exponentialRampToValueAtTime(38.89, t0 + T.headlineLine2 + 0.06); // Eb1

    subHarm.type = 'triangle';
    subHarm.frequency.setValueAtTime(130.81, start);
    subHarm.frequency.exponentialRampToValueAtTime(103.83, t0 + T.headlineLine1);
    subHarm.frequency.exponentialRampToValueAtTime(77.78, t0 + T.headlineLine2 + 0.06);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(190, start);
    lp.frequency.exponentialRampToValueAtTime(340, t0 + T.headlineLine2);

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(0.24, start + 0.06);
    g.gain.setValueAtTime(0.21, t0 + T.aiTaglineAppear);
    g.gain.exponentialRampToValueAtTime(0.0001, end);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.32, start);

    sub.connect(lp);
    subHarm.connect(harmGain);
    harmGain.connect(lp);
    lp.connect(g);
    g.connect(chain.dryBus);

    sub.start(start);
    subHarm.start(start);
    sub.stop(end + 0.05);
    subHarm.stop(end + 0.05);
  }

  // Vangelis CS-80 velvet analog synth-brass pad with slow stereo filter sweep
  const cs80Voices = [
    { f1: 130.81, f2: 103.83, f3: 155.56, p: -0.36, det: -8, pk: 0.082 }, // C3 -> Ab2 -> Eb3
    { f1: 196.0, f2: 207.65, f3: 233.08, p: 0.36, det: 8, pk: 0.08 },     // G3 -> Ab3 -> Bb3
    { f1: 233.08, f2: 261.63, f3: 311.13, p: -0.22, det: 5, pk: 0.076 },  // Bb3 -> C4 -> Eb4
    { f1: 293.66, f2: 311.13, f3: 392.0, p: 0.22, det: -6, pk: 0.075 },   // D4 -> Eb4 -> G4
    { f1: 311.13, f2: 392.0, f3: 466.16, p: 0.0, det: 4, pk: 0.074 },     // Eb4 -> G4 -> Bb4
  ];

  cs80Voices.forEach(({ f1, f2, f3, p, det, pk }) => {
    const start = t0 + T.sweepStart - 0.06;
    const end = t0 + T.completeAt + 0.35;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const pan = ctx.createStereoPanner();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc.detune.setValueAtTime(det, start);
    osc.frequency.setValueAtTime(f1, start);
    osc.frequency.exponentialRampToValueAtTime(f2, t0 + T.headlineLine1 + 0.05);
    osc.frequency.exponentialRampToValueAtTime(f3, t0 + T.headlineLine2 + 0.08);

    lp.type = 'lowpass';
    lp.Q.setValueAtTime(2.2, start);
    lp.frequency.setValueAtTime(240, start);
    lp.frequency.exponentialRampToValueAtTime(980, t0 + T.headlineLine1);
    lp.frequency.exponentialRampToValueAtTime(2450, t0 + T.headlineLine2 + 0.16);
    lp.frequency.exponentialRampToValueAtTime(360, end);

    pan.pan.setValueAtTime(p, start);

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(pk * 0.65, t0 + T.kickerAppear);
    g.gain.linearRampToValueAtTime(pk, t0 + T.headlineLine2 + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(lp);
    lp.connect(pan);
    pan.connect(g);
    g.connect(chain.dryBus);
    g.connect(chain.reverbSend);

    osc.start(start);
    osc.stop(end + 0.05);
  });

  // Futuristic low-mid air glide across laser shutter
  playSilkAirSweep(ctx, chain, t0 + T.sweepStart, T.sweepDuration, 320, 1650, 0.07);

  // Crystalline dark-glass resonators locked to each visual shutter beat
  playWarmFeltVoice(ctx, chain, t0 + T.accentBar, 311.13, 0.10, 1.35, -0.24, 1750); // Eb4
  playWarmFeltVoice(ctx, chain, t0 + T.kickerAppear, 392.0, 0.105, 1.45, 0.24, 2000); // G4

  // Beat 4A (1.06s): "One intelligence." — Mysterious Abmaj9 glass chord
  playWarmFeltVoice(ctx, chain, t0 + T.headlineLine1, 207.65, 0.12, 1.75, -0.18, 2200);
  playWarmFeltVoice(ctx, chain, t0 + T.headlineLine1 + 0.03, 466.16, 0.105, 1.75, 0.18, 2500);

  // Beat 4B (1.48s): "End to end." — Luminous Ebmaj9#11 obsidian-to-light bloom (Eb, G, Bb, D, F, A)
  [155.56, 311.13, 466.16, 587.33, 698.46].forEach((f, idx) => {
    playWarmFeltVoice(
      ctx,
      chain,
      t0 + T.headlineLine2 + idx * 0.028,
      f,
      idx === 0 ? 0.135 : 0.095,
      2.2,
      (idx - 2) * 0.17,
      2900
    );
  });

  // Beat 5 (1.94s): "AI-POWERED" — Precision high octave Bb5 + Eb6
  playWarmFeltVoice(ctx, chain, t0 + T.aiTaglineAppear, 932.33, 0.068, 1.5, -0.16, 3300);
  playWarmFeltVoice(ctx, chain, t0 + T.aiTaglineAppear + 0.04, 1244.51, 0.055, 1.5, 0.16, 3500);

  // Beat 6 (2.28s): "Open Workspace" — Deep Eb4 + Bb4 titanium lock
  playWarmFeltVoice(ctx, chain, t0 + T.ctaAppear, 311.13, 0.095, 1.4, -0.08, 1950);
  playWarmFeltVoice(ctx, chain, t0 + T.ctaAppear + 0.025, 466.16, 0.085, 1.4, 0.08, 2150);
}

/**
 * Synchronously schedules the selected preset at `ctx.currentTime + 0.03s`.
 */
export function scheduleSosIntroSoundNow(
  preset: SosIntroPreset = getSavedSosIntroPreset()
): boolean {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
    return false;
  }
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') {
    return false;
  }

  stopSosIntroSound();

  const t0 = ctx.currentTime + SCHEDULE_AHEAD_SEC;
  const T = SOS_INTRO_TIMELINES[preset] || SOS_INTRO_TIMELINES.cinema;

  if (preset === 'symphony') {
    scheduleSymphonyPreset(ctx, t0, T);
  } else if (preset === 'obsidian') {
    scheduleObsidianPreset(ctx, t0, T);
  } else {
    scheduleCinemaPreset(ctx, t0, T);
  }

  return true;
}

export async function playSosIntroSound(
  preset: SosIntroPreset = getSavedSosIntroPreset()
): Promise<boolean> {
  const ok = await unlockSosAudioContext();
  if (!ok) return false;
  return scheduleSosIntroSoundNow(preset);
}

export async function playSosEnterSound(): Promise<void> {
  stopSosIntroSound();
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return;
    }
  }

  if (ctx.state !== 'running') return;

  const now = ctx.currentTime + 0.01;
  const chain = createMasterChain(ctx, now, 0.65, 0.30);

  playWarmFeltVoice(ctx, chain, now, 349.23, 0.12, 0.45, -0.15, 2200);
  playWarmFeltVoice(ctx, chain, now + 0.045, 523.25, 0.11, 0.52, 0.15, 2600);
  playWarmFeltVoice(ctx, chain, now + 0.09, 698.46, 0.095, 0.6, 0.0, 3000);
}
