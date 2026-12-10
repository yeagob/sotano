import { ACHIEVEMENTS, ACHIEVEMENT_MEDITATIONS } from '../../content/achievements';
import { normalizeEgoMilestones, type EgoMilestone } from './milestones';
import { isRecord, normalizeEgoFacts, type EgoFacts } from './protocol';

export const EGO_JOURNAL_KEY = 'sotano.ego.run-journal.v1';
export const EGO_JOURNAL_MAX_RUNS = 12;
const MAX_JOURNAL_CHARS = 72 * 1024;
const MAX_DURATION_S = 14 * 24 * 3600;
const COUNTER_MAX = 20_000;
const VERSION = 1;

export const JOURNAL_ZONES = ['roots', 'dungeon', 'tree', 'surface', 'ice', 'coast', 'mountain', 'desert', 'dimension', 'silence', 'sky', 'ego', 'sun'] as const;
export type JournalZone = (typeof JOURNAL_ZONES)[number];
export const JOURNAL_SECRET_PLACES = ['hidden-room', 'hidden-dimension', 'silence', 'origin'] as const;
export type JournalSecretPlace = (typeof JOURNAL_SECRET_PLACES)[number];
export const JOURNAL_PACTS = ['listener', 'gardener', 'trickster', 'echo', 'wanderer', 'elder', 'cartographer', 'child', 'mender'] as const;
export type JournalPact = (typeof JOURNAL_PACTS)[number];
export type JournalMeditation = (typeof ACHIEVEMENT_MEDITATIONS)[number];
export type JournalOutcome = 'active' | 'ended' | 'sun' | 'ego';

/** A storage-only generation and opaque key. Do not copy these to analytics, external requests or a share URL. */
export interface EgoJournalHandle { readonly era: number; readonly localKey: string }
export interface EgoJournalSummary {
  readonly durationSeconds: number;
  readonly maxFloor: number;
  readonly zones: readonly JournalZone[];
  readonly allied: number;
  readonly destroyed: number;
  readonly bossAllies: number;
  readonly friendsDiscovered: number;
  readonly secretPlaces: readonly JournalSecretPlace[];
  readonly achievements: readonly string[];
  readonly pacts: readonly JournalPact[];
  readonly meditations: readonly JournalMeditation[];
  readonly meditationsCompleted: number;
  readonly floorsVisited: number;
  readonly roomsCleared: number;
  readonly earlyRooms: number;
  readonly middleRooms: number;
  readonly lateRooms: number;
  readonly potionsBrewed: number;
  readonly caveSteps: number;
  readonly milestones: readonly EgoMilestone[];
  readonly outcome: JournalOutcome;
}
export interface EgoJournalEntry { readonly handle: EgoJournalHandle; readonly summary: EgoJournalSummary }
interface JournalFile { readonly version: 1; readonly era: number; readonly entries: readonly EgoJournalEntry[] }
export type EgoJournalStorage = Pick<Storage, 'getItem' | 'setItem'>;

const zones: ReadonlySet<JournalZone> = new Set(JOURNAL_ZONES);
const secrets: ReadonlySet<JournalSecretPlace> = new Set(JOURNAL_SECRET_PLACES);
const pacts: ReadonlySet<JournalPact> = new Set(JOURNAL_PACTS);
const meditations: ReadonlySet<JournalMeditation> = new Set(ACHIEVEMENT_MEDITATIONS);
const achievements: ReadonlySet<string> = new Set(ACHIEVEMENTS.map(def => def.id));
const outcomes: ReadonlySet<JournalOutcome> = new Set(['active', 'ended', 'sun', 'ego']);
const limits = {
  durationSeconds: MAX_DURATION_S, maxFloor: 10, allied: COUNTER_MAX, destroyed: COUNTER_MAX, bossAllies: 9,
  friendsDiscovered: COUNTER_MAX, meditationsCompleted: 1000, floorsVisited: 10, roomsCleared: 2000,
  earlyRooms: 600, middleRooms: 600, lateRooms: 600, potionsBrewed: 600, caveSteps: 4000,
} as const;
type Counter = keyof typeof limits;

const uuid = (x: unknown): x is string =>
  typeof x === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x);
const positiveInt = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;
const epoch = (x: unknown): x is number => positiveInt(x) && x <= 2_147_483_646;
const count = (raw: unknown, max: number) => typeof raw === 'number' && Number.isFinite(raw)
  ? Math.min(max, Math.max(0, Math.floor(raw))) : 0;
const exact = (x: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x, k));

