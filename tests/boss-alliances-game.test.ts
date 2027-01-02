// Boss alliances in a whole Game (issue #537; docs/design/built/bosses/FIGHT-FLOW.md §7, SAVE.md §1): a boss persuaded with
// positive intentions stays on the player's side in every later run, is met friendly on its floor with no fight and no
// reward, and turns hostile again when the player attacks it (saved at once). A hostile boss beaten in combat pays the
// floor's reward once per run. A real Game, built with the render, WebGL, the DOM, input and audio stubbed as
// save-autosave-game.test.ts does; the save record is an in-memory store.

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
vi.mock('../src/render/atlas', async () => {
  const {CanvasTexture}=await import('three');
  return (await S())({buildAtlas:()=>new CanvasTexture(document.createElement('canvas'))});
});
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
const { ascend, ascendCut } = vi.hoisted(() => ({ ascend: vi.fn(), ascendCut: vi.fn() }));
vi.mock('../src/audio/sfx', async () => (await S())({ sfxWorld: new Proxy({}, { get: (_t, k) => k === 'ascend' ? ascend : k === 'ascendCut' ? ascendCut : () => {} }) }));
vi.mock('../src/audio/music', async () => (await S())());
vi.mock('../src/audio/meditation', async () => (await S())());
vi.mock('../src/audio/meditation-voice', async () => (await S())({ clipUrl: () => '' }));
vi.mock('../src/audio/sky', async () => (await S())());
vi.mock('../src/game/book-download', async () => (await S())());

import { encodeSeed } from '../src/core/seed';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { MemoryRunStore } from '../src/save/run-store';
import { RunAutosave } from '../src/save/run-autosave';
import { calmRefusal } from '../src/save/run-calm';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { bandOf, floorY } from '../src/world/floor';

const T = { timeout: 120000 };
const SEED = encodeSeed(42);

function memoryStore(): MetaStore & { text: string | null; writes: number } {
  const s = { text: JSON.stringify(defaultMeta()) as string | null, writes: 0, read() { return this.text; }, write(t: string) { this.writes++; this.text = t; } };
  return s;
}

/** A Game on SEED with the record in `store`, the run autosave attached, and floor 1 activated. */
async function world(store: MetaStore) {
  const { Game } = await import('../src/game/game');
  const runs = new MemoryRunStore();
  const g = new Game({} as HTMLCanvasElement, SEED, { meta: loadMeta(store), store });
  const autosave = new RunAutosave(runs, () => 7000);
  await autosave.open();
  g.attachRunSave(autosave);
  const live = g as Any;
  live.activate(1);
  const floor = live.floors.get(1);
  const room = floor.rooms.find((r: Any) => r.type === 'boss');
  return { g, live, autosave, runs, floor, room, boss: floor.boss as string };
}

type Any = any; // the tests reach the Game's private parts, as the other game tests do

/** Wakes the boss room and lets its omen breach: the boss is in the room, as a fight begins. */
function summonBoss(live: Any, room: Any) {
  live.player.spawnAt(room.hx + 6.5, room.y0 + 1, room.hz + 3.5);
  live.enterBossRoom(room);
  const st = live.bossRooms.get(1);
  live.updateBossRoom(1, st, 2);
  live.updateOmens(4);
  const e = live.enemies.list.find((x: Any) => x.alive && x.spec.kind === 'boss') as Any;
  // the breach is over: a boss that is still rising takes no hit (its spawn animation ends first)
  if (e) e.spawning = 0;
  return { st, e };
}

/** Walks the room in: the wake passes and the boss is met (friendly) or summoned (hostile). */
function enterRoom(live: Any, room: Any) {
  live.player.spawnAt(room.hx + 6.5, room.y0 + 1, room.hz + 3.5);
  live.enterBossRoom(room);
  const st = live.bossRooms.get(1);
  live.updateBossRoom(1, st, 2);
  live.updateOmens(4);
  const e = live.enemies.list.find((x: Any) => x.alive && x.spec.kind === 'boss') as Any;
  // the breach is over: a boss that is still rising takes no hit (its spawn animation ends first)
  if (e) e.spawning = 0;
  return { st, e };
}

/** One intention of this polarity reaches the enemy, through the Game's own pipeline. */
const shoot = (live: Any, e: Any, polarity: 'positive' | 'negative', damage: number) => live.intentTouch(e.id, damage, 0, 0, 'intent', 'intent', polarity, true);

/** Positive intentions until the boss's bar is full: it turns to the player's side. */
function persuade(live: Any, e: Any) {
  for (let i = 0; i < 2000 && e.faction !== 'self'; i++) shoot(live, e, 'positive', e.maxHp / 4);
  expect(e.faction).toBe('self');
}

/** Negative intentions until the ally turns hostile again (its bar at the middle). */
function turnHostile(live: Any, e: Any) {
  for (let i = 0; i < 2000 && e.faction !== 'projection'; i++) shoot(live, e, 'negative', e.maxHp / 4);
  expect(e.faction).toBe('projection');
}

/** Steps the Game until the frame's calm rule holds (as the save's own rule reads it); returns the reason it is not calm, or null. */
function settle(g: Any, max = 600): string | null {
  for (let i = 0; i < max; i++) {
    const why = calmRefusal(g.calmView());
    if (why === null) return null;
    g.step();
  }
  return calmRefusal(g.calmView());
}

function recordOf(store: MetaStore) {
  return loadMeta(store);
}

