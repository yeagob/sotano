// Sound effects synthesised with WebAudio: zero audio files, zero licensing headaches.

import { fx } from '../core/fx';

let ctx: AudioContext | null = null;
let master: GainNode;

let masterTarget = 0.35;
/** The volume the world wants now (silence: nothing), eased in `easeMaster`. */
export function setMasterTarget(v: number) { masterTarget = v; }
export function easeMaster(dt: number) {
  if (!ctx) return;
  master.gain.value += (masterTarget - master.gain.value) * (1 - Math.exp(-2 * dt));
}

/** The dimension has its own sound (src/realms/dimension.ts): the game's is held while it is open, and given back after. */
export function suspendAudio() { if (ctx && ctx.state === 'running') void ctx.suspend(); }
export function resumeAudio() { if (ctx && ctx.state === 'suspended') void ctx.resume(); }

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.35;
  // the slow's low-pass sits after the master; open at the Nyquist frequency (a Butterworth curve, flat) it is off
  slowFilter = ctx.createBiquadFilter();
  slowFilter.type = 'lowpass';
  slowFilter.Q.value = Math.SQRT1_2;
  slowFilter.frequency.value = ctx.sampleRate / 2;
  master.connect(slowFilter).connect(ctx.destination);
  slowScale = 1;
}

/** Walk Slowly (docs/design/built/practices/body/WALK-SLOWLY.md): the low-pass cutoff while the world runs slowed. */
export const SLOW_CUTOFF = 900;
let slowFilter: BiquadFilterNode | null = null;
let slowScale = 1;
let voicePitch = 1;

/** What the sound does at a world time scale: at 1 nothing (pitch 1, no cutoff); below 1 every voice is pitched down by the
 *  scale and lasts 1 / scale as long, and the mix is low-passed at SLOW_CUTOFF. */
export function slowSound(scale: number): { pitch: number; cutoff: number | null } {
  return scale < 1 ? { pitch: scale, cutoff: SLOW_CUTOFF } : { pitch: 1, cutoff: null };
}

/** The world's time scale this frame (Game.frame): the sound follows it. Only a change touches the filter. */
export function setWorldTimeScale(scale: number) {
  const s = slowSound(scale);
  voicePitch = s.pitch;
  if (scale === slowScale) return;
  slowScale = scale;
  if (!ctx || !slowFilter) return;
  slowFilter.frequency.cancelScheduledValues(ctx.currentTime);
  slowFilter.frequency.setTargetAtTime(s.cutoff ?? ctx.sampleRate / 2, ctx.currentTime, 0.08);
}

/** The pitch every voice is played at now (1 unless the world is slowed). */
export function soundPitch() { return voicePitch; }

/** The context once audio is unlocked, else null: for sound parts that synthesise their own voices (src/audio/sky/). */
export function audioContext(): AudioContext | null { return ctx; }

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, out: AudioNode = master) {
  if (!ctx) return;
  if (voicePitch !== 1) { freq *= voicePitch; dur /= voicePitch; }
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + dur);
}

/** Band-passed noise. `attack` > 0 fades the onset in: without it the buffer starts at full level and
 *  the speaker clicks on the first sample, which is wrong for a sound that repeats (a gust, not a tick). */
function noise(dur: number, vol: number, freq: number, q = 1, out: AudioNode = master, attack = 0) {
  if (!ctx) return;
  if (voicePitch !== 1) { freq *= voicePitch; dur /= voicePitch; attack /= voicePitch; }
  const t = ctx.currentTime;
  const len = Math.ceil(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (fx.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  if (attack > 0) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
  } else {
    g.gain.setValueAtTime(vol, t);
  }
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t);
}

const jitter = (f: number) => f * (0.92 + fx.random() * 0.16);

function panned(pan: number): AudioNode {
  if (!ctx || pan === 0) return master;
  const p = ctx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(master);
  return p;
}

