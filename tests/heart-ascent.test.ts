// The ascent from the Roots to the giant tree (issue #900, src/world/staircase.ts `heartRoute`). After the Shadow, every
// new run carves the heart well: a short tunnel from a ring room of the Roots into the empty cell under the tree's centre,
// and a two-lap spiral up from it into the centre of the roots hall. These tests walk the real carved world (floor 0, the
// well, the tree's first story grown with the run's flags) and measure the route a player takes: its length, how often it
// goes round the floor, how far from the tree it strays, whether it ever comes out under the open sky, and whether its
// climb winds round the tree's centre. The same measures run on the corner staircase (the route before #900) and must fail
// there, so they tell the two routes apart.

import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { ROOM_D, ROOM_W } from '../src/content/rooms';
import { GEN_VERSION } from '../src/core/seed';
import { parseRunSnapshot } from '../src/save/run-snapshot-parse';
import { cellOf, FIRST_FLOOR, floorY, SURFACE_Y, WORLD_SIZE, type FloorResult, type RoomInfo } from '../src/world/floor';
import { MOUTH_R } from '../src/world/heart-well';
import {
  ascentOf, canHostLanding, carveStairNow, HEART_WELL, heartRoute, heartStepPos, inHeartWell, NEW_RUN_ASCENT, STAIR_START_FLOOR,
  stairRoute, type AscentRoute,
} from '../src/world/staircase';
import { GiantTree, TREE_STORIES, TRUNK_WALL } from '../src/world/tree';
import type { VoxelWorld } from '../src/world/world';
import { buildRun } from './helpers';
import { sampleSnapshot } from './helpers/run-snapshot';

const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;
const Y0 = floorY(FIRST_FLOOR);
const HALL = SURFACE_Y + 1;
/** Inside the trunk's wall at the roots hall: a cell this close to the tree's axis is under the tree, not the open sky. */
const INSIDE_TRUNK = TREE_STORIES[0].r - TRUNK_WALL;
const SEEDS = [1, 2, 3, 0xbeef, 15485863, 104729];

/** The run's floor 0 with the staircase carved on `route` and the tree's first story grown with the run's flags. */
function world(seed: number, route: AscentRoute, easyRoots: boolean) {
  const run = buildRun(seed, 1, undefined, { easyRoots });
  const before = run.w.data.slice();
  carveStairNow(run.w, run.floors, STAIR_START_FLOOR, route);
  const carved = run.w.data.slice();
  const tree = new GiantTree(run.w, SURFACE_Y, i => run.rr.fork('tree', i), () => route === 'corner', run.rr.genVersion, () => route === 'heart');
  tree.grow(0);
  return { w: run.w, f: run.floors[0], before, carved };
}

/**
 * The shortest walk (fewest moves) from `start` to a stand at the roots hall's centre: steps of one block up with a free
 * head, drops of up to eight, three blocks of air over every stand. It never digs or builds. Returns the cells in order.
 */
function shortestWalk(w: VoxelWorld, start: [number, number, number]): [number, number, number][] | null {
  const air = (x: number, y: number, z: number) => !w.inside(x, y, z) || w.get(x, y, z) === AIR;
  const stand = (x: number, y: number, z: number) => w.inside(x, y - 1, z) && !air(x, y - 1, z) && air(x, y, z) && air(x, y + 1, z) && air(x, y + 2, z);
  const inRegion = (x: number, y: number, z: number) => w.inside(x, y, z) && y >= Y0 - 1 && y <= HALL + 12;
  const goal = (x: number, y: number, z: number) => y === HALL && Math.hypot(x - CX, z - CZ) <= 3;
  const parent = new Map<number, number>();
  const s = w.idx(...start);
  if (!stand(...start)) return null;
  parent.set(s, -1);
  const queue = [s];
  for (let h = 0; h < queue.length; h++) {
    const i = queue[h], [x, y, z] = w.coords(i);
    if (goal(x, y, z)) {
      const path: [number, number, number][] = [];
      for (let k = i; k !== -1; k = parent.get(k)!) path.push(w.coords(k));
      return path.reverse();
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      const go = (ny: number) => {
        if (!inRegion(nx, ny, nz) || !stand(nx, ny, nz)) return;
        const k = w.idx(nx, ny, nz);
        if (!parent.has(k)) { parent.set(k, i); queue.push(k); }
      };
      go(y);
      if (air(x, y + 3, z)) go(y + 1);
      if (inRegion(nx, y, nz) && air(nx, y, nz) && air(nx, y + 1, nz) && air(nx, y + 2, nz) && air(nx, y - 1, nz)) {
        let ny = y - 1;
        while (ny > Y0 - 1 && air(nx, ny - 1, nz)) ny--;
        if (y - ny <= 8) go(ny);
      }
    }
  }
  return null;
}

