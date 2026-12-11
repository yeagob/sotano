import { describe, expect, it } from 'vitest';
import { CREATURES, CREATURE_BY_ID } from '../src/content/creatures';
import { BIOME_HABITATS, CHARACTERS, TREE_HABITATS } from '../src/content/creatures/habitats';
import { Rng, RunRandom } from '../src/core/rng';
import { circleSlot, life, placeOf, tickFlock, type Flock } from '../src/enemies/life';
import type { Enemy, EnemyCtx } from '../src/enemies/types';
import { ACTIVE_CAP, HABITAT_ID_BASE, HABITAT_RETURN, HabitatLife, SLAIN, type HabitatHost } from '../src/game/habitat-life';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { BIOME_CELL, BIOME_LIFE_FROM, biomeFlock, biomeTerrainOf, planStory, standAt, storyProbe, zoneAt, type FlockPlan } from '../src/world/habitats';
import { Mountains } from '../src/world/mountains';
import { GiantTree, TREE_STORIES } from '../src/world/tree';
import { VoxelWorld } from '../src/world/world';

function grownTree(seed: number) {
  const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
  const t = new GiantTree(w, SURFACE_Y, i => new Rng(seed * 31 + i));
  // the roots' floor is the surface's grass, which the dungeon world lays: lay a slab of it under the tree
  for (let z = t.cz - 40; z <= t.cz + 40; z++) for (let x = t.cx - 40; x <= t.cx + 40; x++) w.set(x, SURFACE_Y, z, 1);
  for (let i = 0; i < TREE_STORIES.length; i++) t.grow(i);
  const solid = (x: number, y: number, z: number) => w.get(x, y, z) !== 0;
  return { w, t, solid };
}

const plansOf = (seed: number) => {
  const { t, solid } = grownTree(seed);
  return TREE_STORIES.map((s, i) => planStory(TREE_HABITATS[s.key], storyProbe(t, i, solid), 1000 + seed * 7 + i));
};

describe('habitats: every friendly creature lives in one story of the giant tree', () => {
  it('gives each of the thirteen creatures exactly one story', () => {
    const home = new Map<string, string[]>();
    for (const s of TREE_STORIES) for (const spec of TREE_HABITATS[s.key]) {
      const stories = home.get(spec.def) ?? [];
      if (!stories.includes(s.key)) stories.push(s.key);
      home.set(spec.def, stories);
    }
    for (const c of CREATURES) expect(home.get(c.id), c.id).toHaveLength(1);
    expect([...home.keys()].every(id => CREATURE_BY_ID.has(id))).toBe(true);
  });

  it('gives every story a habitat and every creature a character', () => {
    for (const s of TREE_STORIES) expect(TREE_HABITATS[s.key].length, s.key).toBeGreaterThan(0);
    for (const c of CREATURES) expect(CHARACTERS[c.id], c.id).toBeDefined();
    for (const zone of Object.values(BIOME_HABITATS)) for (const f of zone.flocks) expect(CREATURE_BY_ID.has(f.def), f.def).toBe(true);
  });

  it('plans dozens of creatures in every grown story, all standing, none on the stairs', () => {
    const { t, solid } = grownTree(3);
    TREE_STORIES.forEach((s, i) => {
      const probe = storyProbe(t, i, solid);
      const plans = planStory(TREE_HABITATS[s.key], probe, 77 + i);
      const members = plans.reduce((n, p) => n + p.starts.length, 0);
      expect(members, s.key).toBeGreaterThanOrEqual(12);
      expect(new Set(plans.map(p => p.social)).size, s.key).toBeGreaterThanOrEqual(2);
      for (const p of plans) for (const [x, y, z] of p.starts) {
        expect(solid(Math.floor(x), y - 1, Math.floor(z)) && !solid(Math.floor(x), y, Math.floor(z)), `${s.key} ${p.def}`).toBe(true);
        expect(probe.avoid(Math.floor(x), Math.floor(z)), `${s.key} ${p.def} on a stair`).toBe(false);
      }
    });
  });

  it('is deterministic: the same seed plans the same flocks', () => {
    expect(JSON.stringify(plansOf(5))).toBe(JSON.stringify(plansOf(5)));
  });

  it('keeps every member of a circle on its slot round the centre', () => {
    for (const plans of plansOf(2)) for (const p of plans.filter(q => q.social === 'circle' || q.social === 'centre')) {
      for (const [x, , z] of p.starts.slice(p.social === 'centre' ? 1 : 0)) expect(Math.abs(Math.hypot(x - p.cx, z - p.cz) - p.r)).toBeLessThan(0.01);
    }
  });

  it('finds the standing cell of a column: solid under, two cells of air', () => {
    const solid = (_x: number, y: number) => y === 4 || y === 9;
    expect(standAt(solid, 0, 0, 0, 12)).toBe(5);
    expect(standAt(solid, 0, 0, 6, 12)).toBe(10);
    expect(standAt(solid, 0, 0, 6, 8)).toBeNull();
  });
});

