import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as T from 'three';
import { expect, it } from 'vitest';
import d from '../src/content/enemies/distraction';
import { ENEMIES, rosterOf } from '../src/content/enemies';
import { BOSSES, BOSS_ZONES } from '../src/content/bosses';
import { CREATURES, CREATURE_LIFE } from '../src/content/creatures';
import { TX, type ModelPart } from '../src/enemies/types';
import { tierModel } from '../src/enemies/tiers';
import { buildModel, paintAllied } from '../src/entities/enemies';

it('tracks every active ID exactly once with working sources, plate and floor range', () => {
  const dir = 'docs/art/light-01l';
  const rows = readFileSync(dir + '/CATALOGUE.md', 'utf8').split('\n')
    .filter(r => r.startsWith('| [')).map(r => r.split('|').map(c => c.trim()));
  const catalogue = [...ENEMIES, ...BOSSES, ...CREATURES];
  expect(rows.map(r => r[3].slice(1, -1)).sort()).toEqual(catalogue.map(c => c.id).sort());
  for (const [i, row] of rows.entries()) {
    expect(Number(row[1].slice(-2))).toBe(i + 1);
    const id = row[3].slice(1, -1);
    for (const cell of row.slice(6, 8)) expect(existsSync(resolve(dir, cell.split('(')[1].slice(0, -1))), id).toBe(true);
    const floors = BOSS_ZONES.find(z => z.keystone === id || z.pool.includes(id))?.floors
      ?? CREATURE_LIFE.find(c => c.def === id)?.floors
      ?? Array.from({ length: 9 }, (_, n) => n + 1).filter(f => rosterOf(f).includes(id.replace(/^procrastination-[bc]$/, 'procrastination')));
    expect(row[5].split(' ')[0], id).toBe([...new Set([floors[0], floors.at(-1)])].join('–'));
  }
  const started = rows.filter(r => !r[9].startsWith('Pending')).map(r => r[3].slice(1, -1));
  expect(catalogue.filter(c => c.surface).map(c => c.id).filter(id => !started.includes(id))).toEqual([]);
});

// Each rectangle has two unit tangents and two half lengths. Project onto both
// pairs of tangents to distinguish overlapping planes from simple edge contacts.
function faces(p: ModelPart) {
  const rotation = new T.Euler(...(p.rot ?? [p.tilt ?? 0, 0, 0]));
  const axes = p.size.map((s, i) => ({
    dir: new T.Vector3().setComponent(i, 1).applyEuler(rotation), half: s / (2 * TX),
  }));
  return axes.flatMap(axis => [-1, 1].map(sign => ({
    n: axis.dir, t: axes.filter(a => a !== axis),
    c: new T.Vector3(...p.pos).divideScalar(TX).addScaledVector(axis.dir, sign * axis.half),
  })));
}
function conflicts(parts: ModelPart[]) {
  const all = parts.map(faces), bad: string[] = [];
  all.forEach((list, i) => all.slice(0, i).forEach((other, j) => {
    for (const a of list) for (const b of other) {
      const delta = a.c.clone().sub(b.c);
      if (Math.abs(a.n.dot(b.n)) < 1 - 1e-10 || Math.abs(delta.dot(a.n)) > 1e-6) continue;
      const axes = [...a.t, ...b.t];
      if (axes.every(({ dir }) => Math.abs(delta.dot(dir)) + 1e-6 <
        axes.reduce((width, axis) => width + Math.abs(axis.dir.dot(dir)) * axis.half, 0))) {
        bad.push(j + '/' + i + '@' + a.c.toArray());
      }
    }
  }));
  return bad;
}

it('reproduces both original side conflicts and clears every pair on all tiers', () => {
  const [body, sleeve, left, right, ...wake] = d.model;
  const old = { ...sleeve, size: [6 * TX, 3.8 * TX, TX], pos: [0, 2.5 * TX, 2.12 * TX] } as ModelPart;
  expect(conflicts([body, old])).toHaveLength(2);
  for (const tier of ['black', 'yellow', 'red'] as const) expect(conflicts(tierModel(d, tier))).toEqual([]);
  for (const eye of [left, right]) {
    expect((sleeve.size[0] / 2 - Math.abs(eye.pos[0]) - eye.size[0] / 2) / TX).toBe(.75);
    expect(eye.pos[2]).toBe(sleeve.pos[2] + sleeve.size[2] / 2);
    expect(eye.size[2] / TX).toBe(.5);
  }
  expect((sleeve.size[0] - body.size[0]) / (2 * TX)).toBe(.25);
  for (const part of wake) {
    const tip = Math.max(...faces(part).map(f => f.c.z + f.t.reduce((z, a) => z + a.half * Math.abs(a.dir.z), 0)));
    expect(tip).toBeLessThan(1.5);
  }
});

it('keeps the paired signals, frost mask and budget through conversion and thaw', () => {
  const v = buildModel(d, 'black', true, true);
  expect(v.group.children.filter(c => c instanceof T.Mesh)).toHaveLength(3);
  expect(v.parts.get('tell')).toHaveLength(2);
  expect(v.halos).toHaveLength(2);
  expect(v.tells).toHaveLength(1);
  const packed = v.group.children[0] as T.Mesh;
  const colors = () => Array.from(packed.geometry.getAttribute('color').array);
  const original = colors();
  expect(new Set(original.slice(0, 12)).size).toBeGreaterThan(3);
  const mask = v.paints.find(p => p.hostile.getHex() === d.model[1].color)!;
  expect(mask.mat.polygonOffset).toBe(false);
  paintAllied(v, false, true);
  expect(mask.mat.color.getHex()).toBe(d.model[1].color);
  paintAllied(v, true, true);
  expect(colors()).not.toEqual(original);
  paintAllied(v, false, false);
  expect(colors()).toEqual(original);
});

it('separates the two loose sparks from all parts including thorns', () => {
  const bounds = (part: ModelPart) => {
    const box = new T.Box3();
    for (const { c, t } of faces(part)) for (const a of [-1, 1]) for (const b of [-1, 1])
      box.expandByPoint(c.clone().addScaledVector(t[0].dir, a * t[0].half).addScaledVector(t[1].dir, b * t[1].half));
    return box;
  };
  for (const tier of ['black', 'yellow', 'red'] as const) {
    for (const chip of d.model.slice(-2)) for (const other of tierModel(d, tier)) {
      if (chip.pos !== other.pos) expect(bounds(chip).intersectsBox(bounds(other)), tier + ' ' + other.pos).toBe(false);
    }
  }
});
