import { describe, expect, it } from 'vitest';
import { PALETTE, pal } from '../src/content/palette';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { prismaProjections3 } from '../src/content/prisma/projections-3';
import { TX, type ModelPart } from '../src/enemies/types';
import { Box3, BoxGeometry, Euler, Matrix4 } from 'three';
import { buildModel } from '../src/entities/enemies';
import { isEye } from '../src/render/face';
import { inspect } from './projection-light-check';

const ids = [
  'dread', 'not-yet', 'paralysis', 'tribunal', 'burnout', 'hall-of-mirrors', 'pretence',
  'shortcut', 'spark', 'cynicism', 'isolation', 'numbness', 'what-if',
];

function partMatrix(part: ModelPart, model: readonly ModelPart[]): Matrix4 {
  const local = new Matrix4().makeRotationFromEuler(new Euler(...(part.rot ?? [part.tilt ?? 0, 0, 0])));
  local.setPosition(...part.pos);
  const parent = part.parent && model.find(p => p.name === part.parent);
  return parent ? local.premultiply(partMatrix(parent, model)) : local;
}

function bounds(part: ModelPart, model: readonly ModelPart[]) {
  const g = new BoxGeometry(...part.size);
  g.computeBoundingBox();
  const result = g.boundingBox!.clone().applyMatrix4(partMatrix(part, model));
  g.dispose();
  return result;
}

describe('Prisma · projections lane three', () => {
  it('covers exactly the thirteen reserved projection IDs', () => {
    expect(Object.keys(prismaProjections3).sort()).toEqual([...ids].sort());
  });

  it.each(ids)('%s keeps its animated skeleton, eyes, telegraphs and palette', id => {
    const source = ENEMY_BY_ID.get(id)!;
    const treatment = prismaProjections3[id]!;
    expect(source.kind ?? 'projection').toBe('projection');
    expect(source.surface).toBe('01L');
    expect(treatment.model.length - source.model.length).toBeLessThanOrEqual(5);
    const seededPalette = new Set(Object.keys(PALETTE).map(key => pal(key as keyof typeof PALETTE)));
    expect(seededPalette.has(treatment.tint)).toBe(true);
    for (const [i, part] of treatment.model.entries()) {
      expect(seededPalette.has(part.color)).toBe(true);
      if (i < source.model.length) {
        const original = source.model[i]!;
        expect({ ...part, color: original.color }).toEqual(original);
        if (isEye(original) || original.glow || original.inlay) expect(part.color).toBe(original.color);
      }
      if (part.parent) expect(treatment.model.slice(0, i).some(p => p.name === part.parent)).toBe(true);
      if (part.joint) expect(source.joints?.[part.joint]).toBeDefined();
    }
  });

  it.each(ids)('%s keeps added cuts out of the visible eye sockets', id => {
    const source = ENEMY_BY_ID.get(id)!;
    const model = prismaProjections3[id]!.model;
    const additions = model.slice(source.model.length).map(p => bounds(p, model));
    for (const eye of source.model.filter(isEye)) {
      const area = bounds(eye, model);
      const forwardX = eye.size[0] < eye.size[2] - 1e-6;
      if (forwardX) area.max.x += TX / 2;
      else area.max.z += TX / 2;
      for (const cut of additions) expect(area.intersectsBox(cut)).toBe(false);
    }
  });

  it.each(ids)('%s seats its new cuts without coincident planes and builds every tier', id => {
    const source = ENEMY_BY_ID.get(id)!;
    const variant = { ...source, ...prismaProjections3[id]! };
    for (const tier of ['black', 'yellow', 'red'] as const) {
      const initial = inspect(source, tier);
      const result = inspect(variant, tier);
      expect(result.floor).toBeGreaterThanOrEqual(initial.floor - 0.01);
      const boundsBase = new Box3().setFromObject(buildModel(source, tier, false, true).group);
      const built = buildModel(variant, tier, false, true);
      const boundsNew = new Box3().setFromObject(built.group);
      const margin = 2 * TX;
      const limit = boundsBase.expandByScalar(margin);
      expect(limit.containsPoint(boundsNew.min), JSON.stringify(boundsNew.min)).toBe(true);
      expect(limit.containsPoint(boundsNew.max), JSON.stringify(boundsNew.max)).toBe(true);
      const retainedClashes = new Set(initial.clashes);
      const addedClashes = result.clashes.filter(pair => !retainedClashes.has(pair));
      expect(addedClashes, JSON.stringify({ tier, addedClashes })).toEqual([]);
      expect(result.loose.filter(i => !initial.loose.includes(i)), JSON.stringify(result.loose)).toEqual([]);
    }
  });
});
