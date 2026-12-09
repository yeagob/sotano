import { branchGifts, holdsAllBranchPractices, wallSlideGift } from '../src/game/branch-gifts';
import { branchPlans } from '../src/world/branches';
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
    const normal = branchGifts(plans, () => true);
    const extra = wallSlideGift(plans, () => true);
    expect(normal).toHaveLength(6);
    expect(extra).toEqual(wallSlideGift(branchPlans(128, 128, 120), () => true));
    const [gift] = extra;
    expect(gift).toMatchObject({ branch: 5, item: 'wall-slide' });
    expect(plans[5].pieces[0].cells).toContainEqual([Math.floor(gift.x), gift.y - 1, Math.floor(gift.z)]);
    expect(holdsAllBranchPractices(id => id !== 'wall-slide')).toBe(true);
    expect(wallSlideGift(plans, () => false)).toEqual([]);
  });
});
