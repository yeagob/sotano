import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Rng, RunRandom } from '../src/core/rng';
import { BASE_STATS, StatSheet } from '../src/core/stats';
import { Enemies, type EnemyHost } from '../src/entities/enemies';
import { birthHp, type Enemy, type EnemyDef } from '../src/enemies/types';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { CHAKRAS, CHAKRAS_ALL_ACHIEVEMENT, KUNDALINI_ITEM, chakraAchievementId, chakraOf, chakrasUnlockedIn, chakraSynergyId, type ChakraId } from '../src/content/chakras';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { BEFRIEND_HOOK, CROWN_INVULN, SYNERGIES } from '../src/content/synergies';
import { createBus, type GameBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { loadMeta } from '../src/game/meta';
import { CEREMONY, ChakraCeremony, KUNDALINI_SPOT, SERPENT_DROP_HEIGHT, kundaliniSpot, lerpPose, mapPose, type CeremonyCue } from '../src/game/chakra-ceremony';
import { chakraWallMount, drawingParts } from '../src/render/chakra-wall';
import { barStart } from '../src/combat/polarity';
import { AIR } from '../src/content/materials';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import type { Actor } from '../src/entities/actors';
import { buildRun } from './helpers';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, sfxKairos: silent, sfxHeart: silent, sfxStat: silent, easeMaster: () => {}, setMasterTarget: () => {}, setWorldTimeScale: () => {}, spatial: silent, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 60_000);

const quiet = (c: ChakraId) => ITEMS.filter(d => chakraOf(d) === c && !d.onGain && !d.weapon && d.id !== KUNDALINI_ITEM).slice(0, 4).map(d => d.id);

function inventory(bus: GameBus = createBus()) {
  const stats = new StatSheet();
  const api = {
    bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn), heal: () => {}, collect: () => true,
    damagePlayer: () => {}, rng: () => new Rng(1), message: () => {}, has: (id: string) => inv.has(id), toast: () => {},
    isPlayer: (o: unknown) => o === 0, player: () => 0,
  } as unknown as HostApi;
  const inv = new Inventory(ITEM_BY_ID, SYNERGIES, stats, () => bus, () => api);
  return { inv, stats, bus };
}

function rig(paths: ChakraId[]) {
  const { inv, bus } = inventory();
  for (const c of paths) for (const id of quiet(c)) inv.gain(id);
  const g: any = Object.create(Game.prototype);
  g.runItemById = new Map(ITEM_BY_ID);
  const actors: Actor[] = [];
  const host = {
    solid: () => false, worldVersion: () => 1, actors: () => actors, actor: (id: number) => actors.find(a => a.id === id),
    room: () => ({ id: 1, x0: -10, y0: 0, z0: -10, w: 20, d: 20, hx: -10, hz: -10 }), elemVersion: () => 0, pickupsIn: () => [],
    hazard: () => null, contact: () => {}, practices: () => [], health: () => 48, bombs: () => 0, placeBomb: () => {},
    projectileHit: () => {}, projectileBlock: () => false, smash: () => false, burst: () => {},
    died: (e: Enemy) => g.onEnemyDeath(e), particles: () => {}, hurtActor: () => {}, affectActor: () => {}, arena: () => {},
    summon: () => {}, cue: () => {}, quake: () => {}, drop: () => {},
  } as unknown as EnemyHost;
  const enemies = new Enemies(new THREE.Scene(), host);
  const healed: number[] = [];
  Object.assign(g, {
    bus, enemies,
    router: { owns: () => false },
    player: { id: 0, kind: 'player', body: { x: 6, y: 0, z: 0, hw: 0.3, h: 1.8 }, invulnT: 0, starT: 0, hp: 10 },
    blasts: { current: null },
    particles: { burst() {}, gather() {} },
    hud: { toast() {} },
    rooms: new Map([[1, { id: 1, floor: 9, x0: -10, y0: 0, z0: -10, w: 20, d: 20, hx: -10, hz: -10 }]]),
    iceWalls: new Map(), projectionSeq: new Map(), projectionTier: new Map(), spawnSeq: new Map(), summoner: new Map(), omens: [],
    actors: { remove() {}, add(a: Actor) { actors.push(a); }, newId: () => 100 + actors.length },
    contacts: { forget() {} },
    rng: new RunRandom(1234),
    pickups: { add: () => ({}) },
    releases: { record() {} },
    world: { elemAt: () => 0 },
    doors: { list: [] },
    solid: (_x: number, y: number) => y < 0,
    firstTime() {}, ejectRewards() {}, announce() {}, bossDown() {},
    heal: (n: number) => { healed.push(n); },
  });
  const spawn = (def: EnemyDef, id: number, faction: Actor['faction']) => {
    const e = enemies.spawn(def, id, 1, 3, 0, 0, birthHp(def), def.speed, def.contactDamage, new Set());
    e.spawning = 0;
    e.faction = faction;
    actors.push(e);
    return e;
  };
  return { g, inv, spawn, healed };
}

