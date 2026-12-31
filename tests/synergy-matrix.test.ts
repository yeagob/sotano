import * as THREE from 'three';
import { Intents, intentFromStats } from '../src/combat/intents';
// Safety layer 3: the synergy matrix. Every item alone and every pair of items is installed in a
// headless sandbox; then every game event is fired at it with a sample payload. Nothing may throw,
// log an error, produce a non-finite stat, or leave an endless chain reaction behind.
// When a new event is added to GameEvents, TypeScript forces a sample payload here.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACHIEVEMENTS, type AchievementEvent } from '../src/content/achievements';
import { ITEMS } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { Rng } from '../src/core/rng';
import { STAT_LIMITS, StatSheet, type StatName } from '../src/core/stats';
import { createBus, type GameEvents, type IntentSpec } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
import { validateCatalogue } from '../src/items/validate';

const intent = (): IntentSpec => ({ damage: 3.5, mining: 3.5, knock: 0.46, speed: 16, flight: 0.5, gravity: 22, radius: 0.12, pierce: 0, pierceTier: 0, phase: 0, color: 0, tags: new Set(), polarity: 'positive', volley: 1, bounces: 0, homing: 0, homingTarget: 'block' });

const SAMPLES: { [K in keyof GameEvents]: () => GameEvents[K] } = {
  fire: () => ({ intent: intent() }),
  polarityChange: () => ({ from: 'positive', to: 'negative' }),
  intentHit: () => ({ kind: 'actor', target: 2, x: 1, y: 1, z: 1, nx: 0, ny: 0, nz: 0, vx: 8, vy: 0, vz: 0, intent: intent() }),
  intentBounce: () => ({ intent: intent(), x: 1, y: 1, z: 1, vx: 4, vy: 0, vz: 1, nx: -1, ny: 0, nz: 0, bounce: 1, launch: [] }),
  strike: () => ({ weapon: 'blade', damage: 10, mining: 3, reach: 2.5, color: 0, tags: new Set(), polarity: 'positive' }),
  blockDamage: () => ({ x: 1, y: 1, z: 1, material: 4, amount: 3, kind: 'intent', source: 'intent' }),
  blockBreak: () => ({ x: 1, y: 1, z: 1, material: 4, kind: 'intent', source: 'intent', spawnDebris: true }),
  blockRepair: () => ({ x: 1, y: 1, z: 1, material: 4, amount: 1e6, source: 'intent' }),
  blockPlace: () => ({ x: 1, y: 1, z: 1, material: 4 }),
  touchBlock: () => ({ x: 1, y: 1, z: 1, material: 1, crush: false }),
  headBump: () => ({ x: 1, y: 2, z: 1, material: 4, speed: 6, breaks: false }),
  explosion: () => ({ x: 1, y: 1, z: 1, radius: 2, damage: 10, actorDamage: 8, source: 'test', owner: 1, cause: { origin: 'test', gen: 0 } }),
  blockLoot: () => ({ x: 1, y: 1, z: 1, material: 4, source: 'intent', drops: ['key'] }),
  bombBlast: () => ({ x: 1, y: 1, z: 1, radius: 2.6, polarity: 'negative', source: 'bomb', acted: new Set<string>() }),
  burst: () => ({ x: 1, y: 1, z: 1, radius: 1.6, damage: 5, source: 'kindling' }),
  touchCube: () => ({ cube: 0, material: 1, held: 0, carry: 1, bomb: false, action: 'pickup' }),
  bombPlace: () => ({ fuse: 1.8 }),
  missileLaunch: () => ({ speed: 24, range: 40, polarity: 'positive' }),
  looseCubeHit: () => ({ cube: 0, material: 1, chargeInstead: false }),
  kick: () => ({ cube: 0, material: 1, speed: 5, lift: 3, tags: new Set() }),
  throw: () => ({ cube: 0, material: 1, speed: 9, lift: 2, tags: new Set() }),
  drop: () => ({ material: 1, how: 'throw' }),
  debrisImpact: () => ({ cube: 0, x: 1, y: 1, z: 1, material: 1, speed: 8, tags: new Set(['volatile']), keepTags: false }),
  jump: () => ({ velocity: 11.9, air: 1 }),
  land: () => ({ fallSpeed: 10, cause: 'fall', x: 1, y: 1, z: 1 }),
  playerDamage: () => ({ amount: 8, kind: 'explosion', source: 'bomb', owner: 1 }),
  playerHeartLoss: () => ({ amount: 1, x: 0, y: 0, z: 0, polarity: 'negative' }),
  actorDamage: () => ({ target: 1, targetKind: 'player', def: 'player', amount: 8, kind: 'explosion', source: 'bomb', owner: 1, knockback: 0, polarity: null }),
  contact: () => ({ attacker: 2, attackerDef: 'doubt', target: 1, targetKind: 'player', toTarget: 4, toAttacker: 0 }),
  factionChange: () => ({ target: 2, targetKind: 'projection', def: 'doubt', from: 'projection', to: 'self', source: 'test' }),
  actorDeath: () => ({ target: 2, targetKind: 'projection', def: 'doubt', x: 1, y: 1, z: 1, drops: [] }),
  heal: () => ({ amount: 2, source: 'pickup' }),
  death: () => ({ source: 'doubt' }),
  enemySpawn: () => ({ id: 2, def: 'doubt', hp: 12, speed: 1.7, contactDamage: 4, tags: new Set(), x: 1, y: 1, z: 1 }),
  roomClear: () => ({ room: 101, drops: [] }),
  doorOpen: () => ({ door: 0, locked: true, needsKey: true }),
  chestOpen: () => ({ x: 1, y: 1, z: 1, cost: 2 }),
  pickupCollect: () => ({ kind: 'key', amount: 1 }),
  groundPickupCollected: () => ({ kind: 'key', spent: false, considered: false, duplicate: null }),
  itemGained: () => ({ id: 'x', uid: 1 }),
  roomEnter: () => ({ room: 1, floor: 2, type: 'normal', template: 'test', firstVisit: true }),
  floorEnter: () => ({ depth: 2, arrival: { x: 0, y: 0, z: 0 } }),
  placeChange: () => ({ from: 'dungeon:', to: 'ego:' }),
  pageReached: () => ({ page: 2, final: false }),
  bookSectionReached: () => ({ section: 'tutorial' }),
  outerPracticeCollected: () => ({ source: 'port:freediving', item: 'freediving' }),
  journeyCloudGlide: () => ({}),
  brew: () => ({ potion: 'spring-tonic', iced: false, contents: 1, x: 0, y: 0, z: 0 }),
  drink: () => ({ potion: 'spring-tonic', rooms: 0 }),
  bossOvercome: () => ({ boss: 'resistance', floor: 1, how: 'destroyed', mastery: 0 }),
  deityWon: () => ({ animal: 'panda', floor: 1 }),
  egoGateOpened: () => ({ floor: 9 }),
  meditationAnother: () => ({ meditation: 'ground', source: 'roots' }),
  meditationComplete: () => ({ meditation: 'ground', source: 'roots', seconds: 20 }),
  cook: () => ({ meal: 'meal-small', part: 'flesh' }),
  playerDied: () => ({ floor: 0, source: 'bomb' }),
  surfaceEnter: () => ({ from: 0 }),
  hellEntered: () => ({}),
  blockPlaced: () => ({ afterPact: true }),
  bookBack: () => ({ from: 2, page: 1 }),
  bedrockTouch: () => ({ side: 'below' }),
  treeStory: () => ({ story: 'canopy' }),
  completionPart: () => ({ part: 'floors' }),
  projectionConverted: () => ({ def: 'doubt', boss: false }),
  projectionDestroyed: () => ({ def: 'doubt', boss: false }),
  synergyOn: () => ({ synergy: 'embodied' }),
  presenceMet: () => ({ presence: 'listener' }),
  branchPracticesAll: () => ({ practices: 6 }),
  illumination: () => ({ friends: 5, platinum: true as const, peaceful: true as const }),
  wormDismount: () => ({ warmth: 12 }),
  wormKilled: () => ({ blasts: 3 }),
  chakrasAll: () => ({ chakras: 7 }),
  bossCurrentAscent: () => ({ from: 2, to: 1 }),
  treeReconciled: () => ({ kind: 'five-bosses' }),
  photoPanelFull: () => ({ photos: 24 }),
  heartLost: () => ({ heart: 'blue' }) as const,
  berserkChange: () => ({ on: true }),
  doorBreak: () => ({ door: 101, locked: false, source: 'bomb' }),
  ignite: () => ({ x: 1, y: 1, z: 1, material: 6, by: 'fire' }),
  materialReact: () => ({ x: 1, y: 1, z: 1, reaction: 'quench', result: 7 }),
  elementEnter: () => ({ target: 1, targetKind: 'player', def: 'player', element: 'water', depth: 'head' }),
  intentElement: () => ({ intent: intent(), x: 1, y: 1, z: 1, element: 'lava' }),
  secretRoomEntered: () => ({ floor: 3 }),
  secretBreathingAcquired: () => ({ floor: 3 }),
  elementLeave: () => ({ target: 1, targetKind: 'player', def: 'player', element: 'water' }),
};

