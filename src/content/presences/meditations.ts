// The Sanctuary's meditations (docs/design/built/presences/MEDITATION-APP.md): the six guided sittings the
// Boundary's meditation app runs, each one a tier 1 or 2 practice of the game, the three secret sittings that open
// after them (§3a, issue #1077), and the rules of a sitting's time. A sitting is planned from a meditation and a length; `momentAt` says what the screen shows at any
// elapsed time (the part, the guidance line, the breath). Nothing here reads a clock or the DOM.

import type { MessageKey } from '../../i18n';
import type { PalToken } from '../palette';

/** The sitting length is rolled for each visit, in whole seconds. */
export const MIN_LENGTH_SEC = 20;
export const MAX_LENGTH_SEC = 40;

export function randomLengthSec(rng: () => number): number {
  const range = MAX_LENGTH_SEC - MIN_LENGTH_SEC;
  return MIN_LENGTH_SEC + Math.min(range, Math.max(0, Math.floor(rng() * (range + 1))));
}

/** One sampled guidance line appears at the start of each part, then gives way to silence. */
export const LINE_MS = 6000;
/** With no paced breath the breath shape still moves, on a slow tide of this length. */
export const NATURAL_MS = 11000;

/** What the lungs do: fill, stay full, empty, stay empty; `natural` is the player's own pace. */
export type BreathKind = 'in' | 'full' | 'out' | 'empty' | 'natural';
/** A paced breath: its beats in order, in seconds. An empty pace is the natural breath. */
export type Pace = readonly (readonly [Exclude<BreathKind, 'natural'>, number])[];

const SLOW: Pace = [['in', 4], ['out', 6]];
const SLOWER: Pace = [['in', 5], ['out', 7]];
const LONG_OUT: Pace = [['in', 4], ['out', 8]];
const BOX4: Pace = [['in', 4], ['full', 4], ['out', 4], ['empty', 4]];
const BOX5: Pace = [['in', 5], ['full', 5], ['out', 5], ['empty', 5]];
const NATURAL: Pace = [];
/** The secret sittings' paces (§3a). Mula bandha: one in-breath, then one held breath for the whole hold part. */
const ONE_IN: Pace = [['in', 4]];
const HELD: Pace = [['full', 25]];
const LET_GO: Pace = [['out', 6], ['in', 4]];
/** Sufi circle: one circle of the chest per breath, forward on the in-breath, back on the out-breath. */
const CIRCLE: Pace = [['in', 2.5], ['out', 2.5]];
/** Breath of fire: about one quick breath a second through the nose; the out-breath is the forceful one. */
const FIRE: Pace = [['in', 0.5], ['out', 0.5]];

export type SceneId = 'ground' | 'dusk' | 'night' | 'box' | 'warm' | 'river' | 'mula' | 'sufi' | 'fire';
export type TextureId = 'earth' | 'wind' | 'air' | 'none' | 'breath' | 'river';

export interface Part {
  id: string;
  /** The part's share of the sitting, in hundredths. A meditation's shares add to 100. */
  share: number;
  pace: Pace;
  /** The scene effect that belongs to this part alone (the painter in render/meditation-scenes.ts). */
  effect: string;
  /** The pad chord of this part, in semitones above the root. */
  chord: readonly number[];
  /** How many guidance lines the part has (`med.<id>.<part>.1` … `.n`). */
  lines: number;
}

export interface Music {
  /** The root of the pad, in hertz; the drone sits an octave below. */
  root: number;
  /** The scale the bell notes are drawn from, in semitones. */
  scale: readonly number[];
  pad: OscillatorType;
  bell: OscillatorType;
  /** Seconds between bell notes: shortest and longest. */
  bellEvery: readonly [number, number];
  /** Octaves above the root where the bells ring. */
  bellOctave: number;
  texture: TextureId;
}

export interface Sounds {
  timbre: OscillatorType;
  /** The in-breath's glide and the out-breath's, from and to, in semitones above the root. */
  in: readonly [number, number];
  out: readonly [number, number];
  /** The note of a hold, or null for silence. */
  hold: number | null;
  /** The chime that opens each part: its notes in order, in semitones above the root. */
  part: readonly number[];
}

export type PaletteRole = 'high' | 'mid' | 'deep' | 'glow' | 'accent' | 'accent2' | 'mote' | 'ink';

