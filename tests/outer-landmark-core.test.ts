import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { captureWorld, restoreWorld } from '../src/save/run-world';
import { createBus } from '../src/game/events';
import { ItemPools } from '../src/items/pool';
import { ITEMS } from '../src/content/items';
import { Mountains } from '../src/world/mountains';
import { outerChestAnchors, type OuterLandmarks, type OuterLandmarkFactory } from '../src/world/outer-landmark';
import { VoxelWorld } from '../src/world/world';
import { SURFACE_Y } from '../src/world/floor';
import { sampleSnapshot } from './helpers/run-snapshot';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try { ({ Game } = await import('../src/game/game')); }
  finally { vi.unstubAllGlobals(); }
});

const Y = SURFACE_Y, X = 1633, Z = 89;
const IDs = ['desert:gallery-test', 'desert:treasury-test'] as const;
const fixture: OuterLandmarkFactory = () => ({
  desert: {
    entrance: { x: X + 1, z: Z - 2, d: 9 },
    chests: [{ id: IDs[1], x: X + 4, d: 9, z: Z, keys: 3 }, { id: IDs[0], x: X, d: 9, z: Z, keys: 2 }],
    structure: {
      key: 'desert-test', x0: X - 4, x1: X + 8, z0: Z - 3, z1: Z + 3, d0: 6, d1: 12,
      at(x, d) { return d <= 8 ? MAT.stone : x === X - 1 ? MAT.brick : AIR; },
    },
  },
});

function world(outer?: OuterLandmarkFactory, gen = 51) {
  const w = new VoxelWorld(64, 256, 64);
  w.terrain = new Mountains(new RunRandom(42, gen).fork('mountains'), 32, 32, Y, w, outer);
  return w;
}

type Rig = ReturnType<typeof rig>;
function rig(w: VoxelWorld) {
  const add = vi.fn((_spec, _angle, _tight) => ({ marker: 'model' }));
  const remove = vi.fn(), loot = vi.fn((type: string) => ({ type, x: X, y: Y + 10, z: Z }));
  const make = () => ({ keys: 1, eyeHeight: 1.6, body: { x: X - 0.25, y: Y + 9, z: Z + 0.5 } });
  const g = Object.assign(Object.create(Game.prototype), {
    dw: w, world: w, player: make(), chests: [], doors: { list: [] }, rooms: new Map(), branchGifts: [],
    chestViews: { add, remove, open: () => 0.1 }, pickups: { add: loot, list: [] },
    checkpointMark: { place: vi.fn() }, bus: createBus(), hud: { toast: vi.fn(), shake: vi.fn() },
    particles: { burst: vi.fn() }, spits: [], potions: { lockDiscount: () => 0 },
    rng: new RunRandom(42), stats: { get: () => 0 }, pools: new ItemPools(ITEMS),
    kitchens: new Map(), labs: new Map(), chestFacing: () => ({ angle: 0, tight: false }),
    ejectReward: vi.fn(), room: -1,
  });
  const checks = { add, remove, loot, game: g };
  return checks;
}

function dungeonDummy(r: Rig) {
  const view = { marker: 'dungeon' };
  const entry = { spec: { x: 1, y: Y - 30, z: 1, room: 1, keys: 0, item: null }, view, opened: false, refused: false };
  r.game.chests.push(entry);
  return entry;
}

