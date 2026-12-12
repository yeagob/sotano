import { describe, expect, it } from 'vitest';
import { LEVELS, level } from '../src/content/levels';
import { RunRandom } from '../src/core/rng';
import { carveFloor, cellOf, holeContains, createDungeonWorld, LAST_FLOOR, pedestalSlots, planDungeon, roomOrigin, SURFACE_Y, WORLD_SIZE, type FloorResult } from '../src/world/floor';
import { branchesOf, diameterOf, treePlan, tutorialPlan, type FloorPlan, type PlanRoom } from '../src/world/floorplan';
import { boxOf, GRID, GROUND, MARGIN, originOf, PITCH_X, PITCH_Z, ROOTS_GRID } from '../src/world/grid';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { ITEMS } from '../src/content/items';
import { ROOM_TEMPLATES } from '../src/content/rooms';
import { ItemPools } from '../src/items/pool';
import { AIR } from '../src/content/materials';

const RANDOM = LEVELS.filter(l => l.kind === 'random').map(l => l.floor);
const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7919 + 13);
const plans = SEEDS.map(s => planDungeon(new RunRandom(s)).plans);

const box = (p: FloorPlan) => ({ x0: p.ox, z0: p.oz, x1: p.ox + p.w - 1, z1: p.oz + p.h - 1 });
const global = (p: FloorPlan, r: PlanRoom): [number, number] => [p.ox + r.gx, p.oz + r.gz];
const edgeOf = (p: FloorPlan, r: PlanRoom) => Math.min(r.gx, r.gz, p.w - 1 - r.gx, p.h - 1 - r.gz);

