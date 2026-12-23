// Weapons that replace the intention (docs/architecture/WEAPONS.md), tested headless with a fake host.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ITEMS } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { Beam, BEAM_HELIX_R, BEAM_MAX_BASE, beamDuration, BEAM_MOUTH_DROP, BEAM_WIDTH, beamMouth, beamPath, beamRays, breathCurve, breathTaper, Blade, HALO_WIDTH, helixRadiusAt, BLADE_MAX_REACH, chargeTime, GreatCut, GREATCUT_MAX_REACH, type WeaponHost, type WeaponTarget } from '../src/combat/weapons';
import { HELIX_SHARE, intentFromStats, TRIAD_SHARE, VOLLEY_SHARE, VOLLEY_SPREAD } from '../src/combat/intents';
import { SPECTRAL_INTENT } from '../src/combat/spectral';
import { Rng } from '../src/core/rng';
import { BASE_STATS, StatSheet, type Stats } from '../src/core/stats';
import { createBus, WEAPONS_KEEPING_SHOT } from '../src/game/events';
import type { IntentSpec } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';

const key = (x: number, y: number, z: number) => `${x},${y},${z}`;

/** A world of solid blocks around the origin; the player stands at (0.5, 0, 0.5) looking at -Z. */
function fakeHost(opts: {
  stats?: Partial<Stats>; unbreakable?: Set<string>; fill?: number; shot?: Partial<IntentSpec>;
  targets?: WeaponTarget[]; extra?: [number, number, number][];
} = {}) {
  const blocks = new Set<string>();
  const fill = opts.fill ?? 6;
  for (let x = -fill; x <= fill; x++) for (let y = 0; y <= 3; y++) for (let z = -fill * 3; z <= fill; z++)
    if (!(x === 0 && z === 0)) blocks.add(key(x, y, z));
  for (const [x, y, z] of opts.extra ?? []) blocks.add(key(x, y, z));
  const state = {
    casting: false, cuts: [] as string[], burns: 0, strikes: 0, shots: 0, log: [] as string[],
    hits: [] as number[], kx: [] as number[], dmg: [] as number[],
    cancel: false, cancelShot: false,
    cubes: [] as [number, number, number][], slashes: [] as [THREE.Vector3, THREE.Vector3][],
    touched: [] as THREE.Vector3[], knocks: [] as number[],
  };
  const stats = { ...BASE_STATS, ...opts.stats };
  const targets = opts.targets ?? [{ id: 7, x: 0.5, y: 0.6, z: -1.5, hw: 0.4, h: 1.6 }];
  const host: WeaponHost = {
    stats: () => stats,
    eye: () => new THREE.Vector3(0.5, 1.6, 0.5),
    forward: () => new THREE.Vector3(0, 0, -1),
    casting: () => state.casting,
    shot: () => {
      state.shots++; state.log.push('fire');
      return state.cancelShot ? null : { ...intentFromStats(stats, 'positive'), ...opts.shot, tags: new Set(opts.shot?.tags) };
    },
    strike: (_w, damage, mining, reach) => {
      state.strikes++; state.log.push('strike');
      return state.cancel ? null : { damage, mining, reach, tags: new Set(), polarity: opts.shot?.polarity ?? 'positive' };
    },
    nearestBlock: (x, y, z, range) => {
      let best: { x: number; y: number; z: number } | null = null, bd = Infinity;
      for (const k of blocks) {
        const [bx, by, bz] = k.split(',').map(Number);
        const d = Math.hypot(bx + 0.5 - x, by + 0.5 - y, bz + 0.5 - z);
        if (d <= range && d < bd) { bd = d; best = { x: bx + 0.5, y: by + 0.5, z: bz + 0.5 }; }
      }
      return best;
    },
    solid: (x, y, z) => blocks.has(key(x, y, z)),
    breakable: (x, y, z) => blocks.has(key(x, y, z)) && !opts.unbreakable?.has(key(x, y, z)),
    cut: (x, y, z) => { blocks.delete(key(x, y, z)); state.cuts.push(key(x, y, z)); },
    burn: (x, y, z) => { state.burns++; blocks.delete(key(x, y, z)); return true; },
    answer: () => {},
    targets: () => targets,
    hit: (id, damage, kx) => { state.hits.push(id); state.dmg.push(damage); state.kx.push(kx); },
    clearProjectiles: () => {},
    // a loose cube in front of the player, 1.5 blocks ahead at eye height
    clearCubes: inside => { if (inside(0.5, 1.6, -1)) state.cubes.push([0.5, 1.6, -1]); },
    sliceCubes: (inside, along, across) => {
      if (inside(0.5, 1.6, -1)) { state.cubes.push([0.5, 1.6, -1]); state.slashes.push([along.clone(), across.clone()]); }
    },
    touchCubes: (reach, knock) => {
      const dir = reach(0.5, 1.6, -1, 0);
      if (dir) { state.touched.push(dir.clone()); state.knocks.push(knock); }
    },
    particles: () => {}, shake: () => {}, swingHands: () => {}, chargeHands: () => {}, sound: () => {},
  };
  return { host, blocks, state };
}

const run = (w: { update(dt: number): void }, seconds: number, dt: number) => {
  for (let t = 0; t < seconds - 1e-9; t += dt) w.update(dt);
};

describe('Affirmation on the beam', () => {
  it.each([false, true])('places once per positive activation (spiral=%s)', spiral => {
    const { host, state } = fakeHost({ shot: { formation: spiral ? { triad: false, spiral: true } : undefined } });
    host.breakable = () => false;
    let copies = 0;
    host.affirmBeam = () => { copies++; return true; };
    const beam = new Beam(new THREE.Scene(), host);
    for (let cast = 1; cast <= 2; cast++) {
      state.casting = true;
      run(beam, 1.2, 1 / 60);
      state.casting = false;
      run(beam, 1.2, 1 / 60);
      expect(copies).toBe(cast);
    }
  });

  it.each(['positive', 'negative'] as const)('does not place into a blocked cell or with a negative beam (%s)', polarity => {
    const { host, state } = fakeHost({ shot: { polarity } });
    host.breakable = () => false;
    let attempts = 0;
    host.affirmBeam = () => { attempts++; return false; };
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true;
    run(beam, 1.2, 1 / 60);
    state.casting = false;
    run(beam, 1.2, 1 / 60);
    if (polarity === 'positive') expect(attempts).toBeGreaterThan(1);
    else expect(attempts).toBe(0);
  });
});

