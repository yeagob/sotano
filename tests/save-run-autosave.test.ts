// The run's autosave and its one saved run (RUN-SAVE §9.2, §10; issues #497, #504): Continue is offered only for a run
// of this build that reads whole; an older or broken run is deleted, a newer one is never touched; a checkpoint saves at
// the first calm moment; a delete is the last write. In-memory stores only (sotano-persistence §4).

import { describe, expect, it } from 'vitest';
import { GEN_VERSION } from '../src/core/seed';
import { AUTOSAVE_SECONDS, packRun, RunAutosave, unpackRun, type AutosaveSource } from '../src/save/run-autosave';
import { runFromPart, runPart, saveFileName } from '../src/save/run-part';
import type { RunSnapshot } from '../src/save/run-snapshot';
import { MemoryRunStore, type RunStore, type StoredRun } from '../src/save/run-store';
import { RUN_VERSION } from '../src/save/run-version';
import { decodeSave, encodeSave } from '../src/save/file';
import { planImport } from '../src/save/transfer';
import { defaultMeta } from '../src/game/meta';
import { emptyCache } from '../src/game/polaroid';
import { sampleSnapshot } from './helpers/run-snapshot';

/** A Game stand-in: calm when `snap` is set. */
function source(snap: RunSnapshot | null): AutosaveSource & { calls: number } {
  const s = { calls: 0, snapshot: (now: number) => { s.calls++; return snap ? { ...snap, header: { ...snap.header, savedAt: now } } : null; } };
  return s;
}

async function opened(store: RunStore = new MemoryRunStore()) {
  const a = new RunAutosave(store, () => 5000);
  const saved = await a.open();
  return { a, saved, store };
}

const withHeader = async (s: RunSnapshot, h: Partial<RunSnapshot['header']>): Promise<StoredRun> => {
  const run = await packRun({ ...s, header: { ...s.header, ...h } });
  return run;
};

describe('Continue is offered only for a resumable run (#497)', () => {
  it('an empty store offers nothing', async () => {
    const { saved, a } = await opened();
    expect(saved).toEqual({ kind: 'none' });
    expect(a.header).toBeNull();
  });

  it('a run of this build that reads whole is resumable, equal to what was saved', async () => {
    const store = new MemoryRunStore();
    const s = sampleSnapshot();
    await store.write(await packRun(s));
    const { saved, a } = await opened(store);
    expect(saved.kind).toBe('resumable');
    if (saved.kind === 'resumable') expect(saved.snapshot).toEqual(s);
    expect(a.header?.runId).toBe(s.header.runId);
  });

  it('an older run version or generator is discarded and deleted', async () => {
    for (const h of [{ genVersion: GEN_VERSION - 1 }, { runVersion: RUN_VERSION - 1 }]) {
      const store = new MemoryRunStore();
      await store.write(await withHeader(sampleSnapshot(), h));
      const { saved, a } = await opened(store);
      expect(saved).toEqual({ kind: 'discarded' });
      expect(await store.read()).toBeNull();
      expect(a.writable).toBe(true);
    }
  });

  it('broken bytes are discarded and deleted', async () => {
    const store = new MemoryRunStore();
    const s = sampleSnapshot();
    await store.write({ header: s.header, bytes: new Uint8Array([1, 2, 3, 4]) });
    expect((await opened(store)).saved).toEqual({ kind: 'discarded' });
    expect(await store.read()).toBeNull();
  });

  it('a header that disagrees with its snapshot is discarded', async () => {
    const store = new MemoryRunStore();
    const run = await packRun(sampleSnapshot());
    await store.write({ header: { ...run.header, runId: 'other' }, bytes: run.bytes });
    expect((await opened(store)).saved).toEqual({ kind: 'discarded' });
  });

  it('a newer build\'s run is read-only: never offered, never written over, never deleted', async () => {
    const store = new MemoryRunStore();
    await store.write(await withHeader(sampleSnapshot(), { genVersion: GEN_VERSION + 1 }));
    const { saved, a } = await opened(store);
    expect(saved.kind).toBe('readOnly');
    expect(a.writable).toBe(false);
    a.request();
    expect(a.tick(1, true, source(sampleSnapshot()))).toBe(false);
    expect(a.saveNow(source(sampleSnapshot()))).toBe(false);
    expect(await a.discard()).toBe(false);
    await a.flush();
    expect((await store.readHeader())?.genVersion).toBe(GEN_VERSION + 1);
  });
});

