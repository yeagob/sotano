// The run's autosave and its one saved run (RUN-SAVE §9.2, §10; issues #497, #504): Continue is offered only for a run
// of this build that reads whole; an older or broken run is deleted, a newer one is never touched; a checkpoint saves at
// the first calm moment; a delete is the last write. In-memory stores only (sotano-persistence §4).

import { afterEach, describe, expect, it, vi } from 'vitest';
import { GEN_VERSION } from '../src/core/seed';
import { AUTOSAVE_SECONDS, packRun, RunAutosave, unpackRun, type AutosaveSource } from '../src/save/run-autosave';
import { runFromPart, runPart, saveFileName } from '../src/save/run-part';
import type { RunSnapshot } from '../src/save/run-snapshot';
import { MemoryRunStore, type RunStore, type StoredRun } from '../src/save/run-store';
import { RUN_VERSION } from '../src/save/run-version';
import { decodeSave, encodeSave } from '../src/save/file';
import { planImport } from '../src/save/transfer';
import { defaultMeta } from '../src/game/meta';
import { locale, setLocale } from '../src/i18n';
import { initSaveMenu } from '../src/game/save-menu';
import type { Game } from '../src/game/game';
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

  it('an older schema or generator is offered, and its bytes stay intact until its replacement is confirmed (#1283)', async () => {
    for (const h of [{ genVersion: 49 }, { runVersion: RUN_VERSION - 1 }]) {
      const store = new MemoryRunStore();
      await store.write(await withHeader(sampleSnapshot(), h));
      const { saved, a } = await opened(store);
      expect(saved.kind).toBe('resumable');
      const before = await store.read();
      expect(before).not.toBeNull();
      expect(a.writable).toBe(false);
      expect(await a.discard()).toBe(false);
      expect(a.adopt(sampleSnapshot())).toBe(false);
      expect(await store.read()).toEqual(before);
      a.allowReplacingOlder();
      expect(await a.discard()).toBe(true);
      expect(await store.read()).toBeNull();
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

/** A DOM element stand-in: what save-menu.ts reads and the click listeners it adds. */
interface FakeEl {
  hidden: boolean; textContent: string; dataset: Record<string, string>; value: string; files?: unknown[];
  type?: string; accept?: string; href?: string; download?: string;
  addEventListener(type: string, fn: (e: { stopPropagation(): void }) => void): void;
  /** Fires the element's click listeners; true when one of them stopped the default (the overlay's data-act). */
  press(): boolean;
  fire(type: string): void;
  click(): void; focus(): void; remove(): void; appendChild(): void;
}
function fakeEl(): FakeEl {
  const on = new Map<string, ((e: { stopPropagation(): void }) => void)[]>();
  const el: FakeEl = {
    hidden: false, textContent: '', dataset: {}, value: '',
    addEventListener: (type, fn) => { on.set(type, [...(on.get(type) ?? []), fn]); },
    press: () => { let stopped = false; for (const fn of on.get('click') ?? []) fn({ stopPropagation: () => { stopped = true; } }); return stopped; },
    fire: type => { for (const fn of on.get(type) ?? []) fn({ stopPropagation: () => undefined }); },
    click: () => { el.press(); }, focus: () => undefined, remove: () => undefined, appendChild: () => undefined,
  };
  return el;
}

/** The save menu wired to stand-ins: the page's elements, a Game whose resume answers `resume`, a real autosave. */
async function menuHarness(runs: MemoryRunStore, resume: () => { ok: true } | { ok: false; reason: string }) {
  const els: Record<string, FakeEl> = {};
  for (const id of ['overlay', 'continue-run', 'continue-preview', 'play', 'play-new', 'save-export', 'save-import', 'save-run', 'save-status', 'replace-title', 'replace-hint', 'replace-keep']) els[id] = fakeEl();
  const created: FakeEl[] = [];
  const createdTags: string[] = [];
  vi.stubGlobal('document', {
    getElementById: (id: string) => els[id] ?? null,
    createElement: (tag: string) => { const el = fakeEl(); created.push(el); createdTags.push(tag); return el; },
    addEventListener: () => undefined, activeElement: null, body: { appendChild: () => undefined },
  });
  vi.stubGlobal('addEventListener', () => undefined);
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => setTimeout(fn, 0));
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
  vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined);
  const menu = { started: false, open: vi.fn(), back: vi.fn() };
  const game = {
    hud: { menu }, act: vi.fn(), resume: vi.fn((_s: RunSnapshot) => resume()), newRun: vi.fn(), snapshot: vi.fn(() => null),
    saveRecord: defaultMeta(), album: { cache: emptyCache(), replace: vi.fn() }, adoptRecord: vi.fn(),
  };
  const meta = { text: null as string | null, read() { return this.text; }, write(t: string) { this.text = t; } };
  const autosave = new RunAutosave(runs, () => 5000);
  const opened = autosave.open();
  initSaveMenu({ game: game as unknown as Game, autosave, metaStore: meta, photoStore: { read: () => null, write: () => undefined } }, opened);
  await opened;
  await new Promise(r => setTimeout(r, 0));
  const picker = created[0];
  return { els, game, menu, autosave, picker, createdTags };
}

const settled = () => new Promise(r => setTimeout(r, 0));

describe('the save menu keeps the stored run (#504)', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('after a refused Continue, Play asks first while a run is stored: declining keeps it, accepting starts a new run', async () => {
    const runs = new MemoryRunStore();
    const s = sampleSnapshot();
    await runs.write(await packRun(s));
    const stored = await runs.read();
    const { els, game, menu, autosave } = await menuHarness(runs, () => ({ ok: false, reason: 'older' }));
    expect(els['continue-run'].hidden).toBe(false);

    // Continue is refused: the button hides, the stored snapshot stays byte for byte (#839)
    els['continue-run'].press();
    await vi.waitFor(() => expect(menu.open).toHaveBeenCalledWith('saves'));
    expect(els['continue-run'].hidden).toBe(true);
    expect(autosave.header?.runId).toBe(s.header.runId);
    await autosave.flush();
    expect(await runs.read()).toEqual(stored);

    // Play asks first (the default Play is stopped) on the replace-save page
    expect(els.play.press()).toBe(true);
    expect(menu.open).toHaveBeenLastCalledWith('replace-save', els.play);
    expect(els['play-new'].dataset.i18n).toBe('save.playNew');
    // declined: the keep button only goes home; nothing is deleted, nothing starts
    els['replace-keep'].press();
    await autosave.flush();
    await settled();
    expect((await runs.readHeader())?.runId).toBe(s.header.runId);
    expect(game.act).not.toHaveBeenCalled();

    // accepted: the stored run is deleted and the new run starts
    expect(els.play.press()).toBe(true);
    els['play-new'].press();
    await autosave.flush();
    await settled();
    expect(await runs.read()).toBeNull();
    expect(game.act).toHaveBeenCalledWith('resume');
  });

  it('with no run stored, Play starts at once', async () => {
    const { els, menu } = await menuHarness(new MemoryRunStore(), () => ({ ok: true }));
    expect(els.play.press()).toBe(false);
    expect(menu.open).not.toHaveBeenCalled();
  });

  it('an import the player agreed to while the menu is busy stays pending, and runs once pressed again', async () => {
    const runs = new MemoryRunStore();
    const s = sampleSnapshot();
    await runs.write(await packRun(s));
    const { els, game, menu, picker } = await menuHarness(runs, () => ({ ok: true }));
    const fileRun: RunSnapshot = { ...s, header: { ...s.header, runId: 'file-run', savedAt: 9000 } };
    const bytes = await encodeSave({ meta: defaultMeta(), photos: emptyCache(), run: runPart(fileRun) });
    picker.files = [{ size: bytes.byteLength, arrayBuffer: async () => bytes.slice().buffer }];

    // the file's run would replace the stored run: the question opens, nothing is written
    picker.fire('change');
    await vi.waitFor(() => expect(menu.open).toHaveBeenCalledWith('replace-save', els['save-import']));
    expect(els['play-new'].dataset.i18n).toBe('save.loadRun');

    // an export is in flight (busy) when the player agrees: the agreement is not dropped, the page stays
    els['save-export'].press();
    els['play-new'].press();
    expect(menu.back).not.toHaveBeenCalled();
    expect(game.resume).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(els['save-status'].textContent).not.toBe(''));

    // pressed again once the export is done: the file's run is loaded
    els['play-new'].press();
    expect(menu.back).toHaveBeenCalled();
    await vi.waitFor(() => expect(game.resume).toHaveBeenCalledTimes(1));
    expect(game.resume.mock.calls[0][0]).toMatchObject({ header: { runId: 'file-run' } });
    await vi.waitFor(() => expect(game.act).toHaveBeenCalledWith('resume'));
  });
});

