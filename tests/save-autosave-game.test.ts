// The run's autosave in a whole Game (issues #497, #504; RUN-SAVE §10): a checkpoint saves the calm run to the run
// store; a fresh Game continues it from what the store holds; a death and a new run delete it; the save record
// (achievements, mastery, the Roots' page) is never touched by saving, deleting or restoring a run. A real Game built in
// Node with the render, WebGL, the DOM, input and audio stubbed, as tests/save-game-roundtrip.test.ts does.

import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  const noop = () => undefined;
  // a 2D context that accepts every call (icons and textures draw into it)
  const ctx: unknown = new Proxy(function () { /* ctx */ }, {
    get: (_t, k) => (k === 'then' ? undefined : k === 'canvas' ? { width: 64, height: 64 } : k === 'measureText' ? () => ({ width: 1 }) : k === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }) : ctx),
    apply: () => ctx, set: () => true,
  });
  g.matchMedia ??= () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
  g.devicePixelRatio ??= 1;
  g.addEventListener ??= noop;
  g.removeEventListener ??= noop;
  g.innerWidth ??= 800; g.innerHeight ??= 600;
  g.document ??= {
    addEventListener: noop, removeEventListener: noop,
    body: { classList: { add: noop, remove: noop, toggle: noop, contains: () => false } },
    createElement: () => ({ getContext: () => ctx, width: 64, height: 64, style: {}, classList: { add: noop, remove: noop }, addEventListener: noop, appendChild: noop, toDataURL: () => '' }),
    getElementById: () => null, querySelector: () => null,
  };
  g.requestAnimationFrame ??= noop;
});

const S = async () => (await import('./helpers/stub')).stubModule;
vi.mock('three', async (orig) => ({ ...(await orig<typeof import('three')>()), WebGLRenderer: (await import('./helpers/stub')).stub }));
vi.mock('../src/render/atlas', async () => (await S())());
vi.mock('../src/render/chakra-wall', async () => (await S())({ chakraWallBlocks: () => [] }));
vi.mock('../src/render/chunks', async () => (await S())({ OUTER_VIEW: 64, VOID_VIEW: 64 }));
vi.mock('../src/render/companion-view', async () => (await S())());
vi.mock('../src/render/debris-view', async () => (await S())());
vi.mock('../src/render/hands', async () => (await S())());
vi.mock('../src/render/mastery-stone', async () => (await S())());
vi.mock('../src/render/missile-view', async () => (await S())({ LOVE_BLAST: 0, MISSILE_TRAIL: 0 }));
vi.mock('../src/render/page-stone', async () => (await S())());
vi.mock('../src/render/particles', async () => (await S())());
vi.mock('../src/render/photo-board', async () => (await S())());
vi.mock('../src/render/photo-capture', async () => (await S())());
vi.mock('../src/render/tablets', async () => (await S())({ currentVoice: () => ({ lang: 'en' }), panelImages: { preloadPage: () => Promise.resolve() } }));
vi.mock('../src/render/wind-view', async () => (await S())());
vi.mock('../src/render/worm-view', async () => (await S())());
vi.mock('../src/sky/render/meditation-sky', async () => (await S())({ STAR_DIM: 0 }));
vi.mock('../src/input/input', async () => (await S())({ activeDevice: () => 'keyboard', onDeviceChange: () => undefined }));
vi.mock('../src/input/touch', async () => (await S())());
vi.mock('../src/input/fullscreen-button', async () => (await S())());
vi.mock('../src/game/hud', async () => (await S())());
vi.mock('../src/realms/spinner', async () => (await S())());
vi.mock('../src/audio/sfx', async () => (await S())());
vi.mock('../src/audio/music', async () => (await S())());
vi.mock('../src/audio/meditation', async () => (await S())());
vi.mock('../src/audio/meditation-voice', async () => (await S())({ clipUrl: () => '' }));
vi.mock('../src/audio/sky', async () => (await S())());
vi.mock('../src/game/book-download', async () => (await S())());

import type { Game as GameT } from '../src/game/game';
import { ACHIEVEMENTS } from '../src/content/achievements';
import { mastery } from '../src/game/achievements';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { calmRefusal } from '../src/save/run-calm';
import { RunAutosave } from '../src/save/run-autosave';
import { MemoryRunStore } from '../src/save/run-store';

type Any = any; // the tests reach the Game's private parts, as the other game tests do

function settle(g: GameT, max = 600): string | null {
  for (let i = 0; i < max; i++) {
    const why = calmRefusal(g.calmView());
    if (why === null) return null;
    g.step();
  }
  return calmRefusal(g.calmView());
}

