// Intentions against blocks: phasing (Tao Te Ching) and the shrinking of old loose cubes.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Intents, intentFromStats, intentLook, intentPowerLevel, GHOSTS_MAX, POWER_MAX, type IntentHooks } from '../src/combat/intents';
import { SPECTRAL_INTENT } from '../src/combat/spectral';
import { BASE_STATS } from '../src/core/stats';
import { DebrisSystem, DEBRIS_LIFETIME, DEBRIS_SHRINK } from '../src/physics/debris';

function rig(blocks: Set<string>, tier = 0) {
  const state = { hits: [] as string[] };
  const hooks: IntentHooks = {
    solid: (x, y, z) => blocks.has(`${x},${y},${z}`),
    hitBlock: hit => { state.hits.push(`${hit.x},${hit.y},${hit.z}`); return false; },
    tier: () => tier,
    debrisAt: () => -1,
    hitDebris: () => {},
    enemyAt: () => -1,
    hitEnemy: () => {},
    splash: () => {},
    hit: () => {},
    nearestBlock: () => null,
    nearestEnemy: () => null,
  };
  const intents = new Intents(new THREE.Scene(), hooks);
  return { intents, state };
}

const wall = (n: number) => new Set(Array.from({ length: n }, (_, i) => `${3 + i},0,0`));

describe('ordinary intentions inherit the same independent statistics', () => {
  it('passes the intended Force, excavation and radius once to contacts', () => {
    const spec=intentFromStats({...BASE_STATS,damage:5.5,mining:5.5,size:1.5},'negative');
    const actorDamage:number[]=[], blockMining:number[]=[], radii:number[]=[];
    const actor=new Intents(new THREE.Scene(), {
      solid:()=>false,hitBlock:()=>false,tier:()=>0,debrisAt:()=>-1,hitDebris(){},
      enemyAt:(_x,_y,_z,r)=>{radii.push(r);return 1;},hitEnemy:(_id,_v,hit)=>actorDamage.push(hit.damage),
      splash(){},hit(){},nearestBlock:()=>null,nearestEnemy:()=>null,
    });
    const block=new Intents(new THREE.Scene(), {
      solid:(x,y,z)=>x===2&&y===0&&z===0, hitBlock:(_hit,shot)=>{blockMining.push(shot.mining);return false;},
      tier:()=>0,debrisAt:()=>-1,hitDebris(){},enemyAt:()=>-1,hitEnemy(){},splash(){},hit(){},nearestBlock:()=>null,nearestEnemy:()=>null,
    });
    const origin=new THREE.Vector3(.5,.5,.5), direction=new THREE.Vector3(1,0,0);
    actor.fire(spec,origin,direction,new THREE.Vector3()); block.fire(spec,origin,direction,new THREE.Vector3());
    for(let i=0;i<60;i++){actor.update(1/60);block.update(1/60);}
    expect(actorDamage).toEqual([5.5]); expect(blockMining).toEqual([5.5]);
    expect(radii).toHaveLength(1);expect(radii[0]).toBeCloseTo(.18);
  });
});

describe('voxel collision events (#948)', () => {
  it('forwards the exact raycast cell at a corner, without changing the impact point', () => {
    const events: { p: number[]; block: number[] }[] = [];
    const hooks: IntentHooks = {
      solid: (x, y, z) => x === 2 && y === 3 && z === 0,
      hitBlock: () => false, tier: () => 0, debrisAt: () => -1, hitDebris: () => {},
      enemyAt: () => -1, hitEnemy: () => {}, splash: () => {},
      hit: (kind, _target, p, _n, _v, _spec, block) => {
        if (kind === 'block' && block) events.push({ p: [p.x, p.y, p.z], block: [block.x, block.y, block.z] });
      },
      nearestBlock: () => null, nearestEnemy: () => null,
    };
    const intents = new Intents(new THREE.Scene(), hooks);
    const spec = { ...intentFromStats(BASE_STATS, 'positive'), speed: 20, flight: 5 };
    intents.fire(spec, new THREE.Vector3(0.5, 0.5, 0.5), new THREE.Vector3(1, 1, 0), new THREE.Vector3());
    for (let i = 0; i < 30; i++) intents.update(1 / 60);
    expect(events).toHaveLength(1);
    expect(events[0].block).toEqual([2, 3, 0]);
    expect(events[0].p[0]).toBeCloseTo(3);
    expect(events[0].p[1]).toBeCloseTo(3);
  });
});