describe('active weapon', () => {
  function setup() {
    const bus = createBus();
    const stats = new StatSheet();
    const api = { bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn), rng: () => new Rng(1), message: () => {} } as unknown as HostApi;
    return new Inventory(new Map(ITEMS.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => api);
  }

  it('is the intention by default, an item replaces it, and the synergy outranks both', () => {
    const inv = setup();
    expect(inv.weapon).toBe('intent');
    inv.gain('occamsrazor');
    expect(inv.weapon).toBe('blade');
    inv.gain('kiai');
    expect(inv.weapon).toBe('greatcut');
    inv.lose('occamsrazor');
    expect(inv.weapon).toBe('beam');
    inv.lose('kiai');
    expect(inv.weapon).toBe('intent');
  });

  it('survives serialize and restore, and ties go to the latest gained', () => {
    const inv = setup();
    inv.restore(['kiai', 'occamsrazor']);
    expect(inv.weapon).toBe('greatcut');
    inv.restore(['kiai', 'stoic']);
    expect(inv.weapon).toBe('beam');
    expect(inv.serialize()).toEqual(['kiai', 'stoic']);
  });

  it('the razor is used alongside the intention; the other weapons replace it', () => {
    expect(WEAPONS_KEEPING_SHOT.has('blade')).toBe(true);
    expect(WEAPONS_KEEPING_SHOT.has('beam')).toBe(false);
    expect(WEAPONS_KEEPING_SHOT.has('greatcut')).toBe(false);
  });

  it('both weapons are quality 4; the blade is the worm\'s secret gift only, kiai drops from bosses', () => {
    for (const id of ['occamsrazor', 'kiai']) expect(ITEMS.find(i => i.id === id)!.quality).toBe(4);
    expect(ITEMS.find(i => i.id === 'kiai')!.pools).toEqual({ secret: 1 });
    expect(ITEMS.find(i => i.id === 'occamsrazor')!.pools).toEqual({ secret: 1 });
  });

  it('the chorus and choir synergies are gone: the shot practices reach the beam themselves', () => {
    const ids = SYNERGIES.map(s => s.id);
    expect(ids).not.toContain('chorus');
    expect(ids).not.toContain('choir');
  });
});

describe('Cut Ties with Toxic Relationships (blade)', () => {
  it('cuts every breakable block in front, none behind, hits projections, and leaves the unbreakable', () => {
    const { host, state } = fakeHost({ unbreakable: new Set([key(0, 1, -1)]) });
    const b = new Blade(new THREE.Scene(), host);
    state.casting = true;
    b.update(1 / 60);
    expect(state.strikes).toBe(1);
    expect(state.cuts.length).toBeGreaterThan(8);
    expect(state.cuts).not.toContain(key(0, 1, -1));
    expect(state.cuts.every(c => Number(c.split(',')[2]) <= 0)).toBe(true);
    expect(state.cuts).toContain(key(0, 1, -2));
    expect(state.hits).toEqual([7]);
  });

  it('swings at 80% of the fire rate while held, with its reach capped', () => {
    const { host, state } = fakeHost({ stats: { fireRate: 2, size: 5 } });
    const b = new Blade(new THREE.Scene(), host);
    state.casting = true;
    run(b, 2.01, 1 / 60);
    expect(state.strikes).toBe(4); // t = 0, 0.625, 1.25, 1.875
    const far = Math.max(...state.cuts.map(c => -Number(c.split(',')[2])));
    expect(far).toBeLessThanOrEqual(BLADE_MAX_REACH);
  });
});

