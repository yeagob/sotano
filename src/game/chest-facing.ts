/** Deterministic, render-only chest orientation. +Z is the lock side of the chest model. */
export interface ChestFacePoint { x: number; z: number }
export interface ChestFacing { angle: number; tight: boolean }
export function chestFacing(x: number, y: number, z: number, solid: (x: number, y: number, z: number) => boolean, target?: ChestFacePoint): ChestFacing {
  const cx = x + .5, cz = z + .5;
  const dx = (target?.x ?? cx) - cx, dz = (target?.z ?? cz + 1) - cz;
  const len = Math.hypot(dx, dz) || 1;
  const free = (px: number, pz: number) => !solid(px, y, pz) && !solid(px, y + 1, pz);
  let best: ChestFacing = { angle: 0, tight: true }, score = -Infinity;
  for (const [fx, fz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    const front = free(x + fx, z + fz), back = free(x - fx, z - fz);
    // The lock must never face a wall just to give the hinge more room. Tight lids already have a safe animation.
    const sc = (front ? 100 : 0) + (back ? 1 : 0) + 3 * (fx * dx + fz * dz) / len;
    if (sc > score) { score = sc; best = { angle: Math.atan2(fx, fz), tight: !back }; }
  }
  return best;
}
