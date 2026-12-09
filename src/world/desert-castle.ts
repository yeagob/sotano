import { AIR, MAT } from '../content/materials';
import { KEEP_SPAN, KEEP_TOP, fortressAt } from './desert-fortress';
import { Rng } from '../core/rng';
import { wormDesertCentre } from './worm-desert';
import { JOURNEY_ANCHOR, JOURNEY_ID } from './outer-landmark';

// 11�11 chambers, four clear voxels per corridor. The castle has its own RNG; no existing
// generation or loot stream advances when these cells are constructed.
const N = 11, PITCH = 5, SPAN = KEEP_SPAN;
const BASE = 5, TIER_RISE = 3, RING = 4, TIERS = 3, TOE = RING * TIERS, FLOOR = BASE + TIERS * TIER_RISE;
const UNDER = -6, STAIR_U = 12, STAIR_START = -1;
const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const START = Math.floor(N / 2);
const STAIR_RUN = 11;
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

/** The chest's one-voxel-wide buried access stair, never a protected wall or a material
 * immunity. If the worm cuts the surrounding ground to maximum depth, its lowest step
 * meets the trench and its top landing is adjacent to (not occupied by) the chest. */
function treadDx(d: number, floor: number) { return d <= floor && d >= floor - (STAIR_RUN - 1) ? 1 + floor - d : -1; }

/** Only a diamond tread with a real closed/open chest at its head is sheltering that
 * reward. Ordinary mining bypasses this purely worm-specific guard and the terrain
 * journal, not this function, decides whether the actual tread still exists. */
export function sheltersDesertChest(space: { get(x:number,y:number,z:number):number }, surfaceY:number,
  x:number,y:number,z:number,material:number): boolean {
  if (material !== MAT.diamond) return false;
  const isChest = (m:number) => m === MAT.chest || m === MAT.chestopen;
  for (const floor of [BASE, FLOOR]) {
    const dx = treadDx(y - surfaceY, floor);
    if (dx >= 0 && (isChest(space.get(x-dx,surfaceY+floor+1,z)) ||
      (dx === 1 && isChest(space.get(x,surfaceY+floor+1,z))))) return true;
  }
  return false;
}

