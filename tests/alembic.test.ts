// The alembic brews being parts with negative intentions and plant/mineral-only mixes with positive ones.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { brew, BREWS, BULB, feed, hit, HIT_GAP, newAlembic, tick, tickLabs, type Alembic } from '../src/game/alembic';
import { createBus, type GameEvents } from '../src/game/events';
import { AIR, MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { Intents, intentFromStats } from '../src/combat/intents';
import { Beam, GreatCut, type WeaponHost } from '../src/combat/weapons';
import type { Polarity } from '../src/combat/polarity';
import { TouchRouter } from '../src/combat/touch-router';
import { BASE_STATS } from '../src/core/stats';
import { t, setLocale } from '../src/i18n';
import { alembicOutput } from '../src/game/alembic-output';

// game.ts makes no canvas or audio at load, but it reads matchMedia at module load; the sound
// module is silenced so that the real Game methods below can run in node.
vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

describe('the alembic bulb', () => {
  it('takes three things from the hand and refuses a fourth', () => {
    const a = newAlembic();
    expect([feed(a, 1), feed(a, 2), feed(a, PARTS[0])]).toEqual(['fed', 'fed', 'fed']);
    expect(a.bulb).toHaveLength(BULB);
    expect(feed(a, 3)).toBe('full');
    expect(a.bulb).toHaveLength(BULB);
  });

  it('a positive intention on a loaded bulb brews: one brew is spent and what was fed is gone', () => {
    const a = newAlembic();
    feed(a, 1);
    expect(hit(a, 'positive')).toBe('brew');
    expect(a.brews).toBe(BREWS - 1);
    expect(a.bulb).toEqual([]);
  });

  it('a mixture containing a part needs a negative intention; the wrong one preserves its contents', () => {
    const a = newAlembic();
    feed(a, 1);
    feed(a, PARTS[1]);
    expect(hit(a, 'positive')).toBe('needs-negative');
    expect(a.brews).toBe(BREWS);
    expect(a.bulb).toEqual([1, PARTS[1]]);
    tick(a, HIT_GAP);
    expect(hit(a, 'negative')).toBe('brew');
    expect(a.brews).toBe(BREWS - 1);
  });

  it('a block-only mixture needs a positive intention; a negative one preserves its contents', () => {
    const a = newAlembic();
    feed(a, MAT.grass);
    feed(a, MAT.dirt);
    expect(hit(a, 'negative')).toBe('needs-positive');
    expect(a.bulb).toEqual([MAT.grass, MAT.dirt]);
    expect(a.brews).toBe(BREWS);
    tick(a, HIT_GAP);
    expect(hit(a, 'positive')).toBe('brew');
  });

  it('an intention on an empty bulb does nothing and spends nothing', () => {
    const a = newAlembic();
    expect(hit(a, 'positive')).toBe('empty');
    tick(a, HIT_GAP);
    expect(hit(a, 'negative')).toBe('empty');
    expect(a.brews).toBe(BREWS);
  });

  it('three brews per run, then the alembic goes cold and takes nothing more', () => {
    const a = newAlembic();
    for (let i = 0; i < BREWS; i++) {
      expect(feed(a, i)).toBe('fed');
      tick(a, HIT_GAP);
      expect(hit(a, 'positive')).toBe('brew');
      tick(a, HIT_GAP);
    }
    expect(a.brews).toBe(0);
    expect(feed(a, 9)).toBe('cold');
    expect(a.bulb).toEqual([]);
    tick(a, HIT_GAP);
    expect(hit(a, 'positive')).toBe('cold');
  });

  it('counts one intention per HIT_GAP, so a swing or a beam tick does not brew twice', () => {
    const a = newAlembic();
    feed(a, 1);
    feed(a, 2);
    expect(hit(a, 'positive')).toBe('brew');
    feed(a, 3);
    expect(hit(a, 'positive')).toBe('cool');
    expect(a.bulb).toHaveLength(1);
    tick(a, HIT_GAP / 2);
    expect(hit(a, 'positive')).toBe('cool');
    tick(a, HIT_GAP / 2);
    expect(hit(a, 'positive')).toBe('brew');
    expect(a.brews).toBe(BREWS - 2);
  });
});

describe('the brew event', () => {
  const heart = (source: string) => PARTS.find(p => p.source === source && p.kind === 'heart')!;
  const listen = () => {
    const bus = createBus();
    const seen: GameEvents['brew'][] = [];
    bus.on('brew', { priority: 200, source: 'test', fn: e => { seen.push({ ...e }); } });
    return { bus, seen };
  };

  it('a negative brew emits the potion the bulb resolves to, where the alembic stands, and returns its flask', () => {
    const { bus, seen } = listen();
    const a = newAlembic();
    feed(a, heart('panic'));
    const out = brew(a, 'negative', bus, 4, 5, 6);
    expect(out).toEqual({ result: 'brew', flask: { potion: 'ember-tonic' } });
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ potion: 'ember-tonic', iced: false, contents: 1, x: 4, y: 5, z: 6 });
  });

  it('says when ice kept the brew cold', () => {
    const { bus, seen } = listen();
    const a = newAlembic();
    feed(a, heart('panic'));
    feed(a, MAT.ice);
    expect(brew(a, 'negative', bus, 0, 0, 0).flask).toEqual({ potion: 'ember-tonic', iced: true });
    expect(seen[0]).toMatchObject({ iced: true, contents: 2 });
  });

  it('wrong polarity, an empty bulb, a cold alembic or a hit inside the gap emit nothing', () => {
    const { bus, seen } = listen();
    const a = newAlembic();
    feed(a, heart('panic'));
    expect(brew(a, 'positive', bus, 0, 0, 0)).toEqual({ result: 'needs-negative', flask: null });
    expect(a.bulb).toHaveLength(1);
    a.bulb = [];
    tick(a, HIT_GAP);
    expect(brew(a, 'positive', bus, 0, 0, 0)).toEqual({ result: 'empty', flask: null });
    feed(a, 1);
    expect(brew(a, 'positive', bus, 0, 0, 0).result).toBe('cool');
    a.brews = 0;
    tick(a, HIT_GAP);
    expect(brew(a, 'positive', bus, 0, 0, 0).result).toBe('cold');
    expect(seen).toEqual([]);
  });

  it('a fourth brew is refused whatever the bulb holds', () => {
    const { bus, seen } = listen();
    const a = newAlembic();
    for (let i = 0; i < BREWS + 1; i++) {
      feed(a, heart('panic'));
      brew(a, 'negative', bus, 0, 0, 0);
      tick(a, HIT_GAP);
    }
    expect(seen).toHaveLength(BREWS);
    expect(a.brews).toBe(0);
  });
});

