import type { Vector3 } from 'three';
import type { Particles } from '../render/particles';

const FORCE_MIN = 0.5, FORCE_MAX = 4;

export function splashBurst(particles: Pick<Particles, 'burst'>, p: Vector3, color: number, big: boolean, force = 1) {
  const k = Math.min(FORCE_MAX, Math.max(FORCE_MIN, force));
  particles.burst(p.x, p.y, p.z, color, Math.round((big ? 10 : 5) * k), (big ? 3 : 2) * Math.sqrt(k), 0.06 * Math.sqrt(k));
}
