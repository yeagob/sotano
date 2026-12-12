// Cosmetic randomness, in three independent streams (docs/architecture/RNG.md, issue #645):
//   fx      particles, camera shake, cube spin, debris launch and hop, spawn sparks, tells
//   sound   every draw of the sound: cue jitter and gain spread, the music planner, meditation bells and noise
//   wander  a peaceful creature's drift (`wander`, `flee` in src/enemies/behaviours.ts)
// A draw on one stream never moves another, so a change to the sound cannot move a loose cube or a creature.
// It may use Math.random because it must never decide an outcome. Structure code (src/world, src/content) must
// not import this module; a test checks it. The sandbox seeds it (`seedFx`) so a scenario replays tick for tick
// (docs/architecture/SANDBOX.md).

/** One cosmetic stream: [0, 1) draws, Math.random until seeded. */
export interface FxStream {
  /** [0, 1) */
  random(): number;
  /** [-r, r) */
  spread(r: number): number;
  range(min: number, max: number): number;
}

/** mulberry32 from `seed`: the fixed sequence of a seeded stream. */
function mulberry(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stream(): FxStream & { seed(seed: number | null): void } {
  let draw: () => number = Math.random;
  return {
    seed(seed) { draw = seed === null ? Math.random : mulberry(seed); },
    random: () => draw(),
    spread: (r) => (draw() * 2 - 1) * r,
    range: (min, max) => min + (max - min) * draw(),
  };
}

const presentation = stream(), soundStream = stream(), wanderStream = stream();

/** Each stream's seed salt: the presentation stream keeps the root itself (its sequence predates the split). */
const SOUND_SALT = 0x50a1d5ed, WANDER_SALT = 0x3a7de12b;
const salted = (seed: number, salt: number) => Math.imul((seed ^ salt) >>> 0, 0x9e3779b1) >>> 0;

/** Fixed sequences from `seed` for all three streams, or Math.random again with null. */
export function seedFx(seed: number | null) {
  presentation.seed(seed);
  soundStream.seed(seed === null ? null : salted(seed, SOUND_SALT));
  wanderStream.seed(seed === null ? null : salted(seed, WANDER_SALT));
}

/** Particles, shake, cubes and every other cosmetic draw that is neither sound nor a creature's wander. */
export const fx: FxStream = presentation;
/** The sound's own stream (src/audio): change the sound freely, nothing else moves. */
export const soundFx: FxStream = soundStream;
/** A peaceful creature's drift: its own stream, so sound and particles never steer it. */
export const wanderFx: FxStream = wanderStream;