export interface Sequence {
  id: SceneId;
  /** The tier of the practice it comes from: what it asks of attention, not what it gives. */
  tier: 1 | 2;
  /** The game's practice this meditation is (an item id), or null for a secret sitting (it is no practice of the
   *  game), and its sources in docs/lore/SOURCES.md. */
  practice: string | null;
  sources: readonly string[];
  scene: SceneId;
  parts: readonly Part[];
  music: Music;
  sounds: Sounds;
  /** A secret sitting (§3a): shown only once `secretMeditationsOpen`, with no achievement of its own. */
  secret?: true;
  /** A fixed length range in whole seconds, rolled inclusive, instead of MIN_LENGTH_SEC to MAX_LENGTH_SEC. A sitting
   *  with one holds a timed technique: Add time is not offered, and Next part shortens the sitting instead of
   *  lengthening the parts that follow (a held breath must never grow past its range). */
  length?: readonly [number, number];
  /** Where the library's live preview shows the scene (part plus progress). 2.75 when unset. */
  preview?: number;
}

export const SEQUENCES: readonly Sequence[] = [
  {
    id: 'ground', tier: 1, practice: 'grounding', sources: ['somatic'], scene: 'ground',
    parts: [
      { id: 'arrive', share: 10, pace: NATURAL, effect: 'dustSettles', chord: [0, 7, 14], lines: 2 },
      { id: 'legs', share: 25, pace: SLOW, effect: 'rootsGrow', chord: [0, 7, 10, 14], lines: 3 },
      { id: 'belly', share: 25, pace: SLOW, effect: 'columnRises', chord: [-2, 5, 10, 14], lines: 3 },
      { id: 'face', share: 25, pace: LONG_OUT, effect: 'leavesGather', chord: [3, 7, 10, 17], lines: 3 },
      { id: 'return', share: 15, pace: NATURAL, effect: 'wholeGlow', chord: [0, 7, 12, 16], lines: 2 },
    ],
    music: { root: 146.83, scale: [0, 2, 3, 5, 7, 9, 10], pad: 'triangle', bell: 'triangle', bellEvery: [7, 15], bellOctave: 1, texture: 'earth' },
    sounds: { timbre: 'sine', in: [-12, -5], out: [-5, -12], hold: null, part: [-12, -5] },
  },
  {
    id: 'dusk', tier: 1, practice: 'gratitude', sources: ['positive-psychology'], scene: 'dusk',
    parts: [
      { id: 'arrive', share: 10, pace: NATURAL, effect: 'duskFalls', chord: [0, 7, 14], lines: 2 },
      { id: 'small', share: 25, pace: SLOW, effect: 'oneLantern', chord: [0, 4, 7, 14], lines: 3 },
      { id: 'holds', share: 25, pace: SLOW, effect: 'lanternPairs', chord: [-3, 4, 9, 12], lines: 3 },
      { id: 'given', share: 25, pace: SLOWER, effect: 'skyOfLanterns', chord: [5, 9, 12, 16], lines: 3 },
      { id: 'return', share: 15, pace: NATURAL, effect: 'lanternsToStars', chord: [0, 7, 12, 16], lines: 2 },
    ],
    music: { root: 174.61, scale: [0, 2, 4, 7, 9], pad: 'sine', bell: 'sine', bellEvery: [5, 11], bellOctave: 2, texture: 'wind' },
    sounds: { timbre: 'sine', in: [0, 7], out: [12, 12], hold: null, part: [0, 4, 7] },
  },
  {
    id: 'night', tier: 1, practice: 'visualization', sources: ['sports-psych'], scene: 'night',
    parts: [
      { id: 'arrive', share: 10, pace: NATURAL, effect: 'starsComeOut', chord: [0, 7, 14], lines: 2 },
      { id: 'way', share: 20, pace: SLOW, effect: 'mountainsRise', chord: [0, 6, 7, 14], lines: 3 },
      { id: 'place', share: 30, pace: SLOW, effect: 'auroraUnfolds', chord: [2, 6, 9, 14], lines: 3 },
      { id: 'senses', share: 25, pace: SLOWER, effect: 'waterMirrors', chord: [-1, 4, 6, 11], lines: 3 },
      { id: 'return', share: 15, pace: NATURAL, effect: 'paleDawn', chord: [0, 4, 7, 11], lines: 2 },
    ],
    music: { root: 164.81, scale: [0, 2, 4, 6, 7, 9, 11], pad: 'sine', bell: 'sine', bellEvery: [6, 13], bellOctave: 3, texture: 'air' },
    sounds: { timbre: 'sine', in: [12, 19], out: [19, 12], hold: null, part: [12, 19] },
  },
  {
    id: 'box', tier: 2, practice: 'boxbreathing', sources: ['breathwork'], scene: 'box',
    parts: [
      { id: 'arrive', share: 10, pace: NATURAL, effect: 'squareDraws', chord: [0, 7, 14], lines: 2 },
      { id: 'four', share: 25, pace: BOX4, effect: 'beadAndTrail', chord: [0, 5, 7, 14], lines: 3 },
      { id: 'holds', share: 25, pace: BOX4, effect: 'nestedSquares', chord: [0, 2, 7, 12], lines: 3 },
      { id: 'wide', share: 25, pace: BOX5, effect: 'tileField', chord: [-2, 5, 7, 12], lines: 3 },
      { id: 'return', share: 15, pace: NATURAL, effect: 'squareToCircle', chord: [0, 4, 7, 12], lines: 2 },
    ],
    music: { root: 110, scale: [0, 2, 5, 7, 9], pad: 'triangle', bell: 'sine', bellEvery: [9, 17], bellOctave: 2, texture: 'none' },
    sounds: { timbre: 'triangle', in: [0, 7], out: [7, 0], hold: 12, part: [-12] },
  },
  {
    id: 'warm', tier: 2, practice: 'selfcompassion', sources: ['self-compassion'], scene: 'warm',
    parts: [
      { id: 'arrive', share: 10, pace: NATURAL, effect: 'orbSteadies', chord: [0, 7, 16], lines: 2 },
      { id: 'self', share: 25, pace: SLOW, effect: 'ringsStayClose', chord: [0, 4, 9, 14], lines: 3 },
      { id: 'close', share: 25, pace: SLOW, effect: 'twoOrbsMeet', chord: [5, 9, 12, 16], lines: 3 },
      { id: 'all', share: 25, pace: SLOWER, effect: 'manyOrbsJoined', chord: [-3, 4, 7, 12], lines: 3 },
      { id: 'return', share: 15, pace: NATURAL, effect: 'oneGlow', chord: [0, 4, 7, 9], lines: 2 },
    ],
    music: { root: 196, scale: [0, 2, 4, 7, 9], pad: 'sine', bell: 'triangle', bellEvery: [6, 12], bellOctave: 1, texture: 'breath' },
    sounds: { timbre: 'sine', in: [-5, 0], out: [0, 7], hold: null, part: [4, 9] },
  },
  {
    id: 'river', tier: 2, practice: 'thinkwaitfast', sources: ['siddhartha', 'tao-te-ching'], scene: 'river',
    parts: [
      { id: 'arrive', share: 10, pace: NATURAL, effect: 'firstDrop', chord: [0, 7, 14], lines: 2 },
      { id: 'sounds', share: 25, pace: NATURAL, effect: 'streamsAndRings', chord: [0, 4, 7, 10], lines: 3 },
      { id: 'leaves', share: 30, pace: SLOW, effect: 'leavesDrift', chord: [-2, 5, 9, 12], lines: 3 },
      { id: 'whole', share: 20, pace: NATURAL, effect: 'wideShimmer', chord: [5, 7, 12, 16], lines: 3 },
      { id: 'return', share: 15, pace: NATURAL, effect: 'moonOnStillWater', chord: [0, 7, 12, 16], lines: 2 },
    ],
    music: { root: 130.81, scale: [0, 2, 4, 5, 7, 9, 10], pad: 'sine', bell: 'triangle', bellEvery: [3, 8], bellOctave: 2, texture: 'river' },
    sounds: { timbre: 'sine', in: [7, 7], out: [0, -5], hold: null, part: [19, 14, 7] },
  },
];

