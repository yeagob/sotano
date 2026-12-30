import { CHUNK, parseChunkKey } from '../world/world';
import { SUMMIT_HALF, SUMMIT_STEP } from '../world/outer-sightline-mesh';

export const MOUNTAIN_MASK_ROWS = 65;

export interface MountainMaskBounds {
  x0: number; z0: number; nx: number; nz: number;
}

export function mountainMaskBounds(x: number, z: number): MountainMaskBounds {
  const radius = SUMMIT_HALF * SUMMIT_STEP;
  const x0 = Math.floor((x - radius) / CHUNK), z0 = Math.floor((z - radius) / CHUNK);
  return { x0, z0, nx: Math.floor((x + radius) / CHUNK) - x0 + 1,
    nz: Math.floor((z + radius) / CHUNK) - z0 + 1 };
}

export function fillMountainNativeMask(pixels: Uint8Array, bounds: MountainMaskBounds,
  keys: Iterable<string>, ready: (x: number, y: number, z: number) => boolean, minRow: number): void {
  const width = bounds.nx * bounds.nz;
  const present = new Uint8Array(width), pending = new Uint8Array(width);
  pixels.fill(0);
  for (const key of keys) {
    const [cx, cy, cz] = parseChunkKey(key), x = cx - bounds.x0, z = cz - bounds.z0;
    if (x < 0 || z < 0 || x >= bounds.nx || z >= bounds.nz || cy < minRow || cy < 0 || cy >= MOUNTAIN_MASK_ROWS - 1) continue;
    const i = x + z * bounds.nx;
    present[i] = 1;
    if (ready(cx, cy, cz)) pixels[cy * width + i] = 255;
    else pending[i] = 1;
  }
  for (let i = 0; i < width; i++) {
    if (present[i] && !pending[i]) pixels[(MOUNTAIN_MASK_ROWS - 1) * width + i] = 255;
  }
}

export const mountainHandoffFog = /* glsl */ `
  float mountainHandoffWeight(float range, float fromCenter) {
    return (1.0 - smoothstep(65.0, 128.0, fromCenter)) * smoothstep(35.0, 80.0, range)
      * (1.0 - smoothstep(245.0, 300.0, range));
  }
`;
