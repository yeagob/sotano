import { AIR, MAT } from '../content/materials';
import { Rng, hashPath } from '../core/rng';
import { ZONE_RADIUS } from './outer-zones';

// The facade is close enough to read through the ice fog from the existing northern arrival.
// Coordinates in the plan are voxel *cells*; d is relative to the terrain's surfaceY.
const CELLS = 9, PITCH = 6, LAST = CELLS * PITCH, MID = LAST / 2;
const FLOOR = 7, APRON = 9, WALL_H = 6, CROWN_H = 35, OUTSET = 4;
const DIRS = [[0,-1], [1,0], [0,1], [-1,0]] as const;
const northCell = Math.floor(CELLS / 2), entranceCell = (CELLS - 1) * CELLS + northCell;
const locks = [1,1,1,1,2,2,2,2,3,3] as const;

export interface IceCache {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly d: number;
  readonly keys: 1 | 2 | 3;
}

function adjacent(cell: number, dir: number): number {
  const x = cell % CELLS + DIRS[dir][0], z = Math.floor(cell / CELLS) + DIRS[dir][1];
  return x < 0 || z < 0 || x >= CELLS || z >= CELLS ? -1 : z * CELLS + x;
}

// A perfect maze: every chamber and both outside portals are mutually reachable without a key.
// No terrain RNG stream is consumed. The cell bitmap and treasure coordinates are built once.
function carve(seed: number) {
  const rng = new Rng(hashPath(seed, ['outer-ice', 'corridors-v1']));
  const links = new Uint8Array(CELLS * CELLS), seen = new Uint8Array(links.length);
  const stack = [entranceCell], depths = new Uint16Array(links.length);
  seen[entranceCell] = 1;
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const options = DIRS.map((_, i) => i).filter(i => { const n = adjacent(cell, i); return n >= 0 && !seen[n]; });
    if (!options.length) { stack.pop(); continue; }
    const dir = rng.pick(options), n = adjacent(cell, dir);
    seen[n] = 1; depths[n] = depths[cell] + 1;
    links[cell] |= 1 << dir; links[n] |= 1 << ((dir + 2) % 4);
    stack.push(n);
  }
  return { links, depths };
}

/** A pared stone plinth, dark framing and ice panels read as separate broad bands at fog distance. */
function masonry(h: number, top: number, edge: boolean): number {
  if (h <= 0) return h >= -1 || edge ? MAT.obsidian : MAT.stone;
  if (h <= 2 || h === 12 || h === 19) return MAT.stone;
  if (edge || h === 3 || h === 13 || h === 20 || h === top || top - h === 4) return MAT.obsidian;
  return MAT.ice;
}