describe('The home of an allied boss (#1381)', () => {
  it('unfolds when the boss turns, folds on leaving, unfolds on the way back and folds when it turns hostile', T, async () => {
    const store = memoryStore();
    const { live, room } = await world(store);
    const { e } = summonBoss(live, room);
    const run = async (steps: number) => { for (let i = 0; i < steps; i++) { live.updateAllyHome(0.1); await Promise.resolve(); await Promise.resolve(); } };
    live.room = room.id;
    await run(5);
    expect(live.allyHome).toBeUndefined();
    persuade(live, e);
    await vi.waitFor(async () => { await run(60); expect(live.allyHome.state.share).toBe(1); }, { timeout: 20000 });
    live.room = live.floors.get(1).rooms.find((r: Any) => r.type !== 'boss').id;
    await run(15);
    expect(live.allyHome.state.share).toBe(0);
    live.room = room.id;
    await run(10);
    expect(live.allyHome.state.share).toBeGreaterThan(0.2);
    expect(live.allyHome.state.share).toBeLessThan(0.6);
    await run(30);
    expect(live.allyHome.state.share).toBe(1);
    turnHostile(live, e);
    await run(15);
    expect(live.allyHome.state.share).toBe(0);
  });

  it('turns each lava pool of the room into water as the home reaches it, and leaves it water (#1469)', T, async () => {
    const { live, room } = await world(memoryStore());
    const { e } = summonBoss(live, room);
    const w = live.dw, y = room.y0 - 1;
    const pools = [[room.x0 + 1, room.z0 + 1], [room.x0 + room.w - 2, room.z0 + room.d - 2]];
    for (const [x, z] of pools) { w.set(x, y, z, 0); w.setElem(x, y, z, 2, 8); }
    const kinds = () => pools.map(([x, z]) => w.elemAt(x, y, z) >> 6);
    const run = async (steps: number) => { for (let i = 0; i < steps; i++) { live.updateAllyHome(0.1); await Promise.resolve(); await Promise.resolve(); } };
    live.room = room.id;
    await run(5);
    expect(kinds()).toEqual([2, 2]);
    persuade(live, e);
    Object.assign(e.body, { x: pools[0][0] + 0.5, y: room.y0, z: pools[0][1] + 0.5 });
    const order = new Set<string>();
    await vi.waitFor(async () => { for (let i = 0; i < 60; i++) { await run(1); order.add(kinds().join()); } expect(live.allyHome.state.share).toBe(1); }, { timeout: 20000 });
    expect([...order]).toEqual(['2,2', '1,2', '1,1']);
    turnHostile(live, e);
    await run(15);
    expect(live.allyHome.state.share).toBe(0);
    expect(kinds()).toEqual([1, 1]);
  });
});

describe('Beginning the Ascent (#1136)', () => {
  it('tracks a physical completed ride but not conversion, entering the current, or arriving without riding', T, async () => {
    const store = memoryStore();
    const { live, g, room } = await world(store);
    const { st, e } = summonBoss(live, room);
    const roots = live.floors.get(0);
    const hole = roots.hole;
    expect(hole).toBeTruthy();
    expect(hole.size).toBe(3);
    live.enterBossRoom(roots.rooms.find((r: Any) => r.id === hole.room));
    const practice = live.pickups.list.find((q: Any) => q.room === hole.room && q.type === 'item');
    expect(live.absorbPickup(practice)).toBe(true);
    expect(g.payToll(0, ['bomb:0'])).toBe(true);
    const x = hole.x + hole.size / 2, z = hole.z + hole.size / 2, top = hole.yTop + 1;
    const setBody = (atX: number, y: number, onGround: boolean, vy = 0) => {
      Object.assign(g.player.body, { x: atX, y, z, vy, vx: 0, vz: 0, onGround });
    };
    const ascents = vi.fn();
    live.bus.on('bossCurrentAscent', { priority: 1, source: 'test', fn: ascents });
    expect(st.lift).toBeFalsy();
    // Let the actual player fall from the 3×3 centre to the landing below.
    const hp = g.player.hp;
    setBody(x, top + .01, false);
    for (let i = 0; i < 250 && (!g.player.body.onGround || bandOf(g.player.body.y) !== 1); i++) g.step();
    expect(bandOf(g.player.body.y)).toBe(1);
    expect(g.player.body.onGround).toBe(true);
    expect(g.player.hp).toBe(hp);
    expect(g.player.body.y).toBeCloseTo(floorY(1), 1);
    persuade(live, e);
    expect(st.lift).toBe(true);
    expect(recordOf(store).achievements['climb.boss-current']).toBeUndefined();
    setBody(x + hole.size + 1, top, false);
    live.noteBossCurrentArrival(top - .1);
    expect(ascents).not.toHaveBeenCalled();

    expect(ascend).not.toHaveBeenCalled();
    const bottom = floorY(1);
    setBody(x, bottom, true);
    live.liftWind();
    live.liftWind();
    expect(ascend).toHaveBeenCalledTimes(1);
    expect(ascendCut).not.toHaveBeenCalled();
    expect(live.ridingLift).toBe(1);
    expect(g.player.body.vy).toBe(7);
    expect(recordOf(store).achievements['climb.boss-current']).toBeUndefined();
    setBody(x + hole.size + 1, bottom + 1, false);
    live.liftWind();
    expect(live.ridingLift).toBeNull();
    expect(ascendCut).toHaveBeenCalledTimes(1);
    expect(ascents).not.toHaveBeenCalled();

    // Enter the real dug shaft from its foot. No direct teleport to the upper landing for the positive case.
    setBody(x, bottom, true);
    let rideSteps = 0;
    for (; rideSteps < 250 && g.player.body.y < top; rideSteps++) g.step();
    expect(rideSteps / 60).toBeGreaterThan(2.1);
    expect(rideSteps / 60).toBeLessThan(2.5);
    expect(bandOf(g.player.body.y)).toBe(0);
    expect(g.player.body.y).toBeGreaterThanOrEqual(top);
    expect(ascents).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ from: 1, to: 0 }));
    const earned = recordOf(store).achievements['climb.boss-current'];
    expect(earned).toBeGreaterThan(0);
    expect(recordOf(store).achievements['climb.surface']).toBeUndefined();
    g.step();
    expect(ascend).toHaveBeenCalledTimes(2);
    expect(ascendCut).toHaveBeenCalledTimes(1);
    expect(ascents).toHaveBeenCalledTimes(1);
    expect(recordOf(store).achievements['climb.boss-current']).toBe(earned);
  });
});

