// The four bomb practices (docs/design/built/practices/BOMBS.md): Pressure Valve, Controlled Burn, Bolt from
// the Blue and Serendipity. They act only on blasts of the player's own bombs and missiles (both polarities),
// never on a volatile cube, an enemy's burst or another item's explosion. The item hooks run through the real
// Inventory against a host stub that records what they ask for; the emission of `bombBlast` runs through the
// real Game methods (blast, loveBlast) on a stand-in, as tests/love-bomb.test.ts does.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { DebrisSystem } from '../src/physics/debris';
import { carriedPlain, carriedFrom } from '../src/game/run-carried';
import type { GameEvents } from '../src/game/events';
import { PART_BY_ID } from '../src/content/parts';
import { choiceOffers, duplicateChoices, duplicatePractice, gainChosen, ItemPools } from '../src/items/pool';
import { SYNERGIES } from '../src/content/synergies';
import { MAT, AIR, mat } from '../src/content/materials';
import { Rng } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { seedFx } from '../src/core/fx';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
import { TouchRouter } from '../src/combat/touch-router';

const { bombPickupCue, heartPickupCue, healCue } = vi.hoisted(() => ({ bombPickupCue: vi.fn(), heartPickupCue: vi.fn(), healCue: vi.fn() }));
vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: (_, key) => key === 'bombPickup' ? bombPickupCue : key === 'heartPickup' ? heartPickupCue : key === 'heal' ? healCue : () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
});

// ───────────────────────── item hooks through the real Inventory ─────────────────────────

interface Proj { id: number; x: number; y: number; z: number }
interface Calls {
  shield: unknown[][]; igniteArea: unknown[][]; igniteFireRing: unknown[][]; pulse: unknown[][]; arc: { to: number; d: number; src: string; pol: string; branched?: boolean }[];
  spawn: unknown[][]; collect: unknown[][]; explode: unknown[][]; nearest: number[]; fan: unknown[][];
}