describe('phasing intentions (Tao Te Ching)', () => {
  it('pass through up to five blocks, damaging every one of them, then stop at the sixth', () => {
    const { intents, state } = rig(wall(8), 3);
    const spec = { ...intentFromStats(BASE_STATS, 'negative'), phase: 5, speed: 20, flight: 5 };
    intents.fire(spec, new THREE.Vector3(0.5, 0.5, 0.5), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    for (let i = 0; i < 120; i++) intents.update(1 / 60);
    expect(state.hits).toEqual(['3,0,0', '4,0,0', '5,0,0', '6,0,0', '7,0,0', '8,0,0']);
    expect(intents.count).toBe(0);
  });

  it('do not hit the same block twice while inside it, whatever the frame time', () => {
    const { intents, state } = rig(wall(2));
    const spec = { ...intentFromStats(BASE_STATS, 'negative'), phase: 5, speed: 20, flight: 5 };
    intents.fire(spec, new THREE.Vector3(0.5, 0.5, 0.5), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    for (let i = 0; i < 20; i++) intents.update(0.4);
    expect(state.hits).toEqual(['3,0,0', '4,0,0']);
  });

  it('cross each block exactly once flying towards negative coordinates too', () => {
    const blocks = new Set(Array.from({ length: 8 }, (_, i) => `${-3 - i},0,0`));
    const { intents, state } = rig(blocks, 3);
    const spec = { ...intentFromStats(BASE_STATS, 'negative'), phase: 5, speed: 20, flight: 5 };
    intents.fire(spec, new THREE.Vector3(0.5, 0.5, 0.5), new THREE.Vector3(-1, 0, 0), new THREE.Vector3());
    for (let i = 0; i < 120; i++) intents.update(1 / 60);
    expect(state.hits).toEqual(['-3,0,0', '-4,0,0', '-5,0,0', '-6,0,0', '-7,0,0', '-8,0,0']);
  });

  it('a plain intention stops at the first block', () => {
    const { intents, state } = rig(wall(3));
    intents.fire(intentFromStats(BASE_STATS, 'negative'), new THREE.Vector3(0.5, 0.5, 0.5), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    for (let i = 0; i < 120; i++) intents.update(1 / 60);
    expect(state.hits).toEqual(['3,0,0']);
  });
});

describe('old loose cubes', () => {
  it('keep their size for most of their life, then shrink smoothly to nothing instead of blinking', () => {
    const d = new DebrisSystem(4, () => false, () => {});
    d.spawn(1, 0.5, 0.5, 0.5, 0, 0, 0);
    const i = 0;
    d.age[i] = 10;
    expect(d.scale(i)).toBe(1);
    d.age[i] = DEBRIS_LIFETIME - DEBRIS_SHRINK / 2;
    expect(d.scale(i)).toBeGreaterThan(0.4);
    expect(d.scale(i)).toBeLessThan(0.6);
    const sizes = [6, 4, 2, 1, 0.2].map(left => { d.age[i] = DEBRIS_LIFETIME - left; return d.scale(i); });
    for (let k = 1; k < sizes.length; k++) expect(sizes[k]).toBeLessThan(sizes[k - 1]);
  });
});

describe('mirrors', () => {
  it('an intention that meets a mirror is reflected along its axis, damages it, and keeps going', () => {
    const hits: string[] = [];
    const hooks: IntentHooks = {
      solid: () => false,
      hitBlock: () => false,
      tier: () => 0,
      debrisAt: () => -1,
      hitDebris: () => {},
      enemyAt: (x) => (x > 2 && x < 3 ? 7 : -1),
      mirrorAxis: id => (id === 7 ? 'z' : null),
      hitEnemy: (id) => hits.push(`hit ${id}`),
      splash: () => {},
      hit: () => {},
      nearestBlock: () => null,
      nearestEnemy: () => null,
    };
    const intents = new Intents(new THREE.Scene(), hooks);
    const spec = { ...intentFromStats(BASE_STATS, 'negative'), speed: 20, flight: 5 };
    intents.fire(spec, new THREE.Vector3(0.5, 0.5, 0.5), new THREE.Vector3(1, 0, 1).normalize(), new THREE.Vector3());
    for (let i = 0; i < 12; i++) intents.update(1 / 60);
    expect(hits).toEqual(['hit 7']);
    expect(intents.count).toBe(1);
  });
});

describe('the look of an intention grows with its power (#111)', () => {
  const base = () => intentFromStats(BASE_STATS, 'positive');
  const at = (damage: number) => intentLook({ ...base(), damage });

  it('a base intention keeps the base bead', () => {
    const look = intentLook(base());
    expect(look.power).toBe(0);
    expect(look.radius).toBeCloseTo(base().radius);
    expect(look.halo).toBeCloseTo(2.4);
    expect(look.glow).toBeCloseTo(1);
  });

  it('every step of damage is a visible step in size, halo, glow and trail', () => {
    const steps = [3.5, 4.5, 5.5, 7, 10.5, 14, 28].map(at);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].radius).toBeGreaterThan(steps[i - 1].radius);
      expect(steps[i].halo).toBeGreaterThan(steps[i - 1].halo);
      expect(steps[i].glow).toBeGreaterThan(steps[i - 1].glow);
      expect(steps[i].ghosts).toBeGreaterThanOrEqual(steps[i - 1].ghosts);
    }
    // a doubling is at least 15 % bigger and one ghost longer, so it reads without colour
    expect(at(7).radius / at(3.5).radius).toBeGreaterThan(1.15);
    expect(at(7).ghosts).toBe(at(3.5).ghosts + 1);
  });

  it('effects widen the halo and lengthen the trail, at the same damage', () => {
    const plain = intentLook(base());
    const rich = intentLook({ ...base(), pierce: 1, homing: 2, tags: new Set(['x']) });
    expect(rich.effects).toBe(3);
    expect(rich.halo).toBeGreaterThan(plain.halo);
    expect(rich.glow).toBeGreaterThan(plain.glow);
    expect(rich.ghosts).toBe(plain.ghosts + 3);
    expect(rich.radius).toBeCloseTo(plain.radius);
  });

  it('stays a bead: size, effects and trail are capped', () => {
    const huge = intentLook({ ...base(), damage: 1e6, radius: 5, pierce: 9, phase: 9, bounces: 9, homing: 9, volley: 9, tags: new Set(['a', 'b']) });
    expect(huge.power).toBe(POWER_MAX);
    expect(huge.radius).toBeLessThanOrEqual(0.42);
    expect(huge.ghosts).toBeLessThanOrEqual(GHOSTS_MAX);
    expect(at(0.5).radius).toBeGreaterThan(0);
  });

  it('negative intentions grow the same way, so polarity and power read apart', () => {
    const neg = intentLook({ ...intentFromStats(BASE_STATS, 'negative'), damage: 14 });
    expect(neg).toEqual(at(14));
  });

  it('the meshes draw the trail behind a stronger intention', () => {
    const scene = new THREE.Scene();
    const { intents } = rig(new Set());
    const weak = new Intents(scene, (intents as unknown as { hooks: IntentHooks }).hooks);
    const strong = new Intents(scene, (intents as unknown as { hooks: IntentHooks }).hooks);
    weak.fire(base(), new THREE.Vector3(), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    strong.fire({ ...base(), damage: 28 }, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    for (let i = 0; i < 10; i++) { weak.update(1 / 60); strong.update(1 / 60); }
    const shells = (m: Intents) => (m as unknown as { mesh: THREE.InstancedMesh }).mesh.count;
    expect(shells(weak)).toBe(1 + at(3.5).ghosts);
    expect(shells(strong)).toBe(1 + at(28).ghosts);
  });

  it('the fire button power follows the same damage steps', () => {
    expect(intentPowerLevel(3.5)).toBe(0);
    expect(intentPowerLevel(1)).toBe(0);
    expect(intentPowerLevel(7)).toBeCloseTo(1 / POWER_MAX);
    expect(intentPowerLevel(1e6)).toBe(1);
  });
});

describe('spectral intentions', () => {
  for (const polarity of ['positive','negative'] as const) {
    it(`crosses unbroken cells once and reaches a projection in ${polarity} polarity`, () => {
      const blocks: number[] = [];
      const targets: string[] = [];
      const system = new Intents(new THREE.Scene(), {
        solid: x => [2,3,4,5].includes(x), spectralPass: x => [2,3,4,5].includes(x),
        spectralBoundary: x => x >= 9, tier: () => 3,
        hitBlock: hit => { blocks.push(hit.x); return false; },
        debrisAt: () => -1, hitDebris: () => {},
        enemyAt: x => x >= 6 && x < 7 ? 1 : -1,
        hitEnemy: (_id, _vel, spec) => targets.push(spec.polarity),
        splash: () => {}, hit: () => {}, nearestBlock: () => null, nearestEnemy: () => null,
      });
      const spec = { ...intentFromStats(BASE_STATS, polarity), speed: 20, flight: 5, tags: new Set([SPECTRAL_INTENT]) };
      system.fire(spec, new THREE.Vector3(.5,.5,.5), new THREE.Vector3(1,0,0), new THREE.Vector3());
      for (let n=0; n<85; n++) system.update(1/60);
      expect(blocks).toEqual([2,3,4,5]);
      expect(targets).toEqual([polarity]);
    });
  }

  it.each(['protected cell', 'world boundary'])('does not cross a %s even with another practice’s phase or pierce', stop => {
    const contacts: number[] = [];
    let actorHits = 0;
    const system = new Intents(new THREE.Scene(), {
      solid: x => x === 2 || (x === 3 && stop === 'protected cell'),
      spectralPass: x => x === 2,
      spectralBoundary: x => x === 3 && stop === 'world boundary',
      tier: () => 0,
      hitBlock: hit => { contacts.push(hit.x); return true; },
      debrisAt: () => -1, hitDebris: () => {}, enemyAt: x => x >= 4 ? 1 : -1,
      hitEnemy: () => { actorHits++; }, splash: () => {}, hit: () => {},
      nearestBlock: () => null, nearestEnemy: () => null,
    });
    const spec = { ...intentFromStats(BASE_STATS, 'negative'), speed: 20, flight: 5,
      phase: 5, pierce: 5, tags: new Set([SPECTRAL_INTENT]) };
    system.fire(spec, new THREE.Vector3(.5, .5, .5), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    for (let n = 0; n < 85; n++) system.update(1 / 60);
    expect(contacts).toEqual(stop === 'protected cell' ? [2,3] : [2]);
    expect(actorHits).toBe(0);
  });
});