const doubt = () => ENEMY_BY_ID.get('doubt')!;

describe('the Throat and the Heart: a friend\'s hit makes a friend (#362)', () => {
  for (const path of ['throat', 'heart'] as const) {
    it(`with the ${path} open, a friend's hit is the positive intention's impact, its value the friend's damage`, () => {
      const { g, inv, spawn, healed } = rig([path]);
      const touch = vi.spyOn(g, 'intentTouch');
      expect(inv.synergiesActive.some(s => s.id === chakraSynergyId(path))).toBe(true);
      const friend = spawn(doubt(), 20, 'self');
      const foe = spawn(doubt(), 31, 'projection');
      const start = foe.hp;
      expect(start).toBe(barStart(foe.maxHp));
      g.damageActor(foe, 2, 'contact', 'doubt', friend.id);
      expect(touch).toHaveBeenCalledTimes(1);
      expect(touch.mock.calls[0]).toEqual([foe.id, 2, 0, 0, 'contact', 'doubt', 'positive', true, true]);
      expect(foe.hp).toBeCloseTo(start + 2);
      expect(foe.faction).toBe('projection');
      for (let i = 0; i < 200 && foe.faction === 'projection'; i++) g.damageActor(foe, 2, 'contact', 'doubt', friend.id);
      expect(foe.faction).toBe('self');
      expect(foe.alive).toBe(true);
      expect(healed).toEqual([]);
    });
  }

  it('a friend\'s hit of 3 does to a hostile exactly what the player\'s positive intention of 3 does, and heals no one', () => {
    const { g, spawn, healed } = rig(['heart']);
    const friend = spawn(doubt(), 20, 'self');
    const a = spawn(doubt(), 31, 'projection'), b = spawn(doubt(), 32, 'projection');
    for (let i = 0; i < 200 && (a.faction === 'projection' || b.faction === 'projection'); i++) {
      g.damageActor(a, 3, 'contact', 'doubt', friend.id);
      g.intentTouch(b.id, 3, 0, 0, 'contact', 'doubt', 'positive', true);
      expect([a.hp, a.faction, a.alive]).toEqual([b.hp, b.faction, b.alive]);
    }
    expect(a.faction).toBe('self');
    expect(friend.hp).toBe(birthHp(doubt()));
    expect(healed).toEqual([]);
  });

  it('without the Throat or the Heart, a friend\'s hit harms as before', () => {
    const { g, spawn } = rig(['root', 'brow']);
    const friend = spawn(doubt(), 20, 'self');
    const foe = spawn(doubt(), 31, 'projection');
    const start = foe.hp;
    g.damageActor(foe, 2, 'contact', 'doubt', friend.id);
    expect(foe.hp).toBeCloseTo(start - 2);
  });

  it('with three Throat practices the path is closed and the hit harms', () => {
    const { inv, bus } = inventory();
    for (const id of quiet('throat').slice(0, 3)) inv.gain(id);
    const ev = bus.emit('actorDamage', { target: 2, targetKind: 'projection', def: 'doubt', amount: 2, kind: 'contact', source: 'doubt', owner: 20, knockback: 3, polarity: null, ally: true, befriend: false });
    expect(ev.befriend).toBe(false);
  });

  it('only marks hits from a friend; the player\'s own harm and a hostile\'s hit are unchanged', () => {
    const { g, spawn } = rig(['throat']);
    const foe = spawn(doubt(), 31, 'projection');
    const other = spawn(doubt(), 32, 'projection');
    const start = foe.hp;
    g.damageActor(foe, 2, 'kick', 'cube', 0);
    expect(foe.hp).toBeCloseTo(start - 2);
    g.damageActor(foe, 1, 'contact', 'doubt', other.id);
    expect(foe.hp).toBeCloseTo(start - 3);
  });

  it('is one hook with an id on each of the two paths, and on no other', () => {
    const with_ = SYNERGIES.filter(s => s.hooks?.some(h => h.id === BEFRIEND_HOOK)).map(s => s.id).sort();
    expect(with_).toEqual(['chakra_heart', 'chakra_throat']);
    const throat = SYNERGIES.find(s => s.id === 'chakra_throat')!, heart = SYNERGIES.find(s => s.id === 'chakra_heart')!;
    expect(throat.stats).toEqual([{ stat: 'shotSpeed', layer: 'mul', value: 1.25 }, { stat: 'size', layer: 'mul', value: 1.15 }]);
    expect(heart.stats).toEqual([{ stat: 'luck', layer: 'add', value: 2 }]);
  });
});

