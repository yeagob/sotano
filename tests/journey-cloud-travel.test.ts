import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { DUNE_CREST_APEX, DuneStride } from '../src/physics/sand-travel';
import type { Body } from '../src/physics/voxel-collide';
import { cloudDuneFooting, cloudJourneyGliding } from '../src/sky/cloud-travel';
import { ExceptionKind } from '../src/sky/types';
import { buildSkyLayout } from '../src/sky/layout';
import { buildIndex } from '../src/sky/world/shape-index';
import { SkyWorld } from '../src/sky/world/sky-world';

const fixture = () => {
  const rand = new RunRandom(42), plans = buildSkyLayout(rand.fork.bind(rand));
  const w = new SkyWorld(plans.layout);
  const limit = plans.totality.strata[0].y0;
  return { w, limit, footing: cloudDuneFooting(w, limit, w.solid.bind(w)) };
};
const grounded = (x = 119.62, y = 31, z = 168.5): Body =>
  ({ x, y, z, hw: .3, h: 1.8, vx: 4.6, vy: 0, vz: 0, onGround: true });
const dt = 1 / 60, dx = 4.6 * dt;

describe('Journey on native Sky Cloud', () => {
  it('credits only real, moving cloud glides, never standing, sand or an ordinary walk', () => {
    expect(cloudJourneyGliding(true, true, 0.1, 0)).toBe(true);
    expect(cloudJourneyGliding(true, true, 0, 0)).toBe(false);
    expect(cloudJourneyGliding(false, true, 0.1, 0)).toBe(false);
    expect(cloudJourneyGliding(true, false, 0.1, 0)).toBe(false);
  });
  it('uses the real deck, but no network of air, mist, heartwood, new clouds or timed cages', () => {
    const { w, footing } = fixture();
    expect(w.base(120, 31, 168)).toBe(MAT.cloud);
    expect(footing.sand(120, 31, 168)).toBe(true);
    expect(footing.sand(120, 32, 168)).toBe(false); // air over the deck
    expect(footing.sand(128, 32, 128)).toBe(false); // heartwood inside the trunk
    w.set(120, 31, 168, MAT.mist);
    expect(footing.sand(120, 31, 168)).toBe(false);
    w.setTransient(120, 32, 168, MAT.cloud, 10, 4);
    expect(w.get(120, 32, 168)).toBe(MAT.cloud);
    expect(w.kindAt(w.idx(120, 32, 168))).toBe(ExceptionKind.Transient);
    expect(footing.dune(120, 32, 168)).toBe(false);
    w.expire(10);
    expect(w.get(120, 32, 168)).toBe(AIR);
    w.set(120, 31, 168, AIR);
    w.placing = true;
    try { w.set(120, 31, 168, MAT.cloud); } finally { w.placing = false; }
    expect(w.get(120, 31, 168)).toBe(MAT.cloud);
    expect(footing.sand(120, 31, 168)).toBe(false); // a rebuild isn't the original land
    expect(footing.sand(121, 31, 168)).toBe(true);
  });

  it('has a hard lower boundary at the start of Totality, even if an isolated cloud were authored there', () => {
    const { limit } = fixture();
    const w = new SkyWorld(buildIndex([{ k: 'box', x0: 120, x1: 120, y0: limit - 2, y1: limit + 1,
      z0: 168, z1: 168, m: MAT.cloud }]));
    const t = cloudDuneFooting(w, limit, w.solid.bind(w));
    expect(t.dune(120, limit - 2, 168)).toBe(true);
    for (let y = limit - 1; y <= limit + 1; y++) expect(t.dune(120, y, 168)).toBe(false);
  });

  it('climbs a solid bank and launches only over the shaved lower lee, never under a low ceiling', () => {
    const { w, footing } = fixture();
    for (let x = 113; x < 128; x++) {
      if (x >= 120 && x < 123) continue;
      for (let z = 167; z <= 169; z++) w.set(x, 31, z, AIR);
    }
    const crest = () => {
      const t = new DuneStride(), b = grounded();
      let stepped = false;
      for (let i = 0; i < 80; i++) {
        const move = t.move(b, dx, 0, dt, footing);
        if (!move) return { stepped, launch: false };
        if (move.kind === 'crest') return { stepped, launch: true };
        stepped ||= move.kind === 'step';
        Object.assign(b, { x: move.x, y: move.y, z: move.z });
      }
      return { stepped, launch: false };
    };
    expect(crest()).toEqual({ stepped: true, launch: true });
    expect(DUNE_CREST_APEX).toBeLessThan(.4);
    w.set(123, 34, 168, MAT.heartwood);
    expect(crest()).toEqual({ stepped: true, launch: false });
    w.set(123, 34, 168, AIR);
    for (let x = 123; x <= 124; x++)
      for (let z = 167; z <= 169; z++) w.set(x, 30, z, AIR);
    expect(crest()).toEqual({ stepped: true, launch: false });
  });
});
