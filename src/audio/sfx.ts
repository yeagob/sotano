import type { FootstepMaterial } from './footsteps';
// Sound effects use WebAudio. Most are synthesised; the two approved rewards are preloaded recordings.
// The design as data (families, reaches, boss voices, motifs, the mute rule, the voice budget) is in ./cues.ts;
// docs/design/built/feel/AUDIO.md is the record.

import { soundFx } from '../core/fx';
import { busShare, isMuted, onMixChange } from './mix';
import { OuterWindVoice } from './outer-wind';
import { AchievementSound } from './achievement-sound';
import practiceRewardUrl from './assets/practice-brote.mp3?url';
import alientoUrl from './assets/practice-aliento.mp3?url';
import semillaUrl from './assets/practice-semilla.mp3?url';
import cuencoUrl from './assets/practice-cuenco.mp3?url';
import surfaceRewardUrl from './assets/achievement-amanecer.mp3?url';
import rootsRewardUrl from './assets/achievement-raices.mp3?url';
import woodPickupUrl from './assets/pickup-madera.mp3?url';
import rarePracticeUrl from './assets/practice-nebulosa.mp3?url';
import ascendUrl from './assets/ascend-expansion.mp3?url';
import positiveShotUrl from './assets/intention-positive.mp3?url';
import negativeShotUrl from './assets/intention-negative.mp3?url';
import jumpUrl from './assets/move-jump.mp3?url';
import landUrl from './assets/land-step.mp3?url';
import floorLandUrl from './assets/land-floor.mp3?url';
import woodThudUrl from './assets/impact-wood.mp3?url';
import stoneThudUrl from './assets/impact-stone.mp3?url';
import { ShortSample } from './short-sample';
import { IntentionShots } from './intention-shots';
import type { Polarity } from '../combat/polarity';
import type { HeartKind } from '../content/heart-art';
import {
  BOSS_VOICE, CREATURE_VOICE, HEART_NOTES, MUTE_RATE, chakraPitch, RETRIGGER, SPATIAL_KIND, SPATIAL_PROFILES, easeToward, emergeSize, floorEnterVoice, hurtSize, landingCue, thudGain,
  motifNote, motifOf, muteLevel, retriggerGain, splashSize, statTicks, variedGain, type BossVoice, type Motif, type SpatialReach, type UiCue,
} from './cues';

let ctx: AudioContext | null = null;
let master: GainNode;
/** The effects bus: everything the game plays ends here, and the player's mute (mix.ts) fades it. The meditation app
 *  (meditation.ts) has its own bus to the speakers and is not on it. */
let out: GainNode;
/** One shared noise buffer (white, NOISE_SECONDS long): every noise voice plays a slice of it from a random point. */
let noiseBuf: AudioBuffer | null = null;
const NOISE_SECONDS = 3;
let exteriorWind: OuterWindVoice | null = null;
const intentionShots = new IntentionShots(positiveShotUrl, negativeShotUrl);
const achievementSounds = { surface: new AchievementSound(surfaceRewardUrl, 0.205), roots: new AchievementSound(rootsRewardUrl, 0.192) };
export type AchievementPlace = keyof typeof achievementSounds;
const practiceSounds = [new AchievementSound(practiceRewardUrl, 0.4), new AchievementSound(alientoUrl, 0.309), new AchievementSound(semillaUrl, 0.272)] as const;
const bowlSound = new AchievementSound(cuencoUrl, 0.205);
const woodSound = new AchievementSound(woodPickupUrl, 0.147);
const rarePracticeSound = new AchievementSound(rarePracticeUrl, 0.31);
const ascendSound = new AchievementSound(ascendUrl, 0.4);
const SHORT_LEVEL = 1.14;
const jumpSound = new ShortSample(jumpUrl, SHORT_LEVEL);
const landSound = new ShortSample(landUrl, SHORT_LEVEL);
const floorLandSound = new ShortSample(floorLandUrl, SHORT_LEVEL);
const woodThudSound = new ShortSample(woodThudUrl, SHORT_LEVEL);
const stoneThudSound = new ShortSample(stoneThudUrl, SHORT_LEVEL);
const recordings = [jumpSound, landSound, floorLandSound, woodThudSound, stoneThudSound, achievementSounds.surface, achievementSounds.roots, ...practiceSounds, bowlSound, woodSound, rarePracticeSound, ascendSound];
/** No autoplay attempt: this quiet bed uses the running game's existing effects context and noise. */
export function updateOuterWindSound(weight: number, phase: number) {
  if (!ctx || !noiseBuf) return;
  if (weight > 0.015) exteriorWind ??= new OuterWindVoice();
  exteriorWind?.update(ctx, master, noiseBuf, weight, phase);
}

let muted = isMuted('sfx');
onMixChange(() => { muted = isMuted('sfx'); });

let masterTarget = 0.35;
/** The volume the world wants now (silence: nothing), eased in `easeMaster`. */
export function setMasterTarget(v: number) { masterTarget = v; }
/** Every frame: the master eases to the world's volume, and the effects bus to the player's mute switch. */
export function easeMaster(dt: number) {
  if (!ctx) return;
  master.gain.value = easeToward(master.gain.value, masterTarget, 2, dt);
  out.gain.value = easeToward(out.gain.value, muteLevel(muted) * busShare('sfx'), MUTE_RATE, dt);
}

/** The dimension has its own sound (src/realms/dimension.ts): the game's is held while it is open, and given back after. */
export function suspendAudio() { if (ctx && ctx.state === 'running') void ctx.suspend(); }
export function resumeAudio() { if (ctx && ctx.state === 'suspended') void ctx.resume(); }

