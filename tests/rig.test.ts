import { describe, expect, it } from 'vitest';
import { Mesh, Object3D } from 'three';
import { buildModel } from '../src/entities/enemies';
import { TX, type EnemyDef, type ModelPart } from '../src/enemies/types';
import { tierModel } from '../src/enemies/tiers';
import { MoteBudget, MOTES_PER_SECOND, Rig, type RigInput } from '../src/render/rig';
import type { MoteSpec } from '../src/render/particles';
import oldRule from '../src/content/bosses/old-rule';
import { pal } from '../src/content/palette';

const still: RigInput = { dt: 1 / 60, state: '', stage: 0, move: -1, act: 0, pulse: 0, speed: 0, health: 1, flash: 0, allied: false };
const wood = pal('mat.crate.hi');
const arm: ModelPart[] = [
  { size: [8 * TX, 8 * TX, 8 * TX], pos: [0, 4 * TX, 0], color: wood, name: 'body' },
  { size: [2 * TX, 8 * TX, 2 * TX], pos: [6 * TX, 8 * TX, 0], color: wood, joint: 'arm' },
  { size: [4 * TX, 2 * TX, 2 * TX], pos: [6 * TX, 13 * TX, 0], color: wood, joint: 'arm' },
];
const def: EnemyDef = { ...oldRule, model: arm, joints: { arm: [6 * TX, 4 * TX, 0] }, motion: r => r.turn('arm', 0.5) };
const meshes = (o: Object3D) => { const list: Mesh[] = []; o.traverse(x => { if (x instanceof Mesh) list.push(x); }); return list; };

const swinging = (g: Object3D) => meshes(g).find(m => m.parent !== g)!;

describe('the 01L rig', () => {
  it('draws each joint once and keeps the authored rest pose', () => {
    const view = buildModel(def, 'black', false, true);
    expect(meshes(view.group)).toHaveLength(2);
    view.group.updateMatrixWorld(true);
    const joint = swinging(view.group);
    joint.geometry.computeBoundingBox();
    const box = joint.geometry.boundingBox!.clone().applyMatrix4(joint.matrixWorld);
    expect(box.min.y / TX).toBeCloseTo(4, 4);
    expect(box.max.y / TX).toBeCloseTo(14, 4);
  });

  it('starts every frame from rest', () => {
    const view = buildModel(def, 'black', false, true);
    view.rig!.play(r => { r.turn('arm', 1); r.shift('arm', 0, 3, 0); }, still, null);
    view.rig!.play(() => {}, still, null);
    const pivot = swinging(view.group).parent!;
    expect([pivot.rotation.x, pivot.position.y / TX]).toEqual([0, 4]);
  });

  it('seats the tier thorns on a moving crown', () => {
    expect(tierModel(def, 'yellow').filter(p => p.name === 'tier').every(p => p.joint === undefined)).toBe(true);
    const crowned = { ...def, model: arm.map(p => ({ ...p, pos: [0, p.pos[1], 0] as [number, number, number] })) };
    expect(tierModel(crowned, 'yellow').filter(p => p.name === 'tier').every(p => p.joint === 'arm')).toBe(true);
  });

  it('caps the motes of one being and of the whole room', () => {
    const count = (boss: boolean) => {
      const rig = new Rig(new Object3D(), new Map(), 0, boss), out: MoteSpec[] = [];
      for (let i = 0; i < 600; i++) rig.play(r => r.mote(null, [0, 0, 0], { color: wood, size: 1, life: 9 }), still, m => out.push(m));
      expect(out.every(m => m.life <= 1.4)).toBe(true);
      return out.length / 10;
    };
    expect(count(false)).toBeLessThanOrEqual(5.5);
    expect(count(true)).toBeLessThanOrEqual(15);
    const room = new MoteBudget();
    let taken = 0;
    for (let i = 0; i < 600; i++) { room.refill(1 / 60); for (let k = 0; k < 20; k++) if (room.take()) taken++; }
    expect(taken / 10).toBeLessThanOrEqual(MOTES_PER_SECOND * 1.06);
  });
});
