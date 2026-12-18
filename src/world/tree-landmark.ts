import { AIR, MAT } from '../content/materials';
import { RunRandom } from '../core/rng';
import { GROUND } from './grid';
import { meshChunk, type MeshData } from './mesher';
import { GiantTree, TREE_STORIES, trunkBoundary, TRUNK_WALL, type TreeLayout } from './tree';
import { CHUNK, VoxelWorld } from './world';

export interface TreeLandmarkSource {
  sx: number; sy: number; sz: number;
  surfaceY: number;
  seed: number;
  generation: number;
  walkway: boolean;
  layout?: TreeLayout;
}

export const TREE_CONTACT_SIZE = 560;
export const TREE_LANDMARK_STEPS = [2, 4] as const;
export type TreeLandmarkStep = typeof TREE_LANDMARK_STEPS[number];
export const TREE_LANDMARK_FAR = 1920;
export const TREE_LANDMARK_NATIVE = 100;
export const TREE_LANDMARK_SCENIC_NEAR = 172;
export const TREE_LANDMARK_FULL_NATIVE = 90;
export const TREE_LANDMARK_APPROACH = 132;
export const TREE_LANDMARK_SWITCH = 82;
export const TREE_LANDMARK_HYSTERESIS = 8;
// Presentation only: preserve the established 500-block silhouette until the near handoff.
export const TREE_GRANDEUR = {
  start: 270, full: 620, core: 22, branch: 1.75, crown: 1.80, lift: 1.10, liftBase: 106,
} as const;

export function treeGrandeur(distance: number): number {
  // The 500-block silhouette is held between 100 and 500; ease towards it below 100.
  const t = Math.max(0, Math.min(1, (Math.max(500, distance) - TREE_GRANDEUR.start) / (TREE_GRANDEUR.full - TREE_GRANDEUR.start)));
  const near = Math.max(0, Math.min(1, (distance - 60) / 40));
  return t * t * (3 - 2 * t) * near * near * (3 - 2 * near);
}

const CROWN_TOP = TREE_STORIES.find(s => s.key === 'stars')!.y0;

// The mesh and chunk mask share absolute, chunk-aligned world coordinates.
export interface TreeLandmarkBounds {
  x0: number; y0: number; z0: number;
  x1: number; y1: number; z1: number;
}

export function treeLandmarkBounds(s: Pick<TreeLandmarkSource, 'sx' | 'sy' | 'sz' | 'surfaceY'>): TreeLandmarkBounds {
  const x = (s.sx >> 1) - (GROUND.sx >> 1), z = (s.sz >> 1) - (GROUND.sz >> 1);
  const low = (v: number) => Math.floor(v / CHUNK) * CHUNK;
  const high = (v: number) => Math.ceil(v / CHUNK) * CHUNK;
  return { x0: low(x), y0: low(s.surfaceY + 1), z0: low(z),
    x1: high(x + GROUND.sx), y1: high(Math.min(s.sy, s.surfaceY + 1 + CROWN_TOP)), z1: high(z + GROUND.sz) };
}

/** The pads are not wood or leaves: above the canopy the ordinary stair/pad streaming stays in charge. */
export function treeLandmarkStory(y: number, surfaceY: number): number {
  const h = y - surfaceY - 1;
  if (h < 0 || h >= CROWN_TOP) return -1;
  for (let i = TREE_STORIES.length - 2; i >= 0; i--) if (h >= TREE_STORIES[i].y0) return i;
  return -1;
}

/** Do not draw the distant approximation inside the trunk, behind its boughs, or inside the crown. */
export function outsideTree(radius: number, y: number, surfaceY: number, layout?: TreeLayout): boolean {
  const story = treeLandmarkStory(Math.max(surfaceY + 1, y), surfaceY);
  if (story < 0) return true;
  const ring = TREE_STORIES[story]!;
  if (layout?.taperedTrunk && ring.zone === 'trunk') return radius >= trunkBoundary(y - surfaceY - 1, 1) - TRUNK_WALL;
  return radius >= (ring.key === 'canopy' ? 56 : ring.r - TRUNK_WALL);
}

