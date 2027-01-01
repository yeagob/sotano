import { pal } from '../content/palette';
import type { Polarity } from '../combat/polarity';
import type { Particles } from './particles';

export const insightColor = (polarity: Polarity) => pal(polarity === 'positive' ? 'cold.white' : 'attack.red.base');

// Seven connected strokes on the existing instanced particle mesh. The colour uses the
// detonation's polarity, never the active hand. No combat RNG, line mesh or light per ray.
export function insightRay(particles: Pick<Particles, 'mote'>, x: number, y: number, z: number,
  bx: number, by: number, bz: number, polarity: Polarity, branched = false) {
  const dx = bx - x, dy = by - y, dz = bz - z;
  const flat = Math.hypot(dx, dz) || 1, spread = Math.min(0.26, Math.hypot(dx, dy, dz) * 0.06);
  const color = insightColor(polarity);
  const size = branched ? 0.1 : 0.085, life = branched ? 0.55 : 0.36;
  const stroke: Stroke = (u, v, w, a, b, c, size) => {
    const length = Math.hypot(a - u, b - v, c - w);
    if (length > 0) particles.mote({
      x: (u + a) / 2, y: (v + b) / 2, z: (w + c) / 2, vx: 0, vy: 0, vz: 0,
      color, life, size, len: length + 0.045,
      dir: { x: (a - u) / length, y: (b - v) / length, z: (c - w) / length },
    });
  };
  let u = x, v = y, w = z;
  for (let i = 1; i <= 7; i++) {
    const t = i / 7, offset = i === 7 ? 0 : (i % 2 ? 1 : -1) * spread;
    const a = x + dx * t - offset * dz / flat, b = y + dy * t + (i % 3 ? 0.45 : -0.75) * offset;
    const c = z + dz * t + offset * dx / flat;
    stroke(u, v, w, a, b, c, size);
    if (branched && i >= 2 && i <= 5) insightBranch(stroke, a, b, c, dx, dy, dz, i);
    u = a; v = b; w = c;
  }
}

type Stroke = (u: number, v: number, w: number, a: number, b: number, c: number, size: number) => void;

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function insightBranch(stroke: Stroke, x: number, y: number, z: number, dx: number, dy: number, dz: number, index: number) {
  const length = Math.hypot(dx, dy, dz) || 1, flat = Math.hypot(dx, dz);
  const fx = dx / length, fy = dy / length, fz = dz / length;
  const sx = flat ? -dz / flat : 1, sz = flat ? dx / flat : 0;
  const tx = -fy * sz, ty = fx * sz - fz * sx, tz = fy * sx;
  const reach = Math.min(1.7, Math.max(0.9, length * 0.38)), turn = index * GOLDEN_ANGLE;
  const grow = (u: number, v: number, w: number, angle: number, lean: number, span: number, size: number) => {
    const c = Math.cos(angle) * lean, s = Math.abs(Math.sin(angle)) * lean, norm = span / Math.hypot(1, lean);
    const a = u + (fx + sx * c + tx * s) * norm;
    const b = v + (fy + ty * s) * norm;
    const d = w + (fz + sz * c + tz * s) * norm;
    stroke(u, v, w, a, b, d, size);
    return [a, b, d] as const;
  };
  const elbow = grow(x, y, z, turn, 1.6, reach * 0.5, 0.065);
  const tip = grow(...elbow, turn + 0.9, 0.8, reach * 0.5, 0.042);
  grow(...elbow, turn + Math.PI, 1.3, reach * 0.4, 0.042);
  grow(...tip, turn - 0.8, 1.4, reach * 0.35, 0.042);
}
