import { describe, expect, it } from 'vitest';
import { TIER_FOUR_SECONDS, TIER_FOUR_STYLES, TierFourWelcome, type TierFourScene } from '../src/game/tier-four';
import type { Pickup } from '../src/entities/pickups';
import type { MoteSpec } from '../src/render/particles';
import { ITEMS } from '../src/content/items';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { sampleSnapshot } from './helpers/run-snapshot';

const DT = 1 / 60;
const lying = (quality: number, over: Partial<Pickup> = {}): Pickup => ({
  type: 'item', x: 5.5, y: 1, z: 0.5, taken: false, age: 1, item: ITEMS.find(i => i.quality === quality)!, ...over,
} as Pickup);

function scene(pickups: Pickup[], over: Partial<TierFourScene> = {}) {
  const motes: MoteSpec[] = [], cues: string[] = [];
  const s: TierFourScene = {
    pickups, eye: { x: 0.5, y: 2.2, z: 0.5 }, forward: { x: 1, y: 0, z: 0 }, solid: (_x, y) => y < 1,
    reducedMotion: false, light: false, mote: m => motes.push(m), cue: c => cues.push(c), ...over,
  };
  return { s, motes, cues };
}
const run = (w: TierFourWelcome, s: TierFourScene, seconds: number) => { for (let t = 0; t < seconds; t += DT) w.update(DT, s); };

describe('the Tier 4 welcome', () => {
  it.each(TIER_FOUR_STYLES)('%s plays once for a practice and leaves it as it was', style => {
    const p = lying(4), { s, motes, cues } = scene([p]), w = new TierFourWelcome();
    w.style = style;
    run(w, s, TIER_FOUR_SECONDS[style] * 4);
    expect(cues).toEqual([style]);
    expect(motes.length).toBeGreaterThan(20);
    expect(motes.length).toBeLessThan(500);
    expect(motes.every(m => [m.x, m.y, m.z, m.vx, m.vy, m.vz].every(Number.isFinite) && m.life > 0)).toBe(true);
    expect(w.active).toBe(false);
    expect(p.pose).toBeUndefined();
    expect([w.hands, w.fov]).toEqual([0, 0]);
    expect([p.x, p.y, p.z, p.taken]).toEqual([5.5, 1, 0.5, false]);
  });

  it('ignores every other tier and every other pickup', () => {
    const { s, cues } = scene([0, 1, 2, 3].map(q => lying(q)).concat(lying(4, { type: 'key' })));
    run(new TierFourWelcome(), s, 2);
    expect(cues).toEqual([]);
  });

  it('waits until the practice is seen', () => {
    const p = lying(4), w = new TierFourWelcome();
    const behind = scene([p], { forward: { x: -1, y: 0, z: 0 } });
    const walled = scene([p], { solid: (x, y) => y < 1 || x === 3 });
    const far = scene([p], { eye: { x: -20, y: 2.2, z: 0.5 } });
    for (const { s, cues } of [behind, walled, far]) { run(w, s, 1); expect(cues).toEqual([]); }
    const seen = scene([p]);
    run(w, seen.s, 1);
    expect(seen.cues).toHaveLength(1);
  });

  it('waits until a thrown practice has landed', () => {
    const p = lying(4, { flying: true }), { s, cues } = scene([p]), w = new TierFourWelcome();
    run(w, s, 1);
    expect(cues).toEqual([]);
    p.flying = false;
    run(w, s, 1);
    expect(cues).toHaveLength(1);
  });

  it('welcomes two practices one after the other', () => {
    const { s, cues } = scene([lying(4), lying(4, { z: 1.5 })]), w = new TierFourWelcome();
    run(w, s, 1);
    expect(cues).toHaveLength(1);
    run(w, s, 8);
    expect(cues).toHaveLength(2);
  });

  it('ends at once when the practice is taken', () => {
    const p = lying(4), { s } = scene([p]), w = new TierFourWelcome();
    w.style = 'wonder';
    run(w, s, 0.8);
    expect(w.hands).toBeGreaterThan(0);
    p.taken = true;
    w.update(DT, s);
    expect([w.active, w.hands, w.fov]).toEqual([false, 0, 0]);
  });

  it('keeps the camera and the practice still with reduced motion', () => {
    const p = lying(4), { s } = scene([p], { reducedMotion: true }), w = new TierFourWelcome();
    w.style = 'wonder';
    for (let t = 0; t < 2; t += DT) {
      w.update(DT, s);
      expect(w.fov).toBeCloseTo(0);
      expect(p.pose?.lift ?? 0).toBe(0);
      expect(p.pose?.turn ?? 0).toBe(0);
    }
  });

  it('is remembered by the run save', () => {
    const snap = sampleSnapshot();
    snap.things.pickups[0].hailed = true;
    expect(decodeRunSnapshot(encodeRunSnapshot(snap))).toEqual(snap);
  });
});
