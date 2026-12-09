import { BASE_STATS } from '../src/core/stats';
import { Player } from '../src/entities/player';
import type { Input } from '../src/input/input';
import { branchGifts, holdsAllBranchPractices } from '../src/game/branch-gifts';
import { BRANCH_PRACTICES, branchPlans } from '../src/world/branches';
import { describe, expect, it } from 'vitest';
import { wallSlideSpeed, WALL_SLIDE_SPEED } from '../src/physics/wall-slide';

const body = { x: 0.7, y: 1.5, z: 0.5, vx: 0, vy: -12, vz: 0, hw: .3, h: 1.8, onGround: false };
const wall = (x: number, y: number, z: number) => x === 1 && y >= 1 && z === 0;

describe('wall slide', () => {
  it('slows a fall only while pushing into the wall', () => {
    expect(wallSlideSpeed(body, wall, 1, 0)).toBe(-WALL_SLIDE_SPEED);
    expect(wallSlideSpeed(body, wall, -1, 0)).toBe(body.vy);
    expect(wallSlideSpeed(body, wall, 0, 0)).toBe(body.vy);
  });
  it('does not stick to the ground, when rising, or after the wall ends', () => {
    expect(wallSlideSpeed({ ...body, onGround: true }, wall, 1, 0)).toBe(body.vy);
    expect(wallSlideSpeed({ ...body, vy: 5 }, wall, 1, 0)).toBe(5);
    expect(wallSlideSpeed({ ...body, z: 1.5 }, wall, 1, 0)).toBe(body.vy);
  });
});


describe('wall-slide branch reward', () => {
  it('adds one deterministic pickup on a supported start cell without replacing any of the six gifts or changing the unlock', () => {
    const plans = branchPlans(128, 128, 120);
    const normal = branchGifts(plans, id => BRANCH_PRACTICES.some(required => required === id));
    const extra = branchGifts(plans, id => id === 'wall-slide');
    expect(normal).toHaveLength(6);
    expect(extra).toEqual(branchGifts(branchPlans(128, 128, 120), id => id === 'wall-slide'));
    const [gift] = extra;
    expect(gift).toMatchObject({ branch: 5, item: 'wall-slide' });
    expect(plans[5].pieces[0].cells).toContainEqual([Math.floor(gift.x), gift.y - 1, Math.floor(gift.z)]);
    expect(holdsAllBranchPractices(id => id !== 'wall-slide')).toBe(true);
    expect(branchGifts(plans, () => false)).toEqual([]);
  });
});


it('the real player slows without refilling jumps, detaches on release, and still uses a separate wall jump', () => {
  const p = new Player();
  p.spawnAt(.6999, 3.5, .5);
  p.yaw = -Math.PI / 2;
  p.body.vy = -9;
  let press = false;
  const move = { x: 0, y: 1 };
  const input = { hit: (a: string) => press && a === 'jump', held: () => false, move, lookDX: 0, lookDY: 0, sensitivity: 0 } as unknown as Input;
  let jumps = 0;
  const hooks = { jump: (v: number) => { jumps++; return v; }, land: () => {}, bump: (v: number) => v };
  const wall = (x: number) => x === 1;
  const slide = { ...BASE_STATS, wallSlide: 1 };
  p.update(1 / 60, input, slide, wall, hooks);
  expect(p.body.vy).toBe(-WALL_SLIDE_SPEED);
  move.y = 0;
  p.update(1 / 60, input, slide, wall, hooks);
  expect(p.body.vy).toBeLessThan(-WALL_SLIDE_SPEED);
  move.y = 1; press = true;
  p.update(1 / 60, input, slide, wall, hooks);
  expect(jumps).toBe(0);
  p.update(1 / 60, input, { ...slide, airJumps: 1, wallJumps: 1 }, wall, hooks);
  expect(jumps).toBe(1);
  expect(p.body.vy).toBeGreaterThan(0);
});