export function createDesertCastle(seed: number, cx: number, cz: number, includeStations = false) {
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
  for (const [i, [u, v]] of [[-TOE - 5, 12], [SPAN + TOE + 5, 37], [12, SPAN + TOE + 5]].entries()) {
    chests.push({ id: 'desert:outer-' + i, x: x0 + u, z: z0 + v, d: BASE + 1, keys: (1 + i) as 1 | 2 | 3 });
  }
  const outer = chests.slice(9);
  // Only 12 × 12 fixture cells. They are normally buried; they emerge as a narrow
  // cut-faced stair when a worm demolishes the surrounding sand or foundation.
  const key = (x:number,d:number,z:number) => (d+8)*16384 + (z-z0+24)*128 + x-x0+24;
  const treads = new Set<number>();
  for (const c of chests) {
    treads.add(key(c.x,c.d-1,c.z));
    for (let dx=1;dx<=STAIR_RUN;dx++) treads.add(key(c.x+dx,c.d-dx,c.z));
  }
  const structure = {
    key: 'desert-castle' as const, x0: x0-TOE-9, x1: x0+SPAN+TOE+16, z0: z0-TOE-5, z1: z0+SPAN+TOE+9,
    d0: UNDER, d1: FLOOR + KEEP_TOP,
    at(x: number, d: number, z: number, ground: number): number {
      const u = x - x0, v = z - z0, h = d - FLOOR;
      if (h<=0 && treads.has(key(x,d,z))) return MAT.diamond;
      const rel=u-mid;
      const off=Math.max(0,-u,u-SPAN,-v,v-SPAN);
      // Diamond plinth is a square profile rather than eagerly allocated voxels.
      // Each ledge is three blocks high and four wide. At the toe only a single
      // solid curtain separates dunes from a low tunnel the worm can actually hit.
      // A low projecting surround marks the actual breakable gate below the keep,
      // rather than suggesting the lofty ceremonial arch is the way in.
      if(v>=-TOE-2 && v<=-TOE+1 && ((Math.abs(rel)===3 && d>=BASE-3 && d<=BASE+4) ||
        (Math.abs(rel)<=2 && d>=BASE+3 && d<=BASE+(Math.abs(rel)<=1?5:4)))) return MAT.diamond;
      if(v===-TOE && Math.abs(rel)<=2 && d>=UNDER && d<=BASE+2) return MAT.diamond;
      if(v>-TOE && v<=-2 && Math.abs(rel)<=2) {
        const bottom=Math.max(UNDER,BASE-1 - (v+TOE-1));
        if(d>bottom && d<=BASE+2) return AIR;
        if(d===bottom) return MAT.diamond;
      }
      // The stair veers out of the worm's full belly before ascending. Its
      // footing is ordinary stone; no new terrain material immunity.
      if(Math.abs(rel-STAIR_U)<=1 && v>=STAIR_START && v<=STAIR_START+FLOOR-UNDER+2) {
        const stair=Math.min(FLOOR,UNDER+v-STAIR_START);
        if(d===stair) return MAT.diamond;
        if(d>stair && d<=stair+4) return AIR;
      }
      if(v>=-2 && v<=1 && rel>=-2 && rel<=STAIR_U+1) {
        if(d===UNDER) return MAT.diamond;
        if(d>UNDER && d<=UNDER+4) return AIR;
      }
      const masonry = fortressAt(u,h,v);
      if (masonry >= 0) return masonry;
      if (u < 0 || v < 0 || u > SPAN || v > SPAN) {
        if (off<=TOE) {
          const ledge=FLOOR-TIER_RISE*Math.ceil(off/RING);
          if(d<=ledge && d>=ground) return MAT.diamond;
        }
        if(v<-TOE && v>=-TOE-4 && Math.abs(rel)<=3) {
          const apron=BASE-1-Math.max(0,-v-TOE-1);
          if(d<=apron && d>=ground) return MAT.diamond;
        }
        for (const p of outer) {
          const dist = Math.max(Math.abs(x - p.x), Math.abs(z - p.z));
          const level = BASE - Math.max(0,dist-1);
          // Four rings down to dune height, from every side. The chest's cell is not
          // a stepping stone: a grounded visitor can stand next to the solid chest.
          if (dist <= 4 && d <= level && d >= ground) return MAT.diamond;
          if (!dist && d > BASE && d <= BASE+3) return AIR;
        }
        return -1;
      }
      if (h <= 0) return d >= ground || h === 0 ? MAT.diamond : -1;
      if (v<=5 && Math.abs(u-mid)<=1 && h<=4) return AIR; // vestibule behind the breakable portcullis
      const ux = u % PITCH, vz = v % PITCH;
      if (!ux && !vz) return h <= 6 ? MAT.diamond : AIR;
      const cell = Math.floor(u / PITCH) + Math.floor(v / PITCH) * N;
      const wall = (!ux && !(passages[cell] & 8)) || (!vz && !(passages[cell] & 1));
      return wall && h <= 4 ? MAT.diamond : AIR;
    },
  };
  const gate = { x: x0 + mid, z: z0 - TOE, d: BASE };
  const landing={x:x0+mid+STAIR_U,z:z0+STAIR_START+FLOOR-UNDER+1,d:FLOOR+1};
  // Two upper side galleries, beyond the stair landing and away from the gate and caches.
  const stations = [
    { id: 'desert:kitchen', kind: 'kitchen', x: x0 + 36, z: z0 + 21, d: FLOOR + 1 },
    { id: 'desert:laboratory', kind: 'laboratory', x: x0 + 41, z: z0 + 21, d: FLOOR + 1 },
  ] as const;
  // The heart of the maze already has a clear alcove next to its existing chest. No new voxel,
  // pedestal, locked chest outcome or random draw is needed, including on an old saved world.
  const reward = { id: JOURNEY_ANCHOR, item: JOURNEY_ID, x: x0 + mid - 1, z: z0 + mid + 1, d: FLOOR + 1 };
  return { structure, chests, gate, landing, reward, entrance: { ...gate, z: gate.z - 1 }, ...(includeStations ? { stations } : {}) };
}
