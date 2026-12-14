// The Roots' mastery table (docs/design/built/levels/roots/REWARDS.md §2-7): what floor 0 lays out for
// a mastery level from 0 to 100. A pure function of the level: no RNG, no save, no DOM. Floor 0 reads it
// when the Roots are carved (package C2), the crate chance reads its factor, and the achievement notice
// reads the gain lines of the new level (`gainsAt`).
//
// Every step is kept at higher levels on the base table. The current curve gives levels 0 to 3 a temporary
// level-15 reward package (#941). Two kinds of step (issue #902): the unlocks (the extra
// practices, the chest draws, the call, the altar, the second Sanctuary) sit at fixed levels; the counted loot
// (keys, bombs, hearts, free chests) and the crate factor follow `masteryCurve`, strong for ten levels and then
// slower and slower up to 100.

import type { HeartKind } from '../heart-art';
import { CRATE_DROP, CRATE_DROP_MIN } from './crates';

export const MASTERY_MAX = 100;
/** The most a crate on floor 0 can give something: a crate never always gives. */
export const CRATE_CHANCE_CAP = 0.75;

/** A quality band in stars: 1 (★) to 4 (★★★★), the items' own scale (items/types.ts). */
export type Tier = 1 | 2 | 3 | 4;
export interface TierBand { readonly min: Tier; readonly max: Tier }

/** The practices the Roots lay on pedestals and the altar draw from (★ to ★★★, the gentle practices). */
export const EXTRA_PRACTICE_BAND: TierBand = { min: 1, max: 3 };

export interface RootsRewards {
  /** The level this table was read at, clamped to 0…100. */
  readonly level: number;
  /** Loose keys in the lesson rooms. Historical level 0 has none guaranteed (see `oneOfKeyOrBomb`). */
  readonly keys: number;
  /** Loose bombs. Historical level 0 has none guaranteed. */
  readonly bombs: number;
  /** Historical curves at level 0 only: the floor lays exactly one of a key or a bomb, the choice drawn per seed. */
  readonly oneOfKeyOrBomb: boolean;
  /** Loose hearts, in the order the table adds them. */
  readonly hearts: readonly HeartKind[];
  /** Free chests (no key needed) in the lesson rooms, at most one a room. */
  readonly freeChests: number;
  /** Draws a free chest gives when opened, inclusive: 1 to 3, 2 to 4 from level 33, 3 to 5 from level 70. */
  readonly chestDraws: { readonly min: number; readonly max: number };
  /** Multiplies the floor's crate chance (see `rootsCrateChance`). */
  readonly crateFactor: number;
  /** Extra practices on pedestals in the Roots, each in EXTRA_PRACTICE_BAND. */
  readonly extraPractices: number;
  /** The altar in the start room, or null before level 80. Its band rises at 90. */
  readonly altar: TierBand | null;
  /** A second Sanctuary (a free chest with its own Boundary), from level 100. */
  readonly secondSanctuary: boolean;
  /** The Roots' call (issue #295), from level 50: at run start what the Roots lay flies to the player (`roots-call.ts`). */
  readonly rootsCall: boolean;
}

/** Each extra practice: one more from the level given. These are unlocks, not loot: issue #902 left them where they were. */
const PRACTICES_AT = [10, 25, 30] as const;

/**
 * The practice an extra practice site always holds (issue #277). `gain` names the step in the notice's own words when
 * the practice opens something of its own (the Book of Secrets opens the Recipe Book); without it the step is the plain
 * `mastery.gain.practice` line.
 */
export interface FixedPractice { readonly at: number; readonly item: string; readonly gain?: string }

export const FIXED_PRACTICES: readonly FixedPractice[] = [
  { at: PRACTICES_AT[0], item: 'fartlek' },
  { at: PRACTICES_AT[1], item: 'balasana' },
  { at: PRACTICES_AT[2], item: 'bookofsecrets', gain: 'mastery.gain.recipeBook' },
];

