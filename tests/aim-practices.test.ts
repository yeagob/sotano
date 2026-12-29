// Affirmation's copy, the two aim practices (Dowsing and Eye Contact) and the rule that the one gained last guides.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Intents, intentFromStats, type IntentHooks } from '../src/combat/intents';
import { ITEM_BY_ID, RETIRED_ITEM_BY_ID } from '../src/content/items';
import dowsing, { DOWSING_PAUSED } from '../src/content/items/dowsing';
import affirmation, { COPIED } from '../src/content/items/affirmation';
import { AIR, MAT, isPlaceable } from '../src/content/materials';
import { BASE_STATS, StatSheet } from '../src/core/stats';
import { Rng } from '../src/core/rng';
import type { HostApi, ItemDef } from '../src/items/types';
import { Inventory } from '../src/items/inventory';
import { createBus } from '../src/game/events';
import type { GameBus, IntentSpec } from '../src/game/events';

const AIM = ['affirmation', 'dowsing', 'eyecontact', 'dualprocess', 'triangulation', 'exposure'] as const;

/**
 * An inventory over the three practices, with the game's pieces faked: placements and toasts are recorded.
 * `game` uses the game's own catalogue, where Dowsing is retired (#997); otherwise Dowsing is the live definition.
 */
function rig(ids: readonly string[] = [], material: number = MAT.stone, game = false) {
  const bus: GameBus = createBus();
  const stats = new StatSheet();
  const toasts: string[] = [];
  const placed: [number, number, number, number, string][] = [];
  const state = { accept: true };
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn),
    heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => new Rng(1),
    has: (id: string) => inv.has(id), hasTag: (t: string) => inv.hasTag(t),
    materialAt: () => material,
    placeBlock: (x: number, y: number, z: number, m: number, src: string) => { placed.push([x, y, z, m, src]); return state.accept; },
    message: (owner: ItemDef, id: string) => toasts.push(`${owner.id}:${id}`),
  } as unknown as HostApi;
  const catalog = game ? ITEM_BY_ID : new Map(AIM.map(id => [id, id === dowsing.id ? dowsing : ITEM_BY_ID.get(id)!] as const));
  const inv = new Inventory(catalog, [], stats, () => bus, () => api, undefined, RETIRED_ITEM_BY_ID);
  for (const id of ids) inv.gain(id);
  return { bus, inv, stats, toasts, placed, api, state };
}

/** A fresh shot, before any item has aimed it. */
const shot = (polarity: 'positive' | 'negative' = 'positive'): IntentSpec => intentFromStats(BASE_STATS, polarity);

/** Fires one shot through the bus, as the player's fire does, and returns the spec the hooks left. */
function fire(bus: GameBus, spec: IntentSpec = shot()) {
  bus.emit('fire', { intent: spec });
  return spec;
}

describe('Manifest', () => {
  it.each(['positive', 'negative'] as const)('reduces %s projectile drop by 25% without changing straight-flight duration', polarity => {
    const { stats } = rig(['manthinketh'], MAT.stone, true);
    const base = intentFromStats(BASE_STATS, polarity);
    const boosted = intentFromStats(stats.all, polarity);
    expect(boosted.gravity).toBeCloseTo(base.gravity * 0.75);
    expect(boosted.flight).toBe(base.flight);
    expect(boosted.speed).toBeCloseTo(base.speed * 1.5);
    expect(stats.all.mining).toBeCloseTo(BASE_STATS.mining * 2);
    expect(stats.all.damage).toBeCloseTo(BASE_STATS.damage * 1.5);
  });
});

describe('placeable materials (Affirmation copies only ordinary blocks)', () => {
  it('copies ordinary blocks', () => {
    for (const k of ['dirt', 'grass', 'brick', 'stone', 'deepstone', 'crate', 'obsidian', 'ore', 'loam', 'ice', 'log'] as const) {
      expect(isPlaceable(MAT[k]), k).toBe(true);
    }
  });

  it('never copies air, the unbreakable blocks, the models, the door frames, the pedestal or the bomb', () => {
    for (const k of ['bedrock', 'chest', 'chestopen', 'alembic', 'kitchen', 'heartwood', 'sunseal', 'frame', 'goldframe', 'bossframe', 'pedestal', 'bomb'] as const) {
      expect(isPlaceable(MAT[k]), k).toBe(false);
    }
    expect(isPlaceable(AIR)).toBe(false);
    expect(isPlaceable(9999)).toBe(false);
  });
});