describe('a persuaded boss stays on the player\'s side (issue #537)', () => {
  it('persuasion is saved at once, and a new run meets the boss friendly: no omen, no fight, no reward', T, async () => {
    const store = memoryStore();
    const first = await world(store);
    expect(first.room).toBeDefined();
    const overcome = vi.fn();
    first.live.bus.on('bossOvercome', { priority: 0, source: 'test', fn: overcome });
    const { st, e } = summonBoss(first.live, first.room);
    expect(e).toBeDefined();
    expect(e.faction).toBe('projection');
    persuade(first.live, e);
    // saved the moment it happened, before anything else
    expect(recordOf(store).bosses?.[first.boss]).toMatchObject({ allied: true });
    expect(overcome).toHaveBeenCalledTimes(1);
    expect(overcome).toHaveBeenCalledWith(expect.objectContaining({ boss: first.boss, how: 'converted' }));
    expect(st.defeated).toBe(true);
    expect(st.rewarded).toBe(true);

    // a new run from the same store, same seed: the same boss on the same floor
    const second = await world(store);
    expect(second.boss).toBe(first.boss);
    const overcome2 = vi.fn();
    second.live.bus.on('bossOvercome', { priority: 0, source: 'test', fn: overcome2 });
    const reveal = vi.spyOn(second.live, 'revealBossItem');
    const met = enterRoom(second.live, second.room);
    expect(met.e).toBeDefined();
    expect(met.e.faction).toBe('self');
    expect(met.e.hp).toBe(met.e.maxHp / 2);
    expect(met.st.spawned).toBe(true);
    expect(met.st.defeated).toBe(true);
    expect(met.st.rewarded).toBe(false);
    expect(overcome2).not.toHaveBeenCalled();
    expect(reveal).not.toHaveBeenCalled();
    // the room is not sealed: the player walks on
    expect(second.live.roomState.get(second.room.id)?.cleared).toBe(true);
    expect(second.live.doors.list.filter((d: Any) => d.rooms.includes(second.room.id)).every((d: Any) => !d.sealed)).toBe(true);
  });

  it('a boss attacked as an ally turns hostile at once, saved; a later visit after a reload is hostile again', T, async () => {
    const store = memoryStore();
    const first = await world(store);
    const { e } = summonBoss(first.live, first.room);
    persuade(first.live, e);

    const second = await world(store);
    const met = enterRoom(second.live, second.room);
    expect(met.e.faction).toBe('self');
    turnHostile(second.live, met.e);
    // the save says so before the fight goes on or the player leaves
    expect(recordOf(store).bosses?.[second.boss]).toMatchObject({ allied: false });
    expect(met.st.defeated).toBe(false);
    expect(met.st.spawned).toBe(true);
    expect(second.live.roomState.get(second.room.id)?.cleared).toBe(false);

    // the player leaves without killing it, and the tab is reloaded: the boss is hostile on its floor
    const third = await world(store);
    const again = enterRoom(third.live, third.room);
    expect(again.e).toBeDefined();
    expect(again.e.faction).toBe('projection');
    expect(again.st.defeated).toBe(false);
    expect(third.live.omens.length + third.live.enemies.list.filter((x: Any) => x.spec.kind === 'boss').length).toBeGreaterThan(0);
  });

  it('a hostile boss beaten in combat pays the floor\'s reward, and a boss persuaded again becomes an ally again', T, async () => {
    const store = memoryStore();
    const first = await world(store);
    const { e } = summonBoss(first.live, first.room);
    persuade(first.live, e);

    const second = await world(store);
    const met = enterRoom(second.live, second.room);
    turnHostile(second.live, met.e);
    const overcome = vi.fn();
    second.live.bus.on('bossOvercome', { priority: 0, source: 'test', fn: overcome });
    const reveal = vi.spyOn(second.live, 'revealBossItem');
    // the boss is beaten in combat: its bar runs out
    for (let i = 0; i < 2000 && met.e.alive; i++) shoot(second.live, met.e, 'negative', met.e.maxHp);
    expect(met.e.alive).toBe(false);
    expect(overcome).toHaveBeenCalledTimes(1);
    expect(overcome).toHaveBeenCalledWith(expect.objectContaining({ boss: second.boss, how: 'destroyed' }));
    expect(reveal).toHaveBeenCalledTimes(1);
    expect(met.st.rewarded).toBe(true);
    expect(met.st.defeated).toBe(true);
    // a beaten boss is not an ally: the save keeps it hostile
    expect(recordOf(store).bosses?.[second.boss]).toMatchObject({ allied: false });
  });

  it('within one run, a boss persuaded, turned hostile and persuaded again pays its reward once', T, async () => {
    const store = memoryStore();
    const { live, room, boss } = await world(store);
    const overcome = vi.fn();
    live.bus.on('bossOvercome', { priority: 0, source: 'test', fn: overcome });
    const { e } = summonBoss(live, room);
    persuade(live, e);
    expect(overcome).toHaveBeenCalledTimes(1);
    turnHostile(live, e);
    expect(recordOf(store).bosses?.[boss]).toMatchObject({ allied: false });
    persuade(live, e);
    expect(overcome).toHaveBeenCalledTimes(1);
    expect(recordOf(store).bosses?.[boss]).toMatchObject({ allied: true });
  });

  it('a save the Continue restores from before the boss was turned back is reconciled: the boss is hostile', T, async () => {
    const store = memoryStore();
    const first = await world(store);
    const { e } = summonBoss(first.live, first.room);
    persuade(first.live, e);
    // the run is saved while the boss is still on the player's side (a calm moment)
    const second = await world(store);
    enterRoom(second.live, second.room);
    // the save is taken at a calm moment (the frame's own rule): the player is not in a fight, a window or the air
    expect(settle(second.g)).toBeNull();
    const calm = second.g.snapshot(7000);
    expect(calm).not.toBeNull();
    // then the player turns the boss hostile and the tab is closed before any later calm moment
    const turned = enterRoom(second.live, second.room);
    turnHostile(second.live, turned.e);
    expect(recordOf(store).bosses?.[second.boss]).toMatchObject({ allied: false });

    const third = await world(store);
    expect(third.g.resume(calm!)).toEqual({ ok: true });
    const boss = third.live.enemies.list.find((x: Any) => x.alive && x.spec.kind === 'boss');
    expect(boss).toBeDefined();
    expect(boss.faction).toBe('projection');
    const st = third.live.bossRooms.get(1);
    expect(st.defeated).toBe(false);
    expect(st.spawned).toBe(true);
  });

  it('two bosses are kept on their own: the one persuaded is allied, the other floor\'s boss is not', T, async () => {
    const store = memoryStore();
    const first = await world(store);
    const { e } = summonBoss(first.live, first.room);
    persuade(first.live, e);
    const other = first.live;
    other.carve(2);
    const floor2 = other.floors.get(2);
    expect(floor2?.boss).toBeTruthy();
    expect(floor2.boss).not.toBe(first.boss);
    expect(recordOf(store).bosses).toEqual({ [first.boss]: { allied: true, at: expect.any(Number) } });
    const second = await world(store);
    expect(second.live.keeper.bossAllied(first.boss)).toBe(true);
    expect(second.live.keeper.bossAllied(floor2.boss)).toBe(false);
  });
});


