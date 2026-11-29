// Sound effects synthesised with WebAudio: zero audio files, zero licensing headaches.
// The design as data (families, reaches, boss voices, motifs, the mute rule, the voice budget) is in ./cues.ts;
// docs/design/built/feel/AUDIO.md is the record.

import { fx } from '../core/fx';
import { isMuted, onMixChange } from './mix';
import {
  BOSS_VOICE, CREATURE_VOICE, MUTE_RATE, SPATIAL_KIND, SPATIAL_PROFILES, easeToward, floorEnterVoice, motifNote, motifOf, muteLevel,
  statTicks, type BossVoice, type Motif, type SpatialReach, type UiCue,
} from './cues';

let ctx: AudioContext | null = null;
let master: GainNode;
/** The effects bus: everything the game plays ends here, and the player's mute (mix.ts) fades it. The meditation app
 *  (meditation.ts) has its own bus to the speakers and is not on it. */
let out: GainNode;
/** One shared noise buffer (white, NOISE_SECONDS long): every noise voice plays a slice of it from a random point. */
let noiseBuf: AudioBuffer | null = null;
const NOISE_SECONDS = 3;

let muted = isMuted('sfx');
onMixChange(() => { muted = isMuted('sfx'); });

let masterTarget = 0.35;
/** The volume the world wants now (silence: nothing), eased in `easeMaster`. */
export function setMasterTarget(v: number) { masterTarget = v; }
/** Every frame: the master eases to the world's volume, and the effects bus to the player's mute switch. */
export function easeMaster(dt: number) {
  if (!ctx) return;
  master.gain.value = easeToward(master.gain.value, masterTarget, 2, dt);
  out.gain.value = easeToward(out.gain.value, muteLevel(muted), MUTE_RATE, dt);
}

/** The dimension has its own sound (src/realms/dimension.ts): the game's is held while it is open, and given back after. */
export function suspendAudio() { if (ctx && ctx.state === 'running') void ctx.suspend(); }
export function resumeAudio() { if (ctx && ctx.state === 'suspended') void ctx.resume(); }

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.35;
  out = ctx.createGain();
  out.gain.value = muteLevel(muted);
  out.connect(ctx.destination);
  // the slow's low-pass sits after the master; open at the Nyquist frequency (a Butterworth curve, flat) it is off
  slowFilter = ctx.createBiquadFilter();
  slowFilter.type = 'lowpass';
  slowFilter.Q.value = Math.SQRT1_2;
  slowFilter.frequency.value = ctx.sampleRate / 2;
  master.connect(slowFilter).connect(out);
  slowScale = 1;
  const len = Math.ceil(ctx.sampleRate * NOISE_SECONDS);
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = fx.random() * 2 - 1;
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

/** The effects bus once audio is unlocked: a sound part with its own level (the sky's entity and Sun, which the
 *  silence's master does not lower) connects here instead of the speakers, so the player's mute reaches it too. */
export function effectsOut(): AudioNode | null { return ctx ? out : null; }

/** Muted and faded out: a new voice would not be heard, so none is built. */
const silent = () => muted && out.gain.value < 0.001;

/** The onset of every tone: a 4 ms ramp, so no voice starts with a click on its first sample. */
const ATTACK = 0.004;

/** One oscillator. `at` delays it on the audio clock (seconds from now), which keeps sequences in time. */
function tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, to: AudioNode = master, at = 0) {
  if (!ctx || silent()) return;
  if (voicePitch !== 1) { freq *= voicePitch; dur /= voicePitch; at /= voicePitch; }
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(ATTACK, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(to);
  o.start(t); o.stop(t + dur + 0.02);
}

/** Filtered noise, a slice of the shared buffer. `attack` > 0 fades the onset in (a gust, not a tick); without it the
 *  onset is 2 ms, still a transient the ear can locate. `shape` is the filter (band-pass unless a cue wants more air or body). */
function noise(dur: number, vol: number, freq: number, q = 1, to: AudioNode = master, attack = 0, at = 0, shape: BiquadFilterType = 'bandpass') {
  if (!ctx || !noiseBuf || silent()) return;
  if (voicePitch !== 1) { freq *= voicePitch; dur /= voicePitch; attack /= voicePitch; at /= voicePitch; }
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = dur >= NOISE_SECONDS;
  const f = ctx.createBiquadFilter();
  f.type = shape; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.max(0.002, attack));
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(to);
  src.start(t, src.loop ? 0 : fx.random() * (NOISE_SECONDS - dur));
  src.stop(t + dur + 0.02);
}