export const sfx = {
  shoot: () => tone(jitter(520), 0.09, 'sine', 0.25, 0.6),
  hit: (tier: number) => noise(0.06, 0.25, jitter(1800 - tier * 350), 2),
  break: (tier: number) => { noise(0.22, 0.5, jitter(900 - tier * 150), 0.8); tone(jitter(140), 0.15, 'triangle', 0.25, 0.5); },
  pickup: () => { tone(660, 0.07, 'square', 0.12); setTimeout(() => tone(990, 0.09, 'square', 0.12), 60); },
  kick: () => { noise(0.1, 0.5, 300, 1); tone(110, 0.12, 'sine', 0.4, 0.5); },
  place: () => { noise(0.08, 0.4, 500, 1.5); tone(200, 0.08, 'triangle', 0.2, 0.7); },
  denied: () => tone(160, 0.12, 'square', 0.12, 0.8),
  select: () => tone(880, 0.05, 'triangle', 0.1),
  mend: () => tone(jitter(700), 0.09, 'sine', 0.1, 1.4),
  /** A block breaks against your head: a dull knock and a little upward chirp. */
  headbutt: () => { noise(0.12, 0.45, jitter(420), 1.2); tone(jitter(380), 0.14, 'square', 0.1, 1.9); },
};

export const sfx2 = {
  boom: () => { noise(0.5, 0.8, 140, 0.6); tone(70, 0.4, 'sine', 0.6, 0.4); },
  door: () => { noise(0.35, 0.18, 260, 2); tone(90, 0.3, 'sawtooth', 0.05, 1.4); },
  unlock: () => { tone(880, 0.06, 'square', 0.1); setTimeout(() => tone(660, 0.1, 'square', 0.1), 70); },
  key: () => { tone(1320, 0.08, 'triangle', 0.15); setTimeout(() => tone(1760, 0.12, 'triangle', 0.15), 80); },
  item: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.16), i * 90)),
  descend: () => { tone(330, 0.5, 'sine', 0.25, 0.3); noise(0.6, 0.2, 200, 0.7); },
  /** Cut Ties with Toxic Relationships: a quick airy cut. */
  swish: () => { noise(0.14, 0.35, jitter(2600), 1.4); tone(jitter(900), 0.1, 'sine', 0.08, 0.5); },
  /** A charge is full: a small clear bell. */
  charged: () => { tone(1175, 0.18, 'triangle', 0.12); setTimeout(() => tone(1568, 0.25, 'triangle', 0.1), 70); },
  /** Remember Breathing: the held breath let out, a warm sustained roar for the beam's second. */
  beam: () => { tone(110, 1.0, 'sawtooth', 0.09, 0.9); tone(220, 1.0, 'sine', 0.14, 1.05); noise(1.0, 0.18, 700, 0.7); },
  /** One Clear Cut: a deep, long sweep. */
  greatcut: () => { noise(0.5, 0.5, 1400, 0.6); tone(160, 0.5, 'sawtooth', 0.1, 0.5); tone(80, 0.6, 'sine', 0.3, 0.6); },
};

/**
 * Spatial sound (BESTIARY §2.3): a 3D panner at each source, with the listener on the camera.
 * Sounds meant to be found start with a transient (a click, a crack) so the ear can locate the onset.
 */
function panner(x: number, y: number, z: number): AudioNode | null {
  if (!ctx) return null;
  const p = ctx.createPanner();
  p.panningModel = 'HRTF';
  p.distanceModel = 'inverse';
  p.refDistance = 2;
  p.rolloffFactor = 1;
  p.maxDistance = 24;
  place(p, x, y, z);
  p.connect(master);
  return p;
}

/**
 * Firefox has no positionX/forwardX AudioParams on panners and listeners (it still has setPosition and
 * setOrientation). Reading a missing one threw inside the frame loop and froze the game, so both paths are kept.
 */
export function place(node: PannerNode | AudioListener, x: number, y: number, z: number) {
  if (node.positionX) { node.positionX.value = x; node.positionY.value = y; node.positionZ.value = z; }
  else node.setPosition(x, y, z);
}