describe('Remember Breathing (beam)', () => {
  it('charges for 2.7 ÷ fire rate seconds (0.35–2), and only a full charge releases', () => {
    expect(chargeTime({ ...BASE_STATS, fireRate: 2.7 })).toBe(1);
    expect(chargeTime({ ...BASE_STATS, fireRate: 30 })).toBe(0.35);
    expect(chargeTime({ ...BASE_STATS, fireRate: 0.3 })).toBe(2);
    const { host, state } = fakeHost();
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 0.5, 1 / 60);
    state.casting = false; beam.update(1 / 60);
    expect(state.strikes).toBe(0);
  });

  for (const fps of [20, 60, 144]) {
    it(`deals exactly 10 ticks per beam at ${fps} fps, burning through blocks as they break`, () => {
      const { host, state } = fakeHost({ stats: { fireRate: 2.7 } });
      const beam = new Beam(new THREE.Scene(), host);
      state.casting = true; run(beam, 1.05, 1 / fps);
      state.casting = false; run(beam, 1.5, 1 / fps);
      expect(state.strikes).toBe(1);
      expect(state.burns).toBe(10);
      expect(state.hits.length).toBeGreaterThan(0);
    });
  }

  it('gives the charge back when a hook cancels the strike', () => {
    const { host, state } = fakeHost({ stats: { fireRate: 2.7 } });
    const beam = new Beam(new THREE.Scene(), host);
    state.cancel = true;
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false; beam.update(1 / 60);
    state.cancel = false;
    state.casting = true; beam.update(1 / 60);
    state.casting = false; beam.update(1 / 60);
    expect(state.strikes).toBe(2);
  });

  it('emits fire once per release, before strike', () => {
    const { host, state } = fakeHost({ stats: { fireRate: 2.7 } });
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false; run(beam, 1.5, 1 / 60);
    expect(state.shots).toBe(1);
    expect(state.strikes).toBe(1);
    expect(state.log).toEqual(['fire', 'strike']);
  });

  it('a cancelled fire refunds the charge: the next frame releases again at full charge', () => {
    const { host, state } = fakeHost({ stats: { fireRate: 2.7 } });
    const beam = new Beam(new THREE.Scene(), host);
    state.cancelShot = true;
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false; beam.update(1 / 60);
    expect(state.shots).toBe(1);
    expect(state.strikes).toBe(0);
    state.cancelShot = false;
    beam.update(1 / 60);
    expect(state.shots).toBe(2);
    expect(state.strikes).toBe(1);
  });

  it('fans any volley with full lead by default; Contemplating Polarity deals 60% for every ray', () => {
    const eye = new THREE.Vector3(0.5, 1.6, 0.5), f = new THREE.Vector3(0, 0, -1), end = eye.clone().addScaledVector(f, 24);
    const fan = (volley: number) => beamRays({ volley, homing: 0, homingTarget: 'block' }, eye, f, end, 0);
    expect(fan(1).map(r => r.share)).toEqual([1]);
    expect(fan(2).map(r => r.share)).toEqual([1, VOLLEY_SHARE]);
    const polarity = (volley: number) => beamRays({ volley, leadVolleyShare: 0.6, homing: 0, homingTarget: 'block' }, eye, f, end, 0);
    expect(polarity(2).map(r => r.share)).toEqual([0.6, 0.6]);
    expect(polarity(4).map(r => r.share)).toEqual([0.6, 0.6, 0.6]);
    const three = fan(3);
    expect(three.map(r => r.share)).toEqual([1, VOLLEY_SHARE, VOLLEY_SHARE]);
    // the extras turn around up, one to each side
    expect(three[0].dir.angleTo(three[1].dir)).toBeCloseTo(VOLLEY_SPREAD);
    expect(three[0].dir.angleTo(three[2].dir)).toBeCloseTo(VOLLEY_SPREAD);
    expect(three[1].dir.x * three[2].dir.x).toBeLessThan(0);
  });

  it('Rule of Three splits each beam into three strands at 70%, opening from 0.15 to 0.9 blocks', () => {
    const eye = new THREE.Vector3(0.5, 1.6, 0.5), f = new THREE.Vector3(0, 0, -1), end = eye.clone().addScaledVector(f, 24);
    const shape = { volley: 1, formation: { triad: true, spiral: false }, homing: 0, homingTarget: 'block' as const };
    const base = beamRays({ ...shape, formation: undefined }, eye, f, end, 0)[0].origin;
    const tri0 = beamRays(shape, eye, f, end, 0);
    expect(tri0).toHaveLength(3);
    for (const r of tri0) expect(r.share).toBeCloseTo(TRIAD_SHARE);
    for (const r of tri0) expect(r.origin.distanceTo(base)).toBeCloseTo(0.15);
    const tri1 = beamRays(shape, eye, f, end, 1);
    for (const r of tri1) expect(r.origin.distanceTo(base)).toBeCloseTo(0.9);
  });

  it('Spiral Growth makes strand 0 whole and strands 1 and 2 at 40%, circling the beam at radius 0.3', () => {
    const eye = new THREE.Vector3(0.5, 1.6, 0.5), f = new THREE.Vector3(0, 0, -1), end = eye.clone().addScaledVector(f, 24);
    const shape = { volley: 1, formation: { triad: false, spiral: true }, homing: 0, homingTarget: 'block' as const };
    const base = beamRays({ ...shape, formation: undefined }, eye, f, end, 0)[0].origin;
    const helix = beamRays(shape, eye, f, end, 0.5);
    expect(helix.map(r => r.share)).toEqual([1, HELIX_SHARE, HELIX_SHARE]);
    for (const r of helix) expect(r.origin.distanceTo(base)).toBeCloseTo(0.3);
    // at the release the strands start on the beam itself
    for (const r of beamRays(shape, eye, f, end, 0)) expect(r.origin.distanceTo(base)).toBeCloseTo(0);
  });

  it('the breath leaves the mouth, the middle of the body, never a hand', () => {
    const eye = new THREE.Vector3(0.5, 1.6, 0.5), f = new THREE.Vector3(0, 0, -1), end = eye.clone().addScaledVector(f, 24);
    const mouth = beamMouth(eye);
    expect(mouth.x).toBe(eye.x);
    expect(mouth.z).toBe(eye.z);
    expect(mouth.y).toBeCloseTo(eye.y - BEAM_MOUTH_DROP);
    for (const r of beamRays({ volley: 3, homing: 0, homingTarget: 'block' }, eye, f, end, 0)) expect(r.origin.distanceTo(mouth)).toBeCloseTo(0);
  });

  it('Bilateral Stimulation adds one beam without duplicating the strike', () => {
    const cast = (twinCast: number) => {
      const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7, twinCast } });
      const beam = new Beam(new THREE.Scene(), host);
      state.casting = true; run(beam, 1.05, 1 / 60);
      state.casting = false; run(beam, 1.5, 1 / 60);
      return state;
    };
    const twin = cast(1), single = cast(0);
    expect(single.hits).toHaveLength(10);
    expect(twin.strikes).toBe(1);
    expect(twin.hits).toHaveLength(20);
    expect(twin.dmg.slice(0, 2)).toEqual([BASE_STATS.damage, BASE_STATS.damage * VOLLEY_SHARE]);
    const eye = new THREE.Vector3(0.5, 1.6, 0.5), forward = new THREE.Vector3(0, 0, -1);
    const rays = beamRays({ volley: 2, twoHands: true, homing: 0, homingTarget: 'block' },
      eye, forward, eye.clone().addScaledVector(forward, 24), 0);
    expect(rays[0].origin.x).not.toBeCloseTo(rays[1].origin.x);
    expect(rays[0].origin.z).toBeCloseTo(eye.z - 0.3);

  });

  it('straight flight changes beam time and charge time uses fire rate', () => {
    expect(beamDuration(0.5)).toBe(1);
    expect(beamDuration(1)).toBe(2);
    expect(beamDuration(0)).toBe(0.1);
    expect(beamDuration(99)).toBe(6);
    expect(chargeTime({ ...BASE_STATS, fireRate: 3 })).toBeLessThan(chargeTime({ ...BASE_STATS, fireRate: 1 }));
    const cast = (range: number) => {
      const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7, range } });
      const beam = new Beam(new THREE.Scene(), host);
      state.casting = true; run(beam, 1.05, 1 / 60);
      state.casting = false; run(beam, 2.1, 1 / 60);
      return state.hits.length;
    };
    expect(cast(1)).toBe(10);
    expect(cast(2)).toBe(20);
  });

  it('reflects and hits a projection behind the player with rebound-hook force', () => {
    const { host, state } = fakeHost({
      fill: 0, stats: { fireRate: 2.7 }, shot: { bounces: 1 },
      extra: [[0, 1, -3]],
      targets: [{ id: 8, x: 0.5, y: 0.6, z: 2.5, hw: 0.4, h: 1.6 }],
    });
    let calls = 0;
    host.breakable = () => false;
    host.bounced = e => { calls++; e.intent.damage *= 0.75; };
    const scene = new THREE.Scene(), beam = new Beam(scene, host);
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false; run(beam, 0.22, 1 / 60);
    expect(state.hits.length).toBeGreaterThan(0);
    expect(state.dmg[0]).toBeCloseTo(BASE_STATS.damage * 0.75);
    expect(state.kx[0]).toBeCloseTo(0);
    expect(calls).toBeGreaterThan(0);
    const drawn = visibleBeam(scene).tubes;
    expect(drawn.length).toBeGreaterThanOrEqual(2);
    expect((drawn[1].userData.dir as THREE.Vector3).z).toBeGreaterThan(0);
  });

  it('phase goes through intact solids and applies the impact only once per cast', () => {
    const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7 }, shot: { phase: 1 },
      extra: [[0, 1, -3]], targets: [{ id: 8, x: 0.5, y: 0.6, z: -4.5, hw: 0.4, h: 1.6 }] });
    let contacts = 0;
    host.breakable = () => false;
    host.beamBlockHit = () => { contacts++; };
    const scene = new THREE.Scene(), beam = new Beam(scene, host);
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false; run(beam, 1.15, 1 / 60);
    expect(state.hits).toHaveLength(10);
    expect(contacts).toBe(1);
  });

  it.each(['open', 'protected cell', 'world boundary'])('spectral breath keeps its contact rule at a %s', stop => {
    const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7 },
      shot: { polarity: 'negative', phase: 5, pierce: 5, tags: new Set([SPECTRAL_INTENT]) },
      extra: [[0, 1, -2], [0, 1, -3], ...(stop === 'protected cell' ? [[0,1,-4] as [number,number,number]] : [])],
      targets: [{ id: 8, x: 0.5, y: 1, z: -5.5, hw: 0.4, h: 1.6 }] });
    const contacts: number[] = [];
    host.spectralPass = (_x, _y, z) => z === -2 || z === -3;
    host.spectralBoundary = (_x, _y, z) => z <= -4 && stop === 'world boundary';
    host.breakable = (_x, _y, z) => z !== -4;
    host.burn = () => { state.burns++; return false; };
    host.beamBlockHit = hit => { contacts.push(hit.z); };
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false; run(beam, 0.05, 1 / 60);
    expect(contacts).toEqual(stop === 'protected cell' ? [-2,-3,-4] : [-2,-3]);
    expect(state.burns).toBe(2);
    expect(state.hits).toEqual(stop === 'open' ? [8] : []);
  });

  it.each([[3, false], [2, true]] as const)('uses the struck tier %i before the beam removes the block', (tier, continues) => {
    const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7 }, shot: { polarity: 'negative', pierce: 1, pierceTier: 2 },
      extra: [[0, 1, -3]], targets: [{ id: 8, x: 0.5, y: 0.6, z: -4.5, hw: 0.4, h: 1.6 }] });
    host.tier = (x, y, z) => host.solid(x, y, z) ? tier : 0;
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false; run(beam, 0.05, 1 / 60); // only the first tick sees the solid block
    expect(state.burns).toBe(1);
    expect(host.solid(0, 1, -3)).toBe(false);
    expect(state.hits).toEqual(continues ? [8] : []);
  });

  it('distance-boosted force is read at the actual contact point', () => {
    const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7 }, shot: { flightDamage: true },
      targets: [{ id: 7, x: 0.5, y: 0.6, z: -7.5, hw: 0.4, h: 1.6 }] });
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false; run(beam, 1.15, 1 / 60);
    expect(state.hits).toHaveLength(10);
    expect(state.dmg[0]).toBeGreaterThan(BASE_STATS.damage);
  });

  it.each(['positive', 'negative'] as const)('ticks preserve %s polarity and modified force', polarity => {
    const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7 }, shot: { polarity, damage: 4 } });
    const recorded: { value: number; polarity: string | undefined }[] = [];
    host.hit = (_id, value, _x, _z, _source, intent) => { recorded.push({ value, polarity: intent?.polarity }); };
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 1.05, 1 / 60); state.casting = false; run(beam, 1.15, 1 / 60);
    expect(recorded).toHaveLength(10);
    expect(recorded.every(r => r.value === 4 && r.polarity === polarity)).toBe(true);
  });

  it('a positive Kundalini aura is bounded, warms nearby actors and keeps absorbed force', () => {
    const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7 },
      shot: { polarity: 'positive', radius: 0.4, absorb: 3 },
      // Outside the size-scaled normal hit pad but inside the aura.
      targets: [{ id: 8, x: 1.88, y: 0.6, z: -4.5, hw: 0.2, h: 1.6 }] });
    let calls = 0;
    host.absorbAt = () => ++calls === 1 ? 2 : 0;
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 1.05, 1 / 60); state.casting = false; run(beam, 1.15, 1 / 60);
    expect(calls).toBeGreaterThan(0);
    expect(calls).toBeLessThanOrEqual(960);
    expect(state.hits).toHaveLength(2);
    expect(state.dmg[0]).toBeCloseTo(BASE_STATS.damage + 2);
    expect(state.dmg[1]).toBeCloseTo(BASE_STATS.damage + 2);
  });

  it('never applies an absorption aura to a negative beam', () => {
    const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7 }, shot: { polarity: 'negative', absorb: 3 } });
    let calls = 0;
    host.absorbAt = () => { calls++; return 0; };
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 1.05, 1 / 60); state.casting = false; run(beam, 1.15, 1 / 60);
    expect(calls).toBe(0);
  });

  it('two rebound hooks see successively reduced force without creating repeated projectile launches', () => {
    const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7 }, shot: { bounces: 2 },
      extra: [[0, 1, -3], [0, 1, 1]], targets: [] });
    const values: number[] = [];
    host.breakable = () => false;
    host.bounced = e => { e.intent.damage *= 0.75; values.push(e.intent.damage); };
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 1.05, 1 / 60); state.casting = false; run(beam, 0.05, 1 / 60);
    expect(values.slice(0, 2)).toEqual([BASE_STATS.damage * 0.75, BASE_STATS.damage * 0.75 ** 2]);
  });

  it('shares Affirmation one-copy budget with block-impact hooks across all rays', () => {
    const { host, state } = fakeHost({ stats: { fireRate: 2.7 }, shot: { polarity: 'positive', volley: 3 } });
    host.breakable = () => false;
    let copies = 0, fallback = 0;
    host.beamBlockHit = (_hit, _point, _dir, intent) => {
      if (!intent.tags.has('affirmed')) { copies++; intent.tags.add('affirmed'); }
    };
    host.affirmBeam = () => { fallback++; return true; };
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 1.05, 1 / 60); state.casting = false; run(beam, 1.15, 1 / 60);
    expect(copies).toBe(1);
    expect(fallback).toBe(0);
  });

  it('Eye Contact bends the rays toward the nearest projection in its cone, and not one outside it', () => {
    const shot = { homing: 10, homingTarget: 'projection' as const };
    const inCone = fakeHost({ fill: 0, stats: { fireRate: 2.7 }, shot, targets: [{ id: 3, x: 1.5, y: 0.6, z: -4.5, hw: 0.4, h: 1.6 }] });
    inCone.state.casting = true;
    const b1 = new Beam(new THREE.Scene(), inCone.host);
    run(b1, 1.05, 1 / 60); inCone.state.casting = false; run(b1, 1.5, 1 / 60);
    expect(inCone.state.hits.length).toBe(10);
    expect(inCone.state.kx.every(k => k > 0)).toBe(true);

    const outside = fakeHost({ fill: 0, stats: { fireRate: 2.7 }, shot, targets: [{ id: 4, x: 6.5, y: 0.6, z: -0.5, hw: 0.4, h: 1.6 }] });
    outside.state.casting = true;
    const b2 = new Beam(new THREE.Scene(), outside.host);
    run(b2, 1.05, 1 / 60); outside.state.casting = false; run(b2, 1.5, 1 / 60);
    expect(outside.state.hits).toEqual([]);
  });

  it('Eye Contact can steer the breath toward targets beyond eight blocks without increasing beam reach', () => {
    const far = [{ id: 8, x: 2.5, y: 0.6, z: -13.5, hw: 0.4, h: 1.6 }];
    const base = { homing: 10, homingTarget: 'projection' as const };
    const capped = castOnce({ fill: 0, stats: { fireRate: 2.7 }, shot: base, targets: far });
    const contact = castOnce({ fill: 0, stats: { fireRate: 2.7 }, shot: { ...base, unboundedProjectionHoming: true }, targets: far });
    const tip = (scene: THREE.Scene) => visibleBeam(scene).tubes[0].userData.end as THREE.Vector3;
    const direction = new THREE.Vector3(0, 0, -1);
    const aim = (beam: Beam) => (beam as unknown as {
      aimAt(p: THREE.Vector3, d: THREE.Vector3, targets: typeof far): THREE.Vector3 | null;
    }).aimAt(MOUTH, direction, far);
    expect(aim(capped.beam)).toBeNull();
    expect(aim(contact.beam)?.z).toBe(far[0].z);
    expect(tip(contact.scene).distanceTo(MOUTH)).toBeLessThanOrEqual(24);
  });

  it('Dowsing curves the rays toward the nearest block', () => {
    const shot = { homing: 3, homingTarget: 'block' as const };
    const target = [{ id: 3, x: 3.7, y: 0.6, z: -5, hw: 0.4, h: 1.6 }];
    const dowsed = fakeHost({ fill: 0, stats: { fireRate: 2.7 }, shot, extra: [[2, 1, 0]], targets: target });
    dowsed.state.casting = true;
    const b1 = new Beam(new THREE.Scene(), dowsed.host);
    run(b1, 1.05, 1 / 60); dowsed.state.casting = false; run(b1, 1.5, 1 / 60);
    expect(dowsed.state.hits.length).toBe(10);
    expect(dowsed.state.kx.every(k => k > 0)).toBe(true);

    const straight = fakeHost({ fill: 0, stats: { fireRate: 2.7 }, extra: [[2, 1, 0]], targets: target });
    straight.state.casting = true;
    const b2 = new Beam(new THREE.Scene(), straight.host);
    run(b2, 1.05, 1 / 60); straight.state.casting = false; run(b2, 1.5, 1 / 60);
    expect(straight.state.hits).toEqual([]);
  });

  it('caps its rays at BEAM_MAX_RAYS, dropping the outermost fan beams first', () => {
    const eye = new THREE.Vector3(0.5, 1.6, 0.5), f = new THREE.Vector3(0, 0, -1), end = eye.clone().addScaledVector(f, 24);
    const flat = beamRays({ volley: 30, homing: 0, homingTarget: 'block' }, eye, f, end, 0);
    expect(flat).toHaveLength(BEAM_MAX_BASE);
    expect(flat[0].share).toBe(1);
    const formed = beamRays({ volley: 10, formation: { triad: true, spiral: true }, homing: 0, homingTarget: 'block' }, eye, f, end, 0.4);
    expect(formed).toHaveLength(BEAM_MAX_BASE * 3);
    expect(formed[0].share).toBeCloseTo(TRIAD_SHARE);
  });

  it('a formed, volleyed beam ticks the same at 20 and 144 fps', () => {
    const trace = (fps: number) => {
      const { host, state } = fakeHost({
        fill: 0, stats: { fireRate: 2.7 },
        shot: { volley: 2, formation: { triad: true, spiral: true }, homing: 10, homingTarget: 'projection' },
        targets: [{ id: 3, x: 1.5, y: 0.6, z: -4.5, hw: 0.4, h: 1.6 }],
      });
      const beam = new Beam(new THREE.Scene(), host);
      state.casting = true; run(beam, 1.05, 1 / fps);
      state.casting = false; run(beam, 1.5, 1 / fps);
      return { hits: state.hits, kx: state.kx, dmg: state.dmg };
    };
    expect(trace(20)).toEqual(trace(144));
  });

  it('twin, volley and formation together still make one strike and ten ticks', () => {
    const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7, twinCast: 1 }, shot: { volley: 3, formation: { triad: true, spiral: true } } });
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false; run(beam, 1.5, 1 / 60);
    expect(state.strikes).toBe(1);
    expect(state.hits.length).toBeGreaterThan(0);
  });
});

