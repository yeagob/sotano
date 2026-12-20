// The achievement tracker (docs/design/built/progression/ACHIEVEMENTS.md §2-3, MASTERY.md §1): pure. An event
// name and its payload go in with the time; the achievements that just unlocked come out, with the new state.
// It touches no game state, no DOM and no save: the caller writes `state` into the save record (SAVE.md §3).
// It takes the event by name, so it stays independent of GameEvents; the session keeper (achievement-keeper.ts) feeds it.

import { ACHIEVEMENTS, ACHIEVEMENT_CAP, ACHIEVEMENT_EVENTS, type AchievementDef } from '../content/achievements';

/** The payload of an event: the fields a `where` clause can name. */
export type Payload = Readonly<Record<string, unknown>>;

/** The part of the save record the tracker reads and writes (SAVE.md §1). */
export interface AchievementState {
  /** Unlocked id → unlock time (ms since the epoch). */
  readonly achievements: Readonly<Record<string, number>>;
  /** Id → matching events so far, kept only while a `times` achievement is still locked. */
  readonly counts: Readonly<Record<string, number>>;
}

export interface TrackResult {
  /** The new state. The same object when nothing changed. The input is never modified. */
  readonly state: AchievementState;
  /** The achievements this event unlocked, in catalogue order. Empty when none did. */
  readonly unlocked: readonly AchievementDef[];
}

const has = (o: object, key: string) => Object.prototype.hasOwnProperty.call(o, key);

/** True when the event is the one the entry waits for and every `where` field matches (a list matches any of its values). */
export function matches(def: AchievementDef, event: string, payload: Payload): boolean {
  if (def.on !== event) return false;
  for (const [field, want] of Object.entries(def.where ?? {})) {
    const got = payload[field];
    if (Array.isArray(want)) {
      if (!(want as readonly unknown[]).includes(got)) return false;
    } else if (got !== want) return false;
  }
  if (def.each) {
    const value = payload[def.each.field];
    if (typeof value !== 'string' || !def.each.values.includes(value)) return false;
  }
  return true;
}

/** The number an `amount` field adds: a finite, non-negative number in the payload, or nothing. */
function amountOf(payload: Payload, field: string): number {
  const v = payload[field];
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}

/**
 * Feeds one event to the catalogue. Every matching entry that is still locked counts the event (one, or the number
 * in its `amount` field); an entry with `times` unlocks when its count reaches that many. An unlocked id is never
 * counted or unlocked again. `now` is the unlock time written into `achievements`.
 */
export function track(
  state: AchievementState,
  event: string,
  payload: Payload,
  now: number,
  catalogue: readonly AchievementDef[] = ACHIEVEMENTS,
): TrackResult {
  let achievements = state.achievements;
  let counts = state.counts;
  const unlocked: AchievementDef[] = [];
  for (const def of catalogue) {
    if (!matches(def, event, payload) || has(achievements, def.id)) continue;
    const step = def.amount ? amountOf(payload, def.amount) : 1;
    if (step === 0) continue; // an event with no amount to add counts nothing, and leaves no zero count in the save
    if (def.each) {
      const limit = def.times ?? 1;
      const key = `${def.id}:${payload[def.each.field]}`;
      const before = counts[key] ?? 0;
      if (before < limit) counts = { ...counts, [key]: Math.min(limit, before + step) };
      const keys = def.each.values.map(value => `${def.id}:${value}`);
      if (!keys.every(k => (counts[k] ?? 0) >= limit)) continue;
      achievements = { ...achievements, [def.id]: now };
      unlocked.push(def);
      const rest = { ...counts };
      for (const k of keys) delete rest[k];
      counts = rest;
      continue;
    }
    const seen = (has(counts, def.id) ? counts[def.id] : 0) + step;
    if (seen < (def.times ?? 1)) {
      counts = { ...counts, [def.id]: seen };
      continue;
    }
    achievements = { ...achievements, [def.id]: now };
    unlocked.push(def);
    if (has(counts, def.id)) {
      const rest = { ...counts };
      delete rest[def.id];
      counts = rest;
    }
  }
  if (achievements === state.achievements && counts === state.counts) return { state, unlocked };
  return { state: { achievements, counts }, unlocked };
}