export const spatial = {
  /** The listener is the camera: its position and where it looks. */
  listener(x: number, y: number, z: number, dx: number, dz: number) {
    if (!ctx) return;
    const l = ctx.listener;
    place(l, x, y, z);
    if (l.forwardX) {
      l.forwardX.value = dx; l.forwardY.value = 0; l.forwardZ.value = dz;
      l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0;
    } else l.setOrientation(dx, 0, dz, 0, 1, 0);
  },
  /** An omen opens: a short click, then a hum that rises from the floor and falls from a ceiling. */
  omenHum(x: number, y: number, z: number, kind: 'floor' | 'wall' | 'ceiling') {
    const out = panner(x, y, z);
    noise(0.03, 0.3, 3000, 3, out ?? master);
    if (kind === 'floor') tone(jitter(140), 1.0, 'sine', 0.16, 1.4, out ?? master);
    else if (kind === 'ceiling') tone(jitter(260), 1.0, 'sine', 0.16, 0.85, out ?? master);
    else tone(jitter(180), 1.0, 'sine', 0.14, 1.0, out ?? master);
  },
  /** The crack opens and the projection breaks out of the room. */
  breach(x: number, y: number, z: number) {
    const out = panner(x, y, z);
    noise(0.12, 0.5, jitter(900), 1.5, out ?? master);
    tone(jitter(220), 0.2, 'square', 0.1, 0.5, out ?? master);
  },
  /** A door slams shut at its own place in the room. */
  slam(x: number, y: number, z: number) {
    const out = panner(x, y, z);
    noise(0.35, 0.6, 160, 0.7, out ?? master);
    tone(60, 0.3, 'sawtooth', 0.4, 0.6, out ?? master);
  },
  cue(kind: string, x: number, y: number, z: number) {
    const out = panner(x, y, z) ?? master;
    switch (kind) {
      case 'line': noise(0.04, 0.35, 3200, 3, out); tone(jitter(300), 0.5, 'sawtooth', 0.06, 0.6, out); break;
      case 'ring': noise(0.1, 0.4, 260, 1.2, out); tone(jitter(90), 0.8, 'sine', 0.2, 1.3, out); break;
      case 'field': tone(jitter(330), 0.9, 'sine', 0.08, 1.1, out); tone(jitter(495), 0.9, 'sine', 0.05, 1.1, out); break;
      // a pull is a gust that draws in: it swells over 0.3 s, so the release is never a click
      case 'pull': noise(0.9, 0.12, 700, 0.6, out, 0.3); break;
      case 'sweep': noise(0.6, 0.3, 180, 0.8, out); tone(jitter(120), 0.7, 'triangle', 0.1, 1.2, out); break;
      case 'bolt': noise(0.02, 0.4, 4500, 4, out); break;
      case 'leap': noise(0.06, 0.4, 500, 1.5, out); tone(jitter(200), 0.15, 'square', 0.08, 0.6, out); break;
      case 'hide': noise(0.2, 0.25, 220, 1, out); break;
      case 'chirp': tone(jitter(2100), 0.07, 'sine', 0.05, 1.3, out); tone(jitter(2100), 0.07, 'sine', 0.04, 1.2, out); break;
      case 'phase': tone(jitter(440), 1.2, 'sine', 0.1, 1.3, out); tone(jitter(660), 1.2, 'sine', 0.06, 1.2, out); break;
      // a boss winds up: a short rising growl, so the stop before an attack is heard as well as seen
      case 'windup': tone(jitter(110), 0.45, 'sawtooth', 0.07, 2.2, out); noise(0.3, 0.12, 400, 1.6, out); break;
      // a heavy impact: a deep thud under a crack of stone
      case 'quake': noise(0.35, 0.5, 140, 0.7, out); tone(jitter(55), 0.5, 'sine', 0.35, 0.5, out); break;
      // a Red projection released and the rest of its room falters: two soft tones that sink (tiers.ts)
      case 'falter': tone(jitter(392), 0.7, 'sine', 0.07, 0.6, out); tone(jitter(294), 0.8, 'triangle', 0.05, 0.55, out); break;
      default: noise(0.05, 0.3, 800, 1, out);
    }
  },
  /** Before a later wave: a low, unpositioned swell that says more are coming. */
  swell() {
    tone(110, 1.5, 'sine', 0.14, 1.6);
    tone(165, 1.5, 'triangle', 0.08, 1.5);
  },
};

