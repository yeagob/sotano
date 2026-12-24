import { describe, expect, it } from 'vitest';
import { BoxGeometry, type BufferGeometry, Mesh, type MeshLambertMaterial, Vector3 } from 'three';
import resistance from '../src/content/bosses/resistance';
import { pal } from '../src/content/palette';
import { TX } from '../src/enemies/types';
import { allyColor } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import entry from '../tools/creature-viewer/entries/bosses/resistance';

// World-space rectangles from the unbatched builder, including child transforms.
// Project onto the four edge axes to reject coplanar but disjoint rectangles.
function solid(mesh: Mesh<BoxGeometry>) {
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
    normal: n.dir, sides: axes.filter(a => a !== n),
  })));
  return { floor, axes, center, faces };
}

type Solid = ReturnType<typeof solid>;
function intersects(a: Solid, b: Solid) {
  const delta = b.center.clone().sub(a.center);
  const axes = [...a.axes, ...b.axes];
  const crosses = a.axes.flatMap(u => b.axes.map(v => u.dir.clone().cross(v.dir)));
  return [...axes.map(v => v.dir), ...crosses].every(axis =>
    axis.lengthSq() < 1e-10 || Math.abs(axis.dot(delta)) + 1e-6 <
    axes.reduce((r, v) => r + Math.abs(v.dir.dot(axis)) * v.half, 0));
}

function coincident(a: Solid, b: Solid) {
  for (const f of a.faces) for (const g of b.faces) {
    if (Math.abs(f.normal.dot(g.normal)) < 1 - 1e-10) continue;
    const delta = g.center.clone().sub(f.center);
    if (Math.abs(f.normal.dot(delta)) > 0.24) continue;
    const sides = [...f.sides, ...g.sides];
    if (sides.every(({ dir }) => Math.abs(delta.dot(dir)) + 1e-6 <
      sides.reduce((r, v) => r + Math.abs(v.dir.dot(dir)) * v.half, 0))) return true;
  }
  return false;
}

