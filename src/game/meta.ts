// The save record, version 3 (docs/design/built/progression/SAVE.md): what the player keeps between
// runs. The Roots' page, the achievements and their counts, and the staircase unlock (docs/architecture/SKY.md §10.3). Browser storage, like the language: a private window, blocked
// storage or cleared data simply read as the default, and no write ever throws.
//
// This module is pure: it touches no game state and no DOM beyond the default browser store. main.ts loads
// the record once and hands it to the game with the browser store (game.ts `GameSave`); the sandbox, the lab
// and the tests use an in-memory record with `noStore`. Generation never reads it: the game passes the page
// and, later, the mastery level to the carving. A version 1 record (only the unlock) and a version 2 record (before the
// prologue's page 5 was added) are migrated on read and written back as version 3 at the next save. A record from a newer build reads as the default in read-only
// mode, and is never written over.

import { isRecipeTab, type RecipeTab } from './recipe-navigation';
import { ROOTS_GATES, type RootsGate } from './roots-onboarding';
import type { EchoKept } from '../content/presences/echo';

export const META_VERSION = 4;

/** The Echo's place (ECHO.md): the depth the last run died on and what the death kept for the Echo. Only a place with
 *  something kept is stored; a record without it (an older build's `{ floor }`) reads as no Echo. */
export type FadeRecord = { floor: number; kept: EchoKept };

/**
 * Version 3 added a tutorial page at page 5 (the prologue's page about who you are): every page from 5 on moved one on.
 * A version 2 record saved on page 5 or later is moved one on too, so the player keeps reading the same words and does
 * not skip the new page (SAVE.md, Versions).
 */
export const V3_INSERTED_PAGE = 5;

export const V4_MOVED_PAGE = 2;

/** A boss's disposition as the player last left it (issue #537): `allied` after a persuasion, hostile (`allied: false`)
 *  after the player turned it back. `at` is when (ms since the epoch), so two tabs' writes merge by the later one. */
export interface BossStance { allied: boolean; at: number }

export interface MetaState {
  v: 4;
  staircase: boolean;
  metAt?: number;
  roots: { page: number };
  achievements: Record<string, number>;
  counts: Record<string, number>;
  /** The player has made the Listener's pact at least once (the first pact, ACHIEVEMENTS "Mind Crafter"). Optional: absent means not yet. */
  pact?: true;
  /** The dimension's post-it of marks is complete (DIMENSION §3): once true, finding the secret room gives Remember Breathing
   *  in front of its portal (issue #595). Kept across runs. Optional: absent means not yet. */
  postit?: true;
  /** The depth the last run faded on (its death) and what it kept, for the Echo (ECHO.md): it waits on that floor in the
   *  next run that reaches it, once, and the record forgets it when the Echo is met. Optional: absent means no Echo waits. */
  fade?: FadeRecord;
  /** The first-time records of the completion percentage (COMPLETION.md): ids only, each kept once. Optional: absent means none yet. */
  firsts?: Firsts;
  seen?: string[];
  /** How many requests the player has answered "yes" to (REQUESTS.md, safety rule 6: the only request data kept). Never
   *  what was done, never the trust meter's step (that is kept for the run only). Optional: absent means none yet. */
  requests?: number;
  /** The bosses the player left on their side, by boss id (issue #537): a boss that was persuaded stays allied in every later
   *  run, and one turned hostile again is recorded as hostile. Only bosses the player has changed are kept; a boss without an
   *  entry is hostile (the default). Optional: absent means none. */
  /** Reconciled encounters, keyed by Tree floor and home cell in its fixed plan. */
  alliedRooms?: string[];
  /** A recipe tab has actually been opened on this profile. Not a recipe discovery or a run unlock. */
  openedRecipeBooks?: RecipeTab[];
  awakeningGiftClaimed?: true;
  crownWelcomed?: true;
  tollLessonSeen?: true;
  brokenGates?: RootsGate[];
  bosses?: Record<string, BossStance>;
}