/** A bell's fundamental and partials (ratio, share of the level, share of the length): a struck bar's inharmonic set. */
const CELESTIAL = { freq: 1318.5, vol: 0.06, dur: 3.2, partials: [[1, 1, 1], [2.76, 0.22, 0.45], [5.4, 0.08, 0.25]] } as const;

function celestialStrike(at: number) {
  if (!ctx) return;
  const t = ctx.currentTime + Math.max(0, at);
  for (const [ratio, share, len] of CELESTIAL.partials) {
    const o = ctx.createOscillator(), g = ctx.createGain(), dur = CELESTIAL.dur * len;
    o.type = 'sine';
    o.frequency.setValueAtTime(CELESTIAL.freq * ratio, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(CELESTIAL.vol * share, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
}

/** A soft bell for the guided breath: it swells in over 60 ms (never a click) and fades over its length. */
function bellTone(freq: number, dur: number, vol: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.06);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur);
}

export const sfx3 = {
  /** The guided breath's cue at each step, heard with closed eyes: rising for an in-breath, lower for an
   *  out-breath, a plain tone to settle, and two notes when the time is up. Gentle, never urgent. */
  bell: (kind: 'in' | 'out' | 'rest' | 'end') => {
    const f = kind === 'in' ? 528 : kind === 'out' ? 396 : 440;
    bellTone(f * (0.99 + fx.random() * 0.02), 1.6, 0.06);
    bellTone(f * 2, 1.0, 0.015);
    if (kind === 'end') setTimeout(() => bellTone(660, 2, 0.05), 400);
  },
  hurt: (pan = 0) => { const out = panned(pan); tone(jitter(220), 0.18, 'square', 0.18, 0.5, out); noise(0.12, 0.3, 600, 1, out); tone(jitter(90), 0.14, 'sine', 0.3, 0.6, out); },
  heal: () => { tone(523, 0.12, 'sine', 0.15); setTimeout(() => tone(784, 0.16, 'sine', 0.15), 90); },
  bombPickup: () => { tone(330, 0.08, 'square', 0.12); setTimeout(() => tone(440, 0.1, 'square', 0.12), 60); },
  /** Lucid Dream starts: a soft low swell that opens upward, the walls going thin. */
  phaseStart: () => { tone(196, 0.5, 'sine', 0.12, 2); setTimeout(() => tone(392, 0.6, 'sine', 0.1, 1.5), 140); },
  /** The last second of a phase: one soft tick. */
  phaseTick: () => tone(880, 0.05, 'triangle', 0.08),
  fuse: () => noise(0.25, 0.12, 4000, 4),
  spawn: () => { tone(110, 0.6, 'sine', 0.18, 2.2); noise(0.6, 0.08, 1200, 6); },
  dissolve: () => { noise(0.3, 0.25, 900, 1.2); tone(300, 0.25, 'triangle', 0.12, 0.4); },
  seal: () => { noise(0.4, 0.3, 120, 0.8); tone(70, 0.4, 'sawtooth', 0.08, 0.8); },
  clear: () => [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 110)),
  rumble: () => { noise(1.2, 0.45, 90, 0.6); tone(45, 1.0, 'sine', 0.5, 0.6); },
  /** The deep desert's worm on its way up (owner: a very loud tremor before it appears): a long swelling roar of the
   *  ground, a sub-bass beat under it and a second grinding layer, swelling in from silence (no click). */
  tremor: () => {
    noise(2.8, 0.95, 60, 0.5, master, 0.6);
    noise(2.2, 0.55, 150, 0.7, master, 0.8);
    tone(36, 2.6, 'sine', 0.9, 0.7);
    setTimeout(() => tone(52, 1.8, 'triangle', 0.35, 0.8), 400);
  },
  /** The loaded intention switches (F): a short tick, rising to positive, falling to negative. */
  polarity: (negative: boolean) => tone(negative ? 360 : 620, 0.09, 'triangle', 0.14, negative ? 0.7 : 1.5),
  /** Irimi's dash: a short rush of air that falls away, the body going into the movement. */
  dash: () => { noise(0.18, 0.28, jitter(2400), 1.3); tone(jitter(700), 0.14, 'sine', 0.08, 0.6); },
  /** A missile leaves (Dr. Launcher): a rushing hiss that climbs, warmer when it carries love. */
  launch: (negative: boolean) => { noise(0.35, 0.3, jitter(negative ? 1400 : 2200), 1.1, master, 0.02); tone(jitter(negative ? 140 : 260), 0.3, 'sawtooth', 0.06, 2.2); },
  /** The love explosion: a soft swell and a rising chord instead of a boom. */
  loveBoom: () => { noise(0.45, 0.2, 500, 0.7, master, 0.05); [392, 523, 784].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.12, 1.2), i * 60)); },
  /** A projection turns to your side: a warm, rising pair. */
  converted: () => { tone(523, 0.14, 'sine', 0.14); setTimeout(() => tone(784, 0.2, 'sine', 0.14), 110); },
  /** An achievement is recognised: a soft rising chime, three gentle notes with a long tail. Once per card, never repeated. */
  achievement: () => [523, 659, 880].forEach((f, i) => setTimeout(() => tone(f, 0.9, 'sine', 0.07, 1.04), i * 170)),
  /** The ending of illumination: the celestial bells, one high calm strike at each of `times` (seconds from now; the
   *  timings are ASCENSION's, totality/ascension.ts). Each strike swells in and rings out with two inharmonic partials. */
  celestialBells: (times: readonly number[]) => { for (const at of times) celestialStrike(at); },
  /** An ally turns hostile again: a cold, falling pair. */
  relapsed: () => { tone(330, 0.16, 'triangle', 0.16, 0.6); setTimeout(() => tone(220, 0.25, 'triangle', 0.14, 0.7), 110); },
  judge: () => tone(880, 0.12, 'sawtooth', 0.06, 0.5),
  death: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.2), i * 220)),
  /** The boss's practice appears: a rising, open chord. */
  reveal: () => [392, 587, 784, 1175].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.12), i * 120)),
  /** Water meets fire or lava: a hiss of steam (louder for a quench). */
  hiss: (big: boolean) => { noise(big ? 0.6 : 0.3, big ? 0.35 : 0.18, jitter(5200), 0.7); if (big) tone(jitter(180), 0.3, 'sine', 0.08, 0.6); },
  /** Something catches fire: a soft whump and a crackle. */
  catch: () => { noise(0.25, 0.3, jitter(380), 0.9); setTimeout(() => noise(0.08, 0.15, jitter(3000), 3), 90); },
  /** Into the water: a splash. */
  splash: () => { noise(0.35, 0.35, jitter(900), 0.6); tone(jitter(240), 0.15, 'sine', 0.1, 0.5); },
  /** Out of breath: a dull bubble. */
  gulp: () => tone(jitter(150), 0.18, 'sine', 0.2, 1.8),
  creak: () => { tone(jitter(140), 0.35, 'sawtooth', 0.05, 1.8); noise(0.3, 0.12, jitter(700), 3); },
  spit: () => { tone(jitter(420), 0.09, 'sine', 0.16, 2.2); noise(0.05, 0.12, jitter(2400), 2); },
  /** R: a soft breath out as the screen goes dark. */
  restart: () => { tone(294, 0.6, 'sine', 0.14, 0.5); noise(0.5, 0.08, 500, 0.8); },
  fov: (wider: boolean) => tone(wider ? 660 : 520, 0.06, 'triangle', 0.08, wider ? 1.3 : 0.8),
};

