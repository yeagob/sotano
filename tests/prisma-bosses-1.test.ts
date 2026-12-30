import { describe, expect, it } from 'vitest';
import { BOSS_BY_ID } from '../src/content/bosses';
import { prismaBosses1 } from '../src/content/prisma/bosses-1';
import { PALETTE } from '../src/content/palette';
import { buildModel } from '../src/entities/enemies';
import type { ModelPart } from '../src/enemies/types';
import { isEye } from '../src/render/face';

const ids = ['resistance', 'inertia', 'insatiable', 'downpour', 'hoard', 'overwhelm', 'threshold-guardian'];
const palette = new Set(Object.values(PALETTE).map(value => Number.parseInt(value.slice(1), 16)));
const tags = (model: readonly ModelPart[]) => Array.from(new Set(model.flatMap(p => p.name ?? []))).sort();
const joints = (model: readonly ModelPart[]) => Array.from(new Set(model.flatMap(p => p.joint ?? []))).sort();
const eyes = (model: readonly ModelPart[]) => model.filter(isEye).length;

describe('Prisma J1 early bosses', () => {
  it('covers exactly the seven reserved boss IDs', () => {
    expect(Object.keys(prismaBosses1).sort()).toEqual([...ids].sort());
  });

  for (const id of ids) {
    it(`${id} retains complete anchors and bounded, non-emissive detail`, () => {
      const base = BOSS_BY_ID.get(id)!;
      const { model, tint } = prismaBosses1[id]!;
      expect(tags(model)).toEqual(tags(base.model));
      expect(joints(model)).toEqual(joints(base.model));
      expect(eyes(model)).toBe(eyes(base.model));
      const area = (m: readonly ModelPart[]) => m.filter(isEye).reduce((sum, p) => sum + p.size[0] * p.size[1], 0);
      expect(area(model)).toBeGreaterThan(area(base.model) * 1.8);

      expect(model.filter(p => p.glow).length).toBeLessThanOrEqual(base.model.filter(p => p.glow).length);
      expect(model.length).toBeLessThanOrEqual(id === 'resistance' ? 44 : base.model.length + 15);
      expect(palette.has(tint)).toBe(true);
      for (const p of model) {
        expect(p.size.every(n => Number.isFinite(n) && n > 0)).toBe(true);
        expect(p.pos.every(Number.isFinite)).toBe(true);
        expect(palette.has(p.color)).toBe(true);
        if (p.joint) expect(base.joints).toHaveProperty(p.joint);
        if (p.parent) expect(tags(model)).toContain(p.parent);
      }
    });

    it(`${id} builds both rigs and keeps their authored animation clock in sync`, () => {
      const base = BOSS_BY_ID.get(id)!;
      const before = buildModel(base, 'black', false, true, 1375);
      const after = buildModel({ ...base, model: prismaBosses1[id]!.model }, 'black', false, true, 1375);
      const states = ['move', 'windup', 'act', 'recover'];
      const amount = [0, .25, .5, .75, 1, .75, .5, .25, 0];
      expect(before.rig).toBeDefined();
      expect(after.rig).toBeDefined();
      const count = Object.keys(base.joints ?? {}).length;
      const transforms = (v: typeof before) => v.group.children.slice(0, count)
        .map(p => [...p.position.toArray(), ...p.rotation.toArray(), ...p.scale.toArray()]);
      for (let n = 0; n < 180; n++) {
        const input = {
          dt: 1 / 60, state: states[n % states.length]!, stage: n % 3, move: n % 4, act: n / 60,
          pulse: (n % 20) / 20, speed: n % 7, health: 1 + amount[Math.floor(n / 20)]!, flash: 0, allied: false,
        };
        before.rig!.play(base.motion, input, null);
        after.rig!.play(base.motion, input, null);
        expect(after.rig!.t).toBe(before.rig!.t);
        expect(transforms(after)).toEqual(transforms(before));
      }
    });
  }
});