export function unlockAudio() {
  if (ctx) { intentionShots.preload(ctx); if (ctx.state === 'suspended') ctx.resume(); for (const r of recordings) r.preload(ctx); return; }
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.35;
  out = ctx.createGain();
  out.gain.value = muteLevel(muted) * busShare('sfx');
  out.connect(ctx.destination);
  // the slow's low-pass sits after the master; open at the Nyquist frequency (a Butterworth curve, flat) it is off
  slowFilter = ctx.createBiquadFilter();
  slowFilter.type = 'lowpass';
  slowFilter.Q.value = Math.SQRT1_2;
  slowFilter.frequency.value = ctx.sampleRate / 2;
  master.connect(slowFilter).connect(out);
  slowScale = 1;
  for (const r of recordings) r.preload(ctx);
  intentionShots.preload(ctx);
  const len = Math.ceil(ctx.sampleRate * NOISE_SECONDS);
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = soundFx.random() * 2 - 1;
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

/** The effects bus once audio is unlocked: a sound part with its own level (the sky's Sun, which the
 *  silence's master does not lower) connects here instead of the speakers, so the player's mute reaches it too. */
export function effectsOut(): AudioNode | null { return ctx ? out : null; }

/** Muted and faded out: a new voice would not be heard, so none is built. */
const silent = () => muted && out.gain.value < 0.001;

/** The onset of every tone: a 4 ms ramp, so no voice starts with a click on its first sample. */
const ATTACK = 0.004;

/** The level of the voice being built now (game feel: its spread and its retrigger), 1 outside `voice`. */
let level = 1;
let later = 0;

function after(seconds: number, build: () => void) {
  later = seconds;
  try { build(); } finally { later = 0; }
}
/** When each cue with a retrigger rule last played, on the audio clock. */
const lastPlay = new Map<string, number>();

/**
 * Game feel (AUDIO.md, "Game feel"): builds one cue's voice at a level spread ±1.5 dB by the presentation stream and,
 * for a cue with a retrigger rule (cues.ts RETRIGGER), quieter when it fired a moment ago and dropped when it fired just
 * now. A dropped play keeps the last play's time, so a stream faster than the gap still sounds once per gap.
 */
function voice(name: string, build: () => void, varyLevel = true) {
  if (!ctx || silent()) return;
  let g = varyLevel ? variedGain(soundFx.random()) : 1;
  const rule = RETRIGGER[name];
  if (rule) {
    const now = ctx.currentTime, k = retriggerGain(now - (lastPlay.get(name) ?? -Infinity), rule);
    if (k === 0) return;
    lastPlay.set(name, now);
    g *= k;
  }
  level = g;
  try { build(); } finally { level = 1; }
}

/** One oscillator. `at` delays it on the audio clock (seconds from now), which keeps sequences in time. */
function tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, to: AudioNode = master, at = 0) {
  if (!ctx || silent()) return;
  vol *= level;
  at += later;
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
  vol *= level;
  at += later;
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
  src.start(t, src.loop ? 0 : soundFx.random() * (NOISE_SECONDS - dur));
  src.stop(t + dur + 0.02);
}

/**
 * One oscillator with a shaped pitch and onset: `pitch` lists [ratio of `freq`, seconds from its start] points, the
 * first its start (at 0) and each next one reached by an exponential ramp (a glide), or a linear one with `linear` (a
 * wobble, a spring). `attack` is the onset (at least 2 ms, never a click).
 */
function shaped(freq: number, dur: number, type: OscillatorType, vol: number, pitch: readonly (readonly [number, number])[] = [],
  attack = ATTACK, at = 0, to: AudioNode = master, linear = false) {
  if (!ctx || silent()) return;
  vol *= level;
  const p = voicePitch;
  if (p !== 1) { freq *= p; dur /= p; at /= p; attack /= p; }
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq * (pitch[0]?.[0] ?? 1), t);
  for (let i = 1; i < pitch.length; i++) {
    const [r, s] = pitch[i], when = t + Math.min(dur, s / p), f = Math.max(30, freq * r);
    if (linear) o.frequency.linearRampToValueAtTime(f, when); else o.frequency.exponentialRampToValueAtTime(f, when);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.max(0.002, Math.min(attack, dur / 4)));
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(to);
  o.start(t); o.stop(t + dur + 0.02);
}

/** Filtered noise whose band moves from `from` to `toFreq` Hz over its length (a sweep, a rush that rises or sinks). */
function swept(dur: number, vol: number, from: number, toFreq: number, q: number, shape: BiquadFilterType = 'bandpass', attack = 0, at = 0, to: AudioNode = master) {
  if (!ctx || !noiseBuf || silent()) return;
  vol *= level;
  if (voicePitch !== 1) { from *= voicePitch; toFreq *= voicePitch; dur /= voicePitch; attack /= voicePitch; at /= voicePitch; }
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = shape; f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.max(0.002, Math.min(attack, dur / 2)));
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(to);
  src.start(t, soundFx.random() * (NOISE_SECONDS - dur));
  src.stop(t + dur + 0.02);
}

/** The shot's two characters (AUDIO.md, "The shot"): one family, the same four layers, a different centre and motion.
 *  Positive sits on C5, clean and bright, its pitch lifting into a rising air; negative a minor third under, on A4,
 *  darker and heavier, dropping from above and falling away into a sinking rush. */
export const SHOT_VOICE = {
  positive: { root: 523.25, from: 0.94, settle: 0.018, end: 1.05, dur: 0.12, over: 2, overWave: 'sine', overVol: 0.06,
    click: 5200, clickShape: 'highpass', subVol: 0.08, subEnd: 0.9, subDur: 0.07, air: [2400, 5200], airDur: 0.14, attack: [0.0015, 0.003] },
  negative: { root: 440, from: 1.14, settle: 0.024, end: 0.86, dur: 0.15, over: 1.003, overWave: 'triangle', overVol: 0.06,
    click: 3400, clickShape: 'bandpass', subVol: 0.11, subEnd: 0.75, subDur: 0.11, air: [1800, 700], airDur: 0.17, attack: [0.003, 0.006] },
} as const satisfies Record<Polarity, {
  root: number; from: number; settle: number; end: number; dur: number; over: number; overWave: OscillatorType; overVol: number;
  click: number; clickShape: BiquadFilterType; subVol: number; subEnd: number; subDur: number; air: readonly [number, number]; airDur: number;
  attack: readonly [number, number];
}>;

/** How far one shot strays from its centre: the pitch ±1.5 % (about a quarter tone in all), the onset's glide ±0.03, the
 *  click's band ±12 %, the overtone's level ±25 %, the tail's length ±12 %. Each shot draws afresh around the same centre,
 *  so it lives without wandering. */
export const SHOT_SPREAD = { pitch: 0.015, glide: 0.03, click: 0.12, over: 0.25, tail: 0.12 } as const;