/** Signed turns round the tree's axis of a run of cells (positive clockwise seen from above, as the spiral climbs). */
function turns(cells: [number, number, number][]): number {
  let sum = 0;
  for (let i = 1; i < cells.length; i++) {
    const a = Math.atan2(cells[i - 1][2] - CZ, cells[i - 1][0] - CX), b = Math.atan2(cells[i][2] - CZ, cells[i][0] - CX);
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    sum += d;
  }
  return sum / (Math.PI * 2);
}

/** What the route asks of the player, measured on its shortest walk. */
function measure(path: [number, number, number][]) {
  // the climb starts where the walk leaves floor 0's level for the last time (a step in a room is not the climb)
  let last = 0;
  path.forEach(([, y], i) => { if (y <= Y0) last = i; });
  const ground = path.slice(0, last + 1);
  const climb = path.slice(last + 1).filter(([, y]) => y < HALL);
  return {
    /** Moves from the spawn to the hall's centre. */
    moves: path.length - 1,
    /** Turns round the tree's axis on the floor of the Roots, before the climb. */
    groundTurns: Math.abs(turns(ground)),
    /** Turns round the tree's axis while climbing. */
    climbTurns: turns(climb),
    /** The furthest the route strays from the tree's axis. */
    farthest: Math.max(...path.map(([x, , z]) => Math.hypot(x - CX, z - CZ))),
    /** Cells walked above the grass and outside the trunk: under the open sky, before reaching the tree. */
    openSky: path.filter(([x, y, z]) => y >= HALL && Math.hypot(x - CX, z - CZ) > INSIDE_TRUNK).length,
    /** Climbing cells away from the tree's axis (more than the well's corner). */
    climbAway: climb.filter(([x, , z]) => Math.hypot(x - CX, z - CZ) > 3).length,
  };
}

const spawnOf = (f: FloorResult): [number, number, number] => [Math.floor(f.spawn[0]), Math.floor(f.spawn[1]), Math.floor(f.spawn[2])];

/** The two tiles just inside the gap a landing opens in its room. */
function doorTiles(rm: RoomInfo, side: 'n' | 's' | 'e' | 'w'): [number, number, number][] {
  const { hx, hz } = rm, y0 = rm.y0;
  if (side === 'n') return [[hx + 5, y0, hz], [hx + 6, y0, hz]];
  if (side === 's') return [[hx + 5, y0, hz + ROOM_D - 1], [hx + 6, y0, hz + ROOM_D - 1]];
  if (side === 'w') return [[hx, y0, hz + 2], [hx, y0, hz + 3]];
  return [[hx + ROOM_W - 1, y0, hz + 2], [hx + ROOM_W - 1, y0, hz + 3]];
}

