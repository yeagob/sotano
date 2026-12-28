import { ITEM_BY_ID } from '../src/content/items';
// A positive intention that hits a closed chest opens it, as touching it does (issue #1087). A chest is an unbreakable
// block (MAT.chest), so the intention's own voxel ray reaches it through no wall, and Game's intentHitsBlock opens it
// through the same rules as touchChests (useChest). Game's methods run on a stand-in object (Object.create(Game.prototype))
// that holds only what they read; the real Intents flies the shot and the real chest rules decide.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { AIR, MAT } from '../src/content/materials';
import { createBus } from '../src/game/events';
import { Intents, intentFromStats } from '../src/combat/intents';
import type { Polarity } from '../src/combat/polarity';
import { BASE_STATS } from '../src/core/stats';
import { RunRandom } from '../src/core/rng';
import type { ChestSpec } from '../src/world/floor';

const { sounds } = vi.hoisted(() => ({ sounds: [] as string[] }));

vi.mock('../src/audio/sfx', () => {
  // every cue is recorded, so a test can say which sounds a hit made
  const recorder = new Proxy({}, { get: (_t, name) => () => { sounds.push(String(name)); } });
  return { sfx: recorder, sfx2: recorder, sfx3: recorder, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 120_000);

type GameInternals = {
  intentHitsBlock(hit: { x: number; y: number; z: number }, mining: number, polarity: Polarity): boolean;
  touchChests(): void;
  updateSpits(dt: number): void;
};

/** The chest sits in its own cell; the shot flies along +x through the cell in front of it at y 1, z 3. */
const CHEST = { x: 4, y: 1, z: 3 };
const WALL = { x: 2, y: 1, z: 3 };
const key = (x: number, y: number, z: number) => `${x},${y},${z}`;

/** A player `near` the chest (touching it) or far from it (the hit is the approach), a shot of `polarity`, and the chest. */
function rig(opts: { keys: number; polarity: Polarity; near?: boolean; spec?: Partial<ChestSpec> }) {
  const blocks = new Map<string, number>([[key(CHEST.x, CHEST.y, CHEST.z), MAT.chest]]);
  const world = {
    get: (x: number, y: number, z: number) => blocks.get(key(x, y, z)) ?? AIR,
    set: vi.fn((x: number, y: number, z: number, id: number) => { blocks.set(key(x, y, z), id); }),
    idx: (x: number, y: number, z: number) => key(x, y, z),
    inside: () => true,
    damaged: new Map<string, number>(),
  };
  const spec: ChestSpec = { room: 0, x: CHEST.x, y: CHEST.y, z: CHEST.z, keys: 2, item: null, ...opts.spec };
  const chest = { spec, opened: false, refused: false, view: {} };
  const bus = createBus();
  const chestOpen = vi.fn();
  const blockDamage = vi.fn();
  bus.on('chestOpen', { priority: 100, source: 'test', fn: chestOpen });
  bus.on('blockDamage', { priority: 100, source: 'test', fn: blockDamage });
  const hud = {
    toast: vi.fn(), toastWithNotices: vi.fn(), shake: vi.fn(), tollOpen: false, bannerOpen: false, sanctuaryOpen: false,
    sanctuary: { show: vi.fn(() => { hud.sanctuaryOpen = true; }) },
  };
  const chestViews = { open: vi.fn(() => 0), remove: vi.fn() };
  const pickups = { add: vi.fn(() => ({})), launch: vi.fn() };
  const player = { keys: opts.keys, eyeHeight: 1.6, body: near(opts.near) };
  const g = Object.assign(Object.create(Game.prototype), {
    runItemById: new Map(ITEM_BY_ID),
    realm: 'dungeon',
    world,
    bus,
    chests: [chest],
    spits: [] as { t: number; run: () => void }[],
    rng: new RunRandom(7),
    player,
    hud,
    chestViews,
    pickups,
    particles: { burst: vi.fn() },
    stats: { get: () => 0 },
    potions: { lockDiscount: () => 0, spendLock: () => null },
    input: { modal: false, device: 'gamepad', unlockFor() {}, release() {}, lock() {}, resume() {} },
    pools: { drawRuntime: () => null, isTaken: () => false },
    inventory: { items: [] },
    keeper: { unlocked: () => false },
    polarityHint: { idle: () => false, mended: () => {} },
    ejectReward: vi.fn(),
  });
  const intents = new Intents(new THREE.Scene(), {
    solid: (x, y, z) => world.get(x, y, z) !== AIR,
    hitBlock: (h, s) => (g as unknown as GameInternals).intentHitsBlock(h, s.mining, s.polarity),
    tier: () => Infinity,
    debrisAt: () => -1,
    hitDebris: () => {},
    enemyAt: () => -1,
    hitEnemy: () => {},
    splash: () => {},
    hit: () => {},
    nearestBlock: () => null,
    nearestEnemy: () => null,
  });
  /** One shot along +x from the cell before the chest; it flies until it is gone. */
  const shoot = (polarity: Polarity = opts.polarity) => {
    intents.fire(intentFromStats(BASE_STATS, polarity), new THREE.Vector3(0.5, 1.5, 3.5), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    for (let t = 0; t < 1.5; t += 1 / 60) intents.update(1 / 60);
  };
  return { g: g as unknown as GameInternals & Record<string, any>, world, hud, chestViews, pickups, player, chestOpen, blockDamage, shoot, chest };
}

/** A body that touches the chest (within 1.5 blocks), or one far away at the other end of the room. */
function near(touching?: boolean) {
  return touching ? { x: 3.5, y: 1, z: 3.5 } : { x: 0.5, y: 1, z: 0.5 };
}

describe('a positive intention that hits a closed chest opens it, as touching it does (issue #1087)', () => {
  it('opens it from afar with enough keys: the keys are spent, the event fires, the contents come once', () => {
    const r = rig({ keys: 3, polarity: 'positive' });
    r.shoot();
    expect(r.chestOpen).toHaveBeenCalledTimes(1);
    expect(r.chestOpen).toHaveBeenCalledWith(expect.objectContaining({ x: CHEST.x, y: CHEST.y, z: CHEST.z, cost: 2 }));
    expect(r.player.keys).toBe(1);
    expect(r.world.get(CHEST.x, CHEST.y, CHEST.z)).toBe(MAT.chestopen);
    expect(r.chestViews.open).toHaveBeenCalledTimes(1);

    r.g.updateSpits(10);
    const once = r.pickups.add.mock.calls.length;
    expect(once).toBeGreaterThan(0);
    expect(r.chestViews.remove).toHaveBeenCalledTimes(1);

    // the contents are not given again by a second hit on the open chest
    r.shoot();
    r.g.updateSpits(10);
    expect(r.player.keys).toBe(1);
    expect(r.pickups.add.mock.calls.length).toBe(once);
  });

  it('refuses with too few keys with the same toast as touching it, and spends nothing', () => {
    const hit = rig({ keys: 1, polarity: 'positive' });
    hit.shoot();
    expect(hit.hud.toast).toHaveBeenCalledTimes(1);
    expect(hit.hud.toast).toHaveBeenCalledWith('toast.chestLocked', { n: 2 });
    expect(hit.player.keys).toBe(1);
    expect(hit.world.get(CHEST.x, CHEST.y, CHEST.z)).toBe(MAT.chest);
    expect(hit.chestViews.open).not.toHaveBeenCalled();

    const touch = rig({ keys: 1, polarity: 'positive', near: true });
    touch.g.touchChests();
    expect(touch.hud.toast.mock.calls).toEqual(hit.hud.toast.mock.calls);
    expect(touch.player.keys).toBe(1);
  });

  it('two positive hits with too few keys toast and play the denied sound once; a hit after the player moves away toasts again', () => {
    sounds.length = 0;
    const r = rig({ keys: 1, polarity: 'positive' });
    r.shoot();
    r.shoot();
    expect(r.hud.toast).toHaveBeenCalledTimes(1);
    expect(sounds.filter(s => s === 'denied')).toHaveLength(1);
    expect(r.chest.refused).toBe(true);
    expect(r.player.keys).toBe(1);

    // the player walks away (more than 3 blocks): touchChests clears the refusal, as it does for touch
    r.player.body = { x: 0.5, y: 1, z: 0.5 };
    r.g.touchChests();
    expect(r.chest.refused).toBe(false);

    r.shoot();
    expect(r.hud.toast).toHaveBeenCalledTimes(2);
    expect(sounds.filter(s => s === 'denied')).toHaveLength(2);
    expect(r.player.keys).toBe(1);
  });

  it('a refused Sanctuary chest still reopens its meditation on a positive hit', () => {
    const r = rig({ keys: 0, polarity: 'positive', spec: { meditation: true } });
    r.chest.refused = true;
    r.shoot();
    expect(r.hud.sanctuary.show).toHaveBeenCalledTimes(1);
  });

  it('a negative intention does nothing to the chest: no toast, no sound, no change', () => {
    sounds.length = 0;
    const r = rig({ keys: 3, polarity: 'negative' });
    r.shoot();
    expect(r.hud.toast).not.toHaveBeenCalled();
    expect(r.chestOpen).not.toHaveBeenCalled();
    expect(r.blockDamage).not.toHaveBeenCalled();
    expect(r.world.get(CHEST.x, CHEST.y, CHEST.z)).toBe(MAT.chest);
    expect(r.player.keys).toBe(3);
    expect(sounds).not.toContain('hit');
    expect(r.g.spits).toHaveLength(0);
  });

  it('a guarded chest is not opened by a hit: its Boundary comes first', () => {
    const r = rig({ keys: 3, polarity: 'positive', spec: { guard: true } });
    r.shoot();
    expect(r.hud.toast).not.toHaveBeenCalled();
    expect(r.chestOpen).not.toHaveBeenCalled();
    expect(r.hud.sanctuary.show).not.toHaveBeenCalled();
    expect(r.world.get(CHEST.x, CHEST.y, CHEST.z)).toBe(MAT.chest);
    expect(r.player.keys).toBe(3);
  });

  it('a Sanctuary chest opens its meditation on a positive hit, once while it is open', () => {
    const r = rig({ keys: 0, polarity: 'positive', spec: { meditation: true } });
    r.shoot();
    expect(r.hud.sanctuary.show).toHaveBeenCalledTimes(1);
    r.shoot();
    expect(r.hud.sanctuary.show).toHaveBeenCalledTimes(1);
    expect(r.world.get(CHEST.x, CHEST.y, CHEST.z)).toBe(MAT.chest);
  });

  it('an outer chest behind a wall is not opened by a hit, and is once the wall is gone', () => {
    const r = rig({ keys: 2, polarity: 'positive', spec: { outerId: 'test:outer' } });
    r.world.set(WALL.x, WALL.y, WALL.z, MAT.stone);
    r.shoot();
    expect(r.chestOpen).not.toHaveBeenCalled();
    expect(r.player.keys).toBe(2);
    expect(r.world.get(CHEST.x, CHEST.y, CHEST.z)).toBe(MAT.chest);

    r.world.set(WALL.x, WALL.y, WALL.z, AIR);
    r.shoot();
    expect(r.chestOpen).toHaveBeenCalledTimes(1);
    expect(r.player.keys).toBe(0);
  });

  it('an opened chest is not opened again by a second hit', () => {
    const r = rig({ keys: 5, polarity: 'positive' });
    r.shoot();
    expect(r.player.keys).toBe(3);
    r.shoot();
    expect(r.player.keys).toBe(3);
    expect(r.chestOpen).toHaveBeenCalledTimes(1);
    expect(r.chestViews.open).toHaveBeenCalledTimes(1);
    expect(r.g.spits.length).toBeGreaterThan(0);
  });
});