describe('the Crown: longer invulnerability, no aura (#362)', () => {
  it('raises the invulnerability after a hit, and has no hook', () => {
    const crown = SYNERGIES.find(s => s.id === 'chakra_crown')!;
    expect(crown.hooks ?? []).toEqual([]);
    expect(crown.stats).toEqual([{ stat: 'invuln', layer: 'mul', value: CROWN_INVULN }]);
    const { inv, stats } = inventory();
    const before = stats.all.invuln;
    expect(before).toBe(BASE_STATS.invuln);
    for (const id of quiet('crown')) inv.gain(id);
    expect(inv.synergiesActive.some(s => s.id === 'chakra_crown')).toBe(true);
    expect(stats.all.invuln).toBeGreaterThan(before);
    const open = stats.all.invuln;
    stats.removeSource('syn:chakra_crown');
    expect(open).toBeCloseTo(stats.all.invuln * CROWN_INVULN);
  });

  it('after the player is hurt, the invulnerability window is the longer one', () => {
    const { inv, stats, bus } = inventory();
    for (const id of quiet('crown')) inv.gain(id);
    const g: any = Object.create(Game.prototype);
    g.runItemById = new Map(ITEM_BY_ID);
    const p = { id: 0, kind: 'player', alive: true, spawning: 0, hp: 40, invulnT: 0, starT: 0, shielded: false, layers: [], blood: null, body: { x: 0, y: 0, z: 0 } };
    Object.assign(g, { bus, player: p, stats: { get: (n: string) => (stats.all as Record<string, number>)[n] }, blasts: { current: null }, hurtFeedback() {}, enemies: { get: () => undefined } });
    expect(g.damageActor(p, 2, 'contact', 'doubt', 31)).toBe(true);
    expect(p.invulnT).toBeCloseTo(stats.all.invuln);
    const open = stats.all.invuln;
    stats.removeSource('syn:chakra_crown');
    expect(open).toBeGreaterThan(stats.all.invuln);
  });
});

