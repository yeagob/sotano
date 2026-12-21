import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { MAT, AIR } from '../src/content/materials';
import resonance from '../src/content/items/resonance';
import { SYNERGIES } from '../src/content/synergies';
import { Rng } from '../src/core/rng';
import { BASE_STATS, StatSheet, type StatName } from '../src/core/stats';
import { createBus, type GameBus, type GameEvents } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import { choiceOffers, duplicateChoices, duplicatePractice, gainChosen, isDuplicable, ItemPools } from '../src/items/pool';
import { ACTOR_EVENTS, defineItem, defineSynergy, hook, type HostApi, type ItemDef, type SynergyDef } from '../src/items/types';

const T = { quality: 0 as const, icon: { rows: [], palette: {} }, effect: '' };

function setup(catalog: readonly ItemDef[] = ITEMS, synergies: readonly SynergyDef[] = SYNERGIES) {
  const bus: GameBus = createBus();
  const stats = new StatSheet();
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn),
    heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => new Rng(1), message: () => {},
    has: (id: string) => inv.has(id), toast: () => {},
    consumeCopy: () => {}, playerFeet: () => ({ x: 0, y: 0, z: 0 }), checkpoint: () => null, setCheckpoint: () => {},
    teleportPlayer: () => {}, invulnerable: () => {}, grantStatus: () => {}, burst: () => {}, chime: () => {},
  } as unknown as HostApi;
  const inv = new Inventory(new Map(catalog.map(i => [i.id, i])), synergies, stats, () => bus, () => api);
  return { bus, stats, inv, api };
}

describe('Let It Flow', () => {
  it('keeps additive movement, multiplies jump height and no longer affects cadence', () => {
    const { inv, stats } = setup(ITEMS, []);
    stats.add({ stat: 'moveSpeed', layer: 'add', value: 0.2, source: 'other' });
    stats.add({ stat: 'jump', layer: 'mul', value: 2, source: 'other' });
    const before = { ...stats.all };
    expect(inv.gain('flow')).not.toBeNull();
    expect(stats.get('moveSpeed')).toBeCloseTo(before.moveSpeed + 0.3);
    expect(stats.get('jump')).toBeCloseTo(before.jump * 1.15);
    expect(stats.get('fireRate')).toBe(before.fireRate);
    expect(inv.gain('flow')).toBeNull();
    inv.restore(['flow', 'flow']);
    expect(inv.items.map(i => i.def.id)).toEqual(['flow']);
  });

  it('Choice grants the first copy and later pool, Twinning and Reflecting offers exclude it', () => {
    const { inv } = setup(ITEMS, []);
    const pools = new ItemPools(ITEMS);
    const flow = ITEM_BY_ID.get('flow')!;
    expect(choiceOffers(ITEMS, inv, pools)).toContain('flow');
    expect(gainChosen(inv, pools, 'flow')?.instance.def).toBe(flow);
    expect(pools.isTaken('flow')).toBe(true);
    expect(choiceOffers(ITEMS, inv, pools)).not.toContain('flow');
    expect(gainChosen(inv, pools, 'flow')).toBeNull();
    expect(duplicateChoices(inv)).not.toContain('flow');
    expect(duplicatePractice(inv, 'flow')).toBeNull();
    expect(isDuplicable(flow)).toBe(false); // Reflecting uses this same eligibility for room targets.
  });
});

describe('Mindful Focus copies', () => {
  it('adds half the preceding excavation and Force bonuses on every extra copy', () => {
    const { inv, stats } = setup(ITEMS, []);
    const multipliers = [[1.5, 1.2], [1.75, 1.3], [1.875, 1.35], [1.9375, 1.375]];
    for (const [mining, force] of multipliers) {
      expect(inv.gain('deepfocus')).not.toBeNull();
      expect(stats.get('mining')).toBeCloseTo(BASE_STATS.mining * mining, 9);
      expect(stats.get('damage')).toBeCloseTo(BASE_STATS.damage * force, 9);
    }
    const saved = inv.serialize();
    inv.restore(saved);
    expect(stats.get('mining')).toBeCloseTo(BASE_STATS.mining * 1.9375, 9);
    inv.loseCopy(inv.items[0].uid);
    expect(stats.get('damage')).toBeCloseTo(BASE_STATS.damage * 1.35, 9);
    expect(inv.statsWithoutPractice('deepfocus')?.damage).toBe(BASE_STATS.damage);
  });

  it('multiplies its combined bonus with independently sourced modifiers', () => {
    const { inv, stats } = setup(ITEMS, []);
    stats.add({ stat: 'damage', layer: 'mul', value: 2, source: 'other' });
    inv.gain('deepfocus');
    inv.gain('deepfocus');
    expect(stats.get('damage')).toBeCloseTo(BASE_STATS.damage * 1.3 * 2, 9);
  });
});

