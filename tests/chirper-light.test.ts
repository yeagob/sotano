import { expect, it, vi } from 'vitest';
import { Box3, Color, Matrix4, Mesh, MeshBasicMaterial, Euler, Vector3 } from 'three';
import { OBB } from 'three/addons/math/OBB.js';
import chirper from '../src/content/creatures/chirper';
import { pal } from '../src/content/palette';
import { TX, type Enemy, type EnemyCtx } from '../src/enemies/types';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { perform } from './helpers/being-motion';
import { drawn } from './helpers/light-model';
import entry from '../tools/creature-viewer/entries/creatures/chirper';

const game = () => buildModel(chirper, 'black', true, true);
const meshes = (view: ReturnType<typeof buildModel>) => view.group.children.filter(c => c instanceof Mesh);
const colours = (view: ReturnType<typeof buildModel>) =>
  Array.from(meshes(view)[0].geometry.getAttribute('color').array);

const solids = chirper.model.map(part => {
  const matrix = new Matrix4().makeRotationFromEuler(new Euler(...(part.rot ?? [0, 0, 0])))
    .setPosition(new Vector3(...part.pos).divideScalar(TX));
  const half = part.size.map(n => n / (2 * TX));
  const corners = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z =>
    new Vector3(x * half[0], y * half[1], z * half[2]).applyMatrix4(matrix))));
  return { corners, half, matrix, inverse: matrix.clone().invert(), obb: new OBB(new Vector3(), new Vector3(...half)).applyMatrix4(matrix) };
});

it('keeps the active definition and binds the light surface', () => {
  expect(chirper).toMatchObject({
    id: 'chirper', kind: 'creature', behaviour: { name: 'chirp' }, hp: 3, speed: 0.8, surface: '01L',
    size: [0.14, 0.2], contactDamage: 0, cost: 99, minFloor: 1, maxFloor: 2,
  });
  expect(entry.before).toHaveLength(6);
  expect(chirper.model).toHaveLength(19);
});

it('batches the rigid body and keeps only the lights and sockets apart', () => {
  const view = game();
  expect(meshes(view)).toHaveLength(5);
  expect(drawn(view).calls).toBe(9);
  expect(drawn(view).triangles).toBeLessThanOrEqual(242); // #1279: smiling eye midpoint, no extra eye draw calls
  expect([...view.parts.keys()]).toEqual(['tell']);
  expect(view.parts.get('tell')).toHaveLength(2);
  expect(view.halos).toHaveLength(0);
  expect(view.mats).toHaveLength(3);
  expect(new Set(colours(view)).size).toBeGreaterThan(12);
});

it('leaves no face or corner grazing another part', () => {
  const bad: string[] = [];
  solids.forEach((a, i) => solids.forEach((b, j) => {
    if (i === j) return;
    for (const corner of a.corners) {
      const q = corner.clone().applyMatrix4(b.inverse).toArray();
      q.forEach((n, k) => {
        const within = q.every((m, axis) => axis === k || Math.abs(m) < b.half[axis] + 0.05);
        if (within && Math.abs(Math.abs(n) - b.half[k]) < 0.07) bad.push([i, j, k, n].join('/'));
      });
    }
  }));
  expect(bad).toEqual([]);
});

it('connects every part to the body', () => {
  const seen = new Set([0]);
  for (const i of seen) solids.forEach((other, j) => { if (solids[i].obb.intersectsOBB(other.obb)) seen.add(j); });
  expect(seen.size).toBe(chirper.model.length);
});

it('rests both feet on the ground line at every swell', () => {
  const view = game();
  for (let i = 0; i < 48; i++) {
    entry.pose(view, i / 16);
    view.group.updateMatrixWorld(true);
    const box = new Box3().setFromObject(view.group, true);
    expect(box.min.y).toBeGreaterThanOrEqual(0);
    expect(box.min.y).toBeLessThan(0.02 * TX);
  }
  const lowest = solids.map(s => Math.min(...s.corners.map(c => c.y)));
  expect(lowest.filter(y => y < 0.02)).toHaveLength(2);
});

