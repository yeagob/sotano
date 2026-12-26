// The run's autosave and its one saved run (docs/design/not-built/progression/RUN-SAVE.md §9.2, §10; issues #497, #504).
// A checkpoint (room entry or clear, floor entry, the menu, 60 s of play) asks for a save; the save is taken at the first calm moment
// (run-calm.ts) and written through the coalescing writer (run-store.ts). Death, the ending and a new run delete it.
// The stored bytes are the snapshot's JSON, gzipped. Pure: no DOM, no three.js. Never throws.
//
// What this never touches: the save record (achievements, mastery, the Roots' page) and the photos. They live in
// localStorage and are written at once by their own code; deleting or restoring a run leaves them as they are.

import { GEN_VERSION } from '../core/seed';
import { FILE_LIMITS, gunzip, gzip } from './file';
import { encodeRunSnapshot, type RunSnapshot } from './run-snapshot';
import { migrateRunText } from './run-migrate';
import { decodeRunSnapshot } from './run-snapshot-parse';
import { classifyStored, createRunWriter, type RunHeader, type RunStore, type RunWriter, type StoredRun } from './run-store';
import { RUN_VERSION } from './run-version';

/** Seconds of play between two timed saves (RUN-SAVE §10: the surface, the tree and the Void have few doors). */
export const AUTOSAVE_SECONDS = 60;
/** A wanted save checks the calm rule at most this often (seconds): a sealed room may take a while to clear. */
export const AUTOSAVE_RETRY = 0.25;

const BUILD = { runVersion: RUN_VERSION, genVersion: GEN_VERSION };

/** The run as the store keeps it: the plain header beside the gzipped snapshot. Rejects only if the platform cannot compress. */
export async function packRun(s: RunSnapshot): Promise<StoredRun> {
  const bytes = await gzip(new TextEncoder().encode(encodeRunSnapshot(s)));
  return { header: { ...s.header }, bytes };
}

/** The stored bytes back to a snapshot, or null when they are not one (all or nothing, run-snapshot-parse.ts). */
export async function unpackRun(bytes: Uint8Array): Promise<RunSnapshot | null> {
  const text = await unpackText(bytes);
  return text === null ? null : decodeRunSnapshot(text);
}

async function unpackText(bytes: Uint8Array): Promise<string | null> {
  try {
    const raw = await gunzip(bytes, FILE_LIMITS.maxInflated);
    return raw ? new TextDecoder('utf-8', { fatal: true }).decode(raw) : null;
  } catch {
    return null;
  }
}

async function migrateStored(stored: StoredRun): Promise<RunSnapshot | null> {
  const text = await unpackText(stored.bytes);
  const s = text === null ? null : migrateRunText(text);
  return s && s.header.runId === stored.header.runId ? s : null;
}

/**
 * What the store held when the game opened (RUN-SAVE §9.2):
 * - `none`: nothing saved;
 * - `resumable`: a run of this build that parses whole, or an older run carried into the current world: Continue is offered;
 * - `discarded`: bytes of a supported generation that do not parse: deleted and reported;
 * - `unsupported`: an older run that cannot be read: kept until the player confirms replacement;
 * - `readOnly`: a newer build's run: never offered, never deleted, never written over; runs here are not saved.
 */
export type SavedRun =
  | { readonly kind: 'none' }
  | { readonly kind: 'resumable'; readonly snapshot: RunSnapshot }
  | { readonly kind: 'discarded' }
  | { readonly kind: 'unsupported' }
  | { readonly kind: 'readOnly'; readonly header: RunHeader };

/** What the autosave reads from the Game: the snapshot of this moment, null when it is not calm. */
export interface AutosaveSource {
  snapshot(now: number): RunSnapshot | null;
}

export class RunAutosave {
  private readonly writer: RunWriter;
  /** False until `open` has read the store: nothing is written over a run not yet read. */
  private ready = false;
  private lastCalm: RunSnapshot | null = null;
  private olderProtected = false;
  private newer: RunHeader | null = null;
  private saved: RunHeader | null = null;
  private wanted = false;
  private sincePlay = 0;
  private retry = 0;
  /** Bumped by every new save and by a delete: a compression that finishes late never writes an older run. */
  private seq = 0;
  private packing: Promise<void> = Promise.resolve();

  constructor(private readonly store: RunStore, private readonly now: () => number = Date.now) {
    this.writer = createRunWriter(store);
  }

  /** Reads the store once, at the start (RUN-SAVE §9.2). Only corrupt supported runs are deleted here. */
  async open(): Promise<SavedRun> {
    try {
      const stored = await this.store.read();
      if (!stored) return { kind: 'none' };
      const cls = classifyStored(stored.header, BUILD);
      if (cls === 'readOnly') {
        this.newer = { ...stored.header };
        return { kind: 'readOnly', header: { ...stored.header } };
      }
      if (cls === 'older') {
        this.saved = { ...stored.header };
        this.olderProtected = true;
        const migrated = await migrateStored(stored);
        return migrated ? { kind: 'resumable', snapshot: migrated } : { kind: 'unsupported' };
      }
      const snapshot = await unpackRun(stored.bytes);
      if (!snapshot || classifyStored(snapshot.header, BUILD) !== 'resumable' || snapshot.header.runId !== stored.header.runId || snapshot.header.genVersion !== stored.header.genVersion || snapshot.header.runVersion !== stored.header.runVersion) {
        await this.store.remove();
        return { kind: 'discarded' };
      }
      this.saved = { ...stored.header };
      this.lastCalm = snapshot;
      return { kind: 'resumable', snapshot };
    } catch {
      return { kind: 'none' };
    } finally {
      this.ready = true;
    }
  }

