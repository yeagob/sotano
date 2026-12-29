import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Intents, flightReach, impactDamage, intentFromStats, resonanceScale, type IntentHooks } from '../src/combat/intents';
import { ringCount } from '../src/combat/resonance-view';
import { splashBurst } from '../src/combat/splash';
import { BASE_STATS } from '../src/core/stats';
import type { IntentSpec } from '../src/game/events';

const spec = (extra: Partial<IntentSpec> = {}): IntentSpec => ({ ...intentFromStats(BASE_STATS, 'positive'), resonance: 0.015, ...extra });

function range(wall = 6) {
  const hits: number[] = [], forces: (number | undefined)[] = [];
  const scene = new THREE.Scene();
  const hooks: IntentHooks = {
    solid: () => false, hitBlock: () => false, tier: () => 0, debrisAt: () => -1, hitDebris: () => {},
    enemyAt: x => (x >= wall ? 7 : -1),
    hitEnemy: (_id, _v, s) => { hits.push(s.damage); },
    splash: (_p, _c, _b, force) => { forces.push(force); }, hit: () => {}, nearestBlock: () => null, nearestEnemy: () => null,
  };
  const intents = new Intents(scene, hooks);
  const fire = (s: IntentSpec, z = 0) => intents.fire(s, new THREE.Vector3(0, 10, z), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
  const run = (seconds: number) => { for (let k = 0; k < Math.round(seconds * 100); k++) intents.update(0.01); };
  return { scene, intents, fire, run, hits, forces };
}

describe('Resonance: the intentions in flight feed each other', () => {
  it('adds its force once for every other intention in flight', () => {
    expect(impactDamage(spec(), 0, 0)).toBe(3.5);
    expect(impactDamage(spec(), 0, 1)).toBeCloseTo(3.5 * 1.015);
    expect(impactDamage(spec(), 0, 4)).toBeCloseTo(3.5 * 1.06);
    expect(impactDamage(spec({ resonance: 0.03 }), 0, 4)).toBeCloseTo(3.5 * 1.12);
    expect(impactDamage(spec({ resonance: undefined }), 0, 4)).toBe(3.5);
  });

  it('counts the ones still flying at the moment of the hit, also those fired later', () => {
    const r = range();
    r.fire(spec());
    r.run(0.2);
    r.fire(spec(), 1);
    r.fire(spec(), 2);
    r.run(1);
    expect(r.hits.map(d => +(d / 3.5).toFixed(6))).toEqual([1.03, 1.015, 1]);
  });

  it('multiplies the force that the distance gives', () => {
    const s = spec({ flightDamage: true });
    expect(impactDamage(s, flightReach(s), 2)).toBeCloseTo(3.5 * 2 * 1.03);
  });

  it('a hit reports how much stronger it became', () => {
    const r = range();
    r.fire(spec());
    r.fire(spec(), 1);
    r.run(1);
    expect(r.forces[0]).toBeCloseTo(1.015);
  });

  it('feeds the two beads of Helix of Life', () => {
    const r = range(1.5);
    r.intents.fireLifeHelix(spec(), new THREE.Vector3(0, 10, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.3);
    r.run(0.3);
    expect(r.hits.length).toBeGreaterThan(0);
    expect(Math.max(...r.hits)).toBeCloseTo(3.5 * 1.015);
  });

  it('draws rings and a thread only while another one flies', () => {
    const r = range(1e6);
    r.fire(spec());
    r.run(0.05);
    const before = r.scene.children.length;
    r.fire(spec(), 1);
    r.run(0.05);
    expect(r.scene.children.length).toBe(before + 2);
    const [rings, threads] = r.scene.children.slice(before) as THREE.InstancedMesh[];
    expect(rings.count).toBe(2);
    expect(threads.count).toBeGreaterThan(0);
    r.intents.clear();
    expect([rings.count, threads.count]).toEqual([0, 0]);
    r.intents.dispose();
    expect(r.scene.children).toEqual([]);
  });

  it('shows one ring per other intention up to three, and grows up to six', () => {
    expect([0, 1, 2, 3, 9].map(ringCount)).toEqual([0, 1, 2, 3, 3]);
    expect(resonanceScale(spec(), 1)).toBeCloseTo(1.1);
    expect(resonanceScale(spec(), 50)).toBeCloseTo(1.6);
    expect(resonanceScale(spec({ resonance: undefined }), 6)).toBe(1);
  });

  it('a stronger hit throws a bigger burst, and an ordinary one stays as it was', () => {
    const calls: number[][] = [];
    const particles = { burst: (_x: number, _y: number, _z: number, _c: number, ...rest: [number, number?, number?]) => { calls.push(rest as number[]); return 0; } };
    splashBurst(particles, new THREE.Vector3(), 0, true);
    splashBurst(particles, new THREE.Vector3(), 0, true, 2);
    expect(calls[0]).toEqual([10, 3, 0.06]);
    expect(calls[1][0]).toBe(20);
    expect(calls[1][2]).toBeGreaterThan(0.06);
  });
});