it('mirrors both eyes and seats each lens in its socket under the tilted brow', () => {
  const [left, right] = [3, 11].map(i => chirper.model.slice(i, i + 2));
  left.forEach((part, i) => {
    expect(right[i].pos).toEqual([-part.pos[0], part.pos[1], part.pos[2]]);
    expect(right[i].size).toEqual(part.size);
  });
  for (const [socket, lens] of [left, right]) {
    const front = (part: typeof lens, side: number) => (part.pos[2] + side * part.size[2] / 2) / TX;
    expect(front(lens, 1) - front(socket, 1)).toBeCloseTo(0.13);
    expect(front(socket, 1) - front(lens, -1)).toBeCloseTo(0.13);
    for (const axis of [0, 1])
      expect((socket.size[axis] - lens.size[axis]) / 2 - Math.abs(socket.pos[axis] - lens.pos[axis])).toBeGreaterThan(0.14 * TX);
  }
  const brow = solids[1];
  for (const eye of [solids[3], solids[11]]) {
    const local = eye.corners.map(c => c.clone().applyMatrix4(brow.inverse));
    expect(Math.max(...local.map(c => Math.abs(c.x))) - brow.half[0]).toBeGreaterThan(0.15);
    expect(brow.half[1] - Math.max(...local.map(c => c.y))).toBeGreaterThan(0.15);
    expect(brow.half[2] - Math.min(...local.map(c => c.z))).toBeGreaterThan(0.15);
  }
});

it('keeps dark sockets and lights through frost and restores the baked body on thaw', () => {
  const view = game(), original = colours(view);
  const fixed = view.paints.map(p => p.mat);
  const lit = fixed.map(m => m.color.getHex());
  expect(fixed).toHaveLength(6);
  expect(fixed.every(m => m instanceof MeshBasicMaterial && !m.transparent && !m.polygonOffset)).toBe(true);
  expect(fixed.filter(m => m.color.getHex() === pal('ink.void'))).toHaveLength(2);
  paintAllied(view, false, true);
  expect(colours(view)).not.toEqual(original);
  expect(fixed.map(m => m.color.getHex())).toEqual(lit);
  paintAllied(view, false, false);
  expect(colours(view)).toEqual(original);
});

it('shows in the viewer the swell the wander gives in the game, and no other motion', () => {
  const view = game(), rest = view.parts.get('tell')!.map(o => o.position.clone());
  const e = { timer: 0, clock: 0, body: { x: 0, y: 0, z: 0 } } as unknown as Enemy;
  const cue = vi.fn();
  const ctx = { dt: 0, near: () => null, quiet: () => true, cue } as unknown as EnemyCtx;
  for (let i = 0; i < 40; i++) {
    const t = i / 20;
    e.timer = 2 * Math.PI / 3 - t;
    if (e.timer <= 0) break;
    chirper.behaviour.update(e, ctx);
    expect(entry.pose(view, t)).toBe('wander');
    expect(view.group.scale.x).toBeCloseTo(1 + 0.35 * e.pulse);
    expect(view.group.scale.y).toBeCloseTo(1 + 0.2 * e.pulse);
    expect(view.tells[0].color.r).toBeCloseTo(new Color(pal('living.glow')).lerp(new Color(pal('cold.white')), e.pulse).r);
  }
  expect(view.group.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
  expect(view.group.children).toHaveLength(7);
  expect(view.parts.get('tell')!.map(o => o.position)).toEqual(rest);
  const pulse = e.pulse;
  Object.assign(ctx, { dt: 0.01 });
  e.clock = 2.6;
  chirper.behaviour.update(e, ctx);
  expect(cue).toHaveBeenCalledWith(e, 'chirp');
  expect(Math.abs(e.pulse - pulse)).toBeLessThan(0.05);
});

it('pricks its feelers to listen and lets go of one thin spark', () => {
  const still = perform(chirper, 'feelers');
  expect(still.x[1]).toBeCloseTo(0.5);
  expect([still.y[0], still.y[1]].map(n => +n.toFixed(2))).toEqual([-0.7, 0.7]);
  expect(perform(chirper, 'feelers', { speed: 0.8 }).x[0]).toBeLessThan(-0.1);
  expect(still.attached).toBe(true);
  expect(still.low).toBeGreaterThanOrEqual(0);
  const wings = perform(chirper, 'wings');
  expect(wings.x[1]).toBeGreaterThan(0.55);
  expect(wings.attached).toBe(true);
  expect(still.every).toBeGreaterThan(4);
  expect(still.peak).toBe(1);
});