export function fixedPracticeAt(site: number, level: number, curve: RootsCurve = ROOTS_CURVE): string | null {
  const fixed = FIXED_PRACTICES[site];
  return fixed && rewardLevel(clampLevel(level), curve) >= fixed.at ? fixed.item : null;
}
/**
 * Each loose heart's kind, in the order the table adds them. Star hearts are halved (owner, 2026-11-12): only the first
 * one is ever laid, so the step that would give a second gives a second blood heart.
 */
const HEART_KINDS: readonly HeartKind[] = ['red', 'blue', 'stone', 'red', 'blood', 'star', 'blue', 'black', 'stone', 'blood', 'red'];

/** How many of each counted reward the table lays at level 100, the most it ever lays (REWARDS §6). */
export const ROOTS_LOOT_MAX = { keys: 6, bombs: 5, hearts: HEART_KINDS.length, freeChests: 6 } as const;

/**
 * Which curve lays the floor-0 rewards. 1 is the pre-#902 curve; 2 is the progressive curve; 3 adds
 * the temporary starter package. A saved run keeps its curve so that floor 0 can regenerate exactly.
 */
export type RootsCurve = 1 | 2 | 3;
export const ROOTS_CURVE_LEGACY: RootsCurve = 1;
export const ROOTS_CURVE_PROGRESSIVE: RootsCurve = 2;
export const ROOTS_CURVE: RootsCurve = 3;

/** Applies only to this floor’s reward table, never to the run’s real mastery or other unlocks. */
function rewardLevel(level: number, curve: RootsCurve): number {
  return curve === ROOTS_CURVE && level <= 3 ? 15 : level;
}

/**
 * The curve a run's generation inputs name (`GenInputs.rootsCurve`): a snapshot written before issue #902 names none
 * and keeps curve 1. Explicit curve 2 is preserved; unknown values read as the current curve.
 */
export function rootsCurveOf(saved: number | undefined): RootsCurve {
  if (saved === undefined || saved === ROOTS_CURVE_LEGACY) return ROOTS_CURVE_LEGACY;
  return saved === ROOTS_CURVE_PROGRESSIVE ? ROOTS_CURVE_PROGRESSIVE : ROOTS_CURVE;
}

/** The share of level 100's loot reached in the first ten levels: a straight, strong start (2.5 % a level). */
export const CURVE_EARLY_SHARE = 0.25;
/** The scale, in levels, of the slowing exponential from level 10 to 100: the bigger, the more even the late levels. */
export const CURVE_TAU = 60;

/**
 * The rebalanced curve (issue #902): the share, 0 to 1, of level 100's loot the Roots lay at a level. Straight from 0
 * to CURVE_EARLY_SHARE over levels 0 to 10, then a saturating exponential that reaches 1 at level 100, so every level
 * after 10 adds less than the level before it: about 0.016 at 11, 0.011 at 36, 0.006 at 67 and 0.004 at 100.
 */
export function masteryCurve(level: number): number {
  const L = clampLevel(level);
  if (L <= 10) return CURVE_EARLY_SHARE * L / 10;
  const span = MASTERY_MAX - 10;
  return CURVE_EARLY_SHARE + (1 - CURVE_EARLY_SHARE) * (1 - Math.exp(-(L - 10) / CURVE_TAU)) / (1 - Math.exp(-span / CURVE_TAU));
}

/**
 * The levels at which each of `count` units starts on the curve: unit k (from 1) at the first level whose share of
 * the count, rounded, reaches k. With `fromLevel1` the first unit starts at level 1 (level 1's key and bomb both).
 */
function curveSteps(count: number, fromLevel1 = false): number[] {
  const steps: number[] = [];
  for (let k = 1; k <= count; k++) {
    let at = MASTERY_MAX;
    for (let L = 1; L <= MASTERY_MAX; L++) if (count * masteryCurve(L) >= k - 0.5 - 1e-9) { at = L; break; }
    steps.push(fromLevel1 && k === 1 ? 1 : at);
  }
  return steps;
}

/** The crate factor at level 0, five times lower than any other floor, and at level 100. */
const CRATE_FACTOR_MIN = 0.2;
const CRATE_FACTOR_MAX = 2.0;