/**
 * The three secret sittings (§3a, issue #1077; the owner's names and timings). They are extras to meditate more: no
 * achievement, no practice of the game. Each part's share is chosen with the sitting's length range so that the
 * technique itself lands on the owner's numbers: Mula bandha's hold is 56 % of 36 to 53 s (20.2 to 29.7 s); the Sufi
 * circle is exactly 40 s, 20 s each way; the Breath of fire is 60 % of 34 to 50 s (20.4 to 30 s). Each sitting's
 * first line holds its safety line, so it is always shown (a part with one line always shows it).
 */
export const SECRET_SEQUENCES: readonly Sequence[] = [
  {
    id: 'mula', tier: 2, practice: null, sources: ['mula-bandha'], scene: 'mula', secret: true, length: [36, 53], preview: 2.5,
    parts: [
      { id: 'arrive', share: 16, pace: NATURAL, effect: 'emberAtBase', chord: [0, 7, 12], lines: 1 },
      { id: 'inhale', share: 8, pace: ONE_IN, effect: 'lightClimbs', chord: [0, 5, 10, 14], lines: 1 },
      { id: 'hold', share: 56, pace: HELD, effect: 'ringHolds', chord: [-5, 2, 7, 12], lines: 3 },
      { id: 'release', share: 20, pace: LET_GO, effect: 'ringOpens', chord: [0, 4, 7, 14], lines: 2 },
    ],
    music: { root: 98, scale: [0, 2, 3, 7, 8], pad: 'triangle', bell: 'sine', bellEvery: [10, 18], bellOctave: 2, texture: 'earth' },
    sounds: { timbre: 'sine', in: [-12, 0], out: [0, -12], hold: -5, part: [-12, -5, 0] },
  },
  {
    id: 'sufi', tier: 2, practice: null, sources: ['sufi-circle'], scene: 'sufi', secret: true, length: [40, 40], preview: 0.5,
    parts: [
      { id: 'one', share: 50, pace: CIRCLE, effect: 'circleOneWay', chord: [0, 7, 10, 15], lines: 1 },
      { id: 'other', share: 50, pace: CIRCLE, effect: 'circleOtherWay', chord: [-2, 5, 10, 14], lines: 2 },
    ],
    music: { root: 207.65, scale: [0, 1, 4, 5, 7, 8, 11], pad: 'sine', bell: 'triangle', bellEvery: [4, 9], bellOctave: 1, texture: 'wind' },
    sounds: { timbre: 'triangle', in: [0, 5], out: [5, 0], hold: null, part: [7, 12] },
  },
  {
    id: 'fire', tier: 2, practice: null, sources: ['breath-of-fire'], scene: 'fire', secret: true, length: [34, 50], preview: 1.5,
    parts: [
      { id: 'arrive', share: 20, pace: NATURAL, effect: 'embersGather', chord: [0, 7, 14], lines: 1 },
      { id: 'fire', share: 60, pace: FIRE, effect: 'pulseFlares', chord: [0, 5, 7, 12], lines: 3 },
      { id: 'rest', share: 20, pace: NATURAL, effect: 'coalsSettle', chord: [-3, 4, 9, 12], lines: 2 },
    ],
    music: { root: 123.47, scale: [0, 2, 3, 5, 7, 10], pad: 'triangle', bell: 'triangle', bellEvery: [8, 14], bellOctave: 2, texture: 'breath' },
    sounds: { timbre: 'sine', in: [0, 2], out: [7, 0], hold: null, part: [0, 7, 12] },
  },
];

