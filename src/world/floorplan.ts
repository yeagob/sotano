// Floor plan generation, Isaac-style (see docs/TECHNICAL.md §1.6 and docs/ROOMS.md).
//
// 1. Start in the middle of a grid and grow outwards with a queue: each room tries its four
//    neighbours, and a new cell is only accepted if it would touch exactly one existing room
//    (so the plan is a tree, no loops) and a coin flip says yes.
// 2. Dead ends (rooms with one neighbour) become special rooms: the farthest one is the boss,
//    another one the treasure room, and a third, if there is one, a locked vault.
// 3. If the plan doesn't have enough rooms or dead ends, try again.
// Pure and deterministic: the same Rng state always gives the same plan.

import type { Rng } from '../core/rng';

/** `path`: a corridor of a Tree-of-Life floor between two emanations (docs/architecture/LEVELS.md §5). */
/** `challenge`: waves of projections every time you walk in, for as long as you like (Isaac's
 *  challenge rooms; docs/design/built/levels/floors/README.md). */
export type RoomType = 'start' | 'normal' | 'treasure' | 'boss' | 'vault' | 'path' | 'challenge';
export type Side = 'N' | 'S' | 'E' | 'W';

export const SIDES: Record<Side, [number, number]> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
export const OPPOSITE: Record<Side, Side> = { N: 'S', S: 'N', E: 'W', W: 'E' };

export interface PlanRoom {
  id: number;
  gx: number; gz: number;
  type: RoomType;
  /** Steps from the start room. */
  dist: number;
  /** Neighbouring room id on each side, if any (doors only ever open from the room's own cell). */
  links: Partial<Record<Side, number>>;
  /** A footprint decided with the plan, in grid cells [east, south] from this cell (the great pit's
   *  crown). The extra cells hold no doors and never show on the map. Default [1, 1]. */
  size?: [number, number];
  /** Home cell inside a reserved footprint, counted from its northwest corner. */
  home?: [number, number];
}

/** A room's footprint (cells east, cells south). */
export const sizeOf = (r: PlanRoom): [number, number] => r.size ?? [1, 1];

/**
 * Presets a room's footprint into the empty cells east of it (2×1) or south of it (1×2). Returns false
 * when the cells are taken or off the grid. The grid (the map) is never touched: the room stays one
 * cell on it, and the carver gives it the cells (docs/architecture/LEVELS.md §10.1).
 */
export function growFootprint(plan: FloorPlan, room: PlanRoom, size: [number, number]): boolean {
  const cells: [number, number][] = [];
  for (let dz = 0; dz < size[1]; dz++) for (let dx = 0; dx < size[0]; dx++) if (dx || dz) cells.push([room.gx + dx, room.gz + dz]);
  if (!cells.every(([x, z]) => x >= 0 && z >= 0 && x < plan.w && z < plan.h && plan.grid[x + z * plan.w] === -1)) return false;
  room.size = size;
  return true;
}

export interface FloorPlan {
  w: number; h: number;
  ox: number; oz: number;
  rooms: PlanRoom[];
  /** Room id per grid cell, -1 if empty. */
  grid: Int16Array;
  start: number;
}

/** `wideBoss`: the boss room must have an empty cell east or west of it, so a boss room two cells
 *  wide always fits there (docs/design/built/levels/README.md, boss rooms). */
/** `bossBlock`: more than that, the boss room must sit at the corner of an empty two-by-two block of cells, so a
 *  boss room of four cells always fits there (floor 9, the Shadow's arena: docs/design/built/bosses/ARENAS.md). */
export interface PlanOptions { w: number; h: number; minRooms: number; maxRooms: number; wideBoss?: boolean; bossBlock?: boolean; hub?: boolean }

export const DEFAULT_PLAN: PlanOptions = { w: 7, h: 7, minRooms: 8, maxRooms: 11 };

/**
 * `start` is the grid cell of the start room (default: the centre). Floors below the first start
 * under the boss room above, which may be on an edge or a corner: if no valid plan turns up,
 * the minimum room count is relaxed step by step before giving up.
 */