describe('the ascent: a new run carves the heart well', () => {
  it('a new run carves the heart well; a run saved before it resumes with the corner staircase', () => {
    expect(NEW_RUN_ASCENT).toBe('heart');
    expect(ascentOf(undefined)).toBe('corner');
    expect(ascentOf('heart')).toBe('heart');
    expect(ascentOf('corner')).toBe('corner');
  });

  it('the save keeps the ascent, reads a save without it as the corner one, and refuses an unknown one', () => {
    const old = sampleSnapshot();
    delete (old.inputs as { ascent?: string }).ascent;
    expect(parseRunSnapshot(JSON.parse(JSON.stringify(old)))!.inputs.ascent).toBeUndefined();
    const heart = { ...sampleSnapshot(), inputs: { ...sampleSnapshot().inputs, ascent: 'heart' as const } };
    expect(parseRunSnapshot(JSON.parse(JSON.stringify(heart)))!.inputs.ascent).toBe('heart');
    const bad = { ...sampleSnapshot(), inputs: { ...sampleSnapshot().inputs, ascent: 'spiral' } };
    expect(parseRunSnapshot(JSON.parse(JSON.stringify(bad)))).toBeNull();
    expect(sampleSnapshot().header.genVersion).toBe(GEN_VERSION);
  });

  it('the well stands in the empty cell at the heart of the Roots, centred under the tree', () => {
    for (const easyRoots of [false, true]) {
      const { f } = world(1, 'heart', easyRoots);
      const [gx, gz] = cellOf(f.plan, CX, CZ);
      expect(f.plan.grid[gx + gz * f.plan.w]).toBe(-1);
      expect(f.space[gx + gz * f.plan.w]).toBe(-1);
      expect([HEART_WELL.cx, HEART_WELL.cz]).toEqual([CX, CZ]);
      // floor 0's level and the grass are two whole laps apart, so the climb leaves on the side it entered
      const l = heartRoute(f)!;
      expect(heartStepPos(Y0, l.entry)).toBe(l.entry);
      expect(heartStepPos(HALL, l.entry)).toBe(l.entry);
      expect(HALL - Y0).toBe(16);
    }
  });
});

describe('the ascent: the route a player walks (easy layout, from the spawn)', () => {
  it('reaches the tree\'s centre in a short walk, at most one turn round the Roots, then a spiral round the tree\'s axis', () => {
    for (const seed of SEEDS) {
      const { w, f } = world(seed, 'heart', true);
      const path = shortestWalk(w, spawnOf(f));
      expect(path, `seed ${seed}: no walk to the tree`).not.toBeNull();
      const m = measure(path!);
      expect(m.moves, `seed ${seed}: moves`).toBeLessThanOrEqual(120);
      expect(m.groundTurns, `seed ${seed}: turns round the floor`).toBeLessThanOrEqual(1);
      expect(m.climbTurns, `seed ${seed}: the climb spirals`).toBeGreaterThanOrEqual(1.5);
      expect(m.farthest, `seed ${seed}: strays`).toBeLessThanOrEqual(40);
      expect(m.openSky, `seed ${seed}: under the open sky`).toBe(0);
      expect(m.climbAway, `seed ${seed}: climbs away from the tree`).toBe(0);
    }
  }, 120_000);

  it('the corner staircase, the route before #900, fails the same measures', () => {
    const { w, f } = world(SEEDS[0], 'corner', true);
    const path = shortestWalk(w, spawnOf(f));
    expect(path).not.toBeNull();
    const m = measure(path!);
    expect(m.moves).toBeGreaterThan(120);
    expect(m.farthest).toBeGreaterThan(40);
    expect(m.openSky).toBeGreaterThan(0);
    expect(m.climbAway).toBeGreaterThan(0);
    expect(m.climbTurns).toBeLessThan(1.5);
  }, 120_000);
});