/** Pitch variation so a repeated sound never repeats exactly (the sound stream `soundFx`, core/fx.ts): ±8 %, or ±3 % for a chime. */
const jitter = (f: number) => f * (0.92 + soundFx.random() * 0.16);
const nudge = (f: number) => f * (0.97 + soundFx.random() * 0.06);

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

/** Bubbles or drops: `n` short sines that chirp upward (a bubble's pitch rises as it opens), at random points from `from`
 *  over `span` seconds, between `lo` and `hi` Hz. */
function bubbles(n: number, lo: number, hi: number, from: number, span: number, vol: number, to: AudioNode = master) {
  for (let i = 0; i < n; i++) {
    tone(lo + (hi - lo) * soundFx.random(), 0.03 + 0.04 * soundFx.random(), 'sine', vol * (0.6 + 0.4 * soundFx.random()), 1.5 + 0.6 * soundFx.random(), to, from + span * soundFx.random());
  }
}

/** One sole, seven surfaces. A short pitched compression sits beneath two slices of the shared noise:
 *  the heel's contact, then a smaller moving band as weight rolls to the toe. Times in seconds. */
type Sole = {
  body: number; weight: number; fall: number;
  heel: number; bite: number; widthQ: number; release: number;
  toe: number; end: number; brush: number; edgeQ: number; attack: number; tail: number;
};
const SOLES: Record<FootstepMaterial, Sole> = {
  stone:      { body: 149, weight: .022, fall: .59, heel:  815, bite: .099, widthQ: .81, release: .077,
                toe: 1800, end: 1270, brush: .046, edgeQ: 1.15, attack: .009, tail: .103 },
  earth:      { body: 113, weight: .019, fall: .65, heel:  375, bite: .11, widthQ: .69, release: .095,
                toe: 1130, end:  720, brush: .050, edgeQ:  .63, attack: .021, tail: .125 },
  vegetation: { body: 122, weight: .017, fall: .58, heel:  600, bite: .075, widthQ: .65, release: .066,
                toe: 2110, end: 3350, brush: .033, edgeQ: 1.17, attack: .030, tail: .122 },
  wood:       { body: 203, weight: .022, fall: .68, heel:  473, bite: .172, widthQ: 2.45, release: .096,
                toe: 1390, end:  945, brush: .069, edgeQ: 1.29, attack: .006, tail: .088 },
  ice:        { body: 145, weight: .019, fall: .63, heel:  731, bite: .076, widthQ: 1.15, release: .044,
                toe: 3640, end: 2670, brush: .049, edgeQ: 2.70, attack: .016, tail: .122 },
  cloud:      { body: 104, weight: .012, fall: .70, heel:  268, bite: .072, widthQ: .65, release: .120,
                toe:  650, end: 1430, brush: .034, edgeQ:  .74, attack: .041, tail: .129 },
  metal:      { body: 176, weight: .022, fall: .62, heel: 1040, bite: .084, widthQ: 1.03, release: .068,
                toe: 1570, end: 1500, brush: .124, edgeQ: 10.1, attack: .004, tail: .130 },
};

function soundFootstep(material: FootstepMaterial) {
  const s = SOLES[material];
  // Two articulations, not two samples: heel-first on firmer steps, a later and louder brush on softer ones.
  const firm = soundFx.random() < 0.5;
  const roll = soundFx.range(.024, .038) + (firm ? 0 : .011);
  const grain = jitter(1);
  noise(s.release, s.bite * (firm ? 1 : .79), jitter(s.heel), s.widthQ, master, firm ? .004 : .006);
  tone(jitter(s.body), .077, 'sine', s.weight, s.fall, master, .003);
  swept(s.tail, s.brush * (firm ? .81 : 1), s.toe * grain, s.end * grain, s.edgeQ, 'bandpass', s.attack, roll);
}

