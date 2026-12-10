import {
  cleanEgoJournalSummary, decodeEgoJournalHandle, summarizeEgoJournal,
  type createEgoJournal, type EgoJournalHandle, type EgoJournalSummary,
  type JournalOutcome, type JournalSecretPlace, type JournalZone,
  JOURNAL_PACTS, type JournalPact, type JournalMeditation,
} from './journal';
import { ACHIEVEMENT_MEDITATIONS } from '../../content/achievements';
import type { EgoMilestoneKind, EgoMilestonePhase } from './milestones';

type Store = ReturnType<typeof createEgoJournal>;
type Counters = 'allied' | 'destroyed' | 'friendsDiscovered' | 'meditationsCompleted' |
  'roomsCleared' | 'earlyRooms' | 'middleRooms' | 'lateRooms' | 'potionsBrewed';
const sameHandle = (a: EgoJournalHandle, b: EgoJournalHandle): boolean => a.era === b.era && a.localKey === b.localKey;
const zoneOf = (depth: number): JournalZone => depth === 0 ? 'roots' : depth === 10 ? 'ego' : 'dungeon';
const phaseOf = (depth: number): EgoMilestonePhase => depth < 4 ? 'early' : depth < 7 ? 'middle' : 'late';

export function createEgoJournalRecorder(store: Store | null, restoredHandle: unknown = null, restoredSummary: unknown = null) {
  const parsed = decodeEgoJournalHandle(restoredHandle);
  let handle = parsed && store?.list().some(entry => sameHandle(parsed, entry.handle)) ? parsed : null;
  const initial = cleanEgoJournalSummary(restoredSummary);
  let summary = initial;
  let elapsed = summary.durationSeconds;
  let deepest = summary.maxFloor;
  let dirty = false;

  const patch = (change: Partial<EgoJournalSummary>) => {

    const next = cleanEgoJournalSummary({ ...summary, ...change });
    if (JSON.stringify(summary) !== JSON.stringify(next)) {
      summary = next;
      dirty = true;
    }
  };
  const bump = (key: Counters) => patch({ [key]: summary[key] + 1 });
  const milestone = (kind: EgoMilestoneKind, phase: EgoMilestonePhase = phaseOf(deepest)) =>
    patch({ milestones: [...summary.milestones, { phase, kind }] });
  const zone = (value: JournalZone) => patch({ zones: [...summary.zones, value] });

  return {
    /** This identifier is for the local Continue slot only; do not include it with transfers, exports, URLs, or external requests. */
    get handle() { return handle; },
    summary: () => summary,
    facts: () => summarizeEgoJournal(summary),
    floor(depth: number) {
      if (!Number.isInteger(depth) || depth < 0 || depth > 10) return;
      deepest = Math.max(depth, deepest);
      // The exact count is supplied as monotonic native state via visitCount; max depth alone cannot imply other visits.
      patch({ maxFloor: deepest });
      zone(zoneOf(depth));
    },
    visitCount(count: number) { patch({ floorsVisited: Math.max(summary.floorsVisited, count) }); },
    zone,
    firstAscent() {
      zone('surface');
      milestone('first-ascent', 'early');
    },
    /** Call on the committed native roomClear event, never on a restored/rebuilt room or an unconfirmed event. */
    roomCleared(floor: number) {
      if (!Number.isInteger(floor) || floor < 0 || floor > 9) return;
      const phase = phaseOf(floor);
      bump('roomsCleared');
      bump(phase === 'early' ? 'earlyRooms' : phase === 'middle' ? 'middleRooms' : 'lateRooms');
      milestone('first-passage', phase);
    },
    /** Call only once for a real actor's first conversion; the host owns durable dedup on the actor's saved tags. */
    projectionAllied() { bump('allied'); milestone('projection-allied'); },
    /** Committed hostile defeat only; actorDeath would also count non-combat disappearances. */
    projectionDestroyed() { bump('destroyed'); milestone('projection-released'); },
    /** Authoritative count of distinct boss slots allied THIS RUN; never use the profile or achievement total. */
    bossAllies(count: number, shadowConverted: boolean = false) {
      if (!Number.isInteger(count) || count < 0 || count > 9) return;
      const previous = summary.bossAllies;
      patch({ bossAllies: Math.max(previous, count) });
      if (previous < 5 && count >= 5) milestone('boss-allied', 'middle');
      if (shadowConverted && count >= 1) milestone('shadow-allied', 'late');
    },
    /** A canonical creature/Presence discovered through a successful encounter (not a walking sighting). */
    friend() { bump('friendsDiscovered'); },
    achievement(id: string) { patch({ achievements: [...summary.achievements, id] }); },
    /** Pass only an actually accepted pact. The canonical whitelist rejects unknown IDs. */
    pact(id: string) {
      if (!(JOURNAL_PACTS as readonly string[]).includes(id)) return;
      const known = summary.pacts.length;
      patch({ pacts: [...summary.pacts, id as JournalPact] });
      if (summary.pacts.length > known) milestone('pact');
    },
    secret(id: JournalSecretPlace) {
      const known = summary.secretPlaces.length;
      patch({ secretPlaces: [...summary.secretPlaces, id] });
      if (summary.secretPlaces.length > known) milestone(id === 'origin' ? 'origin' : 'secret-place');
    },
    meditation(id: string) {
      // Only a native successful completion, not a cancel, a pause, or a reconstructed legacy value.
      bump('meditationsCompleted');
      if ((ACHIEVEMENT_MEDITATIONS as readonly string[]).includes(id)) {
        patch({ meditations: [...summary.meditations, id as JournalMeditation] });
      }
      milestone('meditation');
    },
    brew() { bump('potionsBrewed'); milestone('first-brew'); },
    caveSteps(count: number) { patch({ caveSteps: Math.max(summary.caveSteps, count) }); },
    /** Pass active gameplay delta in seconds only. Never pass wall-clock time, idle, or paused time. */
    advance(seconds: number, active: boolean = true) {
      if (!active || !Number.isFinite(seconds) || seconds <= 0) return;
      elapsed += seconds;
      const next = Math.floor(elapsed);
      if (next !== summary.durationSeconds) patch({ durationSeconds: next });
    },
    finish(outcome: Exclude<JournalOutcome, 'active'>) {
      if (summary.outcome === 'active' || summary.outcome === 'ended') patch({ outcome });
    },
    /** Flush whole-run accumulated totals, preferably AFTER a matching successful game checkpoint. */
    flush(): boolean {
      if (!store || !handle) return false;
      if (!dirty) return true;
      if (store.upsert(handle, summary)) {
        dirty = false;
        return true;
      }
      // A stale local save may refer to a removed/cleared log. It must not recreate it.
      const candidate = handle;
      if (!store.list().some(entry => sameHandle(candidate, entry.handle))) handle = null;
      return false;
    },
  };
}

export type EgoJournalRecorder = ReturnType<typeof createEgoJournalRecorder>;

/** Call only for a freshly started native run. Continue must never enroll a missing or deleted entry. */
export function startEgoJournalRecorder(store: Store | null, optedIn: boolean): EgoJournalRecorder {
  return createEgoJournalRecorder(store, optedIn ? store?.begin() : null);
}