let echoWet: GainNode | null = null;

function ensureEcho(): GainNode | null {
  if (!ctx) return null;
  if (echoWet) return echoWet;
  const delay = ctx.createDelay(1), feedback = ctx.createGain(), tint = ctx.createBiquadFilter();
  echoWet = ctx.createGain();
  delay.delayTime.value = 0.27;
  feedback.gain.value = 0.45;
  tint.type = 'lowpass'; tint.frequency.value = 1800;
  echoWet.gain.value = 0;
  master.connect(delay);
  delay.connect(tint).connect(feedback).connect(delay);
  tint.connect(echoWet).connect(ctx.destination);
  return echoWet;
}

export function setEcho(on: boolean) {
  const wet = ensureEcho();
  if (!wet || !ctx) return;
  wet.gain.cancelScheduledValues(ctx.currentTime);
  wet.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, on ? 0.15 : 0.6);
}

const STAR_THEME = [659, 784, 988, 784, 880, 1047, 880, 740];
let starNext = 0, starStep = 0;

export function starTheme(on: boolean) {
  if (!ctx) return;
  const now = ctx.currentTime;
  if (!on) { starNext = 0; starStep = 0; return; }
  if (starNext < now) starNext = now + 0.02;
  while (starNext < now + 0.12) {
    const at = starNext, f = STAR_THEME[starStep % STAR_THEME.length];
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(starStep % 4 === 0 ? 0.07 : 0.045, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
    o.connect(g).connect(master);
    o.start(at); o.stop(at + 0.17);
    starStep++;
    starNext += 0.15;
  }
}

/** Kairos (#123): a slow heartbeat while time is stopped, a bright chime on the start, a low fall on the release. */
export const sfxKairos = {
  beat: () => { tone(60, 0.16, 'sine', 0.22); setTimeout(() => tone(52, 0.12, 'sine', 0.14), 170); },
  start: () => { tone(330, 0.5, 'sine', 0.14); setTimeout(() => tone(660, 0.8, 'sine', 0.1), 120); },
  mark: () => tone(1046, 0.08, 'triangle', 0.12),
  release: () => { tone(880, 0.12, 'triangle', 0.14); tone(262, 0.5, 'sine', 0.2, -90); },
};

export const sfxHeart = {
  blue: () => { tone(587, 0.14, 'sine', 0.14); setTimeout(() => tone(880, 0.2, 'sine', 0.12), 90); },
  black: () => { tone(330, 0.14, 'sine', 0.14); setTimeout(() => tone(165, 0.3, 'sine', 0.13), 100); },
  /** The black heart's aura touching projections (#178): a soft, low hiss that swells in from silence, at most once a second. */
  blackAura: () => { noise(0.24, 0.12, jitter(380), 1.1, master, 0.05); noise(0.3, 0.05, jitter(140), 0.8, master, 0.08); },
  stone: () => { noise(0.14, 0.35, 700, 1.4); tone(196, 0.25, 'triangle', 0.16, 1.2); setTimeout(() => tone(988, 0.2, 'triangle', 0.06), 120); },
  stoneHit: () => { noise(0.1, 0.35, jitter(1100), 2); tone(jitter(150), 0.12, 'square', 0.08, 0.7); },
  blood: () => { tone(98, 0.18, 'sine', 0.3, 0.8); setTimeout(() => tone(110, 0.22, 'sine', 0.26, 0.8), 260); },
  bloodEnd: () => tone(220, 0.3, 'sine', 0.1, 0.7),
  star: () => [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.13), i * 55)),
  starEnd: () => [1175, 988, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.08), i * 80)),
  berserk: () => { noise(0.7, 0.5, 160, 0.6); tone(55, 0.9, 'sawtooth', 0.18, 1.6); tone(82, 0.9, 'square', 0.08, 1.5); },
  layerLost: () => { noise(0.3, 0.3, 1600, 0.9); tone(523, 0.3, 'triangle', 0.1, 0.5); },
  berserkEnd: () => { tone(110, 0.8, 'sawtooth', 0.1, 0.4); noise(0.6, 0.2, 300, 0.7); },
  reflect: () => { tone(jitter(1400), 0.08, 'square', 0.08, 0.6); noise(0.05, 0.2, 3000, 3); },
};