describe('the same-run gate to the isolated tenth floor', () => {
  it('does not count a boss inherited from an earlier run until reaffirmed with positive intentions', T, async () => {
    const store = memoryStore();
    const first = await world(store);
    const initial = summonBoss(first.live, first.room);
    first.live.room = first.room.id;
    persuade(first.live, initial.e);
    expect(initial.st.allyThisRun).toBe(true);
    const second = await world(store);
    const event = vi.fn();
    second.live.bus.on('bossOvercome', { priority: 0, source: 'gate-test', fn: event });
    const ally = enterRoom(second.live, second.room);
    second.live.room = second.room.id;
    expect(ally.e.faction).toBe('self');
    expect(ally.st.allyThisRun).toBeUndefined();
    expect(second.live.egoGateReady).toBe(false);
    for (let i = 0; i < 10 && !ally.st.allyThisRun; i++) shoot(second.live, ally.e, 'positive', ally.e.maxHp / 4);
    expect(ally.st.allyThisRun).toBe(true);
    expect(ally.e.hp).toBe(ally.e.maxHp);
    expect(ally.e.scale).toBe(1);
    expect(event).not.toHaveBeenCalled();
    turnHostile(second.live, ally.e);
    expect(ally.st.allyThisRun).toBe(false);
    expect(second.live.egoGateReady).toBe(false);
  });

  it('requires all nine floor slots, an actual Shadow and an authentic non-debug run; reopening clears the gate', T, async () => {
    const store = memoryStore();
    const { live } = await world(store);
    const saved = vi.fn(), opened = vi.fn();
    live.runSave = { request: saved };
    live.bus.on('egoGateOpened', { priority: 0, source: 'gate-test', fn: opened });
    for (let floor = 1; floor <= 9; floor++) {
      live.bossRooms.set(floor, { room: floor * 100, defeated: true, allyThisRun: false });
      live.floors.set(floor, { boss: floor === 9 ? 'shadow' : 'resistance' });
    }
    live.creditBossAlly(9); // Shadow before the earlier allies does not qualify.
    expect(live.bossRooms.get(9).allyThisRun).toBe(false);
    for (let floor = 1; floor <= 8; floor++) live.creditBossAlly(floor);
    expect(live.egoGateReady).toBe(false);
    expect(opened).not.toHaveBeenCalled();
    live.keeper.debugRun = true;
    live.creditBossAlly(9);
    expect(live.egoGateReady).toBe(false);
    expect(live.bossRooms.get(9).allyThisRun).toBe(false);
    live.keeper.debugRun = false;
    live.creditBossAlly(9);
    expect(live.egoGateReady).toBe(true);
    expect(opened).toHaveBeenCalledTimes(1);
    expect(recordOf(store).achievements['ego.forgiven']).toBeTypeOf('number');
    live.creditBossAlly(9);
    expect(opened).toHaveBeenCalledTimes(1);
    live.bossRooms.get(4).allyThisRun = false;
    expect(live.egoGateReady).toBe(false);
    expect(saved).toHaveBeenCalled();
  });

  it('persists run-specific alliance through JSON and Continue, while old saves earn nothing', T, async () => {
    const store = memoryStore();
    const first = await world(store);
    const { st, e } = summonBoss(first.live, first.room);
    first.live.room = first.room.id;
    persuade(first.live, e);
    expect(st.allyThisRun).toBe(true);
    expect(settle(first.g)).toBeNull();
    const snap = first.g.snapshot(7000)!;
    const roundtrip = decodeRunSnapshot(encodeRunSnapshot(snap))!;
    expect(roundtrip.rooms.bosses.find(b => b.floor === 1)?.allyThisRun).toBe(true);
    const oversizedBoss = roundtrip.projections.list.find(p => p.def === first.boss && p.room === first.room.id)!;
    expect(oversizedBoss.faction).toBe('self');
    oversizedBoss.scale = 3;
    const resumed = await world(store);
    expect(resumed.g.resume(roundtrip)).toEqual({ ok: true });
    expect(resumed.live.bossRooms.get(1)?.allyThisRun).toBe(true);
    const restoredBoss = resumed.live.enemies.list.find((p: Any) => p.def === first.boss && p.room === first.room.id);
    expect(restoredBoss).toMatchObject({ faction: 'self', scale: 1, hp: oversizedBoss.hp });
    const legacy = structuredClone(roundtrip);
    for (const b of legacy.rooms.bosses) delete b.allyThisRun;
    const old = await world(store);
    expect(old.g.resume(decodeRunSnapshot(encodeRunSnapshot(legacy))!)).toEqual({ ok: true });
    expect(old.live.bossRooms.get(1)?.allyThisRun).toBeUndefined();
    expect(old.live.egoGateReady).toBe(false);
    // A later global relapse must revoke a stale saved alliance on Continue.
    turnHostile(first.live, e);
    expect(recordOf(store).bosses?.[first.boss]).toMatchObject({ allied: false });
    const reconciled = await world(store);
    expect(reconciled.g.resume(roundtrip)).toEqual({ ok: true });
    expect(reconciled.live.bossRooms.get(1)?.allyThisRun).toBe(false);
    expect(reconciled.live.egoGateReady).toBe(false);
  });

});

