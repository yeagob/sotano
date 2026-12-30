import { describe, expect, it } from 'vitest';
import { Vector3, Box3 } from 'three';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { prismaProjections1 } from '../src/content/prisma/projections-1';
import { buildModel } from '../src/entities/enemies';
import { TX, type ModelPart } from '../src/enemies/types';
import { isEye } from '../src/render/face';

const ids = ['distraction', 'autopilot', 'avoidance', 'craving', 'critic', 'doubt', 'impulse', 'panic',
  'procrastination', 'procrastination-b', 'procrastination-c', 'alarm', 'comparison', 'gloom'];

const slots = (parts: ModelPart[]) => parts.filter(p => p.name || p.parent || p.joint)
  .map(p => [p.name ?? '', p.parent ?? '', p.joint ?? ''].join(':'));
const sizeOf = (obj: Parameters<Box3['setFromObject']>[0]) => new Box3().setFromObject(obj).getSize(new Vector3());

describe('Prisma · projections lane 1', () => {
  it('covers exactly the fourteen owned IDs without changing their definitions', () => {
    expect(Object.keys(prismaProjections1)).toEqual(ids);
    for (const id of ids) {
      expect(ENEMY_BY_ID.get(id)?.kind ?? 'projection').toBe('projection');
      expect(prismaProjections1[id]!.model).not.toBe(ENEMY_BY_ID.get(id)?.model);
    }
  });

  it.each(ids)('%s keeps anchors, facial seats, silhouette and a small geometry budget', id => {
    const source = ENEMY_BY_ID.get(id)!;
    const trial = prismaProjections1[id]!;
    expect(Number.isInteger(trial.tint)).toBe(true);
    expect(trial.tint).toBeGreaterThan(0);
    expect(trial.model.length).toBeLessThanOrEqual(source.model.length + 18);
    const kept = slots(trial.model);
    for (const slot of slots(source.model)) {
      expect(kept).toContain(slot);
      kept.splice(kept.indexOf(slot), 1);
    }
    expect(trial.model.filter(isEye).length).toBeGreaterThanOrEqual(source.model.filter(isEye).length);
    expect(trial.model.filter(p => p.glow)).toHaveLength(source.model.filter(p => p.glow).length);
    for (const p of trial.model) {
      expect(p.size.every(n => Number.isFinite(n) && n > 0)).toBe(true);
      expect(p.pos.every(Number.isFinite)).toBe(true);
      if (p.joint) expect(source.joints?.[p.joint]).toBeDefined();
    }
    const before = buildModel(source, 'black', false, true, 73);
    const after = buildModel({ ...source, model: trial.model }, 'black', false, true, 73);
    expect(!!before.rig).toBe(!!after.rig);
    const a = sizeOf(before.group).toArray(), b = sizeOf(after.group).toArray();
    b.forEach((v, i) => {
      expect(v).toBeLessThanOrEqual(a[i]! + 3 * TX);
      expect(v).toBeGreaterThanOrEqual(a[i]! * .78);
    });
  });
});