  /** Whether this tab may write the run slot: the store was read, and it does not hold a newer build's run. */
  get writable(): boolean { return this.ready && this.newer === null && !this.olderProtected; }
  /** Only the confirmed New game or a successfully rebuilt, approved file unlocks a protected older slot. */
  allowReplacingOlder(): void { this.olderProtected = false; }
  /** The header of the run saved here now (the last one this tab wrote or found), null when there is none. */
  get header(): RunHeader | null { return this.saved ? { ...this.saved } : null; }
  /** The header of a newer build's run kept in the store, null when there is none. */
  get newerHeader(): RunHeader | null { return this.newer ? { ...this.newer } : null; }

  /** A checkpoint (entering or clearing a room, entering a floor, opening the menu) asks for a save at the first calm moment. */
  request(): void {
    this.wanted = true;
  }

  /**
   * Called every frame while the run is under way. `playing`: the run's time is running (60 s of it ask for a save).
   * Returns true when a snapshot was taken this frame.
   */
  tick(dt: number, playing: boolean, source: AutosaveSource): boolean {
    if (!this.writable) return false;
    if (playing) {
      this.sincePlay += dt;
      if (this.sincePlay >= AUTOSAVE_SECONDS) this.wanted = true;
    }
    if (!this.wanted) return false;
    this.retry -= dt;
    if (this.retry > 0) return false;
    this.retry = AUTOSAVE_RETRY;
    return this.saveNow(source);
  }

  /** Takes a snapshot now if the moment is calm, and writes it. Returns false when refused (not calm, not writable). */
  saveNow(source: AutosaveSource): boolean {
    if (!this.writable) return false;
    let s: RunSnapshot | null = null;
    try { s = source.snapshot(this.now()); } catch { s = null; }
    if (!s) return false;
    this.wanted = false;
    this.sincePlay = 0;
    this.write(s);
    return true;
  }

  /** Writes a run that is already a snapshot (a run just continued or loaded from a file) as the saved run. */
  adopt(s: RunSnapshot): boolean {
    if (!this.writable) return false;
    this.wanted = false;
    this.sincePlay = 0;
    this.write(s);
    return true;
  }

  /** Apply only permanent guardian progress to the safe checkpoint. Other pickup, inventory,
   * pool, and world changes are one transaction and must stay at the same calm moment. */
  cloudCheckpoint(runId: string, wins: readonly string[], gifts: readonly string[]): boolean {
    const s = this.lastCalm;
    if (!s || !this.writable || s.header.runId !== runId) return false;
    const previouslyClaimed = new Set(s.story.lists.cloudGifts);
    const newlyClaimed = [...new Set(gifts)].filter(id => !previouslyClaimed.has(id));
    // The five guardian gifts are passive practices: there are no on-gain or stack effects to replay.
    const practices = newlyClaimed.length === 0 ? s.practices : {
      ...s.practices,
      items: [...s.practices.items, ...newlyClaimed],
      pools: {
        ...s.practices.pools,
        taken: [...new Set([...s.practices.pools.taken, ...newlyClaimed])],
      },
    };
    this.write({
      ...s,
      header: { ...s.header, savedAt: this.now() },
      practices,
      story: { ...s.story, lists: { ...s.story.lists, cloudWins: [...wins], cloudGifts: [...gifts] } },
    });
    return true;
  }

  woken(runId: string): boolean {
    const s = this.lastCalm;
    if (!s || !this.writable || s.header.runId !== runId || s.wake !== 'card') return false;
    this.write({ ...s, wake: 'quiet' });
    return true;
  }

  private write(s: RunSnapshot): void {
    this.lastCalm = s;
    const seq = ++this.seq;
    this.saved = { ...s.header };
    const packed = packRun(s).then(
      run => { if (seq === this.seq) this.writer.submit(run); },
      () => undefined, // the platform cannot compress: the last saved run stands
    );
    this.packing = this.packing.then(() => packed);
  }

  /**
   * Deletes the saved run: a death, the ending, a new run (RUN-SAVE §10). A newer build's run is never deleted.
   * Resolves with the store's answer. Before `open` has read the store it does nothing and resolves false: a run not
   * yet read (and not yet offered as Continue) is never deleted; the new run replaces it when it first saves.
   */
  async discard(): Promise<boolean> {
    this.wanted = false;
    this.sincePlay = 0;
    if (!this.writable) return false;
    this.seq++;
    this.lastCalm = null;
    this.saved = null;
    return this.writer.remove();
  }

  /** Waits for the saves in flight to reach the store (the tab hidden or closed, an export). Best effort. */
  async flush(): Promise<void> {
    try {
      await this.packing;
      await this.writer.flush();
    } catch {
      // the last saved run stands
    }
  }

  /** The saved run as the store holds it now, for the export; null when none, or when it is a newer build's. */
  async savedRun(): Promise<RunSnapshot | null> {
    if (this.newer) return null;
    await this.flush();
    const stored = await this.store.read();
    if (!stored) return null;
    return classifyStored(stored.header, BUILD) === 'older' ? migrateStored(stored) : unpackRun(stored.bytes);
  }
}