interface CurveTable {
  readonly keysAt: readonly number[];
  readonly bombsAt: readonly number[];
  readonly chestsAt: readonly number[];
  /** The level each heart of HEART_KINDS starts at, in the same order. */
  readonly heartsAt: readonly number[];
  readonly crateFactor: (level: number) => number;
}

const round2 = (x: number) => Math.round(x * 100) / 100;

/** The curve before issue #902 (a resumed old run only): one named step a level up to 40, then crates +0.02 a level. */
const LEGACY_CRATE_STEPS: readonly (readonly [number, number])[] = [
  [0, 0.2], [2, 0.3], [5, 0.4], [8, 0.5], [11, 0.6], [15, 0.7], [18, 0.8], [21, 0.9],
  [24, 1.0], [27, 1.1], [30, 1.2], [34, 1.3],
];
const LEGACY: CurveTable = {
  keysAt: [1, 6, 14, 22, 31, 37],
  bombsAt: [1, 9, 19, 28, 38],
  chestsAt: [4, 12, 17, 23, 29, 35],
  heartsAt: [3, 7, 13, 16, 20, 26, 32, 36, 39, 40, 60],
  crateFactor: level => {
    if (level >= 41) return round2(1.3 + 0.02 * (level - 40));
    let factor = LEGACY_CRATE_STEPS[0][1];
    for (const [at, value] of LEGACY_CRATE_STEPS) if (level >= at) factor = value;
    return factor;
  },
};

/** The rebalanced curve (issue #902): every count and the crate factor follow `masteryCurve`. */
const REBALANCED: CurveTable = {
  keysAt: curveSteps(ROOTS_LOOT_MAX.keys, true),
  bombsAt: curveSteps(ROOTS_LOOT_MAX.bombs, true),
  chestsAt: curveSteps(ROOTS_LOOT_MAX.freeChests),
  heartsAt: curveSteps(ROOTS_LOOT_MAX.hearts),
  crateFactor: level => round2(CRATE_FACTOR_MIN + (CRATE_FACTOR_MAX - CRATE_FACTOR_MIN) * masteryCurve(level)),
};

const CURVES: Readonly<Record<RootsCurve, CurveTable>> = { 1: LEGACY, 2: REBALANCED, 3: REBALANCED };

const DRAWS_UP_AT = 33;
const DRAWS_UP_AGAIN_AT = 70;
const ALTAR_AT = 80;
const ALTAR_BEST_AT = 90;
const SANCTUARY_AT = 100;

/** The Roots' call (issue #295): half of the mastery, so half of the way. From this level every run starts with the call. */
export const ROOTS_CALL_AT = 50;

/** Clamps a level to the table's range. Not a number reads as 0; a fraction is floored. */
export function clampLevel(level: number): number {
  const n = Number(level);
  return Number.isNaN(n) ? 0 : Math.min(MASTERY_MAX, Math.max(0, Math.floor(n)));
}

/** The free chests' draws at a level: 1 to 3, 2 to 4 from 33, 3 to 5 from 70. */
function chestDrawsAt(level: number): { readonly min: number; readonly max: number } {
  if (level >= DRAWS_UP_AGAIN_AT) return { min: 3, max: 5 };
  return level >= DRAWS_UP_AT ? { min: 2, max: 4 } : { min: 1, max: 3 };
}

/**
 * What the Roots lay out at a mastery level. Pure: the same level and curve always give the same table. `curve` is the
 * current one unless a resumed run started on the old one (`rootsCurveOf`).
 */
export function rootsRewards(level: number, curve: RootsCurve = ROOTS_CURVE): RootsRewards {
  const realLevel = clampLevel(level);
  const L = rewardLevel(realLevel, curve);
  const table = CURVES[curve] ?? REBALANCED;
  const reached = (at: readonly number[]) => at.filter(a => a <= L).length;
  return {
    level: realLevel,
    keys: reached(table.keysAt),
    bombs: reached(table.bombsAt),
    oneOfKeyOrBomb: L === 0,
    hearts: HEART_KINDS.slice(0, reached(table.heartsAt)),
    freeChests: reached(table.chestsAt),
    chestDraws: chestDrawsAt(L),
    crateFactor: table.crateFactor(L),
    extraPractices: reached(PRACTICES_AT),
    altar: L >= ALTAR_BEST_AT ? { min: 2, max: 4 } : L >= ALTAR_AT ? { min: 1, max: 3 } : null,
    secondSanctuary: L >= SANCTUARY_AT,
    rootsCall: L >= ROOTS_CALL_AT,
  };
}

