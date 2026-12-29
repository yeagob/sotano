import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BASE_RADIUS, FLIGHT_GROWTH_END, FLIGHT_GROWTH_START, GROWN_RADIUS_MAX, Intents, distanceFactor, flightDamage, flightReach, intentFromStats, visualScale, type IntentHooks } from '../src/combat/intents';
import { BASE_STATS, computeStats } from '../src/core/stats';
import type { IntentSpec } from '../src/game/events';
import selfDistancing from '../src/content/items/self-distancing';
import { keepablePractices } from '../src/content/presences/echo';
import { copyMods } from '../src/items/types';

/** The drawn scale of an instanced mesh's instance: makeScale puts it on the diagonal. */
function drawnScale(mesh: THREE.Object3D | undefined, i: number): number {
  const m = new THREE.Matrix4();
  (mesh as THREE.InstancedMesh).getMatrixAt(i, m);
  return m.elements[0];
}

/** The shell, core and halo meshes of an Intents system. The constructor adds the core first, then the shell, then the halo. */
function meshesOf(scene: THREE.Scene) {
  const [core, shell, halo] = scene.children;
  return { shell, core, halo };
}

/** Fires one held intention straight ahead, with no walls and no projections, and returns what it drew and collided with. */
function flyStraight(seconds: number, spec: IntentSpec) {
  const scene = new THREE.Scene();
  const radii: number[] = [];
  const hooks: IntentHooks = {
    solid: () => false, hitBlock: () => false, tier: () => 0, debrisAt: () => -1, hitDebris: () => {},
    enemyAt: (_x, _y, _z, r) => { radii.push(r); return -1; },
    hitEnemy: () => {}, splash: () => {}, hit: () => {}, nearestBlock: () => null, nearestEnemy: () => null,
  };
  const intents = new Intents(scene, hooks);
  intents.fire(spec, new THREE.Vector3(0, 10, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
  intents.update(0); // the first frame: drawn at launch
  const atLaunch = drawnScale(meshesOf(scene).shell, 0);
  const steps = Math.round(seconds / 0.001);
  for (let k = 0; k < steps; k++) intents.update(0.001);
  return { scene, radii, atLaunch, atEnd: drawnScale(meshesOf(scene).shell, 0), intents };
}

function shootAt(distance: number, size = 1): number {
  const stats = computeStats([...copyMods(selfDistancing, 0).map(s => ({ ...s, source: 'self-distancing' })), { stat: 'size', layer: 'mul', value: size, source: 'test' }]);
  const spec = intentFromStats(stats, 'positive');
  let damage = -1;
  const hooks: IntentHooks = {
    solid: () => false, hitBlock: () => false, tier: () => 0, debrisAt: () => -1, hitDebris: () => {},
    enemyAt: x => (x >= distance ? 7 : -1),
    hitEnemy: (_id, _v, s: IntentSpec) => { damage = s.damage; },
    splash: () => {}, hit: () => {}, nearestBlock: () => null, nearestEnemy: () => null,
  };
  const intents = new Intents(new THREE.Scene(), hooks);
  intents.fire(spec, new THREE.Vector3(0, 10, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
  for (let k = 0; k < 2000 && damage < 0; k++) intents.update(1 / 1000);
  return damage;
}

describe('Self-Distancing, the panda gift (#357)', () => {
  it('the distance factor is ×0.5 at 0, ×1 at half the flight, ×2 at its end, linear between, and capped', () => {
    expect(distanceFactor(0, 8)).toBe(0.5);
    expect(distanceFactor(2, 8)).toBeCloseTo(0.75);
    expect(distanceFactor(4, 8)).toBe(1);
    expect(distanceFactor(6, 8)).toBeCloseTo(1.5);
    expect(distanceFactor(8, 8)).toBe(2);
    expect(distanceFactor(20, 8)).toBe(2);
  });

  it('the maximum flight is the straight flight of the intention: speed times its straight seconds', () => {
    const spec = intentFromStats(BASE_STATS, 'positive');
    expect(flightReach(spec)).toBeCloseTo(16 * 0.5);
  });

  it('final damage = base × distance factor × size', () => {
    const spec = { ...intentFromStats(BASE_STATS, 'positive'), radius: BASE_RADIUS * 2 };
    const reach = flightReach(spec);
    expect(flightDamage(spec, reach)).toBeCloseTo(BASE_STATS.damage * 2 * 2);
    expect(flightDamage(spec, 0)).toBeCloseTo(BASE_STATS.damage * 0.5 * 2);
    expect(flightDamage(spec, reach / 2)).toBeCloseTo(BASE_STATS.damage * 2);
  });

  it('the stat marks the intention; without the practice nothing changes', () => {
    expect(intentFromStats(BASE_STATS, 'positive').flightDamage).toBeUndefined();
    const held = computeStats(copyMods(selfDistancing, 0).map(s => ({ ...s, source: 'self-distancing' })));
    expect(intentFromStats(held, 'positive').flightDamage).toBe(true);
  });

  it('in flight, the hit carries the damage of the distance flown, and of the size', () => {
    const base = BASE_STATS.damage, reach = flightReach(intentFromStats(BASE_STATS, 'positive'));
    expect(shootAt(0.05)).toBeCloseTo(base * 0.5, 1);
    expect(shootAt(reach / 2)).toBeCloseTo(base, 1);
    expect(shootAt(reach)).toBeCloseTo(base * 2, 1);
    expect(shootAt(reach, 2)).toBeCloseTo(base * 4, 1);
  });
});

describe('Self-Distancing, tier and visual growth (#472)', () => {
  const held = () => intentFromStats(computeStats(copyMods(selfDistancing, 0).map(s => ({ ...s, source: 'self-distancing' }))), 'positive');

  it('is a Tier III practice at least: it is never kept by a death, which takes tiers one and two', () => {
    expect(selfDistancing.quality).toBeGreaterThanOrEqual(3);
    expect(keepablePractices([selfDistancing])).toEqual([]);
  });

  it('the visual scale is a straight line: from its start at launch to its end at the end of the straight flight, held beyond', () => {
    const spec = held();
    const reach = flightReach(spec);
    expect(visualScale(spec, 0)).toBe(FLIGHT_GROWTH_START);
    expect(visualScale(spec, reach / 2)).toBeCloseTo((FLIGHT_GROWTH_START + FLIGHT_GROWTH_END) / 2, 10);
    expect(visualScale(spec, reach)).toBe(FLIGHT_GROWTH_END);
    expect(visualScale(spec, reach * 3)).toBe(FLIGHT_GROWTH_END);
  });

  it('an intention without the practice is drawn at its normal size at every distance', () => {
    const plain = intentFromStats(BASE_STATS, 'positive');
    expect(visualScale(plain, 0)).toBe(1);
    expect(visualScale(plain, flightReach(plain) * 2)).toBe(1);
  });

  it('the drawn shell at launch and at mid-flight is on the same line the scale draws', () => {
    const spec = held();
    const reach = flightReach(spec);
    // 0.25 s at speed 16 flies 4 blocks, half the 8-block straight flight
    const mid = flyStraight(reach / 2 / 16, spec);
    expect(mid.atLaunch).toBeCloseTo(BASE_RADIUS * FLIGHT_GROWTH_START, 6);
    expect(mid.atEnd).toBeCloseTo(BASE_RADIUS * (FLIGHT_GROWTH_START + FLIGHT_GROWTH_END) / 2, 6);
  });

  it('the drawn shell and core grow together, and the halo stays around them', () => {
    const spec = held();
    const f = flyStraight(0.6, spec);
    expect(f.atLaunch / (BASE_RADIUS * FLIGHT_GROWTH_START)).toBeCloseTo(1, 5);
    expect(f.atEnd / (BASE_RADIUS * FLIGHT_GROWTH_END)).toBeCloseTo(1, 5);
    const launch = flyStraight(0, spec);
    const relative = (scene: THREE.Scene, name: 'core' | 'halo') => drawnScale(meshesOf(scene)[name], 0) / drawnScale(meshesOf(scene).shell, 0);
    expect(relative(f.scene, 'core')).toBeCloseTo(relative(launch.scene, 'core'), 5);
    expect(drawnScale(meshesOf(f.scene).halo, 0)).toBeGreaterThan(drawnScale(meshesOf(launch.scene).halo, 0));
    expect(relative(f.scene, 'halo')).toBeGreaterThanOrEqual(1.25);
  });

  it('the collision radius does not grow with the drawn size: it is the same at launch and at the end', () => {
    const spec = held();
    const f = flyStraight(0.6, spec);
    expect(f.radii.length).toBeGreaterThan(0);
    for (const r of f.radii) expect(r).toBe(BASE_RADIUS);
  });

  it('a grown intention is not clamped to the bead cap: a size-four shot is drawn at GROWN_RADIUS_MAX at its end, and a normal one stops at 0.42', () => {
    const size4 = [{ stat: 'size' as const, layer: 'mul' as const, value: 4, source: 'test' }];
    const grown = intentFromStats(computeStats([...copyMods(selfDistancing, 0).map(s => ({ ...s, source: 'self-distancing' })), ...size4]), 'positive');
    const f = flyStraight(0.6, grown);
    expect(f.atEnd).toBeCloseTo(GROWN_RADIUS_MAX, 6);
    expect(f.atLaunch).toBeCloseTo(0.42 * FLIGHT_GROWTH_START, 6);
    const normal = intentFromStats(computeStats(size4), 'positive');
    expect(flyStraight(0, normal).atLaunch).toBeCloseTo(0.42, 6);
  });

  it('without the practice the drawn size does not change in flight', () => {
    const f = flyStraight(0.6, intentFromStats(BASE_STATS, 'positive'));
    expect(f.atEnd).toBeCloseTo(f.atLaunch, 6);
  });
});
