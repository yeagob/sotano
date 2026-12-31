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
vi.mock('../src/core/seed', async (orig) => ({
  ...(await orig<typeof import('../src/core/seed')>()),
  GEN_VERSION: 66,
  canReplayGeneration: (saved: number, build = 66) => saved === build,
  sharedGeneration: () => 66,
}));

import { ITEM_BY_ID } from '../src/content/items';
import { MAT } from '../src/content/materials';
import { GEN_VERSION, HOMES_GENERATION } from '../src/core/seed';
import { resumeSaved } from '../src/game/save-flow';
import { defaultMeta, loadMeta } from '../src/game/meta';
import { isStackable } from '../src/items/types';
import { calmRefusal } from '../src/save/run-calm';
import { RUN_FATES } from '../src/save/run-fates';
import { RunAutosave } from '../src/save/run-autosave';
import { packVoxels } from '../src/save/run-snapshot';
import { MemoryRunStore } from '../src/save/run-store';
import { raycastVoxels } from '../src/physics/raycast';
import { CLOUD_ORDER } from '../src/sky/floors/cloud-sanctuaries';
import { LAST_FLOOR } from '../src/world/floor';
import { NEW_RUN_RULES } from '../src/world/new-run-rules';
import { OLD_RUNS, oldRun, stored } from './helpers/old-runs';

type Any = any;
const T = { timeout: 240000 };
const RICH = OLD_RUNS.filter(n => n.endsWith('-deep')).at(-1)!;
const idOf = (i: Any): string => (typeof i === 'string' ? i : i.id);

async function open(runs: MemoryRunStore) {
  const { Game } = await import('../src/game/game');
  const text = JSON.stringify(defaultMeta()), store = { read: () => text, write: () => undefined };
  const g = new Game({} as HTMLCanvasElement, undefined, { meta: loadMeta(store as Any), store } as Any) as Any;
  const autosave = new RunAutosave(runs, () => 7000), saved = await autosave.open() as Any;
  g.attachRunSave(autosave);
  return { g, autosave, saved };
}

async function wake(raw: Any) {
  const runs = new MemoryRunStore();
  await runs.write(await stored(raw));
  const tab = await open(runs);
  expect(tab.saved.kind).toBe('resumable');
  const cards: string[] = [];
  let read: (() => void) | undefined;
  tab.g.hud = new Proxy(tab.g.hud, { get: (o, k) => (k === 'presenceCard' ? (name: string, _l: unknown, _p: unknown, _k: unknown, onRead?: () => void) => { cards.push(name); read = onRead; } : o[k]) });
  expect(await resumeSaved(tab.saved.snapshot, { game: tab.g, autosave: tab.autosave, origin: 'continue', runUnderWay: false })).toEqual({ ok: true });
  await tab.autosave.flush();
  return { ...tab, runs, cards, readCard: () => read?.() };
}

function goDown(g: Any): string | null {
  g.player.body.y = 2;
  for (let i = 0; i < 6000 && (g.realm !== 'dungeon' || calmRefusal(g.calmView()) !== null); i++) {
    g.gate.update(1 / 60);
    if (!g.gate.busy) { if (g.realm === 'sky') g.skyGate(); else g.step(); }
  }
  return calmRefusal(g.calmView());
}