describe('item catalogue', () => {
  it('has unique ids, shared with no synergy', () => {
    const ids = ITEMS.map(i => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SYNERGIES) expect(ids).not.toContain(s.id);
    expect(new Set(SYNERGIES.map(s => s.id)).size).toBe(SYNERGIES.length);
  });

  it('every synergy requirement names a real item or a tag some item has', () => {
    const tags = new Set(ITEMS.flatMap(i => i.tags ?? []));
    for (const s of SYNERGIES) for (const r of s.requires) {
      if (typeof r === 'string') expect(ITEM_BY_ID.has(r), `${s.id} requires ${r}`).toBe(true);
      else expect(tags.has(r.tag), `${s.id} requires tag ${r.tag}`).toBe(true);
    }
  });

  it('every suppress points at an existing item hook, and synergy hooks have ids', () => {
    for (const s of SYNERGIES) {
      for (const key of s.suppress ?? []) {
        const [item, hookId] = key.split('.');
        expect(ITEM_BY_ID.get(item)?.hooks?.some(h => h.id === hookId), `${s.id} suppresses ${key}`).toBe(true);
      }
      for (const h of s.hooks ?? []) expect(h.id, `${s.id} has a hook without id`).toBeTruthy();
    }
  });

  it('no hook is suppressed by two different synergies', () => {
    const owners = new Map<string, string[]>();
    for (const s of SYNERGIES) for (const k of s.suppress ?? []) owners.set(k, [...(owners.get(k) ?? []), s.id]);
    for (const [key, list] of owners) expect(list, `${key} suppressed by ${list.join(', ')}`).toHaveLength(1);
  });
});

describe('inventory practice statistics comparison', () => {
  it('uses the real stat layers, copies, clamps, debuffs and other sources without mutating state', () => {
    const { inv, stats, bus } = setup();
    stats.add({ stat: 'reach', layer: 'add', value: 1, source: 'external' });
    inv.gain('selfefficacy'); inv.gain('selfefficacy');
    const snapshot = JSON.stringify(inv.serialize());
    const hooks = JSON.stringify(bus.dump());
    const live = { ...stats.all };
    const before = inv.statsWithoutPractice('selfefficacy')!;
    expect(before.reach).toBe(5);
    expect(live.reach).toBe(7);
    expect(stats.all).toEqual(live);
    expect(JSON.stringify(inv.serialize())).toBe(snapshot);
    expect(JSON.stringify(bus.dump())).toBe(hooks);
    expect(inv.statsWithoutPractice('absent')).toBeNull();
  });

  it('accounts for synergies lost when the selected practice is absent', () => {
    const a = defineItem({ id: 'a', name: 'A', description: '', pools: {}, color: 0, ...T, tags: ['x'], stats: [{ stat: 'damage', layer: 'add', value: 2 }] });
    const b = defineItem({ id: 'b', name: 'B', description: '', pools: {}, color: 0, ...T, tags: ['x'] });
    const two = defineSynergy({ id: 'two_x', name: '', description: '', requires: [{ tag: 'x', count: 2 }], stats: [{ stat: 'damage', layer: 'mul', value: 2 }] });
    const { inv, stats } = setup([a, b], [two]);
    inv.gain('a'); inv.gain('b');
    expect(stats.get('damage')).toBe(11);
    expect(inv.statsWithoutPractice('a')!.damage).toBe(3.5);
    expect(inv.statsWithoutPractice('b')!.damage).toBe(5.5);
  });

  it('reflects penalties and effective caps instead of displaying raw bonuses', () => {
    const { inv, stats } = setup();
    stats.add({ stat: 'reach', layer: 'add', value: 100, source: 'external' });
    inv.gain('kaizen');
    expect(stats.get('reach')).toBe(24);
    expect(inv.statsWithoutPractice('kaizen')!.reach).toBe(24);
    inv.gain('consumerism');
    expect(inv.statsWithoutPractice('consumerism')!.throw).toBe(1);
    expect(stats.get('throw')).toBe(0.85);
  });
});

