import { describe, expect, it } from 'vitest';
import { Mesh, Object3D } from 'three';
import { BOSS_BY_ID } from '../src/content/bosses';
import { PALETTE, pal, type PalToken } from '../src/content/palette';
import { prismaBosses2 } from '../src/content/prisma/bosses-2';
import { buildModel } from '../src/entities/enemies';
import { TX, type ModelPart } from '../src/enemies/types';
import { isEye } from '../src/render/face';

const lanes = ['grudge', 'old-rule', 'verdict', 'furnace', 'impostor', 'many-faces', 'shadow'];
const colors = new Set((Object.keys(PALETTE) as PalToken[]).map(pal));
const signature = ({ pos, size, name, joint, parent, rot, tilt }: ModelPart) => [pos, size, name, joint, parent, rot, tilt];
const draws = (group: Object3D) => {
  let triangles = 0, calls = 0;
  group.traverse(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const g = mesh.geometry;
    calls++;
    triangles += (g.index?.count ?? g.getAttribute('position').count) / 3;
  });
  return { calls, triangles };
};

describe('Prisma boss lane two', () => {
  it('covers exactly the seven reserved designs', () => {
    expect(Object.keys(prismaBosses2)).toEqual(lanes);
  });

  for (const id of lanes) {
    it(`${id} remains the same rig and has a bounded distinct crystalline surface`, () => {
      const base = BOSS_BY_ID.get(id)!, look = prismaBosses2[id]!;
      const authored = look.model.filter(p => p.name || p.joint || p.parent);
      for (const old of base.model.filter(p => (p.name || p.joint || p.parent) && (id !== 'impostor' || p.joint !== 'smile'))) {
        expect(authored.some(p => JSON.stringify(signature(p)) === JSON.stringify(signature(old)))).toBe(true);
      }
      expect(look.model).not.toEqual(base.model);
      expect(colors.has(look.tint)).toBe(true);
      if (id === 'impostor') {
        const mask = look.model.filter(p => p.joint === 'smile');
        expect(mask.length).toBe(8);
        expect(mask.every(p => p.pos[2] >= 3 * TX)).toBe(true);
        const middle = mask.find(p => p.pos[0] === 0 && p.color === pal('cold.body'))!;
        const corners = mask.filter(p => Math.abs(p.pos[0]) > 9 * TX);
        expect(corners).toHaveLength(2);
        expect(corners.every(p => p.pos[1] - middle.pos[1] > 4 * TX)).toBe(true);
        expect(corners[0]!.rot![2]).toBeLessThan(0);
        expect(corners[1]!.rot![2]).toBeGreaterThan(0);
      }
      const oldEyes = base.model.filter(isEye);
      const eyes = look.model.filter(isEye);
      if (id !== 'shadow') expect(eyes).toEqual(oldEyes);
      else {
        expect(eyes).toHaveLength(2);
        expect(eyes.every(p => p.joint === 'hood')).toBe(true);
        expect(look.model.find(p => p.name === 'tell')?.eye).toBe(false);
      }
      for (const p of look.model) {
        expect(colors.has(p.color)).toBe(true);
        expect([...p.pos, ...p.size, ...(p.rot ?? [])].every(Number.isFinite)).toBe(true);
        expect(p.size.every(v => v >= 0.39 * TX)).toBe(true);
        if (p.joint) expect(base.joints?.[p.joint]).toBeDefined();
        if (p.parent) expect(look.model.some(q => q.name === p.parent)).toBe(true);
      }
      const ordinary = buildModel(base, 'black', false, true, 7);
      const crystal = buildModel({ ...base, model: look.model }, 'black', false, true, 7);
      expect(draws(crystal.group).calls).toBeLessThanOrEqual(draws(ordinary.group).calls + 2);
      expect(draws(crystal.group).triangles).toBeLessThanOrEqual(650);
      const nodes = [...ordinary.parts.entries()].filter(([name]) => name !== 'tell' && name !== 'core');
      expect(nodes.map(([name, originals]) => [name, originals.length])).toEqual(
        nodes.map(([name]) => [name, crystal.parts.get(name)?.length]),
      );
      for (let frame = 0; frame < 180; frame++) {
        const input = {
          dt: 1 / 60, state: frame % 90 < 60 ? 'aim' : 'move', stage: Math.floor(frame / 60), move: 0,
          act: 0, pulse: frame % 90 < 60 ? 0.85 : 0, speed: 1.1, health: 0.7, flash: 0, allied: false,
        };
        ordinary.rig?.play(base.motion, input, null);
        crystal.rig?.play(base.motion, input, null);
        const initialJoints = ordinary.group.children.slice(0, Object.keys(base.joints ?? {}).length);
        initialJoints.forEach((pivot, index) => {
          expect(crystal.group.children[index]?.position.toArray()).toEqual(pivot.position.toArray());
          expect(crystal.group.children[index]?.quaternion.toArray()).toEqual(pivot.quaternion.toArray());
          expect(crystal.group.children[index]?.scale.toArray()).toEqual(pivot.scale.toArray());
        });
      }
    });
  }
});
