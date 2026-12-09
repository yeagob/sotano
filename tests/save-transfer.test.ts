// The import plan of a save file (RUN-SAVE §11): the meta union never lowers progress, the Echo rule, and the run part
// (replaced, set aside as newer, or discarded). Pure: plain objects in, a plan out; nothing is written.

import { describe, expect, it } from 'vitest';
import { GEN_VERSION } from '../src/core/seed';
import { defaultMeta, type LoadedMeta, type MetaState } from '../src/game/meta';
import { emptyCache } from '../src/game/polaroid';
import { RUN_VERSION } from '../src/save/run-version';
import { planImport, type LocalSave, type OkDecode } from '../src/save/transfer';

const goodRun = { runVersion: RUN_VERSION, genVersion: GEN_VERSION, floor: 3 };

function local(meta: Partial<MetaState> = {}, over: Partial<LocalSave> = {}): LocalSave {
  const m: LoadedMeta = { ...defaultMeta(), ...meta };
  return { meta: m, photos: emptyCache(), hasRun: false, runUnderWay: false, ...over };
}

function file(meta: Record<string, unknown>, run?: unknown): OkDecode {
  return run === undefined ? { ok: true, meta, fileVersion: 1 } : { ok: true, meta, run, fileVersion: 1 };
}

describe('planImport: the union of progress never lowers it', () => {
  it('keeps the higher page, the earlier unlock time, the higher counts, and adds what the file has', () => {
    const plan = planImport(
      file({
        v: 3,
        staircase: true,
        roots: { page: 3 },
        achievements: { b: 200, shared: 50 },
        counts: { x: 2, y: 1, shared: 9 },
        pact: true,
        requests: 4,
        firsts: { floors: ['2'], practices: [], bestiary: [], recipes: [] },
      }),
      local({ staircase: false, roots: { page: 5 }, achievements: { a: 100, shared: 300 }, counts: { x: 4 } }),
    );
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    const m = plan.meta;
    expect(m.roots.page).toBe(5);
    expect(m.staircase).toBe(true);
    expect(m.achievements).toEqual({ a: 100, b: 200, shared: 50 });
    // x keeps the higher count; shared is unlocked, so its counter is dropped
    expect(m.counts).toEqual({ x: 4, y: 1 });
    expect(m.pact).toBe(true);
    expect(m.requests).toBe(4);
    expect(m.firsts?.floors).toEqual(['2']);
    expect(m.v).toBe(3);
  });

  it('never lowers an achievement the local record holds, or the page', () => {
    const localRec = { roots: { page: 7 }, achievements: { a: 10, c: 20 }, counts: { z: 3 } };
    const plan = planImport(file({ v: 3, roots: { page: 1 }, achievements: { a: 90 }, counts: { z: 1 } }), local(localRec));
    if (!plan.ok) throw new Error('refused');
    for (const id of Object.keys(localRec.achievements)) {
      expect(plan.meta.achievements[id]).toBeLessThanOrEqual(localRec.achievements[id as 'a' | 'c']);
    }
    expect(plan.meta.roots.page).toBeGreaterThanOrEqual(7);
    expect(plan.meta.counts.z).toBe(3);
  });

  it('reads a version 2 file as migrated before the union (its page 5 moves to 6)', () => {
    const plan = planImport(file({ v: 2, roots: { page: 5 }, achievements: {}, counts: {} }), local());
    if (!plan.ok) throw new Error('refused');
    expect(plan.meta.roots.page).toBe(6);
  });
});

describe('planImport: the Echo rule (RUN-SAVE §11)', () => {
  const localFade = { floor: 4, kept: { kind: 'bomb' as const, count: 2 } };
  const fileFade = { floor: 7, kept: { kind: 'key' as const, count: 1 } };

  it('keeps the local Echo place when the file holds no run', () => {
    const plan = planImport(file({ v: 3, fade: fileFade }), local({ fade: localFade }));
    if (!plan.ok) throw new Error('refused');
    expect(plan.meta.fade).toEqual(localFade);
  });

  it('takes the file Echo place when the file holds a run', () => {
    const plan = planImport(file({ v: 3, fade: fileFade }, goodRun), local({ fade: localFade }));
    if (!plan.ok) throw new Error('refused');
    expect(plan.meta.fade).toEqual(fileFade);
  });

  it('forgets the local place when the file holds a run and no place', () => {
    const plan = planImport(file({ v: 3 }, goodRun), local({ fade: localFade }));
    if (!plan.ok) throw new Error('refused');
    expect(plan.meta.fade).toBeUndefined();
  });

  it('keeps the local place when the file holds no run, even when the file has a place of its own', () => {
    const a = planImport(file({ v: 3 }), local({ fade: localFade }));
    const b = planImport(file({ v: 3, fade: fileFade }), local({ fade: localFade }));
    const c = planImport(file({ v: 3, fade: fileFade }), local());
    if (!a.ok || !b.ok || !c.ok) throw new Error('refused');
    expect(a.meta.fade).toEqual(localFade);
    expect(b.meta.fade).toEqual(localFade);
    expect(c.meta.fade).toBeUndefined();
  });
});