/** Every sitting the app can run: the six, then the three secret ones. */
export const ALL_SEQUENCES: readonly Sequence[] = [...SEQUENCES, ...SECRET_SEQUENCES];

export type SequenceId = Sequence['id'];
/** The six meditations (the library before the secret ones open, the ascent, the achievements). */
export const SEQUENCE_IDS: readonly SequenceId[] = SEQUENCES.map(s => s.id);
export const SECRET_SEQUENCE_IDS: readonly SequenceId[] = SECRET_SEQUENCES.map(s => s.id);
export const SEQUENCE: Readonly<Record<SequenceId, Sequence>> = Object.fromEntries(ALL_SEQUENCES.map(s => [s.id, s])) as Record<SequenceId, Sequence>;

/** The achievement that one hour of meditation in all unlocks (src/content/achievements.ts). */
export const HOUR_ACHIEVEMENT = 'meditation.hour';
/** The six achievements of the six meditations, each earned by finishing one three times. */
export const SIX_ACHIEVEMENTS: readonly string[] = SEQUENCE_IDS.map(id => `meditation.${id}`);

/**
 * Whether the three secret sittings are open (§3a, the owner's rule): all six meditation achievements are
 * unlocked, or the hour of meditation is. Read from the achievements the save keeps (`has` is the keeper's
 * `unlocked`); nothing new is stored and no achievement is added.
 */
export function secretMeditationsOpen(has: (achievement: string) => boolean): boolean {
  return has(HOUR_ACHIEVEMENT) || SIX_ACHIEVEMENTS.every(id => has(id));
}