describe('inventory', () => {
  it('applies stats, and losing the item leaves no residue (stats, hooks, deferred)', () => {
    const { bus, stats, inv } = setup();
    const before = { stats: { ...stats.all }, hooks: JSON.stringify(bus.dump()), pending: bus.pending };
    for (const item of ITEMS) {
      inv.gain(item.id);
      if (item.harmful) inv.restore([]); // Only a new run removes an accepted burden.
      else inv.lose(item.id);
      expect(stats.all).toEqual(before.stats);
      expect(JSON.stringify(bus.dump())).toBe(before.hooks);
      expect(bus.pending).toBe(before.pending);
    }
  });

  it('reports the stat changes of a pickup', () => {
    const { inv } = setup();
    const r = inv.gain('stoic')!;
    expect(r.changes.find(c => c.stat === 'damage')).toEqual({ stat: 'damage', from: 3.5, to: 5.5 });
  });

  it('keeps effects from other sources on the same sheet', () => {
    const { stats, inv } = setup();
    stats.add({ stat: 'moveSpeed', layer: 'mul', value: 0.5, source: 'curse:slow' });
    inv.gain('flow');
    inv.lose('flow');
    expect(stats.get('moveSpeed')).toBe(0.5);
  });

  it('switches synergies on and off, and suppression replaces the item hook', () => {
    const { bus, inv } = setup();
    inv.gain('habitstack');
    expect(bus.dump().blockBreak.map(h => h.id)).toEqual(['habitstack.spread']);
    const r = inv.gain('exposure')!;
    expect(r.newSynergies.map(s => s.id)).toEqual(['flooding']);
    expect(bus.dump().blockBreak.map(h => h.id)).toEqual(['flooding.shatter']);
    inv.lose('exposure');
    expect(bus.dump().blockBreak.map(h => h.id)).toEqual(['habitstack.spread']);
  });

  it('supports tag requirements with counts', () => {
    const a = defineItem({ id: 'a', name: 'A', description: '', pools: {}, color: 0, ...T, tags: ['x'] });
    const b = defineItem({ id: 'b', name: 'B', description: '', pools: {}, color: 0, ...T, tags: ['x'] });
    const two = defineSynergy({ id: 'two_x', name: '', description: '', requires: [{ tag: 'x', count: 2 }],
      stats: [{ stat: 'luck', layer: 'add', value: 1 }] });
    const { stats, inv } = setup([a, b], [two]);
    inv.gain('a');
    expect(stats.get('luck')).toBe(0);
    inv.gain('b');
    expect(stats.get('luck')).toBe(1);
  });

  it('runs onGain once, never on rebuild or restore', () => {
    let n = 0;
    const once = defineItem({ id: 'once', name: '', description: '', pools: {}, color: 0, ...T, onGain: () => { n++; } });
    const other = defineItem({ id: 'other', name: '', description: '', pools: {}, color: 0, ...T });
    const { inv } = setup([once, other], []);
    inv.gain('once');
    inv.gain('other');
    inv.rebuild();
    inv.restore(inv.serialize());
    expect(n).toBe(1);
  });

  it('a throwing hook is logged and skipped, not fatal', () => {
    const bad = defineItem({ id: 'bad', name: '', description: '', pools: {}, color: 0, ...T,
      hooks: [
        hook('jump', () => { throw new Error('boom'); }, { id: 'oops' }),
        hook('jump', e => { e.velocity = 99; }, { id: 'ok', priority: 60 }),
      ] });
    const { bus, inv } = setup([bad], []);
    inv.gain('bad');
    const err = console.error; console.error = () => {};
    const ev = bus.emit('jump', { velocity: 1 });
    console.error = err;
    expect(ev.velocity).toBe(99);
  });

  it('serialize then restore gives the same stats', () => {
    const a = setup(), b = setup();
    ['stoic', 'deepfocus', 'secondbrain', 'stoic'].forEach(id => a.inv.gain(id));
    b.inv.restore(a.inv.serialize());
    expect(b.stats.all).toEqual(a.stats.all);
  });
});

describe('hands', () => {
  it('a new run starts with two hands: two blocks carried', () => {
    expect(BASE_STATS.carry).toBe(2);
    expect(new StatSheet().get('carry')).toBe(2);
  });

  it('carry items add to the two hands, and losing one returns the count', () => {
    const { stats, inv } = setup();
    inv.gain('secondbrain');
    expect(Math.floor(stats.get('carry'))).toBe(3);
    inv.gain('senecaletters');
    expect(Math.floor(stats.get('carry'))).toBe(6);
    inv.lose('senecaletters');
    expect(Math.floor(stats.get('carry'))).toBe(3);
    inv.lose('secondbrain');
    expect(Math.floor(stats.get('carry'))).toBe(2);
  });

  it('two items are held in acquisition order, and losing one leaves the other', () => {
    const { inv } = setup();
    inv.gain('secondbrain');
    inv.gain('stoic');
    expect(inv.items.map(i => i.def.id)).toEqual(['secondbrain', 'stoic']);
    inv.lose('secondbrain');
    expect(inv.items.map(i => i.def.id)).toEqual(['stoic']);
  });
});

describe('split damage', () => {
  it('damage items do not dig faster, and mining items do not hurt more', () => {
    const { stats, inv } = setup();
    inv.gain('meditations');
    expect(stats.get('damage')).toBeGreaterThan(BASE_STATS.damage);
    expect(stats.get('mining')).toBe(BASE_STATS.mining);
    const b = setup();
    b.inv.gain('taoteching');
    expect(b.stats.get('mining')).toBeCloseTo(BASE_STATS.mining * 1.5);
    expect(b.stats.get('damage')).toBe(BASE_STATS.damage);
  });
});

describe('resonance', () => {
  it('each other intention in the room adds 1% damage to the one fired', () => {
    const fire = resonance.hooks!.find(h => h.event === 'fire')!;
    const busy = { damage: 10 };
    fire.fn({ intent: busy } as never, { intentsHere: () => 5 } as never);
    expect(busy.damage).toBeCloseTo(10.5);
    const alone = { damage: 10 };
    fire.fn({ intent: alone } as never, { intentsHere: () => 0 } as never);
    expect(alone.damage).toBe(10);
  });
});

describe('pools', () => {
  it('reserve deterministically, without repeats, and runtime draws skip reserved items', () => {
    const slots = Array.from({ length: 6 }, (_, i) => ({ key: String(i), pool: 'treasure' as const }));
    const p1 = new ItemPools(ITEMS), p2 = new ItemPools(ITEMS);
    p1.reserve(slots, new Rng(3)); p2.reserve(slots, new Rng(3));
    const a = slots.map(s => p1.reservedFor(s.key)), b = slots.map(s => p2.reservedFor(s.key));
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(6);
    for (let i = 0; i < 5; i++) expect(a).not.toContain(p1.drawRuntime('treasure', new Rng(i)));
  });
});

