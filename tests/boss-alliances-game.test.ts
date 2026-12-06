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

import { encodeSeed } from '../src/core/seed';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { MemoryRunStore } from '../src/save/run-store';
import { RunAutosave } from '../src/save/run-autosave';
import { calmRefusal } from '../src/save/run-calm';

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


it('does not wake Resistance in a dug pocket above the arena, but does on a real entry', T, async () => {
  const {live, room, boss} = await world(memoryStore());
  expect(boss).toBe('resistance');
  const upper = live.floors.get(0);
  const y = upper.spawn[1] - 4;
  const sample = [...room.open.entries()].find(([i, value]) => {
    if (!value) return false;
    const x=room.x0 + i % room.w, z=room.z0 + Math.floor(i / room.w);
    return live.roomAt(x+.5,y+.1,z+.5)?.id === room.id && !live.world.solid(x,room.y0,z);
  })!;
  expect(sample).toBeTruthy();
  const x = room.x0 + sample[0] % room.w + .5;
  const z = room.z0 + Math.floor(sample[0] / room.w) + .5;
  expect(y).toBeGreaterThanOrEqual(room.y0+room.height);
  live.player.spawnAt(upper.spawn[0],upper.spawn[1],upper.spawn[2]);
  live.trackPlace(0);
  const top = { x, y, z };
  // An isolated breach cut into the separator, not into the actual arena.
  for(let dy=0;dy<3;dy++) live.world.set(Math.floor(x),y+dy,Math.floor(z),0);
  expect(live.solid(Math.floor(x),y,Math.floor(z))).toBe(false);
  Object.assign(live.player.body,top);
  live.trackPlace(0);
  for (let i=0;i<30;i++) live.trackPlace(.05);
  for (let i=0;i<80;i++) live.updateOmens(.05);
  const bar: Any = {data:null, bossBar(v:Any){this.data=v;}};
  live.hud = new Proxy(live.hud, { get: (target, key) => key === 'bossBar' ? bar.bossBar.bind(bar) : Reflect.get(target, key) });
  live.syncBossBar();
  expect(live.room).not.toBe(room.id);
  expect(live.bossRooms.has(1)).toBe(false);
  expect(bar.data).toBeNull();
  Object.assign(live.player.body, { x, y: room.y0, z });
  live.falling = true;
  live.trackPlace(0);
  expect(live.bossRooms.has(1)).toBe(false);
  live.falling = false;
  live.trackPlace(0);
  expect(live.bossRooms.has(1)).toBe(true);
  for (let i=0;i<30;i++) live.trackPlace(.05);
  for (let i=0;i<80;i++) live.updateOmens(.05);
  live.syncBossBar();
  expect(live.enemies.list.some((e: Any) => e.alive && e.def === 'resistance' && e.room === room.id)).toBe(true);
  expect(bar.data?.name).toBeTruthy();
});
