// The fire practices (Inner Fire, Firewalking, Stolen Fire) and the fire synergy Hearth, driven through the real
// inventory and event bus, with a fake ItemApi that records what the hooks ask the game to do.
// Fire is a damage kind 'fire' whose source is the element: 'fire' (4 points) or 'lava' (8 points).

import { describe, expect, it } from 'vitest';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { Rng } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus, type IntentSpec } from '../src/game/events';
import { duplicateChoices } from '../src/items/pool';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
import { FIRE_SEED } from '../src/content/items/prometheus';
import { hearthCastingStats } from '../src/combat/hearth';
import { BURNING } from '../src/content/items/tummo';

function intent(polarity: 'negative' | 'positive' = 'negative'): IntentSpec {
  return {
    damage: 4, polarity, mining: 3, knock: 1, speed: 20, flight: 1, gravity: 0, radius: 0.2, pierce: 0, pierceTier: 0,
    phase: 0, color: 0, tags: new Set(), volley: 1, bounces: 0, homing: 0, homingTarget: 'block',
  };
}

function setup(ids: string[]) {
  const bus = createBus();
  const stats = new StatSheet();
  const rec = {
    time: 0, hp: 16, maxHp: 24, room: 'dungeon:1', realProjection: true,
    heals: [] as number[], pulses: [] as { x: number; y: number; z: number; r: number; d: number; src: string }[],
    ignites: [] as { x: number; y: number; z: number; r: number }[],
  };
  const api = {
    get bus() { return bus; },
    stats: () => stats.all,
    has: () => false, hasTag: () => false, held: () => [],
    rng: () => new Rng(1),
    time: () => rec.time,
    runTime: () => rec.time,
    projectionRoom: () => rec.realProjection ? rec.room : null,
    memory: () => ({}),
    materialAt: () => 0, damageBlock: () => true, explode: () => {}, spawnDebris: () => {},
    message: () => {}, defer: (fn: () => void) => bus.defer(fn),
    heal: (n: number, src?: string) => { rec.heals.push(n); if (src === 'prometheus') rec.hp=Math.min(rec.maxHp,rec.hp+n*4); },
    damagePlayer: () => {}, player: () => 1, isPlayer: (id: number) => id === 1,
    collect: () => true,
    counts: () => ({ keys: 0, bombs: 0, hp: rec.hp, maxHp: rec.maxHp }),
    spawnPickup: () => {},
    pulse: (x: number, y: number, z: number, r: number, d: number, _k: number, _c: number, src: string) => { rec.pulses.push({ x, y, z, r, d, src }); },
    arc: () => {}, nearestProjection: () => null,
    actorAt: () => ({ x: 5, y: 2, z: 5 }),
    shove: () => {}, freeze: () => {}, frighten: () => {},
    igniteArea: (x: number, y: number, z: number, r: number) => { rec.ignites.push({ x, y, z, r }); },
    launch: () => {}, intentsHere: () => 0, tagCube: () => {},
  } as unknown as HostApi;
  const inv = new Inventory(new Map(ITEMS.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => api);
  for (const id of ids) inv.gain(id);
  return { bus, stats, inv, rec };
}

const actorDamage = (source: string, targetKind: 'player' | 'projection' = 'player', amount = 4) => ({
  target: targetKind === 'player' ? 1 : 7, targetKind, def: targetKind === 'player' ? 'player' : 'doubt', amount, kind: 'fire' as const,
  source, owner: 'world' as never, knockback: 0, polarity: null,
});

describe('Inner Fire (tummo)', () => {
  it('tags a negative intention as burning and tints it with the fire palette', () => {
    const { bus } = setup(['tummo']);
    const ev = bus.emit('fire', { intent: intent() });
    expect(ev.intent.tags.has(BURNING)).toBe(true);
    expect(ev.intent.color).not.toBe(0);
  });

  it('sets flammable blocks within one block of a negative hit on fire', () => {
    const { bus, rec } = setup(['tummo']);
    const i = intent();
    i.tags.add(BURNING);
    bus.emit('intentHit', { kind: 'block', target: 0, x: 4, y: 2, z: 3, nx: 1, ny: 0, nz: 0, vx: 0, vy: 0, vz: 0, intent: i });
    expect(rec.ignites).toEqual([{ x: 3, y: 2, z: 3, r: 1 }]);
  });

  it('deals +1.5 fire damage to projections in a small sphere on a negative hit, and not on a positive one', () => {
    const { bus, rec } = setup(['tummo']);
    const neg = intent();
    neg.tags.add(BURNING);
    bus.emit('intentHit', { kind: 'actor', target: 7, x: 5, y: 2, z: 5, nx: 0, ny: 0, nz: 0, vx: 0, vy: 0, vz: 0, intent: neg });
    expect(rec.pulses).toEqual([{ x: 5, y: 2, z: 5, r: 0.6, d: 1.5, src: 'tummo' }]);

    const pos = intent('positive');
    pos.tags.add(BURNING);
    bus.emit('intentHit', { kind: 'actor', target: 7, x: 5, y: 2, z: 5, nx: 0, ny: 0, nz: 0, vx: 0, vy: 0, vz: 0, intent: pos });
    bus.emit('intentHit', { kind: 'block', target: 0, x: 4, y: 2, z: 3, nx: 1, ny: 0, nz: 0, vx: 0, vy: 0, vz: 0, intent: pos });
    expect(rec.pulses).toHaveLength(1);
    expect(rec.ignites).toHaveLength(0);
  });

  it('halves fire damage to the player, and never lava', () => {
    const { bus } = setup(['tummo']);
    expect(bus.emit('actorDamage', actorDamage('fire', 'player', 4)).amount).toBe(2);
    expect(bus.emit('actorDamage', actorDamage('lava', 'player', 8)).amount).toBe(8);
    expect(bus.emit('actorDamage', actorDamage('fire', 'projection', 4)).amount).toBe(4);
  });

  it('ignores intentions it did not tag', () => {
    const { bus, rec } = setup(['tummo']);
    bus.emit('intentHit', { kind: 'block', target: 0, x: 4, y: 2, z: 3, nx: 1, ny: 0, nz: 0, vx: 0, vy: 0, vz: 0, intent: intent() });
    expect(rec.ignites).toHaveLength(0);
  });
});

describe('Stay Calm (firewalking)', () => {
  it('refuses another copy and a legacy duplicate save cannot increase heal strength or room cap', () => {
    const { bus, rec, inv } = setup(['firewalking']);
    expect(inv.gain('firewalking')).toBeNull();
    inv.restore(['firewalking', 'firewalking', 'firewalking']);
    expect(inv.items.map(i => i.def.id)).toEqual(['firewalking']);
    for (const t of [0, 0.1, 2.9, 3, 6, 9, 12]) {
      rec.time = t;
      expect(bus.emit('actorDamage', actorDamage('fire')).cancelled).toBe(true);
    }
    expect(rec.heals).toEqual([0.5, 0.5, 0.5, 0.5]);
    expect(bus.emit('actorDamage', actorDamage('lava', 'player', 8)).cancelled).toBe(false);
  });

  it('retains the approved exact icon, chakra and body tags', () => {
    const item = ITEM_BY_ID.get('firewalking')!;
    expect(item.icon.rows).toHaveLength(48);
    expect(item.tags).toEqual(['solar', 'will', 'fire']);
  });

  it('cancels fire damage to the player, but not lava', () => {
    const { bus } = setup(['firewalking']);
    expect(bus.emit('actorDamage', actorDamage('fire')).cancelled).toBe(true);
    const lava = bus.emit('actorDamage', actorDamage('lava', 'player', 8));
    expect(lava.cancelled).toBe(false);
    expect(lava.amount).toBe(8);
  });

  it('leaves projections to the element as before', () => {
    const { bus } = setup(['firewalking']);
    expect(bus.emit('actorDamage', actorDamage('fire', 'projection')).cancelled).toBe(false);
  });

  it('heals a quarter heart every 3 seconds while in fire', () => {
    const { bus, rec } = setup(['firewalking']);
    bus.emit('actorDamage', actorDamage('fire'));
    expect(rec.heals).toEqual([0.5]);
    rec.time = 1; bus.emit('actorDamage', actorDamage('fire'));
    rec.time = 2.9; bus.emit('actorDamage', actorDamage('fire'));
    expect(rec.heals).toHaveLength(1);
    rec.time = 3; bus.emit('actorDamage', actorDamage('fire'));
    expect(rec.heals).toHaveLength(2);
  });

  it('heals at most one heart (8 points) per room, and the room resets it', () => {
    const { bus, rec } = setup(['firewalking']);
    for (const t of [0, 3, 6, 9, 12, 15]) { rec.time = t; bus.emit('actorDamage', actorDamage('fire')); }
    expect(rec.heals).toHaveLength(4);
    expect(rec.heals.reduce((a, b) => a + b, 0) * 4).toBe(8);
    bus.emit('roomEnter', { room: 2, floor: 1, type: 'normal', template: 'x', firstVisit: true });
    rec.time = 18; bus.emit('actorDamage', actorDamage('fire'));
    expect(rec.heals).toHaveLength(5);
  });

  it('spends neither the timer nor the room cap at full health', () => {
    const { bus, rec } = setup(['firewalking']);
    rec.hp = rec.maxHp;
    bus.emit('actorDamage', actorDamage('fire'));
    rec.hp = 16;
    bus.emit('actorDamage', actorDamage('fire'));
    expect(rec.heals).toEqual([0.5]);
  });
});

describe('Respecting Boundaries (prometheus)', () => {
  it.each([[1,.2],[2,.25],[3,1/3],[4,.5]])('one seed roll at copy count %s, at the approved chance, size only once', (copies, chance) => {
    const { bus, inv }=setup(Array(copies).fill('prometheus'));
    let seeds=0;
    const shots=9000;
    for (let n=0;n<shots;n++) {
      const ev=bus.emit('fire',{intent:intent()});
      if (ev.intent.tags.has(FIRE_SEED)) { seeds++; expect(ev.intent.radius).toBeCloseTo(.28); }
      else expect(ev.intent.radius).toBeCloseTo(.2);
    }
    expect(seeds/shots).toBeGreaterThan(chance-.025);
    expect(seeds/shots).toBeLessThan(chance+.025);
    if(copies===4) { expect(inv.gain('prometheus')).toBeNull(); expect(duplicateChoices(inv)).not.toContain('prometheus'); }
  });

  it('bursts a negative seed on a projection (1.6 blocks, 5 damage) and ignites within 1.5 blocks', () => {
    const { bus, rec } = setup(['prometheus','prometheus','prometheus','prometheus']);
    const seed = intent();
    seed.tags.add(FIRE_SEED);
    bus.emit('intentHit', { kind: 'actor', target: 7, x: 5, y: 2, z: 5, nx: 0, ny: 0, nz: 0, vx: 0, vy: 0, vz: 0, intent: seed });
    expect(rec.pulses).toEqual([{ x: 5, y: 2, z: 5, r: 1.6, d: 5, src: 'prometheus' }]);
    expect(rec.ignites).toEqual([{ x: 5, y: 2, z: 5, r: 1.5 }]);
  });

  it('bursts on a block at the cell the seed came from', () => {
    const { bus, rec } = setup(['prometheus']);
    const seed = intent();
    seed.tags.add(FIRE_SEED);
    bus.emit('intentHit', { kind: 'block', target: 0, x: 4, y: 2, z: 3, nx: 0, ny: 1, nz: 0, vx: 0, vy: 0, vz: 0, intent: seed });
    expect(rec.ignites).toEqual([{ x: 4, y: 1, z: 3, r: 1.5 }]);
    expect(rec.pulses[0]).toMatchObject({ r: 1.6, d: 5 });
  });

  it('does not burst a positive seed (positive intentions only mend)', () => {
    const { bus, rec } = setup(['prometheus']);
    const seed = intent('positive');
    seed.tags.add(FIRE_SEED);
    bus.emit('intentHit', { kind: 'actor', target: 7, x: 5, y: 2, z: 5, nx: 0, ny: 0, nz: 0, vx: 0, vy: 0, vz: 0, intent: seed });
    expect(rec.pulses).toHaveLength(0);
    expect(rec.ignites).toHaveLength(0);
  });
  describe('warmth allowance per unique projection room', () => {
    const positiveSeed = () => { const i = intent('positive'); i.tags.add(FIRE_SEED); return i; };
    const hit = (bus: ReturnType<typeof setup>['bus'], kind: 'actor'|'block'|'cube'='actor') =>
      bus.emit('intentHit', { kind, target: 7, x: 5, y: 2, z: 5, nx: 0, ny: 0, nz: 0, vx: 0, vy: 0, vz: 0, intent: positiveSeed() });

    it.each([1,2,3,4])('gives two quarter hearts per copy per room, copy count %s', copies => {
      const {bus,rec}=setup(Array(copies).fill('prometheus'));
      rec.maxHp=100; rec.hp=1;
      for(let k=0;k<12;k++){rec.time=k*5;hit(bus);}
      expect(rec.heals).toHaveLength(2*copies);
      expect(rec.heals.every(n=>n===.5)).toBe(true);
      rec.room='dungeon:2'; rec.time=60;hit(bus);expect(rec.heals).toHaveLength(2*copies+1);
      rec.room='dungeon:1';rec.time=65;hit(bus);expect(rec.heals).toHaveLength(2*copies+1);
    });
    it('never rolls a wall, cube, creature, or non-real projection hit into warmth', () => {
      const {bus,rec}=setup(['prometheus']);
      rec.time=0;hit(bus,'block'); rec.time=5;hit(bus,'cube');
      rec.realProjection=false;rec.time=10;hit(bus);
      expect(rec.heals).toHaveLength(0);
      rec.realProjection=true;rec.time=15;hit(bus);
      expect(rec.heals).toEqual([.5]);
    });
    it('keeps the five-second gap and does not spend the allowance at full health', () => {
      const {bus,rec}=setup(['prometheus']);
      rec.hp=rec.maxHp; rec.time=0;hit(bus);
      rec.hp=12;rec.time=1;hit(bus);rec.time=5;hit(bus);
      expect(rec.heals).toEqual([.5]);
      rec.time=6;hit(bus);rec.time=12;hit(bus);
      expect(rec.heals).toEqual([.5,.5]);
    });
    it('room change hooks and saved memory cannot renew a room already used', () => {
      const source=setup(['prometheus']);source.rec.maxHp=100;
      for(const t of [0,5]){source.rec.time=t;hit(source.bus);}
      const saved=source.inv.memoryState();
      const restored=setup(['prometheus']);restored.rec.maxHp=100;
      restored.inv.restoreMemory(saved);restored.rec.time=10;
      restored.bus.emit('floorEnter',{depth:2,arrival:{x:0,y:0,z:0}});
      restored.bus.emit('placeChange',{from:'dungeon:a',to:'dungeon:b'});
      restored.bus.emit('roomEnter',{room:1,floor:0,type:'normal',template:'test',firstVisit:false});
      hit(restored.bus);expect(restored.rec.heals).toHaveLength(0);
      restored.rec.room='dungeon:2';hit(restored.bus);expect(restored.rec.heals).toEqual([.5]);
    });
  });

});

describe('Hearth (fire synergy)', () => {
  it('is active with three fire practices, and Kindling counts', () => {
    const { inv } = setup(['kindling', 'tummo', 'firewalking']);
    expect(inv.synergiesActive.map(s => s.id)).toContain('hearth');
  });

  it('is not active with two', () => {
    const { inv } = setup(['kindling', 'tummo']);
    expect(inv.synergiesActive.map(s => s.id)).not.toContain('hearth');
  });

  it('adds no persistent stats and does not heal from Stolen Fire bursts', () => {
    const plain = setup(['tummo', 'prometheus']);
    const { stats, bus, rec } = setup(['tummo', 'prometheus', 'firewalking']);
    expect(stats.get('damage')).toBe(plain.stats.get('damage'));
    expect(stats.get('fireRate')).toBe(plain.stats.get('fireRate'));
    bus.emit('burst', { x: 1, y: 1, z: 1, radius: 2.5, damage: 4, source: 'prometheus' });
    expect(rec.heals).toHaveLength(0);
  });

  it('protects the player without Stay Calm but never cancels lava or enemy damage', () => {
    const { bus, inv } = setup(['tummo', 'prometheus', 'controlledburn']);
    expect(inv.synergiesActive.map(s => s.id)).toContain('hearth');
    expect(bus.emit('actorDamage', actorDamage('fire')).cancelled).toBe(true);
    expect(bus.emit('actorDamage', actorDamage('lava')).cancelled).toBe(false);
    expect(bus.emit('actorDamage', actorDamage('fire', 'projection')).cancelled).toBe(false);
  });

  it('multiplies casting only while touching fire and only with the synergy', () => {
    const { stats } = setup(['tummo', 'prometheus', 'controlledburn']);
    const on = hearthCastingStats(stats.all, true, true);
    expect(on.damage).toBeCloseTo(stats.all.damage * 1.75);
    expect(on.fireRate).toBeCloseTo(stats.all.fireRate * 1.25);
    expect(hearthCastingStats(stats.all, true, false)).toBe(stats.all);
    expect(hearthCastingStats(stats.all, false, true)).toBe(stats.all);

  });

});

describe('the fire practices in the catalogue', () => {
  it('are path practices with the fire tag and quality', () => {
    for (const id of ['tummo', 'firewalking', 'prometheus']) {
      const d = ITEM_BY_ID.get(id);
      expect(d, id).toBeDefined();
      expect(d!.tags).toContain('fire');
      expect(d!.pools).toEqual({ treasure: 1 });
    }
    expect(ITEM_BY_ID.get('tummo')!.quality).toBe(2);
    expect(ITEM_BY_ID.get('firewalking')!.quality).toBe(2);
    expect(ITEM_BY_ID.get('prometheus')!.quality).toBe(3);
  });
});