// These awards go straight to the tracker, not through the game event bus.
const ACHIEVEMENT_SAMPLES = {
  ...SAMPLES,
  egoForgiven: () => ({}),
  egoResolved: () => ({}),
} satisfies Record<AchievementEvent, () => object> & typeof SAMPLES
  & Record<Exclude<AchievementEvent, keyof GameEvents>, () => object>;

function sandbox(overrides: Partial<HostApi> = {}) {
  const bus = createBus();
  const stats = new StatSheet();
  const calls = { damage: 0, repair: 0, explode: 0, spawn: 0 };
  const api: HostApi = {
    get bus() { return bus; },
    stats: () => stats.all,
    has: id => inv.has(id),
    hasTag: t => inv.hasTag(t),
    held: () => [1],
    rng: () => new Rng(1),
    time: () => 0,
    memory: () => ({}),
    materialAt: () => 4,
    damageBlock: () => { calls.damage++; return true; },
    repairBlock: () => { calls.repair++; return true; },
    explode: () => { calls.explode++; },
    spawnDebris: () => { calls.spawn++; },
    message: () => {},
    defer: fn => bus.defer(fn),
    heal: () => {},
    damagePlayer: () => {},
    player: () => 1,
    isPlayer: id => id === 1,
    collect: () => true,
    counts: () => ({ keys: 1, bombs: 1, hp: 24, maxHp: 24 }),
    spawnPickup: () => {},
    pulse: () => {},
    arc: () => {},
    nearestProjection: () => null,
    actorAt: () => null,
    shove: () => {},
    freeze: () => {},
    frighten: () => {},
    igniteArea: () => {},
    shieldFire: () => {},
    launch: () => {},
    intentsHere: () => 0,
    tagCube: () => {},
    placeBlock: () => false,
    consumeCopy: () => {},
    playerFeet: () => ({ x: 0, y: 0, z: 0 }),
    checkpoint: () => null,
    setCheckpoint: () => {},
    teleportPlayer: () => {},
    invulnerable: () => {}, grantStatus: () => {},
    burst: () => {},
    chime: () => {},
    convertFluid: () => 0,
    tempWater: () => true,
    ...overrides,
  };
  const inv = new Inventory(new Map(ITEMS.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => api);
  return { bus, stats, inv, calls };
}

function exercise(ids: string[]) {
  const { bus, stats, inv, calls } = sandbox();
  for (const id of ids) inv.gain(id);
  for (const k of Object.keys(SAMPLES) as (keyof GameEvents)[]) {
    for (let n = 0; n < 3; n++) bus.emit(k, SAMPLES[k]() as never);
  }
  for (let f = 0; f < 200 && bus.pending; f++) bus.flush(64);
  return { bus, stats, calls };
}

describe('synergy matrix', () => {
  let errors: ReturnType<typeof vi.spyOn>;
  beforeEach(() => { errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
  afterEach(() => errors.mockRestore());

  it('preserves every practice\'s fire-modified intention through spiral projectile splitting', () => {
    for (const item of ITEMS) {
      if (item.id === 'spiralgrowth') continue;
      const { inv, bus, stats } = sandbox();
      inv.gain('spiralgrowth');
      inv.gain(item.id);
      for (const polarity of ['positive', 'negative'] as const) {
        const cast = bus.emit('fire', { intent: intentFromStats(stats.all, polarity) });
        if (cast.cancelled) continue; // An intentionally cancelled cast has no projectile to split.
        const intents = new Intents(new THREE.Scene(), {
          solid: () => false, hitBlock: () => false, tier: () => 0, debrisAt: () => -1,
          hitDebris: () => {}, enemyAt: () => -1, nearestEnemy: () => null,
          hitEnemy: () => {}, splash: () => {}, hit: () => {}, nearestBlock: () => null,
        });
        intents.fire(cast.intent, new THREE.Vector3(0, 5, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
        const strands = (intents as unknown as { list: { spec: IntentSpec }[] }).list;
        expect(strands.length, item.id).toBeGreaterThanOrEqual(3);
        for (const { spec } of strands) {
          // Damage and mining are deliberately scaled by the formation and fan shares.
          const { damage: _damage, mining: _mining, tags, ...actual } = spec;
          const { damage: _baseDamage, mining: _baseMining, tags: castTags, ...original } = cast.intent;
          expect(actual, item.id).toEqual(original);
          expect(tags, item.id).toEqual(castTags);
          expect(tags, item.id).not.toBe(castTags);
        }
      }
    }
  });

  it('keeps Reframing aim and the combined damage split on each Spiral strand', () => {
    const { bus, stats, inv } = sandbox({ nearestProjection: () => ({ id: 2, x: 1, y: 1, z: 5 }) });
    for (const id of ['spiralgrowth', 'reframing', 'dialectic']) inv.gain(id);
    const spec = bus.emit('fire', { intent: intentFromStats(stats.all, 'negative') }).intent;
    for (const share of [1, 0.4, 0.4]) {
      const damaged = spec.damage * share;
      const rebound = bus.emit('intentBounce', { ...SAMPLES.intentBounce(),
        x: 1, y: 1, z: 1, vx: 4, vy: 0, vz: 0, intent: { ...spec, damage: damaged, tags: new Set() },
      });
      expect(rebound.launch).toHaveLength(1);
      const twin = rebound.launch[0];
      expect(rebound.intent.damage + twin.spec.damage).toBeCloseTo(damaged * 1.25);
      expect(rebound.intent.damage).toBeCloseTo(twin.spec.damage);
      expect(rebound.vz).toBeGreaterThan(0);
      expect(twin.vz).toBeGreaterThan(0);
      expect(rebound.vy * twin.vy).toBeLessThan(0);
      expect(Math.abs(rebound.vy)).toBeCloseTo(4 * Math.sin(40 * Math.PI / 180));
    }
  });

  it.each([
    ['positive', 'lava', 'water'],
    ['negative', 'water', 'lava'],
  ] as const)('transmutes the intended fluid with Spiral Growth (%s)', (polarity, from, to) => {
    const convertFluid = vi.fn(() => 1);
    const { bus, stats, inv } = sandbox({ convertFluid });
    inv.gain('spiralgrowth');
    inv.gain('solvecoagula');
    const spec = bus.emit('fire', { intent: intentFromStats(stats.all, polarity) }).intent;
    expect(spec.formation?.spiral).toBe(true);
    bus.emit('intentElement', { intent: spec, x: 1, y: 2, z: 3, element: from });
    expect(convertFluid).toHaveBeenCalledExactlyOnceWith(1, 2, 3, from, to, expect.any(Number), expect.any(String));
    bus.emit('intentElement', { intent: spec, x: 1, y: 2, z: 3, element: to });
    expect(convertFluid).toHaveBeenCalledTimes(1);
  });

  it.each(['positive', 'negative'] as const)('chains Aha Moment at half strand damage (%s)', polarity => {
    const arc = vi.fn();
    const { bus, stats, inv } = sandbox({ arc, nearestProjection: (_x, _y, _z, _range, seen) =>
      seen.includes(3) ? null : { id: 3, x: 2, y: 1, z: 1 },
    });
    inv.gain('spiralgrowth');
    inv.gain('ahamoment');
    const spec = bus.emit('fire', { intent: intentFromStats(stats.all, polarity) }).intent;
    for (const share of [1, 0.4, 0.4]) {
      bus.emit('intentHit', { ...SAMPLES.intentHit(),
        intent: { ...spec, damage: spec.damage * share, tags: new Set() },
      });
      expect(arc).toHaveBeenLastCalledWith(1, 1, 1, 3, spec.damage * share * 0.5, 'ahamoment', polarity);
    }
    expect(arc).toHaveBeenCalledTimes(3);
  });

  it.each(['positive', 'negative'] as const)('Affirmation deduplicates per strand (%s)', polarity => {
    const placeBlock = vi.fn(() => true);
    const { bus, stats, inv } = sandbox({ placeBlock });
    inv.gain('spiralgrowth');
    inv.gain('affirmation');
    const original = bus.emit('fire', { intent: intentFromStats(stats.all, polarity) }).intent;
    for (let i = 0; i < 3; i++) {
      const spec = { ...original, tags: new Set<string>() };
      for (let hit = 0; hit < 2; hit++) bus.emit('intentHit', { ...SAMPLES.intentHit(), kind: 'block', intent: spec });
    }
    expect(placeBlock).toHaveBeenCalledTimes(polarity === 'positive' ? 3 : 0);
  });

  it('the catalogue validates', () => {
    expect(validateCatalogue(ITEMS, SYNERGIES)).toEqual([]);
  });

  const ids = ITEMS.map(i => i.id);
  const combos: string[][] = ids.map(a => [a]);
  for (let i = 0; i < ids.length; i++) for (let j = i; j < ids.length; j++) combos.push([ids[i], ids[j]]);

  it(`${combos.length} item combinations survive every event`, () => {
    for (const combo of combos) {
      const { bus, stats } = exercise(combo);
      expect(errors, `errors logged with ${combo.join(' + ')}`).not.toHaveBeenCalled();
      for (const [k, v] of Object.entries(stats.all) as [StatName, number][]) {
        expect(Number.isFinite(v), `${k} with ${combo.join(' + ')}`).toBe(true);
        const lim = STAT_LIMITS[k];
        if (lim) { expect(v).toBeGreaterThanOrEqual(lim[0]); expect(v).toBeLessThanOrEqual(lim[1]); }
      }
      expect(bus.pending, `chain reactions never settle with ${combo.join(' + ')}`).toBe(0);
    }
  });

  // Actor events cover the player and projections: the same sample aimed at a projection
  // must never be blocked by a hook meant for the player (e.g. Radical Acceptance vs your bombs).
  it('with every item held, your bomb still hurts a projection and its contact still reaches you', () => {
    const { bus } = exercise(ids);
    const toEnemy = bus.emit('actorDamage', { ...SAMPLES.actorDamage(), target: 2, targetKind: 'projection', def: 'doubt', knockback: 3 });
    expect(toEnemy.cancelled).toBe(false);
    expect(toEnemy.amount).toBeGreaterThan(0);
    // contact aimed at another projection (an ally later) is untouched by player-only hooks
    const ally = bus.emit('contact', { ...SAMPLES.contact(), target: 3, targetKind: 'projection' });
    expect(ally.toTarget).toBe(4);
    expect(ally.toAttacker).toBe(0);
  });

  // A sky deity turned to your side (SKY.md §5.2, m11): every item survives it, and it grants nothing until
  // the balance milestone reviews a reward for it, so no stat moves.
  it('with every item held, a sky conversion changes no stat and settles', () => {
    const { bus, stats, inv } = sandbox();
    for (const id of ids) inv.gain(id);
    const before = { ...stats.all };
    const turned = bus.emit('factionChange', { target: 4, targetKind: 'sky', def: 'panda', from: 'neutral', to: 'self', source: 'sky' });
    expect(turned.target).toBe(4);
    for (let f = 0; f < 200 && bus.pending; f++) bus.flush(64);
    expect(bus.pending).toBe(0);
    expect(errors).not.toHaveBeenCalled();
    expect(stats.all).toEqual(before);
  });

  it('everything at once still works', () => {
    const { stats } = exercise(ids);
    expect(errors).not.toHaveBeenCalled();
    for (const v of Object.values(stats.all)) expect(Number.isFinite(v)).toBe(true);
  });

  it('a broken stat modifier is neutralised instead of spreading NaN', () => {
    const s = new StatSheet();
    s.add({ stat: 'damage', layer: 'mul', value: NaN, source: 'bad' });
    expect(s.get('damage')).toBe(3.5);
    expect(errors).toHaveBeenCalled();
  });
});

// The achievement catalogue listens to events; every field its `where` names must be in that event's sample above,
// so the tracker can match it (ACHIEVEMENTS §2). The samples live here, with the events they stand for.
describe('the achievement catalogue against the event samples', () => {
  it('every where field of every entry is a field of its event\'s sample payload', () => {
    for (const d of ACHIEVEMENTS) {
      const sample = ACHIEVEMENT_SAMPLES[d.on]();
      for (const field of Object.keys(d.where ?? {})) {
        expect(sample, `${d.id} waits on ${field}`).toHaveProperty(field);
      }
    }
  });
});
