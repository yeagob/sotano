import { describe, expect, it } from 'vitest';
import { GEN_VERSION } from '../src/core/seed';
import { RunRandom } from '../src/core/rng';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { meshOuterSightline } from '../src/world/outer-sightline-mesh';
import { approachAxis, exteriorApproach, landmarkInFront, nearSightlineBlocked, outerSightline, outerSightlineReveal, sightlineFloor } from '../src/world/outer-sightlines';

const zones = ['ice', 'mountain', 'desert', 'port'] as const;
function terrain(seed: number, version: number = GEN_VERSION) {
  const run = new RunRandom(seed, version);
  return new Mountains(run.fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1,
    SURFACE_Y, WORLD_SIZE, outerLandmarkFactoryForRun(run), version);
}

describe('outer landmark sightlines', () => {
  it('only reveals places within a true horizontal 500 blocks from their authored approach', () => {
    expect(outerSightlineReveal(575)).toBe(0);
    expect(outerSightlineReveal(500)).toBe(0);
    expect(outerSightlineReveal(499)).toBeGreaterThan(0);
    expect(outerSightlineReveal(450)).toBeGreaterThan(0.65);
    expect(outerSightlineReveal(420)).toBeGreaterThan(0.99);
  });

  it('puts a cue ahead on each exact compass axis and then bends toward the untouched entrance', () => {
    for (const seed of [42, 127399, 0x726f6f74]) {
      const t = terrain(seed);
      for (const kind of zones) {
        const a = approachAxis(t, kind), r = outerSightline(t, kind)!;
        const axis = (p: { x: number; z: number }) => (p.x - t.cx - 0.5) * a.x + (p.z - t.cz - 0.5) * a.z;
        const sidestep = (p: { x: number; z: number }) => (p.x - t.cx - 0.5) * a.z - (p.z - t.cz - 0.5) * a.x;
        const first = r.markers[0]!, last = r.markers.at(-1)!;
        expect(exteriorApproach(1000 * a.x, 1000 * a.z, t)).toBe(kind);
        expect(sidestep(first)).toBe(0);
        const decision = axis(r.entrance) - Math.sqrt(450 ** 2 - sidestep(r.entrance) ** 2);
        expect(axis(first) - decision).toBeGreaterThan(25);
        expect(axis(first) - decision).toBeLessThan(140);
        expect(axis(last)).toBeLessThan(axis(r.entrance));
        expect(Math.abs(sidestep(last) - sidestep(r.entrance))).toBeLessThan(Math.max(2, Math.abs(sidestep(r.entrance))));
        if (kind === 'port') expect(r.arrival.x).toBe(t.biomes.outerLandmarks!.port!.structure.x1 + 0.5);
      }
    }
  });

  it('follows the authored east shore and west mountain of a kept G52 world', () => {
    const t = terrain(42, 52);
    expect(exteriorApproach(1000, 0, t)).toBe('port');
    expect(exteriorApproach(-1000, 0, t)).toBe('mountain');
    expect(approachAxis(t, 'port')).toEqual({ x: 1, z: 0 });
    expect(approachAxis(t, 'mountain')).toEqual({ x: -1, z: 0 });
    expect(outerSightline(t, 'port')!.entrance.x).toBeGreaterThan(t.cx);
    expect(outerSightline(t, 'mountain')!.entrance.x).toBeLessThan(t.cx);
  });

  it('clips behind actual hills and regards heavily off-axis subjects as needing a cue', () => {
    const eye = { x: 0, y: 1.65, z: 0 }, lookingNorth = 0;
    expect(sightlineFloor(eye, { x: 0, z: -140 }, () => 0)).toBeLessThan(1.65);
    expect(sightlineFloor(eye, { x: 0, z: -140 }, (x, z) => z > -76 && z < -65 && x === 0 ? 22 : 0)).toBeGreaterThan(35);
    expect(landmarkInFront(eye, { x: 0, y: 5, z: -120 }, lookingNorth)).toBe(true);
    expect(nearSightlineBlocked(eye, { x: 0, y: 8, z: -120 }, (x, y, z) => x === 0 && y <= 5 && z === -28)).toBe(true);
    expect(landmarkInFront(eye, { x: 160, y: 5, z: -120 }, lookingNorth)).toBe(false);
  });

  it('caps the additional geometry and uses the actual seeded structures, not generic buildings', () => {
    const t = terrain(42);
    for (const kind of zones) {
      const m = meshOuterSightline(t, kind)!;
      expect(m.positions.length).toBeGreaterThan(100);
      expect(m.ground.length).toBe(m.positions.length / 3);
      expect(m.ground.every(h => Number.isFinite(h) && h >= SURFACE_Y + 1)).toBe(true);
      if (kind === 'mountain') {
        const patch = m.summit!;
        expect(patch.length).toBe(33 * 33 * 3);
        for (let i = 0; i < patch.length; i += 3) {
          expect(patch[i + 1]).toBeCloseTo(SURFACE_Y + 1 + t.heightOf(patch[i]!, patch[i + 2]!) - 0.06, 4);
        }
      } else expect(m.summit).toBeUndefined();
      expect(m.indices.length / 3).toBeLessThan(17_000);
      const s = t.biomes.outerLandmarks![kind]!.structure;
      for (let i = 0; i < m.positions.length; i += 3) {
        expect(m.positions[i]!).toBeGreaterThanOrEqual(s.x0 - 4);
        expect(m.positions[i]!).toBeLessThanOrEqual(s.x1 + 4);
        expect(m.positions[i + 2]!).toBeGreaterThanOrEqual(s.z0 - 4);
        expect(m.positions[i + 2]!).toBeLessThanOrEqual(s.z1 + 4);
      }
    }
  });
});
