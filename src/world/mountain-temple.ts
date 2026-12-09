// The mountain is a climb even inside its temple. The concentric floor rises to the old
// star-stone altar; a turn towards the uphill side always tells you which way the heart lies.
import { AIR, MAT } from '../content/materials';
import { hash3 } from '../core/rng';
import type { Structure } from './biomes';

const GRID = 7, PITCH = 8, HALF = GRID * PITCH / 2, APRON = 10;
const EW = 1, NS = 2;
const abs = Math.abs;
const distance = (u: number, w: number) => Math.max(abs(u), abs(w));
const cell = (i: number, j: number) => i + j * GRID;
const centre = (i: number) => i * PITCH - HALF + PITCH / 2;
const deck = (c: number) => 6 - Math.min(15, Math.floor(c * 0.65));
const VOW_U = -2, VOW_W = 0;

/** Anchor of the east gate (towards the tree). d is the feet height, relative to surfaceY. */
export function mountainTempleEntrance(x: number, z: number, floor: number) {
  return { x: x + HALF, z, d: floor + deck(HALF) + 1 };
}

interface Edge { a: number; b: number; bit: number; score: number }

/** A spanning tree, then four cross-passages: no disconnected suites, but a missed turn need not mean backtracking. */
function galleries(tx: number, tz: number): Uint8Array {
  const edges: Edge[] = [];
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const a = cell(i, j);
    if (i + 1 < GRID) edges.push({ a, b: a + 1, bit: EW, score: hash3(tx, a, 663, tz) });
    if (j + 1 < GRID) edges.push({ a, b: a + GRID, bit: NS, score: hash3(tx, a, 664, tz) });
  }
  edges.sort((a, b) => a.score - b.score || a.a - b.a || a.bit - b.bit);
  const links = new Uint8Array(GRID * GRID), parent = Array.from({ length: GRID * GRID }, (_, i) => i);
  const root = (k: number) => { while (k !== parent[k]) k = parent[k]; return k; };
  const skipped: Edge[] = [];
  for (const e of edges) {
    const a = root(e.a), b = root(e.b);
    if (a === b) { skipped.push(e); continue; }
    parent[a] = b;
    links[e.a] |= e.bit;
  }
  for (const e of skipped.slice(0, 4)) links[e.a] |= e.bit;
  return links;
}

const treasureRooms = [
  // The outlying gate lodges have cheaper chests; increasing height leads to richer inner galleries.
  [0, 1, 1], [1, 6, 1], [5, 0, 1], [6, 5, 1],
  [1, 2, 2], [4, 1, 2], [5, 4, 2], [2, 5, 2],
  [2, 2, 3], [4, 2, 3], [4, 4, 3], [2, 4, 3],
] as const;

/** Stable ids and world columns; d is the chest's occupied voxel, relative to surfaceY. */
export function mountainTempleChests(tx: number, tz: number, floor: number) {
  return treasureRooms.map(([i, j, keys]) => {
    const u = centre(i) + (i % 2 === 0 ? 2 : -2), w = centre(j) + 2;
    return { id: 'mountain:' + i + ':' + j, x: tx + u, z: tz + w, d: floor + deck(distance(u, w)) + 1, keys };
  });
}

/** Keep the offering beside the star-stone, not on the portal or across a passage. d is the first air cell above the pedestal. */
export function mountainTemplePractice(tx: number, tz: number, floor: number) {
  return { id: 'mountain:selfefficacy', item: 'selfefficacy' as const, x: tx + VOW_U, z: tz + VOW_W, d: floor + deck(distance(VOW_U, VOW_W)) + 2 };
}

/** Floor-height side galleries, below the star-stone oculus and away from the entrance axes. */
export function mountainTempleStations(tx: number, tz: number, floor: number) {
  return [
    { id: 'mountain:kitchen', kind: 'kitchen', x: tx + 5, z: tz + 14, d: floor + deck(14) + 1 },
    { id: 'mountain:laboratory', kind: 'laboratory', x: tx - 6, z: tz + 14, d: floor + deck(14) + 1 },
  ] as const;
}