export function generatePlan(rng: Rng, opt: PlanOptions = DEFAULT_PLAN, start?: [number, number], fromExit = false): FloorPlan {
  for (let relax = 0; relax <= opt.minRooms - 5; relax++) {
    const o = { ...opt, minRooms: opt.minRooms - relax };
    for (let attempt = 0; attempt < 150; attempt++) {
      const at = start ?? [opt.w >> 1, opt.h >> 1];
      const plan = opt.hub && !fromExit ? tryHub(rng, o, at) : tryPlan(rng, o, at, fromExit);
      if (plan) return plan;
    }
  }
  throw new Error('floorplan: could not generate a valid plan');
}

/** `fromExit`: the plan grows from its exit (the boss / way-down room) instead of its start, so a
 *  floor can end right above where the next one begins; the farthest dead end becomes the start. */
function tryPlan(rng: Rng, { w, h, minRooms, maxRooms, wideBoss, bossBlock }: PlanOptions, [sx, sz]: [number, number], fromExit = false): FloorPlan | null {
  const target = rng.int(minRooms, maxRooms);
  const grid = new Int16Array(w * h).fill(-1);
  const at = (x: number, z: number) => (x < 0 || z < 0 || x >= w || z >= h ? -2 : grid[x + z * w]);
  const cells: [number, number][] = [];
  const add = (x: number, z: number) => { grid[x + z * w] = cells.length; cells.push([x, z]); };
  const filledNeighbours = (x: number, z: number) =>
    Object.values(SIDES).filter(([dx, dz]) => at(x + dx, z + dz) >= 0).length;

  add(sx, sz);
  const queue: [number, number][] = [[sx, sz]];
  let guard = 0; // a grid corner can leave no valid growth: never spin forever
  while (queue.length && cells.length < target && guard++ < 2000) {
    const [x, z] = queue.shift()!;
    for (const [dx, dz] of Object.values(SIDES)) {
      const nx = x + dx, nz = z + dz;
      if (cells.length >= target) break;
      if (at(nx, nz) !== -1) continue;
      if (filledNeighbours(nx, nz) > 1) continue;
      if (rng.chance(0.5)) continue;
      add(nx, nz);
      queue.push([nx, nz]);
    }
    // keep growing from the start if the queue ran dry too early
    if (!queue.length && cells.length < target) queue.push(cells[rng.int(0, cells.length - 1)]);
  }
  if (cells.length < minRooms) return null;

  const rooms: PlanRoom[] = cells.map(([gx, gz], id) => ({ id, gx, gz, type: 'normal', dist: -1, links: {} }));
  for (const r of rooms) {
    for (const [side, [dx, dz]] of Object.entries(SIDES) as [Side, [number, number]][]) {
      const n = at(r.gx + dx, r.gz + dz);
      if (n >= 0) r.links[side] = n;
    }
  }
  distances(rooms, 0);
  const deadEnds = rooms.filter(r => r.id !== 0 && Object.keys(r.links).length === 1);
  if (deadEnds.length < 2) return null;
  deadEnds.sort((a, b) => b.dist - a.dist || a.id - b.id);
  let rest: PlanRoom[];
  let startId = 0;
  if (fromExit) {
    // grown from the way down: the farthest dead end is where the floor begins
    const start = deadEnds[0];
    if (start.dist < 2) return null;
    rooms[0].type = 'boss';
    start.type = 'start';
    startId = start.id;
    distances(rooms, start.id);
    rest = deadEnds.slice(1);
  } else {
    rooms[0].type = 'start';
    // the farthest dead end is the boss, never next to the start; with `wideBoss`, the farthest one
    // with an empty cell east or west to spread into (a large boss room); with `bossBlock`, an empty 2×2 block
    const roomy = (r: PlanRoom) => bossBlock ? blockBeside(at, r.gx, r.gz) !== null : [-1, 1].some(dx => at(r.gx + dx, r.gz) === -1);
    const boss = deadEnds.find(r => r.dist >= 2 && (!wideBoss || roomy(r)));
    if (!boss) return null;
    boss.type = 'boss';
    rest = deadEnds.filter(r => r !== boss);
  }
  const treasure = rest.splice(rng.int(0, rest.length - 1), 1)[0];
  treasure.type = 'treasure';
  if (rest.length) rest[rng.int(0, rest.length - 1)].type = 'vault';

  return { w, h, ox: 0, oz: 0, rooms, grid, start: startId };
}