// The "everything is a stat or an event" contract: every event must be emitted by the game and
// every stat must be read somewhere outside its definition, otherwise items cannot affect it.
describe('contract', () => {
  const src = (dir: string): string[] => readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? src(p) : p.endsWith('.ts') ? [p] : [];
  });
  const code = src('src')
    .filter(p => !p.includes('content') && !p.endsWith('stats.ts') && !p.endsWith(join('game', 'events.ts')))
    .map(p => readFileSync(p, 'utf8')).join('\n');
  const eventNames = Object.keys({
    fire: 0, strike: 0, blockDamage: 0, blockBreak: 0, blockPlace: 0, touchBlock: 0, headBump: 0, explosion: 0, touchCube: 0, kick: 0, throw: 0,
<<<<<<< HEAD
    looseCubeHit: 0, drop: 0, debrisImpact: 0, jump: 0, land: 0, doorOpen: 0, chestOpen: 0, pickupCollect: 0, itemGained: 0, roomEnter: 0, floorEnter: 0, placeChange: 0, pageReached: 0, bookSectionReached: 0, outerPracticeCollected: 0, journeyCloudGlide: 0,
    blockLoot: 0, bombPlace: 0, missileLaunch: 0, actorDamage: 0, contact: 0, actorDeath: 0, factionChange: 0, heal: 0, death: 0, enemySpawn: 0, roomClear: 0,
=======
    looseCubeHit: 0, drop: 0, debrisImpact: 0, jump: 0, land: 0, doorOpen: 0, chestOpen: 0, pickupCollect: 0, itemGained: 0, roomEnter: 0, floorEnter: 0, pageReached: 0, bookSectionReached: 0, outerPracticeCollected: 0, journeyCloudGlide: 0,
    blockLoot: 0, bombPlace: 0, missileLaunch: 0, playerHeartLoss: 0, actorDamage: 0, contact: 0, actorDeath: 0, factionChange: 0, heal: 0, death: 0, enemySpawn: 0, roomClear: 0,
>>>>>>> origin/develop
    ignite: 0, materialReact: 0, elementEnter: 0, elementLeave: 0, intentElement: 0, doorBreak: 0, polarityChange: 0, intentHit: 0, intentBounce: 0, bombBlast: 0,
    brew: 0, drink: 0, heartLost: 0, berserkChange: 0, bossOvercome: 0, deityWon: 0, egoGateOpened: 0, meditationComplete: 0, meditationAnother: 0, cook: 0,
    playerDied: 0, surfaceEnter: 0, hellEntered: 0, blockPlaced: 0, bookBack: 0, bedrockTouch: 0, treeStory: 0, completionPart: 0, burst: 0,
    projectionConverted: 0, projectionDestroyed: 0, synergyOn: 0, presenceMet: 0, branchPracticesAll: 0, illumination: 0, bestiaryComplete: 0, wormDismount: 0, wormKilled: 0, chakrasAll: 0, bossCurrentAscent: 0, photoPanelFull: 0, treeReconciled: 0,
      secretRoomEntered: 0, secretBreathingAcquired: 0,
  } satisfies Record<keyof GameEvents, 0>);

  it('no content sets keepTags (cube chains would outlive their cause; see ACTORS.md §1)', () => {
    const content = src(join('src', 'content')).map(p => readFileSync(p, 'utf8')).join('\n');
    expect(content).not.toMatch(/keepTags\s*=\s*true/);
  });

  it('no item changes mining with the add layer (mining is absolute: adds need a rebalance)', () => {
    for (const i of [...ITEMS, ...SYNERGIES]) for (const m of i.stats ?? []) {
      expect(m.stat === 'mining' && m.layer === 'add', `${i.id} adds to mining`).toBe(false);
    }
  });

  it('hooks on actor events say which actors they are for', () => {
    for (const d of [...ITEMS, ...SYNERGIES]) for (const h of d.hooks ?? []) {
      if ((ACTOR_EVENTS as readonly string[]).includes(h.event)) expect(h.target, `${d.id}: hook on ${h.event} needs a target`).toBeDefined();
    }
  });

  it('every game event has an emit site', () => {
    for (const e of eventNames) expect(code, `no emit('${e}')`).toMatch(new RegExp(`emit\\('${e}'`));
  });

  it('every stat is read by the game', () => {
    for (const s of Object.keys(BASE_STATS) as StatName[]) {
      if (s === 'luck') continue; // no luck-based effects yet (documented in ITEMS.md)
      expect(code, `stat ${s} is never read`).toMatch(new RegExp(`(get\\('${s}'\\)|\\.${s}\\b)`));
    }
  });
});

describe('crate provenance and same-material chains (#1062)', () => {
  for (const flooding of [false, true]) {
    it(`matches original and copied crates in both directions (flooding: ${flooding})`, () => {
      for (const [broken, neighbour] of [[MAT.crate, MAT.affirmedcrate], [MAT.affirmedcrate, MAT.crate]]) {
        const { bus, inv, api } = setup();
        const hits: number[][] = [];
        api.materialAt = (x, y, z) => x === 1 && y === 0 && z === 0 ? neighbour : AIR;
        api.damageBlock = (x, y, z, amount) => { hits.push([x, y, z, amount]); return true; };
        inv.gain('habitstack');
        if (flooding) inv.gain('exposure');
        bus.emit('blockBreak', { x: 0, y: 0, z: 0, material: broken, kind: 'intent', source: 'test', spawnDebris: false });
        bus.flush();
        expect(hits).toEqual([[1, 0, 0, flooding ? 999 : 2.4]]);
      }
    });
  }
});    looseCubeHit: 0, drop: 0, debrisImpact: 0, jump: 0, land: 0, doorOpen: 0, chestOpen: 0, pickupCollect: 0, itemGained: 0, roomEnter: 0, floorEnter: 0, placeChange: 0, pageReached: 0, bookSectionReached: 0, outerPracticeCollected: 0, journeyCloudGlide: 0,
    blockLoot: 0, bombPlace: 0, missileLaunch: 0, playerHeartLoss: 0, actorDamage: 0, contact: 0, actorDeath: 0, factionChange: 0, heal: 0, death: 0, enemySpawn: 0, roomClear: 0,