describe('waking in the clouds in a whole Game (#1283)', () => {
  it('stays on the generation that woke in the clouds', () => {
    expect(GEN_VERSION).toBe(HOMES_GENERATION);
    expect(OLD_RUNS.some(n => n.startsWith('g66-'))).toBe(false);
  });

  it.each(OLD_RUNS.filter(n => /^g(46-first|46-fresh|50-deep|57-deep|62-deep|64-deep|65-deep)$/.test(n)))('%s opens in the sky with its own things and goes down to a new world', T, async name => {
    const raw = await oldRun(name), { g, runs, cards } = await wake(raw);
    expect(g.realm).toBe('sky');
    expect(g.runId).toBe(raw.header.runId);
    expect(g.seed).toBe(raw.inputs.seed);
    expect(g.maxDepth).toBe(raw.rooms.maxDepth);
    expect(g.player.body.y).toBeGreaterThan(20);
    expect(g.snapshot(1)).toBeNull();
    for (const i of raw.practices.items) expect(g.inventory.has(idOf(i))).toBe(true);
    expect(g.player.keys).toBe(raw.player.keys);
    expect(g.player.hand).toHaveLength(raw.player.hand.length);
    expect((await runs.read())!.header.genVersion).toBe(GEN_VERSION);
    g.gate.cancel();
    g.welcomeBack('play');
    expect(cards).toEqual(['wake.name']);

    expect(goDown(g)).toBeNull();
    const s = g.snapshot(8000);
    expect(s).not.toBeNull();
    expect(s.wake).toBeUndefined();
    expect(s.header.runId).toBe(raw.header.runId);
    for (const [section, fields] of Object.entries(RUN_FATES)) {
      if (['story', 'random'].includes(section)) continue;
      for (const field of Object.keys(s[section])) expect(fields, `${section}.${field}`).toHaveProperty(field);
    }
    expect(s.inputs.staircase).toBe(true);
    expect(g.meta.staircase).toBe(false);
    const fresh = await open(runs);
    expect(fresh.g.resume(JSON.parse(JSON.stringify(s)))).toEqual({ ok: true });
    expect(fresh.g.realm).toBe('dungeon');
  });

  it.each([0, 1, 2, 3, 4, 5].flatMap(won => [42, 7, 3].map(seed => [won, seed])))('after %i clouds won (seed %i), wakes facing the guardian over open cloud, left in peace until it moves', T, async (won, seed) => {
    const raw = await oldRun(RICH.replace('deep', 'fresh'));
    raw.inputs.seed = seed;
    raw.story.lists.cloudWins = CLOUD_ORDER.slice(0, won);
    raw.story.lists.cloudGifts = [];
    const { g } = await wake(raw), b = g.player.body, at = [b.x, b.y, b.z];
    g.gate.cancel();
    expect(g.solid(Math.floor(b.x), Math.floor(b.y) - 1, Math.floor(b.z))).toBe(true);
    for (const h of [0, 1]) expect(g.solid(Math.floor(b.x), Math.floor(b.y) + h, Math.floor(b.z))).toBe(false);
    const look = (turn: number, height: number) => raycastVoxels((x, y, z) => g.solid(x, y, z), b.x, b.y + height, b.z, -Math.sin(g.player.yaw + turn), 0, -Math.cos(g.player.yaw + turn), 40)?.t ?? 40;
    for (let i = -9; i <= 9; i++) for (const height of [0.6, 1.6]) expect(look(i * Math.PI / 18, height)).toBeGreaterThan(5);
    g.step();
    const seen = g.skyRealm().creatures.all().find((c: Any) => c.role === 'deity' && !c.parked).body;
    const to = [seen.x - b.x, seen.y + seen.h / 2 - b.y - 1.6, seen.z - b.z], far = Math.hypot(...to);
    expect(far).toBeGreaterThan(12);
    expect(raycastVoxels((x, y, z) => g.solid(x, y, z), b.x, b.y + 1.6, b.z, to[0], to[1], to[2], far)?.t ?? far).toBeGreaterThan(far - 4);
    const deity = g.skyRealm().creatures.all().find((c: Any) => c.role === 'deity' && !c.parked && c.side === 'wild');
    for (let i = 0; i < 1800; i++) g.step();
    expect([b.x, b.y, b.z].map(n => Math.round(n * 2) / 2)).toEqual(at.map(n => Math.round(n * 2) / 2));
    expect(g.player.hp).toBe(raw.player.hp);
    expect(g.skyRealm().creatures.all().filter((c: Any) => c.role === 'minion')).toHaveLength(0);
    if (deity) expect(deity.t).toBeLessThan(1);
  });

  it('continues twice from the clouds, and shows the card again only when it was not read', T, async () => {
    const { runs, g, cards, readCard } = await wake(await oldRun(RICH));
    const again = await open(runs);
    expect(again.saved.snapshot.wake).toBe('card');
    expect(again.g.resume(again.saved.snapshot)).toEqual({ ok: true });
    expect(again.g.realm).toBe('sky');
    expect(again.g.waking).toBe(true);
    g.gate.cancel();
    g.welcomeBack('play');
    readCard();
    await g.runSave.flush();
    const third = await open(runs);
    expect(third.saved.snapshot.wake).toBe('quiet');
    expect(third.g.resume(third.saved.snapshot)).toEqual({ ok: true });
    expect(third.g.realm).toBe('sky');
    expect(third.g.waking).toBe(false);
    expect(cards).toHaveLength(1);
  });

  it('lays nothing the run already collected, and opens the ways already won', T, async () => {
    const raw = await oldRun(RICH);
    for (const id of ['triple-jump', 'wall-jump', 'freediving', 'journey', 'prescience']) raw.practices.items.push(id);
    raw.practices.pools.taken.push('ledge-grab', 'acceptance', 'catharsis');
    raw.things.pickups = raw.things.pickups.filter((q: Any) => q.item !== 'ledge-grab');
    raw.story.flags.journeyTaken = true;
    const { g } = await wake(raw);
    const gone = new Set<string>([...raw.practices.pools.taken, ...raw.practices.items.map(idOf).filter((id: string) => !isStackable(ITEM_BY_ID.get(id)!))]);
    const laid = [...g.stash.pickups.list].filter((q: Any) => !q.taken && q.item).map((q: Any) => q.item.id);
    expect(laid.length).toBeGreaterThan(3);
    expect(laid.filter((id: string) => gone.has(id))).toEqual([]);
    for (const b of raw.rooms.bosses.filter((q: Any) => q.defeated)) {
      const f = g.floors.get(b.floor), arena = f.rooms.find((r: Any) => r.type === 'boss');
      expect(g.bossRooms.get(b.floor)).toMatchObject({ defeated: true, rewarded: true, open: true });
      expect(g.stash.pickups.list.some((q: Any) => q.type === 'item' && !q.taken && q.room === arena.id)).toBe(false);
      if (f.hole) expect(g.dw.get(f.hole.x + 1, f.hole.yTop, f.hole.z + 1)).toBe(0);
    }
    const left = raw.story.lists.codex.find((id: string) => !raw.projections.list.some((e: Any) => e.def === id));
    expect(g.stash.enemies.list.some((e: Any) => e.def === left && e.alive && !e.tags.has('resident'))).toBe(false);
  });

  it('keeps the Ego within reach of a run saved in its cave', T, async () => {
    const raw = await oldRun(RICH);
    raw.rooms.maxDepth = raw.rooms.depth = LAST_FLOOR;
    raw.rooms.bosses = Array.from({ length: LAST_FLOOR }, (_, i) => ({ floor: i + 1, spawned: true, defeated: true, open: true, asked: false, warned: false, rewarded: true, allyThisRun: true }));
    raw.ego = { version: 1, phase: 'sun' };
    const { g } = await wake(raw);
    expect(g.egoPhase).toBeNull();
    expect(g.egoGateReady).toBe(true);
    expect(goDown(g)).toBeNull();
    const arena = g.floors.get(LAST_FLOOR).rooms.find((r: Any) => r.type === 'boss');
    g.player.spawnAt(arena.x0 + 2, arena.y0, arena.z0 + 2);
    g.falling = false;
    g.trackPlace(1 / 60);
    expect(g.egoQueued).toBe(true);
  });

  it('gives an older run the ten homes, their beings, the guides with their arrow and the fire that cooks', T, async () => {
    const { g, runs } = await wake(await oldRun(RICH));
    expect(goDown(g)).toBeNull();
    expect(g.homes()).toHaveLength(10);
    expect(g.homeMeetings.snapshot()).toBeNull();
    const [fire] = g.homeStations(), key = g.stationKey(fire.x, g.dw.terrain.surfaceY + fire.d, fire.z), at = { ...g.player.body };
    expect(g.kitchens.get(key)).toEqual({ cooks: 3 });
    for (const home of g.homes()) {
      if (home.id === 'gardener' && !g.tree.isGrown(1)) g.growStory(1);
      Object.assign(g.player.body, { x: home.at.x + 12.5, y: home.at.y, z: home.at.z + 0.5 });
      g.homeResidents.update(1, g.player.body);
      expect(g.homeResidents.living.some((e: Any) => e.def === home.id && e.alive), home.id).toBe(true);
    }
    const child = g.homes().find((h: Any) => h.id === 'child');
    Object.assign(g.player.body, { x: child.at.x + 0.5, y: child.at.y, z: child.at.z + 0.5 });
    g.updateEntered();
    g.homeMeetings.met.add('child');
    expect(g.revealWay(child.at, 'child')).toBeTruthy();
    expect(g.wayCompass()?.id).toBe(g.homeMeetings.ways[0]);
    g.kitchens.get(key).cooks = 1;
    g.homeResidents.clear();
    Object.assign(g.player.body, at);
    for (let i = 0; i < 600 && calmRefusal(g.calmView()) !== null; i++) g.step();
    const s = g.snapshot(8000), fresh = await open(runs);
    expect(fresh.g.resume(JSON.parse(JSON.stringify(s)))).toEqual({ ok: true });
    expect(fresh.g.homeMeetings.snapshot()).toEqual(g.homeMeetings.snapshot());
    expect(fresh.g.kitchens.get(key)).toEqual({ cooks: 1 });
  });

  it('keeps what a run did at the homes, and rebuilds the place around it', T, async () => {
    const raw = await oldRun(RICH);
    const mine = { met: ['gardener', 'child', 'boundary'], done: ['boundary'], garden: [MAT.leaves], blocks: 1, entered: ['port'], ways: ['ice', 'mountain'] };
    raw.extra.homeMeetings = structuredClone(mine);
    const { g } = await wake(raw);
    raw.things.kitchens.push({ at: g.stationKey(g.homeStations()[0].x, g.dw.terrain.surfaceY + g.homeStations()[0].d, g.homeStations()[0].z), cooks: 0 });
    const again = (await wake(raw)).g;
    expect(goDown(again)).toBeNull();
    expect(again.homeMeetings.snapshot()).toMatchObject(mine);
    expect(again.wayCompass() === null || mine.ways.includes(again.wayCompass().id)).toBe(true);
    for (const c of again.homes().find((h: Any) => h.id === 'boundary').door) expect(again.dw.get(c.x, c.y, c.z)).toBe(0);
    const [fire] = again.homeStations();
    expect(again.kitchens.get(again.stationKey(fire.x, again.dw.terrain.surfaceY + fire.d, fire.z))).toEqual({ cooks: 3 });
  });

  it('a run that cannot be rebuilt leaves the old bytes as they were', T, async () => {
    const runs = new MemoryRunStore(), before = await stored(await oldRun(RICH));
    await runs.write(before);
    const { g, autosave, saved } = await open(runs);
    g.restoreStory = () => { throw new Error('broken'); };
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await resumeSaved(saved.snapshot, { game: g, autosave, origin: 'continue', runUnderWay: false })).ok).toBe(false);
    quiet.mockRestore();
    expect(autosave.saveNow({ snapshot: () => saved.snapshot })).toBe(false);
    await autosave.flush();
    expect(await runs.read()).toEqual(before);
  });

  it('follows the rules of a run begun today', T, async () => {
    const { g } = await open(new MemoryRunStore());
    const { seed: _s, mastery: _m, difficulty: _d, rootsPage: _r, echoFloor: _e, echoKept: _k, staircase: _c, lucidUnlocked: _l, rootsOnboarding, ...rules } = { seed: 0, ...g.startInputs };
    expect(rules).toEqual(NEW_RUN_RULES);
    expect(rootsOnboarding).toBe(true);
  });

  it('a run that already woke in the clouds without the way down gets it too', T, async () => {
    const { runs } = await wake(await oldRun(RICH)), { g, saved: kept } = await open(runs), saved = JSON.parse(JSON.stringify(kept.snapshot));
    expect(saved.wake).toBeDefined();
    saved.inputs.staircase = false;
    expect(g.resume(saved)).toEqual({ ok: true });
    expect(g.startInputs.staircase).toBe(true);
    expect(g.meta.staircase).toBe(false);
  });
});