/** A sitting's length in whole seconds: the secret sittings roll inside their own range, the six from 20 to 40. */
export function sittingLengthSec(seq: Sequence, rng: () => number): number {
  if (!seq.length) return randomLengthSec(rng);
  const [lo, hi] = seq.length, range = hi - lo;
  return lo + Math.min(range, Math.max(0, Math.floor(rng() * (range + 1))));
}

export const palOf = (id: SceneId | 'app', role: PaletteRole): PalToken => `med.${id}.${role}` as PalToken;

export const nameKey = (s: Sequence) => `med.${s.id}.name` as MessageKey;
export const blurbKey = (s: Sequence) => `med.${s.id}.blurb` as MessageKey;
export const partKey = (s: Sequence, part: number) => `med.${s.id}.${s.parts[part].id}.name` as MessageKey;
export const lineKey = (s: Sequence, part: number, line: number) => `med.${s.id}.${s.parts[part].id}.${line}` as MessageKey;

export const GESTURES: Readonly<Record<SequenceId, number>> = {
  ground: 5, dusk: 5, night: 5, box: 5, warm: 5, river: 5, mula: 3, sufi: 3, fire: 3,
};
const DAY_MS = 86_400_000;

export function gestureNumber(id: SequenceId, date: Date, earlier: number): number {
  const day = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
  return (day + earlier) % GESTURES[id] + 1;
}
export const gestureKey = (id: SequenceId, n: number) => `gesture.${id}.${n}` as MessageKey;
export const BREATH_KEY: Record<BreathKind, MessageKey> = {
  in: 'sanctuary.breath.in', full: 'sanctuary.breath.full', out: 'sanctuary.breath.out', empty: 'sanctuary.breath.empty', natural: 'sanctuary.breath.natural',
};

/** A planned sitting: where each part starts. `bounds` has one more entry than there are parts; the last is the total. */
export interface Plan { seq: Sequence; totalMs: number; bounds: readonly number[]; lines: readonly number[] }

function share(seq: Sequence, from: number, startMs: number, totalMs: number): number[] {
  const parts = seq.parts.slice(from);
  const sum = parts.reduce((a, p) => a + p.share, 0);
  const out: number[] = [];
  let acc = 0;
  for (const p of parts) {
    acc += p.share;
    out.push(startMs + Math.round((totalMs - startMs) * acc / sum));
  }
  out[out.length - 1] = totalMs;
  return out;
}

export function planSitting(seq: Sequence, seconds: number, rng: () => number): Plan {
  const totalMs = seconds * 1000;
  const lines = seq.parts.map(part => Math.floor(rng() * part.lines) + 1);
  return { seq, totalMs, bounds: [0, ...share(seq, 0, 0, totalMs)], lines };
}

export function partAt(plan: Plan, elapsedMs: number): number {
  const t = Math.min(Math.max(0, elapsedMs), plan.totalMs);
  const last = plan.seq.parts.length - 1;
  for (let i = 0; i < last; i++) if (t < plan.bounds[i + 1]) return i;
  return last;
}

/** Next part: the part in course ends now and the time it had left goes to the parts that follow, by their
 *  shares. The sitting keeps its length. The last part cannot be skipped. A sitting with a fixed `length` (a timed
 *  technique) instead keeps every part that follows as long as it was, so the sitting is shorter by the time skipped. */
export function skipPart(plan: Plan, elapsedMs: number): Plan {
  const i = partAt(plan, elapsedMs);
  if (i >= plan.seq.parts.length - 1 || elapsedMs >= plan.totalMs) return plan;
  const now = Math.max(plan.bounds[i], Math.round(elapsedMs));
  if (plan.seq.length) {
    const cut = plan.bounds[i + 1] - now;
    return { ...plan, totalMs: plan.totalMs - cut, bounds: [...plan.bounds.slice(0, i + 1), ...plan.bounds.slice(i + 1).map(b => b - cut)] };
  }
  return { ...plan, bounds: [...plan.bounds.slice(0, i + 1), now, ...share(plan.seq, i + 1, now, plan.totalMs)] };
}

/** Add time: the presses add these lengths in order, in seconds. After the last one, every press adds the last one. */
export const EXTEND_STEPS_SEC = [30, 60, 300, 600] as const;
/** The longest sitting the Sanctuary holds, in seconds: an hour. Add time stops here. */
export const MAX_SITTING_SEC = 3600;