describe('01L Resistance', () => {
  it.each(['black', 'yellow', 'red'] as const)('keeps every %s joint seated and every plane clear through the stride', tier => {
    const view = buildModel(resistance, tier);
    const meshes: Mesh<BoxGeometry>[] = [];
    view.group.traverse(m => {
      if (m instanceof Mesh && m.geometry instanceof BoxGeometry) meshes.push(m);
    });
    expect(meshes).toHaveLength(20 + (tier === 'black' ? 0 : tier === 'yellow' ? 2 : 3));
    for (let i = -20; i <= 20; i++) {
      view.parts.get('legL')![0].rotation.x = i / 40;
      view.parts.get('legR')![0].rotation.x = -i / 40;
      view.group.updateMatrixWorld(true);
      const boxes = meshes.map(solid);
      const floor = Math.min(...boxes.map(b => b.floor));
      expect(floor).toBeGreaterThanOrEqual(0);
      if (!i) expect(floor).toBeLessThanOrEqual(0.2 + 1e-6);
      const links = boxes.map(() => new Set<number>());
      for (const [j, b] of boxes.entries()) for (let k = 0; k < j; k++) {
        if (coincident(b, boxes[k])) throw Error('faces within 0.24 texel at stride ' + i + ': ' + j + '/' + k);
        if (intersects(b, boxes[k])) { links[k].add(j); links[j].add(k); }
      }
      const connected = new Set([0]);
      for (const j of connected) for (const k of links[j]) connected.add(k);
      expect(connected.size).toBe(boxes.length);
    }
  });

  it('binds the 01L surface and packs only the rigid body', () => {
    expect(resistance.surface).toBe('01L');
    const v = buildModel(resistance, 'black', true, true);
    const meshes = v.group.children.filter(m => m instanceof Mesh) as Mesh<BufferGeometry>[];
    const packed = meshes.filter(m => (m.material as MeshLambertMaterial).vertexColors);
    expect(packed).toHaveLength(1);
    let draws = 0, triangles = 0;
    v.group.traverse(m => {
      if (m instanceof Mesh) { draws++; triangles += m.geometry.getIndex()!.count / 3; }
    });
    expect(draws).toBe(11);
    expect(triangles).toBeLessThanOrEqual(230);
    expect(v.halos).toHaveLength(2);
    expect(v.tells).toHaveLength(2);
    expect(['legL', 'legR', 'core', 'tell'].map(k => v.parts.get(k)?.length)).toEqual([1, 1, 1, 2]);
    for (const k of ['legL', 'legR']) {
      const leg = v.parts.get(k)![0];
      expect(leg.position.y).toBeCloseTo(9 * TX);
      expect(leg.children).toHaveLength(1);
    }
    for (const { mat } of v.paints) expect(mat.polygonOffset).toBe(false);
    const colours = () => Array.from(packed[0].geometry.getAttribute('color').array);
    const hostile = colours();
    const lights = v.paints.filter(p => !p.frosts).map(p => p.mat.color.getHex());
    paintAllied(v, false, true);
    expect(colours()).not.toEqual(hostile);
    expect(v.paints.filter(p => !p.frosts).map(p => p.mat.color.getHex())).toEqual(lights);
    paintAllied(v, true, false);
    expect(colours()).not.toEqual(hostile);
    paintAllied(v, false, false);
    expect(colours()).toEqual(hostile);
  });

  it('keeps both lens sections inside the sockets and clear of the lintel', () => {
    const eyes = resistance.model.filter(p => p.name === 'tell');
    expect(eyes).toHaveLength(2);
    for (const eye of eyes) {
      const mask = resistance.model.find(p => p.inlay && p.pos[0] === eye.pos[0])!;
      expect(eye.pos[2]).toBe(mask.pos[2] + mask.size[2] / 2);
      expect(eye.size).toEqual([2 * TX, 2 * TX, 0.5 * TX]);
      for (const k of [0, 1]) expect((mask.size[k] - eye.size[k]) / 2 -
        Math.abs(mask.pos[k] - eye.pos[k])).toBeGreaterThanOrEqual(0.5 * TX);
      expect(mask.pos[1] + mask.size[1] / 2).toBeLessThan(23.25 * TX);
    }
  });

  it('keeps the original body, both signals and the walking and warning beats in the comparison', () => {
    expect(resistance.size).toEqual([0.9, 2.6]);
    expect(entry.before).toHaveLength(8);
    for (const model of [entry.before, resistance.model]) {
      const v = buildModel({ ...resistance, model }, 'black', true, true);
      expect(v.halos).toHaveLength(2);
      expect(v.parts.get('tell')).toHaveLength(2);
      const left = v.parts.get('legL')![0], right = v.parts.get('legR')![0];
      entry.pose(v, Math.PI / 18, true);
      expect(left.rotation.x).toBeCloseTo(0.5);
      expect(right.rotation.x).toBeCloseTo(-0.5);
      expect(entry.pose(v, 1.225, true)).toBe('windup');
      expect(left.rotation.x).toBe(0);
      expect(v.group.scale.x).toBeCloseTo(1.175);
      const seam = v.tells.findIndex((_, i) => v.tellBase[i].getHex() === pal('el.water.surface'));
      if (model === resistance.model) {
        expect(v.tells[seam].color.b).toBeGreaterThan(v.tellBase[seam].b);
        paintAllied(v, true, true);
        entry.pose(v, 0, false);
        expect(v.tells[seam].color.getHex()).toBe(allyColor(pal('el.water.surface')));
        paintAllied(v, false, false);
      }
      entry.pose(v, 1.75, true);
      expect(v.group.scale.y).toBeCloseTo(1.12);
      entry.pose(v, 2.8, true);
      expect(v.group.scale.toArray()).toEqual([1, 1, 1]);
      expect(v.tells.map(t => t.color)).toEqual(v.tellBase);
    }
  });
});