/** Ring elevations. Every relief stops at the outer wall, never taking walkable space from the maze. */
function facade(u: number, v: number, h: number, d: number, ground: number): number {
  const front = v <= 0 || v >= LAST, side = u <= 0 || u >= LAST;
  if ((!front && !side) || d < ground) return -1;
  const ax = Math.min(Math.abs(u), Math.abs(u - LAST)), az = Math.min(Math.abs(v), Math.abs(v - LAST));
  const corner = Math.max(ax,az);
  if (corner <= 4) {
    // Tall tapered octagonal keeps, with different north and south crowns.
    const nearFront = v > MID, peak = nearFront ? 31 : 35;
    const top = peak - 4 * corner - Number(ax + az > corner + 2) * 3;
    if (h <= top) {
      // The lantern course cuts straight through both exposed sides of each keep.
      const slot = ((ax <= 1 && az >= 2 && az <= 3) || (az <= 1 && ax >= 2 && ax <= 3));
      const slotBase = nearFront ? 15 : 17;
      if (slot && h >= slotBase && h <= slotBase + 5 - Number(ax + az === 4)) return AIR;
      // The desert feature owns this registry entry. Isolated previews keep their
      // original masonry until it is present. Inlays never reach below the crown.
      const diamond = MAT.diamond;
      if (diamond !== undefined && h >= peak - 9 &&
          (corner <= 1 || (corner === 2 && ax === az)) &&
          (h === top || h === peak - 8 || h === peak - 4)) return diamond;
      return masonry(h, top, ax + az === corner + 1 && h > 4);
    }
  }
  if (front && u >= 0 && u <= LAST && az <= 3) {
    const m = Math.abs(u - MID);
    const buttress = Math.abs(m - 6);
    // Outer portal buttresses spring up as four separate flanking pinnacles.
    if (buttress <= 2 && az <= 3 && m >= 4) {
      const top = 29 - 4 * buttress - 3 * az;
      if (h <= top) return masonry(h, top, buttress === 2 || (az === 3 && buttress === 1));
    }
    const depth = m <= 10 ? 2 : 1;
    if (az > depth) return -1;
    if (m <= 2) {
      const lintel = 8 - m;
      if (h >= 1 && h < lintel) return AIR;
      if (h === lintel || h === lintel + 1) return MAT.obsidian;
    }
    const top = m <= 10 ? 24 - m - az : 14 + Number(u % 6 === 0) - az;
    if (h > top) return -1;
    // A window above each portal and two pointed openings in each long wing.
    const slit = m <= 10 ? m : Math.min(Math.abs(m - 12),Math.abs(m - 19));
    const sill = m <= 10 ? 14 : 5, crown = m <= 10 ? 18 : 10;
    if (slit <= 1 && h >= sill && h <= crown - 2 * slit) return AIR;
    const frame = (slit <= 2 && h >= sill - 1 && h <= crown + 1 - 2 * Math.max(0, slit-1));
    return masonry(h, top, frame || (u % 6 === 0 && h > 3));
  }
  if (side && v >= 0 && v <= LAST && ax <= 2) {
    const shoulder = Math.min(Math.abs(v - 18), Math.abs(v - 36));
    const top = shoulder <= 3 ? 26 - 3 * shoulder - 3 * ax : 12 + Number(v % 6 === 0) - ax;
    if ((shoulder <= 3 || ax <= 1) && h <= top) {
      const slit = v % 6 === 3;
      if (slit && h >= 4 && h <= 8) return AIR;
      if (shoulder <= 1 && h >= 15 && h <= 19 - shoulder) return AIR;
      const frame = (v % 6 >= 2 && v % 6 <= 4 && h >= 3 && h <= 9);
      return masonry(h, top, frame || (v % 6 === 0 && h > 3));
    }
  }
  return -1;
}