/** Number of whole rows handed from the seeded visual shell to the real, editable trunk. */
export function treeNativeRows(distance: number, height: number): number {
  const t = Math.max(0, Math.min(1, (TREE_LANDMARK_NATIVE - distance) / (TREE_LANDMARK_NATIVE - TREE_LANDMARK_FULL_NATIVE)));
  return Math.floor(height * t * t * (3 - 2 * t));
}

export function treeCoarseWeight(distance: number): number {
  const t = Math.max(0, Math.min(1, (distance - TREE_LANDMARK_SWITCH + TREE_LANDMARK_HYSTERESIS) / (2 * TREE_LANDMARK_HYSTERESIS)));
  return t * t * (3 - 2 * t);
}

export function treeLodStep(distance: number, previous: TreeLandmarkStep): TreeLandmarkStep {
  return previous === 2 ? distance > TREE_LANDMARK_SWITCH + TREE_LANDMARK_HYSTERESIS ? 4 : 2
    : distance < TREE_LANDMARK_SWITCH - TREE_LANDMARK_HYSTERESIS ? 2 : 4;
}

export type TreeLandmarkMesh = MeshData & { sample: Float32Array; step: TreeLandmarkStep };

/** A throwaway world, built off-thread. The actual run is not asked to grow or save a story just to see its silhouette. */
export function landmarkTree(source: TreeLandmarkSource): VoxelWorld {
  const w = new VoxelWorld(source.sx, source.sy, source.sz);
  const run = new RunRandom(source.seed, source.generation);
  const tree = new GiantTree(w, source.surfaceY, i => run.fork('tree', i), () => source.walkway,
    source.generation, undefined, source.layout);
  for (let i = 0; TREE_STORIES[i]!.y0 < CROWN_TOP; i++) tree.grow(i);
  return w;
}

/** Distance-to-wood on the seeded ground row, for shading existing turf, never for gameplay.
 *  Three/four-cost chamfer passes leave an organic, softly tapering contact field around the real roots. */
export function treeGroundContact(w: VoxelWorld, source: TreeLandmarkSource): Uint8Array {
  const size = TREE_CONTACT_SIZE;
  const x0 = (source.sx >> 1) - (size >> 1), z0 = (source.sz >> 1) - (size >> 1);
  const y = source.surfaceY + 1, distance = new Uint8Array(size ** 2).fill(54);
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    if (w.get(x0 + x, y, z0 + z) === MAT.rootbark) distance[x + z * size] = 0;
  }
  for (const dir of [1, -1]) for (let row = 0; row < size; row++) for (let column = 0; column < size; column++) {
    const z = dir > 0 ? row : size - row - 1, x = dir > 0 ? column : size - column - 1;
    const i = x + z * size, prevX = x - dir, prevZ = z - dir;
    let d = distance[i]!;
    if (prevX >= 0 && prevX < size) d = Math.min(d, distance[prevX + z * size]! + 3);
    if (prevZ >= 0 && prevZ < size) {
      d = Math.min(d, distance[x + prevZ * size]! + 3);
      if (x > 0) d = Math.min(d, distance[x - 1 + prevZ * size]! + 4);
      if (x + 1 < size) d = Math.min(d, distance[x + 1 + prevZ * size]! + 4);
    }
    distance[i] = d;
  }
  // Cast a soft daylight shadow onto the same flat meadow. Use the actual trunk and crown, not a
  // radial decal. The worker samples the silhouette only once when it builds the distant tree.
  const projected = new Uint8Array(size ** 2), blur = new Uint8Array(projected.length);
  const b = treeLandmarkBounds(source), top = Math.min(source.sy, y + CROWN_TOP);
  for (let by = y; by < top; by += 2) {
    // The open meadow's sun is high enough to keep the cast within the plain before the ridges.
    const shiftX = Math.round(0.69 * (by - y)) - x0, shiftZ = Math.round(1.11 * (by - y)) - z0;
    for (let z = b.z0; z < b.z1; z += 2) for (let x = b.x0; x < b.x1; x += 2) {
      if (w.get(x, by, z) === AIR) continue;
      const px = x + shiftX, pz = z + shiftZ;
      if (px < 1 || pz < 1 || px + 2 >= size || pz + 2 >= size) continue;
      const at = px + pz * size;
      for (let dv = -1; dv <= 2; dv++) for (let du = -1; du <= 2; du++) projected[at + du + dv * size] = 146;
    }
  }
  // World-space filter, independent of camera or resolution. The shadow's penumbra never overdraws
  // objects and is sampled by both the native voxel ground and the view-only distant relief beneath.
  const radius = 7, span = 2 * radius + 1;
  for (let z = 0; z < size; z++) {
    let n = 0;
    for (let x = 0; x <= radius; x++) n += projected[x + z * size]!;
    for (let x = 0; x < size; x++) {
      blur[x + z * size] = Math.round(n / span);
      if (x + radius + 1 < size) n += projected[x + radius + 1 + z * size]!;
      if (x >= radius) n -= projected[x - radius + z * size]!;
    }
  }
  for (let x = 0; x < size; x++) {
    let n = 0;
    for (let z = 0; z <= radius; z++) n += blur[x + z * size]!;
    for (let z = 0; z < size; z++) {
      const i = x + z * size;
      distance[i] = Math.max(Math.round(255 * (1 - distance[i]! / 54) ** 2), Math.round(n / span));
      if (z + radius + 1 < size) n += blur[x + (z + radius + 1) * size]!;
      if (z >= radius) n -= blur[x + (z - radius) * size]!;
    }
  }
  return distance;
}