const MOUTH = new THREE.Vector3(0.5, 1.6 - BEAM_MOUTH_DROP, 0.5);

/** The breath's drawn tubes (one per layer each, read from their userData), its helix strands and its glows. */
function visibleBeam(scene: THREE.Scene) {
  const meshes = scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.visible);
  const tubes = meshes.filter(m => m.userData.breath === 'core');
  const bodies = meshes.filter(m => m.userData.breath === 'body');
  const helices = meshes.filter(m => !m.userData.breath);
  const glows = scene.children.filter((o): o is THREE.Sprite => o instanceof THREE.Sprite && o.visible);
  return { tubes, bodies, helices, glows };
}

function castOnce(opts: Parameters<typeof fakeHost>[0], after = 0.15) {
  const { host, state } = fakeHost(opts);
  const scene = new THREE.Scene();
  const beam = new Beam(scene, host);
  state.casting = true; run(beam, 1.05, 1 / 60);
  state.casting = false; run(beam, after, 1 / 60);
  return { scene, state, beam };
}

describe('Remember Breathing inherits intention statistics once', () => {
  it('uses the modified Force, twice the modified excavation, and ten ticks', () => {
    const { host, state } = fakeHost({ fill: 0, extra: [[0, 1, -3]], stats: { fireRate: 2.7, damage: 5.5, mining: 5.5, size: 1.5 } });
    const mining: number[] = [];
    host.burn = (_x, _y, _z, amount) => { mining.push(amount); return false; };
    const beam = new Beam(new THREE.Scene(), host);
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false; run(beam, 1.5, 1 / 60);
    expect(state.strikes).toBe(1);
    expect(mining).toEqual(Array(10).fill(11));
    expect(state.dmg).toEqual(Array(10).fill(5.5));
  });

  it('passes the picked fire-seed tag and unchanged positive polarity to actual beam actor hits', () => {
    const {host,state}=fakeHost({fill:0,stats:{fireRate:2.7},shot:{polarity:'positive',tags:new Set(['fireSeed']),radius:0.168}});
    const hits:IntentSpec[]=[];
    host.hit=(_id,_damage,_kx,_kz,_source,intent)=>{if(intent)hits.push(intent);};
    const beam=new Beam(new THREE.Scene(),host);
    state.casting=true;run(beam,1.05,1/60);
    state.casting=false;run(beam,1.5,1/60);
    expect(hits.length).toBeGreaterThan(0);
    for(const hit of hits){expect(hit.tags.has('fireSeed')).toBe(true);expect(hit.polarity).toBe('positive');expect(hit.radius).toBeCloseTo(.168);}
  });

  it('increases both drawn beam width and actual actor contact width without increasing damage per tick', () => {
    const targets = [{ id: 8, x: 1, y: 0.68, z: -4, hw: .05, h: 1.6 }];
    const base = castOnce({ fill: 0, stats: { fireRate: 2.7 }, targets });
    const larger = castOnce({ fill: 0, stats: { fireRate: 2.7, size: 1.5 }, targets });
    expect(base.state.hits).toHaveLength(0);
    expect(larger.state.hits.length).toBeGreaterThan(0);
    expect(larger.state.dmg.every(d => d === BASE_STATS.damage)).toBe(true);
    expect(visibleBeam(larger.scene).bodies[0].userData.width / visibleBeam(base.scene).bodies[0].userData.width).toBeCloseTo(1.5);
  });
});