/** Pitch variation so a repeated sound never repeats exactly (the presentation stream, core/fx.ts): ±8 %, or ±3 % for a chime. */
const jitter = (f: number) => f * (0.92 + fx.random() * 0.16);
const nudge = (f: number) => f * (0.97 + fx.random() * 0.06);

function panned(pan: number): AudioNode {
  if (!ctx || pan === 0) return master;
  const p = ctx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(master);
  return p;
}

/** A run of notes on the audio clock: `freqs[i]` starts at `i * step` seconds. */
function notes(freqs: readonly number[], step: number, dur: number, type: OscillatorType, vol: number, slide = 0, to: AudioNode = master, at = 0) {
  freqs.forEach((f, i) => tone(f, dur, type, vol, slide, to, at + i * step));
}

export const sfx = {
  shoot: () => { tone(jitter(520), 0.09, 'sine', 0.25, 0.6); noise(0.03, 0.08, jitter(3200), 2); },
  hit: (tier: number) => { noise(0.06, 0.38, jitter(1800 - tier * 350), 2); tone(jitter(900 - tier * 150), 0.04, 'triangle', 0.06, 0.7); },
  break: (tier: number) => { noise(0.22, 0.45, jitter(900 - tier * 150), 0.8); tone(jitter(140), 0.15, 'triangle', 0.25, 0.5); },
  pickup: () => notes([nudge(660), 990], 0.06, 0.08, 'square', 0.1),
  kick: () => { noise(0.1, 0.36, jitter(300), 1); tone(jitter(110), 0.12, 'sine', 0.3, 0.5); },
  place: () => { noise(0.08, 0.34, jitter(500), 1.5); tone(jitter(200), 0.08, 'triangle', 0.2, 0.7); },
  denied: () => tone(160, 0.12, 'square', 0.1, 0.8),
  select: () => tone(nudge(880), 0.05, 'triangle', 0.1),
  mend: () => tone(jitter(700), 0.09, 'sine', 0.12, 1.4),
  /** A block breaks against your head: a dull knock and a little upward chirp. */
  headbutt: () => { noise(0.12, 0.4, jitter(420), 1.2); tone(jitter(380), 0.14, 'square', 0.08, 1.9); },
};

export const sfx2 = {
  boom: () => { noise(0.5, 0.65, jitter(140), 0.6, master, 0, 0, 'lowpass'); tone(jitter(70), 0.4, 'sine', 0.55, 0.4); noise(0.06, 0.3, 2400, 1); },
  /** A door: a heavy swing and the latch catching at the end. */
  door: () => { noise(0.35, 0.42, jitter(240), 1.4, master, 0.04); tone(85, 0.32, 'sawtooth', 0.1, 1.4); noise(0.03, 0.22, 2400, 2, master, 0, 0.27); },
  unlock: () => notes([nudge(880), 660], 0.07, 0.09, 'square', 0.1),
  key: () => notes([nudge(1320), 1760], 0.08, 0.11, 'triangle', 0.14),
  item: () => notes([523, 659, 784, 1047], 0.09, 0.2, 'triangle', 0.15),
  /** A step down (kept for its callers): a low tone that sinks and a rumble. The floor's own entry is sfxWorld.floor. */
  descend: () => { tone(330, 0.5, 'sine', 0.22, 0.3); noise(0.6, 0.2, 200, 0.7, master, 0.05); },
  /** Cut Ties with Toxic Relationships: a quick airy cut. */
  swish: () => { noise(0.14, 0.3, jitter(2600), 1.4, master, 0.01); tone(jitter(900), 0.1, 'sine', 0.08, 0.5); },
  /** A charge is full: a small clear bell. */
  charged: () => { tone(1175, 0.18, 'triangle', 0.12); tone(1568, 0.25, 'triangle', 0.1, 0, master, 0.07); },
  /** Remember Breathing: the held breath let out, a warm sustained roar for the beam's second. */
  beam: () => { tone(110, 1.0, 'sawtooth', 0.08, 0.9); tone(220, 1.0, 'sine', 0.14, 1.05); noise(1.0, 0.16, 700, 0.7, master, 0.06); },
  /** One Clear Cut: a deep, long sweep. */
  greatcut: () => { noise(0.5, 0.4, 1400, 0.6, master, 0.02); tone(160, 0.5, 'sawtooth', 0.09, 0.5); tone(80, 0.6, 'sine', 0.28, 0.6); },
};

