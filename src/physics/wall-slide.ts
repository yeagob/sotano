import { boxHits, type Body } from './voxel-collide';

/** Contact and movement for Yielding to the Wall. */
const SIDE_PROBE = 0.045;
const TOWARD_WALL = 0.05;

/** A solid block against the body's side in direction (dx, dz), one of the four axis steps. */
export function wallAt(b: Body, solid: (x: number, y: number, z: number) => boolean, side: readonly [number, number]): boolean {
  return boxHits(solid, b.x + side[0] * SIDE_PROBE, b.y, b.z + side[1] * SIDE_PROBE, b.hw, b.h);
}

/** The side of the wall a falling body leans into (its step, (dx, dz)), or null: never on the ground, never while it rises
 *  (the initial catch requires falling), never without a deliberate lean toward a wall that touches that side. */
export function clingSide(b: Body, solid: (x: number, y: number, z: number) => boolean, wishX: number, wishZ: number): [number, number] | null {
  if (b.onGround || b.vy > 0) return null;
  const sides: [number, number, number][] = [[1, 0, wishX], [-1, 0, -wishX], [0, 1, wishZ], [0, -1, -wishZ]];
  for (const [dx, dz, toward] of sides) if (toward > TOWARD_WALL && wallAt(b, solid, [dx, dz])) return [dx, dz];
  return null;
}

export type WallClimbEdge = { direction: 'upper'; head: number } | { direction: 'lower' };

/** Project camera forward/right onto the wall tangent and world up. Normalize the stick
 * before projection, never after: input nearly into the wall must produce only a small drift. */
export function wallWish(side: readonly [number, number], forward: number, right: number, yaw: number, pitch: number) {
  const scale = 1 / Math.max(1, Math.hypot(forward, right));
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const x = right * cos - forward * Math.cos(pitch) * sin;
  const z = -right * sin - forward * Math.cos(pitch) * cos;
  return { vertical: forward * Math.sin(pitch) * scale, tangent: (-side[1] * x + side[0] * z) * scale };
}

/** Climb at walking-stick speed while the same wall continues to support the body.
 * Substeps prevent crossing a gap or tunnelling through an obstacle, even on a long frame.
 * Movement axes are tested separately: a blocked direction does not prevent the other. */
export function moveAlongWall(
  b: Body, solid: (x: number, y: number, z: number) => boolean, side: readonly [number, number],
  vertical: number, tangent: number, dt: number,
): WallClimbEdge | null {
  if (!Number.isFinite(dt) || dt <= 0) return null;
  const speed = 3, maxStep = 0.05;
  const vx = -side[1], vz = side[0];
  const dy = vertical * speed * dt, dl = tangent * speed * dt;
  let edge: WallClimbEdge | null = null;
  const advance = (x: number, y: number, z: number): void => {
    const n = Math.ceil(Math.hypot(x, y, z) / maxStep);
    if (!n) return;
    for (let i = 0; i < n; i++) {
      const nx = b.x + x / n, ny = b.y + y / n, nz = b.z + z / n;
      const probe = { ...b, x: nx, y: ny, z: nz };
      if (boxHits(solid, nx, ny, nz, b.hw, b.h)) break;
      // Do not advance a leading edge past the supporting wall, including short holes that the
      // rest of the torso would still overlap. The original side stays fixed at corners.
      const skin = 0.0002;
      const faceX = Math.floor(nx + side[0] * (b.hw + SIDE_PROBE));
      const faceZ = Math.floor(nz + side[1] * (b.hw + SIDE_PROBE));
      let supported = true;
      if (y !== 0) {
        const row = Math.floor(ny + (y > 0 ? b.h - skin : skin));
        const first = Math.floor((side[0] ? nz : nx) - b.hw + skin);
        const last = Math.floor((side[0] ? nz : nx) + b.hw - skin);
        for (let k = first; k <= last; k++) {
          if (!(side[0] ? solid(faceX, row, k) : solid(k, row, faceZ))) { supported = false; break; }
        }
      } else {
        const along = Math.floor((side[0] ? nz + Math.sign(z) * (b.hw - skin) : nx + Math.sign(x) * (b.hw - skin)));
        for (let row = Math.floor(ny + skin); row <= Math.floor(ny + b.h - skin); row++) {
          if (!(side[0] ? solid(faceX, row, along) : solid(along, row, faceZ))) { supported = false; break; }
        }
      }
      if (!supported || !wallAt(probe, solid, side)) {
        if (y > 0) edge = { direction: 'upper', head: ny + b.h };
        else if (y < 0) edge = { direction: 'lower' };
        break;
      }
      b.x = nx; b.y = ny; b.z = nz;
    }
  };
  advance(0, dy, 0);
  advance(vx * dl, 0, vz * dl);
  b.vx = b.vy = b.vz = 0;
  return edge;
}
