import { Matrix4, Euler, Vector3 } from 'three';
import { TX, type EnemyDef, type ModelPart } from '../src/enemies/types';
import { tierModel, type Tier } from '../src/enemies/tiers';

interface Solid { axes: { dir: Vector3; half: number }[]; centre: Vector3 }

function solids(parts: ModelPart[], swing: Record<string, number>): Solid[] {
  const frames = new Map<string, Matrix4>();
  return parts.map(p => {
    const [x, y, z] = p.rot ?? [p.tilt ?? 0, 0, 0];
    const m = new Matrix4().makeRotationFromEuler(new Euler(swing[p.name!] ?? x, y, z))
      .setPosition(p.pos[0] / TX, p.pos[1] / TX, p.pos[2] / TX);
    if (p.parent) m.premultiply(frames.get(p.parent)!);
    if (p.name && !frames.has(p.name)) frames.set(p.name, m);
    return {
      centre: new Vector3().setFromMatrixPosition(m),
      axes: p.size.map((s, i) => ({ dir: new Vector3().setFromMatrixColumn(m, i), half: s / TX / 2 })),
    };
  });
}

const reach = (s: Solid, dir: Vector3) => s.axes.reduce((r, a) => r + Math.abs(a.dir.dot(dir)) * a.half, 0);

function touching(a: Solid, b: Solid) {
  const delta = b.centre.clone().sub(a.centre);
  const crosses = a.axes.flatMap(u => b.axes.map(v => u.dir.clone().cross(v.dir)));
  return [...a.axes.map(u => u.dir), ...b.axes.map(u => u.dir), ...crosses].every(d =>
    d.lengthSq() < 1e-9 || Math.abs(delta.dot(d)) <= reach(a, d) + reach(b, d) + 1e-6);
}

function clash(a: Solid, b: Solid) {
  for (const u of a.axes) for (const v of b.axes) for (const s of [-1, 1]) {
    const along = u.dir.dot(v.dir);
    if (Math.abs(along) < 1 - 1e-6) continue;
    const at = a.centre.clone().addScaledVector(u.dir, s * u.half)
      .sub(b.centre).addScaledVector(v.dir, -s * Math.sign(along) * v.half);
    if (Math.abs(at.dot(u.dir)) > 0.2) continue;
    const sides = [...a.axes.filter(w => w !== u), ...b.axes.filter(w => w !== v)];
    if (sides.every(({ dir }) => Math.abs(at.dot(dir)) + 1e-6 < sides.reduce((r, w) => r + Math.abs(w.dir.dot(dir)) * w.half, 0))) return true;
  }
  return false;
}

export function inspect(def: EnemyDef, tier: Tier, swing: Record<string, number> = {}) {
  const list = solids(tierModel(def, tier), swing), up = new Vector3(0, 1, 0);
  const clashes: string[] = [], seen = new Set([0]);
  list.forEach((a, i) => list.slice(0, i).forEach((b, j) => { if (clash(a, b)) clashes.push(j + '/' + i); }));
  for (const i of seen) list.forEach((b, j) => { if (touching(list[i]!, b)) seen.add(j); });
  return { clashes, loose: list.flatMap((_, i) => seen.has(i) ? [] : [i]),
    floor: Math.min(...list.map(s => s.centre.y - reach(s, up))) };
}