describe('the connected Ego route', () => {
  it('leaves the normal Shadow victory available when the ninth floor gate does not qualify', T, async () => {
    const store=memoryStore(), {g,live}=await world(store);
    live.carve(9);live.activate(9);live.depth=9;
    const arena=live.floors.get(9).rooms.find((r:Any)=>r.type==='boss');
    live.enterBossRoom(arena);
    const opened=vi.fn();
    live.bus.on('egoGateOpened',{priority:0,source:'gate-test',fn:opened});
    live.bossDown(9,'converted');
    expect(live.bossRooms.get(9)).toMatchObject({defeated:true,rewarded:true});
    expect(recordOf(store).achievements['boss.shadow.converted']).toBeTypeOf('number');
    expect(recordOf(store).achievements['ego.forgiven']).toBeUndefined();
    expect(live.egoGateReady).toBe(false);
    expect(opened).not.toHaveBeenCalled();
    expect(g.egoActive).toBe(false);
    expect(live.cloudWins).toEqual([]);
  });

  it('lets the home of the last room stand and fold before the collapse', T, async () => {
    const {live} = await world(memoryStore());
    for (let i = 1; i <= 9; i++) {
      live.carve(i); live.activate(i);
      live.enterBossRoom(live.floors.get(i).rooms.find((r: Any) => r.type === 'boss'));
      if (i < 9) live.creditBossAlly(i);
    }
    live.depth = 9; live.maxDepth = 9;
    const st = live.bossRooms.get(9), arena = live.rooms.get(st.room);
    live.room = live.player.room = arena.id;
    live.player.spawnAt(arena.x0 + 14.5, arena.y0 + 0.01, arena.z0 + 2.5);
    live.updateBossRoom(9, st, 2);
    live.updateOmens(4);
    const e = live.enemies.list.find((x: Any) => x.alive && x.def === 'shadow');
    e.spawning = 0;
    persuade(live, e);
    expect(live.egoQueued).toBe(true);
    let full = 0, folded = false;
    for (let i = 0; i < 400 && live.egoQueued && !live.egoPreparing && !live.egoCollapse; i++) {
      live.updateAllyHome(0.1);
      live.updateBossRoom(9, st, 0.1);
      live.prepareEgo();
      const share = live.allyHome?.state?.share ?? 0;
      if (share === 1) full++;
      if (full && share === 0) { folded = true; break; }
      expect(live.egoPhase).toBeNull();
      await new Promise(done => setTimeout(done, 0));
    }
    expect(full).toBeGreaterThanOrEqual(58);
    expect(folded).toBe(true);
    expect(st.open).toBeFalsy();
    live.player.body.onGround = true;
    for (const s of live.roomState.values()) { s.started = false; s.cleared = true; s.sealed = false; }
    await vi.waitFor(() => { live.prepareEgo(); expect(live.egoCollapse).toBeTruthy(); });
  });

  it('commits an irreversible checkpoint, installs the cave, and resumes it without the collapse', T, async () => {
    const {g,live,autosave} = await world(memoryStore());
    for(let i=1;i<=9;i++){
      live.carve(i);live.activate(i);
      const slot=live.floors.get(i).rooms.find((r:Any)=>r.type==='boss');
      live.enterBossRoom(slot);
      if(i<9)live.creditBossAlly(i);
    }
    live.depth=9;live.maxDepth=9;
    const floor=live.floors.get(9), state=live.bossRooms.get(9);
    const arena=live.rooms.get(state.room);
    expect(floor.boss).toBe('shadow');
    expect(arena).toBeTruthy();
    live.creditBossAlly(9);
    expect(live.egoGateReady).toBe(true);
    live.room=arena.id;
    live.player.spawnAt(arena.x0+4,arena.y0+1,arena.z0+4);
    live.player.body.onGround=true;
    for(const s of live.roomState.values()) {s.started=false;s.cleared=true;s.sealed=false;}
    for(const s of live.bossRooms.values()) {s.spawned=false;s.defeated=true;}
    expect(g.snapshot()).not.toBeNull();
    live.prepareEgo();
    await autosave.flush();
    await vi.waitFor(()=>expect(live.egoCollapse).toBeTruthy());
    const checkpoint=await autosave.savedRun();
    expect(checkpoint?.ego?.phase).toBe('collapse');
    expect(checkpoint?.header.floor).toBe(10);
    const before = {x:live.player.body.x,y:live.player.body.y,z:live.player.body.z};
    const yaw=live.player.yaw;
    live.input={lookDX:2,lookDY:0,sensitivity:.1,move:{x:1,y:1},held:()=>true};
    expect(live.egoFrame(1/60)).toBe(true);
    expect(live.player.body).toMatchObject(before);
    expect(live.player.yaw).not.toBe(yaw);
    live.egoCollapse.skip();
    expect(live.egoArrival).toBeTruthy();
    expect(live.meta.firsts?.floors ?? []).not.toContain('10');
    for(let i=0;i<200 && live.egoArrival;i++)live.egoArrival.update(.05);
    expect(live.egoArrival).toBeNull();
    expect(live.meta.firsts?.floors).toContain('10');
    expect(live.egoPhase.phase).toBe('cave');
    expect(live.egoEnemies.list.length).toBeGreaterThan(0);
    expect(live.egoRuntime.allowsIntention('positive')).toBe(false);
    expect(live.egoRuntime.allowsBomb('positive')).toBe(false);
    expect(live.egoRuntime.allowsBomb('negative')).toBe(true);
    live.player.bombs=7;
    const b=live.player.body;b.z=35.5;b.onGround=true;
    const cave=g.snapshot()!;
    const restored=decodeRunSnapshot(encodeRunSnapshot(cave));
    expect(restored?.ego?.position?.[2]).toBe(35.5);
    expect(restored?.ego?.phase).toBe('cave');
    expect(restored?.player.bombs).toBe(7);
    expect(restored?.rooms.depth).toBe(9);
    const next=await world(memoryStore());
    expect(next.g.resume(restored!)).toEqual({ok:true});
    expect(next.live.egoPhase?.phase).toBe('cave');
    expect(next.live.meta.firsts?.floors).toContain('10');
    expect(next.live.egoCollapse).toBeNull();
    expect(next.live.player.body.z).toBe(35.5);
    // Simulate an interrupted dialogue using the actual saved cursor and immutable local script.
    const module=await import('../src/ego/dialogue');
    const script=module.localEgoReflection('es',{bossAllies:9});
    const cursor=module.createEgoDialogue(script);
    for(let i=0;i<4;i++)cursor.choose(i%2===0?0:1);
    const interrupted={...cave,ego:{version:1,phase:'dialogue',script,cursor:cursor.snapshot()}};
    const checkpoint2=decodeRunSnapshot(JSON.stringify(interrupted));
    expect(checkpoint2?.ego?.script).toEqual(script);
    expect(checkpoint2?.ego?.cursor?.next).toBe(4);
    expect(module.createEgoDialogue(checkpoint2!.ego!.script!,checkpoint2!.ego!.cursor).view()).toEqual(cursor.view());
    // Sky accomplishments remain unchanged by the entire tested portion of this route.
    expect(next.live.cloudWins).toEqual([]);
    expect(next.live.cloudGifts).toEqual([]);
  });
});