function catalogList<T extends string>(raw: unknown, allowed: ReadonlySet<T>, cap: number): readonly T[] {
  return Array.isArray(raw)
    ? [...new Set<T>(raw.slice(0, cap * 2).filter((x): x is T => typeof x === 'string' && allowed.has(x as T)))].slice(0, cap)
    : [];
}
const lists = {
  zones: [zones, JOURNAL_ZONES.length],
  secretPlaces: [secrets, JOURNAL_SECRET_PLACES.length],
  achievements: [achievements, 100],
  pacts: [pacts, JOURNAL_PACTS.length],
  meditations: [meditations, ACHIEVEMENT_MEDITATIONS.length],
} as const;
const counterKeys = Object.keys(limits) as Counter[];
const summaryKeys = [...counterKeys, ...Object.keys(lists), 'milestones', 'outcome'];
function countersOf(raw: Record<string, unknown>) {
  return Object.fromEntries(counterKeys.map(k => [k, count(raw[k], limits[k])])) as Record<Counter, number>;
}

/** Wire/store serialization is whitelist-only and deterministic. Practices, time of day and raw events are ignored. */
export function cleanEgoJournalSummary(input: unknown): EgoJournalSummary {
  const x: Record<string, unknown> = isRecord(input) ? input : {};
  const outcome = typeof x.outcome === 'string' && outcomes.has(x.outcome as JournalOutcome) ? x.outcome as JournalOutcome : 'active';
  return {
    ...countersOf(x),
    zones: catalogList(x.zones, ...lists.zones),
    secretPlaces: catalogList(x.secretPlaces, ...lists.secretPlaces),
    achievements: catalogList(x.achievements, ...lists.achievements),
    pacts: catalogList(x.pacts, ...lists.pacts),
    meditations: catalogList(x.meditations, ...lists.meditations),
    milestones: normalizeEgoMilestones(x.milestones),
    outcome,
  };
}

export function decodeEgoJournalHandle(raw: unknown): EgoJournalHandle | null {
  if (!isRecord(raw) || !exact(raw, ['era', 'localKey']) || !epoch(raw.era) || !uuid(raw.localKey)) {
    return null;
  }
  return { era: raw.era, localKey: raw.localKey.toLowerCase() };
}

function strictSummary(raw: unknown): EgoJournalSummary | null {
  if (!isRecord(raw) || !exact(raw, summaryKeys) ||
      !counterKeys.every(k => { const n = raw[k]; return positiveInt(n) && n <= limits[k]; }) ||
      typeof raw.outcome !== 'string' || !outcomes.has(raw.outcome as JournalOutcome)) {
    return null;
  }
  for (const [k, [allowed, max]] of Object.entries(lists)) {
    const value = raw[k];
    if (!Array.isArray(value) || value.length > max || new Set(value).size !== value.length ||
        !value.every(x => typeof x === 'string' && (allowed as ReadonlySet<string>).has(x))) {
      return null;
    }
  }
  if (!Array.isArray(raw.milestones) || raw.milestones.length > 3 ||
      JSON.stringify(raw.milestones) !== JSON.stringify(normalizeEgoMilestones(raw.milestones))) {
    return null;
  }
  return cleanEgoJournalSummary(raw);
}

const blank = (): JournalFile => ({ version: VERSION, era: 0, entries: [] });

/** Strictly validate localStorage and never hydrate unexpected versions, free text, invalid IDs or oversized lists. */
export function decodeEgoJournal(serialized: unknown): JournalFile | null {
  if (typeof serialized !== 'string' || serialized.length > MAX_JOURNAL_CHARS) {
    return null;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(serialized);
  } catch {
    return null;
  }
  if (!isRecord(raw) || !exact(raw, ['version', 'era', 'entries']) || raw.version !== VERSION ||
      !epoch(raw.era) ||
      !Array.isArray(raw.entries) || raw.entries.length > EGO_JOURNAL_MAX_RUNS) {
    return null;
  }
  const used = new Set<string>();
  const entries: EgoJournalEntry[] = [];
  for (const x of raw.entries) {
    if (!isRecord(x) || !exact(x, ['handle', 'summary'])) {
      return null;
    }
    const handle = decodeEgoJournalHandle(x.handle);
    const summary = strictSummary(x.summary);
    if (!handle || !summary || handle.era !== raw.era || used.has(handle.localKey)) {
      return null;
    }
    used.add(handle.localKey);
    entries.push({ handle, summary });
  }
  return { version: VERSION, era: raw.era, entries };
}

