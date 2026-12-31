import { describe, expect, it } from 'vitest';
import { aimAt, ASSIST_CONE, ASSIST_RANGE, ASSIST_SLOW, assistedDirection, lookEase, pickAim } from '../src/combat/aim-assist';
import { TOUCH_LOOK_SPEED } from '../src/input/bindings';

const eye = { x: 0, y: 1.6, z: 0 };
const toward = (yaw: number) => ({ x: Math.sin(yaw), y: 0, z: Math.cos(yaw) });
const box = (x: number, z: number) => ({ x, y: 1, z, hw: 0.4, h: 1.2 });
const open = () => true;

describe('aim assist', () => {
  it('leaves a shot already on the body where the player aims it', () => {
    const dir = toward(0.02), pick = pickAim(eye, dir, [box(0, 10)], open);
    expect(pick?.angle).toBe(0);
    expect(assistedDirection(eye, dir, pick)).toBe(dir);
  });

  it('turns a near miss into the body, by a few degrees at most', () => {
    const dir = toward(0.08), pick = pickAim(eye, dir, [box(0, 10)], open)!;
    expect(pick.angle).toBeGreaterThan(0);
    const out = assistedDirection(eye, dir, pick), k = 10 / out.z;
    expect(Math.hypot(out.x, out.y, out.z)).toBeCloseTo(1);
    expect(Math.abs(out.x * k)).toBeLessThan(0.4);
    expect(Math.acos(out.x * dir.x + out.y * dir.y + out.z * dir.z)).toBeLessThan(0.1);
  });

  it('ignores a body outside the cone, behind, out of range or behind a wall', () => {
    const forward = toward(0);
    expect(aimAt(eye, forward, box(2, 10))).toBeNull();
    expect(aimAt(eye, forward, box(0, -5))).toBeNull();
    expect(aimAt(eye, forward, box(0, ASSIST_RANGE + 2))).toBeNull();
    expect(pickAim(eye, forward, [box(0, 10)], () => false)).toBeNull();
  });

  it('prefers the body nearest the crosshair, then the closest one', () => {
    expect(pickAim(eye, toward(0), [box(0.8, 10), box(0, 14)], open)?.point.z).toBeGreaterThan(13);
    expect(pickAim(eye, toward(0), [box(0, 14), box(0, 8)], open)?.point.z).toBeLessThan(9);
  });

  it('slows a fine look over a body and never a fast turn', () => {
    const pick = pickAim(eye, toward(0), [box(0, 10)], open)!;
    expect(lookEase(null, 0.5)).toBe(1);
    expect(lookEase(pick, 0.5)).toBeCloseTo(1 - ASSIST_SLOW);
    expect(lookEase(pick, 20)).toBe(1);
    expect(lookEase({ ...pick, angle: ASSIST_CONE }, 0.5)).toBeCloseTo(1);
  });
});

it('half a turn on touch fits in one drag of the right side of a phone', () => {
  expect(Math.PI / TOUCH_LOOK_SPEED).toBeLessThan(844 * 0.58 * 0.7);
});