describe('the private local archive', () => {
  it('does not enroll by default or repopulate deleted entries through Continue, and strips handles on export', T, async () => {
    const data=new Map<string,string>();
    const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>data.set(key,value)};
    vi.stubGlobal('localStorage',storage);
    try {
      const {createEgoJournal}=await import('../src/ego/dialogue/journal');
      const {runPart}=await import('../src/save/run-part');
      const meta=memoryStore(), archive=createEgoJournal(storage);
      const no=await world(meta);
      no.live.updateEgoJournal(2);
      expect(no.live.egoJournal.summary().durationSeconds).toBe(2);
      expect(archive.list()).toEqual([]);
      storage.setItem('sotano.ego.run-journal.enabled','yes');
      const yes=await world(meta);
      yes.live.updateEgoJournal(3);
      yes.live.bus.emit('roomClear',{room:yes.room.id,drops:[]});
      yes.live.egoJournal.flush();
      expect(archive.list().map(r=>r.summary)).toEqual([expect.objectContaining({durationSeconds:3,earlyRooms:1})]);
      expect(settle(yes.g)).toBeNull();
      const snap=yes.g.snapshot()!;
      expect(snap.egoJournal?.handle).toBeTruthy();
      expect(runPart(snap).snapshot.egoJournal?.handle).toBeUndefined();
      expect(archive.clear()).toBe(true);
      const loaded=await world(meta);
      expect(loaded.g.resume(snap)).toEqual({ok:true});
      expect(loaded.live.egoJournal.handle).toBeNull();
      expect(loaded.live.egoJournal.summary().earlyRooms).toBe(1);
      expect(loaded.live.egoJournal.flush()).toBe(false);
      expect(archive.list()).toEqual([]);
    } finally { vi.unstubAllGlobals(); }
  });
});

