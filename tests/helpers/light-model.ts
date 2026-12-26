import { Euler, Matrix4, Mesh, Vector3 } from 'three';
import { OBB } from 'three/addons/math/OBB.js';
import { TX, type EnemyDef } from '../../src/enemies/types';
import type { buildModel } from '../../src/entities/enemies';

type View = ReturnType<typeof buildModel>;

export function drawn(view: View) {
  const list: Mesh[] = [];
  view.group.traverse(o => { if (o instanceof Mesh) list.push(o); });
  return { calls: list.length, triangles: list.reduce((sum, m) => sum + m.geometry.getIndex()!.count / 3, 0) };
}

export function lowest(view: View) {
  const point = new Vector3();
  let low = Infinity;
  view.group.updateMatrixWorld(true);
  view.group.traverse(o => {
    if (!(o instanceof Mesh)) return;
    const position = o.geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) low = Math.min(low, point.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld).y);
  });
  return low;
}

function solids(def: EnemyDef) {
  const named = new Map<string, Matrix4>();
  return def.model.map(p => {
    const matrix = new Matrix4().makeRotationFromEuler(new Euler(...(p.rot ?? [p.tilt ?? 0, 0, 0])))
      .setPosition(new Vector3(...p.pos).divideScalar(TX));
    if (p.parent) matrix.premultiply(named.get(p.parent)!);
    if (p.name && !named.has(p.name)) named.set(p.name, matrix);
    const half = new Vector3(...p.size).divideScalar(2 * TX);
    return { matrix, half: half.toArray(), obb: new OBB(new Vector3(), half).applyMatrix4(matrix) };
  });
}

export function loose(def: EnemyDef) {
  const list = solids(def), seen = new Set([0]);
  for (const i of seen) list.forEach((s, j) => { if (s.obb.intersectsOBB(list[i].obb)) seen.add(j); });
  return list.map((_, i) => i).filter(i => !seen.has(i));
}

export function shimmers(def: EnemyDef, gap = 0.1) {
  const all = solids(def).map(({ matrix, half }) => {
    const axes = [0, 1, 2].map(i => ({ dir: new Vector3().setFromMatrixColumn(matrix, i), half: half[i] }));
    const centre = new Vector3().setFromMatrixPosition(matrix);
    return axes.flatMap(axis => [-1, 1].map(sign => ({
      n: axis.dir.clone().multiplyScalar(sign), t: axes.filter(a => a !== axis),
      c: centre.clone().addScaledVector(axis.dir, sign * axis.half),
    })));
  });
  const bad: string[] = [];
  all.forEach((list, i) => all.slice(0, i).forEach((other, j) => {
    for (const a of list) for (const b of other) {
      const delta = a.c.clone().sub(b.c);
      if (a.n.dot(b.n) < 0.9995 || Math.abs(delta.dot(a.n)) >= gap) continue;
      const axes = [...a.t, ...b.t];
      if (axes.every(({ dir }) => Math.abs(delta.dot(dir)) + 1e-6 <
        axes.reduce((width, axis) => width + Math.abs(axis.dir.dot(dir)) * axis.half, 0))) {
        bad.push(j + '/' + i + ' ' + a.n.toArray().map(n => n.toFixed(1)) + ' ' + delta.dot(a.n).toFixed(3));
      }
    }
  }));
  return bad;
}