/** A host with the projections the test places; every call an item makes is recorded. */
function host(projections: Proj[] = [], bus = createBus()) {
  const stats = new StatSheet();
  const calls: Calls = { shield: [], igniteArea: [], igniteFireRing: [], pulse: [], arc: [], spawn: [], collect: [], explode: [], nearest: [], fan: [] };
  const api: HostApi = {
    get bus() { return bus; },
    stats: () => stats.all,
    has: id => inv.has(id),
    hasTag: t => inv.hasTag(t),
    held: () => [],
    rng: () => new Rng(3),
    materialAt: () => 0,
    damageBlock: () => true,
    repairBlock: () => false,
    explode: (...a) => { calls.explode.push(a); },
    spawnDebris: () => {},
    message: () => {},
    defer: fn => bus.defer(fn),
    heal: () => {},
    damagePlayer: () => {},
    player: () => 1,
    isPlayer: id => id === 1,
    collect: (kind, n) => { calls.collect.push([kind, n]); return true; },
    counts: () => ({ keys: 0, bombs: 0, hp: 24, maxHp: 24 }),
    spawnPickup: (kind, x, y, z) => { calls.spawn.push([kind, x, y, z]); },
    pulse: (...a) => { calls.pulse.push(a); },
    arc: (_x, _y, _z, to, d, src, pol, branched) => { calls.arc.push({ to, d, src, pol, branched }); },
    insightFan: (...args) => { calls.fan.push(args); },
    nearestProjection: (x, y, z, r, except) => {
      calls.nearest.push(r);
      let best: Proj | null = null, bd = r;
      for (const p of projections) {
        if (except.includes(p.id)) continue;
        const d = Math.hypot(p.x - x, p.y - y, p.z - z);
        if (d < bd) { bd = d; best = p; }
      }
      return best ? { id: best.id, x: best.x, y: best.y, z: best.z } : null;
    },
    actorAt: () => null,
    shove: () => {},
    freeze: () => {},
    frighten: () => {},
    igniteArea: (...a) => { calls.igniteArea.push(a); },
    igniteFireRing: (...a) => { calls.igniteFireRing.push(a); },
    shieldFire: (...a) => { calls.shield.push(a); },
    launch: () => {},
    intentsHere: () => 0,
    tagCube: () => {},
    time: () => 0, memory: () => ({}), placeBlock: () => false, consumeCopy: () => {}, playerFeet: () => ({ x: 0, y: 0, z: 0 }),
    checkpoint: () => null, setCheckpoint: () => {}, teleportPlayer: () => {}, invulnerable: () => {}, grantStatus: () => {}, burst: () => {}, chime: () => {}, convertFluid: () => 0, tempWater: () => true,
  };
  const inv = new Inventory(new Map(ITEMS.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => api);
  return { bus, stats, inv, calls };
}

/** A player bomb blast, as the game emits it (the `acted` set starts empty). */
const blast = (over: Partial<{ x: number; y: number; z: number; radius: number; polarity: 'negative' | 'positive'; source: string }> = {}) =>
  ({ x: 10.5, y: 2.5, z: 10.5, radius: 2.6, polarity: 'negative' as const, source: 'bomb', acted: new Set<string>(), ...over });

/** Emits a blast on the bus and runs the chain reactions it started, as a frame does. */
function explodeOnBus(bus: ReturnType<typeof createBus>, b: ReturnType<typeof blast>) {
  bus.emit('bombBlast', b);
  bus.flush();
}

describe('Let It Out in Time: additive bomb potency and three bombs per copy', () => {
  it('each of four allowed copies gives three bombs and adds the approved radius/power percentages', () => {
    const h = host();
    for(const factor of [1.5,1.75,2,2.25]){
      expect(h.inv.gain('pressurevalve')).not.toBeNull();
      expect(h.stats.all.bombRadius).toBeCloseTo(2.6*factor);
      expect(h.stats.all.bombDamage).toBeCloseTo(40*factor);
    }
    expect(h.calls.collect).toEqual([['bomb',3],['bomb',3],['bomb',3],['bomb',3]]);
    expect(h.inv.gain('pressurevalve')).toBeNull();
    expect(duplicateChoices(h.inv)).not.toContain('pressurevalve');
    h.inv.gain('serendipity');
    expect(h.calls.collect).toHaveLength(4);
  });

  it('has no hooks: it changes stats only, and its blasts are plain blasts', () => {
    const h = host([{ id: 5, x: 11, y: 2, z: 10.5 }]);
    h.inv.gain('pressurevalve');
    explodeOnBus(h.bus, blast());
    expect(h.calls.pulse).toEqual([]);
    expect(h.calls.arc).toEqual([]);
    expect(h.calls.igniteArea).toEqual([]);
  });
});

describe('Gather Around the Fire: fire of your own blasts', () => {
  it('is non-stackable even if a second copy is granted directly', () => {
    const h = host();
    expect(h.inv.gain('controlledburn')).not.toBeNull();
    expect(h.inv.gain('controlledburn')).toBeNull();
    expect(h.inv.items.filter(i => i.def.id === 'controlledburn')).toHaveLength(1);
  });

  it('a negative blast shields the player and defers one ground fire ring', () => {
    const h = host();
    h.inv.gain('controlledburn');
    const b = blast({ radius: 2.6 });
    explodeOnBus(h.bus, b);
    // shield: radius + 4 for 8 seconds, at the blast's centre
    expect(h.calls.shield).toEqual([[10.5, 2.5, 10.5, 2.6 + 4, 8]]);
    expect(h.calls.igniteArea).toEqual([[10, 2, 10, 2.6]]);
    expect(h.calls.igniteFireRing).toEqual([[10.5, 2.5, 10.5, 2.6]]);
    expect(h.calls.pulse).toEqual([]);
  });

  it('a love blast (positive) sets nothing alight and shields nothing', () => {
    const h = host();
    h.inv.gain('controlledburn');
    explodeOnBus(h.bus, blast({ polarity: 'positive' }));
    expect(h.calls.shield).toEqual([]);
    expect(h.calls.igniteArea).toEqual([]);
    expect(h.calls.igniteFireRing).toEqual([]);
    expect(h.calls.pulse).toEqual([]);
  });

  it('the fire work runs at the end of the frame, not inside the blast', () => {
    const h = host();
    h.inv.gain('controlledburn');
    h.bus.emit('bombBlast', blast());
    expect(h.calls.igniteFireRing).toEqual([]);
    h.bus.flush();
    expect(h.calls.igniteFireRing).toHaveLength(1);
  });
});

describe('Bolt from the Blue: lightning to up to four projections', () => {
  const near: Proj[] = [
    { id: 1, x: 13.5, y: 2, z: 10.5 },   // 3.0 from the blast
    { id: 2, x: 10.5, y: 2, z: 15.5 },   // 5.0
    { id: 3, x: 7.5, y: 2, z: 10.5 },    // 3.0
    { id: 4, x: 10.5, y: 2, z: 15.75 },  // 5.25
    { id: 5, x: 15.9, y: 2, z: 10.5 },   // 5.4, fifth in range: skipped
  ];

  it('arcs to the four nearest within radius + 3, nearest first, 6 each', () => {
    const h = host(near);
    h.inv.gain('boltfromtheblue');
    explodeOnBus(h.bus, blast());
    expect(h.calls.arc.map(a => a.to)).toEqual([1, 3, 2, 4]);
    expect(h.calls.fan).toHaveLength(0);
    expect(h.calls.arc.every(a => a.d === 6 && a.src === 'boltfromtheblue')).toBe(true);
    // the search is bounded by the blast's radius + 3
    expect(h.calls.nearest.every(r => r === 2.6 + 3)).toBe(true);
  });

  it('a projection beyond radius + 3 is never arced to', () => {
    const h = host([{ id: 9, x: 10.5, y: 2, z: 10.5 + 2.6 + 3.5 }]);
    h.inv.gain('boltfromtheblue');
    explodeOnBus(h.bus, blast());
    expect(h.calls.arc).toEqual([]);
    expect(h.calls.fan).toHaveLength(1);
  });

  it.each([1, 2])('scales one volley for %i copies without hitting a target twice', copies => {
    for (const polarity of ['positive', 'negative'] as const) {
      const h = host(Array.from({ length: 10 }, (_, id) => ({ id, x: 11 + id * 0.4, y: 2, z: 10.5 })));
      for (let i = 0; i < copies; i++) h.inv.gain('boltfromtheblue');
      explodeOnBus(h.bus, blast({ polarity }));
      expect(h.calls.arc.map(a => a.to)).toEqual(Array.from({ length: 4 + 2 * (copies - 1) }, (_, i) => i));
      expect(h.calls.arc.every(a => a.d === 6 + 2 * (copies - 1) && a.pol === polarity && a.branched === (copies > 1))).toBe(true);
      expect(h.calls.fan).toHaveLength(0);
    }
  });

  it('leaves the pool at two copies and comes back when one is lost', () => {
    const { inv } = host(), pools = new ItemPools(ITEMS);
    const def = ITEM_BY_ID.get('boltfromtheblue')!;
    expect(gainChosen(inv, pools, def.id)).not.toBeNull();
    expect(pools.isTaken(def.id)).toBe(false);
    expect(gainChosen(inv, pools, def.id)).not.toBeNull();
    expect(pools.isTaken(def.id)).toBe(true);
    expect(inv.gain(def.id)).toBeNull();
    expect(choiceOffers(ITEMS, inv, pools)).not.toContain(def.id);
    expect(duplicateChoices(inv)).not.toContain(def.id);
    expect(duplicatePractice(inv, def.id)).toBeNull();
    for (let s = 0; s < 1500; s++) {
      const full = new ItemPools(ITEMS);
      full.reconcileHeld(inv.items.map(i => i.def));
      const favour = { held: ['pressurevalve', 'controlledburn', def.id], luck: 30, rng: new Rng(s + 90000) };
      expect(full.drawRuntime('treasure', new Rng(s), undefined, favour)).not.toBe(def.id);
    }
    inv.restore([def.id, def.id, def.id]);
    expect(inv.copyCount(def.id)).toBe(2);
    inv.lose(def.id);
    pools.syncCopyCapacity(def, inv.copyCount(def.id));
    expect(pools.isTaken(def.id)).toBe(false);
  });

  it('a second copy branches the display without targets', () => {
    const h = host();
    h.inv.gain('boltfromtheblue');
    h.inv.gain('boltfromtheblue');
    explodeOnBus(h.bus, blast({ polarity: 'positive' }));
    expect(h.calls.arc).toEqual([]);
    expect(h.calls.fan).toHaveLength(1);
    expect(h.calls.fan[0]!.slice(4)).toEqual(['positive', true]);
  });

  it('the arc takes the polarity of the blast: a love explosion arcs positive', () => {
    const h = host(near);
    h.inv.gain('boltfromtheblue');
    explodeOnBus(h.bus, blast({ polarity: 'positive' }));
    expect(h.calls.arc.length).toBe(4);
    expect(h.calls.arc.every(a => a.pol === 'positive')).toBe(true);
  });
});

describe('Be Open to the Unexpected: genuine floor resource collections', () => {
  const event = (kind: GameEvents['groundPickupCollected']['kind'] = 'key', spent = false): GameEvents['groundPickupCollected'] =>
    ({ kind, spent, considered: false, duplicate: null });
  const practice = ITEM_BY_ID.get('serendipity')!;
  const run = (luck: number, kind: GameEvents['groundPickupCollected']['kind'], answers: boolean[], spent = false) => {
    const chance = vi.fn((_p: number) => answers.shift() ?? false);
    const e = event(kind, spent);
    practice.hooks![0].fn(e as never, { stats: () => ({ luck }), rng: () => ({ chance }) } as never);
    return { e, chance };
  };
  it('grants one luck and cannot be duplicated or granted a second time', () => {
    const h = host();
    expect(h.inv.gain('serendipity')).not.toBeNull();
    expect(h.stats.all.luck).toBe(1);
    expect(h.inv.gain('serendipity')).toBeNull();
    expect(duplicateChoices(h.inv)).not.toContain('serendipity');
  });
  it.each([[0,.10], [1,.15], [4,.30], [8,.50], [30,.50]])('reads current luck %s and caps at 50%%', (luck, expected) => {
    const {e,chance} = run(luck, 'key', [true]);
    expect(chance).toHaveBeenCalledTimes(1);
    expect(chance.mock.calls[0][0]).toBeCloseTo(expected);
    expect(e.duplicate).toBe('pickup');
  });
  it.each(['key', 'bomb', 'heart', 'part', 'flask'] as const)('duplicates %s with one roll and skips spent objects', kind => {
    const success = run(1, kind, [true]);
    expect(success.e.duplicate).toBe('pickup');
    expect(success.chance).toHaveBeenCalledTimes(1);
    expect(run(1, kind, [false]).e.duplicate).toBeNull();
    const spent = run(1, kind, [true], true);
    expect(spent.chance).not.toHaveBeenCalled();
    expect(spent.e.duplicate).toBeNull();
  });
  it('no old bomb-blast rewards or direct collect hook', () => {
    const h = host(); h.inv.gain('serendipity');
    explodeOnBus(h.bus, blast()); h.bus.emit('pickupCollect', {kind:'key',amount:1});
    expect(h.calls.spawn).toEqual([]);
  });
  function rig(outcome: 'pickup' | null, positive = false) {
    const h=host(); h.inv.gain('serendipity');
    h.bus.on('groundPickupCollected', { priority: 300, source:'test', fn: e => {
      if (!e.spent && outcome) { e.considered=true; e.duplicate=outcome; }
    }});
    const add=vi.fn((type,x,y,z,room,item,delay,carried,heart)=>({type,x,y,z,room,item,delay,carried,heart,taken:false}));
    const g=Object.assign(Object.create(Game.prototype), {
      bus:h.bus, inventory:h.inv, polarity:positive?'positive':'negative', solid:()=>false, pickups:{add,take:(p:any)=>{p.taken=true}},
      debris:new DebrisSystem(12,()=>false,()=>{}), bombCause:new Map(), bombBlast:new Map(), collect:vi.fn(()=>true), collectHeart:vi.fn(()=>true),
      particles:{burst:()=>{}},
    });
    return {g,add};
  }
  it('sounds once per collected bomb, not on spawning the duplicate or touching a taken pickup', () => {
    const {g,add} = rig('pickup');
    g.collect = Game.prototype.collect;
    g.player = {bombs: 0};
    bombPickupCue.mockClear();
    const p = {type:'bomb', x:1.5, y:1, z:2.5, room:7, taken:false};
    expect(g.absorbPickup(p)).toBe(true);
    expect(add).toHaveBeenCalledTimes(1);
    expect(g.absorbPickup(p)).toBe(false);
    expect(bombPickupCue).toHaveBeenCalledTimes(1);
    expect(g.absorbPickup(add.mock.results[0].value)).toBe(true);
    expect(bombPickupCue).toHaveBeenCalledTimes(2);
    expect(g.player.bombs).toBe(2);
  });
  it('red floor hearts use the reward instead of generic healing, only when they restore health', () => {
    const {g} = rig('pickup');
    g.collect = Game.prototype.collect;
    g.collectHeart = Game.prototype.collectHeart;
    g.heartFitsNow = () => g.player.hp < 24;
    Object.defineProperty(g, 'maxHp', {value:24});
    g.player = {hp:16};
    heartPickupCue.mockClear(); healCue.mockClear();
    const p = {type:'heart', heart:'red', x:1.5, y:1, z:2.5, room:7, taken:false};
    expect(g.absorbPickup(p)).toBe(true);
    expect(g.player.hp).toBeGreaterThan(16);
    expect(heartPickupCue).toHaveBeenCalledTimes(1);
    expect(healCue).not.toHaveBeenCalled();
    g.heal(24, 'potion');
    expect(g.absorbPickup({...p, taken:false})).toBe(false);
    expect(healCue).toHaveBeenCalledTimes(1);
    expect(heartPickupCue).toHaveBeenCalledTimes(1);
  });
  it('actual floor collection duplicates the exact heart, not direct grants or a second collection', () => {
    const {g,add}=rig('pickup');
    const original={type:'heart',heart:'blue',x:1.5,y:1,z:2.5,room:7,taken:false,carried:null};
    expect(g.absorbPickup(original)).toBe(true);
    expect(add).toHaveBeenCalledWith('heart',2.5,1,2.5,7,null,.5,null,'blue');
    const copy=add.mock.results[0].value;
    expect(copy.unexpectedSpent).toBe(true);
    expect(g.absorbPickup(copy)).toBe(true);
    expect(add).toHaveBeenCalledTimes(1);
    expect(g.absorbPickup(original)).toBe(false);
  });
  it('preserves meal/flask metadata and part identity across drop and save round-trip', () => {
    const {g,add}=rig('pickup');
    for (const [type,carried] of [['flask',{potion:'meal-small',iced:true,extraSeconds:3,echo:'x'}], ['part',PART_BY_ID.get('doubt.heart')!]] as const) {
      const p={type,carried,x:1.5,y:1,z:2.5,room:7,heart:'red'};
      g.afterGroundPickup(p);
      const copy=add.mock.results.at(-1)!.value;
      expect(copy.carried).toMatchObject({...carried,unexpectedSpent:true});
      const restored=carriedFrom(carriedPlain(copy.carried))!;
      const n=add.mock.calls.length;
      g.afterGroundPickup({...p,carried:restored,unexpectedSpent:undefined});
      expect(add.mock.calls.length).toBe(n);
    }
  });
  it.each([false,true])('duplicates a bomb as an inert pickup in polarity %s', positive => {
    const roll = vi.spyOn(Rng.prototype, 'chance').mockReturnValue(true);
    const {g,add}=rig(null,positive);
    g.player = {hp: 16};
    expect(g.absorbPickup({type:'bomb',heart:'red',x:1.5,y:1,z:2.5,room:7,taken:false,carried:null})).toBe(true);
    expect(g.collect).toHaveBeenCalledExactlyOnceWith('bomb',1);
    expect(add).toHaveBeenCalledWith('bomb',2.5,1,2.5,7,null,.5,null,'red');
    expect(add.mock.results[0].value.unexpectedSpent).toBe(true);
    expect(Array.from({length:g.debris.max},(_,i)=>g.debris.isAlive(i)).some(Boolean)).toBe(false);
    expect(g.player.hp).toBe(16);
    roll.mockRestore();
  });
});

describe('the four practices only act on the player\'s own bombs and missiles', () => {
  it('a volatile cube or an enemy burst is not a bomb blast: no effect from any of the four', () => {
    const h = host([{ id: 1, x: 11, y: 2, z: 10.5 }]);
    for (const id of ['pressurevalve', 'controlledburn', 'boltfromtheblue', 'serendipity']) h.inv.gain(id);
    // the explosion event (not bombBlast) is what volatile cubes and enemy bursts emit
    h.bus.emit('explosion', { x: 10.5, y: 2.5, z: 10.5, radius: 2, damage: 10, actorDamage: 8, source: 'volatile', owner: 1, cause: { origin: 'volatile', gen: 0 } });
    h.bus.flush();
    expect(h.calls.shield).toEqual([]);
    expect(h.calls.igniteArea).toEqual([]);
    expect(h.calls.pulse).toEqual([]);
    expect(h.calls.arc).toEqual([]);
    expect(h.calls.spawn).toEqual([]);
  });

  it('with all four held, a blast settles: a finite, bounded set of effects, no loop', () => {
    const h = host([{ id: 1, x: 11, y: 2, z: 10.5 }, { id: 2, x: 12, y: 2, z: 10.5 }]);
    for (const id of ['pressurevalve', 'controlledburn', 'boltfromtheblue', 'serendipity', 'serendipity']) h.inv.gain(id);
    // emitting the same blast again must not multiply effects beyond one per practice
    explodeOnBus(h.bus, blast());
    expect(h.calls.shield.length).toBe(1);
    expect(h.calls.igniteArea.length).toBe(1);
    expect(h.calls.igniteFireRing.length).toBe(1);
    expect(h.calls.pulse.length).toBe(0);
    expect(h.calls.arc.length).toBeLessThanOrEqual(4);
    expect(h.calls.spawn.length).toBeLessThanOrEqual(1);
  });
});

// ───────────────────────── the game emits bombBlast for player blasts only ─────────────────────────

/** The game methods on a stand-in with the parts `blast` and `loveBlast` read. */
function gameRig() {
  seedFx(7);
  const bus = createBus();
  const emitted: unknown[] = [];
  bus.on('bombBlast', { fn: (e: unknown) => { emitted.push(e); }, priority: 300, source: 'test' } as never);
  const g: Record<string, any> = Object.assign(Object.create(Game.prototype), {
    bus,
    player: { id: 1, body: { x: 5.5, y: 1, z: 5.5 } },
    realm: 'sky',
    debris: { max: 0, isAlive: () => false, push() {}, isBomb: () => false },
    router: Object.assign(new TouchRouter(), { blast() {} }),
    actors: { all: () => [] },
    particles: { burst() {}, hearts() {} },
    hud: { shake() {} },
    stats: { get: (k: string) => (k === 'bombRadius' ? 2.6 : k === 'bombDamage' ? 40 : 0) },
    world: { get: () => AIR, elemAt: () => 0, idx: () => 0, damaged: new Map() },
    damageBlock: () => true,
    hearPresences: () => {},
    fireShields: [] as { x: number; y: number; z: number; r: number; until: number }[],
    time: 0,
    ignite: () => false,
    breakFx: 0, breakSfx: 0, elemFx: 0, elemSfx: 0,
  });
  return { g, emitted };
}

describe('bombBlast is emitted by the game for the player\'s own blasts', () => {
  it('a player bomb blast (source bomb, owner player) emits a negative bombBlast', () => {
    const { g, emitted } = gameRig();
    g.blast({ x: 5.5, y: 1.5, z: 5.5, radius: 2.6, damage: 40, actorDamage: 8, source: 'bomb', owner: 1, cause: { origin: 'bomb', gen: 0 } });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toMatchObject({ polarity: 'negative', source: 'bomb', radius: 2.6 });
  });

  it('a missile blast emits too, with its own source', () => {
    const { g, emitted } = gameRig();
    g.blast({ x: 5.5, y: 1.5, z: 5.5, radius: 2.6, damage: 40, actorDamage: 8, source: 'missile', owner: 1, cause: { origin: 'missile', gen: 0 } });
    expect(emitted).toMatchObject([{ source: 'missile', polarity: 'negative' }]);
  });

  it('a volatile cube, an enemy burst and an item blast emit nothing', () => {
    const { g, emitted } = gameRig();
    g.blast({ x: 5.5, y: 1.5, z: 5.5, radius: 2, damage: 10, actorDamage: 8, source: 'volatile', owner: 1, cause: { origin: 'volatile', gen: 0 } });
    g.blast({ x: 5.5, y: 1.5, z: 5.5, radius: 2, damage: 10, actorDamage: 8, source: 'enemy:burnout', owner: 7, cause: { origin: 'enemy', gen: 0 } });
    g.blast({ x: 5.5, y: 1.5, z: 5.5, radius: 2, damage: 10, actorDamage: 8, source: 'bomb', owner: 7, cause: { origin: 'x', gen: 0 } });
    expect(emitted).toEqual([]);
  });

  it('a love explosion (positive) emits a positive bombBlast from either source', () => {
    const { g, emitted } = gameRig();
    g.loveBlast(5.5, 1.5, 5.5, 'bomb');
    g.loveBlast(5.5, 1.5, 5.5, 'missile');
    expect(emitted).toMatchObject([{ polarity: 'positive', source: 'bomb' }, { polarity: 'positive', source: 'missile' }]);
  });
});

describe('Gather Around the Fire: extended positive healing through Game.loveBlast', () => {
  function healingRig(held = true) {
    const { g, emitted } = gameRig();
    const h = host([], g.bus);
    if (held) h.inv.gain('controlledburn');
    g.inventory = h.inv;
    g.stats = { get: (k: string) => k === 'maxHearts' ? 3 : h.stats.get(k as keyof typeof h.stats.all) };
    g.player.hp = 8;
    g.player.body = { x: 0, y: 0, z: 0, h: 1 };
    g.repairBlock = vi.fn();
    g.loveLava = vi.fn();
    g.router.blast = vi.fn();
    const actor = (id: number, x: number, faction = 'self', kind = 'projection', hp = 8) => ({
      id, faction, hp, maxHp: 20, kind, def: 'doubt', alive: true, spawning: 0, spec: { kind },
      body: { x, y: 0, z: 0, h: 1 }, scale: 1, tags: new Set<string>(),
    });
    const core = actor(2, 1);
    const paddedCore = actor(3, 2.9);
    const ring = actor(4, 4.6);
    const far = actor(5, 4.601);
    const hostile = actor(6, 4, 'projection');
    const creature = actor(7, 4, 'neutral', 'creature');
    const healthy = actor(8, 4, 'self', 'projection', 20);
    const spawning = { ...actor(9, 4), spawning: 1 };
    const sky = actor(10, 4, 'self', 'sky');
    const actors = [core, paddedCore, ring, far, hostile, creature, healthy, spawning, sky];
    g.actors.all = () => actors;
    g.enemies = {
      get: (id: number) => actors.find(e => e.id === id),
      revealBar: vi.fn(),
      grow: vi.fn(),
    };
    return { g, emitted, h, actors, core, paddedCore, ring, far, hostile, creature };
  }

  it.each(['bomb', 'missile'] as const)('heals the core once and the outer band of a positive %s, without widening other effects', source => {
    const { g, emitted, h, actors, core, paddedCore, ring, far, hostile, creature } = healingRig();
    g.player.body.x = 4.6;
    g.loveBlast(0, 0.5, 0, source, 2.6, 40, 10);
    g.bus.flush();
    expect(g.player.hp).toBe(16);
    expect(actors.map(a => a.hp)).toEqual([13, 13, 13, 8, 8, 13, 20, 8, 8]);
    expect(g.enemies.revealBar.mock.calls).toEqual([[core], [paddedCore], [ring], [creature]]);
    expect(g.enemies.grow).not.toHaveBeenCalled();
    expect([far.hp, hostile.hp]).toEqual([8, 8]);
    expect(g.router.blast).toHaveBeenCalledExactlyOnceWith({ x: 0, y: 0.5, z: 0 }, 2.6, 'positive', true, 'explosion');
    expect(emitted).toMatchObject([{ radius: 2.6, polarity: 'positive', source }]);
    for (const calls of [g.repairBlock.mock.calls, g.loveLava.mock.calls]) {
      expect(calls.length).toBeGreaterThan(0);
      expect(calls.every(([x, y, z]: [number, number, number]) => Math.hypot(x + 0.5, y, z + 0.5) <= 2.6)).toBe(true);
    }
    expect(h.calls.shield).toEqual([]);
    expect(h.calls.igniteArea).toEqual([]);
    expect(h.calls.igniteFireRing).toEqual([]);
  });

  it.each([[true, 0, 16], [true, 4.601, 8], [false, 0, 16], [false, 4, 8]] as const)(
    'held=%s, player distance %s: uses the normal heal once within the applicable radius',
    (held, distance, expected) => {
      const { g, ring, core } = healingRig(held);
      g.player.body.x = distance;
      const heal = vi.spyOn(g, 'heal');
      g.loveBlast(0, 0.5, 0, 'bomb');
      expect(g.player.hp).toBe(expected);
      expect(heal).toHaveBeenCalledTimes(expected === 16 ? 1 : 0);
      expect(core.hp).toBe(12);
      expect(ring.hp).toBe(held ? 12 : 8);
    },
  );
});

describe('fire shields (Gather Around the Fire): the player is not hurt by a blast\'s fire near it', () => {
  it('a shield covers its radius for its seconds and then ends', () => {
    const { g } = gameRig();
    g.shieldFire(10, 2, 10, 6, 8);
    expect(g.fireShielded(10, 2, 13)).toBe(true);          // 3 away, inside
    expect(g.fireShielded(10, 2, 17)).toBe(false);         // 7 away, outside
    g.time = 7.9;
    expect(g.fireShielded(10, 2, 13)).toBe(true);
    g.time = 8.1;
    expect(g.fireShielded(10, 2, 13)).toBe(false);
  });

  it('only the last eight shields are kept, and non-finite values are refused', () => {
    const { g } = gameRig();
    for (let i = 0; i < 12; i++) g.shieldFire(i, 0, 0, 1, 8);
    expect(g.fireShields).toHaveLength(8);
    g.shieldFire(NaN, 0, 0, 1, 8);
    expect(g.fireShields).toHaveLength(8);
  });

  it('igniteArea takes a fractional radius: blocks within it catch, blocks beyond it do not', () => {
    const flammable = Object.values(MAT).find(id => mat(id).flammable)!;
    const { g } = gameRig();
    const lit: number[][] = [];
    g.world = { get: () => flammable, elemAt: () => 0, idx: () => 0, damaged: new Map() };
    g.elements = { kindle: (x: number, y: number, z: number) => { lit.push([x, y, z]); return true; } };
    g.igniteArea(0, 0, 0, 2.6);
    expect(lit.some(([x, y, z]) => x === 2 && y === 0 && z === 0)).toBe(true);     // 2 away
    expect(lit.some(([x, y, z]) => x === 3 && y === 0 && z === 0)).toBe(false);    // 3 away: beyond 2.6
    expect(lit.every(([x, y, z]) => x * x + y * y + z * z <= 2.6 * 2.6 + 1e-9)).toBe(true);
  });
});


describe('symbolic block bomb routing', () => {
  it.each(['negative', 'positive'] as const)('uses the ordinary %s bomb path without spending ammunition', polarity => {
    const { g } = gameRig();
    g.player.bombs = 7;
    const negative = vi.spyOn(g, 'explode').mockImplementation(() => {});
    const positive = vi.spyOn(g, 'loveBlast').mockImplementation(() => {});
    const api = g.makeApi();
    api.symbolicBomb(5, 1, 5, 2.2, 15.4, 1.1, polarity);
    expect(g.player.bombs).toBe(7);
    if (polarity === 'positive') {
      expect(positive).toHaveBeenCalledWith(5, 1, 5, 'bomb', 2.2, 15.4, expect.any(Number));
      expect(negative).not.toHaveBeenCalled();
    } else {
      expect(negative).toHaveBeenCalledWith(5, 1, 5, 2.2, 15.4, 'bomb', 1, expect.any(Number));
      expect(positive).not.toHaveBeenCalled();
    }
  });
});


describe('symbolic block bomb stat modifiers', () => {
  it.each(['negative', 'positive'] as const)('scales the hardness-derived blast by player bomb stats for %s', polarity => {
    const { g } = gameRig();
    g.stats = { get: (name: string) => name === 'bombRadius' ? 3.4 : name === 'bombDamage' ? 64 : 0 };
    const negative = vi.spyOn(g, 'explode').mockImplementation(() => {});
    const positive = vi.spyOn(g, 'loveBlast').mockImplementation(() => {});
    g.makeApi().symbolicBomb(5, 1, 5, 2.2, 15.4, 1.1, polarity);
    const call = (polarity === 'positive' ? positive : negative).mock.calls[0];
    const r = polarity === 'positive' ? call[4] : call[3];
    const d = polarity === 'positive' ? call[5] : call[4];
    expect(r).toBeCloseTo(2.2 * 3.4 / 2.6);
    expect(d).toBeCloseTo(15.4 * 64 / 40);
  });
});
