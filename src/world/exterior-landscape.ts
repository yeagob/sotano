import { MAT } from '../content/materials';
import { RunRandom } from '../core/rng';
import { Mountains } from './mountains';
import type { TreeLandmarkSource } from './tree-landmark';
import { SEA } from './void';

// About 74k triangles once for the whole region, versus hundreds of live voxel chunks.
export const LANDSCAPE_STEP = 16;
export const LANDSCAPE_RADIUS = 1536;

export const LANDSCAPE_MATERIAL = {
  grass: MAT.grass, stone: MAT.stone, sand: MAT.sand, ice: MAT.ice, water: 0,
} as const;

export interface ExteriorLandscapeMesh {
  positions: Float32Array;
  materials: Uint8Array;
  indices: Uint32Array;
}

/** The low-resolution land under the tree is a sampled continuation of the real relief, not a floating pedestal.
 *  Native geometry keeps all edits, walls, vegetation and shore detail. The horizon is never queried for gameplay. */
export function meshExteriorLandscape(source: TreeLandmarkSource): ExteriorLandscapeMesh {
  const run = new RunRandom(source.seed, source.generation);
  const cx = source.sx >> 1, cz = source.sz >> 1;
  const terrain = new Mountains(run.fork('mountains'), cx, cz, source.surfaceY, source, undefined, source.generation);
  const width = 2 * LANDSCAPE_RADIUS / LANDSCAPE_STEP + 1, count = width * width;
  const positions = new Float32Array(count * 3);
  const materials = new Uint8Array(count);
  const indices = new Uint32Array(6 * (width - 1) ** 2);
  let index = 0;
  for (let j = 0; j < width; j++) for (let i = 0; i < width; i++) {
    const n = i + j * width;
    const x = cx - LANDSCAPE_RADIUS + i * LANDSCAPE_STEP, z = cz - LANDSCAPE_RADIUS + j * LANDSCAPE_STEP;
    const h = terrain.heightOf(x, z);
    const water = terrain.voidAt(x, z) && h < SEA;
    // Keep the coarse surface just beneath native grass in the flat overlap. The water proxy is similarly
    // below its real water face. Distant sloping triangles are only visual, never new blocks.
    positions[n * 3] = x;
    positions[n * 3 + 1] = source.surfaceY + 1 + (water ? SEA : h) - 0.06;
    positions[n * 3 + 2] = z;
    const step = Math.max(Math.abs(h - terrain.heightOf(x + 1, z)), Math.abs(h - terrain.heightOf(x, z + 1)));
    const grade = Math.max(Math.abs(h - terrain.heightOf(x + 8, z)), Math.abs(h - terrain.heightOf(x, z + 8)));
    const mat = terrain.voidAt(x, z) ? terrain.biomes.top(terrain.biomes.kind(x, z), x, z, h, step <= 1)
      : step <= 1 && grade <= 2 && h <= 56 ? MAT.grass : MAT.stone;
    materials[n] = water ? LANDSCAPE_MATERIAL.water : mat;
    if (i < width - 1 && j < width - 1) {
      indices.set([n, n + width, n + 1, n + 1, n + width, n + width + 1], index);
      index += 6;
    }
  }
  return { positions, materials, indices };
}