it('the isolated Ego bench cannot adopt, overwrite, advance or resume the active real save', T, async () => {
  const {Game}=await import('../src/game/game');
  const {GEN_VERSION}=await import('../src/core/seed');
  const store=memoryStore();
  const {g,autosave}=await world(store);
  expect(settle(g)).toBeNull();
  const snap=g.snapshot()!;
  expect(autosave.adopt(snap)).toBe(true);
  await autosave.flush();
  const before=await autosave.savedRun(), metaBefore=store.text;
  const lab=new Game({} as HTMLCanvasElement,SEED,{meta:loadMeta(store),store},false,GEN_VERSION,true);
  const x=lab as Any;
  lab.attachRunSave(autosave);
  expect(x.runSave).toBeNull();
  expect(x.egoPhase?.phase).toBe('cave');
  expect(x.meta.firsts?.floors ?? []).not.toContain('10');
  expect(x.player.body).toMatchObject({x:.5,y:1,z:3.5});
  expect(lab.egoGateReady).toBe(false);
  expect(lab.resume(snap)).toEqual({ok:false,reason:'invalid'});
  expect(lab.snapshot()).toBeNull();
  x.achieved('egoForgiven',{});
  x.bus.emit('illumination',{friends:0});
  expect(x.keeper.unlocked('ego.forgiven')).toBe(false);
  expect(x.cloudWins).toEqual([]);
  expect(x.cloudGifts).toEqual([]);
  expect(x.egoJournal.handle).toBeNull();
  lab.newRun();
  expect(x.keeper.debugRun).toBe(true);
  expect(x.egoPhase?.phase).toBe('cave');
  expect(await autosave.savedRun()).toEqual(before);
  expect(store.text).toBe(metaBefore);
});


describe('the home threshold has a real practice and first toll', () => {
  it('lets a normal bomb shortcut either gated door without opening the sealed descent', T, async () => {
    const { live, g } = await world(memoryStore());
    const roots = live.floors.get(0), hole = roots.hole;
    const hall = roots.rooms.find((r: Any) => r.type === 'start');
    const door = (template: string) => live.doors.list.find((d: Any) => d.rooms.includes(hall.id) &&
      d.rooms.includes(roots.rooms.find((r: Any) => r.template.startsWith(template)).id));
    for (const template of ['roots-step', 'roots-door']) {
      const d = door(template);
      expect(live.requestDoor(d)).toBe(false);
      live.blastDoors(d.cx, d.cy, d.cz, 1, 'bomb', true);
      expect(d.broken).toBe(false);
      live.blastDoors(d.cx, d.cy, d.cz, 1, 'bomb');
      expect(d.broken).toBe(true);
      expect(live.doors.solidAt(d.x0, d.y0, d.z0)).toBe(false);
    }
    expect(live.rootsLapUnlocked).toBe(false);
    expect(live.rootsPracticeCollected).toBe(false);
    const seal = () => live.dw.solid(hole.x + 1, hole.yTop, hole.z + 1);
    expect(seal()).toBe(true);
    expect(live.damageBlock(hole.x + 1, hole.yTop, hole.z + 1, 1e6, 'explosion', 'bomb')).toBe(false);
    const snapshot = g.snapshot(5000, 'milestone');
    const restored = decodeRunSnapshot(encodeRunSnapshot(snapshot!));
    expect(g.resume(restored!)).toEqual({ ok: true });
    expect(door('roots-step').broken).toBe(true);
    expect(door('roots-door').broken).toBe(true);
    expect(seal()).toBe(true);
  });

  it('keeps a broken gate open in the next runs and leaves the other one closed', T, async () => {
    const store = memoryStore();
    const first = await world(store);
    const door = (live: Any, template: string) => {
      const roots = live.floors.get(0), hall = roots.rooms.find((r: Any) => r.type === 'start');
      return live.doors.list.find((d: Any) => d.rooms.includes(hall.id) &&
        d.rooms.includes(roots.rooms.find((r: Any) => r.template.startsWith(template)).id));
    };
    const down = door(first.live, 'roots-door');
    first.live.blastDoors(down.cx, down.cy, down.cz, 1, 'bomb');
    expect(loadMeta(store).brokenGates).toEqual(['threshold']);
    const check = (live: Any) => {
      const open = door(live, 'roots-door'), left = door(live, 'roots-step');
      expect(open.broken).toBe(true);
      expect(open.mesh.visible).toBe(false);
      expect(live.doors.solidAt(open.x0, open.y0, open.z0)).toBe(false);
      expect(left.broken).toBe(false);
      expect(live.requestDoor(left)).toBe(false);
      const hole = live.floors.get(0).hole;
      expect(live.dw.solid(hole.x + 1, hole.yTop, hole.z + 1)).toBe(true);
    };
    first.g.newRun();
    check(first.live);
    check((await world(store)).live);
  });

  it('gates both entrance doors, stages the opening and preserves a paid run on Continue', T, async () => {
    const store = memoryStore();
    const { live, g } = await world(store);
    const roots = live.floors.get(0), hole = roots.hole;
    const hall = roots.rooms.find((r: Any) => r.type === 'start');
    const door = (template: string) => live.doors.list.find((d: Any) => d.rooms.includes(hall.id) &&
      d.rooms.includes(roots.rooms.find((r: Any) => r.template.startsWith(template)).id));
    const right = door('roots-gift'), left = door('roots-step'), down = door('roots-door');
    expect(live.requestDoor(right)).toBe(true);
    expect(live.requestDoor(left)).toBe(false);
    expect(live.requestDoor(down)).toBe(false);
    const bridge = roots.rooms.find((r: Any) => r.template.startsWith('roots-bridge'));
    g.player.spawnAt(bridge.x0 + bridge.w / 2, bridge.y0, bridge.z0 + bridge.d / 2);
    live.trackPlace(0);
    expect(live.rootsLapUnlocked).toBe(true);
    expect(live.requestDoor(left)).toBe(true);
    expect(live.requestDoor(down)).toBe(true);
    live.enterBossRoom(roots.rooms.find((r: Any) => r.id === hole.room));
    const seal = () => live.dw.solid(hole.x + 1, hole.yTop, hole.z + 1);
    expect(seal()).toBe(true);
    expect(live.damageBlock(hole.x + 1, hole.yTop, hole.z + 1, 1e6, 'intent', 'test')).toBe(false);
    expect(g.payToll(0, ['bomb:0'])).toBe(false);
    expect(g.player.bombs).toBe(1);
    const practice = live.pickups.list.find((q: Any) => !q.taken && q.room === hole.room && q.type === 'item');
    expect(live.absorbPickup(practice)).toBe(true);
    expect(live.rootsPracticeCollected).toBe(true);
    expect(seal()).toBe(true);
    expect(store.text).not.toContain('tollLessonSeen');
    g.player.hp = 8; g.player.bombs = 0; g.player.keys = 0; g.player.hand = [];
    expect(g.payToll(0, ['heart:0'])).toBe(false);
    expect(g.payToll(0, ['hand:0'])).toBe(false);
    expect(seal()).toBe(true);
    g.player.gain(1);
    expect(g.player.hand).toEqual([1]);
    expect(g.payToll(0, ['hand:0'])).toBe(true);
    expect(g.player.hand).toHaveLength(0);
    expect(seal()).toBe(false);
    g.presentTollLesson();
    expect(loadMeta(store).tollLessonSeen).toBe(true);
    live.vigil.endToll();
    expect(g.payToll(0, ['heart:0'])).toBe(false);
    expect(live.bossRooms.get(0).open).toBe(true);
    const snapshot = g.snapshot(5000, 'milestone');
    expect(snapshot?.inputs.rootsOnboarding).toBe(true);
    expect(snapshot?.story.flags.rootsLapUnlocked).toBe(true);
    expect(snapshot?.story.flags.rootsPracticeCollected).toBe(true);
    const restored = decodeRunSnapshot(encodeRunSnapshot(snapshot!));
    expect(restored).toBeTruthy();
    expect(g.resume(restored!)).toEqual({ ok: true });
    expect(live.rootsLapUnlocked).toBe(true);
    expect(live.rootsPracticeCollected).toBe(true);
    expect(seal()).toBe(false);
    expect(live.bossRooms.get(0).open).toBe(true);
  });
});