/**
 * The chance a crate broken inside floor 0's band gives something at a mastery level: the floor's own base
 * chance (`floorCrateChance`, between CRATE_DROP_MIN and CRATE_DROP) times the crate factor, never above the cap.
 */
export function rootsCrateChance(base: number, level: number, curve: RootsCurve = ROOTS_CURVE): number {
  return Math.min(CRATE_CHANCE_CAP, base * rootsRewards(level, curve).crateFactor);
}

/**
 * One line of the notice: the message key (docs/design/built/levels/roots/REWARDS.md §7, `mastery.gain.*`)
 * and its numeric parameters. `stars` is a quality (1 to 4): the caller formats it with `qualityStars`.
 * `lo` and `hi` are percentages.
 */
export interface GainLine { readonly key: string; readonly params: Readonly<Record<string, number>> }

/**
 * The lines that name what the Roots gained when the player reaches `level`: the difference between the table at
 * level - 1 and at level. A level with two changes gives both lines, named steps first and the crate line last.
 * No gain is announced on leaving the starter package at level 4, or above the cap.
 */
export function gainsAt(level: number): GainLine[] {
  const L = clampLevel(level);
  if (L === 0 || Math.floor(level) > MASTERY_MAX) return [];
  const before = rootsRewards(L - 1);
  const now = rootsRewards(L);
  const lines: GainLine[] = [];
  if (before.oneOfKeyOrBomb && !now.oneOfKeyOrBomb) {
    lines.push({ key: 'mastery.gain.both', params: {} });
  } else {
    if (now.keys > before.keys) lines.push({ key: 'mastery.gain.key', params: { n: now.keys } });
    if (now.bombs > before.bombs) lines.push({ key: 'mastery.gain.bomb', params: { n: now.bombs } });
  }
  // A heart of a kind the Roots already lay gets its own line ("One more ... heart"), not the first-time one.
  for (const kind of now.hearts.slice(before.hearts.length)) {
    const again = before.hearts.includes(kind);
    lines.push({ key: again ? `mastery.gain.heartAgain.${kind}` : `mastery.gain.heart.${kind}`, params: {} });
  }
  if (now.freeChests > before.freeChests) lines.push({ key: 'mastery.gain.chest', params: { n: now.freeChests } });
  if (now.chestDraws.min !== before.chestDraws.min || now.chestDraws.max !== before.chestDraws.max) {
    lines.push({ key: 'mastery.gain.chestDraws', params: {} });
  }
  if (now.extraPractices > before.extraPractices) {
    const gain = FIXED_PRACTICES[now.extraPractices - 1]?.gain;
    lines.push(gain
      ? { key: gain, params: { n: now.extraPractices } }
      : { key: 'mastery.gain.practice', params: { n: now.extraPractices, stars: EXTRA_PRACTICE_BAND.max } });
  }
  if (!before.altar && now.altar) {
    lines.push({ key: 'mastery.gain.altar', params: { stars: now.altar.max } });
  } else if (before.altar && now.altar && (before.altar.min !== now.altar.min || before.altar.max !== now.altar.max)) {
    lines.push({ key: 'mastery.gain.altarBest', params: { stars: now.altar.max } });
  }
  if (now.secondSanctuary && !before.secondSanctuary) lines.push({ key: 'mastery.gain.sanctuary', params: {} });
  // the Roots' call (issue #295)
  if (now.rootsCall && !before.rootsCall) lines.push({ key: 'mastery.gain.call', params: {} });
  if (now.crateFactor > before.crateFactor) {
    const pct = (chance: number) => Math.round(chance * 100);
    lines.push({
      key: 'mastery.gain.crates',
      params: { lo: pct(rootsCrateChance(CRATE_DROP_MIN, L)), hi: pct(rootsCrateChance(CRATE_DROP, L)) },
    });
  }
  return lines;
}