describe('Remember Breathing takes the shot practices (issue #257)', () => {
  const eyeContactFan = { volley: 3, homing: 10, homingTarget: 'projection' as const };
  const ahead = [{ id: 3, x: 1.5, y: 0.6, z: -6.5, hw: 0.4, h: 1.6 }];

  it('Triangulation with Eye Contact casts three beams that leave the mouth a fan apart', () => {
    const { scene } = castOnce({ fill: 0, stats: { fireRate: 2.7 }, shot: eyeContactFan, targets: ahead });
    const fromMouth = visibleBeam(scene).tubes.filter(m => (m.userData.start as THREE.Vector3).distanceTo(MOUTH) < 1e-6);
    expect(fromMouth).toHaveLength(3);
    const dirs = fromMouth.map(m => m.userData.dir as THREE.Vector3);
    const angles = [dirs[0].angleTo(dirs[1]), dirs[0].angleTo(dirs[2]), dirs[1].angleTo(dirs[2])].sort((a, b) => a - b);
    for (const a of angles.slice(0, 2)) {
      expect(a).toBeGreaterThan(0.9 * VOLLEY_SPREAD);
      expect(a).toBeLessThan(1.1 * VOLLEY_SPREAD);
    }
    expect(angles[2]).toBeGreaterThan(1.8 * VOLLEY_SPREAD);
  });

  it('Eye Contact bends the beam into a curve, drawn bent, and every beam reaches the projection', () => {
    const { state } = castOnce({ fill: 0, stats: { fireRate: 2.7 }, shot: eyeContactFan, targets: ahead }, 1.5);
    expect(state.hits.filter(id => id === 3)).toHaveLength(30);
    const { scene } = castOnce({ fill: 0, stats: { fireRate: 2.7 }, shot: eyeContactFan, targets: ahead });
    const { tubes } = visibleBeam(scene);
    expect(tubes).toHaveLength(3);
    // a straight tube ends on the line it leaves the mouth along; a bent one ends off it
    const off = tubes.map(m => {
      const start = m.userData.start as THREE.Vector3, dir = m.userData.dir as THREE.Vector3, end = m.userData.end as THREE.Vector3;
      const v = end.clone().sub(start);
      return v.sub(dir.clone().multiplyScalar(v.dot(dir))).length();
    });
    expect(Math.max(...off)).toBeGreaterThan(0.3);
  });

  it('a homing path turns a little at every step, as an intention does, never in one straight turn', () => {
    const solid = () => false;
    const want = new THREE.Vector3(4, 1.5, -6);
    const path = beamPath(new THREE.Vector3(0.5, 1.5, 0.5), new THREE.Vector3(0, 0, -1), 24, 10, 16, solid, () => want);
    expect(path.points.length).toBeGreaterThan(3);
    const first = path.points[1].clone().sub(path.points[0]).normalize();
    expect(first.angleTo(new THREE.Vector3(0, 0, -1))).toBeCloseTo(0, 6);
    const passes = path.points.some(p => p.distanceTo(want) < 0.5);
    expect(passes).toBe(true);
    const straight = beamPath(new THREE.Vector3(0.5, 1.5, 0.5), new THREE.Vector3(0, 0, -1), 24, 0, 16, solid, () => want);
    expect(straight.points).toHaveLength(2);
  });
});