/** A save record with three achievements and the Roots on page 3, in an in-memory store. */
function memoryRecord(): { store: MetaStore & { text: string | null } } {
  const meta = defaultMeta();
  meta.roots.page = 3;
  for (const def of ACHIEVEMENTS.slice(0, 3)) meta.achievements[def.id] = 1000;
  const store = { text: JSON.stringify(meta) as string | null, read() { return this.text; }, write(s: string) { this.text = s; } };
  return { store };
}

async function game(seed: string, store: MetaStore, runs: MemoryRunStore) {
  const { Game } = await import('../src/game/game');
  const g = new Game({} as HTMLCanvasElement, seed, { meta: loadMeta(store), store });
  const autosave = new RunAutosave(runs, () => 7000);
  const saved = await autosave.open();
  g.attachRunSave(autosave);
  return { g, autosave, saved };
}

const T = { timeout: 120000 };

/** The record in the store still holds the three achievements and page 3 (a run may only add to it). */
function kept(store: MetaStore) {
  const record = loadMeta(store);
  for (const def of ACHIEVEMENTS.slice(0, 3)) expect(record.achievements[def.id]).toBe(1000);
  expect(mastery(record)).toBeGreaterThanOrEqual(3);
  expect(record.roots.page).toBe(3);
}

describe('the autosave in a whole Game (#497)', () => {
  it('no save, no Continue; a checkpoint saves; a fresh Game continues the saved run; progress is untouched', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const first = await game('ABCD-EFGH', store, runs);
    expect(first.saved).toEqual({ kind: 'none' });
    expect(settle(first.g)).toBeNull();
    // a room's checkpoint, then the frame's autosave at a calm moment of play
    first.autosave.request();
    (first.g as Any).autosave(0.5, 'play');
    await first.autosave.flush();
    const header = await runs.readHeader();
    expect(header).not.toBeNull();
    expect(header!.savedAt).toBe(7000);
    // saving a run never lowers the save record (the run itself only adds firsts as it plays)
    kept(store);

    // close the tab, open it again: Continue offers the run, and the resumed run is the saved one
    const second = await game('ZZZZ-ZZZZ', store, runs);
    expect(second.saved.kind).toBe('resumable');
    if (second.saved.kind !== 'resumable') return;
    const snap = second.saved.snapshot;
    expect(second.g.resume(snap)).toEqual({ ok: true });
    expect(second.g.seedLabel).toBe(first.g.seedLabel);
    expect(Buffer.from(second.g.dw.data).equals(Buffer.from(first.g.dw.data))).toBe(true);
    expect(second.g.snapshot(7000)).toEqual(snap);
    // achievements, mastery and the Roots' page survive the restore, in the tab and in the store
    const record = second.g.saveRecord;
    for (const def of ACHIEVEMENTS.slice(0, 3)) expect(record.achievements[def.id]).toBe(1000);
    expect(mastery(record)).toBe(3);
    expect(record.roots.page).toBe(3);
    expect(second.g.rootsMastery).toBe(snap.inputs.mastery);
    kept(store);
  });

  it('a death deletes the saved run, and the save record stays', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game('ABCD-EFGH', store, runs);
    expect(settle(g)).toBeNull();
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    expect(await runs.read()).not.toBeNull();
    (g as Any).finishDeath('test', 'world');
    await autosave.flush();
    await Promise.resolve();
    expect(await runs.read()).toBeNull();
    // the dead body is never saved again
    autosave.request();
    expect(autosave.saveNow(g)).toBe(false);
    kept(store);
    // the next game offers no Continue
    expect((await new RunAutosave(runs).open()).kind).toBe('none');
  });

  it('a new run deletes the saved run', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game('ABCD-EFGH', store, runs);
    expect(settle(g)).toBeNull();
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    g.newRun('ZZZZ-ZZZZ');
    await autosave.flush();
    await new Promise(r => setTimeout(r, 0));
    expect(await runs.read()).toBeNull();
  });

  it('an incompatible saved run (another generator) is not offered and is deleted', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game('ABCD-EFGH', store, runs);
    expect(settle(g)).toBeNull();
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    const stored = (await runs.read())!;
    await runs.write({ header: { ...stored.header, genVersion: stored.header.genVersion - 1 }, bytes: stored.bytes });
    expect((await new RunAutosave(runs).open()).kind).toBe('discarded');
    expect(await runs.read()).toBeNull();
  });
});