describe('the ascent: the well and its tunnel (both layouts)', () => {
  it('opens from a ring room next to the well that never seals, on a side with no door, and climbs from it to the hall', () => {
    for (const easyRoots of [false, true]) for (const seed of SEEDS) {
      const { w, f } = world(seed, 'heart', easyRoots);
      const l = heartRoute(f)!;
      expect(l, `seed ${seed}`).not.toBeNull();
      const rm = f.rooms.find(r => r.id === l.room)!;
      expect(canHostLanding(rm)).toBe(true);
      expect(rm.doors[l.side.toUpperCase() as 'N' | 'S' | 'E' | 'W']).toBeUndefined();
      const [gx, gz] = cellOf(f.plan, CX, CZ);
      expect(Math.abs(rm.gx - gx) + Math.abs(rm.gz - gz)).toBe(1);
      // the Roots' plan as it is: the open room east of the heart, through its west wall (ASCENT.md)
      expect([rm.template, l.side]).toEqual(['roots-mend', 'w']);
      // the ring's nearest such room: never more than half the ring from the start
      expect(f.plan.rooms[f.rooms.indexOf(rm)].dist).toBeLessThanOrEqual(3);
      // from inside the room's gap, without digging or building, up into the hall's centre
      const path = shortestWalk(w, doorTiles(rm, l.side)[0]);
      expect(path, `seed ${seed} easy ${easyRoots}`).not.toBeNull();
      const m = measure(path!);
      expect(m.openSky).toBe(0);
      expect(m.climbAway).toBe(0);
      expect(m.moves).toBeLessThanOrEqual(60);
    }
  }, 120_000);

  it('touches only the well, its tunnel and the floor laid under them; never a room\'s open space, never below floor 0', () => {
    for (const seed of SEEDS) {
      const { f, before, carved, w } = world(seed, 'heart', false);
      const l = heartRoute(f)!;
      const tunnel = new Set(l.tunnel.map(([x, y, z]) => `${x},${y},${z}`));
      const under = new Set(l.tunnel.filter(([, y]) => y === Y0).map(([x, , z]) => `${x},${Y0 - 1},${z}`));
      for (let i = 0; i < before.length; i++) {
        if (before[i] === carved[i]) continue;
        const [x, y, z] = w.coords(i), k = `${x},${y},${z}`;
        expect(inHeartWell(x, z) || tunnel.has(k) || under.has(k), `seed ${seed}: ${k}`).toBe(true);
        expect(y).toBeGreaterThanOrEqual(Y0 - 1);
        expect(y).toBeLessThanOrEqual(SURFACE_Y);
        for (const rm of f.rooms) {
          const inside = x >= rm.x0 && x < rm.x0 + rm.w && z >= rm.z0 && z < rm.z0 + rm.d && rm.open[(x - rm.x0) + (z - rm.z0) * rm.w];
          expect(!!inside, `seed ${seed}: in room ${rm.id} at ${k}`).toBe(false);
        }
      }
      // the core is living wood from floor 0's level to the grass, and the last step is the grass of the hall's floor
      for (let y = Y0; y <= SURFACE_Y; y++) expect(carved[w.idx(CX, y, CZ)]).toBe(MAT.log);
    }
  }, 120_000);

  it('the tree leaves the mouth open when the heart well is on, and keeps its mound when it is off', () => {
    const on = world(1, 'heart', true).w, off = buildRun(1, 1).w;
    const rr = buildRun(1, 1).rr;
    new GiantTree(off, SURFACE_Y, i => rr.fork('tree', i), () => false, rr.genVersion, () => false).grow(0);
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
      if (Math.hypot(dx, dz) > MOUTH_R) continue;
      for (let y = HALL; y <= HALL + 2; y++) expect(on.get(CX + dx, y, CZ + dz)).toBe(AIR);
    }
    expect(off.get(CX, HALL, CZ)).not.toBe(AIR);
  }, 120_000);

  it('the corner staircase is unchanged: its landing on floor 0 is still the corner one', () => {
    const { f } = world(1, 'corner', true);
    expect(stairRoute(f).room).toBeGreaterThanOrEqual(0);
  }, 120_000);
});
