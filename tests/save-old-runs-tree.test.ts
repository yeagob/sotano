import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  const noop = () => undefined;
  const ctx: unknown = new Proxy(function () { return undefined; }, {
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
vi.mock('../src/game/illumination-finale', async () => (await S())());

import { GEN_VERSION, HOMES_GENERATION } from '../src/core/seed';
import { ITEM_BY_ID } from '../src/content/items';
import { resumeSaved } from '../src/game/save-flow';
import { defaultMeta, loadMeta } from '../src/game/meta';
import { isStackable } from '../src/items/types';
import { raycastVoxels } from '../src/physics/raycast';
import { RunAutosave } from '../src/save/run-autosave';
import { calmRefusal } from '../src/save/run-calm';
import { runFromPart } from '../src/save/run-part';
import { MemoryRunStore } from '../src/save/run-store';
import { LAST_FLOOR, SURFACE_Y } from '../src/world/floor';
import { NEW_RUN_RULES } from '../src/world/new-run-rules';
import { HEART_WELL } from '../src/world/staircase';
import { TREE_STORIES } from '../src/world/tree';
import { TREE_WAKE_GENERATION, treeWakeView, wakesAtTree } from '../src/world/tree-wake';
import { OLD_RUNS, oldRun, oldRunPart, stored } from './helpers/old-runs';

type Any = any;
const T = { timeout: 240000 };
const RICH = OLD_RUNS.filter(n => n.endsWith('-deep')).at(-1)!;
const HIGH = ['climb.crown', 'journey.cloud', 'sky.panda.won', 'sky.koala.won', 'sky.elephant.won', 'sky.lion.won', 'sky.horse.won'];
const idOf = (i: Any): string => (typeof i === 'string' ? i : i.id);
const plain = (x: Any): Any => JSON.parse(JSON.stringify(x));

async function open(runs: MemoryRunStore, earned: readonly string[] = []) {
  const { Game } = await import('../src/game/game');
  const meta = { ...defaultMeta(), achievements: Object.fromEntries(earned.map(id => [id, 1])) };
  let text = JSON.stringify(meta);
  const store = { read: () => text, write: (next: string) => { text = next; } };
  const g = new Game({} as HTMLCanvasElement, undefined, { meta: loadMeta(store as Any), store } as Any) as Any;
  const autosave = new RunAutosave(runs, () => 7000), saved = await autosave.open() as Any;
  g.attachRunSave(autosave);
  return { g, autosave, saved };
}

async function resume(runs: MemoryRunStore, earned: readonly string[] = []) {
  const tab = await open(runs, earned);
  expect(tab.saved.kind).toBe('resumable');
  const cards: { name: string; lines: string[] }[] = [];
  let read: (() => void) | undefined;
  tab.g.hud = new Proxy(tab.g.hud, { get: (o, k) => (k === 'presenceCard' ? (name: string, lines: string[], _p: unknown, _k: unknown, onRead?: () => void) => { cards.push({ name, lines }); read = onRead; } : o[k]) });
  expect(await resumeSaved(tab.saved.snapshot, { game: tab.g, autosave: tab.autosave, origin: 'continue', runUnderWay: false })).toEqual({ ok: true });
  await tab.autosave.flush();
  return { ...tab, runs, cards, readCard: () => read?.() };
}

async function wake(raw: Any, earned: readonly string[] = []) {
  const runs = new MemoryRunStore();
  await runs.write(await stored(raw));
  return resume(runs, earned);
}

function expectAtTree(g: Any) {
  const b = g.player.body, away = Math.hypot(b.x - 0.5 - g.tree.cx, b.z - 0.5 - g.tree.cz);
  expect(g.realm).toBe('dungeon');
  expect(b.y).toBe(SURFACE_Y + 1);
  expect(away).toBeGreaterThan(TREE_STORIES[0].r + 5);
  expect(away).toBeLessThan(TREE_STORIES[0].r + 35);
}

function settle(g: Any) {
  g.welcomeBack('play');
  for (let i = 0; i < 600 && calmRefusal(g.calmView()) !== null; i++) g.step();
  expect(calmRefusal(g.calmView())).toBeNull();
}

describe('the generation that wakes at the tree (#1292)', () => {
  it('starts after the one that woke in the clouds', () => {
    expect(wakesAtTree(HOMES_GENERATION)).toBe(false);
    expect(wakesAtTree(TREE_WAKE_GENERATION)).toBe(true);
    expect(wakesAtTree(TREE_WAKE_GENERATION + 1)).toBe(true);
    expect(GEN_VERSION).toBeGreaterThanOrEqual(TREE_WAKE_GENERATION);
  });

  it('chooses another side when one is blocked, and none when all are', () => {
    const tree = { cx: 0, cz: 0, base: 10 };
    const firm = (_x: number, y: number) => y < 10;
    const first = treeWakeView(tree, { firm, open: (_x, y) => y >= 10 })!;
    const second = treeWakeView(tree, { firm, open: (x, y) => y >= 10 && x < 20 })!;
    expect(first.at[0]).toBeGreaterThan(TREE_STORIES[0].r);
    expect(second.at).not.toEqual(first.at);
    expect(second.at[0]).toBe(0);
    expect(treeWakeView(tree, { firm: () => false, open: () => true })).toBeNull();
    expect(treeWakeView(tree, { firm, open: () => false })).toBeNull();
  });
});

describe('waking at the foot of the giant tree in a whole Game (#1292)', () => {
  it.each(OLD_RUNS.filter(n => /^g(46-first|46-fresh|50-deep|57-deep|64-deep|65-fresh|65-deep|66-fresh|66-deep|67-fresh|67-deep)$/.test(n)))('%s wakes on the grass with its own things', T, async name => {
    const raw = await oldRun(name), { g, runs, cards } = await wake(raw);
    expectAtTree(g);
    expect(g.runId).toBe(raw.header.runId);
    expect(g.seed).toBe(raw.inputs.seed);
    expect(g.maxDepth).toBe(raw.rooms.maxDepth);
    for (const i of raw.practices.items) expect(g.inventory.has(idOf(i))).toBe(true);
    expect(g.player.keys).toBe(raw.player.keys);
    expect(g.player.bombs).toBe(raw.player.bombs);
    expect(g.player.hp).toBe(raw.player.hp);
    expect(g.player.hand).toHaveLength(raw.player.hand.length);
    expect((await runs.read())!.header.genVersion).toBe(GEN_VERSION);
    expect(g.snapshot(1)).toBeNull();
    settle(g);
    expect(cards).toEqual([{ name: 'wake.tree.name', lines: ['wake.line.world', 'wake.tree.run', 'wake.tree.down'] }]);
    const s = plain(g.snapshot(8000));
    expect(s.wake).toBeUndefined();
    const again = await open(new MemoryRunStore());
    expect(again.g.resume(s)).toEqual({ ok: true });
    expectAtTree(again.g);
  });

  it.each([42, 7, 3, 99, 123456])('seed %i: firm ground, an open view of the door and nothing that harms', T, async seed => {
    const raw = await oldRun(RICH);
    raw.inputs.seed = seed;
    const { g } = await wake(raw), b = g.player.body, hp = g.player.hp;
    const [x, y, z] = [b.x, b.y, b.z].map(Math.floor);
    expect(g.solid(x, y - 1, z)).toBe(true);
    for (let up = 0; up < 3; up++) { expect(g.solid(x, y + up, z)).toBe(false); expect(g.world.elemAt(x, y + up, z)).toBe(0); }
    const inside = Math.hypot(b.x - g.tree.cx, b.z - g.tree.cz) - TREE_STORIES[0].r;
    const ahead = raycastVoxels((cx, cy, cz) => g.solid(cx, cy, cz), b.x, b.y + 1.6, b.z, -Math.sin(g.player.yaw), 0, -Math.cos(g.player.yaw), inside)?.t ?? inside;
    expect(ahead).toBeGreaterThanOrEqual(inside);
    settle(g);
    for (let i = 0; i < 1800; i++) g.step();
    expect(g.player.hp).toBe(hp);
    expect([b.x, b.y, b.z].map(Math.floor)).toEqual([x, y, z]);
  });

  it('has the way down to the Roots open, even when the save never unlocked it', T, async () => {
    const raw = await oldRun(RICH);
    raw.inputs.staircase = false;
    const { g } = await wake(raw);
    expect(g.startInputs.staircase).toBe(true);
    expect(g.meta.staircase).toBe(false);
    const { cx, cz } = HEART_WELL;
    const open = (x: number, z: number) => [1, 2, 3].every(up => !g.solid(x, SURFACE_Y + up, z));
    let mouths = 0;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if ((dx || dz) && open(cx + dx, cz + dz) && !g.solid(cx + dx, SURFACE_Y, cz + dz)) mouths++;
    expect(mouths).toBeGreaterThan(10);
    settle(g);
    const well = [[2, 0], [-2, 0], [0, 2], [0, -2]].find(([dx, dz]) => !g.solid(cx + dx, SURFACE_Y, cz + dz))!;
    g.player.spawnAt(cx + well[0] + 0.5, SURFACE_Y + 1, cz + well[1] + 0.5);
    for (let i = 0; i < 240; i++) g.step();
    expect(g.player.body.y).toBeLessThan(SURFACE_Y - 1);
    expect(g.player.dead).toBe(false);
  });

  it('gives only the arrival at the surface, and keeps what was earned', T, async () => {
    const { g } = await wake(await oldRun(RICH));
    settle(g);
    for (let i = 0; i < 300; i++) g.step();
    expect(g.keeper.unlocked('climb.surface')).toBe(true);
    for (const id of HIGH) expect(g.keeper.unlocked(id), id).toBe(false);
    expect(g.covenant).not.toContain('light');

    const kept = ['climb.crown', 'sky.panda.won', 'journey.cloud'];
    const again = (await wake(await oldRun(RICH), kept)).g;
    settle(again);
    for (const id of kept) expect(again.keeper.unlocked(id), id).toBe(true);
    for (const id of HIGH.filter(q => !kept.includes(q))) expect(again.keeper.unlocked(id), id).toBe(false);
  });

  it('wakes there again until the card is read and until the first save', T, async () => {
    const { runs, g, cards, readCard } = await wake(await oldRun(RICH));
    const again = await resume(runs);
    expect(again.saved.snapshot.wake).toBe('card');
    expectAtTree(again.g);
    expect(again.g.waking).toBe(true);
    g.welcomeBack('play');
    readCard();
    await g.runSave.flush();
    const third = await resume(runs);
    expect(third.saved.snapshot.wake).toBe('quiet');
    expectAtTree(third.g);
    expect(third.g.waking).toBe(false);
    for (let i = 0; i < 600 && !third.autosave.saveNow(third.g); i++) third.g.step();
    await third.autosave.flush();
    const last = await open(runs);
    expect(last.saved.snapshot.wake).toBeUndefined();
    expect(cards).toHaveLength(1);
  });

  it('takes a run of generation 66, saved below or still in the clouds, to the tree', T, async () => {
    const { g } = await wake(await oldRun(RICH));
    settle(g);
    const played = plain(g.snapshot(8000));
    played.header.genVersion = HOMES_GENERATION;
    for (const wakeState of [undefined, 'card', 'quiet']) {
      const next = await wake({ ...plain(played), ...(wakeState ? { wake: wakeState } : {}) });
      expect(next.saved.snapshot.wake).toBe('card');
      expectAtTree(next.g);
      expect(next.g.inventory.items.map((i: Any) => i.def.id)).toEqual(g.inventory.items.map((i: Any) => i.def.id));
      expect(next.g.homeMeetings.snapshot()).toEqual(g.homeMeetings.snapshot());
    }
  });

  it('lays nothing the run already collected, and opens the ways already won', T, async () => {
    const raw = await oldRun(RICH);
    for (const id of ['triple-jump', 'wall-jump', 'freediving', 'journey', 'prescience']) raw.practices.items.push(id);
    raw.practices.pools.taken.push('ledge-grab', 'acceptance', 'catharsis');
    raw.things.pickups = raw.things.pickups.filter((q: Any) => q.item !== 'ledge-grab');
    raw.story.flags.journeyTaken = true;
    const { g } = await wake(raw);
    const gone = new Set<string>([...raw.practices.pools.taken, ...raw.practices.items.map(idOf).filter((id: string) => !isStackable(ITEM_BY_ID.get(id)!))]);
    const laid = [...g.pickups.list].filter((q: Any) => !q.taken && q.item).map((q: Any) => q.item.id);
    expect(laid.length).toBeGreaterThan(3);
    expect(laid.filter((id: string) => gone.has(id))).toEqual([]);
    const won = raw.rooms.bosses.filter((q: Any) => q.defeated);
    expect(won.length).toBeGreaterThan(0);
    for (const b of won) {
      const f = g.floors.get(b.floor), arena = f.rooms.find((r: Any) => r.type === 'boss');
      expect(g.bossRooms.get(b.floor)).toMatchObject({ defeated: true, rewarded: true, open: true });
      expect(g.pickups.list.some((q: Any) => q.type === 'item' && !q.taken && q.room === arena.id)).toBe(false);
      if (f.hole) expect(g.dw.get(f.hole.x + 1, f.hole.yTop, f.hole.z + 1)).toBe(0);
    }
  });

  it('keeps the Ego within reach of a run saved in its cave', T, async () => {
    const raw = await oldRun(RICH);
    raw.rooms.maxDepth = raw.rooms.depth = LAST_FLOOR;
    raw.rooms.bosses = Array.from({ length: LAST_FLOOR }, (_, i) => ({ floor: i + 1, spawned: true, defeated: true, open: true, asked: false, warned: false, rewarded: true, allyThisRun: true }));
    raw.ego = { version: 1, phase: 'sun' };
    const { g } = await wake(raw);
    expect(g.egoPhase).toBeNull();
    expect(g.egoGateReady).toBe(true);
    settle(g);
    const arena = g.floors.get(LAST_FLOOR).rooms.find((r: Any) => r.type === 'boss');
    g.player.spawnAt(arena.x0 + 2, arena.y0, arena.z0 + 2);
    g.falling = false;
    g.trackPlace(1 / 60);
    expect(g.egoQueued).toBe(true);
  });

  it('gives the run the ten homes, the open hole of the Roots and the rules of a run begun today', T, async () => {
    const { g } = await wake(await oldRun(RICH));
    settle(g);
    expect(g.homes()).toHaveLength(10);
    const h = g.floors.get(0).hole;
    for (let y = h.yBottom; y <= h.yTop; y++) for (let x = 0; x < h.size; x++) for (let z = 0; z < h.size; z++) expect(g.world.get(h.x + x, y, h.z + z)).toBe(0);
    expect(g.startInputs).toMatchObject(NEW_RUN_RULES);
  });

  it('takes an older run from a file to the tree', T, async () => {
    const { g } = await open(new MemoryRunStore());
    expect(g.resume(runFromPart(await oldRunPart(RICH))!)).toEqual({ ok: true });
    expectAtTree(g);
  });

  it('leaves the old bytes as they were when there is no safe ground', T, async () => {
    const runs = new MemoryRunStore(), before = await stored(await oldRun(RICH));
    await runs.write(before);
    const { g, autosave, saved } = await open(runs);
    g.wakeAtTree = () => { throw new Error('blocked'); };
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await resumeSaved(saved.snapshot, { game: g, autosave, origin: 'continue', runUnderWay: false })).ok).toBe(false);
    quiet.mockRestore();
    await autosave.flush();
    expect(await runs.read()).toEqual(before);
  });
});
