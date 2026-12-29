import { STAND_H, supportedAt } from '../entities/stance';
import { boxHits, type Body } from '../physics/voxel-collide';

export type LoadFeet = Pick<Body, 'x' | 'y' | 'z'>;
type Solid = (x: number, y: number, z: number) => boolean;

export function recoveredLoadPosition(solid: Solid, unsafe: Solid, body: Pick<Body, 'x' | 'y' | 'z' | 'hw' | 'h'>,
    maxY: number, fallback: readonly LoadFeet[] = []): LoadFeet | null {
  const { x, y, z, hw, h } = body;
  if (!boxHits(solid, x, y, z, hw, h)) return { x, y, z };
  const height = Math.max(h, STAND_H);
  const stand = (at: LoadFeet): boolean => at.y >= 0 && at.y + height <= maxY
    && !boxHits((cx, cy, cz) => solid(cx, cy, cz) || unsafe(cx, cy, cz), at.x, at.y, at.z, hw, height)
    && supportedAt(solid, { y: at.y, hw }, at.x, at.z);
  const above = (at: LoadFeet): LoadFeet | null => {
    for (let cy = Math.max(0, Math.ceil(at.y)); cy + height <= maxY; cy++) {
      const candidate = { x: at.x, y: cy, z: at.z };
      if (stand(candidate)) return candidate;
    }
    return null;
  };
  const lifted = above({ x, y, z });
  if (lifted) return lifted;
  for (const at of fallback) {
    if (stand(at)) return at;
    const lifted = above(at);
    if (lifted) return lifted;
  }
  return null;
}