function mergeSummaries(old: EgoJournalSummary, next: EgoJournalSummary): EgoJournalSummary {
  const max = Object.fromEntries(counterKeys.map(k => [k, Math.max(old[k], next[k])])) as Record<Counter, number>;
  const outcome = old.outcome === 'sun' || old.outcome === 'ego' || next.outcome === 'active' ? old.outcome : next.outcome;
  return cleanEgoJournalSummary({
    ...max, outcome,
    zones: [...old.zones, ...next.zones], secretPlaces: [...old.secretPlaces, ...next.secretPlaces],
    achievements: [...old.achievements, ...next.achievements], pacts: [...old.pacts, ...next.pacts],
    meditations: [...old.meditations, ...next.meditations], milestones: [...old.milestones, ...next.milestones],
  });
}

function read(storage: EgoJournalStorage | null): JournalFile | null {
  try {
    if (!storage) return blank();
    const text = storage.getItem(EGO_JOURNAL_KEY);
    return text === null ? blank() : decodeEgoJournal(text);
  } catch {
    return null;
  }
}
function write(storage: EgoJournalStorage | null, file: JournalFile): boolean {
  if (!storage) {
    return false;
  }
  try {
    storage.setItem(EGO_JOURNAL_KEY, JSON.stringify(file));
    return true;
  } catch {
    return false;
  }
}

/** Use only Window.localStorage; disabled/blocked storage never affects gameplay. Call upsert on events/checkpoints, not every frame. */
export function createEgoJournal(storage: EgoJournalStorage | null, makeKey: () => string = () => globalThis.crypto.randomUUID()) {
  return {
    list(): readonly EgoJournalEntry[] {
      return read(storage)?.entries ?? [];
    },
    begin(): EgoJournalHandle | null {
      const file = read(storage);
      if (!file) return null;
      try {
        const handle = decodeEgoJournalHandle({ era: file.era, localKey: makeKey() });
        if (!handle || file.entries.some(x => x.handle.localKey === handle.localKey)) return null;
        const entries = [{ handle, summary: cleanEgoJournalSummary({}) }, ...file.entries].slice(0, EGO_JOURNAL_MAX_RUNS);
        return write(storage, { ...file, entries }) ? handle : null;
      } catch {
        return null;
      }
    },
    // Counts are whole-run snapshots. Never sum them again when resuming or repeating a save.
    upsert(inputHandle: unknown, inputSummary: unknown): boolean {
      const file = read(storage);
      const handle = decodeEgoJournalHandle(inputHandle);
      if (!file || !handle || handle.era !== file.era) {
        return false;
      }
      const entries = [...file.entries];
      const i = entries.findIndex(entry => entry.handle.localKey === handle.localKey);
      const clean = cleanEgoJournalSummary(inputSummary);
      if (i < 0) {
        return false; // Deleted/evicted runs cannot be resurrected by a stale resume.
      }
      const old = entries[i];
      const summary = mergeSummaries(old.summary, clean);
      if (JSON.stringify(summary) === JSON.stringify(old.summary)) {
        return true;
      }
      entries[i] = { handle, summary };
      return write(storage, { ...file, entries });
    },
    remove(inputHandle: unknown): boolean {
      const file = read(storage);
      const h = decodeEgoJournalHandle(inputHandle);
      if (!file || !h || h.era !== file.era) {
        return false;
      }
      if (!file.entries.some(x => x.handle.localKey === h.localKey)) return true;
      return write(storage, { ...file, entries: file.entries.filter(x => x.handle.localKey !== h.localKey) });
    },
    clear(): boolean {
      const file = read(storage);
      // A stale autosave with an earlier handle cannot recreate records which the player cleared.
      return write(storage, { ...blank(), era: file && epoch(file.era + 1) ? file.era + 1 : 0 });
    },
  };
}

/** The authored narration reads selected coarse counts only; no key, date, ending flag or journal lists. */
export function summarizeEgoJournal(input: unknown): EgoFacts & { readonly milestones: readonly EgoMilestone[] } {
  const s = cleanEgoJournalSummary(input);
  return { ...normalizeEgoFacts({
    floorsVisited: s.floorsVisited, roomsCleared: s.roomsCleared, bossAllies: s.bossAllies,
    projectionsReleased: s.destroyed, projectionsBefriended: s.allied,
    potionsBrewed: s.potionsBrewed, caveSteps: s.caveSteps,
    earlyRooms: s.earlyRooms, middleRooms: s.middleRooms, lateRooms: s.lateRooms,
  }), milestones: s.milestones };
}