describe('the Roots threshold keeps the legacy free opening but gates new runs (#1380)', () => {
  const shaft = (g: Any) => {
    const h = g.floors.get(0).hole, cells: number[] = [];
    for (let y = h.yBottom; y <= h.yTop; y++) for (let x = 0; x < h.size; x++) for (let z = 0; z < h.size; z++) cells.push(g.world.get(h.x + x, y, h.z + z));
    return cells;
  };

  it('keeps new runs sealed and resumes a legacy run with its original free shaft', T, async () => {
    const { g } = await open(new MemoryRunStore());
    expect(g.startInputs.rootsOnboarding).toBe(true);
    expect(shaft(g).some(m => m !== 0)).toBe(true);
    const { runs } = await wake(await oldRun(RICH)), base = await open(runs);
    expect(base.g.resume(JSON.parse(JSON.stringify(base.saved.snapshot)))).toEqual({ ok: true });
    base.g.gate.cancel();
    expect(goDown(base.g)).toBeNull();
    const s = JSON.parse(JSON.stringify(base.g.snapshot(9000)));
    const w = base.g.world, h = base.g.floors.get(0).hole, inShaft = new Set<number>();
    for (let y = h.yBottom; y <= h.yTop; y++) for (let x = 0; x < h.size; x++) for (let z = 0; z < h.size; z++) inShaft.add(w.idx(h.x + x, y, h.z + z));
    s.world.voxels = JSON.parse(JSON.stringify(packVoxels(w.loggedCells().filter(([i]: [number, number]) => !inShaft.has(i)))));
    s.rooms.bosses = s.rooms.bosses.map((b: Any) => (b.floor === 0 ? { ...b, open: false } : b));
    const again = await open(new MemoryRunStore());
    expect(again.g.resume(s)).toEqual({ ok: true });
    expect(again.g.startInputs.rootsOnboarding).toBeUndefined();
    expect(shaft(again.g).every(m => m === 0)).toBe(true);
    for (const st of again.g.bossRooms.entries()) if (st[0] === 0) expect(st[1].open).toBe(true);
  });
});