describe('the alembic ticks once, however many tiles hold it', () => {
  it('a laboratory registered under two tiles cools at the normal rate', () => {
    const lab = newAlembic();
    hit(lab, 'positive');
    tickLabs([lab, lab], 0.2);
    expect(lab.cool).toBeCloseTo(HIT_GAP - 0.2);
  });
});

describe('the alembic under the love-shot and under Remember Breathing (three items)', () => {
  // The real wiring, not a copy of it. Game is loaded from game.ts and its methods run on a
  // stand-in object (Object.create(Game.prototype)) that holds only what they read: the real
  // makeWeaponHost builds the weapons' host (its `answer` line included), the real hitLab brews,
  // and the real intentHitsBlock answers the love-shot. Only the world, the alembic's tiles and the
  // player's eye are faked. The alembic is the only solid thing here: two adjacent tiles two blocks in front
  // of the player, who stands at (0.5, 0, 0.5) and looks down -Z.
  const LAB = '0,1,-2';
  const at = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const heart = PARTS.find(p => p.kind === 'heart')!;
  const flesh = PARTS.find(p => p.kind === 'flesh')!;
  const mind = PARTS.find(p => p.kind === 'mind')!;

  type GameInternals = {
    makeWeaponHost(): WeaponHost;
    intentHitsBlock(hit: { x: number; y: number; z: number }, mining: number, polarity: Polarity): boolean;
  };
  let Game: typeof import('../src/game/game').Game;
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    try {
      ({ Game } = await import('../src/game/game'));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  function rig(polarity: Polarity, bulb: readonly (typeof heart)[] = [heart, flesh, mind]) {
    const bus = createBus();
    const seen: GameEvents['brew'][] = [];
    bus.on('brew', { priority: 200, source: 'test', fn: e => { seen.push({ ...e }); } });
    const lab = newAlembic();
    for (const item of bulb) expect(feed(lab, item)).toBe('fed');

    const world = {
      get: (x: number, y: number, z: number) => y===0?MAT.stone:((at(x, y, z) === LAB || at(x - 1, y, z) === LAB) ? MAT.alembic : AIR),
      idx: (x: number, y: number, z: number) => at(x, y, z),
      damaged: new Set<string>(),
    };
    const hud = { toast: vi.fn(), toastDrinkHint: vi.fn(), shake: () => {} };
    const pickups = { add: vi.fn((..._args: unknown[]) => ({})), launch: vi.fn() };

    const g = Object.assign(Object.create(Game.prototype), {
      world,
      inventory: { has: () => false },
      labs: new Map<string, Alembic>([[world.idx(0, 1, -2), lab]]),
      bus,
      polarity,
      router: new TouchRouter(),
      stroke: undefined,
      strikeDebris: 0,
      player: { body: {x:.5,y:1,z:.5}, eye: new THREE.Vector3(0.5, 1.6, 0.5), forward: new THREE.Vector3(0, 0, -1) },
      elementAt: () => null,
      stats: { all: BASE_STATS },
      input: { held: () => state.casting },
      hands: { holding: false, fire: () => {}, charge: () => {}, holdUp: () => {} },
      enemies: { list: [], clearProjectiles: () => {} },
      particles: { burst: () => {} },
      pickups,
      hud,
      room: 0,
      solid: (x: number, y: number, z: number) => world.get(x, y, z) !== AIR,
      clearCubesIn: () => {},
      touchCubesIn: () => {},
    });
    const state = { casting: false };

    const host = (g as unknown as GameInternals).makeWeaponHost();
    const intents = new Intents(new THREE.Scene(), {
      solid: (x, y, z) => at(x, y, z) === LAB,
      hitBlock: (h, spec) => (g as unknown as GameInternals).intentHitsBlock(h, spec.mining, spec.polarity),
      tier: () => 0,
      debrisAt: () => -1,
      hitDebris: () => {},
      enemyAt: () => -1,
      hitEnemy: () => {},
      splash: () => {},
      hit: () => {},
      nearestBlock: () => null,
      nearestEnemy: () => null,
    });
    const beam = new Beam(new THREE.Scene(), host);
    // One Clear Cut: Remember Breathing with Occam's Razor, the great cut that also replaces the shot
    const cut = new GreatCut(new THREE.Scene(), host);

    const shoot = () => {
      intents.fire(intentFromStats(BASE_STATS, g.polarity), new THREE.Vector3(0.5, 1.4, 0.5), new THREE.Vector3(0, 0, -1), new THREE.Vector3());
      for (let t = 0; t < 1; t += 1 / 60) intents.update(1 / 60);
    };
    const fireBeam = () => {
      state.casting = true;
      for (let t = 0; t < 3; t += 1 / 60) beam.update(1 / 60);
      state.casting = false;
      for (let t = 0; t < 1.5; t += 1 / 60) beam.update(1 / 60);
    };
    const fireGreatCut = () => {
      state.casting = true;
      for (let t = 0; t < 3; t += 1 / 60) cut.update(1 / 60);
      state.casting = false;
      for (let t = 0; t < 1.5; t += 1 / 60) cut.update(1 / 60);
    };
    return { g, lab, seen, hud, pickups, shoot, fireBeam, fireGreatCut };
  }

  it('a hit on the condenser and one on the hearth brew only once from the same bulb', () => {
    const { g, seen, lab, pickups } = rig('negative');
    const real = g as unknown as GameInternals;
    real.intentHitsBlock({ x: 1, y: 1, z: -2 }, 1, 'negative');
    real.intentHitsBlock({ x: 0, y: 1, z: -2 }, 1, 'negative');
    expect(seen).toHaveLength(1);
    expect(pickups.add).toHaveBeenCalledTimes(1);
    expect(pickups.launch).toHaveBeenCalledExactlyOnceWith(expect.anything(),0,2.1,.38);
    expect(pickups.add.mock.calls[0].slice(0, 4)).toEqual(['flask', .5, 1.05, -.5]);
    expect(lab.brews).toBe(BREWS - 1);
    expect(lab.bulb).toEqual([]);
  });

  it('a blocked alembic output keeps the ingredients and brew charge', () => {
    const r=rig('negative');
    r.g.solid=()=>true;
    r.shoot();
    expect(r.hud.toast).toHaveBeenCalledWith('lab.blockedOutput');
    expect(r.lab.bulb).toHaveLength(3);
    expect(r.lab.brews).toBe(BREWS);
    expect(r.seen).toHaveLength(0);
    expect(r.pickups.add).not.toHaveBeenCalled();
  });

  it('the negative shot brews three fed items once, and the bulb is empty after it', () => {
    const r = rig('negative');
    r.shoot();
    expect(r.seen).toHaveLength(1);
    expect(r.pickups.add).toHaveBeenCalledTimes(1);
    expect(r.pickups.add.mock.calls[0][7]).toEqual({ potion: 'lucid-cordial' });
    expect(r.pickups.add.mock.calls[0].slice(0, 4)).toEqual(['flask', .5, 1.05, -.5]);
    expect(r.lab.bulb).toEqual([]);
    expect(r.lab.brews).toBe(BREWS - 1);
  });

  it('the brew notice names the potion it made, in the player\'s language', () => {
    const r = rig('negative');
    r.shoot();
    expect(r.hud.toastDrinkHint).toHaveBeenCalledTimes(1);
    expect(r.hud.toastDrinkHint).toHaveBeenCalledWith('lab.brewed', { name: t('potion.lucid-cordial.name'), left: 1, total: BREWS });
  });

  it('the notice names the potion the bulb makes, not a fixed one', () => {
    const r = rig('negative', [flesh, flesh]);
    r.shoot();
    expect(r.pickups.add.mock.calls[0][7]).toEqual({ potion: 'restoring-draught' });
    expect(r.hud.toastDrinkHint).toHaveBeenCalledWith('lab.brewed', expect.objectContaining({ name: t('potion.restoring-draught.name') }));
  });

  it('Remember Breathing brews the same three fed items once, however many beam ticks land', () => {
    const r = rig('negative');
    r.fireBeam();
    // the beam's other ticks land inside the hit gap: they count for nothing
    expect(r.seen).toHaveLength(1);
    expect(r.pickups.add).toHaveBeenCalledTimes(1);
    expect(r.pickups.add.mock.calls[0][7]).toEqual({ potion: 'lucid-cordial' });
    expect(r.pickups.add.mock.calls[0].slice(0, 4)).toEqual(['flask', .5, 1.05, -.5]);
    expect(r.lab.bulb).toEqual([]);
    expect(r.lab.brews).toBe(BREWS - 1);
  });

  it('One Clear Cut (Remember Breathing with Occam\'s Razor) brews the same three items once', () => {
    const r = rig('negative');
    r.fireGreatCut();
    expect(r.seen).toHaveLength(1);
    expect(r.pickups.add).toHaveBeenCalledTimes(1);
    expect(r.lab.bulb).toEqual([]);
    expect(r.lab.brews).toBe(BREWS - 1);
  });

  it('positive shots and beams reject parts without consuming them', () => {
    const shot = rig('positive');
    shot.shoot();
    expect(shot.hud.toast).toHaveBeenCalledWith('lab.needsNegative');
    expect(shot.seen).toEqual([]);
    expect(shot.pickups.add).not.toHaveBeenCalled();
    expect(shot.lab.brews).toBe(BREWS);
    expect(shot.lab.bulb).toHaveLength(3);

    const beam = rig('positive');
    beam.fireBeam();
    expect(beam.hud.toast).toHaveBeenCalledWith('lab.needsNegative');
    expect(beam.seen).toEqual([]);
    expect(beam.lab.bulb).toHaveLength(3);
  });

});


describe('tree alembics', () => {
  it('can brew repeatedly without exhausting or serializing infinity', () => {
    const a = newAlembic(true);
    for (let i = 0; i < 12; i++) {
      expect(feed(a, 1)).toBe('fed');
      expect(hit(a, 'positive')).toBe('brew');
      tick(a, HIT_GAP);
    }
    expect(a.brews).toBe(BREWS);
    expect(Number.isFinite(a.brews)).toBe(true);
  });
});


describe('alembic clarity and reachable output', () => {
  it('localizes a maximum rather than a recipe requirement at every count', () => {
    for(const n of [0,1,2,3]) {
      setLocale('es');
      expect(t('lab.fed',{n,total:BULB})).toBe('En el alambique: '+n+' / máx. 3');
      setLocale('en');
      expect(t('lab.fed',{n,total:BULB})).toBe('In the alembic: '+n+' / max. 3');
    }
  });
  it('two clouds work; a third ordinary block is not silently discarded', () => {
    for(const [items,potion] of [
      [[MAT.cloud,MAT.cloud],'skyward-draught'],
      [[MAT.cloud,MAT.cloud,MAT.stone],'plain-tonic'],
      [[MAT.cloud,MAT.cloud,MAT.ice],'skyward-draught'],
    ] as const) {
      const a=newAlembic();
      for(const item of items) feed(a,item);
      expect(brew(a,'positive',createBus(),0,1,0).flask?.potion).toBe(potion);
      expect(a.brews).toBe(BREWS-1);
    }
  });
  it('chooses a supported clear side closest to the standing player', () => {
    const solid=(x:number,y:number,z:number)=>y===0 || y===1&&z===0&&(x===0||x===1);
    const output=alembicOutput(0,1,0,{x:.5,y:1,z:2},{solid,element:()=>false});
    expect(output).toEqual({x:.5,y:1.05,z:1.5,vx:0,vz:.38});
  });
  it('does not use a blocked, wet or unsupported side; accepts a clear alternative', () => {
    const solid=(x:number,y:number,z:number)=>y===0&&x!==2 || y===1&&(z===0&&x>=0&&x<=1||z===1&&x===0);
    const output=alembicOutput(0,1,0,{x:.5,y:1,z:2},{solid,element:(x,_y,z)=>z===1&&x===1});
    expect(output).not.toBeNull();
    expect(output!.z).not.toBe(1.5);
    expect(output!.x).not.toBe(2.5);
  });
  it('a wholly blocked station has no safe output instead of dropping into a wall', () => {
    expect(alembicOutput(0,1,0,{x:.5,y:1,z:2},{solid:()=>true,element:()=>false})).toBeNull();
  });
});