ect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { MAT, AIR } from '../src/content/materials';
import resonance from '../src/content/items/resonance';
import { SYNERGIES } from '../src/content/synergies';
import { Rng } from '../src/core/rng';
import { BASE_STATS, StatSheet, type StatName } from '../src/core/stats';
import { createBus, type GameBus, type GameEvents } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import { choiceOffers, duplicateChoices, duplicatePractice, gainChosen, isDuplicable, ItemPools } from '../src/items/pool';
import { ACTOR_EVENTS, defineItem, defineSynergy, hook, type HostApi, type ItemDef, type SynergyDef } from '../src/items/types';

const T = { quality: 0 as const, icon: { rows: [], palette: {} }, effect: '' };

function setup(catalog: readonly ItemDef[] = ITEMS, synergies: readonly SynergyDef[] = SYNERGIES) {
  const bus: GameBus = createBus();
  const stats = new StatSheet();
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn),
    heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => new Rng(1), message: () => {},
    has: (id: string) => inv.has(id), toast: () => {},
    consumeCopy: () => {}, playerFeet: () => ({ x: 0, y: 0, z: 0 }), checkpoint: () => null, setCheckpoint: () => {},
    teleportPlayer: () => {}, invulnerable: () => {}, grantStatus: () => {}, burst: () => {}, chime: () => {},
  } as unknown as HostApi;
  const inv = new Inventory(new Map(catalog.map(i => [i.id, i])), synergies, stats, () => bus, () => api);
  return { bus, stats, inv, api };
}

describe('Let It Flow', () => {
  it('keeps additive movement, multiplies jump height and no longer affects cadence', () => {
    const { inv, stats } = setup(ITEMS, []);
    stats.add({ stat: 'moveSpeed', layer: 'add', value: 0.2, source: 'other' });
    stats.add({ stat: 'jump', layer: 'mul', value: 2, source: 'other' });
    const before = { ...stats.all };
    expect(inv.gain('flow')).not.toBeNull();
    expect(stats.get('moveSpeed')).toBeCloseTo(before.moveSpeed + 0.3);
    expect(stats.get('jump')).toBeCloseTo(before.jump * 1.15);
    expect(stats.get('fireRate')).toBe(before.fireRate);
    expect(inv.gain('flow')).toBeNull();
    inv.restore(['flow', 'flow']);
    expect(inv.items.map(i => i.def.id)).toEqual(['flow']);
  });

  it('Choice grants the first copy and later pool, Twinning and Reflecting offers exclude it', () => {
    const { inv } = setup(ITEMS, []);
    const pools = new ItemPools(ITEMS);
    const flow = ITEM_BY_ID.get('flow')!;
    expect(choiceOffers(ITEMS, inv, pools)).toContain('flow');
    expect(gainChosen(inv, pools, 'flow')?.instance.def).toBe(flow);
    expect(pools.isTaken('flow')).toBe(true);
    expect(choiceOffers(ITEMS, inv, pools)).not.toContain('flow');
    expect(gainChosen(inv, pools, 'flow')).toBeNull();
    expect(duplicateChoices(inv)).not.toContain('flow');
    expect(duplicatePractice(inv, 'flow')).toBeNull();
    expect(isDuplicable(flow)).toBe(false); // Reflecting uses this same eligibility for room targets.
  });
});

describe('Mindful Focus copies', () => {
  it('adds half the preceding excavation and Force bonuses on every extra copy', () => {
    const { inv, stats } = setup(ITEMS, []);
    const multipliers = [[1.5, 1.2], [1.75, 1.3], [1.875, 1.35], [1.9375, 1.375]];
    for (const [mining, force] of multipliers) {
      expect(inv.gain('deepfocus')).not.toBeNull();
      expect(stats.get('mining')).toBeCloseTo(BASE_STATS.mining * mining, 9);
      expect(stats.get('damage')).toBeCloseTo(BASE_STATS.damage * force, 9);
    }
    const saved = inv.serialize();
    inv.restore(saved);
    expect(stats.get('mining')).toBeCloseTo(BASE_STATS.mining * 1.9375, 9);
    inv.loseCopy(inv.items[0].uid);
    expect(stats.get('damage')).toBeCloseTo(BASE_STATS.damage * 1.35, 9);
    expect(inv.statsWithoutPractice('deepfocus')?.damage).toBe(BASE_STATS.damage);
  });

  it('multiplies its combined bonus with independently sourced modifiers', () => {
    const { inv, stats } = setup(ITEMS, []);
    stats.add({ stat: 'damage', layer: 'mul', value: 2, source: 'other' });
    inv.gain('deepfocus');
    inv.gain('deepfocus');
    expect(stats.get('damage')).toBeCloseTo(BASE_STATS.damage * 1.3 * 2, 9);
  });
});