/** True when the id is unlocked in the state. */
export function isUnlocked(state: Pick<AchievementState, 'achievements'>, id: string): boolean {
  return has(state.achievements, id);
}

/** The last achievement is earned by a fresh, legitimate Sun arrival after every other active achievement. */
export const PLATINUM_ACHIEVEMENT = 'sun.platinum';

export function canUnlockPlatinum(
  state: Pick<AchievementState, 'achievements'>,
  catalogue: readonly AchievementDef[] = ACHIEVEMENTS,
): boolean {
  if (isUnlocked(state, PLATINUM_ACHIEVEMENT)) return false;
  const ids = new Set(catalogue.map(def => def.id));
  // A malformed or unfinished catalogue cannot grant Platinum. Do not count historical unlocks or mastery.
  if (catalogue.length !== ACHIEVEMENT_CAP || ids.size !== ACHIEVEMENT_CAP || !ids.delete(PLATINUM_ACHIEVEMENT)) return false;
  return [...ids].every(id => isUnlocked(state, id));
}

/**
 * The Roots' mastery level: the number of unlocked ids that exist in the catalogue, capped at ACHIEVEMENT_CAP.
 * Retired records remain in the profile history but do not count toward current mastery. Computed, never stored.
 */
export function mastery(state: Pick<AchievementState, 'achievements'>, catalogue: readonly AchievementDef[] = ACHIEVEMENTS): number {
  let n = 0;
  for (const def of catalogue) if (has(state.achievements, def.id)) n++;
  return Math.min(ACHIEVEMENT_CAP, n);
}

/**
 * The problems with a catalogue, as text; an empty list when it is well formed: ids unique and shaped
 * `^[a-z0-9.-]+$`, at most ACHIEVEMENT_CAP entries, `on` an event of ACHIEVEMENT_EVENTS, `times` a whole number from 1,
 * and every `where` a field with a string, number, boolean or list of strings and numbers.
 */
export function catalogueErrors(catalogue: readonly AchievementDef[] = ACHIEVEMENTS): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  if (catalogue.length > ACHIEVEMENT_CAP) errors.push(`${catalogue.length} achievements, the cap is ${ACHIEVEMENT_CAP}`);
  for (const def of catalogue) {
    const at = `achievement ${def.id}`;
    if (!/^[a-z0-9.-]+$/.test(def.id)) errors.push(`${at}: id must match ^[a-z0-9.-]+$`);
    if (seen.has(def.id)) errors.push(`${at}: duplicate id`);
    seen.add(def.id);
    if (!(ACHIEVEMENT_EVENTS as readonly string[]).includes(def.on)) errors.push(`${at}: unknown event ${def.on}`);
    if (def.amount !== undefined && (!/^[a-zA-Z]+$/.test(def.amount) || def.times === undefined)) {
      errors.push(`${at}: amount must name a payload field, and needs times (the sum to reach)`);
    }
    if (def.each && (def.times === undefined || def.amount !== undefined || !/^[a-zA-Z]+$/.test(def.each.field)
      || !def.each.values.length || new Set(def.each.values).size !== def.each.values.length
      || def.each.values.some(v => !/^[a-z0-9.-]+$/.test(v)))) errors.push(`${at}: each needs a field, distinct values and times`);
    if (def.times !== undefined && !(Number.isInteger(def.times) && def.times >= 1)) errors.push(`${at}: times must be a whole number from 1`);
    for (const [field, want] of Object.entries(def.where ?? {})) {
      const ok = Array.isArray(want)
        ? want.every(v => typeof v === 'string' || typeof v === 'number')
        : typeof want === 'string' || typeof want === 'number' || typeof want === 'boolean';
      if (!ok) errors.push(`${at}: where.${field} has a value that is not a string, number, boolean or list of them`);
    }
  }
  return errors;
}