describe('the Kundalini Serpent (#362)', () => {
  const def = ITEM_BY_ID.get(KUNDALINI_ITEM)!;

  it('keeps every stat it had: x1.1 on scalable stats, luck, reach and a heart +1, and the invulnerability is its own x1.1, not the Crown\'s', () => {
    const mul = ['damage', 'fireRate', 'shotSpeed', 'range', 'size', 'mining', 'moveSpeed', 'jump', 'reach', 'kick', 'throw', 'crush', 'maxHearts', 'invuln', 'bombRadius', 'bombDamage', 'breath', 'lavaWalk', 'magnet'];
    expect(def.stats).toEqual([
      ...mul.map(stat => ({ stat, layer: 'mul', value: 1.1 })),
      { stat: 'luck', layer: 'add', value: 1 }, { stat: 'reach', layer: 'add', value: 1 }, { stat: 'maxHearts', layer: 'add', value: 1 },
    ]);
    expect(def.stats!.some(m => m.stat === 'invuln' && m.value === CROWN_INVULN)).toBe(false);
  });

  it('grants one copy and neither polarity gains an aura', () => {
    const { inv, bus } = inventory();
    inv.gain(KUNDALINI_ITEM);
    inv.gain(KUNDALINI_ITEM);
    expect(inv.items.filter(item => item.def.id === KUNDALINI_ITEM)).toHaveLength(1);
    const fire = (polarity: 'positive' | 'negative') => bus.emit('fire', { intent: { polarity, absorb: undefined } } as never) as unknown as { intent: { absorb?: number } };
    expect(fire('positive').intent.absorb).toBeUndefined();
    expect(fire('negative').intent.absorb).toBeUndefined();
  });

  it('is in no pool the game draws from', () => {
    expect(Object.keys(def.pools)).toEqual(['unlock']);
  });

  it('stands on an open tile in front of the chakra map that nothing generated takes, at every level', () => {
    for (const seed of [1, 7, 0xbeef]) for (const level of [0, 7, 50, 100]) {
      const run = buildRun(seed, 1, undefined, { mastery: level });
      const f0 = run.floors[0];
      const start = f0.rooms.find(r => r.type === 'start')!;
      const s = kundaliniSpot(start.hx, start.y0, start.hz);
      const m = chakraWallMount(start.hx, start.y0, start.hz);
      expect(Math.abs(s.x - m.x)).toBeLessThan(m.w / 2);
      expect(s.z).toBeGreaterThan(m.z);
      expect(s.z - m.z).toBeLessThan(3);
      const tx = Math.floor(s.x), tz = Math.floor(s.z);
      for (let y = start.y0; y <= start.y0 + 4; y++) expect(run.w.get(tx, y, tz), `${seed} ${level} ${y}`).toBe(AIR);
      expect(run.w.get(tx, start.y0 - 1, tz)).not.toBe(AIR);
      const taken = [...f0.practices, ...(f0.altar ? [f0.altar] : []), ...f0.keys, ...f0.bombs, ...f0.hearts, ...f0.chests].map(p => `${p.x},${p.z}`);
      expect(taken).not.toContain(`${tx},${tz}`);
    }
    expect(KUNDALINI_SPOT.row).toBe(2);
    expect(SERPENT_DROP_HEIGHT).toBeLessThan(4);
  });
});

function placer(unlocked: boolean, live = true) {
  const g: any = Object.create(Game.prototype);
  g.runItemById = new Map(ITEM_BY_ID);
  const added: { x: number; y: number; z: number; room: number; id: string; flying: boolean }[] = [];
  const start = { type: 'start', id: 5, hx: 100, y0: 20, hz: 200 };
  Object.assign(g, {
    keeper: { live, unlocked: (id: string) => unlocked && id === CHAKRAS_ALL_ACHIEVEMENT },
    floors: new Map([[0, { rooms: [{ type: 'normal', id: 4 }, start] }]]),
    pickups: {
      add: (_t: string, x: number, y: number, z: number, room: number, d: { id: string }) => { const p = { x, y, z, room, id: d.id, flying: false, vy: 0 }; added.push(p); return p; },
      launch: (p: { flying: boolean }) => { p.flying = true; },
      step: (p: { y: number; flying: boolean }, dt: number) => { p.y -= 10 * dt; if (p.y <= start.y0) { p.y = start.y0; p.flying = false; } },
    },
    inventory: { has: () => false },
    particles: { burst() {} },
    solid: () => false,
    serpent: null, serpentFalling: false,
  });
  return { g, added, start };
}

