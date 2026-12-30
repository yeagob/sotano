import { Euler, Matrix4, Vector3 } from 'three';
import { OBB } from 'three/addons/math/OBB.js';
import { describe, expect, it } from 'vitest';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { prismaProjections2 } from '../src/content/prisma/projections-2';
import { tierModel, TIERS } from '../src/enemies/tiers';
import { TX, type ModelPart } from '../src/enemies/types';
import { buildModel } from '../src/entities/enemies';
import { isEye } from '../src/render/face';
import { drawn } from './helpers/light-model';
import { inspect } from './projection-light-check';

const ids = [
  'margin', 'perfectionism', 'resentment', 'rumination', 'scarcity', 'second-guessing', 'undertow',
  'noise', 'backlog', 'dogma', 'reactivity', 'shoulds', 'sulk',
];

const obb = (part: ModelPart, margin = 0) => {
  const size = new Vector3(...part.size).multiplyScalar(0.5).addScalar(margin * TX);
  const local = new Matrix4().makeRotationFromEuler(new Euler(...(part.rot ?? [part.tilt ?? 0, 0, 0])))
    .setPosition(...part.pos);
  return new OBB(new Vector3(), size).applyMatrix4(local);
};

it('covers exactly the thirteen allotted projection IDs', () => {
  expect(Object.keys(prismaProjections2)).toEqual(ids);
});

describe.each(ids)('%s Prisma', id => {
  const base = ENEMY_BY_ID.get(id)!;
  const { model } = prismaProjections2[id]!;
  const variant = { ...base, model };
  const cuts = model.slice(base.model.length);
  const eyes = base.model.filter(isEye);

  it('only recolours original non-emitting material without changing the model or expression rig', () => {
    expect(base.surface).toBe('01L');
    expect(model.slice(0, base.model.length).map(({ color, ...part }) => part))
      .toEqual(base.model.map(({ color, ...part }) => part));
    expect(model.filter(p => p.glow || p.inlay)).toEqual(base.model.filter(p => p.glow || p.inlay));
    expect(model.some((p, index) => index < base.model.length && p.color !== base.model[index]!.color)).toBe(true);
    expect(model.filter(isEye)).toEqual(eyes);
    expect(eyes.length).toBeGreaterThan(0);
  });

  it('does not intersect an eye even beyond the animated gaze envelope', () => {
    for (const cut of cuts) for (const eye of eyes) {
      expect(obb(cut).intersectsOBB(obb(eye, 0.8))).toBe(false);
    }
  });

  it.each(TIERS)('respects %s tier batches, seating and floor clearance', tier => {
    const original = drawn(buildModel(base, tier, false, true));
    const prisma = drawn(buildModel(variant, tier, false, true));
    const before = inspect(base, tier), after = inspect(variant, tier);
    expect(tierModel(variant, tier).filter(p => p.name === 'tier')).toEqual(tierModel(base, tier).filter(p => p.name === 'tier'));
    expect(prisma.calls).toBe(original.calls);
    expect(prisma.triangles).toBeLessThanOrEqual(original.triangles + cuts.length * 12);
    expect(cuts.length).toBeLessThanOrEqual(3);
    expect(after.clashes).toEqual(before.clashes);
    expect(after.loose).toEqual(before.loose);
    expect(after.floor).toBeCloseTo(before.floor);
  });
});