function tryHub(rng: Rng, { w, h, minRooms, maxRooms, wideBoss, bossBlock }: PlanOptions, [sx, sz]: [number, number]): FloorPlan | null {
  const target = rng.int(minRooms, maxRooms);
  const grid = new Int16Array(w * h).fill(-1);
  const at = (x: number, z: number) => (x < 0 || z < 0 || x >= w || z >= h ? -2 : grid[x + z * w]);
  const cells: [number, number][] = [];
  const add = (x: number, z: number) => { grid[x + z * w] = cells.length; cells.push([x, z]); };
  const filledNeighbours = (x: number, z: number) =>
    Object.values(SIDES).filter(([dx, dz]) => at(x + dx, z + dz) >= 0).length;

  const owner: number[] = [];
  add(sx, sz);
  owner.push(-1);
  const queue: [number, number][] = [];
  for (const [dx, dz] of Object.values(SIDES)) if (at(sx + dx, sz + dz) === -1) { owner.push(cells.length); add(sx + dx, sz + dz); queue.push([sx + dx, sz + dz]); }
  let guard = 0;
  while (queue.length && cells.length < target && guard++ < 4000) {
    const [x, z] = queue.shift()!;
    const from = owner[grid[x + z * w]];
    for (const [dx, dz] of Object.values(SIDES)) {
      const nx = x + dx, nz = z + dz;
      if (cells.length >= target) break;
      if (at(nx, nz) !== -1) continue;
      if (filledNeighbours(nx, nz) > 1) continue;
      if (rng.chance(0.5)) continue;
      owner.push(from);
      add(nx, nz);
      queue.push([nx, nz]);
    }
    if (!queue.length && cells.length < target) {
      const grows = (i: number) => i > 0 && Object.values(SIDES).some(([dx, dz]) => {
        const nx = cells[i][0] + dx, nz = cells[i][1] + dz;
        return at(nx, nz) === -1 && filledNeighbours(nx, nz) <= 1;
      });
      const live = cells.map((_, i) => i).filter(grows);
      if (!live.length) break;
      const size = (b: number) => owner.filter(o => o === b).length;
      const least = Math.min(...live.map(i => size(owner[i])));
      const small = live.filter(i => size(owner[i]) === least);
      queue.push(cells[small[rng.int(0, small.length - 1)]]);
    }
  }
  if (cells.length < minRooms) return null;
  if ([...new Set(owner.filter(o => o >= 0))].filter(b => owner.filter(o => o === b).length >= 3).length < 3) return null;

  const rooms: PlanRoom[] = cells.map(([gx, gz], id) => ({ id, gx, gz, type: 'normal', dist: -1, links: {} }));
  linkByAdjacency(rooms, grid, w, h);
  if (Object.keys(rooms[0].links).length < 3) return null;
  const branch = branchesOf(rooms, 0);
  distances(rooms, 0);
  const radius = Math.max(...rooms.map(r => r.dist));
  const span = diameterOf(rooms);
  if (radius > Math.ceil(span / 2) + 1) return null;
  const deadEnds = rooms.filter(r => r.id !== 0 && Object.keys(r.links).length === 1);
  const roomy = (r: PlanRoom) => bossBlock ? blockBeside(at, r.gx, r.gz) !== null : !wideBoss || [-1, 1].some(dx => at(r.gx + dx, r.gz) === -1);
  const far = Math.max(3, Math.ceil(span / 2));
  const inside = (r: PlanRoom) => r.gx > 1 && r.gz > 1 && r.gx < w - 2 && r.gz < h - 2;
  const apart = (r: PlanRoom) => Math.abs(r.gx - sx) + Math.abs(r.gz - sz);
  const bosses = deadEnds.filter(r => r.dist >= far && roomy(r) && inside(r) && apart(r) >= Math.ceil(w / 3));
  if (!bosses.length) return null;
  const best = Math.max(...bosses.map(r => r.dist));
  const boss = bosses.filter(r => r.dist >= best - 1).sort((a, b) => apart(b) - apart(a) || b.dist - a.dist || a.id - b.id)[0];
  boss.type = 'boss';
  rooms[0].type = 'start';
  const taken = new Set([branch[boss.id]]);
  const endOf = (type: RoomType) => {
    const open = deadEnds.filter(r => r.type === 'normal' && !taken.has(branch[r.id]));
    const pool = open.some(r => r.dist >= 2) ? open.filter(r => r.dist >= 2) : open;
    if (!pool.length) return false;
    const top = Math.max(...pool.map(r => r.dist));
    const ends = pool.filter(r => r.dist === top);
    const r = ends[rng.int(0, ends.length - 1)];
    r.type = type;
    taken.add(branch[r.id]);
    return true;
  };
  if (!endOf('treasure')) return null;
  endOf('vault');
  return { w, h, ox: 0, oz: 0, rooms, grid, start: 0 };
}