describe('the serpent in front of the map (#362)', () => {
  it('a run started after the all-seven achievement has it standing in front of the map', () => {
    const { g, added, start } = placer(true);
    g.placeKundalini();
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ id: KUNDALINI_ITEM, room: start.id, ...kundaliniSpot(start.hx, start.y0, start.hz) });
  });

  it('a run before it has none, and the sandbox or a read-only session never has one', () => {
    const before = placer(false);
    before.g.placeKundalini();
    expect(before.added).toEqual([]);
    const sandbox = placer(true, false);
    sandbox.g.placeKundalini();
    expect(sandbox.added).toEqual([]);
  });

  it('the drop after the seventh falls from above onto the floor in front of the map, once', () => {
    const { g, added, start } = placer(false);
    g.dropSerpent();
    expect(added).toHaveLength(1);
    const spot = kundaliniSpot(start.hx, start.y0, start.hz);
    expect(added[0]).toMatchObject({ x: spot.x, z: spot.z, y: start.y0 + SERPENT_DROP_HEIGHT, room: start.id, flying: true });
    for (let i = 0; i < 60; i++) g.fallSerpent(1 / 30);
    expect(added[0].y).toBe(start.y0);
    expect(added[0].flying).toBe(false);
    g.dropSerpent();
    expect(added).toHaveLength(1);
  });
});

const ready = { ready: true, cardOpen: false };
function runTo(c: ChakraCeremony, cardOpen: () => boolean, max = 600): CeremonyCue[] {
  const out: CeremonyCue[] = [];
  for (let i = 0; i < max && c.active; i++) out.push(...c.advance(1 / 30, { ready: true, cardOpen: cardOpen() }));
  return out;
}

