import { expect, it } from 'vitest';
import { BASE_STATS } from '../src/core/stats';
import { Player } from '../src/entities/player';
import type { Input } from '../src/input/input';
import { boxHits } from '../src/physics/voxel-collide';
import { branchGifts, holdsAllBranchPractices } from '../src/game/branch-gifts';
import { walkRoute } from './helpers/walker';
import { BRANCH_PRACTICES, branchPlans } from '../src/world/branches';

const block = (x: number, y: number, z: number) => x === 2 && y === 1 && z === 0;
const ceiling = (x: number, y: number, z: number) => block(x, y, z) || (x === 2 && y === 3 && z === 0);

function rig(ledgeGrab = 1, solid = block, x = 1.64) {
  const p = new Player();
  p.spawnAt(x, 0.3, 0.5);
  p.yaw = -Math.PI / 2;
  p.body.vy = -2;
  const stats = { ...BASE_STATS, ledgeGrab };
  const hooks = { jump: (v: number) => v, land: () => {}, bump: (v: number) => v };
  const step = (f = 0, frames = 1) => {
    const input = { hit: () => false, held: () => false, move: { x: 0, y: f }, lookDX: 0, lookDY: 0, sensitivity: 0 } as unknown as Input;
    for (let i = 0; i < frames; i++) p.update(1 / 60, input, stats, solid, hooks);
  };
  return { p, step };
}

it('hangs when falling beside a clear edge and climbs onto it with forward input', () => {
  const { p, step } = rig();
  step(0, 10);
  expect(p.body.y).toBeCloseTo(0.202);
  expect(p.body.vy).toBe(0);
  expect(p.body.onGround).toBe(false);
  step(1);
  expect(p.body).toMatchObject({ x: 2.5, y: 2, z: 0.5, onGround: true });
  expect(boxHits(block, p.body.x, p.body.y, p.body.z, p.body.hw, p.body.h)).toBe(false);
});

it('drops on back without immediately recatching the edge', () => {
  const { p, step } = rig();
  step();
  step(-1);
  step(0, 12);
  expect(p.body.y).toBeLessThan(0.1);
  expect(p.body.vy).toBeLessThan(0);
});

it('does not catch without the practice, from too far or where a ceiling blocks the climb', () => {
  for (const { p, step } of [rig(0), rig(1, block, 1.2), rig(1, ceiling)]) {
    step(0, 8);
    expect(p.body.y).toBeLessThan(0.2);
  }
});

it('is the beams\' branch\'s gift, at its ball\'s centre, and one of the six the moment needs (owner\'s decision on #891)', () => {
  const plans = branchPlans(70, 70, 150);
  const gift = branchGifts(plans, id => id === 'ledge-grab');
  expect(gift).toHaveLength(1);
  const beams = plans.find(b => b.mechanic === 'beams')!;
  expect(gift[0]).toEqual({ branch: beams.index, item: 'ledge-grab', x: beams.ball[0] + 0.5, y: beams.ball[1], z: beams.ball[2] + 0.5 });
  expect(BRANCH_PRACTICES).toContain('ledge-grab');
  expect(holdsAllBranchPractices(id => BRANCH_PRACTICES.includes(id))).toBe(true);
  expect(holdsAllBranchPractices(id => id !== 'ledge-grab' && BRANCH_PRACTICES.includes(id))).toBe(false);
});


it('does not drop at once when walking away was held before the grab', () => {
  const { p, step } = rig();
  step(-1, 5);
  expect(p.body.vy).toBe(0);
  step();
  step(-1, 5);
  expect(p.body.vy).toBeLessThan(0);
});


it('makes a real ground jump that would otherwise fall short reach its ledge', () => {
  const solid = (x: number, y: number, z: number) => y === -1 || block(x, y, z);
  const from = { x: 0.6, y: 0, z: 0.5 }, route = [{ x: 2.5, y: 2, z: 0.5 }];
  expect(walkRoute(solid, from, route).ok).toBe(false);
  expect(walkRoute(solid, from, route, { ...BASE_STATS, ledgeGrab: 1 }).ok).toBe(true);
});