describe('habitats: the Outer Void\'s biomes', () => {
  const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;
  const m = new Mountains(new RunRandom(0xBEEF).fork('mountains'), CX, CZ, SURFACE_Y, WORLD_SIZE);
  const terrain = biomeTerrainOf(m);

  it('holds nothing in the plain Void or the sea, and something in each of the four zones', () => {
    const zones = new Map<string, number>();
    for (let i = -60; i <= 60; i += 2) for (let j = -60; j <= 60; j += 2) {
      const ci = Math.floor(CX / BIOME_CELL) + i, cj = Math.floor(CZ / BIOME_CELL) + j;
      const f = biomeFlock(terrain, 99, ci, cj);
      if (!f) continue;
      const d = Math.hypot(f.cx - CX, f.cz - CZ);
      expect(d).toBeGreaterThanOrEqual(BIOME_LIFE_FROM - BIOME_CELL);
      const zone = zoneAt(terrain, Math.floor(f.cx), Math.floor(f.cz)) ?? zoneAt(terrain, Math.floor(f.stops[0]?.[0] ?? f.cx), Math.floor(f.stops[0]?.[1] ?? f.cz));
      expect(terrain.biomeOf(Math.floor(f.cx), Math.floor(f.cz))).not.toBe('sea');
      if (zone) zones.set(zone, (zones.get(zone) ?? 0) + 1);
    }
    for (const z of ['forest', 'heights', 'ice', 'desert']) expect(zones.get(z) ?? 0, z).toBeGreaterThan(0);
  });

  it('puts the Huddlers on the ice and the Cinderwalkers in the desert', () => {
    expect(BIOME_HABITATS.ice.flocks.every(f => f.def === 'huddler')).toBe(true);
    expect(BIOME_HABITATS.desert.flocks.every(f => f.def === 'cinderwalker')).toBe(true);
  });

  it('is a formula of the cell: the same cell gives the same flock', () => {
    const i = Math.floor((CX - 1500) / BIOME_CELL), j = Math.floor(CZ / BIOME_CELL);
    for (let k = 0; k < 20; k++) expect(JSON.stringify(biomeFlock(terrain, 7, i + k, j))).toBe(JSON.stringify(biomeFlock(terrain, 7, i + k, j)));
  });
});

function fakeEnemy(id: number, x: number, z: number): Enemy {
  return {
    id, alive: true, hidden: false, scale: 1, hp: 3, maxHp: 3, clock: 0, timer: 0, pulse: 0, hover: -1, wishX: 0, wishZ: 0,
    tags: new Set(['creature', 'habitat']), body: { x, y: 0, z, vx: 0, vy: 0, vz: 0, hw: 0.2, h: 0.3, onGround: true },
  } as unknown as Enemy;
}

