import type { Body } from './voxel-collide';
import { horizontalSweepHits, visitSweptFootprint } from './voxel-collide';
import { GRAVITY } from './jump';

/** Journey changes ground displacement, never stored walking or airborne velocity. */
export const DUNE_PACE = 2;
export const DUNE_CREST_SPEED = 4.5;
export const DUNE_CREST_APEX = DUNE_CREST_SPEED ** 2 / (2 * GRAVITY);
// Quantised dune crests can have a short flat crown between rising and falling slopes.
const LIP_RANGE = 5.8, MIN_CREST_SPEED = 7;
const DROP_FLIGHT = (DUNE_CREST_SPEED + Math.sqrt(DUNE_CREST_SPEED ** 2 + 2 * GRAVITY)) / GRAVITY;

export interface DuneFooting {
  /** Sky clouds share the slide but never the desert jump. */
  desertSand?: boolean;
  /** Valid live footing for the glide (dry desert sand or a permanent solid cloud). */
  sand(x: number, y: number, z: number): boolean;
  /** Native terrain for the automatic lift; never an edited wall or a transient solid. */
  dune(x: number, y: number, z: number): boolean;
  /** Actual player-solid terrain and fluids (the glide does not cover liquid). */
  blocked(x: number, y: number, z: number): boolean;
}

type DuneMove = { kind: 'slide' | 'step'; x: number; y: number; z: number } | { kind: 'crest' };
type Column = (x: number, z: number) => boolean;

/** Any part of the footprint may rest on valid terrain, but the support intervals together must cover the entire movement.
 * Two separate banks with a gap between them cannot carry a traveller across. */
function groundedPath(b: Body, x: number, z: number, supported: Column): boolean {
  const spans: [number, number][] = [];
  visitSweptFootprint(b, x, z, (cx, cz, a, end) => {
    if (supported(cx, cz)) spans.push([a, end]);
    return false;
  });
  spans.sort((a, b2) => a[0] - b2[0]);
  let exit = 0;
  for (const [a, end] of spans) {
    if (a > exit + 1e-8) return false;
    exit = Math.max(exit, end);
    if (exit >= 1 - 1e-8) return true;
  }
  return false;
}

/** Disposable state from the previous grounded ascent. No flight/step bonus survives an ordinary jump or Continue. */
export class DuneStride {
  private uphill: { x: number; z: number; left: number } | null = null;
  stop() { this.uphill = null; }

  /** dx and dz are the controller's single, ordinary ground displacement (no external push). */
  move(b: Body, dx: number, dz: number, dt: number, t: DuneFooting): DuneMove | null {
    const feet = Math.round(b.y), dist = Math.hypot(dx, dz) * DUNE_PACE;
    if (!b.onGround || dt <= 0 || !Number.isFinite(dist) || dist < 1e-5 || Math.abs(b.y - feet) > 1e-3) { this.stop(); return null; }
    const under: Column = (x, z) => t.sand(x, feet - 1, z);
    if (!groundedPath(b, b.x, b.z, under)) { this.stop(); return null; }
    const x = b.x + dx * DUNE_PACE, z = b.z + dz * DUNE_PACE;
    const hx = (x - b.x) / dist, hz = (z - b.z) / dist;
    const up = this.uphill;
    if (up && (up.x * hx + up.z * hz < 0.8 || up.left < dist)) this.stop();
    const obstructed = horizontalSweepHits(t.blocked, b, x, feet, z);
    if (!obstructed && groundedPath(b, x, z, under)) {
      if (this.uphill) this.uphill.left -= dist;
      return { kind: 'slide', x, y: feet, z };
    }
    const atEnd = { ...b, x, z };
    const step: Column = (cx, cz) => t.dune(cx, feet, cz);
    if (obstructed &&
        !horizontalSweepHits((cx, cy, cz) => t.blocked(cx, cy, cz) && !(cy === feet && step(cx, cz)), b, x, feet, z) &&
        !horizontalSweepHits(t.blocked, b, x, feet + 1, z) &&
        groundedPath(atEnd, x, z, step) && groundedPath(b, x, z, (cx, cz) => under(cx, cz) || step(cx, cz))) {
      this.uphill = { x: hx, z: hz, left: LIP_RANGE };
      return { kind: 'step', x, y: feet + 1, z };
    }

    // Only the immediate lee of a real dune can lift us, and only from a recent uphill glide.
    // The full footprint still has either the original or lower natural surface under it throughout.
    const down: Column = (cx, cz) => t.dune(cx, feet - 2, cz);
    const reach = Math.min(2.4, dist / (DUNE_PACE * dt) * DROP_FLIGHT);
    const lx = b.x + hx * reach, lz = b.z + hz * reach;
    const crest = this.uphill && !obstructed && dist / dt >= MIN_CREST_SPEED &&
      groundedPath(atEnd, x, z, down) && groundedPath(b, lx, lz, (cx, cz) => under(cx, cz) || down(cx, cz)) &&
      groundedPath({ ...b, x: lx, z: lz }, lx, lz, down) &&
      !horizontalSweepHits(t.blocked, { ...b, h: b.h + DUNE_CREST_APEX }, lx, feet, lz);
    this.stop();
    return crest ? { kind: 'crest' } : null;
  }
}