describe('the root pyramid: floors 6 to 9 grow wider with depth (#457)', () => {
  it('floors 0 to 5 keep the 7 × 7 footprint, centred under the tree', () => {
    for (const l of LEVELS) if (l.kind !== 'random') expect(l.plan.size).toBe(7);
    expect(ROOTS_GRID).toBe(7);
    for (const p of plans[0].slice(0, 6)) expect(box(p)).toEqual({ x0: originOf(7), z0: originOf(7), x1: originOf(7) + 6, z1: originOf(7) + 6 });
    expect(WORLD_SIZE.sx >> 1).toBe(MARGIN + 2 + originOf(7) * PITCH_X + (GROUND.sx >> 1) - MARGIN - 2);
    expect(WORLD_SIZE.sz >> 1).toBe(MARGIN + 2 + originOf(7) * PITCH_Z + (GROUND.sz >> 1) - MARGIN - 2);
  });

  it('every footprint from floor 6 down is strictly larger and contains the floor above (a pyramid in plan)', () => {
    for (const ps of plans) for (let k = 1; k <= LAST_FLOOR; k++) {
      const a = box(ps[k - 1]), b = box(ps[k]);
      expect(b.x0 <= a.x0 && b.z0 <= a.z0 && b.x1 >= a.x1 && b.z1 >= a.z1).toBe(true);
      if (level(k).kind === 'random') expect(b.x0 < a.x0 && b.z0 < a.z0 && b.x1 > a.x1 && b.z1 > a.z1).toBe(true);
    }
    expect(RANDOM.map(k => level(k).plan.size)).toEqual([9, 11, 13, 15]);
    expect(GRID).toBe(15);
    expect(WORLD_SIZE).toMatchObject(boxOf(GRID));
    for (const ps of plans) expect(box(ps[LAST_FLOOR])).toEqual({ x0: 0, z0: 0, x1: GRID - 1, z1: GRID - 1 });
  });

  it('the Tree floors and the roots are the same plans as before, only placed at the roots origin', () => {
    const tree = LEVELS.findIndex(l => l.kind === 'tree');
    const plain = (rooms: readonly PlanRoom[]) => rooms.map(r => ({ ...r, type: r.type === 'challenge' ? 'normal' : r.type }));
    for (const ps of plans.slice(0, 10)) {
      expect(ps[0].rooms).toEqual(tutorialPlan().rooms);
      for (let k = tree; k < 6; k++) expect(plain(ps[k].rooms)).toEqual(plain(treePlan((k - tree) % 2 === 1, level(k).vaults, level(k + 1).kind !== 'tree').rooms));
    }
  });

  it('every shaft is aligned: the boss cell of floor k is the start cell of floor k + 1', () => {
    for (const ps of plans) for (let k = 0; k < LAST_FLOOR; k++) {
      const boss = ps[k].rooms.find(r => r.type === 'boss')!;
      expect(global(ps[k + 1], ps[k + 1].rooms[ps[k + 1].start])).toEqual(global(ps[k], boss));
      expect(roomOrigin(ps[k + 1], ps[k + 1].rooms[ps[k + 1].start].gx, ps[k + 1].rooms[ps[k + 1].start].gz)).toEqual(roomOrigin(ps[k], boss.gx, boss.gz));
    }
  });

  it('room counts rise floor by floor from 6 to 9, and floor 6 holds more than the old random floors (8 to 11)', () => {
    for (let i = 1; i < RANDOM.length; i++) expect(level(RANDOM[i]).plan.minRooms).toBeGreaterThan(level(RANDOM[i - 1]).plan.maxRooms);
    expect(level(RANDOM[0]).plan.minRooms).toBeGreaterThan(11);
    for (const ps of plans) for (const k of RANDOM) {
      expect(ps[k].rooms.length).toBeGreaterThanOrEqual(level(k).plan.minRooms);
      expect(ps[k].rooms.length).toBeLessThanOrEqual(level(k).plan.maxRooms);
    }
  });

  it('on the random floors the start is the hub: three branches or more, never on the footprint edge, three cells in below floor 6', () => {
    for (const ps of plans) for (const k of RANDOM) {
      const p = ps[k], start = p.rooms[p.start];
      expect(start.type).toBe('start');
      expect(Object.keys(start.links).length).toBeGreaterThanOrEqual(3);
      expect(edgeOf(p, start)).toBeGreaterThanOrEqual(k === RANDOM[0] ? 1 : 3);
      const radius = Math.max(...p.rooms.map(r => r.dist));
      expect(radius).toBeLessThanOrEqual(Math.ceil(diameterOf(p.rooms) / 2) + 1);
    }
  });

  it('on the random floors the boss ends a branch, at least half the plan across from the start and never beside it', () => {
    for (const ps of plans) for (const k of RANDOM) {
      const p = ps[k], boss = p.rooms.find(r => r.type === 'boss')!;
      expect(Object.keys(boss.links)).toHaveLength(1);
      expect(boss.dist).toBeGreaterThanOrEqual(Math.max(3, Math.ceil(diameterOf(p.rooms) / 2)));
      expect(Object.values(p.rooms[p.start].links)).not.toContain(boss.id);
      expect(edgeOf(p, boss)).toBeGreaterThanOrEqual(2);
      const start = p.rooms[p.start];
      expect(Math.abs(boss.gx - start.gx) + Math.abs(boss.gz - start.gz)).toBeGreaterThanOrEqual(Math.ceil(p.w / 3));
    }
  });

  it('on the random floors the special rooms end different branches', () => {
    for (const ps of plans) for (const k of RANDOM) {
      const p = ps[k], branch = branchesOf(p.rooms, p.start);
      const ends = p.rooms.filter(r => r.type === 'boss' || r.type === 'treasure' || r.type === 'vault' || r.type === 'challenge');
      for (const r of ends) expect(Object.keys(r.links)).toHaveLength(1);
      const used = ends.map(r => branch[r.id]);
      expect(new Set(used).size).toBe(used.length);
      expect(ends.some(r => r.type === 'treasure')).toBe(true);
    }
  });

  it('random plans are trees, every room reachable from the start', () => {
    for (const ps of plans) for (const k of RANDOM) {
      const p = ps[k];
      expect(p.rooms.every(r => r.dist >= 0)).toBe(true);
      expect(p.rooms.reduce((n, r) => n + Object.keys(r.links).length, 0) / 2).toBe(p.rooms.length - 1);
    }
  });

  it('floor 9 keeps room for the Shadow: an empty 2 × 2 block at its boss, far from the start', () => {
    for (const ps of plans) {
      const p = ps[LAST_FLOOR], boss = p.rooms.find(r => r.type === 'boss')!;
      const at = (x: number, z: number) => (x < 0 || z < 0 || x >= p.w || z >= p.h ? -2 : p.grid[x + z * p.w]);
      const free = [-1, 1].some(dx => [-1, 1].some(dz => at(boss.gx + dx, boss.gz) === -1 && at(boss.gx, boss.gz + dz) === -1 && at(boss.gx + dx, boss.gz + dz) === -1));
      expect(free).toBe(true);
      expect(boss.dist).toBeGreaterThanOrEqual(5);
    }
  });

  it('carved: every hole opens in the boss room and lands in the start room below, and the world stays in budget', () => {
    expect(WORLD_SIZE.sx * WORLD_SIZE.sy * WORLD_SIZE.sz).toBeLessThanOrEqual(16_000_000);
    for (const seed of [0xBEEF, 3]) {
      const rr = new RunRandom(seed);
      const dungeon = planDungeon(rr);
      const pools = new ItemPools(ITEMS);
      pools.reserve(pedestalSlots(dungeon), rr.fork('reserve'));
      const w = createDungeonWorld(rr, dungeon);
      const floors: FloorResult[] = [];
      for (let k = 0; k <= LAST_FLOOR; k++) floors.push(carveFloor(w, rr, k, dungeon.plans[k], { templates: ROOM_TEMPLATES, pedestalItem: r => pools.reservedFor(String(r)) ?? null, enemies: ENEMY_BUDGET }));
      for (const f of floors) {
        for (const r of f.rooms) {
          const [gx, gz] = cellOf(f.plan, r.hx, r.hz);
          expect([gx, gz]).toEqual([r.gx, r.gz]);
          expect(r.x0).toBeGreaterThanOrEqual(MARGIN + 2 + f.plan.ox * PITCH_X);
          expect(r.x0 + r.w).toBeLessThanOrEqual(MARGIN + (f.plan.ox + f.plan.w) * PITCH_X);
          expect(r.z0).toBeGreaterThanOrEqual(MARGIN + 2 + f.plan.oz * PITCH_Z);
          expect(r.z0 + r.d).toBeLessThanOrEqual(MARGIN + (f.plan.oz + f.plan.h) * PITCH_Z);
          expect(r.y0 + r.height).toBeLessThan(SURFACE_Y);
        }
      }
      for (let k = 0; k < LAST_FLOOR; k++) {
        const hole = floors[k].hole!, below = floors[k + 1], start = below.rooms[below.plan.start];
        expect(floors[k].rooms.find(r => r.id === hole.room)!.type).toBe('boss');
        for (let dz = 0; dz < hole.size; dz++) for (let dx = 0; dx < hole.size; dx++) {
          const x = hole.x + dx, z = hole.z + dz;
          if (!holeContains(hole, x, z)) continue;
          if (hole.shape === 'circle' && Math.abs(z - hole.z - 5) > 3) continue;
          expect(x >= start.x0 && x < start.x0 + start.w && z >= start.z0 && z < start.z0 + start.d).toBe(true);
          expect(w.get(x, below.rooms[below.plan.start].y0, z)).toBe(AIR);
        }
      }
    }
  });
});