describe('the reveal ceremony (#362)', () => {
  it('queues each chakra once, from first unlocks only, and never again', () => {
    const store = { value: null as string | null, read() { return this.value; }, write(v: string) { this.value = v; } };
    const k = new AchievementKeeper(loadMeta(store), store);
    const c = new ChakraCeremony();
    const first = k.track('synergyOn', { synergy: 'chakra_heart' }, 1);
    c.add(chakrasUnlockedIn(first.map(n => n.id)));
    expect(c.waiting).toBe(true);
    c.begin({ far: false, wall: true, drop: false });
    runTo(c, () => false);
    expect(c.active).toBe(false);
    const again = k.track('synergyOn', { synergy: 'chakra_heart' }, 2);
    expect(chakrasUnlockedIn(again.map(n => n.id))).toEqual([]);
    c.add(chakrasUnlockedIn(again.map(n => n.id)));
    expect(c.waiting).toBe(false);
    const next = new AchievementKeeper(loadMeta(store), store);
    expect(next.track('synergyOn', { synergy: 'chakra_heart' }, 3)).toEqual([]);
    c.add(['root', 'root']);
    c.add(['root']);
    c.begin({ far: false, wall: true, drop: false });
    expect(c.chakra).toBe('root');
    c.add(['root']);
    expect(c.waiting).toBe(false);
    expect(chakrasUnlockedIn(['chakra.all', 'chakra.brow', 'brew.first'])).toEqual(['brow']);
  });

  it('near: glides to the map, draws the line, shows the card, waits for it, glides back', () => {
    const c = new ChakraCeremony();
    c.add(['throat']);
    expect(c.unshown().has('throat')).toBe(true);
    expect(c.begin({ far: false, wall: true, drop: false })).toEqual([]);
    expect(c.step).toBe('glide');
    expect(c.unshown().has('throat')).toBe(true);
    let card = false;
    const cues: CeremonyCue[] = [];
    for (let i = 0; i < 400 && c.active; i++) {
      const got = c.advance(1 / 30, { ready: true, cardOpen: card });
      if (got.includes('card')) card = true;
      if (c.step === 'read' && i > 200) card = false;
      if (c.step === 'draw') { expect(c.drawn()).toBeGreaterThanOrEqual(0); expect(c.drawn()).toBeLessThanOrEqual(1); }
      cues.push(...got);
    }
    expect(cues).toEqual(['draw', 'card', 'end']);
  });

  it('far: fades out, moves to the map, waits for the floor to be meshed, and comes back the same way', () => {
    const c = new ChakraCeremony();
    c.add(['root']);
    expect(c.begin({ far: true, wall: true, drop: false })).toEqual(['fadeOut']);
    const cues: CeremonyCue[] = [];
    let meshed = false, card = false;
    for (let i = 0; i < 600 && c.active; i++) {
      if (i === 60) meshed = true;
      const got = c.advance(1 / 30, { ready: meshed, cardOpen: card });
      if (got.includes('card')) card = true;
      if (c.step === 'read' && i > 200) card = false;
      cues.push(...got);
    }
    expect(cues).toEqual(['atMap', 'fadeIn', 'draw', 'card', 'fadeOut', 'atPlayer', 'fadeIn', 'end']);
  });

  it('after the seventh it drops the serpent before giving control back', () => {
    const c = new ChakraCeremony();
    c.add(['crown']);
    c.begin({ far: false, wall: true, drop: true });
    expect(runTo(c, () => false)).toEqual(['draw', 'card', 'drop', 'end']);
  });

  it('with the map broken, only the card is shown', () => {
    const c = new ChakraCeremony();
    c.add(['solar']);
    expect(c.begin({ far: true, wall: false, drop: false })).toEqual(['card']);
    expect(c.view({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, () => ({ x: 1, y: 1, z: 1, yaw: 0, pitch: 0 }))).toBeNull();
    expect(runTo(c, () => false)).toEqual(['end']);
  });

  it('an interrupted ceremony waits to be shown again; one past its card is not repeated', () => {
    const c = new ChakraCeremony();
    c.add(['brow']);
    c.begin({ far: false, wall: true, drop: false });
    c.advance(0.5, ready);
    c.abort();
    expect([c.active, c.waiting, [...c.unshown()]]).toEqual([false, true, ['brow']]);
    c.begin({ far: false, wall: true, drop: false });
    for (let i = 0; i < 200 && c.step !== 'back'; i++) c.advance(1 / 30, ready);
    expect(c.step).toBe('back');
    c.abort();
    expect([c.active, c.waiting]).toEqual([false, false]);
  });

  it('the camera starts at the player, ends facing the map from the room, and the line grows in three parts', () => {
    const player = { x: 0, y: 1.6, z: 9, yaw: Math.PI, pitch: 0.2 };
    const map = (d: number) => mapPose(100, 20, 200, d);
    expect(lerpPose(player, map(3), 0)).toEqual(player);
    expect(lerpPose(player, map(3), 1)).toMatchObject({ x: map(3).x, y: map(3).y, z: map(3).z, pitch: 0 });
    const m = chakraWallMount(100, 20, 200);
    expect(map(CEREMONY.close).z).toBeGreaterThan(m.z);
    expect(map(CEREMONY.close).yaw).toBe(0);
    expect(drawingParts(0)).toEqual({ dot: 0, line: 0, label: 0 });
    expect(drawingParts(1)).toEqual({ dot: 1, line: 1, label: 1 });
    const mid = drawingParts(0.5);
    expect(mid.dot).toBe(1);
    expect(mid.line).toBeGreaterThan(0);
    expect(mid.label).toBe(0);
  });

  it('freezes time: while it runs, the game\'s clock and the world do not advance', () => {
    const g: any = Object.create(Game.prototype);
    g.runItemById = new Map(ITEM_BY_ID);
    const c = new ChakraCeremony();
    c.add(['heart']);
    c.begin({ far: false, wall: true, drop: false });
    Object.assign(g, {
      rite: c, time: 12, simFrame: 3, chunks: { busy: false }, hud: { bannerOpen: false, presenceCard() {} },
      chakraWall: { show() {} }, keeper: { unlocked: () => true }, input: { suppress() {} },
      showChakraWall() {}, player: { body: {} },
    });
    for (let i = 0; i < 30; i++) g.simulate(1 / 30);
    expect(g.time).toBe(12);
    expect(g.simFrame).toBe(3);
    expect(c.active).toBe(true);
  });

  it('has its words in English and Spanish', () => {
    for (const cat of [EN, ES]) {
      const m = cat.messages as Record<string, string>;
      expect(m['chakra.rite.kicker']).toBeTruthy();
      for (const ch of CHAKRAS) expect(m[`chakra.${ch}.meaning`], ch).toBeTruthy();
    }
    for (const ch of CHAKRAS) expect(chakraAchievementId(ch)).toBe(`chakra.${ch}`);
  });
});