describe('planImport: the run part', () => {
  it('replaces the run when its versions are this build\'s, and asks only when one is here', () => {
    const none = planImport(file({ v: 3 }, goodRun), local());
    const saved = planImport(file({ v: 3 }, goodRun), local({}, { hasRun: true }));
    const underWay = planImport(file({ v: 3 }, goodRun), local({}, { runUnderWay: true }));
    if (!none.ok || !saved.ok || !underWay.ok) throw new Error('refused');
    expect(none).toMatchObject({ run: 'replace', needsQuestion: false });
    expect(saved).toMatchObject({ run: 'replace', needsQuestion: true });
    expect(underWay).toMatchObject({ run: 'replace', needsQuestion: true });
  });

  it('sets aside a run with a higher run version or generator, and asks nothing', () => {
    for (const run of [{ ...goodRun, runVersion: RUN_VERSION + 1 }, { ...goodRun, genVersion: GEN_VERSION + 1 }]) {
      const plan = planImport(file({ v: 3 }, run), local({}, { hasRun: true }));
      expect(plan).toMatchObject({ ok: true, run: 'runNewer', needsQuestion: false });
    }
  });

  it('discards a run with a lower run version or generator, and asks nothing', () => {
    for (const run of [{ ...goodRun, runVersion: RUN_VERSION - 1 }, { ...goodRun, genVersion: GEN_VERSION - 2 }]) {
      const plan = planImport(file({ v: 3 }, run), local({}, { hasRun: true }));
      expect(plan).toMatchObject({ ok: true, run: 'runDiscarded', needsQuestion: false });
    }
  });

  it('discards a run part whose header is not valid', () => {
    for (const run of ['x', 7, [], {}, { runVersion: 'one', genVersion: GEN_VERSION }, { runVersion: 1.5, genVersion: GEN_VERSION }]) {
      expect(planImport(file({ v: 3 }, run), local())).toMatchObject({ ok: true, run: 'runDiscarded' });
    }
  });

  it('has no run action when the file holds no run, and keeps the local run', () => {
    expect(planImport(file({ v: 3 }), local({}, { hasRun: true }))).toMatchObject({ ok: true, run: 'none', needsQuestion: false });
    expect(planImport(file({ v: 3 }, null), local({}, { hasRun: true }))).toMatchObject({ ok: true, run: 'none' });
  });
});

describe('planImport: a run newer than this build is never written over (RUN-SAVE §9.2, §11)', () => {
  const newerSaved = { runVersion: RUN_VERSION + 1, genVersion: GEN_VERSION, runId: 'newer', savedAt: 1, floor: 9, seedLabel: 'N-1', playMs: 1 };
  const sameSaved = { ...newerSaved, runVersion: RUN_VERSION, runId: 'same' };
  const localFade = { floor: 4, kept: { kind: 'bomb' as const, count: 2 } };
  const fileFade = { floor: 7, kept: { kind: 'key' as const, count: 1 } };

  it('a file run of this build is not applied when the local saved run is newer; the meta still imports', () => {
    const plan = planImport(
      file({ v: 3, roots: { page: 6 }, fade: fileFade }, goodRun),
      local({ roots: { page: 2 }, fade: localFade }, { hasRun: true, savedRun: newerSaved }),
    );
    expect(plan).toMatchObject({ ok: true, run: 'localRunNewer', needsQuestion: false });
    if (!plan.ok) return;
    expect(plan.meta.roots.page).toBe(6);
    expect(plan.meta.fade).toEqual(localFade);
  });

  it('a local saved run of this build still gets replaced, and asks', () => {
    const plan = planImport(file({ v: 3 }, goodRun), local({}, { hasRun: true, savedRun: sameSaved }));
    expect(plan).toMatchObject({ ok: true, run: 'replace', needsQuestion: true });
  });
});

describe('planImport: the Echo place follows the run that is kept (RUN-SAVE §11)', () => {
  const localFade = { floor: 4, kept: { kind: 'bomb' as const, count: 2 } };
  const fileFade = { floor: 7, kept: { kind: 'key' as const, count: 1 } };

  it('a file run from a newer build does not carry the file Echo place', () => {
    const run = { ...goodRun, runVersion: RUN_VERSION + 1 };
    const plan = planImport(file({ v: 3, fade: fileFade }, run), local({ fade: localFade }));
    expect(plan).toMatchObject({ ok: true, run: 'runNewer' });
    if (!plan.ok) return;
    expect(plan.meta.fade).toEqual(localFade);
  });

  it('a file run from an older build does not carry the file Echo place', () => {
    const run = { ...goodRun, genVersion: GEN_VERSION - 2 };
    const plan = planImport(file({ v: 3, fade: fileFade }, run), local({ fade: localFade }));
    expect(plan).toMatchObject({ ok: true, run: 'runDiscarded' });
    if (!plan.ok) return;
    expect(plan.meta.fade).toEqual(localFade);
  });

  it('a file run whose header is not valid does not carry the file Echo place', () => {
    const plan = planImport(file({ v: 3, fade: fileFade }, { runVersion: 'x' }), local({ fade: localFade }));
    if (!plan.ok) throw new Error('refused');
    expect(plan.meta.fade).toEqual(localFade);
  });
});