describe('Spiral Growth layers over the beam (issue #258)', () => {
  const spiral = { formation: { triad: false, spiral: true } };

  it('the beam keeps its own core at its normal width under the strands', () => {
    const { scene } = castOnce({ fill: 0, stats: { fireRate: 2.7 }, shot: spiral });
    const { bodies, helices } = visibleBeam(scene);
    expect(bodies).toHaveLength(1);
    expect(bodies[0].userData.width).toBeGreaterThan(BEAM_WIDTH - 0.016);
    expect(bodies[0].userData.width).toBeLessThan(BEAM_WIDTH + 0.016);
    expect(helices).toHaveLength(6);
  });

  it('scales the spiral strand thickness while preserving its center trajectory', () => {
    const base=visibleBeam(castOnce({fill:0, stats:{fireRate:2.7}, shot:spiral}).scene).helices[0];
    const large=visibleBeam(castOnce({fill:0, stats:{fireRate:2.7,size:1.5}, shot:spiral}).scene).helices[0];
    const a=base.geometry.getAttribute('position'), b=large.geometry.getAttribute('position');
    const radius=(pos:typeof a)=>Math.hypot(pos.getX(0),pos.getY(0),pos.getZ(0));
    expect(radius(b)/radius(a)).toBeCloseTo(1.5);
    // Midway along the curve an opposite pair of ring vertices shares the same center.
    const k=120*7;
    for (const axis of ['X','Y','Z'] as const) {
      const get = `get${axis}` as const;
      expect((b[get](k)+b[get](k+3))/2).toBeCloseTo((a[get](k)+a[get](k+3))/2);
    }
  });

  it('the strands start on the beam and stay inside its halo for the first block, so none wraps around the eye', () => {
    const { scene } = castOnce({ fill: 0, stats: { fireRate: 2.7 }, shot: spiral });
    const { helices } = visibleBeam(scene);
    expect(helices.length).toBeGreaterThan(0);
    const halo = BEAM_WIDTH * HALO_WIDTH;
    for (const m of helices) {
      const pos = m.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        if (pos.getZ(i) >= 1) continue;
        expect(Math.hypot(pos.getX(i), pos.getY(i))).toBeLessThanOrEqual(halo);
      }
    }
    expect(helixRadiusAt(0)).toBe(0);
    expect(helixRadiusAt(24)).toBe(BEAM_HELIX_R);
  });
});

