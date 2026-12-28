import { describe, expect, it } from 'vitest';
import { TIER_FOUR_SECONDS, TIER_FOUR_STYLES, TierFourWelcome, tierFourStyles, type TierFourScene, type TierFourStyle } from '../src/game/tier-four';
import type { Pickup } from '../src/entities/pickups';
import type { MoteSpec } from '../src/render/particles';
import { ITEMS } from '../src/content/items';
import { encodeRunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { sampleSnapshot } from './helpers/run-snapshot';

const DT = 1 / 60;
const OF: Record<TierFourStyle, string> = { roots: 'irimi', breath: 'occamsrazor', wonder: 'forgiveness' };
const named = (id: string) => ITEMS.find(i => i.id === id)!;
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
    const p = lying(4, { item: named(OF[style]) }), { s, motes, cues } = scene([p]), w = new TierFourWelcome();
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

  it('follows the body of the practice', () => {
    const of = (id: string) => [...tierFourStyles(named(id))].sort();
    expect(of('walk-slow')).toEqual(['roots']);
    expect(of('shield')).toEqual(['roots']);
    expect(of('manthinketh')).toEqual(['breath']);
    expect(of('like-water')).toEqual(['wonder']);
    expect(of('taoteching')).toEqual(['breath', 'wonder']);
    expect(of('satori')).toEqual(['breath', 'roots', 'wonder']);
    expect(of('kundalini')).toEqual(['breath', 'roots', 'wonder']);
  });

  it('draws every one of its effects for a practice of several bodies', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const { s, cues } = scene([lying(4, { item: named('satori') })]);
      new TierFourWelcome().update(DT, s);
      seen.add(cues[0]);
    }
    expect([...seen].sort()).toEqual(['breath', 'roots', 'wonder']);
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
    const p = lying(4, { item: named('forgiveness') }), { s } = scene([p]), w = new TierFourWelcome();
    run(w, s, 0.8);
    expect(w.hands).toBeGreaterThan(0);
    p.taken = true;
    w.update(DT, s);
    expect([w.active, w.hands, w.fov]).toEqual([false, 0, 0]);
  });

  it('keeps the camera and the practice still with reduced motion', () => {
    const p = lying(4, { item: named('forgiveness') }), { s } = scene([p], { reducedMotion: true }), w = new TierFourWelcome();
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