describe('the title offers Continue and its resume preview only for an unfinished, compatible run (#519)', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('no save: no Continue and no preview', async () => {
    const { els, createdTags } = await menuHarness(new MemoryRunStore(), () => ({ ok: true }));
    expect(els['continue-run'].hidden).toBe(true);
    expect(els['continue-preview'].hidden).toBe(true);
    expect(els['continue-preview'].textContent).toBe('');
    expect(createdTags).toEqual(['input']);
  });

  it('a valid unfinished run: Continue and a compact summary of its floor, active duration and save date', async () => {
    const runs = new MemoryRunStore();
    const s = sampleSnapshot();
    await runs.write(await packRun(s));
    const { els, game, createdTags } = await menuHarness(runs, () => ({ ok: true }));
    expect(els['continue-run'].hidden).toBe(false);
    expect(els['continue-preview'].hidden).toBe(false);
    const dateOpts = { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' } as const;
    const date = new Date(s.header.savedAt).toLocaleString(locale(), dateOpts);
    expect(els['continue-preview'].textContent).toBe(`Floor 2 · 2 min · ${date}`);
    setLocale('es');
    try {
      const fecha = new Date(s.header.savedAt).toLocaleString('es', dateOpts);
      expect(els['continue-preview'].textContent).toBe(`Piso 2 · 2 min · ${fecha}`);
    } finally {
      setLocale('en');
    }
    // #839: the title keeps its own live backdrop; no frame, canvas or rebuild is made for the saved run
    expect(createdTags).toEqual(['input']);
    expect(game.resume).not.toHaveBeenCalled();
    expect(game.act).not.toHaveBeenCalled();
    expect((await runs.readHeader())?.savedAt).toBe(s.header.savedAt);
    els['continue-run'].click();
    await vi.waitFor(() => expect(game.act).toHaveBeenCalled());
    expect(game.resume).toHaveBeenCalledExactlyOnceWith(s);
    expect(game.act).toHaveBeenCalledExactlyOnceWith('resume');
  });

  it('rounds to the nearest whole minute even after one hour', async () => {
    const runs = new MemoryRunStore();
    const s = sampleSnapshot();
    s.header.playMs = 3_690_000;
    await runs.write(await packRun(s));
    const { els } = await menuHarness(runs, () => ({ ok: true }));
    expect(els['continue-preview'].textContent).toContain('62 min ·');
  });

  it('an incompatible run (a newer build\'s): no Continue and no preview, the run is kept', async () => {
    const runs = new MemoryRunStore();
    await runs.write(await withHeader(sampleSnapshot(), { genVersion: GEN_VERSION + 1 }));
    const { els } = await menuHarness(runs, () => ({ ok: true }));
    expect(els['continue-run'].hidden).toBe(true);
    expect(els['continue-preview'].hidden).toBe(true);
    expect((await runs.readHeader())?.genVersion).toBe(GEN_VERSION + 1);
  });

  it('a completed run (its death or ending deleted the save): the next game offers nothing', async () => {
    const runs = new MemoryRunStore();
    const first = new RunAutosave(runs, () => 5000);
    await first.open();
    first.adopt(sampleSnapshot());
    await first.flush();
    await first.discard();
    await first.flush();
    const { els } = await menuHarness(runs, () => ({ ok: true }));
    expect(els['continue-run'].hidden).toBe(true);
    expect(els['continue-preview'].hidden).toBe(true);
  });
});