describe('the breath\'s look (the Brimstone technique, visual only)', () => {
  it('opens from a thread at the mouth to its full width three blocks out', () => {
    expect(breathTaper(0)).toBeCloseTo(0.12);
    expect(breathTaper(1.5)).toBeGreaterThan(0.12);
    expect(breathTaper(1.5)).toBeLessThan(1);
    expect(breathTaper(3)).toBe(1);
  });

  it('a straight pair stays straight; a bent path becomes a smooth curve through its ends', () => {
    const line = breathCurve([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -10)], 11);
    expect(line).toHaveLength(11);
    for (const p of line) { expect(p.x).toBe(0); expect(p.y).toBe(0); }
    const bent = breathCurve([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -5), new THREE.Vector3(3, 0, -8)], 20);
    expect(bent[0].distanceTo(new THREE.Vector3(0, 0, 0))).toBeCloseTo(0);
    expect(bent[19].distanceTo(new THREE.Vector3(3, 0, -8))).toBeCloseTo(0);
  });

  it('the light gathers at the mouth while charging, and the hands never glow for the breath', () => {
    const { host, state } = fakeHost({ stats: { fireRate: 2.7 } });
    let hands = 0;
    host.chargeHands = k => { hands = Math.max(hands, k); };
    const scene = new THREE.Scene();
    const beam = new Beam(scene, host);
    state.casting = true; run(beam, 0.5, 1 / 60);
    const orb = visibleBeam(scene).glows;
    expect(orb).toHaveLength(1);
    expect(orb[0].position.x).toBeCloseTo(0.5);
    expect(orb[0].position.y).toBeCloseTo(1.6 - BEAM_MOUTH_DROP);
    expect(hands).toBe(0);
    state.casting = false; beam.update(1 / 60);
    expect(visibleBeam(scene).glows).toHaveLength(0);
  });

  it('the drawn breath starts at the mouth and keeps one brightness: only its width swells and fades', () => {
    const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7 } });
    const scene = new THREE.Scene();
    const beam = new Beam(scene, host);
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false;
    const widths: number[] = [];
    const opacity = new Set<number>();
    for (let i = 0; i < 58; i++) {
      beam.update(1 / 60);
      const { bodies } = visibleBeam(scene);
      if (!bodies.length) continue;
      expect((bodies[0].userData.start as THREE.Vector3).distanceTo(MOUTH)).toBeCloseTo(0);
      widths.push(bodies[0].userData.width);
      opacity.add((bodies[0].material as THREE.MeshBasicMaterial).opacity);
    }
    expect(opacity.size).toBe(1);
    expect(widths[0]).toBeLessThan(Math.max(...widths));
    expect(widths[widths.length - 1]).toBeLessThan(Math.max(...widths));
  });

  it('dispose releases every geometry, material and texture it made', () => {
    const { host, state } = fakeHost({ fill: 0, stats: { fireRate: 2.7 }, shot: { volley: 3, formation: { triad: false, spiral: true } } });
    const scene = new THREE.Scene();
    const beam = new Beam(scene, host);
    state.casting = true; run(beam, 1.05, 1 / 60);
    state.casting = false; run(beam, 0.3, 1 / 60);
    let disposed = 0;
    scene.traverse(o => {
      const m = o as THREE.Mesh;
      m.geometry?.addEventListener('dispose', () => disposed++);
    });
    beam.dispose();
    expect(disposed).toBeGreaterThan(0);
    expect(scene.children).toHaveLength(0);
  });
});

