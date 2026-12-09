import { AIR, MAT } from '../content/materials';
import { Rng, hashPath } from '../core/rng';
import { ZONE_RADIUS } from './outer-zones';

// The facade is close enough to read through the ice fog from the existing northern arrival.
// Coordinates in the plan are voxel *cells*; d is relative to the terrain's surfaceY.
const CELLS = 9, PITCH = 6, LAST = CELLS * PITCH, MID = LAST / 2;
const FLOOR = 7, APRON = 9, WALL_H = 6, TOWER_H = 19;
const DIRS = [[0,-1], [1,0], [0,1], [-1,0]] as const;
const entranceCell = (CELLS - 1) * CELLS + Math.floor(CELLS / 2);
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

export function createIceTemple(seed: number, cx: number, cz: number) {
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
    id: 'ice-' + c, x: x0 + (c % CELLS) * PITCH + 2, z: z0 + Math.floor(c / CELLS) * PITCH + 2,
    d: FLOOR + 1, keys: locks[i],
  }));
  const size = LAST + 1, walls = new Uint8Array(size * size), arches = new Uint8Array(walls.length);
  for (let z = 0; z <= LAST; z++) for (let x = 0; x <= LAST; x++) {
    const idx = x + size * z, rx = x % PITCH, rz = z % PITCH;
    const edge = x === 0 || z === 0 || x === LAST || z === LAST;
    const portal = (z === 0 || z === LAST) && Math.abs(x - MID) <= 2;
    const junction = rx === 0 && rz === 0;
    let blocked = edge ? !portal : junction;
    if (!edge && !junction) {
      const col = Math.floor(x / PITCH), row = Math.floor(z / PITCH);
      if (rx === 0) blocked = !(links[row * CELLS + col] & 8);
      if (rz === 0) blocked = !(links[row * CELLS + col] & 1);
    }
    const dx = Math.min(x, LAST - x), dz = Math.min(z, LAST - z);
    // Four solid stepped pinnacles. Keep the body-height silhouette strictly on the wall
    // lines, so these architectural caps can never narrow the five-wide traversable lanes.
    const corner = Math.max(dx, dz);
    if (blocked) {
      const isPortalPost = dz === 0 && Math.abs(x - MID) === 3;
      walls[idx] = corner === 0 ? TOWER_H : corner <= 2 ? TOWER_H - 2*corner :
        isPortalPost ? 12 : edge ? 8 + Number(junction) * 2 : WALL_H + Number(junction) * 2;
      if (edge && !junction && !isPortalPost && (rx === 3 || rz === 3)) {
        // Clerestory window, above the player's body: outside silhouettes visible from the path.
        arches[idx] = 1;
      }
    } else if (portal) {
      arches[idx] = 7 + (2 - Math.abs(x - MID));
    } else if ((rx === 0 && rz !== 0) || (rz === 0 && rx !== 0)) {
      // Load-bearing pointed ribs punctuate transitions; the top is open for skylight.
      arches[idx] = 4 + Math.min(rx || rz, PITCH - (rx || rz));
    }
  }
  const structure = {
    key: 'iceTemple' as const,
    x0: x0 - 4, x1: x0 + LAST + 4, z0: z0 - APRON, z1: z0 + LAST + APRON, d0: -9, d1: FLOOR + TOWER_H,
    at(x: number, d: number, z: number, ground: number): number {
      const u = x - x0, v = z - z0;
      const h = d - FLOOR;
      // Buttressed spires grow from the corners and the two portals, with a darker
      // recess between the ribs. Nothing projects onto the two five-wide routes.
      if ((u < 1 || u >= LAST || v < 1 || v >= LAST) && d >= ground) {
        const side = Math.min(Math.abs(u), Math.abs(u - LAST));
        const end = Math.min(Math.abs(v), Math.abs(v - LAST));
        const cornerR = Math.max(side, end);
        if (cornerR <= 3 && h <= TOWER_H - 3 * cornerR) return MAT.ice;
        const gateR = Math.max(Math.abs(Math.abs(u - MID) - 6), end);
        if (gateR <= 3 && h <= TOWER_H - 1 - 4 * gateR) return MAT.ice;
        if (u >= 1 && u < LAST && end <= 3 && (v < 0 || v > LAST)) {
          const phase = ((u % 12) + 12) % 12;
          const ridge = Math.min(phase, 12 - phase);
          if (ridge <= 1 && h <= 10 - 2 * end - 2 * ridge) return MAT.ice;
          // Pointed blind arcade and strong horizontal moulding, leaving the gate clear.
          if (Math.abs(u - MID) > 8 && end === 1 && (h === 8 - Math.abs(3 - ridge) || h === 2)) return MAT.ice;
        }
      }
      if (u < 0 || u > LAST) return -1;
      if (v < 0 || v > LAST) {
        const outward = Math.max(-v, v - LAST);
        if (outward > APRON || Math.abs(u - MID) > 3) return -1;
        // Approach from either frozen water or rock. Never carve away an existing landing.
        const tread = Math.max(0, FLOOR - outward);
        return d >= ground && d <= tread ? MAT.ice : -1;
      }
      if (d <= FLOOR) return d >= ground || d >= FLOOR - 1 ? MAT.ice : -1;
      const idx = u + size * v;
      const wall = walls[idx], arch = arches[idx];
      if (wall && h <= wall) return arch === 1 && h >= 3 && h <= 6 ? AIR : MAT.ice;
      if (!wall && arch > 1 && (h === arch || h === arch + 1)) return MAT.ice;
      return AIR;
    },
  };
  return { structure, chests, entrance: { x: cx, d: FLOOR + 1, z: z0 + LAST } };
}