/** The kinds of first-time record the completion percentage counts (COMPLETION.md). Floors and bestiary need no achievement. */
export const FIRST_KINDS = ['floors', 'practices', 'bestiary', 'recipes'] as const;
export type FirstKind = (typeof FIRST_KINDS)[number];
export type Firsts = Record<FirstKind, string[]>;

export function emptyFirsts(): Firsts {
  return { floors: [], practices: [], bestiary: [], recipes: [] };
}

/** The union of two first-time records (a missing one is empty), or undefined when both are empty. */
export function unionFirsts(a: Partial<Firsts> | undefined, b: Partial<Firsts> | undefined): Firsts | undefined {
  const out = emptyFirsts();
  let any = false;
  for (const k of FIRST_KINDS) {
    out[k] = [...new Set([...(a?.[k] ?? []), ...(b?.[k] ?? [])])];
    if (out[k].length) any = true;
  }
  return any ? out : undefined;
}

/** What loadMeta returns. readOnly is set for a newer build's record: the game plays, earns nothing persistent and never writes. Never stored. */
export type LoadedMeta = MetaState & { readOnly?: boolean };

export interface MetaStore { read(): string | null; write(s: string): void }

const KEY = 'the-roots.meta';

/** The default record: page 1, no achievements, no counts, the staircase locked. */
export function defaultMeta(): MetaState {
  return { v: META_VERSION, staircase: false, roots: { page: 1 }, achievements: {}, counts: {} };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function cleanKept(x: unknown): EchoKept | undefined {
  if (!isObj(x)) return undefined;
  if (x.kind === 'bomb' || x.kind === 'key') {
    return typeof x.count === 'number' && Number.isInteger(x.count) && x.count >= 1 ? { kind: x.kind, count: x.count } : undefined;
  }
  if (x.kind !== 'practice' || typeof x.item !== 'string' || x.item.length === 0) return undefined;
  const pool = Array.isArray(x.pool) ? [...new Set(x.pool.filter((id): id is string => typeof id === 'string' && id.length > 0))] : [];
  return pool.length ? { kind: 'practice', item: x.item, pool } : { kind: 'practice', item: x.item };
}

function cleanFade(x: unknown): FadeRecord | undefined {
  if (!isObj(x)) return undefined;
  const kept = cleanKept(x.kept);
  if (typeof x.floor !== 'number' || !Number.isInteger(x.floor) || x.floor < 1 || !kept) return undefined;
  return { floor: x.floor, kept };
}

const copyKept = (k: EchoKept): EchoKept => (k.kind === 'practice' && k.pool ? { ...k, pool: [...k.pool] } : { ...k });
const copyFade = (f: FadeRecord): FadeRecord => ({ floor: f.floor, kept: copyKept(f.kept) });
const copyBosses = (b: Record<string, BossStance>): Record<string, BossStance> =>
  Object.fromEntries(Object.entries(b).map(([id, st]) => [id, { allied: st.allied, at: st.at }]));

/** Keeps every field on its own: a bad one reads as its default and the others are kept. Unknown fields are dropped. */
function clean(input: unknown): MetaState {
  const o: Record<string, unknown> = isObj(input) ? input : {};
  const s = defaultMeta();
  s.staircase = o.staircase === true;
  if (typeof o.metAt === 'number' && Number.isFinite(o.metAt)) s.metAt = o.metAt;
  if (o.pact === true) s.pact = true;
  if (o.postit === true) s.postit = true;
  if (o.awakeningGiftClaimed === true) s.awakeningGiftClaimed = true;
  if (o.crownWelcomed === true) s.crownWelcomed = true;
  if (o.tollLessonSeen === true) s.tollLessonSeen = true;
  const gates = Array.isArray(o.brokenGates) ? o.brokenGates : [];
  const broken = ROOTS_GATES.filter(g => gates.includes(g));
  if (broken.length) s.brokenGates = broken;
  if (typeof o.requests === 'number' && Number.isInteger(o.requests) && o.requests > 0) s.requests = o.requests;
  const fade = cleanFade(o.fade);
  if (fade) s.fade = fade;
  const roots = isObj(o.roots) ? o.roots : {};
  const page = roots.page;
  if (typeof page === 'number' && Number.isInteger(page) && page >= 1) s.roots.page = page;
  if (isObj(o.achievements)) {
    for (const [id, time] of Object.entries(o.achievements)) {
      if (typeof time === 'number' && Number.isFinite(time)) s.achievements[id] = time;
    }
  }
  if (isObj(o.counts)) {
    for (const [id, n] of Object.entries(o.counts)) {
      if (typeof n === 'number' && Number.isInteger(n) && n >= 0) s.counts[id] = n;
    }
  }
  if (Array.isArray(o.openedRecipeBooks)) {
    const books = [...new Set(o.openedRecipeBooks.filter((tab): tab is RecipeTab => typeof tab === 'string' && isRecipeTab(tab)))];
    if (books.length) s.openedRecipeBooks = books;
  }
  if (Array.isArray(o.alliedRooms)) {
    const rooms = [...new Set(o.alliedRooms.filter((k): k is string => typeof k === 'string' && /^[1-5]\/[0-6]\/[0-6]$/.test(k)))];
    if (rooms.length) s.alliedRooms = rooms;
  }
  if (isObj(o.bosses)) {
    const bosses: Record<string, BossStance> = {};
    for (const [id, st] of Object.entries(o.bosses)) {
      if (isObj(st) && typeof st.allied === 'boolean' && typeof st.at === 'number' && Number.isFinite(st.at)) bosses[id] = { allied: st.allied, at: st.at };
    }
    if (Object.keys(bosses).length) s.bosses = bosses;
  }
  if (isObj(o.firsts)) {
    const f = emptyFirsts();
    for (const k of FIRST_KINDS) {
      const list = Array.isArray(o.firsts[k]) ? (o.firsts[k] as unknown[]) : [];
      f[k] = [...new Set(list.filter((x): x is string => typeof x === 'string'))];
    }
    const any = unionFirsts(f, undefined);
    if (any) s.firsts = any;
  }
  const seen = Array.isArray(o.seen) ? o.seen.filter((id): id is string => typeof id === 'string') : s.firsts?.bestiary;
  if (seen && (Array.isArray(o.seen) || seen.length)) s.seen = [...new Set(seen)];
  return s;
}

/** The browser's localStorage under one key. Reads and writes never throw. */
export function localStore(key: string): MetaStore {
  return {
    read() {
      try { return localStorage.getItem(key); } catch { return null; }
    },
    write(s) {
      try { localStorage.setItem(key, s); } catch { /* not remembered */ }
    },
  };
}

export const browserStore: MetaStore = localStore(KEY);

/** A store that keeps nothing: the sandbox, the lab and the tests play on an in-memory record and never write. */
export const noStore: MetaStore = { read: () => null, write: () => undefined };

/**
 * Reads the record. Missing, broken or not-an-object records, and records without a version, read as the
 * default. A version 1 record is migrated, and a version 2 record moves its page past the page version 3 added. A newer
 * version reads as the default with readOnly set.
 */
export function loadMeta(store: MetaStore = browserStore): LoadedMeta {
  try {
    const raw = store.read();
    if (raw === null) return defaultMeta();
    return parseMeta(JSON.parse(raw));
  } catch {
    return defaultMeta();
  }
}

/**
 * Reads an already parsed record (the rules of `loadMeta`, without the store). Pure: it never throws, and it is the one
 * reading the save file's meta part uses too (src/save/meta-part.ts), so a file and the store read alike.
 */
export function parseMeta(raw: unknown): LoadedMeta {
  try {
    const o: unknown = raw;
    if (!isObj(o) || typeof o.v !== 'number' || !Number.isInteger(o.v) || o.v < 1) return defaultMeta();
    if (o.v > META_VERSION) return { ...defaultMeta(), readOnly: true };
    if (o.v === 1) return clean({ staircase: o.staircase, metAt: o.metAt });
    const s = clean(o);
    if (o.v === 2 && s.roots.page >= V3_INSERTED_PAGE) s.roots.page += 1;
    if (o.v < 4 && s.roots.page >= V4_MOVED_PAGE) s.roots.page += 1;
    return s;
  } catch {
    return defaultMeta();
  }
}

/**
 * The union of the record in the store and the one this tab holds (SAVE §3): every unlocked achievement, at the earlier
 * of its two times; the higher page; the higher count of each counter, except those of achievements now unlocked; the
 * staircase unlock if either has it; the earlier time of the staircase. Both inputs are clean records.
 */
export function mergeMeta(stored: MetaState, mine: MetaState): MetaState {
  const achievements: Record<string, number> = { ...stored.achievements };
  for (const [id, time] of Object.entries(mine.achievements)) {
    achievements[id] = id in achievements ? Math.min(achievements[id], time) : time;
  }
  const counts: Record<string, number> = {};
  for (const source of [stored.counts, mine.counts]) {
    for (const [id, n] of Object.entries(source)) counts[id] = Math.max(counts[id] ?? 0, n);
  }
  for (const key of Object.keys(counts)) {
    // Distinct per-value counters use a colon, which achievement IDs cannot contain.
    const id = key.split(':', 1)[0];
    if (Object.prototype.hasOwnProperty.call(achievements, id)) delete counts[key];
  }
  const out: MetaState = {
    v: META_VERSION,
    staircase: stored.staircase || mine.staircase,
    roots: { page: Math.max(stored.roots.page, mine.roots.page) },
    achievements,
    counts,
  };
  if (stored.pact || mine.pact) out.pact = true;
  if (stored.postit || mine.postit) out.postit = true;
  if (stored.awakeningGiftClaimed || mine.awakeningGiftClaimed) out.awakeningGiftClaimed = true;
  if (stored.crownWelcomed || mine.crownWelcomed) out.crownWelcomed = true;
  if (stored.tollLessonSeen || mine.tollLessonSeen) out.tollLessonSeen = true;
  const gates = ROOTS_GATES.filter(g => stored.brokenGates?.includes(g) || mine.brokenGates?.includes(g));
  if (gates.length) out.brokenGates = gates;
  const requests = Math.max(stored.requests ?? 0, mine.requests ?? 0);
  if (requests > 0) out.requests = requests;
  // the Echo's place is the tab's own latest word: a death writes it, meeting the Echo forgets it (ECHO.md)
  if (mine.fade) out.fade = copyFade(mine.fade);
  const rooms = [...new Set([...(stored.alliedRooms ?? []), ...(mine.alliedRooms ?? [])])];
  if (rooms.length) out.alliedRooms = rooms;
  const books = [...new Set([...(stored.openedRecipeBooks ?? []), ...(mine.openedRecipeBooks ?? [])])];
  if (books.length) out.openedRecipeBooks = books;
  const firsts = unionFirsts(stored.firsts, mine.firsts);
  if (firsts) out.firsts = firsts;
  if (stored.seen || mine.seen) out.seen = [...new Set([...(stored.seen ?? []), ...(mine.seen ?? [])])];
  // a boss's disposition is the later word about it, from either tab (issue #537)
  const bosses: Record<string, BossStance> = {};
  for (const source of [stored.bosses, mine.bosses]) {
    for (const [id, st] of Object.entries(source ?? {})) if (!bosses[id] || st.at >= bosses[id].at) bosses[id] = { allied: st.allied, at: st.at };
  }
  if (Object.keys(bosses).length) out.bosses = bosses;
  const times = [stored.metAt, mine.metAt].filter((t): t is number => t !== undefined);
  if (times.length) out.metAt = Math.min(...times);
  return out;
}

/**
 * Remembers the record as version 3, merged with what the store holds at this moment (SAVE §3): two tabs never overwrite
 * each other's progress. A store holding a newer build's record is never written over, and a read-only record is never
 * written. If the store refuses, nothing is kept. Returns the merged record now in the store, or undefined when nothing
 * was written; the caller may take it over as its own.
 */
export function saveMeta(s: MetaState | LoadedMeta, store: MetaStore = browserStore): MetaState | undefined {
  if ((s as LoadedMeta).readOnly) return undefined;
  try {
    const stored = loadMeta(store);
    if (stored.readOnly) return undefined;
    const merged = mergeMeta(clean(stored), clean(s));
    store.write(JSON.stringify(merged));
    return merged;
  } catch {
    return undefined;
  }
}

/** Copies a record into the one this tab holds, so the tab's later saves and unlocks see what the store holds. */
export function adoptMeta(target: LoadedMeta, from: MetaState): void {
  target.staircase = from.staircase;
  if (from.metAt !== undefined) target.metAt = from.metAt; else delete target.metAt;
  target.roots = { page: from.roots.page };
  target.achievements = { ...from.achievements };
  target.counts = { ...from.counts };
  if (from.pact) target.pact = true; else delete target.pact;
  if (from.postit) target.postit = true; else delete target.postit;
  if (from.awakeningGiftClaimed) target.awakeningGiftClaimed = true; else delete target.awakeningGiftClaimed;
  if (from.crownWelcomed) target.crownWelcomed = true; else delete target.crownWelcomed;
  if (from.tollLessonSeen) target.tollLessonSeen = true; else delete target.tollLessonSeen;
  if (from.brokenGates) target.brokenGates = [...from.brokenGates]; else delete target.brokenGates;
  if (from.requests) target.requests = from.requests; else delete target.requests;
  if (from.fade) target.fade = copyFade(from.fade); else delete target.fade;
  if (from.firsts) target.firsts = unionFirsts(from.firsts, undefined); else delete target.firsts;
  if (from.seen) target.seen = [...from.seen]; else delete target.seen;
  if (from.openedRecipeBooks) target.openedRecipeBooks = [...from.openedRecipeBooks]; else delete target.openedRecipeBooks;
  if (from.alliedRooms) target.alliedRooms = [...from.alliedRooms]; else delete target.alliedRooms;
  if (from.bosses) target.bosses = copyBosses(from.bosses); else delete target.bosses;
}

/**
 * Forgets the Roots: page 1, no achievements, no counts. The staircase unlock and its time, the Echo's place and the bosses' dispositions are kept. This is the one write
 * that is not merged: the stored achievements and page are replaced, as the debug reset means (SAVE §4). Nothing is written
 * over a newer build's record or from a read-only record. Returns the new record.
 */
export function resetMeta(s: LoadedMeta, store: MetaStore = browserStore): LoadedMeta {
  const out: LoadedMeta = defaultMeta();
  out.staircase = s.staircase;
  if (s.metAt !== undefined) out.metAt = s.metAt;
  // the Echo's place is a dweller's memory, not the Roots: it is kept (ECHO.md)
  if (s.fade) out.fade = copyFade(s.fade);
  // the bosses the player left on their side are the world's memory too, not the Roots' (issue #537): they are kept
  if (s.openedRecipeBooks) out.openedRecipeBooks = [...s.openedRecipeBooks];
  if (s.awakeningGiftClaimed) out.awakeningGiftClaimed = true;
  if (s.tollLessonSeen) out.tollLessonSeen = true;
  if (s.alliedRooms) out.alliedRooms = [...s.alliedRooms];
  if (s.bosses) out.bosses = copyBosses(s.bosses);
  if (s.readOnly || loadMeta(store).readOnly) { out.readOnly = true; return out; }
  try { store.write(JSON.stringify(clean(out))); } catch { /* not remembered */ }
  return out;
}