describe('item catalogue', () => {
  it('has unique ids, shared with no synergy', () => {
    const ids = ITEMS.map(i => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SYNERGIES) expect(ids).not.toContain(s.id);
    expect(new Set(SYNERGIES.map(s => s.id)).size).toBe(SYNERGIES.length);
  });

  it('every synergy requirement names a real item or a tag some item has', () => {
    const tags = new Set(ITEMS.flatMap(i => i.tags ?? []));
    for (const s of SYNERGIES) for (const r of s.requires) {
      if (typeof r === 'string') expect(ITEM_BY_ID.has(r), `${s.id} requires ${r}`).toBe(true);
      else expect(tags.has(r.tag), `${s.id} requires tag ${r.tag}`).toBe(true);
    }
  });

  it('every suppress points at an existing item hook, and synergy hooks have ids', () => {
    for (const s of SYNERGIES) {
      for (const key of s.suppress ?? []) {
        const [item, hookId] = key.split('.');
        expect(ITEM_BY_ID.get(item)?.hooks?.some(h => h.id === hookId), `${s.id} suppresses ${key}`).toBe(true);
      }
      for (const h of s.hooks ?? []) expect(h.id, `${s.id} has a hook without id`).toBeTruthy();
    }
  });

  it('no hook is suppressed by two different synergies', () => {
    const owners = new Map<string, string[]>();
    for (const s of SYNERGIES) for (const k of s.suppress ?? []) owners.set(k, [...(owners.get(k) ?? []), s.id]);
    for (const [key, list] of owners) expect(list, `${key} suppressed by ${list.join(', ')}`).toHaveLength(1);
  });
});

describe('inventory practice statistics comparison', () => {
  it('uses the real stat layers, copies, clamps, debuffs and other sources without mutating state', () => {
    const { inv, stats, bus } = setup();
    stats.add({ stat: 'reach', layer: 'add', value: 1, source: 'external' });
    inv.gain('selfefficacy'); inv.gain('selfefficacy');
    const snapshot = JSON.stringify(inv.serialize());
    const hooks = JSON.stringify(bus.dump());
    const live = { ...stats.all };
    const before = inv.statsWithoutPractice('selfefficacy')!;
    expect(before.reach).toBe(5);
    expect(live.reach).toBe(7);
    expect(stats.all).toEqual(live);
    expect(JSON.stringify(inv.serialize())).toBe(snapshot);
    expect(JSON.stringify(bus.dump())).toBe(hooks);
    expect(inv.statsWithoutPractice('absent')).toBeNull();
  });

  it('accounts for synergies lost when the selected practice is absent', () => {
    const a = defineItem({ id: 'a', name: 'A', description: '', pools: {}, color: 0, ...T, tags: ['x'], stats: [{ stat: 'damage', layer: 'add', value: 2 }] });
    const b = defineItem({ id: 'b', name: 'B', description: '', pools: {}, color: 0, ...T, tags: ['x'] });
    const two = defineSynergy({ id: 'two_x', name: '', description: '', requires: [{ tag: 'x', count: 2 }], stats: [{ stat: 'damage', layer: 'mul', value: 2 }] });
    const { inv, stats } = setup([a, b], [two]);
    inv.gain('a'); inv.gain('b');
    expect(stats.get('damage')).toBe(11);
    expect(inv.statsWithoutPractice('a')!.damage).toBe(3.5);
    expect(inv.statsWithoutPractice('b')!.damage).toBe(5.5);
  });

  it('reflects penalties and effective caps instead of displaying raw bonuses', () => {
    const { inv, stats } = setup();
    stats.add({ stat: 'reach', layer: 'add', value: 100, source: 'external' });
    inv.gain('kaizen');
    expect(stats.get('reach')).toBe(24);
    expect(inv.statsWithoutPractice('kaizen')!.reach).toBe(24);
    inv.gain('consumerism');
    expect(inv.statsWithoutPractice('consumerism')!.throw).toBe(1);
    expect(stats.get('throw')).toBe(0.85);
  });
});