export const sfx = {
  footstep: (material: FootstepMaterial) => voice('sfx.footstep', () => soundFootstep(material)),

  /**
   * The shot, in the intention it carries (SHOT_VOICE): a click, a body whose pitch moves (settling onto its note, then
   * lifting or sinking), an overtone that gives it its colour, a low weight under it and a tail of air, all on one note.
   * Every shot strays a little from the last (SHOT_SPREAD), never far.
   */
  shoot: (polarity: Polarity = 'positive') => voice('sfx.shoot', () => {
    if (ctx && intentionShots.play(ctx, master, polarity, voicePitch, level)) return;
    const v = SHOT_VOICE[polarity], s = SHOT_SPREAD;
    const root = v.root * (1 + soundFx.spread(s.pitch)), from = v.from + soundFx.spread(s.glide), tail = 1 + soundFx.spread(s.tail);
    const attack = soundFx.range(v.attack[0], v.attack[1]), dur = v.dur * tail;
    noise(0.01, 0.08, v.click * (1 + soundFx.spread(s.click)), v.clickShape === 'highpass' ? 0.7 : 1.6, master, 0, 0, v.clickShape);
    const glide = [[from, 0], [1, v.settle], [v.end, dur]] as const;
    shaped(root, dur, 'sine', 0.22, glide, attack);
    shaped(root * v.over, dur * 0.55, v.overWave, v.overVol * (1 + soundFx.spread(s.over)), glide, attack);
    shaped(root / 2, v.subDur * tail, 'sine', v.subVol, [[1.06, 0], [v.subEnd, v.subDur * tail]], attack + 0.002);
    swept(v.airDur * tail, 0.05, v.air[0], v.air[1], 1.3, 'bandpass', 0.012);
  }),
  /** A block is hit (`tier` 0 soft to 3 hard): a click, the knock of the material over a low body, and a little grit after. */
  hit: (tier: number) => voice('sfx.hit', () => {
    noise(0.012, 0.07, jitter(4200 - tier * 600), 0.7, master, 0, 0, 'highpass');
    noise(0.06, 0.36, jitter(1800 - tier * 350), 2);
    tone(jitter(900 - tier * 150), 0.04, 'triangle', 0.06, 0.7);
    tone(jitter(190 - tier * 25), 0.07, 'sine', 0.14 + tier * 0.03, 0.6);
    noise(0.1, 0.06, jitter(2600 - tier * 400), 1.5, master, 0.005, 0.02);
  }),
  /** A block breaks: a crack, the burst of the material over a low thud, and the crumble of its pieces. */
  break: (tier: number) => voice('sfx.break', () => {
    noise(0.015, 0.09, jitter(3800 - tier * 500), 0.7, master, 0, 0, 'highpass');
    noise(0.22, 0.38, jitter(900 - tier * 150), 0.8);
    tone(jitter(140), 0.15, 'triangle', 0.22, 0.5);
    tone(jitter(78), 0.18, 'sine', 0.16 + tier * 0.04, 0.6);
    noise(0.3, 0.09, jitter(1400), 1.2, master, 0.02, 0.08);
  }),
  pickup: () => voice('sfx.pickup', () => {
    if (ctx && woodSound.play(ctx, master, voicePitch * nudge(1), level)) return;
    notes([nudge(660), 990], 0.06, 0.08, 'square', 0.1);
  }),
  /** A kick: the tap of the foot, a thump and a low body. */
  kick: () => voice('sfx.kick', () => {
    noise(0.012, 0.07, jitter(3000), 0.7, master, 0, 0, 'highpass'); noise(0.1, 0.33, jitter(300), 1); tone(jitter(110), 0.12, 'sine', 0.3, 0.5);
  }),
  place: () => voice('sfx.place', () => { noise(0.08, 0.34, jitter(500), 1.5); tone(jitter(200), 0.08, 'triangle', 0.2, 0.7); }),
  denied: () => voice('sfx.denied', () => tone(160, 0.12, 'square', 0.1, 0.8)),
  select: () => tone(nudge(880), 0.05, 'triangle', 0.1),
  mend: () => voice('sfx.mend', () => tone(jitter(700), 0.09, 'sine', 0.12, 1.4)),
  /** A block breaks against your head: a dull knock and a little upward chirp. */
  headbutt: () => voice('sfx.headbutt', () => { noise(0.12, 0.4, jitter(420), 1.2); tone(jitter(380), 0.14, 'square', 0.08, 1.9); }),
  /** The jump: a breath of effort and a short pitch-up in the voice; an air jump is lighter and higher. */
  jump: (air = false) => voice('sfx.jump', () => {
    if (ctx && jumpSound.play(ctx, master, voicePitch * nudge(air ? 1.22 : 1), level * (air ? 0.75 : 1))) return;
    noise(0.07, air ? 0.08 : 0.12, jitter(air ? 2600 : 1700), 1.1, master, 0.008, 0, 'highpass');
    tone(jitter(air ? 420 : 240), 0.12, 'sine', air ? 0.09 : 0.14, air ? 1.6 : 1.9);
  }),
  land: (speed = 3) => voice('sfx.land', () => {
    const cue = landingCue(speed);
    if (ctx && (cue.deep ? floorLandSound : landSound).play(ctx, master, voicePitch * nudge(1), level * cue.gain)) return;
    const s = cue.deep ? 1 : 0.4;
    noise(0.06 + 0.06 * s, 0.1 + 0.2 * s, jitter(1300 - 500 * s), 1, master, 0, 0, 'lowpass');
    tone(jitter(190 - 80 * s), 0.1 + 0.12 * s, 'sine', 0.12 + 0.16 * s, 0.6);
  }),
  thud: (wood: boolean, speed = 8) => voice('sfx.thud', () => {
    const gain = thudGain(speed);
    if (ctx && (wood ? woodThudSound : stoneThudSound).play(ctx, master, voicePitch * nudge(1), level * gain)) return;
    noise(0.015, 0.12 * gain, jitter(wood ? 1800 : 3200), 0.8);
    noise(0.06, 0.24 * gain, jitter(wood ? 600 : 1300), 1.4);
    tone(jitter(wood ? 170 : 240), 0.09, 'triangle', 0.16 * gain, 0.6);
  }),
  /** A loose cube bounces on the ground (`speed` in blocks/s): a very quiet tick, since cubes bounce all the time. */
  bounce: (speed = 2) => voice('sfx.bounce', () => {
    const s = Math.min(1, Math.max(0, (speed - 1.5) / 8));
    noise(0.02, 0.025 + 0.035 * s, jitter(2400), 2, master, 0, 0, 'bandpass');
    tone(jitter(480 + 120 * s), 0.035, 'triangle', 0.02 + 0.03 * s, 0.7);
  }),
};