describe('Affirmation hit geometry independent of the host cooldown (#948)', () => {
  it('recovers the entry face when successive shots find new copies in their path', () => {
    const cells = new Map<string, number>([['4,0,0', MAT.stone]]);
    const bus: GameBus = createBus();
    const stats = new StatSheet();
    const placed: string[] = [];
    let inventory: Inventory;
    const api = {
      bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn),
      heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => new Rng(1),
      has: (id: string) => inventory.has(id), hasTag: (tag: string) => inventory.hasTag(tag),
      materialAt: (x: number, y: number, z: number) => cells.get(`${x},${y},${z}`) ?? AIR,
      placeBlock: (x: number, y: number, z: number, m: number) => {
        const key = `${x},${y},${z}`;
        // Pretend x < 1 is the player's body/room wall; preserve real placement refusals.
        if (x < 1 || y !== 0 || z !== 0 || cells.has(key)) return false;
        cells.set(key, m); placed.push(key); return true;
      },
      message: () => {},
    } as unknown as HostApi;
    inventory = new Inventory(new Map([['affirmation', affirmation]]), [], stats, () => bus, () => api);
    inventory.gain('affirmation');
    let zeroNormals = 0;
    const hooks: IntentHooks = {
      solid: (x, y, z) => cells.has(`${x},${y},${z}`),
      hitBlock: () => false, tier: () => 0, debrisAt: () => -1, hitDebris: () => {},
      enemyAt: () => -1, hitEnemy: () => {}, splash: () => {},
      hit: (kind, target, point, normal, vel, intent, block) => {
        if (kind === 'block' && normal.lengthSq() === 0) zeroNormals++;
        bus.emit('intentHit', { kind, target, x: point.x, y: point.y, z: point.z,
          nx: normal.x, ny: normal.y, nz: normal.z, vx: vel.x, vy: vel.y, vz: vel.z,
          intent, block });
      },
      nearestBlock: () => null, nearestEnemy: () => null,
    };
    const intents = new Intents(new THREE.Scene(), hooks);
    const spec = { ...shot(), speed: 20, flight: 5, volley: 3 };
    intents.fire(spec, new THREE.Vector3(0.5, 0.5, 0.5), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    for (let i = 0; i < 30; i++) intents.update(1 / 60);
    expect(zeroNormals).toBeGreaterThan(0);
    // Two shots can share one source; after the first takes x=2, the other is refused.
    expect(placed.sort()).toEqual(['2,0,0', '3,0,0']);
    // The next independent shot may copy the nearest copy into x=1.
    intents.fire(shot(), new THREE.Vector3(0.5, 0.5, 0.5), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    for (let i = 0; i < 30; i++) intents.update(1 / 60);
    expect(placed.sort()).toEqual(['1,0,0', '2,0,0', '3,0,0']);
    // A further shot cannot place inside x < 1 (the simulated body/wall).
    intents.fire(shot(), new THREE.Vector3(0.5, 0.5, 0.5), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    for (let i = 0; i < 30; i++) intents.update(1 / 60);
    expect(placed).toHaveLength(3);
  });
});

describe('Affirmation: a copy beside the block it hits', () => {
  /** A block hit on the face n of the stone at (9,3,7): the hit point is on that face, the copy goes into (9,3,7) + n. */
  function hitFace(bus: GameBus, spec: IntentSpec, kind: 'block' | 'actor' = 'block', n: [number, number, number] = [1, 0, 0]) {
    bus.emit('intentHit', {
      kind, target: -1, x: 9.5 + n[0] * 0.5, y: 3.5 + n[1] * 0.5, z: 7.5 + n[2] * 0.5, nx: n[0], ny: n[1], nz: n[2], vx: 0, vy: 0, vz: 0, intent: spec,
    } as never);
  }

  it('places a copy of the same material into the cell the hit face looks onto', () => {
    const { bus, placed } = rig(['affirmation']);
    const spec = shot();
    hitFace(bus, spec);
    expect(placed).toEqual([[10, 3, 7, MAT.stone, 'affirmation']]);
    expect(spec.tags.has(COPIED)).toBe(true);
  });

  it('uses the raycast cell when a hit lands exactly on a corner (#948)', () => {
    const { bus, placed } = rig(['affirmation']);
    // The true source cell is (2,3,0): x=3 is also its right edge.
    bus.emit('intentHit', { kind: 'block', target: -1, x: 3, y: 3, z: 0.5,
      nx: 0, ny: -1, nz: 0, vx: 1, vy: 1, vz: 0, intent: shot(),
      block: { x: 2, y: 3, z: 0 } } as never);
    expect(placed).toEqual([[2, 2, 0, MAT.stone, 'affirmation']]);
  });

  it('allows a new intention to copy a block created by a previous one (#948)', () => {
    const { bus, placed } = rig(['affirmation']);
    hitFace(bus, shot());
    bus.emit('intentHit', { kind: 'block', target: -1, x: 11, y: 3.5, z: 7.5,
      nx: 1, ny: 0, nz: 0, vx: 1, vy: 0, vz: 0, intent: shot(),
      block: { x: 10, y: 3, z: 7 } } as never);
    expect(placed.map(p => p.slice(0, 3))).toEqual([[10, 3, 7], [11, 3, 7]]);
  });

  it('recovers the entry face when an earlier volley copy encloses a moving shot (#948)', () => {
    const { bus, placed } = rig(['affirmation']);
    bus.emit('intentHit', { kind: 'block', target: -1, x: 2.8, y: 3.5, z: 7.5,
      nx: 0, ny: 0, nz: 0, vx: 10, vy: 0, vz: 0, intent: shot(),
      block: { x: 2, y: 3, z: 7 } } as never);
    expect(placed).toEqual([[1, 3, 7, MAT.stone, 'affirmation']]);
  });

  it('never invents a face when a projectile inside a block has no velocity', () => {
    const { bus, placed } = rig(['affirmation']);
    bus.emit('intentHit', { kind: 'block', target: -1, x: 2.5, y: 3.5, z: 7.5,
      nx: 0, ny: 0, nz: 0, vx: 0, vy: 0, vz: 0, intent: shot(),
      block: { x: 2, y: 3, z: 7 } } as never);
    expect(placed).toHaveLength(0);
  });

  it('uses the face normal in every direction', () => {
    const { bus, placed } = rig(['affirmation']);
    hitFace(bus, shot(), 'block', [0, -1, 0]);
    hitFace(bus, shot(), 'block', [0, 0, 1]);
    expect(placed.map(p => p.slice(0, 3))).toEqual([[9, 2, 7], [9, 3, 8]]);
  });

  it('places at most one copy per intention', () => {
    const { bus, placed } = rig(['affirmation']);
    const spec = shot();
    hitFace(bus, spec);
    hitFace(bus, spec);
    expect(placed).toHaveLength(1);
  });

  it('a refused copy costs nothing and the same intention may try again', () => {
    const { bus, placed, state } = rig(['affirmation']);
    const spec = shot();
    state.accept = false;
    hitFace(bus, spec);
    expect(spec.tags.has(COPIED)).toBe(false);
    state.accept = true;
    hitFace(bus, spec);
    expect(spec.tags.has(COPIED)).toBe(true);
    expect(placed).toHaveLength(2);
  });

  it('never places for a negative intention, for a shot that hits an actor, or without the item', () => {
    const { bus, placed } = rig(['affirmation']);
    hitFace(bus, shot('negative'));
    hitFace(bus, shot(), 'actor');
    expect(placed).toHaveLength(0);
    const none = rig();
    hitFace(none.bus, shot());
    expect(none.placed).toHaveLength(0);
  });

  it('asks for a material that the placement itself refuses (chests), so the world decides', () => {
    const { bus, placed } = rig(['affirmation'], MAT.chest);
    hitFace(bus, shot());
    expect(placed[0][3]).toBe(MAT.chest);
    expect(isPlaceable(MAT.chest)).toBe(false);
  });

  it('gives no homing: Affirmation aims nothing any more', () => {
    const { bus } = rig(['affirmation']);
    const spec = fire(bus);
    expect(spec.homing).toBe(0);
    expect(spec.homingTarget).toBe('block');
    expect(affirmation.hooks?.some(h => h.event === 'fire')).toBe(false);
  });
});

describe('aim: Dowsing aims at blocks, Eye Contact at projections', () => {
  /** Intents with recording hooks: which reach each aim asks for, and with which polarity. */
  function steering(extra: Partial<IntentHooks> = {}) {
    const calls = { block: [] as number[], enemy: [] as { r: number; pol: string }[] };
    const hooks: IntentHooks = {
      solid: () => false, hitBlock: () => false, tier: () => 0, debrisAt: () => -1, hitDebris: () => {},
      enemyAt: () => -1, hitEnemy: () => {}, splash: () => {}, hit: () => {},
      nearestBlock: (_p, r) => { calls.block.push(r); return null; },
      nearestEnemy: (_p, r, pol) => { calls.enemy.push({ r, pol }); return null; },
      ...extra,
    };
    return { intents: new Intents(new THREE.Scene(), hooks), calls };
  }

  it.skipIf(DOWSING_PAUSED)('Dowsing asks for blocks within 6, never for projections (live again with the redesign, #997)', () => {
    const { bus } = rig(['dowsing']);
    const spec = fire(bus);
    expect(spec.homing).toBe(3);
    expect(spec.homingTarget).toBe('block');
    const { intents, calls } = steering();
    intents.fire(spec, new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    intents.update(1 / 60);
    expect(calls.block).toEqual([6]);
    expect(calls.enemy).toEqual([]);
  });

  it('Eye Contact asks for projections without a distance limit, never for blocks', () => {
    const { bus } = rig(['eyecontact']);
    const spec = fire(bus);
    expect(spec.homing).toBe(10);
    expect(spec.homingTarget).toBe('projection');
    const { intents, calls } = steering();
    intents.fire(spec, new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    intents.update(1 / 60);
    expect(calls.enemy).toEqual([{ r: Infinity, pol: 'positive' }]);
    expect(calls.block).toEqual([]);
  });

  it('a distant projection bends an ordinary intention without increasing its straight flight', () => {
    const { bus, inv } = rig(['eyecontact']);
    expect(inv.gain('eyecontact')).toBeNull();
    const spec = fire(bus);
    expect(spec.flight).toBe(shot().flight);
    expect(spec.gravity).toBe(shot().gravity);
    const far = new THREE.Vector3(14, 0, 8);
    const { intents } = steering({ nearestEnemy: (p, r) => p.distanceTo(far) <= r ? far : null });
    intents.fire(spec, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    intents.update(1 / 60);
    const records = (intents as unknown as { list: { vel: THREE.Vector3 }[] }).list;
    expect(records[0].vel.z).toBeGreaterThan(0);
  });

  it.each([
    [['dualprocess'], [0.6, 0.6]],
    [['triangulation'], [1, 0.6, 0.6]],
    [['dualprocess', 'triangulation'], [0.6, 0.6, 0.6, 0.6]],
  ] as const)('scales both projectile Force and mining correctly for %j', (ids, expected) => {
    const { bus, inv } = rig(ids);
    if (ids.some(id => id === 'dualprocess')) expect(inv.gain('dualprocess')).toBeNull();
    const spec = fire(bus);
    const { intents } = steering();
    intents.fire(spec, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    const records = (intents as unknown as { list: { spec: IntentSpec }[] }).list;
    expect(records.map(r => r.spec.damage / spec.damage)).toEqual(expected);
    expect(records.map(r => r.spec.mining / spec.mining)).toEqual(expected);
  });

  it('Exposure adds 20 block wear per copy past the old 200 limit', () => {
    const { inv, stats } = rig();
    for (let i = 1; i <= 16; i++) {
      expect(inv.gain('exposure')).not.toBeNull();
      expect(stats.get('crush')).toBe(20 * i);
    }
    inv.restore(inv.serialize());
    expect(stats.get('crush')).toBe(320);
  });

  it('a projection in reach bends the shot toward it, a block elsewhere does not', () => {
    const { bus } = rig(['eyecontact']);
    const spec = fire(bus);
    const { intents } = steering({ nearestEnemy: () => new THREE.Vector3(0, 0, 4), nearestBlock: () => new THREE.Vector3(0, 0, -4) });
    intents.fire(spec, new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    for (let i = 0; i < 20; i++) intents.update(1 / 60);
    const shotNow = (intents as unknown as { list: { vel: THREE.Vector3 }[] }).list[0];
    expect(shotNow.vel.z).toBeGreaterThan(0);
  });

  it.skipIf(DOWSING_PAUSED)('a block in reach bends a Dowsing shot toward the block, not a projection', () => {
    const { bus } = rig(['dowsing']);
    const spec = fire(bus);
    const { intents } = steering({ nearestEnemy: () => new THREE.Vector3(0, 0, 4), nearestBlock: () => new THREE.Vector3(0, 0, -4) });
    intents.fire(spec, new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    for (let i = 0; i < 20; i++) intents.update(1 / 60);
    const shotNow = (intents as unknown as { list: { vel: THREE.Vector3 }[] }).list[0];
    expect(shotNow.vel.z).toBeLessThan(0);
  });

  it('a negative intention asks for projections with its polarity (hostile only, decided by the game)', () => {
    const { bus } = rig(['eyecontact']);
    const spec = fire(bus, shot('negative'));
    const { intents, calls } = steering();
    intents.fire(spec, new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    intents.update(1 / 60);
    expect(calls.enemy).toEqual([{ r: Infinity, pol: 'negative' }]);
  });
});

describe('the one gained last guides', () => {
  const guide = (ids: readonly string[]) => {
    const { bus, inv } = rig();
    for (const id of ids) inv.gain(id);
    return fire(bus).homingTarget;
  };

  it.skipIf(DOWSING_PAUSED)('Dowsing then Eye Contact: projection', () => {
    expect(guide(['dowsing', 'eyecontact'])).toBe('projection');
  });

  it.skipIf(DOWSING_PAUSED)('Eye Contact then Dowsing: block', () => {
    expect(guide(['eyecontact', 'dowsing'])).toBe('block');
  });

  it.skipIf(DOWSING_PAUSED)('Dowsing, Eye Contact, Dowsing again: block', () => {
    expect(guide(['dowsing', 'eyecontact', 'dowsing'])).toBe('block');
  });

  it.skipIf(DOWSING_PAUSED)('Dowsing alone guides at blocks', () => {
    expect(guide(['dowsing'])).toBe('block');
  });

  it('Eye Contact alone guides at projections, and with neither the shot aims at blocks', () => {
    expect(guide(['eyecontact'])).toBe('projection');
    expect(guide([])).toBe('block');
  });

  it.skipIf(DOWSING_PAUSED)('losing the later one gives the guidance back to the earlier one', () => {
    const { bus, inv } = rig(['dowsing', 'eyecontact']);
    expect(fire(bus).homingTarget).toBe('projection');
    inv.lose('eyecontact');
    expect(fire(bus).homingTarget).toBe('block');
  });

  it.skipIf(DOWSING_PAUSED)('restoring a run keeps the acquisition order', () => {
    const { bus, inv } = rig();
    inv.restore(['eyecontact', 'dowsing']);
    expect(fire(bus).homingTarget).toBe('block');
    inv.restore(['dowsing', 'eyecontact']);
    expect(fire(bus).homingTarget).toBe('projection');
  });

  it.skipIf(DOWSING_PAUSED)('the one gained last sets the strength too, and neither lowers damage', () => {
    const a = fire(rig(['dowsing', 'eyecontact']).bus);
    expect(a.homing).toBe(10);
    expect(a.damage).toBe(BASE_STATS.damage);
    const b = fire(rig(['eyecontact', 'dowsing']).bus);
    expect(b.homing).toBe(3);
    expect(b.damage).toBe(BASE_STATS.damage);
  });

  it.skipIf(DOWSING_PAUSED)('the toast comes from the practice gained last, when the other is held (both orders)', () => {
    const a = rig(['dowsing']);
    a.inv.gain('eyecontact');
    expect(a.toasts).toEqual(['eyecontact:takesOver']);
    const b = rig(['eyecontact']);
    b.inv.gain('dowsing');
    expect(b.toasts).toEqual(['dowsing:takesOver']);
    const alone = rig(['dowsing']);
    expect(alone.toasts).toEqual([]);
  });
});

describe.skipIf(!DOWSING_PAUSED)('Dowsing is paused until its redesign (#997)', () => {
  it('while paused, it is in no catalogue a gain can use, and only the restore catalogue knows it', () => {
    expect(ITEM_BY_ID.has(dowsing.id)).toBe(!DOWSING_PAUSED);
    expect(RETIRED_ITEM_BY_ID.has(dowsing.id)).toBe(DOWSING_PAUSED);
  });

  it('is never gained, but a saved copy is restored and stays held with no effect', () => {
    const { bus, inv } = rig([], MAT.stone, true);
    expect(inv.gain('dowsing')).toBeNull();
    // the saved copies are kept as they were saved (no copy is dropped on load)
    inv.restore(['dowsing', 'dowsing', 'affirmation']);
    expect(inv.serialize()).toEqual(['dowsing', 'dowsing', 'affirmation']);
    expect(inv.countTag('brow')).toBe(0);
    expect(inv.countTag('mind')).toBe(0);
    const spec = fire(bus);
    expect(spec.homing).toBe(0);
    expect(spec.homingTarget).toBe('block');
  });

  it('a saved copy steers nothing even beside Eye Contact, and Eye Contact takes no toast from it', () => {
    const { bus, inv, toasts } = rig([], MAT.stone, true);
    inv.restore(['dowsing', 'affirmation']);
    inv.gain('eyecontact');
    expect(toasts).toEqual([]);
    expect(fire(bus).homingTarget).toBe('projection');
    expect(fire(bus).homing).toBe(10);
  });

  it('old saves keep their adjacent practices in order', () => {
    const { bus, inv } = rig([], MAT.stone, true);
    inv.restore(['affirmation', 'dowsing', 'eyecontact']);
    expect(inv.serialize()).toEqual(['affirmation', 'dowsing', 'eyecontact']);
    expect(fire(bus).homingTarget).toBe('projection');
  });
});