const ctx = (near: { x: number; z: number } | null = null): EnemyCtx => ({
  dt: 0.1, near: () => (near ? { id: 0, x: near.x, y: 0, z: near.z } : null), quiet: () => true, cue: () => {},
} as unknown as EnemyCtx);

const flockOf = (social: Flock["social"], _n: number, stops: [number, number][] = []): Flock => ({
  social, def: 'rootling', ch: { ...CHARACTERS.rootling, curious: 0 }, seed: 42, cx: 0, cz: 0, r: 2, y: 0, stops,
  members: [], t: 0, leg: 0, rest: 0, stuck: 0, ax: 0, az: 0,
});

describe('habitats: the three ways of living', () => {
  it('a circle walks each member to its own slot and faces it in', () => {
    const f = flockOf('circle', 5);
    f.members = Array.from({ length: 5 }, (_, k) => fakeEnemy(k, 0, 0));
    const [sx, sz] = circleSlot(f, 2);
    const e = f.members[2]!;
    life(f, 2).update(e, ctx());
    expect(Math.sign(e.wishX)).toBe(Math.sign(sx));
    expect(Math.sign(e.wishZ)).toBe(Math.sign(sz));
    e.body.x = sx; e.body.z = sz;
    for (let s = 0; s < 30; s++) life(f, 2).update(e, ctx());
    expect(Math.abs(Math.atan2(Math.sin(e.face! - Math.atan2(-sx, -sz)), Math.cos(e.face! - Math.atan2(-sx, -sz))))).toBeLessThan(0.3);
  });

  it('a file\'s leader walks to its stop, rests, then goes on; the others follow the one before', () => {
    const f = flockOf('route', 3, [[0, 0], [10, 0], [10, 10]]);
    f.members = [fakeEnemy(0, 0.5, 0.5), fakeEnemy(1, 0.5, -0.6), fakeEnemy(2, 0.5, -1.7)];
    tickFlock(f, 0.1);
    expect(f.rest).toBeGreaterThan(0);
    for (let s = 0; s < 200 && f.rest > 0; s++) tickFlock(f, 0.1);
    expect(f.leg).toBe(1);
    expect(placeOf(f, 0)).toEqual([10.5, 0.5]);
    const back = placeOf(f, 2)!;
    expect(Math.hypot(back[0] - f.members[1]!.body.x, back[1] - f.members[1]!.body.z)).toBeCloseTo(1.15, 1);
  });

  it('a shy kind steps away from the player', () => {
    const f = flockOf('circle', 1);
    f.members = [fakeEnemy(0, 0, 0)];
    (f as { ch: typeof f.ch }).ch = { ...CHARACTERS.wonder };
    const e = f.members[0]!;
    e.body.x = circleSlot(f, 0)[0]; e.body.z = circleSlot(f, 0)[1];
    life(f, 0).update(e, ctx({ x: e.body.x + 1, z: e.body.z }));
    expect(e.wishX).toBeLessThan(0);
  });
});