describe('inventory', () => {
  it('applies stats, and losing the item leaves no residue (stats, hooks, deferred)', () => {
    const { bus, stats, inv } = setup();
    const before = { stats: { ...stats.all }, hooks: JSON.stringify(bus.dump()), pending: bus.pending };
    for (const item of ITEMS) {
      inv.gain(item.id);
      if (item.harmful) inv.restore([]); // Only a new run removes an accepted burden.
      else inv.lose(item.id);
      expect(stats.all).toEqual(before.stats);
      expect(JSON.stringify(bus.dump())).toBe(before.hooks);
      expect(bus.pending).toBe(before.pending);
    }
  });

  it('reports the stat changes of a pickup', () => {
    const { inv } = setup();
    const r = inv.gain('stoic')!;
    expect(r.changes.find(c => c.stat === 'damage')).toEqual({ stat: 'damage', from: 3.5, to: 5.5 });
  });

  it('keeps effects from other sources on the same sheet', () => {
    const { stats, inv } = setup();
    stats.add({ stat: 'moveSpeed', layer: 'mul', value: 0.5, source: 'curse:slow' });
    inv.gain('flow');
    inv.lose('flow');
    expect(stats.get('moveSpeed')).toBe(0.5);
  });

  it('switches synergies on and off, and suppression replaces the item hook', () => {
    const { bus, inv } = setup();
    inv.gain('habitstack');
    expect(bus.dump().blockBreak.map(h => h.id)).toEqual(['habitstack.spread']);
    const r = inv.gain('exposure')!;
    expect(r.newSynergies.map(s => s.id)).toEqual(['flooding']);
    expect(bus.dump().blockBreak.map(h => h.id)).toEqual(['flooding.shatter']);
    inv.lose('exposure');
    expect(bus.dump().blockBreak.map(h => h.id)).toEqual(['habitstack.spread']);
  });

  it('supports tag requirements with counts', () => {
    const a = defineItem({ id: 'a', name: 'A', description: '', pools: {}, color: 0, ...T, tags: ['x'] });
    const b = defineItem({ id: 'b', name: 'B', description: '', pools: {}, color: 0, ...T, tags: ['x'] });
    const two = defineSynergy({ id: 'two_x', name: '', description: '', requires: [{ tag: 'x', count: 2 }],
      stats: [{ stat: 'luck', layer: 'add', value: 1 }] });
    const { stats, inv } = setup([a, b], [two]);
    inv.gain('a');
    expect(stats.get('luck')).toBe(0);
    inv.gain('b');
    expect(stats.get('luck')).toBe(1);
  });

  it('runs onGain once, never on rebuild or restore', () => {
    let n = 0;
    const once = defineItem({ id: 'once', name: '', description: '', pools: {}, color: 0, ...T, onGain: () => { n++; } });
    const other = defineItem({ id: 'other', name: '', description: '', pools: {}, color: 0, ...T });
    const { inv } = setup([once, other], []);
    inv.gain('once');
    inv.gain('other');
    inv.rebuild();
    inv.restore(inv.serialize());
    expect(n).toBe(1);
  });

  it('a throwing hook is logged and skipped, not fatal', () => {
    const bad = defineItem({ id: 'bad', name: '', description: '', pools: {}, color: 0, ...T,
      hooks: [
        hook('jump', () => { throw new Error('boom'); }, { id: 'oops' }),
        hook('jump', e => { e.velocity = 99; }, { id: 'ok', priority: 60 }),
      ] });
    const { bus, inv } = setup([bad], []);
    inv.gain('bad');
    const err = console.error; console.error = () => {};
    const ev = bus.emit('jump', { velocity: 1 });
    console.error = err;
    expect(ev.velocity).toBe(99);
  });

  it('serialize then restore gives the same stats', () => {
    const a = setup(), b = setup();
    ['stoic', 'deepfocus', 'secondbrain', 'stoic'].forEach(id => a.inv.gain(id));
    b.inv.restore(a.inv.serialize());
    expect(b.stats.all).toEqual(a.stats.all);
  });
});

describe('hands', () => {
  it('a new run starts with two hands: two blocks carried', () => {
    expect(BASE_STATS.carry).toBe(2);
    expect(new StatSheet().get('carry')).toBe(2);
  });

  it('carry items add to the two hands, and losing one returns the count', () => {
    const { stats, inv } = setup();
    inv.gain('secondbrain');
    expect(Math.floor(stats.get('carry'))).toBe(3);
    inv.gain('senecaletters');
    expect(Math.floor(stats.get('carry'))).toBe(6);
    inv.lose('senecaletters');
    expect(Math.floor(stats.get('carry'))).toBe(3);
    inv.lose('secondbrain');
    expect(Math.floor(stats.get('carry'))).toBe(2);
  });

  it('two items are held in acquisition order, and losing one leaves the other', () => {
    const { inv } = setup();
    inv.gain('secondbrain');
    inv.gain('stoic');
    expect(inv.items.map(i => i.def.id)).toEqual(['secondbrain', 'stoic']);
    inv.lose('secondbrain');
    expect(inv.items.map(i => i.def.id)).toEqual(['stoic']);
  });
});

describe('split damage', () => {
  it('damage items do not dig faster, and mining items do not hurt more', () => {
    const { stats, inv } = setup();
    inv.gain('meditations');
    expect(stats.get('damage')).toBeGreaterThan(BASE_STATS.damage);
    expect(stats.get('mining')).toBe(BASE_STATS.mining);
    const b = setup();
    b.inv.gain('taoteching');
    expect(b.stats.get('mining')).toBeCloseTo(BASE_STATS.mining * 1.5);
    expect(b.stats.get('damage')).toBe(BASE_STATS.damage);
  });
});

describe('resonance', () => {
  it('each other intention in the room adds 1% damage to the one fired', () => {
    const fire = resonance.hooks!.find(h => h.event === 'fire')!;
    const busy = { damage: 10 };
    fire.fn({ intent: busy } as never, { intentsHere: () => 5 } as never);
    expect(busy.damage).toBeCloseTo(10.5);
    const alone = { damage: 10 };
    fire.fn({ intent: alone } as never, { intentsHere: () => 0 } as never);
    expect(alone.damage).toBe(10);
  });
});

describe('pools', () => {
  it('reserve deterministically, without repeats, and runtime draws skip reserved items', () => {
    const slots = Array.from({ length: 6 }, (_, i) => ({ key: String(i), pool: 'treasure' as const }));
    const p1 = new ItemPools(ITEMS), p2 = new ItemPools(ITEMS);
    p1.reserve(slots, new Rng(3)); p2.reserve(slots, new Rng(3));
    const a = slots.map(s => p1.reservedFor(s.key)), b = slots.map(s => p2.reservedFor(s.key));
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(6);
    for (let i = 0; i < 5; i++) expect(a).not.toContain(p1.drawRuntime('treasure', new Rng(i)));
  });
});

