import { AIR } from '../content/materials';
import { meshChunk, type MeshData } from './mesher';
import type { Mountains } from './mountains';
import type { OuterLandmarkKey } from './outer-landmark';

export type SightlineMesh = MeshData & { key: OuterLandmarkKey };

/** A cheap silhouette from the actual authored cells. Do not copy the countryside or the harbour's long approach:
 *  real chunks own footing, decoration and collision. No gameplay voxel ever consumes this buffer. */
export function meshOuterSightline(t: Mountains, key: OuterLandmarkKey): SightlineMesh | null {
  const plan = t.biomes.outerLandmarks?.[key];
  if (!plan) return null;
  const { structure: s } = plan, step = key === 'port' ? 3 : 4;
  const lo = (v: number) => Math.floor(v / step) * step;
  const hi = (v: number) => Math.ceil((v + 1) / step) * step;
  const portCenter = plan.entrance.x;
  const x0 = lo(key === 'port' ? Math.max(s.x0, portCenter - 55) : s.x0);
  const x1 = hi(key === 'port' ? Math.min(s.x1, portCenter + 55) : s.x1);
  const z0 = lo(s.z0), z1 = hi(s.z1), y0 = lo(t.surfaceY + s.d0), y1 = hi(t.surfaceY + s.d1);
  const n = Math.max(x1 - x0, y1 - y0, z1 - z0) / step, stride = n + 2;
  const padded = new Uint8Array(stride ** 3), materialCounts = new Uint8Array(256), touched: number[] = [];
  const cols = new Int16Array((x1 - x0) * (z1 - z0));
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) cols[(x - x0) + (z - z0) * (x1 - x0)] = t.heightOf(x, z);

  for (let z = z0; z < z1; z += step) for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) {
    let count = 0, representative = AIR;
    for (let dz = 0; dz < step; dz++) for (let dx = 0; dx < step; dx++) {
      const px = x + dx, pz = z + dz;
      if (px < s.x0 || px > s.x1 || pz < s.z0 || pz > s.z1) continue;
      const ground = cols[(px - x0) + (pz - z0) * (x1 - x0)]!;
      for (let dy = 0; dy < step; dy++) {
        const d = y + dy - t.surfaceY;
        if (d < s.d0 || d > s.d1 || d < ground - 1) continue;
        const material = s.at(px, d, pz, ground);
        if (material <= AIR) continue;
        if (materialCounts[material] === 0) touched.push(material);
        if (++materialCounts[material] > materialCounts[representative]) representative = material;
        count++;
      }
    }
    if (count >= step) padded[1 + (x - x0) / step + stride * (1 + (y - y0) / step + stride * (1 + (z - z0) / step))] = representative;
    for (const m of touched) materialCounts[m] = 0;
    touched.length = 0;
  }
  const mesh = meshChunk(padded, n);
  for (let i = 0; i < mesh.positions.length; i += 3) {
    mesh.positions[i] = x0 + mesh.positions[i]! * step;
    mesh.positions[i + 1] = y0 + mesh.positions[i + 1]! * step;
    mesh.positions[i + 2] = z0 + mesh.positions[i + 2]! * step;
  }
  return { ...mesh, key };
}
