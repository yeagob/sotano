import { bodySweepHits, boxHits, horizontalSweepHits, type Body } from '../physics/voxel-collide';

export interface RidePlate { x: number; y: number; z: number; hx: number; hz: number; top: number }
export interface RideSpot { seg: number; u: number; w: number }
type Solid = (x: number, y: number, z: number) => boolean;

export const RIDE = {
  climb: 5,
  rampMin: .6,
  rampMax: 4,
  rampRate: 14,
  settleRate: 9,
  skim: 3,
  stepUp: 1.05,
  aloft: 10,
  launch: 4,
  steadyS: 1.2,
  steadyShare: .8,
  strayed: 2.5,
  sunk: .1,
} as const;

export function plateLocal(s: RidePlate, x: number, z: number): [number, number] {
  const dx = x - s.x, dz = z - s.z;
  return [dx * s.hx + dz * s.hz, -dx * s.hz + dz * s.hx];
}

export function plateWorld(s: RidePlate, u: number, w: number): [number, number] {
  return [s.x + s.hx * u - s.hz * w, s.z + s.hz * u + s.hx * w];
}

export function spotFrom(plates: readonly RidePlate[], from: number, x: number, z: number): RideSpot {
  let seg = from, [u, w] = plateLocal(plates[from], x, z);
  for (let hops = 0; hops < plates.length; hops++) {
    const next = u > 0 ? seg - 1 : seg + 1, plate = plates[next];
    if (!plate) break;
    const [nu, nw] = plateLocal(plate, x, z);
    if (Math.abs(nu) >= Math.abs(u)) break;
    seg = next; u = nu; w = nw;
  }
  return { seg, u, w };
}

export function spotHolds(plates: readonly RidePlate[], at: RideSpot, halfLength: number, halfWidth: number, hw: number): boolean {
  if (Math.abs(at.w) > halfWidth + hw) return false;
  if (at.seg === 0 && at.u > halfLength + hw) return false;
  return !(at.seg === plates.length - 1 && at.u < -halfLength - hw);
}

export function stepAhead(plates: readonly RidePlate[], at: RideSpot): number {
  const next = plates[at.u > 0 ? at.seg - 1 : at.seg + 1];
  return next ? next.top - plates[at.seg].top : 0;
}

export function rampOver(plates: readonly RidePlate[], at: RideSpot, halfLength: number, hw: number): number {
  const step = stepAhead(plates, at);
  if (step <= 0 || step > RIDE.climb) return 0;
  const length = Math.max(RIDE.rampMin, Math.min(RIDE.rampMax, step));
  const k = Math.max(0, Math.min(1, 1 - (halfLength - hw - Math.abs(at.u)) / length));
  return step * k * k * (3 - 2 * k);
}

export function heldByStep(plates: readonly RidePlate[], at: RideSpot, halfLength: number, hw: number): RideSpot {
  if (stepAhead(plates, at) <= RIDE.climb) return at;
  const limit = halfLength - hw;
  return Math.abs(at.u) <= limit ? at : { ...at, u: Math.sign(at.u) * limit };
}

export function easeRise(rise: number, want: number, dt: number): number {
  return want > rise ? Math.min(want, rise + RIDE.rampRate * dt) : Math.max(want, rise - RIDE.settleRate * dt);
}

export function clearHeight(solid: Solid | undefined, b: Body, x: number, y: number, z: number, highest: number): number | null {
  if (!solid) return y;
  for (let at = y; at <= highest + 1e-6; at = Math.floor(at + 1e-6) + 1) {
    if (boxHits(solid, x, at, z, b.hw, b.h)) continue;
    const over = Math.max(at, b.y);
    if (at > b.y && bodySweepHits(solid, b, b.x, at, b.z)) return null;
    if (horizontalSweepHits(solid, b, x, over, z)) continue;
    if (over > at && bodySweepHits(solid, { ...b, x, y: over, z }, x, at, z)) continue;
    return at;
  }
  return null;
}

export function dismountSupported(solid: Solid, blocked: Solid, b: Body): boolean {
  return !boxHits(blocked, b.x, b.y, b.z, b.hw, b.h) &&
    !boxHits((x, y, z) => !solid(x, y, z), b.x, b.y - .02, b.z, b.hw, .02);
}

export function dismountHeight(solid: Solid, blocked: Solid, b: Body, x: number, z: number, maxDrop: number): number | null {
  if (horizontalSweepHits(blocked, b, x, b.y, z)) return null;
  const over = { ...b, x, z };
  for (let y = Math.floor(b.y); y >= b.y - maxDrop; y--) {
    if (!boxHits(solid, x, y - .02, z, b.hw, .02)) continue;
    return dismountSupported(solid, blocked, { ...over, y }) && !bodySweepHits(blocked, over, x, y, z) ? y : null;
  }
  return null;
}