// The "everything is a stat or an event" contract: every event must be emitted by the game and
// every stat must be read somewhere outside its definition, otherwise items cannot affect it.
describe('contract', () => {
  const src = (dir: string): string[] => readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? src(p) : p.endsWith('.ts') ? [p] : [];
  });
  const code = src('src')
    .filter(p => !p.includes('content') && !p.endsWith('stats.ts') && !p.endsWith(join('game', 'events.ts')))
    .map(p => readFileSync(p, 'utf8')).join('\n');
  const eventNames = Object.keys({
    fire: 0, strike: 0, blockDamage: 0, blockBreak: 0, blockPlace: 0, touchBlock: 0, headBump: 0, explosion: 0, touchCube: 0, kick: 0, throw: 0,
<<<<<<< HEAD
    looseCubeHit: 0, drop: 0, debrisImpact: 0, jump: 0, land: 0, doorOpen: 0, chestOpen: 0, pickupCollect: 0, itemGained: 0, roomEnter: 0, floorEnter: 0, placeChange: 0, pageReached: 0, bookSectionReached: 0, outerPracticeCollected: 0, journeyCloudGlide: 0,
    blockLoot: 0, bombPlace: 0, missileLaunch: 0, actorDamage: 0, contact: 0, actorDeath: 0, factionChange: 0, heal: 0, death: 0, enemySpawn: 0, roomClear: 0,
=======
    looseCubeHit: 0, drop: 0, debrisImpact: 0, jump: 0, land: 0, doorOpen: 0, chestOpen: 0, pickupCollect: 0, itemGained: 0, roomEnter: 0, floorEnter: 0, pageReached: 0, bookSectionReached: 0, outerPracticeCollected: 0, journeyCloudGlide: 0,
    blockLoot: 0, bombPlace: 0, missileLaunch: 0, playerHeartLoss: 0, actorDamage: 0, contact: 0, actorDeath: 0, factionChange: 0, heal: 0, death: 0, enemySpawn: 0, roomClear: 0,
>>>>>>> origin/develop
    ignite: 0, materialReact: 0, elementEnter: 0, elementLeave: 0, intentElement: 0, doorBreak: 0, polarityChange: 0, intentHit: 0, intentBounce: 0, bombBlast: 0,
    brew: 0, drink: 0, heartLost: 0, berserkChange: 0, bossOvercome: 0, deityWon: 0, egoGateOpened: 0, meditationComplete: 0, meditationAnother: 0, cook: 0,
    playerDied: 0, surfaceEnter: 0, hellEntered: 0, blockPlaced: 0, bookBack: 0, bedrockTouch: 0, treeStory: 0, completionPart: 0, burst: 0,
    projectionConverted: 0, projectionDestroyed: 0, synergyOn: 0, presenceMet: 0, branchPracticesAll: 0, illumination: 0, bestiaryComplete: 0, wormDismount: 0, wormKilled: 0, chakrasAll: 0, bossCurrentAscent: 0, photoPanelFull: 0, treeReconciled: 0,
      secretRoomEntered: 0, secretBreathingAcquired: 0,
  } satisfies Record<keyof GameEvents, 0>);

  it('no content sets keepTags (cube chains would outlive their cause; see ACTORS.md §1)', () => {
    const content = src(join('src', 'content')).map(p => readFileSync(p, 'utf8')).join('\n');
    expect(content).not.toMatch(/keepTags\s*=\s*true/);
  });

  it('no item changes mining with the add layer (mining is absolute: adds need a rebalance)', () => {
    for (const i of [...ITEMS, ...SYNERGIES]) for (const m of i.stats ?? []) {
      expect(m.stat === 'mining' && m.layer === 'add', `${i.id} adds to mining`).toBe(false);
    }
  });

  it('hooks on actor events say which actors they are for', () => {
    for (const d of [...ITEMS, ...SYNERGIES]) for (const h of d.hooks ?? []) {
      if ((ACTOR_EVENTS as readonly string[]).includes(h.event)) expect(h.target, `${d.id}: hook on ${h.event} needs a target`).toBeDefined();
    }
  });

  it('every game event has an emit site', () => {
    for (const e of eventNames) expect(code, `no emit('${e}')`).toMatch(new RegExp(`emit\\('${e}'`));
  });

  it('every stat is read by the game', () => {
    for (const s of Object.keys(BASE_STATS) as StatName[]) {
      if (s === 'luck') continue; // no luck-based effects yet (documented in ITEMS.md)
      expect(code, `stat ${s} is never read`).toMatch(new RegExp(`(get\\('${s}'\\)|\\.${s}\\b)`));
    }
  });
});

describe('crate provenance and same-material chains (#1062)', () => {
  for (const flooding of [false, true]) {
    it(`matches original and copied crates in both directions (flooding: ${flooding})`, () => {
      for (const [broken, neighbour] of [[MAT.crate, MAT.affirmedcrate], [MAT.affirmedcrate, MAT.crate]]) {
        const { bus, inv, api } = setup();
        const hits: number[][] = [];
        api.materialAt = (x, y, z) => x === 1 && y === 0 && z === 0 ? neighbour : AIR;
        api.damageBlock = (x, y, z, amount) => { hits.push([x, y, z, amount]); return true; };
        inv.gain('habitstack');
        if (flooding) inv.gain('exposure');
        bus.emit('blockBreak', { x: 0, y: 0, z: 0, material: broken, kind: 'intent', source: 'test', spawnDebris: false });
        bus.flush();
        expect(hits).toEqual([[1, 0, 0, flooding ? 999 : 2.4]]);
      }
    });
  }
});