/** The seconds the next press of Add time adds to a sitting that is `totalSec` long after `index` presses. Zero when
 *  the sitting is already at the hour. The last press is cut short so the sitting ends on the hour, never past it. */
export function extensionSec(index: number, totalSec: number): number {
  const step = EXTEND_STEPS_SEC[Math.min(index, EXTEND_STEPS_SEC.length - 1)];
  return Math.max(0, Math.min(step, MAX_SITTING_SEC - totalSec));
}

/** Adds `addMs` to the sitting. The part in course keeps its end, so the time it has left does not change; the
 *  added time is shared by the parts that follow, by their shares. In the last part it goes to that part. */
export function extendPlan(plan: Plan, elapsedMs: number, addMs: number): Plan {
  const totalMs = plan.totalMs + addMs;
  const i = partAt(plan, elapsedMs);
  if (i >= plan.seq.parts.length - 1) return { ...plan, totalMs, bounds: [...plan.bounds.slice(0, -1), totalMs] };
  return { ...plan, totalMs, bounds: [...plan.bounds.slice(0, i + 2), ...share(plan.seq, i + 1, plan.bounds[i + 1], totalMs)] };
}

export interface Moment {
  part: number;
  /** How far into the part, 0 to 1. */
  partT: number;
  /** The sampled guidance line on screen, counted from 1, or 0 during the quiet part of a section. */
  line: number;
  lineSeq: number;
  breath: BreathKind;
  /** How far into this beat of the breath, 0 to 1. */
  breathT: number;
  /** The seconds this beat lasts as the part stretches it to hold whole breaths, for the count on screen. */
  beatS: number;
  /** A count of beats since the part began, so a new beat can be told from the last. */
  beat: number;
  /** How full the lungs are, 0 to 1: what the breath shape draws. */
  lung: number;
  secondsLeft: number;
  done: boolean;
}

const ease = (x: number) => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, x))) / 2;

export function momentAt(plan: Plan, elapsedMs: number): Moment {
  const t = Math.min(Math.max(0, elapsedMs), plan.totalMs);
  const part = partAt(plan, t);
  const def = plan.seq.parts[part];
  const start = plan.bounds[part], ms = Math.max(1, plan.bounds[part + 1] - start);
  const into = Math.min(t - start, ms - 0.001);
  const line = into < LINE_MS ? plan.lines[part] : 0;
  let breath: BreathKind = 'natural', breathT = 0, beat = 0, lung = 0, beatS = NATURAL_MS / 1000;
  const cycle = def.pace.reduce((a, [, s]) => a + s * 1000, 0);
  if (cycle > 0) {
    const cycles = Math.max(1, Math.round(ms / cycle));
    const stretch = ms / cycles / cycle;
    const n = Math.min(cycles - 1, Math.floor(into / (cycle * stretch)));
    let at = into - n * cycle * stretch;
    for (const [i, [kind, s]] of def.pace.entries()) {
      const len = s * 1000 * stretch;
      if (at < len || i === def.pace.length - 1) {
        breath = kind; breathT = Math.min(1, at / len); beat = n * def.pace.length + i; beatS = s * stretch;
        break;
      }
      at -= len;
    }
    lung = breath === 'in' ? ease(breathT) : breath === 'full' ? 1 : breath === 'out' ? 1 - ease(breathT) : 0;
  } else {
    const tide = (into % NATURAL_MS) / NATURAL_MS;
    breathT = tide; beat = Math.floor(into / NATURAL_MS);
    lung = 0.5 - Math.cos(2 * Math.PI * tide) / 2;
  }
  return {
    part, partT: into / ms, line, lineSeq: line > 0 ? part * 1000 + line : part * 1000,
    breath, breathT, beatS, beat, lung,
    secondsLeft: Math.ceil((plan.totalMs - t) / 1000),
    done: t >= plan.totalMs,
  };
}

export type Outcome = 'cancel' | 'quick' | 'complete';

/** The practice tiers (quality 1 to 4) the Boundary's chest draws from: the quick reward is tier 1 or 2, a
 *  finished meditation is tier 3 or 4. Not now draws nothing. */
export function rewardBand(outcome: Exclude<Outcome, 'cancel'>, rootsChest = false): [number, number] {
  return outcome === 'complete' ? [3, rootsChest ? 3 : 4] : [1, 2];
}
