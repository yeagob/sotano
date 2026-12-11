import { AIR } from '../content/materials';
import { RunRandom } from '../core/rng';
import { GROUND } from './grid';
import { meshChunk, type MeshData } from './mesher';
import { GiantTree, TREE_STORIES } from './tree';
import { CHUNK, VoxelWorld } from './world';

export interface TreeLandmarkSource {
  sx: number; sy: number; sz: number;
  surfaceY: number;
  seed: number;
  generation: number;
  walkway: boolean;
}

export const TREE_LANDMARK_STEPS = [2, 4] as const;
export type TreeLandmarkStep = typeof TREE_LANDMARK_STEPS[number];
export const TREE_LANDMARK_FAR = 1920;
export const TREE_LANDMARK_NATIVE = 172;
export const TREE_LANDMARK_APPROACH = 132;
export const TREE_LANDMARK_SWITCH = 304;
export const TREE_LANDMARK_HYSTERESIS = 24;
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
export function outsideTree(radius: number, y: number, surfaceY: number): boolean {
  const story = treeLandmarkStory(Math.max(surfaceY + 1, y), surfaceY);
  if (story < 0) return true;
  const ring = TREE_STORIES[story]!;
  return radius >= (ring.key === 'canopy' ? 56 : ring.r - 3);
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
  const tree = new GiantTree(w, source.surfaceY, i => run.fork('tree', i), () => source.walkway, source.generation);
  for (let i = 0; TREE_STORIES[i]!.y0 < CROWN_TOP; i++) tree.grow(i);
  return w;
}

export function meshTreeLandmark(w: VoxelWorld, source: TreeLandmarkSource, step: TreeLandmarkStep): TreeLandmarkMesh {
  const b = treeLandmarkBounds(source), s = Math.max(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0) / step;
  const stride = s + 2, voxels = new Uint8Array(stride ** 3);
  const counts = new Uint16Array(256), seen: number[] = [];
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
    if (total >= step) voxels[1 + (x - b.x0) / step + stride * (1 + (y - b.y0) / step + stride * (1 + (z - b.z0) / step))] = best;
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