export function branchesOf(rooms: readonly PlanRoom[], from: number): number[] {
  const branch = rooms.map(() => -1);
  branch[from] = from;
  const bfs: number[] = [];
  for (const n of Object.values(rooms[from].links) as number[]) { branch[n] = n; bfs.push(n); }
  while (bfs.length) {
    const r = bfs.shift()!;
    for (const n of Object.values(rooms[r].links) as number[]) if (branch[n] < 0) { branch[n] = branch[r]; bfs.push(n); }
  }
  return branch;
}

export function diameterOf(rooms: readonly PlanRoom[]): number {
  const far = (from: number): [number, number] => {
    const d = rooms.map(() => -1);
    d[from] = 0;
    const bfs = [from];
    let last = from;
    while (bfs.length) {
      const r = bfs.shift()!;
      last = r;
      for (const n of Object.values(rooms[r].links) as number[]) if (d[n] < 0) { d[n] = d[r] + 1; bfs.push(n); }
    }
    return [last, d[last]];
  };
  return far(far(0)[0])[1];
}

/** The first empty two-by-two block of cells with (x, z) at its corner, as the [dx, dz] it spreads to, or null. */
export function blockBeside(at: (x: number, z: number) => number, x: number, z: number): [number, number] | null {
  for (const dz of [-1, 1]) for (const dx of [-1, 1])
    if (at(x + dx, z) === -1 && at(x, z + dz) === -1 && at(x + dx, z + dz) === -1) return [dx, dz];
  return null;
}

/** Steps from `from` to every room (BFS over links). */
function distances(rooms: PlanRoom[], from: number) {
  for (const r of rooms) r.dist = -1;
  rooms[from].dist = 0;
  const bfs = [from];
  while (bfs.length) {
    const r = rooms[bfs.shift()!];
    for (const n of Object.values(r.links) as number[]) if (rooms[n].dist < 0) { rooms[n].dist = r.dist + 1; bfs.push(n); }
  }
}

/**
 * The Tree of Life on the room grid (docs/architecture/LEVELS.md §5.1): ten emanations on three
 * pillars and the paths between them. `L` the kingdom (you land here), `K` the crown (the way down),
 * `T` beauty, the heart (treasure), `Y` foundation (the vault, where the floor keeps one); the other
 * letters are emanations with projections; `+` a path. Names in docs only (meanings, never sacred names).
 */
export const TREE_LAYOUT = [
  '...K...',
  '.B+++C.',
  '.+.+.+.',
  '.G+T+M.',
  '.+.+.+.',
  '.O+Y+N.',
  '..+L+..',
];