describe('autosave at safe checkpoints (RUN-SAVE §10)', () => {
  it('nothing is written before the store was read', async () => {
    const store = new MemoryRunStore();
    const a = new RunAutosave(store);
    a.request();
    expect(a.tick(1, true, source(sampleSnapshot()))).toBe(false);
    await a.flush();
    expect(await store.read()).toBeNull();
  });

  it('a delete before the store was read does nothing: an unread run is never deleted (#504)', async () => {
    const store = new MemoryRunStore();
    await store.write(await packRun(sampleSnapshot()));
    const a = new RunAutosave(store);
    // a new run before open() has read the store (the Game's first run, R pressed early)
    expect(await a.discard()).toBe(false);
    await a.flush();
    expect((await store.readHeader())?.runId).toBe(sampleSnapshot().header.runId);
    // the store is then read whole, and the run is still offered
    expect((await a.open()).kind).toBe('resumable');
    expect(await a.discard()).toBe(true);
    await a.flush();
    expect(await store.read()).toBeNull();
  });

  it('a checkpoint saves at the first calm moment, not before', async () => {
    const { a, store } = await opened();
    const busy = source(null);
    a.request();
    expect(a.tick(0.5, true, busy)).toBe(false); // a sealed room: not calm
    expect(busy.calls).toBe(1);
    expect(a.tick(0.1, true, busy)).toBe(false); // the retry waits a little
    expect(busy.calls).toBe(1);
    const calm = source(sampleSnapshot());
    expect(a.tick(0.5, true, calm)).toBe(true);
    await a.flush();
    const back = await unpackRun((await store.read())!.bytes);
    expect(back?.header.runId).toBe(sampleSnapshot().header.runId);
    expect(back?.header.savedAt).toBe(5000);
    // the checkpoint is spent: no second save until the next one
    expect(a.tick(0.5, true, calm)).toBe(false);
  });

  it('60 s of play ask for a save; time in the menu does not count', async () => {
    const { a } = await opened();
    const calm = source(sampleSnapshot());
    expect(a.tick(AUTOSAVE_SECONDS - 1, true, calm)).toBe(false);
    expect(a.tick(AUTOSAVE_SECONDS, false, calm)).toBe(false);
    expect(a.tick(1, true, calm)).toBe(true);
  });

  it('a delete is the last write: a save in flight never brings the run back', async () => {
    const { a, store } = await opened();
    expect(a.saveNow(source(sampleSnapshot()))).toBe(true);
    expect(await a.discard()).toBe(true);
    await a.flush();
    expect(await store.read()).toBeNull();
    expect(a.header).toBeNull();
    // and the next game offers no Continue
    expect((await opened(store)).saved).toEqual({ kind: 'none' });
  });

  it('a saved run is offered by the next game (close the tab, open it again)', async () => {
    const { a, store } = await opened();
    a.adopt(sampleSnapshot());
    await a.flush();
    const next = await opened(store);
    expect(next.saved.kind).toBe('resumable');
  });
});

describe('the run part of the save file (#504)', () => {
  it('round-trips through the file and is planned as a replacing run', async () => {
    const s = sampleSnapshot();
    const bytes = await encodeSave({ meta: { ...defaultMeta(), achievements: { 'first-steps': 1 } }, run: runPart(s) });
    const decoded = await decodeSave(bytes);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(runFromPart(decoded.run)).toEqual(s);
    const plan = planImport(decoded, { meta: defaultMeta(), photos: emptyCache(), hasRun: false, runUnderWay: false });
    expect(plan).toMatchObject({ ok: true, run: 'replace' });
  });

  it('a run part whose numbers disagree with its snapshot, or that is broken, is not read', () => {
    const s = sampleSnapshot();
    expect(runFromPart({ ...runPart(s), genVersion: GEN_VERSION + 1 })).toBeNull();
    expect(runFromPart({ runVersion: RUN_VERSION, genVersion: GEN_VERSION, snapshot: { header: {} } })).toBeNull();
    expect(runFromPart(null)).toBeNull();
  });

  it('the file is named by the local date, .rootsave', () => {
    expect(saveFileName(new Date(2026, 11, 5, 10))).toBe('the-roots-save-2026-12-05.rootsave');
  });
});
