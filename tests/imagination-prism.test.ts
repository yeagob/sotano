import { Box3, BufferAttribute, Material, Matrix4, Mesh, Vector3 } from 'three';
import { OBB } from 'three/addons/math/OBB.js';
import { expect, it } from 'vitest';
import { CREATURES } from '../src/content/creatures';
import { TX } from '../src/enemies/types';
import { buildModel } from '../src/entities/enemies';

const variants = import.meta.glob<{ default: () => { group: import('three').Group; dispose: () => void } }>(
  '../src/content/creatures/transcended/*.ts', { eager: true });
const ids = Object.keys(variants).map(path => path.split('/').pop()!.replace('.ts', '')).sort();
const create = (id: string) => variants[`../src/content/creatures/transcended/${id}.ts`].default();
const meshes = (id: string) => create(id).group.children as Mesh[];

function solids(mesh: Mesh) {
  const at = mesh.geometry.getAttribute('position'), normal = mesh.geometry.getAttribute('normal');
  return Array.from({ length: at.count / 24 }, (_, k) => {
    const points = Array.from({ length: 24 }, (_, i) => new Vector3().fromBufferAttribute(at, k * 24 + i));
    const axes = [0, 8, 16].map(i => new Vector3().fromBufferAttribute(normal, k * 24 + i));
    const centre = points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(24);
    const half = axes.map(a => Math.max(...points.map(p => Math.abs(p.clone().sub(centre).dot(a)))));
    const obb = new OBB(new Vector3(), new Vector3(...half)).applyMatrix4(new Matrix4().makeBasis(axes[0], axes[1], axes[2]).setPosition(centre));
    return { axes, centre, half, obb };
  });
}

it('covers exactly the thirteen beings of imagination', () => {
  expect(ids).toEqual(CREATURES.filter(def => def.surface === '01L').map(def => def.id).sort());
  expect(ids).toHaveLength(13);
});

it.each(ids)('%s keeps the 01L size, anchor and a bounded cost', id => {
  const def = CREATURES.find(def => def.id === id)!;
  const box = (o: import('three').Object3D) => new Box3().setFromObject(o, true);
  const [body, motes] = meshes(id);
  const root = create(id).group;
  root.updateMatrixWorld(true);
  const base = box(buildModel(def, 'black', true, true).group), rich = box(root.children[0]);
  for (const axis of ['x', 'y', 'z'] as const) {
    expect(Math.abs(rich.min[axis] - base.min[axis]) / TX, axis + ' min').toBeLessThan(1);
    expect(Math.abs(rich.max[axis] - base.max[axis]) / TX, axis + ' max').toBeLessThan(1);
  }
  const triangles = [body, motes].reduce((sum, m) => sum + m.geometry.getIndex()!.count / 3, 0);
  expect(triangles).toBeLessThanOrEqual(1250);
});

it.each(ids)('%s is one connected body with no faces fighting for the same plane', id => {
  const list = solids(meshes(id)[0]), seen = new Set([0]);
  for (const i of seen) list.forEach((s, j) => { if (s.obb.intersectsOBB(list[i].obb, 1e-5)) seen.add(j); });
  expect(list.map((_, i) => i).filter(i => !seen.has(i))).toEqual([]);
  const bad: string[] = [];
  list.forEach((a, i) => list.slice(0, i).forEach((b, j) => {
    const gap = b.centre.clone().sub(a.centre);
    a.axes.forEach((n, p) => b.axes.forEach((m, q) => {
      if (Math.abs(n.dot(m)) < 0.9995) return;
      const others = [...a.axes.filter((_, k) => k !== p), ...b.axes.filter((_, k) => k !== q)];
      const reach = (s: typeof a, dir: Vector3) => s.axes.reduce((sum, axis, k) => sum + Math.abs(axis.dot(dir)) * s.half[k], 0);
      if (!others.every(dir => Math.abs(gap.dot(dir)) + 1e-4 < reach(a, dir) + reach(b, dir))) return;
      for (const sign of [-1, 1]) {
        const apart = gap.dot(n) + sign * (b.half[q] - a.half[p]);
        if (Math.abs(apart) < 0.015) bad.push(`${j}/${i} ${n.toArray().map(v => (v * sign).toFixed(1))} ${apart.toFixed(3)}`);
      }
    }));
  }));
  expect(bad).toEqual([]);
});

it.each(ids)('%s owns private resources and releases them', id => {
  const one = create(id), two = create(id), freed: unknown[] = [];
  const parts = one.group.children as Mesh<import('three').BufferGeometry, Material>[];
  parts.forEach((mesh, i) => {
    const other = two.group.children[i] as Mesh;
    expect(mesh.material).not.toBe(other.material);
    expect(mesh.geometry).not.toBe(other.geometry);
    expect((mesh.geometry.getAttribute('position') as BufferAttribute).array.every(Number.isFinite)).toBe(true);
    mesh.material.addEventListener('dispose', () => freed.push(mesh.material));
    mesh.geometry.addEventListener('dispose', () => freed.push(mesh.geometry));
  });
  one.dispose();
  expect(freed).toHaveLength(4);
  two.dispose();
});