describe('outer landmark scaffolding (no production activation)', () => {
  it('uses the same authoritative formula for chunk painting and edit reconstruction', () => {
    const w = world(fixture);
    const t = w.terrain!;
    expect([...outerChestAnchors(t.biomes.outerLandmarks)].map(c => c.id)).toEqual(IDs);
    expect(t.base(X, Y + 9, Z)).toBe(MAT.chest);
    expect(w.get(X, Y + 9, Z)).toBe(MAT.chest);
    expect(w.get(X, Y + 8, Z)).not.toBe(AIR);
    expect(w.elemAt(X, Y + 9, Z)).toBe(0);
  });

  it('rejects duplicate or unowned anchor IDs and cells', () => {
    const invalid = (alter: (p: NonNullable<OuterLandmarks['desert']>) => NonNullable<OuterLandmarks['desert']>) =>
      () => world(ctx => ({ desert: alter(fixture(ctx).desert!) }));
    expect(invalid(p => ({ ...p, chests: [p.chests[0], p.chests[0]] }))).toThrow('duplicated');
    expect(invalid(p => ({ ...p, chests: [{ ...p.chests[0], id: 'ice:bad' }] }))).toThrow('duplicated');
    expect(invalid(p => ({ ...p, chests: [{ ...p.chests[0], x: X + 100 }] }))).toThrow('duplicated');
    expect(invalid(p => ({ ...p, chests: [p.chests[0], { ...p.chests[0], id: 'desert:other' }] }))).toThrow('duplicated');
  });

  it.each([50, 51])('v%i stays on legacy terrain without an explicit factory and restores a fieldless slot', gen => {
    const w = world(undefined, gen), t = w.terrain!;
    expect(t.biomes.outerLandmarks).toBeUndefined();
    expect(t.biomes.structures.map(s => s.key)).toEqual(['village', 'temple']);
    expect([...outerChestAnchors(t.biomes.outerLandmarks)]).toEqual([]);
    const home = t.biomes.village;
    expect(t.base(home.x, Y + 2, home.z)).toBe(MAT.crate);
    expect(w.get(X, Y + 9, Z)).not.toBe(MAT.chest);
    const snapshot = sampleSnapshot(), legacy = decodeRunSnapshot(encodeRunSnapshot({
      ...snapshot, header: { ...snapshot.header, genVersion: gen },
    }))!;
    expect(legacy?.things.openedOuterChests).toBeUndefined();
    const r = rig(w), ordinary = dungeonDummy(r);
    r.game.registerOuterChests();
    r.game.restoreThings({ ...legacy, things: { ...legacy.things, pickups: [], respawn: null } });
    expect(r.game.chests).toEqual([ordinary]);
  });

  it('runs real key spending, blocks proximity through a wall, and never opens again after replay', () => {
    const w = world(fixture), r = rig(w), g = r.game;
    const ordinary = dungeonDummy(r);
    g.registerOuterChests();
    expect(r.add).toHaveBeenCalledTimes(2);
    // Across the solid wall, no payment or refusal even with enough keys.
    g.player.keys = 2;
    g.touchChests();
    expect(g.player.keys).toBe(2);
    expect(g.chests[1].refused).toBe(false);
    // Walk into the room short one key.
    g.player.body.x = X + 1.55; g.player.keys = 1;
    g.touchChests();
    expect(g.player.keys).toBe(1);
    expect(g.chests[1].refused).toBe(true);
    // Move away to reset refusal, walk back with exact funds, then allow the ordinary animation to finish.
    g.player.body.z += 4; g.touchChests(); g.player.body.z -= 4; g.player.keys = 2;
    const lootBefore = g.rng.streamState('loot');
    g.touchChests(); g.touchChests(); g.updateSpits(5);
    expect(g.player.keys).toBe(0);
    expect(g.chests[1].opened).toBe(true);
    expect(g.rng.streamState('loot')).toEqual(lootBefore);
    expect(w.get(X, Y + 9, Z)).toBe(AIR);
    expect(w.get(X + 4, Y + 9, Z)).toBe(MAT.chest);
    expect(g.outerChestSupportAt(X + 4, Y + 8, Z)).toBe(true);
    expect(ordinary.opened).toBe(false);
    const sample = sampleSnapshot();
    const replay = decodeRunSnapshot(encodeRunSnapshot({
      ...sample,
      world: captureWorld({ w, floors: [], stories: [], terrain: w.terrain }),
      things: { ...sample.things, chests: [{ opened: false, refused: true }], pickups: [], openedOuterChests: [IDs[0]] },
    }))!;
    const restored = world(fixture), rr = rig(restored);
    rr.game.registerOuterChests();
    const lateDungeon = dungeonDummy(rr);
    expect(restoreWorld(restored, replay.world).ok).toBe(true);
    rr.game.restoreThings(replay);
    expect(lateDungeon.refused).toBe(true); // ordinary order unchanged despite different registry order
    expect(rr.game.chests[0].opened).toBe(true);
    expect(rr.game.chests[1].opened).toBe(false);
    expect(restored.get(X, Y + 9, Z)).toBe(AIR);
    rr.game.player.keys = 5; rr.game.player.body.x = X + 1.55;
    rr.game.touchChests(); rr.game.updateSpits(5);
    expect(rr.game.player.keys).toBe(5);
    expect(rr.loot).not.toHaveBeenCalled();
  });

  it('rejects save records with an invalid or repeated ID', () => {
    for (const openedOuterChests of [['__proto__'], [IDs[0], IDs[0]], ['anOldUnownedId']]) {
      const s = sampleSnapshot();
      expect(decodeRunSnapshot(encodeRunSnapshot({ ...s, things: { ...s.things, openedOuterChests } }))).toBeNull();
    }
  });
});