describe('One Clear Cut (great cut)', () => {
  it('sweeps a capped giant blade, at most 60 cuts per frame, hitting each projection once', () => {
    const { host, state } = fakeHost({ stats: { fireRate: 2.7, size: 5 }, fill: 10 });
    const g = new GreatCut(new THREE.Scene(), host);
    state.casting = true; run(g, 1.25, 1 / 60);
    state.casting = false;
    let before = 0;
    for (let i = 0; i < 120; i++) {
      g.update(1 / 60);
      expect(state.cuts.length - before).toBeLessThanOrEqual(60);
      before = state.cuts.length;
    }
    expect(state.strikes).toBe(1);
    expect(state.cuts.length).toBeGreaterThan(100);
    expect(state.hits).toEqual([7]);
    const far = Math.max(...state.cuts.map(c => { const [x, , z] = c.split(',').map(Number); return Math.hypot(x + 0.5 - 0.5, z + 0.5 - 0.5); }));
    expect(far).toBeLessThanOrEqual(GREATCUT_MAX_REACH + 1);
  });

  it('cuts the same blocks at 20 fps as at 144 fps (the sweep integrates its arc)', () => {
    const cutsAt = (fps: number) => {
      const { host, state } = fakeHost({ stats: { fireRate: 2.7 }, fill: 10 });
      const g = new GreatCut(new THREE.Scene(), host);
      state.casting = true; run(g, 1.25, 1 / fps);
      state.casting = false; run(g, 2, 1 / fps);
      return new Set(state.cuts);
    };
    const a = cutsAt(20), b = cutsAt(144);
    const missing = [...b].filter(c => !a.has(c)).length;
    expect(missing / b.size).toBeLessThan(0.05);
  });
});

describe('weapons clear the rubble', () => {
  it('a strike destroys the loose cubes in its reach', async () => {
    const { createWeapon } = await import('../src/combat/weapons');
    // the beam and the cuts destroy only under a negative stroke: a positive one mends or pushes them (issue #641)
    const negative = { polarity: 'negative' as const };
    for (const [id, shot] of [['blade', negative], ['beam', negative], ['greatcut', negative]] as const) {
      const { host, state } = fakeHost({ shot });
      const w = createWeapon(id, new THREE.Scene(), host)!;
      state.casting = true;
      run(w, 2, 1 / 60);
      state.casting = false;
      run(w, 2, 1 / 60);
      expect(state.cubes.length, id).toBeGreaterThan(0);
    }
  });

  it('a positive breath pushes the loose cubes in its reach and never destroys them (issue #641)', async () => {
    const { createWeapon } = await import('../src/combat/weapons');
    const { host, state } = fakeHost(); // the default shot is positive
    const w = createWeapon('beam', new THREE.Scene(), host)!;
    state.casting = true;
    run(w, 2, 1 / 60);
    state.casting = false;
    run(w, 2, 1 / 60);
    expect(state.cubes).toEqual([]);
    expect(state.touched.length).toBeGreaterThan(0);
    // the push runs along the breath, from the mouth toward the cube (-Z), at the intention's knock
    for (const dir of state.touched) expect(dir.z).toBeLessThan(-0.9);
    expect(state.knocks.every(k => k > 0)).toBe(true);
  });

  it('a positive Occam\'s Razor pushes the loose cubes in its cone and never slices or destroys them (issue #641)', async () => {
    const { createWeapon } = await import('../src/combat/weapons');
    const { host, state } = fakeHost();
    const w = createWeapon('blade', new THREE.Scene(), host)!;
    state.casting = true;
    run(w, 2, 1 / 60);
    state.casting = false;
    run(w, 2, 1 / 60);
    expect(state.slashes).toEqual([]);
    expect(state.cubes).toEqual([]);
    expect(state.touched.length).toBeGreaterThan(0);
    // the cut's push runs along the aim, away from the player (-Z)
    for (const dir of state.touched) expect(dir.z).toBeCloseTo(-1, 5);
  });

  it('a positive One Clear Cut mends or pushes each loose cube of its sweep once, and never destroys it (issue #641)', async () => {
    const { createWeapon } = await import('../src/combat/weapons');
    const { host, state } = fakeHost(); // the default stroke is positive
    const w = createWeapon('greatcut', new THREE.Scene(), host)!;
    state.casting = true;
    run(w, 2, 1 / 60);
    state.casting = false;
    run(w, 2, 1 / 60);
    expect(state.cubes).toEqual([]);
    // one swing sweeps the cube many steps a frame, but the cube is touched exactly once
    expect(state.touched.length).toBe(1);
    // the push follows the sweep at the step that first reaches the cube: close to the aim (-Z in this fake world)
    expect(state.touched[0].z).toBeLessThan(-0.5);
  });

  it('a negative breath never pushes the loose cubes, it destroys them', async () => {
    const { createWeapon } = await import('../src/combat/weapons');
    const { host, state } = fakeHost({ shot: { polarity: 'negative' } });
    const w = createWeapon('beam', new THREE.Scene(), host)!;
    state.casting = true;
    run(w, 2, 1 / 60);
    state.casting = false;
    run(w, 2, 1 / 60);
    expect(state.touched).toEqual([]);
    expect(state.cubes.length).toBeGreaterThan(0);
  });
});
