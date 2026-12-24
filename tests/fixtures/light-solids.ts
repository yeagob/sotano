import { BoxGeometry, Mesh, Vector3 } from 'three';
import { TX, type EnemyDef } from '../../src/enemies/types';
import type { Tier } from '../../src/enemies/tiers';
import { buildModel } from '../../src/entities/enemies';

export function solid(mesh: Mesh<BoxGeometry>) {
  const { width, height, depth } = mesh.geometry.parameters;
  const m = mesh.matrixWorld;
  const center = new Vector3().setFromMatrixPosition(m).divideScalar(TX);
  const axes = [width, height, depth].map((s, i) => {
    const v = new Vector3().setFromMatrixColumn(m, i);
    return { half: v.length() * s / (2 * TX), dir: v.normalize() };
  });
  const floor = center.y - axes.reduce((v, a) => v + a.half * Math.abs(a.dir.y), 0);
  const faces = axes.flatMap(n => [-1, 1].map(sign => ({
    center: center.clone().addScaledVector(n.dir, sign * n.half),
    normal: n.dir, side: sign, sides: axes.filter(a => a !== n),
  })));
  return { floor, axes, center, faces };
}

export type Solid = ReturnType<typeof solid>;
export function intersects(a: Solid, b: Solid) {
  const delta = b.center.clone().sub(a.center);
  const axes = [...a.axes, ...b.axes];
  const crosses = a.axes.flatMap(u => b.axes.map(v => u.dir.clone().cross(v.dir)));
  return [...axes.map(v => v.dir), ...crosses].every(axis =>
    axis.lengthSq() < 1e-10 || Math.abs(axis.dot(delta)) + 1e-6 <
    axes.reduce((r, v) => r + Math.abs(v.dir.dot(axis)) * v.half, 0));
}

export function coincident(a: Solid, b: Solid) {
  for (const f of a.faces) for (const g of b.faces) {
    if (f.normal.dot(g.normal) * f.side * g.side < 1 - 1e-10) continue;
    const delta = g.center.clone().sub(f.center);
    if (Math.abs(f.normal.dot(delta)) > 0.24) continue;
    const sides = [...f.sides, ...g.sides];
    if (sides.every(({ dir }) => Math.abs(delta.dot(dir)) + 1e-6 <
      sides.reduce((r, v) => r + Math.abs(v.dir.dot(dir)) * v.half, 0))) return true;
  }
  return false;
}

export function audit(def: EnemyDef, tier: Tier = 'black') {
  const { group } = buildModel(def, tier);
  group.updateMatrixWorld(true);
  const boxes: Solid[] = [];
  group.traverse(m => {
    if (m instanceof Mesh && m.geometry instanceof BoxGeometry) boxes.push(solid(m));
  });
  const close: string[] = [], links = boxes.map(() => new Set<number>());
  for (const [j, b] of boxes.entries()) for (let k = 0; k < j; k++) {
    if (coincident(b, boxes[k])) close.push(k + '/' + j);
    if (intersects(b, boxes[k])) { links[k].add(j); links[j].add(k); }
  }
  const linked = new Set([0]);
  for (const j of linked) for (const k of links[j]) linked.add(k);
  const loose = boxes.map((_, i) => i).filter(i => !linked.has(i));
  return { close, loose, floor: Math.min(...boxes.map(b => b.floor)) };
}
