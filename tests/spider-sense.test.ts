import { describe, expect, it } from 'vitest';
import { SYNERGIES, SPIDER_SENSE } from '../src/content/synergies';
import { dodgeStep, impactTime, lateralSign, spiderSenseEdge, SPIDER_WINDOW, SpiderCooldown } from '../src/game/spider-sense';

const body = { x: 0, y: 1, z: 0, hw: .3, h: 1.6, vx: 0, vy: 0, vz: 0, onGround: true };
const shot = { x: 0, y: 2, z: 4, vx: 0, vy: 0, vz: -12, gravity: 0 };
const open = () => false;

describe('Spider Sense', () => {
  it('requires both the climbing miracle and grappling hook', () => {
    expect(SYNERGIES.find(s => s.id === SPIDER_SENSE)?.requires).toEqual(['wall-slide', 'lend-a-hand']);
  });
  it('predicts a body hit, not a near miss, high shot, departing shot, or a shot stopped by a wall', () => {
    expect(impactTime(shot, body, open)).toBeCloseTo((4 - .42) / 12);
    expect(impactTime({ ...shot, x: .43 }, body, open)).toBeUndefined();
    expect(impactTime({ ...shot, y: 3 }, body, open)).toBeUndefined();
    expect(impactTime({ ...shot, vz: 12 }, body, open)).toBeUndefined();
    expect(impactTime(shot, body, (_x, _y, z) => z === 2)).toBeUndefined();
  });
  it('takes the smallest clear dodge and does not go through a wall', () => {
    expect(dodgeStep(body, shot, 1, 0, open)).toEqual({ x: .55, y: 1, z: 0 });
    expect(dodgeStep({ ...body, x: .49 }, { ...shot, x: .49 }, 1, 0, x => x >= 1)).toBeUndefined();
  });
  it('steps one block up in either direction, never through low headroom or a taller wall', () => {
    const right = { ...body, x: .49 };
    const left = { ...body, x: 1.51 };
    const r = (x: number, y: number) => x === 1 && y === 1;
    const l = (x: number, y: number) => x === 0 && y === 1;
    expect(dodgeStep(right, { ...shot, x: .49 }, 1, 0, r)?.y).toBe(2);
    expect(dodgeStep(left, { ...shot, x: 1.51 }, -1, 0, l)?.y).toBe(2);
    expect(dodgeStep(right, { ...shot, x: .49 }, 1, 0, (x, y) => r(x,y) || (x === 0 && y === 3))).toBeUndefined();
    expect(dodgeStep(right, { ...shot, x: .49 }, 1, 0, (x, y) => x === 1 && (y === 1 || y === 2))).toBeUndefined();
  });
  it('keeps the approved real input window and neutral dead zone', () => {
    expect(SPIDER_WINDOW).toBe(1.25);
    expect([lateralSign(-1), lateralSign(.1), lateralSign(1)]).toEqual([-1, 0, 1]);
  });
  it('enforces three actual seconds of silent lockout after the offer ends', () => {
    const cooldown = new SpiderCooldown();
    expect(cooldown.ready(1500)).toBe(true);
    cooldown.start(1500);
    expect(cooldown.ready(4499)).toBe(false);
    expect(cooldown.ready(4500)).toBe(true);
  });
  it('shows left and right on the actual edge and maps directly behind to bottom', () => {
    expect(spiderSenseEdge(-1, 0, 0)).toEqual({ x: 0, y: 50 });
    expect(spiderSenseEdge(1, 0, 0)).toEqual({ x: 100, y: 50 });
    expect(spiderSenseEdge(0, 0, -1)).toEqual({ x: 50, y: 100 });
  });
});