export function meshTreeLandmark(w: VoxelWorld, source: TreeLandmarkSource, step: TreeLandmarkStep): TreeLandmarkMesh {
  const b = treeLandmarkBounds(source), s = Math.max(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0) / step;
  const stride = s + 2, voxels = new Uint8Array(stride ** 3);
  const counts = new Uint16Array(256), seen: number[] = [];
  const cx = source.sx >> 1, cz = source.sz >> 1, base = source.surfaceY + 1;
  const top = Math.min(source.sy, source.surfaceY + 1 + CROWN_TOP);
  for (let z = b.z0; z < b.z1; z += step) for (let y = b.y0; y < top; y += step) for (let x = b.x0; x < b.x1; x += step) {
    // A census, not a single sample: narrow branches and leaf shells survive rounding to the coarse grid.
    let best = AIR, total = 0;
    for (let dz = 0; dz < step; dz++) for (let dy = 0; dy < step; dy++) for (let dx = 0; dx < step; dx++) {
      const wy = y + dy;
      if (wy < source.surfaceY + 1 || wy >= top) continue;
      const m = w.get(x + dx, wy, z + dz);
      if (m === AIR) continue;
      if (counts[m] === 0) seen.push(m);
      if (++counts[m] > counts[best]) best = m;
      total++;
    }
    // A real surface root can end in a single cube. Keep that sample in the fine silhouette; otherwise
    // rounding removes the taper and draws the foot like a straight edge on a detached tower.
    const tip = step === 2 && y < base + 10 && best === MAT.rootbark && Math.hypot(x + 1 - cx, z + 1 - cz) >= 34;
    if (total >= step || tip) voxels[1 + (x - b.x0) / step + stride * (1 + (y - b.y0) / step + stride * (1 + (z - b.z0) / step))] = best;
    for (const m of seen) counts[m] = 0;
    seen.length = 0;
  }
  const mesh = meshChunk(voxels, s);
  const { positions } = mesh;
  const sample = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 12) {
    // Each quad belongs to the coarse voxel behind its outward normal. Sample just behind the face to get that
    // chunk's key at seams, not the chunk on the empty side. For the other axes the address interpolates per-pixel.
    const ax = positions[i + 3] - positions[i], ay = positions[i + 4] - positions[i + 1], az = positions[i + 5] - positions[i + 2];
    const bx = positions[i + 6] - positions[i], by = positions[i + 7] - positions[i + 1], bz = positions[i + 8] - positions[i + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    for (let j = i; j < i + 12; j += 3) {
      positions[j] = positions[j] * step + b.x0;
      positions[j + 1] = positions[j + 1] * step + b.y0;
      positions[j + 2] = positions[j + 2] * step + b.z0;
      sample[j] = positions[j] - nx * 0.02;
      sample[j + 1] = positions[j + 1] - ny * 0.02;
      sample[j + 2] = positions[j + 2] - nz * 0.02;
    }
  }
  return { ...mesh, sample, step };
}
