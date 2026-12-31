// The whole-run round trip (RUN-SAVE §13): a real Game built in Node, with only the render, WebGL, the DOM, input and
// audio stubbed (tests/helpers/stub.ts). A scripted run (practices, blocks broken and placed, a chest opened, a
// projection released), then snapshot, JSON, parse, resume into a fresh Game, snapshot again: the two snapshots are
// equal and the voxel arrays byte-equal.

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
import { MAT, AIR } from '../src/content/materials';
import { decodeSeed, encodeSeed } from '../src/core/seed';
import { ITEMS } from '../src/content/items';
import { CHAKRAS, CHAKRAS_ALL_ACHIEVEMENT, KUNDALINI_ITEM, chakraAchievementId } from '../src/content/chakras';
import { encodeRunSnapshot, type RunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { calmRefusal } from '../src/save/run-calm';
import { RunAutosave } from '../src/save/run-autosave';
import { MemoryRunStore } from '../src/save/run-store';
import { resumeSaved } from '../src/game/save-flow';
import { ElderReading } from '../src/content/presences/elder-story';
import { WanderLap } from '../src/content/presences/wanderer-walk';
import { elderBookPages } from '../src/content/book';
import { BLOOD_SLOT_SOURCE } from '../src/entities/hearts';
import { TRICKSTER_SOURCE } from '../src/content/presences';

type Any = any; // the scripted run reaches the Game's private parts, as the other game tests do

/** Steps the world until the moment is calm (the drops of a release are delayed actions), at most `max` steps. */
function settle(g: GameT, max = 600): string | null {
  for (let i = 0; i < max; i++) {
    const why = calmRefusal(g.calmView());
    if (why === null) return null;
    g.step();
  }
  return calmRefusal(g.calmView());
}

/** A scripted run on floor 0: two practices, blocks broken and placed, a chest opened, a projection released. */
function play(g: GameT) {
  const x = g as Any;
  const items = ITEMS.filter(i => !i.weapon).slice(0, 2);
  for (const it of items) expect(g.grant(it.id)).toBe(true);
  const b = g.player.body;
  const px = Math.floor(b.x), py = Math.floor(b.y), pz = Math.floor(b.z);
  // break the wall blocks around the start, place bricks on the floor beside the body
  let broken = 0;
  for (let dx = -8; dx <= 8 && broken < 6; dx++) for (let dz = -8; dz <= 8 && broken < 6; dz++) {
    const wx = px + dx, wz = pz + dz;
    if (g.dw.get(wx, py + 1, wz) !== AIR && g.breakBlock(wx, py + 1, wz, 'intent', 'test', false)) broken++;
  }
  g.dw.set(px + 2, py, pz + 2, MAT.brick);
  g.dw.set(px - 2, py, pz - 2, MAT.brick);
  // floor 1 is laid as entering it lays it, and one of its chests is opened
  x.activate(1);
  const chest = x.chests.find((c: Any) => !c.opened && !c.spec.meditation && !c.spec.outerId);
  if (chest) x.openChest(chest, 0);
  // a projection in a room of floor 0, released at once
  const room = [...x.rooms.values()].find((r: Any) => r.floor === 0 && r.type !== 'start');
  const e = x.spawnEnemy('doubt', room, 0, room.x0 + 2.5, room.y0 + 1, room.z0 + 2.5);
  expect(e).toBeTruthy();
  e.spawning = 0;
  x.enemies.kill(e);
  return { broken, chest: !!chest };
}

describe('habitat memory in a real Game save', () => {
  it('round-trips optional member memory and accepts a legacy save', { timeout: 120000 }, async () => {
    const { Game } = await import('../src/game/game');
    const g = new Game({} as HTMLCanvasElement, 'ABCD-EFGH');
    expect(settle(g)).toBeNull();
    g.habitats.restore([{ key: 't0:0:0', scale: 2.5, tags: ['creature', 'habitat', 'growth-gifted', 'moss-rest-used:1.2'] }]);
    const first = g.snapshot(1000)!;
    const parsed = decodeRunSnapshot(encodeRunSnapshot(first))!;
    expect(parsed.extra.habitatMemory).toEqual(first.extra.habitatMemory);
    const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ');
    expect(h.resume(parsed)).toEqual({ ok: true });
    expect(h.habitats.snapshot()).toEqual(first.extra.habitatMemory);
    delete parsed.extra.habitatMemory;
    expect(decodeRunSnapshot(encodeRunSnapshot(parsed))).not.toBeNull();
  });
});

describe('the whole run, saved and resumed (RUN-SAVE §13)', () => {
  it('resumes an otherwise compatible save without its retired flask or live effect', { timeout: 120000 }, async () => {
    const g = await calmGame();
    const snapshot = g.snapshot(1000)!;
    const player = snapshot.player;
    player.hand = [{ potion: 'stride-tonic' }, MAT.brick, { potion: 'spring-tonic' }];
    player.handCharges = [0, 2, 0];
    player.activeSlot = 2;
    player.potions = [
      { potion: 'stride-tonic', rooms: 2, seconds: 100, locks: 0 },
      { potion: 'ember-tonic', rooms: 1, seconds: 40, totalSeconds: 180, locks: 0 },
    ];
    snapshot.things.pickups.unshift({
      type: 'flask', room: snapshot.rooms.room, x: player.x, y: player.y, z: player.z,
      item: null, carried: { potion: 'stride-tonic', iced: true }, heart: 'red',
    });
    if (snapshot.extra.serpent >= 0) snapshot.extra.serpent++;
    const parsed = decodeRunSnapshot(encodeRunSnapshot(snapshot))!;
    const { Game } = await import('../src/game/game');
    const resumed = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ');
    const autosave = new RunAutosave(new MemoryRunStore());
    await autosave.open();
    expect(autosave.adopt(parsed)).toBe(true);
    await autosave.flush();
    expect((await autosave.savedRun())?.player.hand).toEqual(player.hand);
    expect(await resumeSaved(parsed, { game: resumed, autosave, origin: 'continue', runUnderWay: false })).toEqual({ ok: true });
    await autosave.flush();
    const stored = await autosave.savedRun();
    expect(stored?.header).toEqual(snapshot.header);
    expect(stored?.world).toEqual(snapshot.world);
    expect(JSON.stringify(stored)).not.toContain('stride-tonic');
    const after = resumed.snapshot(1000)!;
    expect(after.header.runId).toBe(snapshot.header.runId);
    expect(after.inputs).toEqual(snapshot.inputs);
    expect(after.world).toEqual(snapshot.world);
    expect(after.random).toEqual(snapshot.random);
    expect(after.player.hand).toEqual([MAT.brick, { potion: 'spring-tonic' }]);
    expect(after.player.handCharges).toEqual([2, 0]);
    expect(after.player.activeSlot).toBe(1);
    expect(after.player.potions).toEqual([player.potions[1]]);
    expect(resumed.stats.get('run')).toBe(0);
    expect(after.things.pickups).toEqual(snapshot.things.pickups.slice(1));
    expect(parsed.player.hand).toEqual(player.hand);
  });

  it('a Game built in Node: play, snapshot, JSON, parse, resume in a fresh Game, an equal second snapshot', { timeout: 120000 }, async () => {
    const { Game } = await import('../src/game/game');
    const g = new Game({} as HTMLCanvasElement, 'ABCD-EFGH');
    expect(settle(g)).toBeNull();
    const done = play(g);
    expect(done.broken).toBeGreaterThan(0);
    expect(settle(g)).toBeNull();
    const first = g.snapshot(1000) as RunSnapshot;
    expect(first).not.toBeNull();
    expect(first.practices.items.length).toBeGreaterThanOrEqual(2);
    expect(done.chest).toBe(true);
    expect(first.things.chests.some(c => c.opened)).toBe(true);
    expect(first.world.voxels.length).toBeGreaterThan(8);
    const parsed = decodeRunSnapshot(encodeRunSnapshot(first))!;
    expect(parsed).not.toBeNull();

    const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ');
    expect(h.resume(parsed)).toEqual({ ok: true });
    expect(calmRefusal(h.calmView())).toBeNull();
    const second = h.snapshot(1000) as RunSnapshot;
    expect(second).not.toBeNull();
    expect(Buffer.from(h.dw.data).equals(Buffer.from(g.dw.data))).toBe(true);
    for (const part of Object.keys(first) as (keyof RunSnapshot)[]) expect(second[part], part).toEqual(first[part]);
  });
});

/** A fresh Game at a calm moment; a valid supplied share code makes it repeatable. */
async function calmGame(seed = 'ABCD-EFGH'): Promise<GameT> {
  const { Game } = await import('../src/game/game');
  const g = new Game({} as HTMLCanvasElement, seed);
  expect(settle(g)).toBeNull();
  return g;
}

/** Snapshot, JSON, parse, resume in a fresh Game: the resumed Game, and the first snapshot. */
async function roundTrip(g: GameT): Promise<{ h: GameT; first: RunSnapshot; second: RunSnapshot }> {
  const { Game } = await import('../src/game/game');
  const why = calmRefusal(g.calmView());
  expect(why).toBeNull();
  const first = g.snapshot(1000)!;
  const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ');
  expect(h.resume(decodeRunSnapshot(encodeRunSnapshot(first))!)).toEqual({ ok: true });
  const second = h.snapshot(1000)!;
  expect(second).toEqual(first);
  return { h, first, second };
}

describe('Irimi is unique in a restored run (#1346)', () => {
  it.each(['continue', 'import'] as const)('restores legacy duplicates as one Irimi on %s and refuses another pickup', { timeout: 60000 }, async origin => {
    const { Game } = await import('../src/game/game');
    const g = await calmGame();
    expect(g.grant('irimi')).toBe(true);
    expect(g.grant('wall-jump')).toBe(true);
    expect(g.grant('irimi')).toBe(false);
    const s = g.snapshot(1000)!;
    s.practices.items.push('irimi', 'irimi');
    s.practices.pools.taken = s.practices.pools.taken.filter(id => id !== 'irimi');
    const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ');
    const autosave = new RunAutosave(new MemoryRunStore(), () => 1000);
    await autosave.open();
    expect(await resumeSaved(decodeRunSnapshot(encodeRunSnapshot(s))!, { game: h, autosave, origin, runUnderWay: false })).toEqual({ ok: true });
    expect(h.inventory.copyCount('irimi')).toBe(1);
    expect(h.inventory.has('wall-jump')).toBe(true);
    expect(h.inventory.stats.get('dash')).toBe(1);
    expect((h as Any).pools.isTaken('irimi')).toBe(true);
    const item = h.inventory.items.find(i => i.def.id === 'irimi')!.def;
    const b = h.player.body;
    const pickup = h.pickups.add('item', b.x, b.y, b.z, h.room, item);
    expect((h as Any).absorbPickup(pickup)).toBe(false);
    expect(h.inventory.copyCount('irimi')).toBe(1);
    expect(h.grant('irimi')).toBe(false);
    expect(h.snapshot(1000)!.practices.items).toEqual(['irimi', 'wall-jump']);
  });
});

describe('legacy Rapport charge on a whole Game load (#1352)', () => {
  it.each(['continue', 'import'] as const)('preserves a full legacy charge on %s and a new stage three on resave', { timeout: 120000 }, async origin => {
    const { Game } = await import('../src/game/game');
    const g = await calmGame();
    expect(g.grant('rapport')).toBe(true);
    const legacy = g.snapshot(1000)!;
    legacy.player.hand = [MAT.brick, MAT.stone];
    legacy.player.handCharges = [-3, 3];
    delete legacy.player.handChargeVersion;
    const parsed = decodeRunSnapshot(encodeRunSnapshot(legacy))!;
    const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ');
    const autosave = new RunAutosave(new MemoryRunStore(), () => 1000);
    await autosave.open();
    expect(await resumeSaved(parsed, { game: h, autosave, origin, runUnderWay: false })).toEqual({ ok: true });
    expect(h.player.chargeAt(0)).toBe(-4);
    expect(h.player.chargeAt(1)).toBe(4);
    expect(h.player.hand).toEqual(legacy.player.hand);
    expect(h.snapshot(1000)!.player.handChargeVersion).toBe(2);
    h.player.restoreHandCharges([-3, 4]);
    const current = decodeRunSnapshot(encodeRunSnapshot(h.snapshot(1000)!))!;
    expect(current.player.handCharges).toEqual([-3, 4]);
    expect(current.player.handChargeVersion).toBe(2);
    expect(current.header.genVersion).toBe(legacy.header.genVersion);
    expect(current.world).toEqual(legacy.world);
  });
});

describe('recovery of an embedded saved player (#1338)', () => {
  it.each(['continue', 'import'] as const)('uses the first free supported height on %s and preserves edits and inventory', { timeout: 60000 }, async origin => {
    const { Game } = await import('../src/game/game');
    const { boxHits } = await import('../src/physics/voxel-collide');
    const g = await calmGame(), b = g.player.body;
    const x = Math.floor(b.x), y = Math.floor(b.y), z = Math.floor(b.z);
    expect(g.grant('irimi')).toBe(true);
    g.player.keys = 4;
    for (let cy = y; cy < y + 5; cy++) g.dw.set(x, cy, z, MAT.diamond);
    for (let cy = y + 5; cy < y + 7; cy++) g.dw.set(x, cy, z, AIR);
    const s = g.snapshot(1000)!;
    expect(s).not.toBeNull();
    expect(boxHits((cx, cy, cz) => g.solid(cx, cy, cz), s.player.x, s.player.y, s.player.z, b.hw, b.h)).toBe(true);
    const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ');
    const autosave = new RunAutosave(new MemoryRunStore(), () => 1000);
    await autosave.open();
    expect(await resumeSaved(decodeRunSnapshot(encodeRunSnapshot(s))!, { game: h, autosave, origin, runUnderWay: false })).toEqual({ ok: true });
    expect(h.player.body).toMatchObject({ x: s.player.x, y: y + 5, z: s.player.z, vx: 0, vy: 0, vz: 0, onGround: true });
    expect(boxHits((cx, cy, cz) => h.solid(cx, cy, cz), h.player.body.x, h.player.body.y, h.player.body.z, b.hw, b.h)).toBe(false);
    expect(h.player.keys).toBe(4);
    expect(h.inventory.has('irimi')).toBe(true);
    for (let cy = y; cy < y + 5; cy++) expect(h.dw.get(x, cy, z)).toBe(MAT.diamond);
  });
});

/** The beings of the dungeon's rooms, alive. */
const beings = (g: GameT): Any[] => (g as Any).enemies.list.filter((e: Any) => e.alive && (g as Any).rooms.has(e.room));
/** The being of `h` at the same place and of the same kind as `e` of the other Game. */
const twin = (h: GameT, e: Any): Any => beings(h).find(o => o.def === e.def && o.body.x === e.body.x && o.body.z === e.body.z);

describe('each saved field, round trip through a whole Game (RUN-SAVE §6.2)', () => {
  const T = { timeout: 60000 };

  it('continues a projection ally and its exact offered exchange gift without another roll', T, async () => {
    const { Game } = await import('../src/game/game');
    const { PRESENCE_BY_ID } = await import('../src/content/presences');
    const { countAllyRoom } = await import('../src/game/ally-gifts');
    const g = await calmGame(), x = g as Any, b = g.player.body;
    const r = x.rooms.get(g.player.room);
    expect(r).toBeTruthy();
    const demand = `${r.id}:listener:heart`;
    const slot = 0; // the run's first companion: its heart is guaranteed, with no roll to find a slot for (#903)
    x.nextAllyGiftSlot = slot;
    const ally = x.spawnEnemy('doubt', r, 240, b.x + 1.5, b.y, b.z + 0.3);
    ally.spawning = 0;
    x.convert(ally);
    const history = ally.allyGifts;
    expect(history.slot).toBe(slot);
    for (const id of [...x.rooms.keys()].slice(0, 4) as number[]) countAllyRoom(history, id, history.joinedMs + 1);
    const spec = PRESENCE_BY_ID.get('listener')!;
    const listener = x.enemies.spawn(spec, x.actors.newId(), r.id, b.x + 1.6, b.y, b.z, 1, 0, 0, new Set(['presence']));
    listener.faction = 'neutral';
    listener.spawning = 0;
    x.actors.add(listener);
    x.updatePresences();
    expect(history.exchanges).toEqual([demand]);
    expect(history.given).toEqual(['heart']);
    expect(x.pendingPresenceOffer).toBeNull(); // a gift is not payment
    expect(listener.tags.has('met')).toBe(false);
    expect(x.pickups.list.filter((p: Any) => p.carried?.id === 'doubt.heart').length).toBe(1);
    for (let n = 0; n < 180; n++) x.pickups.update(1 / 60, (xs: number, ys: number, zs: number) => x.solid(xs, ys, zs));
    expect(settle(g)).toBeNull();
    const original = decodeRunSnapshot(encodeRunSnapshot(g.snapshot(1000)!))!;
    const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ'), y = h as Any;
    expect(h.resume(original)).toEqual({ ok: true });
    const continued = twin(h, ally);
    expect(continued?.allyGifts).toEqual(history);
    expect(y.nextAllyGiftSlot).toBe(slot + 1);
    expect(y.pickups.list.filter((p: Any) => !p.taken && p.carried?.id === 'doubt.heart').length).toBe(1);
    y.updatePresences();
    expect(y.pickups.list.filter((p: Any) => !p.taken && p.carried?.id === 'doubt.heart').length).toBe(1);
    expect(y.pendingPresenceOffer).toBeNull();
    // A compatible snapshot written before the feature keeps the ally, but accrues future rooms from zero.
    delete original.projections.nextAllyGiftSlot;
    for (const row of original.projections.list) delete row.allyGifts;
    expect(h.resume(original)).toEqual({ ok: true });
    expect(twin(h, ally)?.allyGifts).toMatchObject({ rooms: [], trials: 0, given: [], exchanges: [] });
  });

  it('persists active potion time and ice through real snapshot and Continue', T, async () => {
    const g = await calmGame(), x = g as Any;
    x.potions.drink({ potion: 'spring-tonic', iced: true }); x.potions.drink({ potion: 'ember-tonic' });
    x.potions.tick(17.5);
    const { h, first } = await roundTrip(g);
    expect(first.player.potions.find(a => a.potion === 'spring-tonic')).toMatchObject({ seconds: 282.5, totalSeconds: 300 });
    expect((h as Any).potions.active.find((a: Any) => a.potion === 'spring-tonic')).toMatchObject({ seconds: 282.5, totalSeconds: 300 });
    expect((h as Any).potions.active.find((a: Any) => a.potion === 'ember-tonic')).toMatchObject({ seconds: 162.5, totalSeconds: 180 });
  });

  it('continues an old run with room and floor effects using a conservative conversion', T, async () => {
    const { Game } = await import('../src/game/game');
    const g = await calmGame(), x = g as Any;
    x.potions.drink({ potion: 'ember-tonic' }); x.potions.drink({ potion: 'spring-tonic' });
    const snapshot = g.snapshot(1000)!;
    for (const effect of snapshot.player.potions) {
      delete effect.seconds; delete effect.totalSeconds;
      effect.rooms = effect.potion === 'ember-tonic' ? 2 : 0;
    }
    const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ');
    expect(h.resume(decodeRunSnapshot(encodeRunSnapshot(snapshot))!)).toEqual({ ok: true });
    expect((h as Any).potions.active.find((a: Any) => a.potion === 'ember-tonic')).toMatchObject({ seconds: 120, totalSeconds: 120 });
    expect((h as Any).potions.active.find((a: Any) => a.potion === 'spring-tonic')).toMatchObject({ seconds: 240, totalSeconds: 240 });
  });

  it('ice wardens: actual game entry, terrain edits, head and leg wounds and Continue', T, async () => {
    const { WARDEN_CELLS } = await import('../src/entities/ice-giants');
    {
      // A valid share code, never the application's random fallback, fixes the natural stance and grade.
      const seed = 3_597_105_381, code = encodeSeed(seed);
      expect(decodeSeed(code)).toBe(seed);
      const g = await calmGame(code), x = g as Any, squad = x.iceGuards;
      expect(g.rng.root).toBe(seed);
      expect(squad).toBeTruthy();
      const guard = squad.guards[0], b = g.player.body, original = [b.x,b.y,b.z];
      b.x=guard.x; b.z=guard.z+10; b.y=squad.world.ground(b.x,b.z);
      for (let i=0;i<80;i++) g.step();
      expect(squad.active).toBe(true);
      expect(x.iceGuardsView).toBeTruthy();
      const terrain=g.dw.terrain!;
      const cx=terrain.cx, cz=terrain.cz-1600, footprint=squad.world;
      // The x=cx+5 column is inside the arrival/entrance lane, cx+6 is legal. Exercise both writes in Game's real provider.
      const border=cx+5, top=footprint.ground(border,cz)-1;
      g.dw.set(border,top,cz,MAT.ice);
      const above=g.dw.get(border,top+1,cz);
      footprint.step(border+1,footprint.ground(border+1,cz)-1,cz,1,0);
      expect(g.dw.get(border,top,cz)).toBe(MAT.ice); // protected trailing cell must not be cracked
      footprint.step(border,top,cz,-1,0);
      expect(g.dw.get(border,top+1,cz)).toBe(above); // protected leading cell must not be raised
      // Pick a naturally open grade, not an overhang/spire or an existing footprint. The authored castle can change nearby columns.
      const outer=Array.from({length:42},(_,i)=>cx+9+i).find(px=>{
        const top=footprint.ground(px,cz)-1;
        return squad.legal(px,cz)&&squad.legal(px-1,cz)&&top===terrain.surfaceY+terrain.height(px,cz)&&g.dw.get(px,top+1,cz)===AIR;
      });
      if(outer===undefined) throw new Error('No safe undisturbed test footprint outside the ice entrance');
      const track=footprint.ground(outer,cz)-1, back=footprint.ground(outer-1,cz)-1;
      g.dw.set(outer-1,back,cz,MAT.ice);
      footprint.step(outer,track,cz,1,0);
      expect(g.dw.get(outer-1,back,cz)).toBe(AIR);
      expect(g.dw.get(outer,track+1,cz)).toBe(MAT.ice);
      const knee=WARDEN_CELLS.findIndex(c=>c.part==='left'&&c.y===2);
      const head=WARDEN_CELLS.findIndex(c=>c.part==='head'&&!c.detail);
      const { intentFromStats } = await import('../src/combat/intents');
      const { Vector3 } = await import('three');
      const { BASE_STATS } = await import('../src/core/stats');
      const spec = intentFromStats(BASE_STATS, 'negative');
      const fire = (game: GameT, target: { x: number; y: number; z: number }) => {
        (game as Any).intents.fire(spec, new Vector3(target.x, target.y, target.z), new Vector3(0,0,1), new Vector3());
        (game as Any).intents.update(1 / 120);
      };
      for (const i of [knee, head]) {
        for (let n = 0; n < 3; n++) fire(g, guard.cell(i));
        expect(guard.gone.has(i)).toBe(false);
        expect(guard.damageOn(i)).toBe(3 * BASE_STATS.mining);
      }
      [b.x,b.y,b.z]=original;
      expect(settle(g)).toBeNull();
      const {h,first}=await roundTrip(g);
      expect(first.extra.iceGuards?.[0].legDamage).toEqual([[knee, 3 * BASE_STATS.mining]]);
      expect(first.extra.iceGuards?.[0].bodyDamage).toEqual([[head, 3 * BASE_STATS.mining]]);
      const raw = first.extra.iceGuards![0];
      const decodeBody = (bodyDamage?: [number, number][], missing = raw.missing) => decodeRunSnapshot(JSON.stringify({
        ...first, extra: { ...first.extra, iceGuards: [{ ...raw, bodyDamage, missing }, ...first.extra.iceGuards!.slice(1)] }
      }));
      expect(decodeBody()?.extra.iceGuards?.[0].legDamage).toEqual([[knee, 3 * BASE_STATS.mining]]);
      expect(decodeBody([[knee, 1]])).toBeNull(); // leg has its original field
      expect(decodeBody([[head, 1], [head, 2]])).toBeNull();
      expect(decodeBody([[head, 1]], [head])).toBeNull();
      expect(decodeBody([[guard.cells.length, 1]])).toBeNull();
      expect(decodeBody([[head, guard.voxelHardness]])).toBeNull();
      expect(first.extra.iceGuards?.[0].missing).not.toContain(knee);
      expect(first.extra.iceGuards?.[0].variant).toBe(guard.variant);
      expect(first.extra.iceSquadCount).toBe(squad.guards.length);
      expect((h as Any).iceGuards.guards).toHaveLength(squad.guards.length);
      const loaded = (h as Any).iceGuards.guards[0];
      expect(loaded.cells.length).toBe(guard.cells.length);
      expect(loaded.damageOn(knee)).toBe(3 * BASE_STATS.mining);
      expect(loaded.crackAt(knee)).toBe(guard.crackAt(knee));
      expect(loaded.gone.has(knee)).toBe(false);
      expect(loaded.damageOn(head)).toBe(3 * BASE_STATS.mining);
      expect(loaded.crackAt(head)).toBe(guard.crackAt(head));
      const loadedSquad = (h as Any).iceGuards;
      loadedSquad.tick(.016, { x: loaded.x, y: loaded.y + 30, z: loaded.z });
      expect(loadedSquad.active).toBe(true);
      const shotsLeft = loaded.voxelHardness / BASE_STATS.mining - 3;
      for (const i of [head, knee]) {
        for (let shot = 1; shot < shotsLeft; shot++) fire(h, loaded.cell(i));
        expect(loaded.gone.has(i)).toBe(false);
        fire(h, loaded.cell(i));
        expect(loaded.gone.has(i)).toBe(true);
      }
      expect(loaded.state).toBe('standing');
      expect(h.dw.get(outer-1,back,cz)).toBe(AIR); expect(h.dw.get(outer,track+1,cz)).toBe(MAT.ice);
    }
  });
  it('a real warden footfall chips nearby natural surface ice without changing the castle and survives Continue', T, async () => {
    const g = await calmGame(encodeSeed(16)), terrain = g.dw.terrain!, squad = (g as Any).iceGuards;
    let target: [number, number, number] | undefined;
    for (let x = terrain.cx - 65; x <= terrain.cx - 40 && !target; x++)
      for (let z = terrain.cz - 1650; z <= terrain.cz - 1590 && !target; z++) {
        const y = squad.world.ground(x, z) - 1;
        if (Number.isFinite(y) && squad.legal(x, z) && squad.legal(x + 1, z) &&
            !terrain.hasEdit(x, y, z) && terrain.base(x, y, z) === MAT.ice && g.dw.get(x, y, z) === MAT.ice &&
            g.dw.solid(x, y - 1, z) && squad.canStampGround(x, z, y)) target = [x, y, z];
      }
    if (!target) throw new Error('Expected reachable natural ice for a footprint');
    const [x, y, z] = target;
    const castle = terrain.biomes.outerLandmarks!.ice!.structure;
    const cx = castle.x0, cz = castle.z0, cy = squad.world.ground(cx, cz) - 1;
    const beforeCastle = g.dw.get(cx, cy, cz);
    squad.world.step(x + 1, y, z, 1, 0);
    expect(g.dw.get(x, y, z)).toBe(AIR);
    squad.world.step(cx + 1, cy, cz, 1, 0);
    expect(g.dw.get(cx, cy, cz)).toBe(beforeCastle);
    expect(settle(g)).toBeNull();
    const { h } = await roundTrip(g);
    expect(h.dw.get(x, y, z)).toBe(AIR);
    expect(h.dw.get(cx, cy, cz)).toBe(beforeCastle);
  });

  it('ice wardens leave a block the player mined and replaced with the same ice, including after Continue', T, async () => {
    const { ExceptionKind } = await import('../src/sky/types');
    const g = await calmGame(encodeSeed(16)), terrain = g.dw.terrain!;
    const squad = (g as Any).iceGuards;
    let spire: [number, number, number] | undefined;
    // Search a real seeded spire (northwest of the castle), with another natural course still directly below it.
    for (let x = terrain.cx - 58; x <= terrain.cx - 42 && !spire; x++)
      for (let z = terrain.cz - 1620; z <= terrain.cz - 1598 && !spire; z++) {
        const height = terrain.surfaceY + terrain.height(x, z);
        for (let y = height + 2; y <= height + 7 && !spire; y++)
          if (squad.legal(x, z) && terrain.base(x, y, z) === MAT.ice && terrain.base(x, y - 1, z) === MAT.ice &&
              g.dw.breakable(x, y, z) && g.dw.get(x, y + 1, z) === AIR) spire = [x, y, z];
      }
    if (!spire) throw new Error('Expected a naturally generated, breakable ice spire');
    const [x, y, z] = spire;
    const naturalBelow: [number, number, number] = [x, y - 1, z];
    expect(squad.world.canCrushIce(...spire)).toBe(true);
    expect(squad.world.canCrushIce(...naturalBelow)).toBe(true);
    expect(g.breakBlock(...spire, 'intent', 'test', false)).toBe(true);
    expect(g.dw.get(...spire)).toBe(AIR);

    // Stage the right-click input and camera, and use the real Game placement pipeline on the actual exterior voxel.
    g.player.hand = [MAT.ice];
    g.camera.position.set(x + .5, y + 1.65, z + .5);
    g.player.yaw = 0;
    g.player.pitch = -Math.PI / 2;
    const { raycastVoxels } = await import('../src/physics/raycast');
    const e = g.camera.position, d = g.player.forward;
    expect(raycastVoxels((a, b, c) => g.solid(a, b, c), e.x, e.y, e.z, d.x, d.y, d.z, g.stats.get('reach')))
      .toMatchObject({ x, y: y - 1, z, nx: 0, ny: 1, nz: 0 });
    const input = (g as Any).input;
    // The test suite's generic Input stub is a Proxy that ignores writes to its members.
    (g as Any).input = { hit: (action: string) => action === 'place', hitBy: () => 'mouse' };
    try { (g as Any).tryPlace(); } finally { (g as Any).input = input; }
    expect(g.player.hand).toEqual([]);
    expect(g.dw.get(...spire)).toBe(MAT.ice);
    expect(terrain.base(...spire)).toBe(MAT.ice);
    expect(terrain.exportEdits()).toContainEqual({
      chunk: [x >> 4, y >> 4, z >> 4], li: (x & 15) + 16 * ((y & 15) + 16 * (z & 15)),
      m: MAT.ice, kind: ExceptionKind.Placed,
    });
    const guardedAtRuntime = !squad.world.canCrushIce(...spire);
    expect(settle(g)).toBeNull();
    const { h } = await roundTrip(g);
    const restored = (h as Any).iceGuards.world;
    expect(guardedAtRuntime).toBe(true);
    expect(restored.canCrushIce(...spire)).toBe(false);
    expect(restored.crushIce(...spire)).toBe(false);
    expect(h.dw.get(...spire)).toBe(MAT.ice);
    expect(restored.crushIce(...naturalBelow)).toBe(true);
    expect(h.dw.get(...naturalBelow)).toBe(AIR);
    expect(h.dw.get(...spire)).toBe(MAT.ice);
  });

  it('relocates only an obstructed native ice-warden pose, preserving its wounds, edited terrain and the rest of the run', T, async () => {
    const { Game } = await import('../src/game/game');
    const { BASE_STATS } = await import('../src/core/stats');
    const seed = 3_597_105_381;
    const g = await calmGame(encodeSeed(seed)), squad = (g as Any).iceGuards;
    const guard = squad.guards[0], b = g.player.body, home = [b.x, b.y, b.z] as const;
    g.player.spawnAt(guard.homeX, squad.world.ground(guard.homeX, guard.homeZ + 10), guard.homeZ + 10);
    for (let i = 0; i < 80; i++) g.step();
    expect(guard.positioned).toBe(true);
    expect(guard.variant).toBe(2);

    const knee = guard.cells.findIndex((c: Any) => c.part === 'left' && c.y === 2);
    const outer = guard.cells.findIndex((c: Any) => c.part === 'torso' && c.y >= 16 && c.y <= 20 && Math.abs(c.x) < 1);
    expect(knee).toBeGreaterThanOrEqual(0);
    expect(outer).toBeGreaterThanOrEqual(0);
    guard.hit(knee, BASE_STATS.mining);
    const mark = guard.cell(outer);
    const block = [Math.floor(mark.x), Math.floor(mark.y), Math.floor(mark.z)] as const;
    expect(g.dw.get(...block)).toBe(AIR);
    g.dw.set(...block, MAT.ice);
    expect(squad.passable(guard, guard.x, guard.z, guard.yaw)).toBe(false);
    g.player.spawnAt(...home);
    expect(settle(g)).toBeNull();

    const first = g.snapshot(1000)!;
    const h = new Game({} as HTMLCanvasElement, encodeSeed(2));
    expect(h.resume(decodeRunSnapshot(encodeRunSnapshot(first))!)).toEqual({ ok: true });
    const second = h.snapshot(1000)!;
    const old = first.extra.iceGuards!.find(w => w.id === guard.id)!;
    const next = second.extra.iceGuards!.find(w => w.id === guard.id)!;
    const moved = Math.hypot(next.x - old.x, next.z - old.z);
    const loadedSquad = (h as Any).iceGuards, loaded = loadedSquad.guards[guard.id];
    expect(loaded.positioned).toBe(true);
    expect(loadedSquad.passable(loaded, loaded.x, loaded.z, loaded.yaw)).toBe(true);
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThanOrEqual(12 * Math.SQRT2);
    expect(next.legDamage).toEqual([[knee, BASE_STATS.mining]]);
    expect(h.dw.get(...block)).toBe(MAT.ice);
    expect({ ...second, extra: { ...second.extra,
      iceGuards: second.extra.iceGuards!.map(w => w.id === old.id ? { ...w, x: old.x, z: old.z } : w),
    } }).toEqual(first);

    expect((await roundTrip(h)).second).toEqual(second);
  });
  it('tunnels: the minimap\'s dug cells', T, async () => {
    const g = await calmGame(), x = g as Any;
    x.tunnels.dig(10, 150, 12); x.tunnels.dig(10, 151, 12); x.tunnels.dig(40, 150, 7);
    const { h } = await roundTrip(g);
    expect((h as Any).tunnels.exportCols()).toEqual(x.tunnels.exportCols());
  });

  it('releases: the projections released, per floor, with their tiers', T, async () => {
    const g = await calmGame(), x = g as Any;
    x.releases.record(1, 'doubt', 'red'); x.releases.record(1, 'fear'); x.releases.record(2, 'doubt', 'yellow');
    const { h } = await roundTrip(g);
    expect((h as Any).releases.exportState()).toEqual(x.releases.exportState());
    expect((h as Any).releases.lastTier(1)).toBe('black');
  });

  it('elderStory: the Elder\'s reading in progress, on the same being', T, async () => {
    const g = await calmGame(), x = g as Any;
    const e = beings(g)[0], page = elderBookPages()[0];
    const reading = new ElderReading(6, 2);
    x.elderStory = { reading, page, enemyId: e.id };
    const { h } = await roundTrip(g);
    const story = (h as Any).elderStory;
    expect(story.page).toBe(page);
    expect(story.reading.position).toBe(2);
    expect(story.reading.hasLeft).toBe(false);
    expect(story.enemyId).toBe(twin(h, e).id);
  });

  it('wanderLaps: a Wanderer\'s lap, on the same being', T, async () => {
    const g = await calmGame(), x = g as Any;
    const e = beings(g)[0];
    x.wanderLaps.set(e.id, WanderLap.from([true, 3, 5]));
    const { h } = await roundTrip(g);
    expect((h as Any).wanderLaps.get(twin(h, e).id).state()).toEqual([true, 3, 5]);
  });

  it('summoner: a summon\'s summoner, both ids remapped', T, async () => {
    const g = await calmGame(), x = g as Any;
    const [a, b] = beings(g);
    x.summoner.set(a.id, b.id);
    const { h } = await roundTrip(g);
    expect([...(h as Any).summoner]).toEqual([[twin(h, a).id, twin(h, b).id]]);
  });

  it('projectionSeq: a projection\'s spawn count', T, async () => {
    const g = await calmGame(), x = g as Any;
    const e = beings(g)[1];
    x.projectionSeq.set(e.id, 7);
    const { h } = await roundTrip(g);
    expect((h as Any).projectionSeq.get(twin(h, e).id)).toBe(7);
  });

  it('worm: the calm worm\'s state and its stream', T, async () => {
    const g = await calmGame(), x = g as Any;
    expect(x.worm).not.toBeNull();
    x.worm.walked = 17.5; x.worm.appearances = 2; x.worm.windows.push(4.25, 3.5); x.worm.tamed = true; x.worm.warmth = 3;
    for (let i = 0; i < 5; i++) x.wormRng.next();
    const { h } = await roundTrip(g);
    expect((h as Any).worm.saveState()).toEqual(x.worm.saveState());
    expect((h as Any).wormRng.state()).toEqual(x.wormRng.state());
  });

  it('worm: Continue preserves refuge and remaining active sand time without re-rolling', T, async () => {
    const g = await calmGame(), x = g as Any;
    x.worm.loadState({ ...x.worm.saveState(), state: 'dead', sanctuary: true, returnRemaining: 83.5 });
    const { h } = await roundTrip(g);
    expect((h as Any).worm.saveState()).toMatchObject({ state: 'dead', sanctuary: true, returnRemaining: 83.5 });
    expect((h as Any).wormRng.state()).toEqual(x.wormRng.state());
  });

  it('worm: a worm that is up refuses the save', T, async () => {
    const g = await calmGame(), x = g as Any;
    x.worm.state = 'cruise';
    expect(calmRefusal(g.calmView())).toBe('boss');
  });

  it('serpent: the rite\'s pickup is the same pickup after the resume', T, async () => {
    const g = await calmGame(), x = g as Any;
    const lying = x.pickups.list.filter((q: Any) => !q.taken);
    x.serpent = lying[lying.length - 1];
    const { h } = await roundTrip(g);
    const s = (h as Any).serpent;
    expect(s).toBeTruthy();
    expect([s.type, s.x, s.y, s.z, s.item?.id]).toEqual([x.serpent.type, x.serpent.x, x.serpent.y, x.serpent.z, x.serpent.item?.id]);
    expect((h as Any).pickups.list).toContain(s);
  });

  it('Kundalini: a completed profile gets one map pickup per new run, not again when continuing', T, async () => {
    const { kundaliniSpot } = await import('../src/game/chakra-ceremony');
    const g = await calmGame(), x = g as Any;
    const achievements = x.keeper.record.achievements;
    const available = () => x.pickups.list.filter((p: Any) => p.item?.id === KUNDALINI_ITEM && !p.taken);
    for (const chakra of CHAKRAS.slice(0, -1)) achievements[chakraAchievementId(chakra)] = 1;
    g.newRun('ABCD-EFGH');
    expect(available()).toHaveLength(0);

    const crown = CHAKRAS[CHAKRAS.length - 1]!;
    achievements[chakraAchievementId(crown)] = 1;
    achievements[CHAKRAS_ALL_ACHIEVEMENT] = 1;
    for (let run = 0; run < 2; run++) {
      g.newRun('ABCD-EFGH');
      expect(available()).toHaveLength(1);
      const start = x.startRoom();
      expect(available()[0]).toMatchObject(kundaliniSpot(start.hx, start.y0, start.hz));
      expect(g.inventory.copyCount(KUNDALINI_ITEM)).toBe(0);
    }
    const [reward] = available();
    expect(x.absorbPickup(reward)).toBe(true);
    expect(x.absorbPickup(reward)).toBe(false);
    expect(g.inventory.copyCount(KUNDALINI_ITEM)).toBe(1);

    x.hud.dismissBanner();
    expect(settle(g)).toBeNull();
    const snapshot = g.snapshot(1000);
    expect(snapshot).not.toBeNull();
    const decoded = decodeRunSnapshot(encodeRunSnapshot(snapshot!));
    expect(decoded).not.toBeNull();
    expect(g.resume(decoded!)).toEqual({ ok: true });
    expect(g.inventory.copyCount(KUNDALINI_ITEM)).toBe(1);
    expect(available()).toHaveLength(0);
  });

  it('rootsGuards: each Roots chest\'s draws continue where they were', T, async () => {
    const g = await calmGame(), x = g as Any;
    const r = x.rng.fork('test-guard');
    r.next(); r.next();
    x.rootsGuards.set('5,150,9', r);
    const { h } = await roundTrip(g);
    const back = (h as Any).rootsGuards.get('5,150,9');
    expect(back.state()).toEqual(r.state());
    expect(back.next()).toBe(r.next());
  });

  it('lavaSpent: the seconds of lavaWalk spent', T, async () => {
    const g = await calmGame();
    (g as Any).lavaSpent = 1.75;
    const { h } = await roundTrip(g);
    expect((h as Any).lavaSpent).toBe(1.75);
  });

  it.each(['continue', 'import'] as const)('Affirmation preserves its global successful-copy cooldown upon %s', T, async origin => {
    const { Game } = await import('../src/game/game');
    const g = await calmGame(), x = g as Any;
    expect(g.grant('affirmation')).toBe(true);
    expect(g.grant('rapport')).toBe(true);
    expect(g.grant('irimi')).toBe(true);
    const r = x.rooms.get(x.room);
    expect(r).toBeDefined();
    let placed = false;
    for (let z = r.z0; z < r.z0 + r.d && !placed; z++) for (let cx = r.x0; cx < r.x0 + r.w && !placed; cx++) {
      placed = x.placeItemBlock(cx, r.y0, z, MAT.stone, 'affirmation');
    }
    expect(placed).toBe(true);
    x.time += 0.25;
    expect(x.affirmationCooldownPart()).toEqual({ affirmationCooldownMs: 750 });
    g.player.hand = [MAT.brick, MAT.stone];
    g.player.restoreHandCharges([-3, 4]);
    const first = g.snapshot(1000)!;
    first.practices.items.push('irimi');
    expect(first.player.affirmationCooldownMs).toBe(750);
    const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ');
    const autosave = new RunAutosave(new MemoryRunStore(), () => 1000);
    await autosave.open();
    expect(await resumeSaved(decodeRunSnapshot(encodeRunSnapshot(first))!, { game: h, autosave, origin, runUnderWay: false })).toEqual({ ok: true });
    expect(h.snapshot(1000)!.player.affirmationCooldownMs).toBe(750);
    expect(h.inventory.copyCount('irimi')).toBe(1);
    expect(h.player.chargeAt(0)).toBe(-3);
    expect(h.player.chargeAt(1)).toBe(4);
    expect(h.snapshot(1000)!.player.handChargeVersion).toBe(2);
    const hx = h as Any, resumedAt = hx.time;
    expect(hx.affirmationCooldownPart()).toEqual({ affirmationCooldownMs: 750 });
    hx.time = resumedAt + 0.749;
    expect(hx.affirmationCooldownPart()).toEqual({ affirmationCooldownMs: 1 });
    hx.time = resumedAt + 0.75;
    expect(hx.affirmationCooldownPart()).toEqual({});
    const legacy = structuredClone(first);
    delete legacy.player.affirmationCooldownMs;
    expect(h.resume(decodeRunSnapshot(encodeRunSnapshot(legacy))!)).toEqual({ ok: true });
    expect(hx.affirmationCooldownPart()).toEqual({});
  });

  it('phase: a Lucid Dream is not saved, and the resumed game has no phase', T, async () => {
    const g = await calmGame(), x = g as Any;
    x.statuses.set('phase', 2.5);
    expect(g.phasing).toBe(true);
    const { h, first } = await roundTrip(g);
    expect(first.player.statuses.some(([id]: [string, number]) => id === 'phase')).toBe(false);
    expect(h.phasing).toBe(false);
    expect(h.phaseLeft).toBe(0);
  });

  it('stat sources: the blood slot and the Trickster\'s price (the maximum health follows)', T, async () => {
    const g = await calmGame(), x = g as Any;
    x.stats.add({ stat: 'maxHearts', layer: 'add', value: 1, source: BLOOD_SLOT_SOURCE });
    x.stats.add({ stat: 'maxHearts', layer: 'add', value: -1, source: TRICKSTER_SOURCE });
    x.stats.add({ stat: 'maxHearts', layer: 'add', value: 2, source: BLOOD_SLOT_SOURCE });
    const { h } = await roundTrip(g);
    expect((h as Any).stats.modsOf(BLOOD_SLOT_SOURCE)).toEqual(x.stats.modsOf(BLOOD_SLOT_SOURCE));
    expect((h as Any).stats.modsOf(TRICKSTER_SOURCE)).toEqual(x.stats.modsOf(TRICKSTER_SOURCE));
    expect(h.maxHp).toBe(g.maxHp);
  });

  it('the Roots\' book: the rooms entered decide the page at the end, as in the live run', T, async () => {
    const g = await calmGame(), x = g as Any;
    const book = x.roots.book;
    for (const room of book.layout.ring) book.enterRoom(room);
    book.enterRoom(book.layout.door);
    const { h } = await roundTrip(g);
    const back = (h as Any).roots.book;
    expect(back.exportState()).toEqual(book.exportState());
    // both runs would advance the page at their end
    expect(back.endRun()).toBe(book.endRun());
  });
});

describe('Wu Wei and the sea wildlife', () => {
  it('converts current sea wildlife only on the authored pickup, and keeps peace across Continue', { timeout: 120000 }, async () => {
    const { HARBOUR_RAY } = await import('../src/game/harbour-ray');
    const { HARBOUR_SHARK } = await import('../src/game/harbour-shark');
    const g = await calmGame();
    const x = g as Any;
    const fish = [HARBOUR_RAY, HARBOUR_SHARK].map(def => {
      const e = x.enemies.spawn(def, x.actors.newId(), -1, 150, 100, 150, def.hp!, def.speed, def.contactDamage, new Set(['marine']));
      e.faction = 'neutral'; e.spawning = 0; x.actors.add(e); return e;
    });
    fish[0].tags.add('reef:9');
    x.intentTouch(fish[0].id, fish[0].maxHp, 0, 0, 'intent', 'intent', 'positive', true);
    expect(x.marineAllies.has('reef:9')).toBe(true);
    x.harbour.restore([1, 10]); // both legacy and appended ray IDs survive the file parser
    const p = x.pickups.list.find((q: Any) => q.outerRewardId === 'port:freediving');
    expect(p).toBeDefined();
    expect(x.absorbPickup(p)).toBe(true);
    expect(fish.map(e => e.faction)).toEqual(['self', 'self']);
    expect(x.marinePeace).toBe(true);
    expect(settle(g)).toBeNull();
    const { h, first } = await roundTrip(g);
    expect(first.story.lists.marineAllies).toEqual(['reef:9']);
    expect(first.extra.harbourSpent).toEqual([1, 10]);
    expect((h as Any).marineAllies.has('reef:9')).toBe(true);
    expect(first.story.flags.marinePeace).toBe(true);
    expect((h as Any).marinePeace).toBe(true);
  });
});

describe('sustained pursuit at the native ice castle', () => {
  it.each([19, 42, 16])('south defenders reach the player after making their own tracks (seed %i)', { timeout: 60000 }, async seed => {
    const g = await calmGame(encodeSeed(seed)), squad = (g as Any).iceGuards;
    const terrain = g.dw.terrain!, x = terrain.cx + .5, z = terrain.cz - 1584.5;
    const p = { x, z, y: squad.world.ground(x, z) };
    for (let frame = 0; frame < 800; frame++) squad.tick(.05, p);
    for (const guard of squad.guards.slice(0, 4)) {
      expect(guard.state).toBe('standing');
      expect(Math.hypot(guard.x - x, guard.z - z), 'south defender ' + guard.id).toBeLessThan(12);
    }
    if (seed === 19 || seed === 42) {
      // This distant flank used to stop more than 70 blocks out, still fully alerted.
      const flank = squad.guards[7];
      expect(Math.hypot(flank.x - x, flank.z - z)).toBeLessThan(35);
    }
  });
});

it('takes one exterior claim from a true defeat through pickup, alchemy, Continue and New Run', { timeout: 120000 }, async () => {
  const { HARBOUR_SHARK } = await import('../src/game/harbour-shark');
  const g = await calmGame(encodeSeed(42));
  const tag = 'shark:3', claim = 'harbour-shark:shark:3';
  const defeat = (game: GameT) => {
    const x = game as Any, b = game.player.body, def = HARBOUR_SHARK;
    const e = x.enemies.spawn(def, x.actors.newId(), -1, b.x + .2, b.y, b.z, def.hp!, def.speed, def.contactDamage, new Set(['marine', tag]));
    x.initMarine(e); x.actors.add(e);
    const before = x.pickups.list.filter((p: Any) => p.type === 'part' && p.carried?.source === def.id).length;
    x.intentTouch(e.id, e.maxHp * 20, 0, 0, 'intent', 'intent', 'negative', true);
    expect(e.alive).toBe(false);
    const after = x.pickups.list.filter((p: Any) => p.type === 'part' && p.carried?.source === def.id);
    return after.slice(before);
  };
  const x = g as Any;
  const [part] = defeat(g);
  expect(part?.carried?.source).toBe(HARBOUR_SHARK.id);
  part.delay = 0;
  x.touchPickups();
  expect(g.player.active).toBe(part.carried);
  const a = g.dw.terrain!.biomes.outerLandmarks!.port!.stations!.find(p => p.kind === 'laboratory')!;
  const y = g.dw.terrain!.surfaceY + a.d;
  x.feedLab(a.x, y, a.z);
  expect(x.labAt(a.x, y, a.z).bulb).toEqual([part.carried]);
  x.hitLab(a.x, y, a.z, 'negative');
  expect(x.pickups.list.some((p: Any) => p.type === 'flask' && p.carried?.potion !== 'plain-tonic')).toBe(true);
  expect(settle(g)).toBeNull();
  const { h, first } = await roundTrip(g);
  expect(first.extra.exteriorPartClaims).toEqual([claim]);
  expect(defeat(h)).toEqual([]);
  h.newRun(encodeSeed(42));
  expect((h as Any).exteriorPartClaims.size).toBe(0);
  expect(defeat(h)).toHaveLength(1);
});

describe('companion heart offer after four closed rooms (#903)', () => {
  const T = { timeout: 60000 };

  /** A companion of `source` in the player's room, four closed rooms behind it, at `slot` of the stable order. */
  async function companion(g: GameT, source: string, slot: number, offset: number) {
    const { countAllyRoom } = await import('../src/game/ally-gifts');
    const x = g as Any, b = g.player.body, r = x.rooms.get(g.player.room);
    x.nextAllyGiftSlot = slot;
    const ally = x.spawnEnemy(source, r, 240, b.x + offset, b.y, b.z + 0.3);
    ally.spawning = 0;
    x.convert(ally);
    for (const id of [...x.rooms.keys()].slice(0, 4) as number[]) countAllyRoom(ally.allyGifts, id, ally.allyGifts.joinedMs + 1);
    return ally;
  }

  /** A Listener beside the player, unmet, in the player's room. */
  async function listener(g: GameT) {
    const { PRESENCE_BY_ID } = await import('../src/content/presences');
    const x = g as Any, b = g.player.body;
    const e = x.enemies.spawn(PRESENCE_BY_ID.get('listener')!, x.actors.newId(), g.player.room, b.x + 1.6, b.y, b.z, 1, 0, 0, new Set(['presence']));
    e.faction = 'neutral';
    e.spawning = 0;
    x.actors.add(e);
    return e;
  }

  const hearts = (g: GameT, id: string) => (g as Any).pickups.list.filter((p: Any) => !p.taken && p.carried?.id === id).length;

  it('offers the heart every time, with no roll, for a lone companion with four closed rooms', { timeout: 120000 }, async () => {
    for (const seed of ['ABCD-EFGH', 'WXYZ-2345', 'QRST-6789', 'KLMN-1357', 'BCDF-2468', 'GHJK-9753']) {
      const g = await calmGame(seed), x = g as Any;
      const ally = await companion(g, 'doubt', 0, 1.5);
      const e = await listener(g);
      expect(g.player.hand.some((p: Any) => p?.kind === 'heart'), seed).toBe(false);
      x.updatePresences();
      expect(ally.allyGifts.exchanges, seed).toEqual([`${e.room}:listener:heart`]);
      expect(ally.allyGifts.given, seed).toEqual(['heart']);
      expect(hearts(g, 'doubt.heart'), seed).toBe(1);
    }
  });

  it('gives exactly one heart, from the first eligible companion in slot order', T, async () => {
    const g = await calmGame('ABCD-EFGH'), x = g as Any;
    const later = await companion(g, 'doubt', 1, 1.2); // listed first, but its slot is second
    const first = await companion(g, 'critic', 0, 1.8);
    await listener(g);
    x.updatePresences();
    expect(first.allyGifts.given).toEqual(['heart']);
    expect(later.allyGifts.given).toEqual([]);
    expect(later.allyGifts.exchanges).toEqual([]);
    expect(hearts(g, 'critic.heart')).toBe(1);
    expect(hearts(g, 'doubt.heart')).toBe(0);
    x.updatePresences();
    expect(hearts(g, 'critic.heart')).toBe(1);
  });

  it('does not give a second heart for the same demand once the first companion has answered it', T, async () => {
    const g = await calmGame('ABCD-EFGH'), x = g as Any;
    const later = await companion(g, 'doubt', 1, 1.2);
    const first = await companion(g, 'critic', 0, 1.8);
    await listener(g);
    x.updatePresences();
    for (const p of x.pickups.list) if (p.carried?.id === 'critic.heart') p.taken = true; // the gift is lost before the Listener is met
    x.updatePresences();
    expect(first.allyGifts.given).toEqual(['heart']);
    expect(later.allyGifts.given).toEqual([]);
    expect(hearts(g, 'doubt.heart')).toBe(0);
  });
});

it('unexpected pickup markers survive actual Continue and cannot roll again', { timeout: 60000 }, async () => {
  const g=await calmGame(), x=g as Any;
  expect(g.grant('serendipity')).toBe(true);
  const b=g.player.body;
  const p=x.pickups.add('key',b.x+2,b.y,b.z,x.room);
  p.unexpectedSpent=true;
  g.player.gain({potion:'meal-small',unexpectedSpent:true});
  const {h,first}=await roundTrip(g);
  expect(first.things.pickups.some(q=>q.type==='key'&&q.unexpectedSpent)).toBe(true);
  expect(first.player.hand.some(c=>typeof c!=='number'&&c.unexpectedSpent)).toBe(true);
  const y=h as Any, restored=y.pickups.list.find((q:Any)=>q.type==='key'&&q.unexpectedSpent);
  expect(restored).toBeTruthy();
  expect(h.player.hand.some(c=>typeof c!=='number'&&c.unexpectedSpent)).toBe(true);
  const before=y.pickups.list.length;
  expect(y.absorbPickup(restored)).toBe(true);
  expect(y.pickups.list.length).toBe(before);
});

describe('the Roots home kitchen and its one prepared meal', () => {
  it.each(['continue', 'import'] as const)('does not respawn the picked-up meal on %s and keeps the remaining cook allowance', { timeout: 120000 }, async origin => {
    const { Game } = await import('../src/game/game');
    const { PART_BY_ID } = await import('../src/content/parts');
    const g = await calmGame(encodeSeed(42)), x = g as Any;
    const k = x.floors.get(0).kitchen;
    expect(k).toBeTruthy();
    const meals = (game: GameT) => (game as Any).pickups.list.filter((p: Any) => !p.taken && p.room === k.room && p.type === 'flask' && ['meal-small', 'meal-hearty'].includes(p.carried?.potion));
    const initial = meals(g);
    expect(initial.map((p: Any) => p.carried.potion)).toEqual(['meal-hearty']);
    const hearty = initial[0];
    g.player.spawnAt(hearty.x, k.y, hearty.z);
    x.touchPickups();
    expect(meals(g)).toEqual([]);
    expect(g.player.hand).toContainEqual({ potion: 'meal-hearty' });
    g.player.gain(PART_BY_ID.get('doubt.flesh')!);
    x.cookAt(k.x, k.y, k.z);
    expect(x.kitchens.get(x.dw.idx(k.x, k.y, k.z)).cooks).toBe(2);
    expect(g.player.hand).toContainEqual({ potion: 'meal-small' });
    g.player.activeSlot = g.player.hand.findIndex(p => typeof p === 'object' && 'potion' in p && p.potion === 'meal-hearty');
    g.player.hp = Math.max(1, g.maxHp - 4);
    const hurt = g.player.hp;
    x.drink();
    expect(g.player.hp).toBeGreaterThan(hurt);
    expect(g.player.hand).not.toContainEqual({ potion: 'meal-hearty' });
    expect(settle(g)).toBeNull();
    const s = decodeRunSnapshot(encodeRunSnapshot(g.snapshot(1000)!))!;
    const h = new Game({} as HTMLCanvasElement, encodeSeed(1));
    const autosave = new RunAutosave(new MemoryRunStore(), () => 1000);
    await autosave.open();
    expect(await resumeSaved(s, { game: h, autosave, origin, runUnderWay: false })).toEqual({ ok: true });
    expect(meals(h)).toEqual([]);
    expect(h.player.hand).not.toContainEqual({ potion: 'meal-hearty' });
    expect(h.player.hand).toContainEqual({ potion: 'meal-small' });
    expect(h.player.hp).toBe(g.player.hp);
    expect((h as Any).kitchens.get(h.dw.idx(k.x, k.y, k.z)).cooks).toBe(2);
  });
});

describe('laboratory welcome gift in actual Game', () => {
  it.each(['continue','import'] as const)('collects a first gift, never recreates it on %s', {timeout:120000}, async origin => {
    const {Game}=await import('../src/game/game');
    const {laboratoryGiftSpot, laboratoryStations, rollLaboratoryGift}=await import('../src/game/laboratory-gift');
    const g=await calmGame(encodeSeed(42));
    const x=g as Any;
    for(let k=1;k<=4;k++) { x.carve(k); x.activate(k); }
    const f=x.floors.get(4), station=f.laboratory;
    const r=x.rooms.get(station.room);
    const spot=laboratoryGiftSpot(station,r,g.player.body,{solid:(a,b,c)=>x.solid(a,b,c),element:(a,b,c)=>x.elementAt(a+.5,b+.01,c+.5)!==null})!;
    expect(spot).toBeTruthy();
    const gifts=(game:GameT, room:number)=>game.pickups.list.filter(p=>!p.taken&&p.type==='flask'&&p.room===room);
    g.player.spawnAt(spot.x,spot.y,spot.z);
    const before=gifts(g,r.id).length;
    x.trackPlace(0);
    expect(x.visited.has(r.id)).toBe(true);
    const offered=gifts(g,r.id);
    expect(offered.length-before).toBeGreaterThanOrEqual(1);
    const p=offered.find(q=>(q.carried as Any)?.potion===rollLaboratoryGift(x.rng,station,true))!;
    expect(p).toBeTruthy();
    expect(x.labAt(station.x,station.y,station.z).brews).toBe(3);
    g.player.spawnAt(p.x,p.y,p.z);
    x.touchPickups();
    expect(p.taken).toBe(true);
    expect(g.player.active).toEqual(p.carried);
    const start=f.rooms.find((v:Any)=>v.type==='start');
    g.player.spawnAt(start.x0+6.5,start.y0,start.z0+3.5);
    x.trackPlace(0);
    expect(settle(g)).toBeNull();
    const saved=g.snapshot(1000)!;
    const h=new Game({} as HTMLCanvasElement,'ZZZZ-ZZZZ');
    const autosave=new RunAutosave(new MemoryRunStore(),()=>1000);
    await autosave.open();
    expect(await resumeSaved(decodeRunSnapshot(encodeRunSnapshot(saved))!,{game:h,autosave,origin,runUnderWay:false})).toEqual({ok:true});
    const y=h as Any;
    const prior=gifts(h,r.id).length;
    h.player.spawnAt(spot.x,spot.y,spot.z);
    y.trackPlace(0);
    expect(gifts(h,r.id)).toHaveLength(prior);
    expect(h.player.active).toEqual(p.carried);
    expect(y.labAt(station.x,station.y,station.z).brews).toBe(3);
    const second=y.floors.get(2).laboratory;
    const room2=y.rooms.get(second.room);
    const spot2=laboratoryGiftSpot(second,room2,h.player.body,{solid:(a,b,c)=>y.solid(a,b,c),element:(a,b,c)=>y.elementAt(a+.5,b+.01,c+.5)!==null})!;
    const expected=laboratoryStations(y.floors.get(2)).filter(s=>s.room===room2.id).filter(s=>rollLaboratoryGift(y.rng,s,false)).length;
    const prior2=gifts(h,room2.id).length;
    h.player.spawnAt(spot2.x,spot2.y,spot2.z);
    y.trackPlace(0);
    expect(gifts(h,room2.id).length-prior2).toBe(expected);
  });
  it('counts an extra laboratory on floor one and does not backfill a legacy visited room', {timeout:120000}, async () => {
    const {Game}=await import('../src/game/game');
    const {RunRandom}=await import('../src/core/rng');
    const {EXTRA_STATION_CHANCE}=await import('../src/world/floor');
    const {laboratoryGiftSpot,rollLaboratoryGift}=await import('../src/game/laboratory-gift');
    const seed=Array.from({length:200},(_,i)=>i+1).find(n=>{
      const rng=new RunRandom(n).fork('floor',1,'extra');
      return rng.chance(EXTRA_STATION_CHANCE)&&rng.pick(['laboratory','kitchen'])==='laboratory';
    })!;
    const g=await calmGame(encodeSeed(seed));
    const x=g as Any;
    x.carve(1); x.activate(1); x.carve(2); x.activate(2);
    const station=x.floors.get(1).extra;
    expect(station?.kind).toBe('laboratory');
    const r=x.rooms.get(station.room);
    const snapshot=g.snapshot(1000)!;
    const spot=laboratoryGiftSpot(station,r,g.player.body,{solid:(a,b,c)=>x.solid(a,b,c),element:(a,b,c)=>x.elementAt(a+.5,b+.01,c+.5)!==null})!;
    const flasks=(game:GameT,room:number)=>game.pickups.list.filter(p=>!p.taken&&p.type==='flask'&&p.room===room);
    g.player.spawnAt(spot.x,spot.y,spot.z);
    x.trackPlace(0);
    expect(flasks(g,r.id).map(p=>p.carried)).toContainEqual({potion:rollLaboratoryGift(x.rng,station,true)});
    const untouched=g.snapshot(2000)!;
    const loaded=new Game({} as HTMLCanvasElement,'ZZZZ-ZZZZ');
    expect(loaded.resume(decodeRunSnapshot(encodeRunSnapshot(untouched))!)).toEqual({ok:true});
    expect(flasks(loaded,r.id).map(p=>p.carried)).toEqual(flasks(g,r.id).map(p=>p.carried));
    (loaded as Any).trackPlace(0);
    expect(flasks(loaded,r.id)).toHaveLength(flasks(g,r.id).length);
    snapshot.rooms.visited.push(r.id);
    const h=new Game({} as HTMLCanvasElement,'ZZZZ-ZZZZ');
    expect(h.resume(decodeRunSnapshot(encodeRunSnapshot(snapshot))!)).toEqual({ok:true});
    const y=h as Any;
    h.player.spawnAt(spot.x,spot.y,spot.z);
    y.trackPlace(0);
    expect(flasks(h,r.id)).toHaveLength(0);
    const second=y.floors.get(2).laboratory;
    const room2=y.rooms.get(second.room);
    const spot2=laboratoryGiftSpot(second,room2,h.player.body,{solid:(a,b,c)=>y.solid(a,b,c),element:(a,b,c)=>y.elementAt(a+.5,b+.01,c+.5)!==null})!;
    h.player.spawnAt(spot2.x,spot2.y,spot2.z);
    y.trackPlace(0);
    const {laboratoryStations}=await import('../src/game/laboratory-gift');
    const expected=laboratoryStations(y.floors.get(2)).filter(s=>s.room===room2.id).filter(s=>rollLaboratoryGift(y.rng,s,false)).length;
    expect(flasks(h,room2.id)).toHaveLength(expected);
  });

});


it('keeps the fixed input trace and snapshot identical across graphics edits', { timeout: 120000 }, async () => {
  const { QualityAdapter } = await import('../src/render/quality-adapter');
  async function trace(adaptive: boolean) {
    const g = await calmGame(encodeSeed(1341));
    const gl = { drawingBufferWidth: 0, drawingBufferHeight: 0, isContextLost: () => false };
    const renderer = {
      getContext: () => gl,
      setDrawingBufferSize(w: number, h: number, r: number) {
        gl.drawingBufferWidth = Math.floor(w * r);
        gl.drawingBufferHeight = Math.floor(h * r);
      },
    };
    const q = new QualityAdapter(renderer as unknown as import('three').WebGLRenderer, vi.fn(), false);
    if (adaptive) {
      Object.assign(g, { quality: q });
      g.resize();
      q.edit(false, 3);
      expect(q.percent).toBe(75);
    }
    play(g);
    for (let i = 0; i < 30; i++) {
      if (adaptive && i % 10 === 0) q.edit(i === 20, i / 10);
      g.step(1 / 60);
    }
    expect(settle(g)).toBeNull();
    const snapshot = g.snapshot(1000)!;
    snapshot.header.runId = 'trace';
    return snapshot;
  }
  const baseline = await trace(false);
  const changed = await trace(true);
  for (const part of Object.keys(baseline) as (keyof RunSnapshot)[]) expect(changed[part], part).toEqual(baseline[part]);
});

describe('the Roots call survives the ordinary save and file parser', () => {
  it.each(['ABCD-EFGH', 'S2AA-AABL', 'F6AA-AAAB'])('keeps new gift provenance and never adopts an unrelated pickup (%s)', { timeout: 120000 }, async seed => {
    const { Game } = await import('../src/game/game');
    const { ACHIEVEMENTS } = await import('../src/content/achievements');
    const { defaultMeta, noStore } = await import('../src/game/meta');
    const meta = defaultMeta();
    meta.achievements = Object.fromEntries(ACHIEVEMENTS.slice(0, 50).map(a => [a.id, 1000]));
    const g = new Game({} as HTMLCanvasElement, seed, { meta, store: noStore }), a = g as Any;
    expect(settle(g)).toBeNull();
    const f = a.floors.get(0);
    const start = f.rooms.find((r: Any) => r.type === 'start');
    expect(a.doors.list.filter((d: Any) => d.rooms.includes(start.id)).every((d: Any) => d.open === 1)).toBe(true);
    const gift = a.pickups.list.find((p: Any) => p.rootsGift && p.type === 'key');
    expect(gift).toBeTruthy();
    a.pickups.take(gift);
    const c = a.chests.find((c: Any) => !c.opened && c.spec.draws && !c.spec.meditation && a.rooms.get(c.spec.room)?.floor === 0);
    expect(c).toBeTruthy();
    a.openChest(c, 0);
    a.updateSpits(10);
    const chestGifts = a.pickups.list.filter((p: Any) => p.rootsGift && !p.taken && p.room === c.spec.room);
    expect(chestGifts.length).toBeGreaterThan(0);
    expect(chestGifts.every((p: Any) => a.call.holds(p))).toBe(true);
    const b = g.player.body;
    const unrelated = a.pickups.add('flask', b.x + 5, b.y, b.z, start.id, null, 0, { potion: 'plain-tonic' });
    expect(a.call.holds(unrelated)).toBe(false);
    const first = g.snapshot(1000)!;
    expect(first.things.pickups.filter(p => p.rootsGift).length).toBeGreaterThan(0);
    const parsed = decodeRunSnapshot(encodeRunSnapshot(first))!;
    const h = await calmGame(), next = h as Any;
    expect(h.resume(parsed)).toEqual({ ok: true });
    const still = next.pickups.list.filter((p: Any) => !p.taken && p.rootsGift);
    expect(still.length).toBe(first.things.pickups.filter(p => p.rootsGift).length);
    expect(still.every((p: Any) => next.call.holds(p))).toBe(true);
    expect(next.pickups.list.some((p: Any) => !p.taken && p.type === 'flask' && !p.rootsGift && p.carried?.potion === 'plain-tonic' && !next.call.holds(p))).toBe(true);
  });
});
