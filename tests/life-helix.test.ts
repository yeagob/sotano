import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Intents, intentFromStats, type IntentHooks } from '../src/combat/intents';
import { BASE_STATS } from '../src/core/stats';
import { lifeHelixAngle, lifeHelixBasis, lifeHelixPoint, LifeHelixCooldown } from '../src/combat/life-helix';

const origin = new THREE.Vector3(.5, 3.5, .5);
const forward = new THREE.Vector3(0, 0, 1);
const basis = lifeHelixBasis(forward);
const offset = (t: number, z: number, strand: number) => lifeHelixPoint(origin, forward, basis, t, z, strand, new THREE.Vector3());

function setup(solid: IntentHooks['solid'] = () => false) {
  const scene = new THREE.Scene();
  const hits: { id: number; time: number; polarity: string }[] = [];
  let now = 0;
  let target = offset(.24, 2.4, 0);
  const intents = new Intents(scene, {
    solid, hitBlock: () => false, tier: () => 0, debrisAt: () => -1, hitDebris: () => {},
    enemyAt: (x, y, z, r) => Math.hypot(target.x-x, target.y-y, target.z-z) < r + .21 ? 19 : -1,
    enemyCenter: (_id, out) => out.copy(target),
    hitEnemy: (id, _vel, spec) => hits.push({ id, time: now, polarity: spec.polarity }),
    hit() {}, splash() {}, nearestBlock: () => null, nearestEnemy: () => null,
  });
  return { scene, intents, hits, setTarget: (p: THREE.Vector3) => { target = p; }, tick: (dt: number) => { now += dt; intents.update(dt); } };
}

describe('Hélice de vida', () => {
  it('starts on a shared origin, expands to 1.75 blocks, and maintains opposite phases at the same time and distance', () => {
    expect(offset(.2, 0, 0)).toEqual(origin);
    expect(offset(.2, 0, 1)).toEqual(origin);
    const a=offset(.2,3,0),b=offset(.2,3,1), axis=origin.clone().addScaledVector(forward,3);
    expect(a.distanceTo(axis)).toBeCloseTo(1.75);
    expect(a.distanceTo(b)).toBeCloseTo(3.5);
    expect(a.clone().lerp(b,.5).distanceTo(axis)).toBeCloseTo(0);
    expect(lifeHelixAngle(.2, 3 + 20, 0) - lifeHelixAngle(.2, 3, 0)).toBeCloseTo(-Math.PI * 2);
    expect(lifeHelixAngle(1.2, 3, 0) - lifeHelixAngle(.2, 3, 0)).toBeCloseTo(Math.PI * 2);
  });

  it('allows immediate first touch and shares a strict 100ms cooldown per target', () => {
    const gate = new LifeHelixCooldown();
    expect(gate.accept(1, 0)).toBe(true);
    expect(gate.accept(1, 0)).toBe(false);
    expect(gate.accept(2, 0)).toBe(true);
    expect(gate.accept(1, .099)).toBe(false);
    gate.prune(.1);
    expect(gate.accept(1, .1)).toBe(true);
    expect(gate.accept(1, .10001)).toBe(false);
  });

  it.each(['positive', 'negative'] as const)('uses the normal actor route and preserves %s polarity from either visible strand', polarity => {
    const { intents, scene, hits, tick, setTarget } = setup();
    intents.fireLifeHelix(intentFromStats(BASE_STATS, polarity), origin, forward, new THREE.Vector3(), .19);
    expect(intents.count).toBe(1);
    for(let i=1;i<=38;i++) {
      const t=i*.01;
      setTarget(offset(t, 2.4, 1));
      tick(.01);
    }
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.forEach(h => expect(h.polarity).toBe(polarity))).toBeUndefined();
    for(let i=1;i<hits.length;i++) expect(hits[i].time-hits[i-1].time).toBeGreaterThanOrEqual(.1-1e-8);
    expect(scene.children.find(n => n instanceof THREE.LineSegments)?.visible).toBe(true);
    intents.clear();
    expect(scene.children.find(n => n instanceof THREE.LineSegments)?.visible).toBe(false);
  });

  it('does not contact targets through a wall or fill the invisible cylinder', () => {
    const spec = intentFromStats(BASE_STATS, 'negative');
    for (const blocked of [true,false]) {
      const { intents, hits, tick, setTarget } = setup((_x,_y,z) => blocked && z===2);
      intents.fireLifeHelix(spec, origin, forward, new THREE.Vector3(), .2);
      for(let i=1;i<=38;i++) {
        const t=i*.01;
        setTarget(blocked ? offset(t,3,0) : origin.clone().addScaledVector(forward,3));
        tick(.01);
      }
      expect(hits).toHaveLength(0);
    }
  });
});