/** Standalone formula for new worlds. Do not select this builder when reconstructing the legacy summit shrine. */
export function mountainTempleStructure(tx: number, tz: number, floor: number): Structure {
  const links = galleries(tx, tz);
  return {
    key: 'temple', x0: tx - HALF - APRON, x1: tx + HALF + APRON, z0: tz - HALF - APRON, z1: tz + HALF + APRON,
    d0: floor - 32, d1: floor + 23,
    at(x, d, z, ground) {
      const u = x - tx, w = z - tz, c = distance(u, w), y = d - floor;
      if (c > HALF) {
        // Four uncovered stairs key into the real slope, not a floating platform or a drop at the end.
        if (c > HALF + APRON || Math.min(abs(u), abs(w)) > 2) return -1;
        const edge = floor + deck(HALF), steps = c - HALF;
        const stair = Math.max(edge - steps, Math.min(edge + steps, ground));
        if (d === stair) return MAT.flagstone;
        if (d > stair && d <= ground + 3) return AIR;
        return d < stair && d > ground ? MAT.rubble : -1;
      }
      const h = deck(c), dy = y - h;
      if (dy < 0) {
        if (d <= ground) return -1;
        if (dy === -1) return MAT.ashlar;
        // A little exposed compacted earth at the bases; never on the stair or the walking surface.
        return dy <= -4 && c >= HALF - 2 && abs(u) >= 6 && abs(w) >= 6 && ((u + 2 * w) & 7) < 3
          ? MAT.loam : MAT.rubble;
      }
      const gx = u + HALF, gz = w + HALF, i = Math.floor(gx / PITCH), j = Math.floor(gz / PITCH);
      const rx = gx % PITCH, rz = gz % PITCH, sx = abs(rx - 4), sz = abs(rz - 4);
      const post = rx === 0 && rz === 0, outer = c === HALF, axis = Math.min(abs(u), abs(w));
      if (dy === 0) {
        if (c === 0) return MAT.starstone;
        if (c <= 3 || rx === 4 || rz === 4) return MAT.flagstone;
        return rx === 1 || rz === 1 ? MAT.ashlar : MAT.stone;
      }
      // A roofless oculus frames the star-stone; the portal can safely arrive at the top of the altar.
      if (c <= 3) {
        if (c === 0 && dy === 1) return MAT.starstone;
        if (u === VOW_U && w === VOW_W && dy === 1) return MAT.pedestal;
        if (abs(u) === 3 && abs(w) === 3 && y <= 16) return y === 15 ? MAT.goldframe : MAT.ashlar;
        if (c === 3 && (y === 16 || y === 17)) return y === 17 ? MAT.flagstone : MAT.ashlar;
        return AIR;
      }
      if (outer) {
        const cornerTower = Math.min(abs(u), abs(w)) >= HALF - 3;
        const raisedGate = axis <= 4;
        const course = abs(u) === HALF ? rz : rx;
        // Paired posts and stone caps pick out the four gatehouses and corners without changing the route.
        const top = cornerTower ? (axis === HALF || axis === HALF - 3 ? 15 : 13)
          : raisedGate ? (axis === 4 ? 15 : axis === 3 ? 14 : axis === 0 ? 13 : 12)
          : (course === 1 || course === 2 ? 9 : 8);
        if (dy > top) return AIR;
        if (axis <= 1 && dy <= 5) return AIR;
        // High lancets let in a little sky; a slit is not a second doorway.
        if (!cornerTower && !raisedGate && (dy === 4 || dy === 5) && course === 4) return AIR;
        if (dy === top) return MAT.flagstone;
        if ((raisedGate && ((axis === 2 && dy === 6) || (axis === 0 && dy === 11)))
          || (cornerTower && dy === 11)) return MAT.goldframe;
        if (dy <= 2 && !(raisedGate && axis === 2)) return MAT.stone;
        return MAT.ashlar;
      }
      if (rx === 0 || rz === 0) {
        const open = !post && (rx === 0 ? (links[cell(i - 1, j)] & EW) !== 0 && sz <= 1
          : (links[cell(i, j - 1)] & NS) !== 0 && sx <= 1);
        // Arch lintels are higher on their centre line; a few high mountain galleries show a timber lintel.
        const crown = Math.max(0, 5 - Math.min(sx + sz, 5));
        if (open && dy <= 4 + crown) return AIR;
        const height = post ? 10 : 8;
        if (dy > height) return AIR;
        if (open && dy === 5 + crown && c >= 11 && c <= 20 && (i + 2 * j) % 4 === 1) return MAT.log;
        return dy === height ? MAT.stone : MAT.ashlar;
      }
      // Roofs are individual terraces. Alternating open courts and pierced stone ceilings admit daylight.
      const court = (i + 2 * j) % 4 === 1;
      const roof = deck(distance(centre(i), centre(j))) + 7;
      if (!court && (y === roof || y === roof + 1)) {
        const skylight = sx <= 1 && sz <= 1;
        if (!skylight) {
          // A thin cluster on the sheltered north-west lip of some skylights, not an icy walking surface.
          const frost = (rx === 2 && rz >= 3 && rz <= 5) || (rx === 3 && rz === 6);
          if (y === roof && c >= 10 && (i + 2 * j) % 3 === 0 && frost) return MAT.ice;
          return y === roof ? MAT.ashlar : MAT.flagstone;
        }
      }
      return AIR;
    },
  };
}