it('cloud victories patch only the same safe run; reloading cannot replay its claimed gift',async()=>{
  const s=sampleSnapshot(),store=new MemoryRunStore();await store.write(await packRun(s));
  const {a}=await opened(store);
  expect(a.cloudCheckpoint('other-run',['koala'],[])).toBe(false);
  expect(a.cloudCheckpoint(s.header.runId,['koala'],['guarding-the-centre'])).toBe(true);
  expect(a.cloudCheckpoint(s.header.runId,['koala','panda'],['guarding-the-centre'])).toBe(true);
  await a.flush();
  const result=(await opened(store)).saved;
  if(result.kind!=='resumable') throw new Error('checkpoint should continue');
  expect(result.snapshot.player).toEqual(s.player);
  expect(result.snapshot.world).toEqual(s.world);
  expect(result.snapshot.story.lists.cloudWins).toEqual(['koala','panda']);
  expect(result.snapshot.story.lists.cloudGifts).toEqual(['guarding-the-centre']);
  expect(result.snapshot.practices).toEqual({
    ...s.practices,
    items: [...s.practices.items,'guarding-the-centre'],
    pools: { ...s.practices.pools, taken: [...s.practices.pools.taken,'guarding-the-centre'] },
  });
});

describe('the saved-run title makes no second renderer (#839)', () => {
  it('the boot builds one Game and mounts no preview frame for a saved run', async () => {
    const { readFileSync, existsSync } = await import('node:fs');
    const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
    const menu = readFileSync(new URL('../src/game/save-menu.ts', import.meta.url), 'utf8');
    expect(main.match(/new Game\(/g)).toHaveLength(1);
    expect(main).not.toMatch(/resume-backdrop|showResumeBackdrop|iframe/);
    expect(menu).not.toMatch(/showBackdrop|iframe|new Game\(/);
    expect(existsSync(new URL('../src/game/resume-backdrop.ts', import.meta.url))).toBe(false);
  });
});

describe('critical run journal', () => {
  function journal() {
    return { text: null as string | null, read() { return this.text; }, write(text:string) { this.text=text; },
      clear(expected?:string) { if(expected===undefined||expected===this.text)this.text=null; } };
  }
  it('recovers synchronously before compression or IndexedDB write finishes and clears only a confirmed exact checkpoint',async()=>{
    const s=sampleSnapshot(),store=new MemoryRunStore(),j=journal();
    await store.write(await packRun(s));
    const a=new RunAutosave(store,()=>5000,j);
    await a.open();
    const won={...s,story:{...s.story,lists:{...s.story.lists,cloudWins:['panda']}}};
    expect(a.saveMilestone(source(won))).toBe(true);
    expect(j.text).not.toBeNull();
    const reopened=new RunAutosave(store,()=>5000,j);
    const saved=await reopened.open();
    expect(saved).toMatchObject({kind:'resumable',snapshot:{story:{lists:{cloudWins:['panda']}}}});
    await a.flush();
    expect(j.text).toBeNull();
    expect((await reopened.savedRun())?.story.lists.cloudWins).toEqual(['panda']);
  });
  it('does not replace a different or newer stored run with a stranded journal, and death removes the journal',async()=>{
    const s=sampleSnapshot(),store=new MemoryRunStore(),j=journal();
    await store.write(await packRun(s));
    const a=new RunAutosave(store,()=>5000,j);await a.open();
    expect(a.saveMilestone(source(s))).toBe(true);
    const b=new RunAutosave(new MemoryRunStore(),()=>5000,j);await b.open();
    expect(await b.discard()).toBe(true);
    expect(j.text).toBeNull();
    await a.flush();
    j.text=JSON.stringify({...s,header:{...s.header,runId:'other',savedAt:999999}});
    const fresh=new RunAutosave(store,()=>5000,j);
    expect(await fresh.open()).toMatchObject({kind:'resumable',snapshot:{header:{runId:s.header.runId}}});
    await store.write(await withHeader(s,{genVersion:GEN_VERSION+1}));
    const newer=new RunAutosave(store,()=>5000,j);
    expect((await newer.open()).kind).toBe('readOnly');
    expect(await newer.discard()).toBe(false);
  });
});
