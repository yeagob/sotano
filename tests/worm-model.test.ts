// The great worm's drawn shape (src/render/worm-model.ts, issue #354, owner review of PR #412): the head reads apart from
// the body, its front is a great mouth with teeth all round the opening, the mouth the bombs enter is where it was, and
// no two faces of the body share a plane (the flicker the owner saw as clipping).

import { describe, expect, it } from 'vitest';
import { PALETTE, type PalToken } from '../src/content/palette';
import { WORM } from '../src/entities/sand-worm';
import { BODY, GAP, HEAD, JOINT, JOINT_INSET, LIP, MOUTH_HALF, PLATE_DRAWN, TEETH_PER_SIDE, mouthTeeth, plateScale } from '../src/render/worm-model';
import { SandWorm, type WormBody } from '../src/entities/sand-worm';

function lab(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = [lin(n >> 16 & 255), lin(n >> 8 & 255), lin(n & 255)];
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const dE = (a: PalToken, b: PalToken) => { const p = lab(PALETTE[a]), q = lab(PALETTE[b]); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

describe('the worm\'s look (#354, owner review)', () => {
  it('the head is a different colour from the body: other tokens, apart by ΔE ≥ 20 face for face, and clear of the reserved colours', () => {
    for (const f of ['top', 'flank', 'belly'] as const) {
      expect(HEAD[f]).not.toBe(BODY[f]);
      expect(dE(HEAD[f], BODY[f]), f).toBeGreaterThanOrEqual(20);
    }
    // gold is the light's and red is life's (sotano-art §1): the head is neither
    for (const f of ['top', 'flank', 'belly'] as const) {
      expect(dE(HEAD[f], 'light.gold'), `${f} vs gold`).toBeGreaterThanOrEqual(20);
      expect(dE(HEAD[f], 'life.heart'), `${f} vs life`).toBeGreaterThanOrEqual(20);
    }
  });

  it('its front is a great mouth: an opening most of the face, with sharp teeth set on all four sides, pointing in and out of the face', () => {
    expect(MOUTH_HALF / WORM.radius).toBeGreaterThan(0.75);
    const teeth = mouthTeeth();
    expect(teeth.length).toBe(4 * TEETH_PER_SIDE);
    const face = PLATE_DRAWN / 2;
    const side = (t: (typeof teeth)[number]) => t.y >= MOUTH_HALF - 1e-9 ? 'top' : t.y <= -MOUTH_HALF + 1e-9 ? 'bottom' : t.z >= MOUTH_HALF - 1e-9 ? 'left' : t.z <= -MOUTH_HALF + 1e-9 ? 'right' : 'none';
    const count = { top: 0, bottom: 0, left: 0, right: 0, none: 0 };
    for (const t of teeth) {
      count[side(t)]++;
      // the base on the lip's inner edge, the tooth pointing in toward the centre
      expect(Math.max(Math.abs(t.y), Math.abs(t.z))).toBeCloseTo(MOUTH_HALF, 9);
      expect(t.y * t.dy + t.z * t.dz).toBeLessThan(0);
      expect(Math.hypot(t.dx, t.dy, t.dz)).toBeCloseTo(1, 9);
      // its tip stands out of the face, so the teeth show from the front and from the head's top
      expect(t.x + t.dx * t.length).toBeGreaterThan(face + 0.5);
    }
    expect(count).toEqual({ top: TEETH_PER_SIDE, bottom: TEETH_PER_SIDE, left: TEETH_PER_SIDE, right: TEETH_PER_SIDE, none: 0 });
    // spread along each side, from end to end of the opening
    const tops = teeth.filter(t => side(t) === 'top').map(t => t.z);
    expect(Math.min(...tops)).toBeLessThan(-MOUTH_HALF * 0.7);
    expect(Math.max(...tops)).toBeGreaterThan(MOUTH_HALF * 0.7);
    expect(LIP.width).toBeGreaterThan(0);
  });

  it('no two faces share a plane: a plate is shorter than the spacing, and the joint between is inset on every side', () => {
    expect(PLATE_DRAWN + JOINT).toBe(WORM.segLen);
    expect(JOINT_INSET).toBeGreaterThan(0.1);
    expect(GAP).toBeGreaterThan(0);
  });

  it('plates that overlap while it rears share no flank, back or front: each is a little narrower than the one ahead, and the feet stay on it', () => {
    const plates = Array.from({ length: WORM.segments }, (_, k) => plateScale(k));
    expect(plates[0]).toEqual([1, 1, 1]);
    for (let k = 1; k < plates.length; k++) {
      expect((plates[k - 1][2] - plates[k][2]) * WORM.radius).toBeGreaterThanOrEqual(0.049);
      expect((plates[k - 1][1] - plates[k][1]) * WORM.radius).toBeGreaterThanOrEqual(0.014);
      expect((plates[k - 1][0] - plates[k][0]) * PLATE_DRAWN / 2).toBeGreaterThanOrEqual(0.014);
    }
    expect((1 - plates[WORM.segments - 1][1]) * WORM.radius).toBeLessThan(0.2);
  });

  it('the mouth the explosives enter is where it was: the head\'s front, 1.5 blocks either side of the face, inside a rim of 1', () => {
    expect(WORM.mouthDepth).toBe(1.5);
    expect(WORM.mouthInset).toBe(1);
    const worm = new SandWorm({ ground: () => 20, random: () => 0.3, crack: () => {} }, 0, 0);
    const body: WormBody = { x: 10, y: 20, z: -6, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
    for (let i = 0; i < 60 * 60 && worm.state !== 'cruise'; i++) worm.update(1 / 60, body, true);
    const s = worm.segments[0], mid = s.top - WORM.radius;
    const at = (u: number, w: number, dy: number) => worm.mouthAt(s.x + s.hx * u - s.hz * w, mid + dy, s.z + s.hz * u + s.hx * w);
    const face = WORM.plate / 2;
    expect(at(face, 0, 0)).toBe(true);
    expect(at(face + 1.49, 0, 0)).toBe(true);
    expect(at(face - 1.49, 0, 0)).toBe(true);
    expect(at(face + 1.6, 0, 0)).toBe(false);
    expect(at(face - 1.6, 0, 0)).toBe(false);
    expect(at(face, WORM.radius - 1.01, 0)).toBe(true);
    expect(at(face, WORM.radius - 0.9, 0)).toBe(false);
    expect(at(face, 0, WORM.radius - 1.01)).toBe(true);
    expect(at(face, 0, WORM.radius - 0.9)).toBe(false);
  });
});
