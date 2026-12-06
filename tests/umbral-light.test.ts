// The room light's corners and the tutorial hologram's light (owner, 2026-12-06): two faces that meet at a seam take the
// same light on both sides of it, a cube in the open keeps the mesher's face shade, and the hologram's rim is brightest
// and falls off inward.

import { describe, expect, it } from 'vitest';
import { FACES } from '../src/world/mesher';
import { bentNormal, softShade, UMBRAL_AMBIENT, UMBRAL_BEND } from '../src/render/umbral-light-study';
import { HOLO_FACE, HOLO_RIM, holoLight, SCAN_DEPTH, SWEEP_PERIOD } from '../src/render/panel-holo';

type V = [number, number, number];
const bounds: [number, number, number, number] = [10, 20, 18, 30]; // x0, z0, x1, z1
const Y0 = 5, Y1 = 10;
const close = (a: V, b: V) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 6));

describe('room light corners', () => {
  it('softShade is the mesher’s baked shade on every cardinal face', () => {
    for (const f of FACES) expect(softShade(f.n as V)).toBeCloseTo(f.shade, 6);
  });

  it('two walls meeting at a corner bend to the same normal and shade on the seam', () => {
    const seam: V = [10, 7, 20]; // the x0 wall meets the z0 wall
    const west = bentNormal([1, 0, 0], seam, bounds, Y0, Y1);
    const north = bentNormal([0, 0, 1], seam, bounds, Y0, Y1);
    close(west, north);
    expect(softShade(west)).toBeCloseTo(softShade(north), 6);
  });

  it('a wall meeting the floor and the ceiling is continuous on both seams', () => {
    for (const y of [Y0, Y1]) {
      const p: V = [10, y, 25];
      const wall = bentNormal([1, 0, 0], p, bounds, Y0, Y1);
      const flat = bentNormal(y === Y0 ? [0, 1, 0] : [0, -1, 0], p, bounds, Y0, Y1);
      close(wall, flat);
    }
  });

  it('a face far from every room surface keeps its own normal (a cube in the open keeps its form)', () => {
    const middle: V = [14, Y0 + UMBRAL_BEND + 0.5, 25];
    for (const f of FACES) close(bentNormal(f.n as V, middle, bounds, Y0, Y1), f.n as V);
  });

  it('the room is darker than the first study (0.18) but not black', () => {
    expect(UMBRAL_AMBIENT).toBeLessThan(0.18);
    expect(UMBRAL_AMBIENT).toBeGreaterThan(0.1);
  });
});

describe('tutorial hologram light', () => {
  it('is brightest at the rim and falls off smoothly to the centre', () => {
    expect(holoLight(0)).toBeCloseTo(HOLO_FACE + HOLO_RIM, 6);
    let last = holoLight(0);
    for (let d = 10; d <= 240; d += 10) {
      const l = holoLight(d);
      expect(l).toBeLessThan(last);
      last = l;
    }
    expect(holoLight(240)).toBeGreaterThan(HOLO_FACE);
  });

  it('never washes the page out, and its motion is slow and shallow (no flash, art ledger: under 3 Hz)', () => {
    expect(HOLO_FACE + HOLO_RIM).toBeLessThanOrEqual(1);
    expect(SCAN_DEPTH).toBeLessThanOrEqual(0.08);
    expect(1 / SWEEP_PERIOD).toBeLessThan(3);
  });
});