/**
 * Spatial sound (BESTIARY §2.3): a 3D panner at each source, with the listener on the camera.
 * Sounds meant to be found start with a transient (a click, a crack) so the ear can locate the onset.
 * How far each one carries is its reach (cues.ts SPATIAL_KIND): near, room or heavy.
 */
function panner(x: number, y: number, z: number, reach: SpatialReach = 'room'): AudioNode {
  if (!ctx) return master;
  const s = SPATIAL_PROFILES[reach];
  const p = ctx.createPanner();
  p.panningModel = 'HRTF';
  p.distanceModel = 'inverse';
  p.refDistance = s.ref;
  p.rolloffFactor = s.rolloff;
  p.maxDistance = s.max;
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

/** A boss winds up in its own voice: its root and its interval rising under a swell of its grit. */
function bossWindup(v: BossVoice, to: AudioNode) {
  tone(jitter(v.root), 0.55, v.wave, 0.1, 1.8, to);
  tone(v.root * v.ratio, 0.55, 'sine', 0.08, 1.8, to);
  noise(0.45, 0.28, jitter(v.grit), 1.2, to, 0.15);
}

/** A boss's attack lands: a crack of its grit and its interval falling onto the root. */
function bossStrike(v: BossVoice, to: AudioNode) {
  noise(0.1, 0.5, jitter(v.grit * 2), 1.2, to);
  tone(v.root * v.ratio * 2, 0.3, v.wave, 0.09, 0.45, to);
  tone(jitter(v.root), 0.4, 'sine', 0.28, 0.6, to);
}

/** A motif or a creature's voice: its notes, softer on a bright timbre, each with a little room to ring. */
function sing(m: Motif, to: AudioNode, level: number) {
  const vol = (m.wave === 'square' || m.wave === 'sawtooth' ? 0.05 : 0.065) * level;
  const k = nudge(1);
  m.steps.forEach((_, i) => tone(motifNote(m, i) * k, 0.12 + m.gap, m.wave, vol, 0, to, i * m.gap));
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
    if (!ctx || silent()) return;
    const to = panner(x, y, z, SPATIAL_KIND.omen);
    noise(0.03, 0.3, 3000, 3, to);
    if (kind === 'floor') tone(jitter(140), 1.0, 'sine', 0.16, 1.4, to);
    else if (kind === 'ceiling') tone(jitter(260), 1.0, 'sine', 0.16, 0.85, to);
    else tone(jitter(180), 1.0, 'sine', 0.15, 1.0, to);
  },
  /** The crack opens and the projection breaks out of the room. */
  breach(x: number, y: number, z: number) {
    if (!ctx || silent()) return;
    const to = panner(x, y, z, SPATIAL_KIND.breach);
    noise(0.12, 0.45, jitter(900), 1.5, to);
    tone(jitter(220), 0.2, 'square', 0.09, 0.5, to);
  },
  /** A door slams shut at its own place in the room. */
  slam(x: number, y: number, z: number) {
    if (!ctx || silent()) return;
    const to = panner(x, y, z, SPATIAL_KIND.slam);
    noise(0.35, 0.7, jitter(160), 0.7, to, 0, 0, 'lowpass');
    tone(60, 0.3, 'sawtooth', 0.38, 0.6, to);
    noise(0.04, 0.3, 1800, 1.5, to);
  },
  /** A telegraph or a projection's act at its place. `who` (the being's id) gives a boss its own windup and strike;
   *  a strike without a boss voice is silent, since a projection's act already has its own cue. */
  cue(kind: string, x: number, y: number, z: number, who?: string) {
    if (!ctx || silent()) return;
    const boss = who ? BOSS_VOICE[who] : undefined;
    if (kind === 'strike' && !boss) return;
    const to = panner(x, y, z, SPATIAL_KIND[kind] ?? 'room');
    if (boss && kind === 'windup') { bossWindup(boss, to); return; }
    if (boss && kind === 'strike') { bossStrike(boss, to); return; }
    switch (kind) {
      case 'line': noise(0.04, 0.45, 3200, 3, to); tone(jitter(300), 0.5, 'sawtooth', 0.1, 0.6, to); break;
      case 'ring': noise(0.1, 0.36, 260, 1.2, to); tone(jitter(90), 0.8, 'sine', 0.2, 1.3, to); break;
      case 'field': tone(jitter(330), 0.9, 'sine', 0.09, 1.1, to); tone(jitter(495), 0.9, 'sine', 0.06, 1.1, to); break;
      // a pull is a gust that draws in: it swells over 0.3 s, so the release is never a click
      case 'pull': noise(0.9, 0.22, jitter(700), 0.6, to, 0.3); break;
      case 'sweep': noise(0.6, 0.26, 180, 0.8, to, 0.03); tone(jitter(120), 0.7, 'triangle', 0.1, 1.2, to); break;
      case 'bolt': noise(0.02, 0.4, 4500, 4, to); tone(jitter(2400), 0.03, 'square', 0.03, 0.5, to); break;
      case 'leap': noise(0.06, 0.36, 500, 1.5, to); tone(jitter(200), 0.15, 'square', 0.08, 0.6, to); break;
      case 'hide': noise(0.2, 0.34, jitter(220), 1, to, 0.02); break;
      case 'chirp': tone(jitter(2100), 0.07, 'sine', 0.06, 1.3, to); tone(jitter(2100), 0.07, 'sine', 0.05, 1.2, to, 0.05); break;
      case 'phase': tone(jitter(440), 1.2, 'sine', 0.1, 1.3, to); tone(jitter(660), 1.2, 'sine', 0.06, 1.2, to); break;
      // a projection winds up: a short rising growl, so the stop before an attack is heard as well as seen
      case 'windup': tone(jitter(110), 0.45, 'sawtooth', 0.11, 2.2, to); noise(0.3, 0.2, 400, 1.6, to, 0.08); break;
      // a heavy impact: a deep thud under a crack of stone
      case 'quake': noise(0.35, 0.42, 140, 0.7, to, 0, 0, 'lowpass'); tone(jitter(55), 0.5, 'sine', 0.32, 0.5, to); noise(0.05, 0.25, 1600, 1.2, to); break;
      // a Red projection released and the rest of its room falters: two soft tones that sink (tiers.ts)
      case 'falter': tone(jitter(392), 0.7, 'sine', 0.08, 0.6, to); tone(jitter(294), 0.8, 'triangle', 0.06, 0.55, to); break;
      // an omen opens with nothing to see yet: a faint hum that rises over its second, so the coming is heard before it shows
      case 'omen': tone(jitter(220), 1, 'sine', 0.05, 1.12, to); tone(jitter(330), 0.85, 'triangle', 0.035, 1.12, to, 0.15); break;
      default: noise(0.05, 0.3, 800, 1, to);
    }
  },
  /** Before a later wave: a low, unpositioned swell that says more are coming. */
  swell() {
    tone(110, 1.5, 'sine', 0.14, 1.6);
    tone(165, 1.5, 'triangle', 0.08, 1.5);
  },
  /** A projection's (or a boss's) motif at its place: its short signature, heard while it is near (cues.ts PROJECTION_MOTIF). */
  motif(def: string, x: number, y: number, z: number) {
    const m = motifOf(def);
    if (!m || !ctx || silent()) return;
    sing(m, panner(x, y, z, SPATIAL_KIND.motif), 1);
  },
  /** A friendly creature's idle voice at its place (cues.ts CREATURE_VOICE): softer than a motif. */
  creature(def: string, x: number, y: number, z: number) {
    const m = CREATURE_VOICE[def];
    if (!m || !ctx || silent()) return;
    sing(m, panner(x, y, z, SPATIAL_KIND.creature), 0.7);
  },
};