describe('habitats: spawning near, removing far, coming back from the blocks', () => {
  const plan = (key: string, x: number, n = 5): FlockPlan => ({
    key, def: 'mossling', social: 'circle', ch: CHARACTERS.mossling, seed: 1, cx: x, cz: 0, r: 2, y: 0, stops: [],
    starts: Array.from({ length: n }, (_, k) => [x + Math.cos(k) * 2, 0, Math.sin(k) * 2] as [number, number, number]), box: [x - 6, -6, x + 6, 6],
  });
  const host = () => {
    const out = { spawned: [] as Enemy[], removed: [] as Enemy[], unhidden: [] as Enemy[] };
    const h: HabitatHost = {
      spawn: (_f, _k, _a, x, _y, z, scale, tags) => { const e = fakeEnemy(out.spawned.length + 1, x, z); e.scale = scale; e.tags = tags; out.spawned.push(e); return e; },
      remove: e => { e.alive = false; out.removed.push(e); },
      unhide: e => { e.hidden = false; out.unhidden.push(e); },
    };
    return { h, out };
  };

  it('spawns a flock when near (one a frame), removes it when far, and gives each its own area', () => {
    const { h, out } = host();
    const life = new HabitatLife(h);
    life.add('t0', [plan('0', 10), plan('1', 20)]);
    life.update(0.1, 0, 0, 0);
    expect(out.spawned).toHaveLength(5);
    life.update(0.1, 0, 0, 0);
    expect(out.spawned).toHaveLength(10);
    const ids = life.flocks().map(l => l.area.id);
    expect(new Set(ids).size).toBe(2);
    expect(ids.every(id => id >= HABITAT_ID_BASE && life.area(id))).toBe(true);
    expect(life.area(5)).toBeUndefined();
    life.update(0.1, 500, 0, 0);
    expect(out.removed).toHaveLength(10);
    expect(life.count).toBe(0);
  });

  it('remembers a member\'s growth and tags across a removal (the gift is never rolled twice)', () => {
    const { h, out } = host();
    const life = new HabitatLife(h);
    life.add('t0', [plan('0', 10)]);
    life.update(0.1, 0, 0, 0);
    out.spawned[0].scale = 2.5; out.spawned[0].tags.add('gift-claimed');
    life.update(0.1, 500, 0, 0);
    life.update(0.1, 0, 0, 0);
    expect(out.spawned[5].scale).toBe(2.5);
    expect(out.spawned[5].tags.has('gift-claimed')).toBe(true);
  });

  it('round-trips an active member scale and all tags without requiring a despawn', () => {
    const a = host(), life = new HabitatLife(a.h);
    life.add('t0', [plan('0', 10)]); life.update(.1, 0, 0, 0);
    a.out.spawned[0].scale = 2.5;
    a.out.spawned[0].tags.add('growth-gifted');
    a.out.spawned[0].tags.add('moss-rest-used:1.2');
    const state = JSON.parse(JSON.stringify(life.snapshot()));
    const b = host(), restored = new HabitatLife(b.h);
    restored.add('t0', [plan('0', 10)]); restored.restore(state); restored.update(.1, 0, 0, 0);
    expect(b.out.spawned[0].scale).toBe(2.5);
    expect([...b.out.spawned[0].tags]).toContain('growth-gifted');
    expect([...b.out.spawned[0].tags]).toContain('moss-rest-used:1.2');
    restored.update(.1, 500, 0, 0); restored.update(.1, 0, 0, 0);
    expect(b.out.spawned[5].scale).toBe(2.5);
    expect(b.out.spawned[5].tags.has('growth-gifted')).toBe(true);
  });

  it('brings a member hidden in the blocks back after HABITAT_RETURN seconds', () => {
    const { h, out } = host();
    const life = new HabitatLife(h);
    life.add('t0', [plan('0', 10)]);
    life.update(0.1, 0, 0, 0);
    out.spawned[0].hidden = true;
    for (let t = 0; t < HABITAT_RETURN - 1; t += 1) life.update(1, 0, 0, 0);
    expect(out.unhidden).toHaveLength(0);
    life.update(2, 0, 0, 0);
    expect(out.unhidden).toEqual([out.spawned[0]]);
  });

  it('never lives more than ACTIVE_CAP creatures at once', () => {
    const { h } = host();
    const life = new HabitatLife(h);
    life.add('t0', Array.from({ length: 40 }, (_, k) => plan(`${k}`, (k % 5) * 3, 6)));
    for (let s = 0; s < 60; s++) life.update(0.1, 0, 0, 0);
    expect(life.count).toBeLessThanOrEqual(ACTIVE_CAP);
    expect(life.count).toBeGreaterThan(ACTIVE_CAP - 6);
  });
});

