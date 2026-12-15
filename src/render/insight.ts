import { pal } from '../content/palette';
import type { Polarity } from '../combat/polarity';
import type { Particles } from './particles';

export const insightColor = (polarity: Polarity) => pal(polarity === 'positive' ? 'cold.white' : 'attack.red.base');

// Seven connected strokes on the existing instanced particle mesh. The colour uses the
// detonation's polarity, never the active hand. No combat RNG, line mesh or light per ray.
export function insightRay(particles: Pick<Particles, 'mote'>, x: number, y: number, z: number,
  bx: number, by: number, bz: number, polarity: Polarity) {
  const dx = bx - x, dy = by - y, dz = bz - z;
  const flat = Math.hypot(dx, dz) || 1, spread = Math.min(0.26, Math.hypot(dx, dy, dz) * 0.06);
  const color = insightColor(polarity);
  let u = x, v = y, w = z;
  for (let i = 1; i <= 7; i++) {
    const t = i / 7, offset = i === 7 ? 0 : (i % 2 ? 1 : -1) * spread;
    const a = x + dx * t - offset * dz / flat, b = y + dy * t + (i % 3 ? 0.45 : -0.75) * offset;
    const c = z + dz * t + offset * dx / flat, length = Math.hypot(a - u, b - v, c - w);
    if (length > 0) particles.mote({
      x: (u + a) / 2, y: (v + b) / 2, z: (w + c) / 2, vx: 0, vy: 0, vz: 0,
      color, life: 0.36, size: 0.085, len: length + 0.045,
      dir: { x: (a - u) / length, y: (b - v) / length, z: (c - w) / length },
    });
    u = a; v = b; w = c;
  }
}