/** Where the kingdom (entry) and the crown (exit) sit, unmirrored and mirrored. */
export const TREE_ENTRY: [number, number] = [3, 6];
export const TREE_EXIT: [number, number] = [3, 0];
export const treeCell = ([x, z]: [number, number], mirrored: boolean): [number, number] => [x, mirrored ? 6 - z : z];

/**
 * A Tree-of-Life floor. Deterministic (it draws nothing): every touching pair of cells is joined, so
 * the plan has loops, like the Tree. `mirrored` flips it north–south so the crown of one floor lies
 * over the kingdom of the next (as above, so below). `vault`: does the foundation keep a vault?
 */
export function treePlan(mirrored: boolean, vault: boolean, wideCrown = false, centralTemple = wideCrown): FloorPlan {
  const w = 7, h = 7;
  const grid = new Int16Array(w * h).fill(-1);
  const rooms: PlanRoom[] = [];
  const roles: Record<string, RoomType> = { L: 'start', K: 'boss', T: 'treasure', Y: vault ? 'vault' : 'normal', '+': 'path' };
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    // The last crown takes the three central cells of the three crownward rows.
    const temple = centralTemple && r <= 2 && c >= 2 && c <= 4;
    const ch = temple ? (r === 1 && c === 3 ? 'K' : '.') : TREE_LAYOUT[r][c];
    if (ch === '.') continue;
    const gz = mirrored ? h - 1 - r : r;
    const room: PlanRoom = { id: rooms.length, gx: c, gz, type: roles[ch] ?? 'normal', dist: -1, links: {} };
    grid[c + gz * w] = room.id;
    rooms.push(room);
  }
  linkByAdjacency(rooms, grid, w, h);
  if (centralTemple) {
    const crown = rooms.find(r => r.type === 'boss')!;
    crown.size = [3, 3];
    crown.home = [1, 1];
    const approach = rooms[grid[3 + 3 * w]];
    const side = mirrored ? 'N' : 'S';
    crown.links[side] = approach.id;
    approach.links[OPPOSITE[side]] = crown.id;
  }
  const start = rooms.find(r => r.type === 'start')!.id;
  distances(rooms, start);
  const plan = { w, h, ox: 0, oz: 0, rooms, grid, start };
  if (wideCrown && !centralTemple) growFootprint(plan, rooms.find(r => r.type === 'boss')!, [2, 1]);
  return plan;
}

export const TUTORIAL_LAYOUT: readonly string[] = [
  '.......',
  '.......',
  '..fed..',
  '..g.c..',
  '..h.b..',
  '..TSa..',
  '...B...',
];

export function tutorialPlan(): FloorPlan {
  const w = 7, h = 7;
  const grid = new Int16Array(w * h).fill(-1);
  const rooms: PlanRoom[] = [];
  const roles: Record<string, RoomType> = { S: 'start', B: 'boss', T: 'treasure' };
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const ch = TUTORIAL_LAYOUT[z][x];
    if (ch === '.') continue;
    const room: PlanRoom = { id: rooms.length, gx: x, gz: z, type: roles[ch] ?? 'normal', dist: -1, links: {} };
    grid[x + z * w] = room.id;
    rooms.push(room);
  }
  linkByAdjacency(rooms, grid, w, h);
  const start = rooms.find(r => r.type === 'start')!.id;
  distances(rooms, start);
  return { w, h, ox: 0, oz: 0, rooms, grid, start };
}

function linkByAdjacency(rooms: PlanRoom[], grid: Int16Array, w: number, h: number) {
  for (const room of rooms) for (const [side, [dx, dz]] of Object.entries(SIDES) as [Side, [number, number]][]) {
    const x = room.gx + dx, z = room.gz + dz;
    if (x < 0 || z < 0 || x >= w || z >= h) continue;
    const n = grid[x + z * w];
    if (n >= 0) room.links[side] = n;
  }
}