describe('habitats: a circle round one of them, a swarm, two at play', () => {
  it('a circle round one keeps that one at the centre and the others on the ring', () => {
    const f = { ...flockOf('centre', 6), r: 2 };
    f.members = Array.from({ length: 6 }, (_, k) => fakeEnemy(k, 0, 0));
    expect(placeOf(f, 0)).toEqual([0, 0]);
    for (let k = 1; k < 6; k++) { const [x, z] = placeOf(f, k)!; expect(Math.hypot(x, z)).toBeGreaterThan(1.5); }
  });

  it('a swarm drifts with its heart from stop to stop, each member on its own orbit', () => {
    const f = { ...flockOf('swarm', 5, [[0, 0], [12, 0], [12, 12]]), r: 2 };
    f.members = Array.from({ length: 5 }, (_, k) => fakeEnemy(k, 0.5, 0.5));
    for (let s = 0; s < 400; s++) tickFlock(f, 0.1);
    expect(Math.hypot(f.ax - 0.5, f.az - 0.5)).toBeGreaterThan(3);
    const spots = [0, 1, 2, 3, 4].map(k => placeOf(f, k)!);
    for (const [x, z] of spots) expect(Math.hypot(x - f.ax, z - f.az)).toBeLessThan(2.8);
    expect(new Set(spots.map(([x]) => x.toFixed(2))).size).toBe(5);
  });

  it('two at play: one runs round its partner', () => {
    const f = flockOf('tag', 2, [[0, 0], [8, 0], [0, 8]]);
    f.members = [fakeEnemy(0, 3, 3), fakeEnemy(1, 0, 0)];
    const a = placeOf(f, 1)!;
    f.t += 0.5;
    const b = placeOf(f, 1)!;
    expect(Math.hypot(a[0] - 3, a[1] - 3)).toBeCloseTo(1.7, 1);
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(0.5);
  });
});

describe('habitats: the genocide route', () => {
  const planOf = (key: string, n: number): FlockPlan => ({
    key, def: 'mossling', social: 'circle', ch: CHARACTERS.mossling, seed: 1, cx: 0, cz: 0, r: 2, y: 0, stops: [],
    starts: Array.from({ length: n }, (_, k) => [Math.cos(k) * 2, 0, Math.sin(k) * 2] as [number, number, number]), box: [-6, -6, 6, 6],
  });

  it('falls only when every creature of every story was killed, never before every story grew', () => {
    const spawned: Enemy[] = [];
    const life = new HabitatLife({
      spawn: (_f, _k, _a, x, _y, z, scale, tags) => { const e = fakeEnemy(spawned.length + 1, x, z); e.scale = scale; e.tags = tags; spawned.push(e); return e; },
      remove: e => { e.alive = false; },
      unhide: () => {},
    });
    life.add('t0', [planOf('0', 3)]);
    life.add('t1', [planOf('0', 2)]);
    life.update(0.1, 0, 0, 0);
    life.update(0.1, 0, 0, 0);
    for (const e of spawned) e.tags.add(SLAIN);
    expect(life.treeSlain(3)).toBe(false);
    expect(life.treeSlain(2)).toBe(true);
    spawned[0].tags.delete(SLAIN);
    expect(life.treeSlain(2)).toBe(false);
  });
});

describe('habitats: stepping into a circle', () => {
  it('breaks the ring: its members run out and wait, and gather again once the player has left', () => {
    const f = { ...flockOf('circle', 5), r: 2 };
    f.members = Array.from({ length: 5 }, (_, k) => fakeEnemy(k, 0, 0));
    const e = f.members[1]!;
    [e.body.x, e.body.z] = circleSlot(f, 1);
    life(f, 1).update(e, ctx({ x: 0.2, z: 0 }));
    expect(f.scattered).toBe(true);
    expect(e.wishX * e.body.x + e.wishZ * e.body.z).toBeGreaterThan(0);
    life(f, 1).update(e, ctx({ x: 3, z: 0 }));
    expect(f.scattered).toBe(true);
    life(f, 1).update(e, ctx({ x: 6, z: 0 }));
    expect(f.scattered).toBe(false);
  });
});