export function createIceTemple(seed: number, cx: number, cz: number, includeStations = false) {
  const x0 = cx - MID, z0 = cz - ZONE_RADIUS - 14 - LAST;
  const { links, depths } = carve(seed);
  const cells = Array.from(links.keys()).filter(c => c !== entranceCell && depths[c] > 4);
  // Prefer one-way alcoves; use separated galleries if a seed has fewer than ten blind ends.
  const deadEnd = (cell: number) => Number((links[cell] & (links[cell] - 1)) === 0);
  cells.sort((a,b) => deadEnd(b) - deadEnd(a) || depths[b] - depths[a] || a - b);
  const chosen: number[] = [];
  for (const gap of [3, 2, 1]) {
    for (const c of cells) {
      if (chosen.length === locks.length) break;
      if (chosen.every(n => Math.abs(n % CELLS - c % CELLS) + Math.abs(Math.floor(n / CELLS) - Math.floor(c / CELLS)) >= gap)) chosen.push(c);
    }
  }
  chosen.sort((a,b) => depths[a] - depths[b] || a - b);
  const chests: IceCache[] = chosen.map((c,i) => ({
    id: 'ice:' + c, x: x0 + (c % CELLS) * PITCH + 2, z: z0 + Math.floor(c / CELLS) * PITCH + 2,
    d: FLOOR + 1, keys: locks[i],
  }));
  // Reserve a chamber that is well inland whichever portal the player uses. The choice
  // is derived from the maze, and does not change any existing treasure coordinates.
  const northDepths = new Uint8Array(links.length);
  northDepths.fill(255);
  northDepths[northCell] = 0;
  const walk = [northCell];
  for (let i = 0; i < walk.length; i++) {
    const cell = walk[i];
    for (let dir = 0; dir < DIRS.length; dir++) {
      if (!(links[cell] & (1 << dir))) continue;
      const n = adjacent(cell, dir);
      if (northDepths[n] !== 255) continue;
      northDepths[n] = northDepths[cell] + 1;
      walk.push(n);
    }
  }
  const rewardCell = cells.filter(c => !chosen.includes(c))
    .sort((a,b) => Math.min(depths[b], northDepths[b]) - Math.min(depths[a], northDepths[a]) || a - b)[0];
  const altarX = x0 + (rewardCell % CELLS) * PITCH + 3;
  const altarZ = z0 + Math.floor(rewardCell / CELLS) * PITCH + 3;
  const reward = { id: 'ice:thoughtstopping', x: altarX, z: altarZ, d: FLOOR + 2, item: 'thoughtstopping' } as const;

  const size = LAST + 1, walls = new Uint8Array(size * size), arches = new Uint8Array(walls.length);
  for (let z = 1; z < LAST; z++) for (let x = 1; x < LAST; x++) {
    const idx = x + size * z, rx = x % PITCH, rz = z % PITCH;
    const col = Math.floor(x / PITCH), row = Math.floor(z / PITCH), cell = row * CELLS + col;
    const junction = rx === 0 && rz === 0;
    const gap = rx === 0 || rz === 0;
    if (junction || (rx === 0 && !(links[cell] & 8)) || (rz === 0 && !(links[cell] & 1))) {
      walls[idx] = WALL_H + Number(junction) * 2;
    } else if (gap) {
      // Pointed ribs touch at staggered heights. The open gallery under them is never narrowed.
      arches[idx] = 4 + Math.min(rx || rz, PITCH - (rx || rz));
    }
  }
  const structure = {
    key: 'iceTemple' as const,
    x0: x0 - OUTSET, x1: x0 + LAST + OUTSET, z0: z0 - APRON, z1: z0 + LAST + APRON, d0: -9, d1: FLOOR + CROWN_H,
    at(x: number, d: number, z: number, ground: number): number {
      const u = x - x0, v = z - z0, h = d - FLOOR;
      const architectural = facade(u,v,h,d,ground);
      if (architectural >= 0 && (h > 0 || Math.abs(u-MID) > 3 || (v > 0 && v < LAST))) return architectural;
      if (u < 0 || u > LAST) return -1;
      if (v < 0 || v > LAST) {
        const outward = Math.max(-v, v - LAST);
        if (outward > APRON || Math.abs(u - MID) > 3) return -1;
        // Approach from either frozen water or rock. Never carve away an existing landing.
        const tread = Math.max(0, FLOOR - outward);
        if (d < ground || d > tread) return -1;
        return d === tread && (Math.abs(u - MID) >= 2 || outward === APRON) ? MAT.flagstone : MAT.ice;
      }
      const altarDistance = Math.abs(x-altarX) + Math.abs(z-altarZ);
      if (h === 1 && altarDistance === 0) return MAT.pedestal;
      if (h === 0 && altarDistance <= 1) return altarDistance === 0 ? MAT.obsidian : MAT.starstone;
      if (h <= 0) return d >= ground || h >= -1 ? MAT.ice : -1;
      const idx = u + size * v, wall = walls[idx], arch = arches[idx];
      if (wall && h <= wall) return h === wall || (h <= 2 && wall > WALL_H) ? MAT.obsidian : MAT.ice;
      if (arch > 1 && h >= arch && h <= arch + 1) return h === arch ? MAT.obsidian : MAT.ice;
      return AIR;
    },
  };
  // Door line and chest centre tiles stay clear. The fixtures sit along the back of two southern rooms.
  const stations = [
    { id: 'ice:kitchen', kind: 'kitchen', x: x0 + 19, z: z0 + 49, d: FLOOR + 1 },
    { id: 'ice:laboratory', kind: 'laboratory', x: x0 + 33, z: z0 + 49, d: FLOOR + 1 },
  ] as const;
  return { structure, chests, reward, entrance: { x: cx, d: FLOOR + 1, z: z0 + LAST }, ...(includeStations ? { stations } : {}) };
}
