import { expect, it } from 'vitest';
import { Box3, Euler, Matrix4, Mesh, Vector3 } from 'three';
import { TX } from '../src/enemies/types';
import entry from '../tools/creature-viewer/entries/enemies/isolation';
import def from '../src/content/enemies/isolation';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';
import { drawn, lowest, shimmers } from './helpers/light-model';
import { inspect } from './projection-light-check';

const tiers = ['black', 'yellow', 'red'] as const;

it('seats the banks and tier thorns on one grounded, non-flickering shell', () => {
  for (const tier of tiers) {
    expect(inspect(def, tier), tier).toEqual({ clashes: [], loose: [], floor: 0 });
    expect(shimmers({ ...def, model: tierModel(def, tier) }), tier).toEqual([]);
  }
});

it('keeps the stationary floor-nine shelter and a single signal in all tiers', () => {
  expect(def).toMatchObject({
    id: 'isolation', hp: 72, speed: 0, size: [0.5, 1.2], contactDamage: 4, cost: 3,
    minFloor: 9, maxFloor: 9, drops: { heart: 0.1, key: 0.05 },
    behaviour: { name: 'shelter-not-cage' }, surface: '01L',
  });
  for (const [index, tier] of tiers.entries()) {
    const view = buildModel(def, tier, true, true);
    const marks = [0, 2, 3][index];
    expect(view.parts.get('tier')?.length ?? 0).toBe(marks);
    expect(view.halos).toHaveLength(1);
    expect(view.tells).toHaveLength(1);
    expect(drawn(view)).toEqual({ calls: 3 + marks, triangles: 268 + 12 * marks });
    expect(drawn(buildModel({ ...def, surface: undefined, model: entry.before }, tier, true, true)))
      .toEqual({ calls: 2 + marks, triangles: 160 + 12 * marks });
  }
});

it('keeps the lens seated and the halo ahead of every rotated ice edge', () => {
  const socket = def.model.find(p => p.inlay)!;
  const lens = def.model.find(p => p.name === 'tell')!;
  const front = socket.pos[2] + socket.size[2] / 2;
  expect(lens.size).toEqual([2 * TX, 2 * TX, 0.5 * TX]);
  expect(lens.pos[2]).toBe(front);
  for (const i of [0, 1]) {
    expect((socket.size[i] - lens.size[i]) / 2 - Math.abs(socket.pos[i] - lens.pos[i])).toBeGreaterThanOrEqual(TX);
  }
  const view = buildModel(def, 'black', true, true);
  const halo = view.halos[0].getWorldPosition(new Vector3()).z;
  for (const part of def.model) {
    const half = new Vector3(...part.size).multiplyScalar(0.5);
    const matrix = new Matrix4().makeRotationFromEuler(new Euler(...(part.rot ?? [0, 0, 0]))).setPosition(...part.pos);
    const bounds = new Box3(half.clone().negate(), half).applyMatrix4(matrix);
    expect(halo - bounds.max.z).toBeGreaterThanOrEqual(TX / 4);
  }
});

it('replays two 1.05 s tells, the quiet fields and the allied emitter without drift', () => {
  for (const tier of tiers) {
    const view = buildModel(def, tier, true, true);
    for (const start of [1, 5.15]) {
      expect(entry.pose(view, start - 0.01, true)).toBe('move');
      for (let i = 0; i < 63; i++) {
        expect(entry.pose(view, start + i / 60, true)).toBe('ice-tell');
        expect(view.group.scale.x).toBeCloseTo(1 + 0.35 * i / 63);
        expect(view.group.scale.y).toBeCloseTo(1 + 0.2 * i / 63);
        expect(lowest(view)).toBeCloseTo(0);
      }
      expect(entry.pose(view, start + 1.05, true)).toBe('move');
      expect(view.group.scale.toArray()).toEqual([1, 1, 1]);
    }
    expect(entry.pose(view, 9.4, true)).toBe('move');
    const colours = () => JSON.stringify([view.paints.map(p => p.mat.color.getHex()),
      (view.group.children[0] as Mesh).geometry.getAttribute('color').array]);
    const original = colours();
    paintAllied(view, false, true);
    expect(colours()).not.toEqual(original);
    paintAllied(view, true, false);
    expect(colours()).not.toEqual(original);
    expect(entry.pose(view, 1.5, true)).toBe('move');
    expect(view.group.scale.x).toBeCloseTo(1.0875);
    paintAllied(view, false, false);
    expect(colours()).toEqual(original);
    expect(entry.pose(view, 1.5, false)).toBe('move');
    expect(view.group.scale.toArray()).toEqual([1, 1, 1]);
  }
});
