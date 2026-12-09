import { AIR, MAT } from '../content/materials';
import { Rng } from '../core/rng';
import { wormDesertCentre } from './worm-desert';

// 11×11 chambers, four clear voxels per corridor. The castle has its own RNG; no existing
// generation or loot stream advances when these cells are constructed.
const N = 11, PITCH = 5, SPAN = N * PITCH, FLOOR = 5;
const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const START = Math.floor(N / 2);
type Pin = { id: string; x: number; z: number; d: number; keys: 1 | 2 | 3 };

function floorplan(seed: number) {
  const r = new Rng(seed ^ 14328083), passage = new Uint8Array(N * N), seen = new Set([START]);
  const stack = [START];
  while (stack.length) {
    const cell = stack[stack.length - 1], u = cell % N, v = Math.floor(cell / N);
    const choices: number[] = [];
    for (let dir = 0; dir < 4; dir++) {
      const [dx, dz] = STEPS[dir], x = u + dx, z = v + dz;
      if (x >= 0 && x < N && z >= 0 && z < N && !seen.has(x + z * N)) choices.push(dir);
    }
    if (!choices.length) { stack.pop(); continue; }
    const dir = choices[r.int(0, choices.length - 1)], [dx, dz] = STEPS[dir], next = cell + dx + dz * N;
    passage[cell] |= 1 << dir; passage[next] |= 1 << ((dir + 2) % 4);
    stack.push(next); seen.add(next);
  }
  return passage;
}

export function createDesertCastle(seed: number, cx: number, cz: number) {
  const [bx, bz] = wormDesertCentre(cx, cz);
  // Off the arrival axis, but well inside the wild worm's wander and mounted steering circles.
  const x0 = Math.floor(bx) + 10, z0 = Math.floor(bz) + 10;
  const passages = floorplan(seed);
  const mid = START * PITCH + 2;
  const chests: Pin[] = [];
  // One alcove per sector: no roll can bunch all rewards against one wall.
  for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) {
    const cellX = 1 + u * 4, cellZ = 1 + v * 4;
    chests.push({ id: 'desert:gallery-' + (v * 3 + u), x: x0 + cellX * PITCH + 2,
      z: z0 + cellZ * PITCH + 2, d: FLOOR + 1, keys: (1 + (v + u) % 3) as 1 | 2 | 3 });
  }
  // Wayfarers' caches on three exterior plinths, clear of the main gate.
  for (const [i, [u, v]] of [[-5, 12], [SPAN + 5, 37], [12, SPAN + 5]].entries()) {
    chests.push({ id: 'desert:outer-' + i, x: x0 + u, z: z0 + v, d: FLOOR + 1, keys: (1 + i) as 1 | 2 | 3 });
  }
  const outer = chests.slice(9);
  const structure = {
    key: 'desert-castle' as const, x0: x0 - 7, x1: x0 + SPAN + 7, z0: z0 - 6, z1: z0 + SPAN + 7,
    d0: 0, d1: FLOOR + 13,
    at(x: number, d: number, z: number, ground: number): number {
      const u = x - x0, v = z - z0, h = d - FLOOR;
      if (u < 0 || v < 0 || u > SPAN || v > SPAN) {
        const gateStep = v < 0 && v >= -5 && Math.abs(u - mid) <= 2 ? FLOOR + v + 1 : -1;
        // Octagonal pilasters shoulder the gate and the corner towers. Three setbacks
        // change the silhouette; a player can read the entrance without inspecting the texture.
        if (v >= -3 && v < 0 && h >= 0) {
          const g = Math.abs(u - mid), shoulder = g >= 3 && g <= 7 && (g !== 7 || v > -3);
          if (shoulder && h <= 8 - Math.max(0, -v - 1) + (g < 5 ? 2 : 0)) return MAT.diamond;
          if (g <= 2 && h >= 5 && h <= 8 && v >= -2) return MAT.diamond;
        }
        const buttress = (v === -1 || v === SPAN + 1) && u >= 0 && u <= SPAN ? u :
          (u === -1 || u === SPAN + 1) && v >= 0 && v <= SPAN ? v : -1;
        if (buttress >= 0 && h >= 0 && h <= 5 && buttress % 10 <= 1) return MAT.diamond;
        if (gateStep >= 0 && d <= gateStep && d >= ground) return MAT.diamond;
        for (const p of outer) {
          const dist = Math.max(Math.abs(x - p.x), Math.abs(z - p.z));
          if (dist <= 1 && h <= 0 && d >= ground) return MAT.diamond;
          if (!dist && h >= 1 && h <= 3) return AIR;
        }
        return -1;
      }
      if (h <= 0) return d >= ground || h === 0 ? MAT.diamond : -1;
      const ex = Math.min(u, SPAN - u), ez = Math.min(v, SPAN - v);
      // A short, vaulted axial entry. The central slit sees through the gatehouse;
      // entrance pillars are outside the four-wide route rather than a wall behind the gate.
      if (v <= 5 && Math.abs(u - mid) <= 1 && h <= 4) return AIR;
      if (v <= 5 && Math.abs(u - mid) <= 2 && h >= 5 && h <= 7) return MAT.diamond;
      if (ex === 0 || ez === 0) {
        const run = ex === 0 ? v : u;
        if (ex + ez > 5 && Math.abs(u - mid) > 5 && run % 10 === 5 && (h === 3 || h === 4)) return AIR;
        if (v === 0 && Math.abs(u - mid) === 2 && h <= 8) return MAT.diamond;
        const tower = ex <= 3 && ez <= 3, high = tower ? 12 : 7;
        return h <= high || (h === high + 1 && ((u + v) % 4 < 2)) ? MAT.diamond : AIR;
      }
      // Four square towers rise above the curtain. Their inside faces start above head
      // height: no inaccessible chambers, and the original maze graph stays intact.
      if (ex <= 3 && ez <= 3 && (ex === 3 || ez === 3) && h >= 6 && h <= 12) return MAT.diamond;
      const ux = u % PITCH, vz = v % PITCH;
      if (!ux && !vz) return h <= 6 ? MAT.diamond : AIR;
      const cell = Math.floor(u / PITCH) + Math.floor(v / PITCH) * N;
      const wall = (!ux && !(passages[cell] & 8)) || (!vz && !(passages[cell] & 1));
      return wall && h <= 4 ? MAT.diamond : AIR;
    },
  };
  return { structure, chests, entrance: { x: x0 + mid, z: z0, d: FLOOR + 1 } };
}