describe('Threshold Guardian reward and friendship (#1502)', () => {
  function fifth(live: Any) {
    for (let n = 2; n <= 5; n++) { live.carve(n); live.activate(n); }
    const f = live.floors.get(5), r = f.rooms.find((room: Any) => room.type === 'boss');
    live.player.spawnAt(r.hx + 6.5, r.y0 + 1, r.hz + 3.5);
    live.room = live.player.room = r.id;
    live.depth = live.groundBand = live.maxDepth = 5;
    live.enterBossRoom(r);
    const st = live.bossRooms.get(5);
    live.updateBossRoom(5, st, 2);
    live.updateOmens(4);
    const e = live.enemies.list.find((x: Any) => x.alive && x.room === r.id && x.spec.kind === 'boss');
    expect(e.def).toBe('threshold-guardian');
    e.spawning = 0;
    return { f, r, st, e };
  }

  it('fights despite old profile friendship, gives exactly one Lucid Dream and retains the alliance on Continue', T, async () => {
    const store = memoryStore();
    const { live } = await world(store);
    live.keeper.recordBoss('threshold-guardian', true);
    const legacy = recordOf(store).bosses?.['threshold-guardian'];
    const { r, st, e } = fifth(live);
    expect(e.faction).toBe('projection');
    expect(st.defeated).toBe(false);
    const gifts = () => live.pickups.list.filter((p: Any) => p.room === r.id && !p.taken && p.item?.id === 'luciddream');
    persuade(live, e);
    expect(st.allyThisRun).toBe(true);
    expect(st.rewarded).toBe(true);
    expect(recordOf(store).bosses?.['threshold-guardian']).toEqual(legacy);
    expect(gifts()).toHaveLength(1);
    live.reconcileBosses();
    expect(e.faction).toBe('self');
    expect(settle(live)).toBeNull();
    const snapshot = decodeRunSnapshot(encodeRunSnapshot(live.snapshot(7000)))!;
    expect(snapshot.rooms.bosses.find(b => b.floor === 5)).toMatchObject({ rewarded: true, allyThisRun: true });
    const resumed = await world(store);
    expect(resumed.g.resume(snapshot)).toEqual({ ok: true });
    const restored = resumed.live.enemies.list.find((x: Any) => x.room === r.id && x.def === 'threshold-guardian');
    expect(restored.faction).toBe('self');
    expect(resumed.live.pickups.list.filter((p: Any) => p.room === r.id && !p.taken && p.item?.id === 'luciddream')).toHaveLength(1);
    turnHostile(live, e);
    persuade(live, e);
    expect(gifts()).toHaveLength(1);
    const second = await world(store);
    expect(fifth(second.live).e.faction).toBe('projection');
  });

  it('destruction gives another tier-three or tier-four practice, never Lucid Dream', T, async () => {
    const store = memoryStore();
    const { live } = await world(store);
    const { r, st, e } = fifth(live);
    for (let i = 0; i < 2000 && e.alive; i++) shoot(live, e, 'negative', e.maxHp / 4);
    expect(st.defeated).toBe(true);
    expect(st.rewarded).toBe(true);
    const gifts = live.pickups.list.filter((p: Any) => p.room === r.id && p.item && !p.taken);
    expect(gifts).toHaveLength(1);
    expect(gifts[0].item.id).not.toBe('luciddream');
    expect([3, 4]).toContain(gifts[0].item.quality);
  });
});