/** A bell's fundamental and partials (ratio, share of the level, share of the length): a struck bar's inharmonic set. */
const CELESTIAL = { freq: 1318.5, vol: 0.06, dur: 3.2, partials: [[1, 1, 1], [2.76, 0.22, 0.45], [5.4, 0.08, 0.25]] } as const;

function celestialStrike(at: number) {
  if (!ctx || silent()) return;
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
function bellTone(freq: number, dur: number, vol: number, at = 0) {
  if (!ctx || silent()) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.06);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx3 = {
  /** The guided breath's cue at each step, heard with closed eyes: rising for an in-breath, lower for an
   *  out-breath, a plain tone to settle, and two notes when the time is up. Gentle, never urgent. */
  bell: (kind: 'in' | 'out' | 'rest' | 'end') => {
    const f = kind === 'in' ? 528 : kind === 'out' ? 396 : 440;
    bellTone(f * (0.99 + fx.random() * 0.02), 1.6, 0.06);
    bellTone(f * 2, 1.0, 0.015);
    if (kind === 'end') bellTone(660, 2, 0.05, 0.4);
  },
  hurt: (pan = 0) => { const to = panned(pan); tone(jitter(220), 0.18, 'square', 0.16, 0.5, to); noise(0.12, 0.28, jitter(600), 1, to); tone(jitter(90), 0.14, 'sine', 0.3, 0.6, to); },
  heal: () => notes([523, 784], 0.09, 0.15, 'sine', 0.15),
  bombPickup: () => notes([nudge(330), 440], 0.06, 0.1, 'square', 0.1),
  /** Lucid Dream starts: a soft low swell that opens upward, the walls going thin. */
  phaseStart: () => { tone(196, 0.5, 'sine', 0.12, 2); tone(392, 0.6, 'sine', 0.1, 1.5, master, 0.14); },
  /** The last second of a phase: one soft tick. */
  phaseTick: () => tone(880, 0.05, 'triangle', 0.09),
  /** A bomb is lit: a sputtering hiss, two bright crackles over it. */
  fuse: () => { noise(0.25, 0.2, 4000, 3, master, 0.01); noise(0.03, 0.12, 6500, 3, master, 0, 0.08); },
  spawn: () => { tone(110, 0.6, 'sine', 0.18, 2.2); noise(0.6, 0.09, 1200, 6, master, 0.1); },
  dissolve: () => { noise(0.3, 0.24, 900, 1.2, master, 0.02); tone(300, 0.25, 'triangle', 0.12, 0.4); },
  seal: () => { noise(0.4, 0.32, 120, 0.8, master, 0, 0, 'lowpass'); tone(70, 0.4, 'sawtooth', 0.09, 0.8); },
  clear: () => notes([392, 523, 659], 0.11, 0.24, 'triangle', 0.14),
  rumble: () => { noise(1.2, 0.38, 90, 0.6, master, 0.08, 0, 'lowpass'); tone(45, 1.0, 'sine', 0.4, 0.6); },
  /** The deep desert's worm on its way up (owner: a very loud tremor before it appears): a long swelling roar of the
   *  ground, a sub-bass beat under it and a second grinding layer, swelling in from silence (no click). */
  tremor: () => {
    noise(2.8, 0.9, 60, 0.5, master, 0.6, 0, 'lowpass');
    noise(2.2, 0.5, 150, 0.7, master, 0.8);
    tone(36, 2.6, 'sine', 0.9, 0.7);
    tone(52, 1.8, 'triangle', 0.35, 0.8, master, 0.4);
  },
  /** The loaded intention switches (F): a short tick, rising to positive, falling to negative. */
  polarity: (negative: boolean) => tone(negative ? 360 : 620, 0.09, 'triangle', 0.14, negative ? 0.7 : 1.5),
  /** Irimi's dash: a short rush of air that falls away, the body going into the movement. */
  dash: () => { noise(0.18, 0.28, jitter(2400), 1.3, master, 0.01); tone(jitter(700), 0.14, 'sine', 0.08, 0.6); },
  /** A missile leaves (Dr. Launcher): a rushing hiss that climbs, warmer when it carries love. */
  launch: (negative: boolean) => { noise(0.35, 0.28, jitter(negative ? 1400 : 2200), 1.1, master, 0.02); tone(jitter(negative ? 140 : 260), 0.3, 'sawtooth', 0.06, 2.2); },
  /** The love explosion: a soft swell and a rising chord instead of a boom. */
  loveBoom: () => { noise(0.45, 0.2, 500, 0.7, master, 0.05); notes([392, 523, 784], 0.06, 0.35, 'sine', 0.12, 1.2); },
  /** A projection turns to your side: a warm, rising pair. */
  converted: () => notes([523, 784], 0.11, 0.2, 'sine', 0.14),
  /** An achievement is recognised: a soft rising chime, three gentle notes with a long tail and a high shimmer over the
   *  last. Once per card, never repeated. */
  achievement: () => { notes([523, 659, 880], 0.17, 0.9, 'sine', 0.08, 1.04); tone(1760, 1.1, 'sine', 0.025, 1, master, 0.34); },
  /** The ending of illumination: the celestial bells, one high calm strike at each of `times` (seconds from now; the
   *  timings are ASCENSION's, totality/ascension.ts). Each strike swells in and rings out with two inharmonic partials. */
  celestialBells: (times: readonly number[]) => { for (const at of times) celestialStrike(at); },
  /** An ally turns hostile again: a cold, falling pair. */
  relapsed: () => { tone(330, 0.16, 'triangle', 0.16, 0.6); tone(220, 0.25, 'triangle', 0.14, 0.7, master, 0.11); },
  judge: () => { tone(880, 0.12, 'sawtooth', 0.09, 0.5); noise(0.04, 0.16, 1800, 2); },
  death: () => notes([392, 330, 262, 196], 0.22, 0.42, 'sine', 0.2),
  /** The boss's practice appears: a rising, open chord. */
  reveal: () => notes([392, 587, 784, 1175], 0.12, 0.5, 'sine', 0.12),
  /** Water meets fire or lava: a hiss of steam (louder for a quench). */
  hiss: (big: boolean) => { noise(big ? 0.6 : 0.3, big ? 0.3 : 0.18, jitter(5200), 0.7, master, 0.02, 0, 'highpass'); if (big) tone(jitter(180), 0.3, 'sine', 0.08, 0.6); },
  /** Something catches fire: a soft whump and a crackle. */
  catch: () => { noise(0.25, 0.4, jitter(380), 0.9, master, 0.02); noise(0.08, 0.24, jitter(3000), 3, master, 0, 0.09); },
  /** Into the water: a splash. */
  splash: () => { noise(0.35, 0.3, jitter(900), 0.6, master, 0.01); tone(jitter(240), 0.15, 'sine', 0.1, 0.5); },
  /** Out of breath: a dull bubble. */
  gulp: () => tone(jitter(150), 0.18, 'sine', 0.2, 1.8),
  creak: () => { tone(jitter(140), 0.35, 'sawtooth', 0.08, 1.8); noise(0.3, 0.2, jitter(700), 3, master, 0.04); },
  spit: () => { tone(jitter(420), 0.09, 'sine', 0.16, 2.2); noise(0.05, 0.12, jitter(2400), 2); },
  /** R: a soft breath out as the screen goes dark. */
  restart: () => { tone(294, 0.6, 'sine', 0.14, 0.5); noise(0.5, 0.08, 500, 0.8, master, 0.05); },
  fov: (wider: boolean) => tone(wider ? 660 : 520, 0.06, 'triangle', 0.09, wider ? 1.3 : 0.8),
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
  tint.connect(echoWet).connect(out);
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
    starStep++;
    starNext += 0.15;
    if (silent()) continue;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime((starStep - 1) % 4 === 0 ? 0.07 : 0.045, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
    o.connect(g).connect(master);
    o.start(at); o.stop(at + 0.17);
  }
}

/** Kairos (#123): a slow heartbeat while time is stopped, a bright chime on the start, a low fall on the release. */
export const sfxKairos = {
  beat: () => { tone(60, 0.16, 'sine', 0.22); tone(52, 0.12, 'sine', 0.14, 0, master, 0.17); },
  start: () => { tone(330, 0.5, 'sine', 0.14); tone(660, 0.8, 'sine', 0.1, 0, master, 0.12); },
  mark: () => tone(1046, 0.08, 'triangle', 0.12),
  release: () => { tone(880, 0.12, 'triangle', 0.12); tone(262, 0.5, 'sine', 0.18, 0.12); },
};

export const sfxHeart = {
  blue: () => notes([587, 880], 0.09, 0.17, 'sine', 0.14),
  black: () => { tone(330, 0.14, 'sine', 0.14); tone(165, 0.3, 'sine', 0.13, 0, master, 0.1); },
  /** The black heart's aura touching projections (#178): a soft, low hiss that swells in from silence, at most once a second. */
  blackAura: () => { noise(0.24, 0.15, jitter(380), 1.1, master, 0.05); noise(0.3, 0.07, jitter(140), 0.8, master, 0.08); },
  stone: () => { noise(0.14, 0.3, 700, 1.4); tone(196, 0.25, 'triangle', 0.16, 1.2); tone(988, 0.2, 'triangle', 0.06, 0, master, 0.12); },
  stoneHit: () => { noise(0.1, 0.32, jitter(1100), 2); tone(jitter(150), 0.12, 'square', 0.08, 0.7); },
  blood: () => { tone(98, 0.18, 'sine', 0.28, 0.8); tone(110, 0.22, 'sine', 0.24, 0.8, master, 0.26); },
  bloodEnd: () => tone(220, 0.3, 'sine', 0.12, 0.7),
  star: () => notes([784, 988, 1175, 1568], 0.055, 0.14, 'triangle', 0.12),
  starEnd: () => notes([1175, 988, 784], 0.08, 0.16, 'triangle', 0.09),
  berserk: () => { noise(0.7, 0.42, 160, 0.6, master, 0.03, 0, 'lowpass'); tone(55, 0.9, 'sawtooth', 0.16, 1.6); tone(82, 0.9, 'square', 0.07, 1.5); },
  layerLost: () => { noise(0.3, 0.26, 1600, 0.9); tone(523, 0.3, 'triangle', 0.1, 0.5); },
  berserkEnd: () => { tone(110, 0.8, 'sawtooth', 0.1, 0.4); noise(0.6, 0.2, 300, 0.7, master, 0.05); },
  reflect: () => { tone(jitter(1400), 0.08, 'square', 0.08, 0.6); noise(0.05, 0.2, 3000, 3); },
};

/** A boss's own sounds besides its placed windup and strike (spatial.cue with its id). */
export const sfxBoss = {
  /** A boss is overcome: its voice sinks away under a long breath of its grit, and the room's release chord rises
   *  out of it (it replaces the plain room clear for a boss). Unplaced: the whole arena hears the end. */
  defeat: (id: string | null) => {
    const v = (id && BOSS_VOICE[id]) || BOSS_VOICE.resistance;
    tone(v.root * 2, 1.6, v.wave, 0.11, 0.5);
    tone(v.root * 2 * v.ratio, 1.6, 'sine', 0.08, 0.5);
    noise(1.4, 0.26, v.grit, 0.7, master, 0.05);
    notes([523, 659, 784], 0.12, 1.2, 'triangle', 0.1, 0, master, 0.9);
  },
};

/** The world's own moments. */
export const sfxWorld = {
  /** A new floor is entered (more dramatic than a step down): a falling rush, a low drop, then a chord one semitone
   *  lower for each floor, darker in the deeper circles (cues.ts floorEnterVoice). */
  floor: (depth: number) => {
    const v = floorEnterVoice(depth);
    noise(1.2, 0.3, 160, 0.6, master, 0.25, 0, 'lowpass');
    tone(v.drop, 1.4, 'sine', 0.42, 0.6);
    v.steps.forEach((s, i) => tone(v.root * Math.pow(2, s / 12), 1.8, 'triangle', 0.07, 0, master, 0.35 + i * 0.09));
  },
};

/** The menus: a move between tabs, a confirmation, a step back and a toggle (a language). */
export const sfxUi = {
  play: (cue: UiCue) => {
    switch (cue) {
      case 'move': tone(1046, 0.04, 'triangle', 0.07); break;
      case 'confirm': tone(784, 0.06, 'triangle', 0.08); tone(1175, 0.09, 'triangle', 0.08, 0, master, 0.05); break;
      case 'back': tone(659, 0.06, 'triangle', 0.07, 0.8); break;
      case 'toggle': tone(880, 0.04, 'square', 0.04); tone(1320, 0.05, 'triangle', 0.06, 0, master, 0.04); break;
    }
  },
};

/** What a practice changes, heard after its fanfare. */
export const sfxStat = {
  /** One rising tick per stat that went up and one falling per stat that went down (cues.ts statTicks), after the fanfare. */
  changes: (changes: readonly { from: number; to: number }[]) => {
    statTicks(changes).forEach((dir, i) => dir === 'up'
      ? tone(988 * Math.pow(2, i / 6), 0.08, 'triangle', 0.07, 1.3, master, 0.5 + i * 0.09)
      : tone(659 * Math.pow(2, -i / 6), 0.1, 'triangle', 0.07, 0.75, master, 0.5 + i * 0.09));
  },
  /** A synergy clicks into place: a bright pair and a breath of air over them. */
  synergy: () => {
    tone(1319, 0.9, 'sine', 0.06, 1, master, 0.55);
    tone(1976, 0.9, 'sine', 0.04, 1, master, 0.6);
    noise(0.4, 0.08, 6000, 1, master, 0.1, 0.55, 'highpass');
  },
};