export const sfx2 = {
  /** A blast: a crack, a low boom, and the rumble of the room settling after it. */
  boom: () => voice('sfx2.boom', () => {
    noise(0.5, 0.62, jitter(140), 0.6, master, 0, 0, 'lowpass'); tone(jitter(70), 0.4, 'sine', 0.52, 0.4); noise(0.06, 0.3, 2400, 1);
    noise(1.1, 0.16, jitter(90), 0.5, master, 0.08, 0.15, 'lowpass'); tone(jitter(44), 0.9, 'sine', 0.16, 0.7, master, 0.08);
  }),
  /** A door: a heavy swing and the latch catching at the end. */
  door: () => { noise(0.35, 0.42, jitter(240), 1.4, master, 0.04); tone(85, 0.32, 'sawtooth', 0.1, 1.4); noise(0.03, 0.22, 2400, 2, master, 0, 0.27); },
  unlock: () => notes([nudge(880), 660], 0.07, 0.09, 'square', 0.1),
  /**
   * A key: a brass tick, a small struck bell on G5 with two inharmonic partials (×2.32, ×4.18) and a low knock under it,
   * then the lock's spring: a latch click and a short note on D6 that wobbles and settles. Under 0.8 s.
   */
  key: () => voice('sfx2.key', () => {
    const k = nudge(1);
    noise(0.012, 0.12, jitter(4200), 6);
    shaped(784 * k, 0.62, 'sine', 0.1);
    shaped(784 * 2.32 * k, 0.3, 'sine', 0.05);
    shaped(784 * 4.18 * k, 0.12, 'sine', 0.03);
    shaped(294 * k, 0.07, 'sine', 0.09, [[1.1, 0], [0.9, 0.07]]);
    noise(0.018, 0.08, jitter(2600), 5, master, 0, 0.1);
    shaped(1175 * k, 0.3, 'triangle', 0.035,
      [[1, 0], [1.06, 0.015], [0.95, 0.035], [1.04, 0.055], [0.97, 0.075], [1.02, 0.095], [0.99, 0.115], [1, 0.14]], 0.003, 0.1, master, true);
  }),
  /**
   * A practice is gained: the approved Brote melody with a soft echo. The original remains an immediate fallback.
   */
  item: (quality = 1) => voice('sfx2.item', () => {
    if (ctx && practiceSounds[Math.min(practiceSounds.length, Math.max(1, quality)) - 1].play(ctx, master, voicePitch, level)) return;
    const k = nudge(1);
    swept(0.24, 0.08, 500, 5500, 1.2, 'bandpass', 0.14);
    noise(0.006, 0.04, 3500, 2, master, 0, 0.065);
    shaped(523.25 * k, 1.04, 'sine', 0.13, [], 0.003, 0.065);
    shaped(1046.5 * k, 0.7, 'sine', 0.065, [], 0.003, 0.065);
    shaped(1046.5 * 1.0057 * k, 0.75, 'sine', 0.05, [], 0.006, 0.065);
    shaped(1568 * k, 0.85, 'sine', 0.045, [[0.985, 0], [1, 0.08]], 0.01, 0.16);
    shaped(130.8 * k, 0.9, 'sine', 0.11, [], 0.03, 0.04);
    noise(0.6, 0.03, 7000, 0.7, master, 0.08, 0.12, 'highpass');
  }),
  rareItem: () => {
    if (!ctx || silent()) return;
    const bowl = bowlSound.play(ctx, master, voicePitch), rare = rarePracticeSound.play(ctx, master, voicePitch);
    if (!bowl && !rare) sfx2.item(3);
  },
  /** A step down (kept for its callers): a low tone that sinks and a rumble. The floor's own entry is sfxWorld.floor. */
  descend: () => { tone(330, 0.5, 'sine', 0.22, 0.3); noise(0.6, 0.2, 200, 0.7, master, 0.05); },
  /** A short, dry strand breaking: distinct from selection or an intentional release. */
  ropeSnap: () => { noise(.028, .20, 3200, 1.2, master, .001); tone(520, .075, 'triangle', .12, .38); noise(.06, .055, 820, 1.1); },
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
 * Spatial sound (docs/design/built/feel/AUDIO.md): a 3D panner at each source, with the listener on the camera.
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
    voice('spatial.breach', () => {
      noise(0.12, 0.42, jitter(900), 1.5, to);
      tone(jitter(220), 0.2, 'square', 0.09, 0.5, to);
      tone(jitter(70), 0.3, 'sine', 0.14, 0.6, to);
      noise(0.35, 0.1, jitter(500), 1, to, 0.02, 0.08);
    });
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
    if (kind === 'creatureJoy') {
      voice('sfxWorld.creatureJoy', () => {
        const to = panner(x, y, z, SPATIAL_KIND.creatureJoy), root = jitter(740);
        // A little delighted upward chirrup, with a bright breath and a soft ringing tail.
        noise(0.026, 0.06, 3000, 1.4, to);
        tone(root, 0.105, 'triangle', 0.13, 1.36, to);
        tone(root * 1.25, 0.19, 'sine', 0.16, 1.23, to, 0.075);
        tone(root * 2.5, 0.2, 'sine', 0.042, 1.03, to, 0.095);
      });
      return;
    }
    if (kind === 'wormCut' || kind === 'sandSettle') {
      voice('sfxWorld.' + kind, () => {
        const to = panner(x, y, z, SPATIAL_KIND[kind]);
        if (kind === 'wormCut') {
          noise(0.022, 0.28, jitter(1900), 0.9, to);
          tone(jitter(92), 0.19, 'triangle', 0.23, 0.58, to);
          noise(0.20, 0.24, jitter(440), 0.92, to, 0.016);
        } else {
          noise(0.018, 0.19, jitter(1150), 0.88, to);
          tone(jitter(148), 0.07, 'sine', 0.13, 0.74, to);
          noise(0.11, 0.16, jitter(2100), 0.72, to, 0.012, 0, 'highpass');
        }
      });
      return;
    }
    if (kind === 'noise-buzz') {
      voice('sfxWorld.noiseBuzz', () => {
        const to = panner(x, y, z, SPATIAL_KIND[kind]);
        noise(0.43, 0.29, jitter(1840), 1.2, to, 0.025);
        tone(jitter(784), 0.14, 'sawtooth', 0.14, 1.48, to);
        tone(jitter(1175), 0.26, 'triangle', 0.18, 0.51, to, 0.16);
      });
      return;
    }
    const boss = who ? BOSS_VOICE[who] : undefined;
    if (kind === 'strike' && !boss) return;
    const to = panner(x, y, z, SPATIAL_KIND[kind] ?? 'room');
    if (boss && kind === 'windup') { bossWindup(boss, to); return; }
    if (boss && kind === 'strike') { bossStrike(boss, to); return; }
    switch (kind) {
      // The hoof over loose shale and the eagle above snow are distinct even before either moves.
      case 'goat-scrape': noise(.32,.23,1250,.9,to,.035,.05); tone(jitter(156),.27,'triangle',.11,.76,to,.13); break;
      case 'goat-charge': tone(jitter(115),.19,'triangle',.15,.84,to); noise(.08,.27,490,.9,to); break;
      case 'goat-hoof': noise(.05,.16,jitter(940),.9,to); tone(jitter(100),.072,'sine',.10,.63,to); break;
      case 'goat-impact': tone(jitter(72),.28,'sine',.25,.56,to); noise(.13,.21,860,.85,to); break;
      case 'eagle-windup': tone(jitter(1250),.21,'sine',.13,1.34,to); tone(jitter(1350),.32,'triangle',.09,.70,to,.22); noise(.53,.19,2200,1.15,to,.10,.27); break;
      case 'eagle-gust': noise(.64,.33,850,.55,to,0,.03); noise(.25,.18,2600,.8,to,.04,.055); break;
      case 'eagle-dive-tell': tone(jitter(1440),.29,'triangle',.13,.61,to); noise(.39,.2,2040,1.05,to,.035,.16); break;
      case 'eagle-dive': noise(.53,.43,1480,.56,to,0,.015); tone(jitter(620),.3,'sine',.065,.51,to); break;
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
      // A low double intake for the sole; a dragging, then climbing ice rasp for the maul. Both come from the feet.
      case 'wardenStompWindup':
        tone(jitter(63), .50, 'triangle', .17, 1.13, to); noise(.26, .21, 320, 1.2, to, .055);
        tone(jitter(91), .34, 'sine', .14, .74, to, .30); break;
      case 'wardenMaulWindup':
        noise(.71, .24, 850, 1.8, to, .14); tone(jitter(145), .78, 'triangle', .15, 2.35, to);
        tone(jitter(420), .24, 'sine', .07, 1.18, to, .37); break;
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
    bellTone(f * (0.99 + soundFx.random() * 0.02), 1.6, 0.06);
    bellTone(f * 2, 1.0, 0.015);
    if (kind === 'end') bellTone(660, 2, 0.05, 0.4);
  },
  /** You are hurt (`amount` the damage, a heart is 8): heavier and lower for a bigger hit. */
  hurt: (pan = 0, amount = 8) => voice('sfx3.hurt', () => {
    const to = panned(pan), s = hurtSize(amount), k = 0.85 + 0.35 * s;
    tone(jitter(220), 0.18, 'square', 0.15 * k, 0.5, to); noise(0.12, 0.27 * k, jitter(600), 1, to); tone(jitter(95 - 20 * s), 0.14 + 0.08 * s, 'sine', 0.28 * k, 0.6, to);
  }),
  heal: () => notes([523, 784], 0.09, 0.15, 'sine', 0.15),
  /** Red heart picked up: warm glass opens to a sixth, with one soft reflection of its top note. */
  heartPickup: (kind: HeartKind = 'red') => voice('sfx3.heartPickup', () => {
    const k = nudge(1), [first, answer] = HEART_NOTES[kind];
    noise(0.007, 0.035, jitter(3300), 1.4);
    shaped(first * k, 0.28, 'sine', 0.15);
    shaped(first / 2 * k, 0.32, 'sine', 0.08);
    shaped(first * 2.4 * k, 0.15, 'sine', 0.045);
    shaped(answer * k, 0.36, 'triangle', 0.115, [], 0.009, 0.085);
    shaped(answer * k, 0.31, 'sine', 0.040, [], 0.011, 0.285);
  }),
  /** The owner chose the previous red-heart pickup's exact two ascending notes for bombs. */
  bombPickup: () => voice('sfx3.bombPickup', () => notes([523, 784], 0.09, 0.15, 'sine', 0.15), false),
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
  /** An achievement is recognised: the approved three-second harp-and-crystal reward. Once per card. */
  achievement: (place: AchievementPlace = 'surface') => {
    if (!ctx || silent()) return;
    if (!achievementSounds[place].play(ctx, master, voicePitch)) {
      notes([523, 659, 880], 0.17, 0.9, 'sine', 0.08, 1.04); tone(1760, 1.1, 'sine', 0.025, 1, master, 0.34);
    }
  },
  /** The ending of illumination: the celestial bells, one high calm strike at each of `times` (seconds from now; the
   *  timings are ASCENSION's, totality/ascension.ts). Each strike swells in and rings out with two inharmonic partials. */
  celestialBells: (times: readonly number[]) => { for (const at of times) celestialStrike(at); },
  /** An ally turns hostile again: a cold, falling pair. */
  relapsed: () => { tone(330, 0.16, 'triangle', 0.16, 0.6); tone(220, 0.25, 'triangle', 0.14, 0.7, master, 0.11); },
  judge: () => { tone(880, 0.12, 'sawtooth', 0.09, 0.5); noise(0.04, 0.16, 1800, 2); },
  death: () => notes([392, 330, 262, 196], 0.22, 0.42, 'sine', 0.2),
  chakraOpen: (step = 0) => voice('sfx3.chakraOpen', () => {
    const f = chakraPitch(step);
    noise(0.006, 0.1, jitter(4200), 0.8, master, 0, 0, 'highpass');
    shaped(f / 2, 0.9, 'sine', 0.16, [[1.12, 0], [1, 0.25]], 0.004);
    tone(nudge(f), 2.6, 'sine', 0.1);
    tone(f * 1.006, 2.6, 'sine', 0.07);
    tone(f * 2.76, 1.4, 'sine', 0.025, 0, master, 0.02);
    noise(1.6, 0.05, f * 4, 2, master, 0.3, 0.1);
  }),
  chakraLine: (step = 0) => voice('sfx3.chakraLine', () => {
    const f = chakraPitch(step);
    noise(0.005, 0.08, jitter(5200), 0.9, master, 0, 0, 'highpass');
    swept(1.5, 0.07, 900, 2600, 1.6, 'bandpass', 0.05);
    shaped(f * 2, 1.6, 'triangle', 0.045, [[1, 0], [1.5, 1.2]], 0.05);
    tone(f * 3, 1.2, 'sine', 0.03, 0, master, 1.1);
  }),
  serpentLand: () => voice('sfx3.serpentLand', () => {
    noise(0.008, 0.16, jitter(2600), 0.8, master, 0, 0, 'highpass');
    shaped(jitter(120), 0.35, 'sine', 0.3, [[1.4, 0], [0.7, 0.3]], 0.003);
    noise(0.25, 0.12, jitter(500), 1.2, master, 0.005);
    notes([chakraPitch(0) * 2, chakraPitch(4) * 2, chakraPitch(0) * 4], 0.09, 1.1, 'sine', 0.06, 0, master, 0.12);
  }),
  /**
   * The tame worm lifts its head at the rider's jump (#648), step 1 to 3: a grain of sand that breaks loose
   * (transient), a low body that glides up, a fifth higher at each step, and the sand that pours off its back (tail).
   */
  wormRise: (step = 1) => voice('sfx3.wormRise', () => {
    const k = Math.max(1, Math.min(3, step));
    noise(0.05, 0.22, jitter(900), 1.1, master, 0.003);
    tone(jitter(70 * Math.pow(1.5, k - 1)), 0.42, 'sine', 0.26, 1.5, master, 0.01);
    tone(jitter(140 * Math.pow(1.5, k - 1)), 0.3, 'triangle', 0.06, 1.5, master, 0.02);
    noise(0.55, 0.1, jitter(2400), 0.7, master, 0.08, 0.12, 'highpass');
  }),
  /** The boss's practice appears: a rising, open chord. */
  reveal: () => notes([392, 587, 784, 1175], 0.12, 0.5, 'sine', 0.12),
  rareBreath: () => voice('sfx3.rareBreath', () => {
    const k = nudge(1);
    swept(0.82, 0.13, 350, 4200, 1.1, 'bandpass', 0.6);
    noise(0.012, 0.09, 5200, 0.8, master, 0, 0.8, 'highpass');
    shaped(130.8 * k, 1.9, 'sine', 0.17, [[1.08, 0], [1, 0.12]], 0.01, 0.8);
    shaped(523.25 * k, 2.4, 'sine', 0.15, [], 0.004, 0.8);
    shaped(784 * k, 2.2, 'sine', 0.09, [], 0.006, 0.83);
    shaped(1174.7 * k, 2, 'sine', 0.06, [], 0.01, 0.88);
    shaped(2093 * k, 1.5, 'sine', 0.028, [], 0.01, 0.95);
    noise(1.7, 0.035, 6500, 0.7, master, 0.15, 0.82, 'highpass');
  }),
  rareRoots: () => voice('sfx3.rareRoots', () => {
    const k = nudge(1);
    [261.6, 293.7, 392, 440, 587.3, 659.3, 784].forEach((f, i) => {
      const at = [0, 0.24, 0.45, 0.63, 0.79, 0.94, 1.08][i];
      noise(0.014, 0.08, 1500 + i * 220, 2.2, master, 0, at);
      shaped(f * k, 0.75, 'sine', 0.13, [[1.015, 0], [1, 0.03]], 0.002, at);
      shaped(f * 3.01 * k, 0.16, 'triangle', 0.025, [], 0.002, at);
    });
    shaped(65.4 * k, 2.7, 'sine', 0.14, [], 0.9, 0.1);
    shaped(130.8 * k, 2.2, 'triangle', 0.05, [], 0.7, 0.5);
    notes([1046.5 * k, 1318.5 * k, 1568 * k], 0.05, 1.7, 'sine', 0.075, 0, master, 1.7);
    noise(1.2, 0.035, 6000, 0.7, master, 0.1, 1.7, 'highpass');
  }),
  rareWonder: () => voice('sfx3.rareWonder', () => {
    const k = nudge(1);
    shaped(92, 0.2, 'sine', 0.24, [[1.4, 0], [0.8, 0.16]], 0.004);
    shaped(98, 0.22, 'sine', 0.2, [[1.4, 0], [0.8, 0.16]], 0.004, 0.2);
    noise(0.012, 0.1, 4600, 0.8, master, 0, 0.4, 'highpass');
    shaped(392 * k, 0.32, 'triangle', 0.09, [[1, 0], [2, 0.24]], 0.01, 0.4);
    [587.3, 784, 1174.7, 1568].forEach((f, i) => {
      const at = 0.62 + [0, 0.1, 0.2, 0.42][i], last = i === 3;
      shaped(f * k, last ? 1.6 : 0.5, 'sine', last ? 0.12 : 0.11, [], 0.003, at);
      shaped(f * 2.005 * k, last ? 1.1 : 0.3, 'sine', 0.035, [], 0.003, at);
    });
    shaped(261.6 * k, 1.5, 'sine', 0.09, [], 0.01, 1.04);
    noise(1.1, 0.04, 7000, 0.7, master, 0.05, 1.04, 'highpass');
  }),
  /** Water meets fire or lava: a hiss of steam (louder for a quench). */
  hiss: (big: boolean) => voice('sfx3.hiss', () => { noise(big ? 0.6 : 0.3, big ? 0.3 : 0.18, jitter(5200), 0.7, master, 0.02, 0, 'highpass'); if (big) tone(jitter(180), 0.3, 'sine', 0.08, 0.6); }),
  /** Something catches fire: a soft whump over a low body, a crackle, and the fire's crackle going on after it. */
  catch: () => voice('sfx3.catch', () => {
    noise(0.25, 0.4, jitter(380), 0.9, master, 0.02); tone(jitter(90), 0.2, 'sine', 0.12, 0.7);
    noise(0.08, 0.24, jitter(3000), 3, master, 0, 0.09); noise(0.35, 0.08, jitter(2500), 2.5, master, 0.05, 0.15);
  }),
  /**
   * Into the water (`speed` the body's speed in blocks/s as it meets the water; cues.ts splashSize): a sharp hiss of
   * spray, the slap of the surface, a low plunge that sweeps down (and a sub thump for a long fall), then a fizz of air and
   * a few bubbles. A walk in is a small wade and a long fall a big splash; under 1.2 s at the biggest.
   */
  splash: (speed = 0) => voice('sfx3.splash', () => {
    // `s` sets the lengths and the pitch; `w` (its square root) the levels, so a one-block hop already sounds well over a wade
    const s = splashSize(speed), w = Math.sqrt(s);
    noise(0.025 + 0.02 * s, 0.06 + 0.09 * w, jitter(4500), 0.7, master, 0, 0, 'highpass');
    noise(0.12 + 0.2 * s, 0.15 + 0.13 * w, jitter(1100 - 300 * s), 0.8, master, 0.004);
    tone(jitter(260 - 90 * s), 0.14 + 0.16 * s, 'sine', 0.12 + 0.12 * w, 0.3);
    if (s > 0.35) tone(jitter(68), 0.25 + 0.15 * s, 'sine', 0.16 * s, 0.55, master, 0.03);
    noise(0.3 + 0.55 * s, 0.06 + 0.09 * w, jitter(2800), 0.7, master, 0.05, 0.04, 'highpass');
    bubbles(2 + Math.round(s), 500, 1500, 0.06, 0.15 + 0.45 * s, 0.05 + 0.04 * w);
  }),
  /** Out of the water (`vy` the body's speed going up; cues.ts emergeSize): a lighter slap, the water running off the
   *  body and two drops. */
  emerge: (vy = 0) => voice('sfx3.emerge', () => {
    const s = emergeSize(vy);
    noise(0.08 + 0.08 * s, 0.12 + 0.18 * s, jitter(1500), 0.8, master, 0.006);
    noise(0.25 + 0.3 * s, 0.05 + 0.07 * s, jitter(2200), 0.7, master, 0.03, 0.03, 'highpass');
    bubbles(2, 900, 1800, 0.12, 0.35, 0.05);
  }),
  /** Out of breath: a dull bubble that rises, a burble of water and the small bubbles that escape with it. */
  buried: () => voice('sfx3.buried', () => {
    noise(0.14, 0.18, jitter(420), 0.8, master, 0, 0, 'lowpass');
    tone(jitter(140), 0.12, 'sine', 0.11, 0.62);
  }),
  gulp: () => voice('sfx3.gulp', () => {
    tone(jitter(150), 0.18, 'sine', 0.2, 1.8); noise(0.12, 0.08, jitter(600), 1, master, 0.01);
    bubbles(3, 400, 900, 0.02, 0.25, 0.07);
  }),
  creak: () => { tone(jitter(140), 0.35, 'sawtooth', 0.08, 1.8); noise(0.3, 0.2, jitter(700), 3, master, 0.04); },
  spit: () => { tone(jitter(420), 0.09, 'sine', 0.16, 2.2); noise(0.05, 0.12, jitter(2400), 2); },
  /** R: a soft breath out as the screen goes dark. */
  restart: () => { tone(294, 0.6, 'sine', 0.14, 0.5); noise(0.5, 0.08, 500, 0.8, master, 0.05); },
  fov: (wider: boolean) => tone(wider ? 660 : 520, 0.06, 'triangle', 0.09, wider ? 1.3 : 0.8),
  shutter: () => voice('sfx3.shutter', () => {
    noise(0.005, 0.16, jitter(6000), 0.7, master, 0, 0, 'highpass');
    shaped(jitter(1900), 0.03, 'square', 0.05, [[1, 0], [0.55, 0.03]]);
    shaped(jitter(1400), 0.035, 'square', 0.04, [[1, 0], [0.6, 0.035]], 0.002, 0.07);
    tone(jitter(140), 0.08, 'sine', 0.12, 0.7);
    swept(0.42, 0.09, 900, 2400, 3, 'bandpass', 0.02, 0.14);
  }),
  photoGone: () => voice('sfx3.photoGone', () => {
    noise(0.006, 0.06, jitter(3200), 0.8, master, 0, 0, 'highpass');
    shaped(jitter(520), 0.4, 'sine', 0.1, [[1, 0], [0.35, 0.4]]);
    noise(0.55, 0.06, 700, 0.7, master, 0.04, 0.05, 'lowpass');
  }),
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

const HEART_SIGNATURE_DELAY = 0.32;

export const sfxHeart = {
  collected: (kind: HeartKind) => {
    sfx3.heartPickup(kind);
    if (kind !== 'red' && kind !== 'berserker') after(HEART_SIGNATURE_DELAY, sfxHeart[kind]);
  },
  blue: () => notes([587, 880], 0.09, 0.17, 'sine', 0.14),
  black: () => { tone(330, 0.14, 'sine', 0.14); tone(165, 0.3, 'sine', 0.13, 0, master, 0.1); },
  /** The black heart's aura touching projections (#178): a soft, low hiss that swells in from silence, at most once a second. */
  blackAura: () => { noise(0.24, 0.15, jitter(380), 1.1, master, 0.05); noise(0.3, 0.07, jitter(140), 0.8, master, 0.08); },
  stone: () => { noise(0.14, 0.3, 700, 1.4); tone(196, 0.25, 'triangle', 0.16, 1.2); tone(988, 0.2, 'triangle', 0.06, 0, master, 0.12); },
  /** The stone heart takes half a hit: a click of stone, its knock and a low body. */
  stoneHit: () => voice('sfxHeart.stoneHit', () => {
    noise(0.01, 0.07, jitter(5000), 0.7, master, 0, 0, 'highpass'); noise(0.1, 0.3, jitter(1100), 2);
    tone(jitter(150), 0.12, 'square', 0.08, 0.7); tone(jitter(80), 0.15, 'sine', 0.18, 0.6);
  }),
  blood: () => { tone(98, 0.18, 'sine', 0.28, 0.8); tone(110, 0.22, 'sine', 0.24, 0.8, master, 0.26); },
  bloodEnd: () => tone(220, 0.3, 'sine', 0.12, 0.7),
  star: () => notes([784, 988, 1175, 1568], 0.055, 0.14, 'triangle', 0.12),
  starEnd: () => notes([1175, 988, 784], 0.08, 0.16, 'triangle', 0.09),
  berserk: () => { noise(0.7, 0.42, 160, 0.6, master, 0.03, 0, 'lowpass'); tone(55, 0.9, 'sawtooth', 0.16, 1.6); tone(82, 0.9, 'square', 0.07, 1.5); },
  layerLost: () => { noise(0.3, 0.26, 1600, 0.9); tone(523, 0.3, 'triangle', 0.1, 0.5); },
  berserkEnd: () => { tone(110, 0.8, 'sawtooth', 0.1, 0.4); noise(0.6, 0.2, 300, 0.7, master, 0.05); },
  reflect: () => voice('sfxHeart.reflect', () => { tone(jitter(1400), 0.08, 'square', 0.08, 0.6); noise(0.05, 0.2, 3000, 3); }),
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
  ascend: () => {
    if (!ctx || silent()) return;
    if (!ascendSound.play(ctx, master, voicePitch)) {
      swept(2.3, 0.2, 220, 2600, 0.9, 'bandpass', 1.1);
      shaped(98, 2.6, 'sine', 0.2, [[1, 0], [2, 2.3]], 0.5);
    }
  },
  ascendCut: () => { if (ctx) ascendSound.stop(ctx, 0.15); },
  creatureJoy: (x: number, y: number, z: number) => spatial.cue('creatureJoy', x, y, z),
  /** These short one-shots remain positioned in the terrain, like the material they describe. */
  noiseBuzz: (x: number, y: number, z: number) => spatial.cue('noise-buzz', x, y, z),
  wormCut: (x: number, y: number, z: number) => spatial.cue('wormCut', x, y, z),
  sandSettle: (x: number, y: number, z: number) => spatial.cue('sandSettle', x, y, z),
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
