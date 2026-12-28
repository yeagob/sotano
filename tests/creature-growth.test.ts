import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { CREATURE_FADE_SECONDS, Enemies, type EnemyHost } from '../src/entities/enemies';
import { birthHp, type EnemyDef } from '../src/enemies/types';
import { GROWTH_MAX, GROWTH_STEP, grownScale, growsUnder, setScale } from '../src/entities/growth';
import { claimCreatureGrowthGift } from '../src/content/tables/heart-gifts';
import doubt from '../src/content/enemies/doubt';
import { CREATURES, CREATURE_BY_ID } from '../src/content/creatures';
import { FlowField, reachOf, type RoomArea } from '../src/enemies/flowfield';
import type { Actor } from '../src/entities/actors';
import { TouchRouter } from '../src/combat/touch-router';

// Game is loaded for the wiring tests below (its intention and push methods run on a stand-in).
vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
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
}, 60000);

const host = (): EnemyHost => ({
  draw: () => 0.5, solid: () => false, worldVersion: () => 1, actors: () => [] as Actor[], actor: () => undefined,
  room: () => ({ id: 0, x0: 0, y0: 0, z0: 0, w: 13, d: 7, hx: 0, hz: 0 }), elemVersion: () => 0,
  pickupsIn: () => [],
  hazard: () => null, contact: () => {}, practices: () => [], health: () => 48, bombs: () => 0, placeBomb: () => {}, projectileHit: () => {}, projectileBlock: () => false,
  smash: () => false, burst: () => {}, died: () => {}, particles: () => {}, hurtActor: () => {},
  affectActor: () => {}, arena: () => {}, summon: () => {}, cue: () => {}, quake: () => {}, drop: () => {}, suffocate: () => {},
} as EnemyHost);

const beast = (id: string) => ({ ...CREATURE_BY_ID.get(id)!, surface: undefined });

const friend = (en: Enemies, def: EnemyDef = beast('huddler')) => {
  const e = en.spawn(def, 7, 0, 3, 0, 3, birthHp(def), def.speed, 0, new Set(['creature']));
  e.faction = 'neutral';
  e.spawning = 0;
  e.hold = 1e6;
  return e;
};

describe('creatures grow under love shots', () => {
  it('each love shot adds one step, and growth stops at three times the birth size', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const e = friend(en);
    expect(e.scale).toBe(1);
    for (let n = 1; n <= 8; n++) {
      en.grow(e);
      expect(e.scale).toBeCloseTo(1 + GROWTH_STEP * n, 9);
    }
    expect(e.scale).toBe(GROWTH_MAX);
    for (let n = 0; n < 12; n++) en.grow(e);
    expect(e.scale).toBe(GROWTH_MAX);
    expect(e.body.hw).toBeCloseTo(CREATURE_BY_ID.get('huddler')!.size[0] * GROWTH_MAX, 9);
    expect(e.body.h).toBeCloseTo(CREATURE_BY_ID.get('huddler')!.size[1] * GROWTH_MAX, 9);
  });

  it('the scale is clamped to one to three, whatever is asked of it', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const e = friend(en);
    setScale(e, 0.2);
    expect(e.scale).toBe(1);
    setScale(e, 10);
    expect(e.scale).toBe(GROWTH_MAX);
    expect(grownScale(GROWTH_MAX)).toBe(GROWTH_MAX);
  });

  it('the hitbox and the visual size match at every step', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const e = friend(en);
    const def = CREATURE_BY_ID.get('huddler')!;
    for (let n = 0; n <= 8; n++) {
      if (n > 0) en.grow(e);
      en.update(1 / 60);
      const b = e.body, v = en.viewOf(e.id)!;
      expect(b.hw).toBeCloseTo(def.size[0] * e.scale, 9);
      expect(b.h).toBeCloseTo(def.size[1] * e.scale, 9);
      expect(v.group.scale.x).toBeCloseTo(e.scale, 9);
      expect(v.group.scale.y).toBeCloseTo(e.scale, 9);
      // a shot just inside the box's edge hits; just outside it misses
      const y = b.y + b.h / 2;
      expect(en.at(b.x + b.hw * 0.99, y, b.z, 0)).toBe(e.id);
      expect(en.at(b.x + b.hw * 1.01, y, b.z, 0)).toBe(-1);
    }
  });

  it('the navigation footprint is derived from the grown box: none at birth, one cell at three times', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const e = friend(en);
    expect(reachOf(e.body.hw)).toBe(0);
    for (let n = 0; n < 8; n++) en.grow(e);
    expect(reachOf(e.body.hw)).toBe(1);
  });
});

describe('navigation of a grown creature', () => {
  // A 9 × 5 room with a wall across x = 4 (tall, from the floor), and a gap of one or three cells in it.
  const room: RoomArea = { id: 0, x0: 0, y0: 0, z0: 0, w: 9, d: 5 };
  const narrow = (x: number, y: number, z: number) => y < 0 || (x === 4 && z !== 2 && y < 4);
  const wide = (x: number, y: number, z: number) => y < 0 || (x === 4 && (z === 0 || z === 4) && y < 4);

  it('a birth-size body routes through a one-cell gap', () => {
    const f = new FlowField(room, reachOf(0.2));
    f.update(narrow, 7.5, 2.5, 'v1');
    expect(f.direction(1.5, 2.5)).not.toBeNull();
  });

  it('a grown body (reach 1) cannot squeeze through a one-cell gap, so it has no way across', () => {
    const f = new FlowField(room, reachOf(0.6));
    f.update(narrow, 7.5, 2.5, 'v1');
    expect(f.direction(1.5, 2.5)).toBeNull();
    expect(f.direction(6.5, 2.5)).not.toBeNull();
  });

  it('a grown body routes through a three-cell gap', () => {
    const f = new FlowField(room, reachOf(0.6));
    f.update(wide, 7.5, 2.5, 'v1');
    expect(f.direction(1.5, 2.5)).not.toBeNull();
  });
});

describe('friendly actors grow, and negative shots shrink them back (#102)', () => {
  const def = CREATURE_BY_ID.get('huddler')!;

  it('a negative step takes a grown creature down one step, never below its birth size', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const e = friend(en);
    for (let n = 0; n < 4; n++) en.grow(e);
    en.shrink(e);
    expect(e.scale).toBeCloseTo(1 + GROWTH_STEP * 3, 9);
    expect(e.body.hw).toBeCloseTo(def.size[0] * e.scale, 9);
    expect(e.body.h).toBeCloseTo(def.size[1] * e.scale, 9);
    for (let n = 0; n < 10; n++) en.shrink(e);
    expect(e.scale).toBe(1);
    expect(e.body.hw).toBe(def.size[0]);
    expect(e.body.h).toBe(def.size[1]);
  });

  it('the hitbox and the visual size follow a shrink at every step', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const e = friend(en);
    for (let n = 0; n < 8; n++) en.grow(e);
    for (let n = 0; n <= 8; n++) {
      if (n > 0) en.shrink(e);
      en.update(1 / 60);
      const b = e.body, v = en.viewOf(e.id)!;
      expect(b.hw).toBeCloseTo(def.size[0] * e.scale, 9);
      expect(v.group.scale.x).toBeCloseTo(e.scale, 9);
      const y = b.y + b.h / 2;
      expect(en.at(b.x + b.hw * 0.99, y, b.z, 0)).toBe(e.id);
      expect(en.at(b.x + b.hw * 1.01, y, b.z, 0)).toBe(-1);
    }
  });

  it('only neutral creatures grow; allies, presences, the Boundary and projections do not', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const make = (id: number, faction: 'neutral' | 'self' | 'projection', tags: string[], kind = def) => {
      const e = en.spawn(kind, id, 0, 3, 0, 3, birthHp(kind), kind.speed, 0, new Set(tags));
      e.faction = faction;
      e.spawning = 0;
      return e;
    };
    expect(growsUnder(make(20, 'neutral', ['creature']))).toBe(true);
    expect(growsUnder(make(21, 'self', ['creature']))).toBe(false);
    expect(growsUnder(make(26, 'self', [], doubt))).toBe(false);
    expect(growsUnder(make(22, 'neutral', ['presence']))).toBe(false);
    expect(growsUnder(make(23, 'neutral', ['boundary']))).toBe(false);
    expect(growsUnder(make(24, 'projection', []))).toBe(false);
    expect(growsUnder(make(25, 'neutral', [], { ...def, kind: 'boss' } as typeof def))).toBe(false);
  });


  it('the maximum-growth gift is claimed once, even after a shrink and a second growth to three times', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const e = friend(en);
    for (let n = 0; n < 8; n++) en.grow(e);
    expect(claimCreatureGrowthGift(e.tags)).toBe(true);
    en.shrink(e);
    for (let n = 0; n < 8; n++) en.grow(e);
    expect(e.scale).toBe(GROWTH_MAX);
    expect(claimCreatureGrowthGift(e.tags)).toBe(false);
  });
});

/** Game's own intention and push methods on a stand-in: the real enemies and router; damage and gifts are recorded. */
function wiring(en: Enemies) {
  return Object.assign(Object.create(Game.prototype), {
    router: new TouchRouter(),
    enemies: en,
    particles: { burst() {} },
    player: { id: 0, body: { x: 0, y: 0, z: 0, hw: 0.3, h: 1.8 } },
    damageActor: vi.fn(() => true),
    habitats: { isTreeMember: () => false, release: vi.fn() },
    actors: { remove: vi.fn() },
    contacts: { forget: vi.fn() },
    projectionSeq: new Map(),
    bus: { off: vi.fn() },
    dropCreatureGrowthGift: vi.fn(),
    solid: () => false,
  });
}

describe('the wiring of shots in Game (#102)', () => {
  const def = CREATURE_BY_ID.get('huddler')!;
  const creature = (en: Enemies, id: number, scale = 1, kind: EnemyDef = beast('huddler')) => {
    const e = en.spawn(kind, id, 0, 3, 0, 3, birthHp(kind), kind.speed, 0, new Set(['creature']));
    e.faction = 'neutral';
    e.spawning = 0;
    e.hold = 1e6;
    setScale(e, scale);
    return e;
  };

  it('a warm negative shot shrinks a grown creature one step, and still harms it', () => {
    // bubbler answers both polarities (huddler answers only positive ones)
    const both = beast('bubbler');
    expect(both.responds).toBeUndefined();
    const en = new Enemies(new THREE.Scene(), host());
    const g = wiring(en);
    const e = en.spawn(both, 40, 0, 3, 0, 3, birthHp(both), both.speed, 0, new Set(['creature']));
    e.faction = 'neutral';
    e.spawning = 0;
    e.hold = 1e6;
    setScale(e, 2);
    g.intentTouch(e.id, 4, 0, 0, 'cut', 'sword', 'negative', true);
    expect(e.scale).toBeCloseTo(2 - GROWTH_STEP, 9);
    expect(e.body.hw).toBeCloseTo(both.size[0] * e.scale, 9);
    expect(g.damageActor).toHaveBeenCalledTimes(1);
  });

  it('a beam tick (not warm) does not shrink a grown creature', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const g = wiring(en);
    const e = creature(en, 41, 2, CREATURE_BY_ID.get('bubbler')!);
    g.intentTouch(e.id, 4, 0, 0, 'beam', 'beam', 'negative', false);
    expect(e.scale).toBe(2);
    expect(g.damageActor).not.toHaveBeenCalled();
  });

  it('a friendly creature responds to a negative intention even if its definition used to exclude it', () => {
    expect(def.responds).toBe('positive');
    const en = new Enemies(new THREE.Scene(), host());
    const g = wiring(en);
    const e = creature(en, 42, 2);
    g.intentTouch(e.id, 4, 0, 0, 'cut', 'sword', 'negative', true);
    expect(e.scale).toBeCloseTo(2 - GROWTH_STEP, 9);
  });

  it('a creature grows under warm love shots and rolls its maximum-growth gift once, even at full health', () => {
    const en = new Enemies(new THREE.Scene(), host());
    // the stand-in has no rooms, so a floor check would throw: the gift needs no floor
    const g = wiring(en);
    const cr = creature(en, 50);
    for (let n = 0; n < 8; n++) g.intentTouch(cr.id, 8, 0, 0, 'cut', 'love', 'positive', true);
    expect(cr.scale).toBe(GROWTH_MAX);
    expect(g.dropCreatureGrowthGift).toHaveBeenCalledTimes(1);
    expect(g.dropCreatureGrowthGift).toHaveBeenCalledWith(cr);
    for (let n = 0; n < 4; n++) g.intentTouch(cr.id, 8, 0, 0, 'cut', 'love', 'positive', true);
    expect(g.dropCreatureGrowthGift).toHaveBeenCalledTimes(1);

  });

  it('positive shots at full health show joy, negative intention alone shows hurt, and max growth sounds once per crossing', () => {
    const h = host();
    h.cue = vi.fn();
    const en = new Enemies(new THREE.Scene(), h);
    const g = wiring(en);
    const e = creature(en, 56, 1, CREATURE_BY_ID.get('mossling')!);
    e.hp = e.maxHp;
    const rig = en.viewOf(e.id)!.rig!;
    for (let n = 0; n < 2; n++) {
      g.intentTouch(e.id, 4, 0, 0, 'intent', 'intent', 'positive', true);
      en.update(1 / 60);
      expect(rig.mood).toBe('happy');
    }
    expect(h.cue).not.toHaveBeenCalled();
    g.intentTouch(e.id, 4, 0, 0, 'intent', 'intent', 'positive', true);
    expect(h.cue).toHaveBeenCalledTimes(1);
    expect(h.cue).toHaveBeenCalledWith('creatureJoy', e.body.x, e.body.y + e.body.h * 0.6, e.body.z);
    en.update(1 / 60);
    expect(rig.mood).toBe('happy');
    g.intentTouch(e.id, 4, 0, 0, 'intent', 'intent', 'positive', true);
    expect(e.alive).toBe(false);
    expect(g.intentTouch(e.id, 4, 0, 0, 'intent', 'intent', 'positive', true)).toBe(false);
    expect(h.cue).toHaveBeenCalledTimes(1);
    expect(g.dropCreatureGrowthGift).toHaveBeenCalledTimes(1);
    const other = creature(en, 57, 1.5, CREATURE_BY_ID.get('mossling')!);
    g.rooms = new Map();
    g.hurtEnemy(other, 0.1, 0, 0, { polarity: 'negative', warm: true }, null, true);
    en.update(1 / 60);
    expect(en.viewOf(other.id)!.rig!.mood).toBe('hurt');
  });

  it('real max-growth dispatch gives independent species gift and usable part only once', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const g = wiring(en);
    const e = creature(en, 54, 2.75, CREATURE_BY_ID.get('mossling')!);
    const chance = vi.fn(() => true), add = vi.fn((_type: string, ...args: unknown[]) => ({ args }));
    Object.assign(g, {
      rooms: new Map([[0, { floor: 0 }]]), seed: 1,
      rng: { stream: () => ({ chance, pick: () => 'heart' }) }, pickups: { add }, ejectReward: vi.fn(),
      dropCreatureGrowthGift: (Game.prototype as any).dropCreatureGrowthGift,
      dropImaginationGrowthGifts: (Game.prototype as any).dropImaginationGrowthGifts,
    });
    g.intentTouch(e.id, 4, 0, 0, 'intent', 'intent', 'positive', true);
    expect(e.scale).toBe(3);
    expect(chance).toHaveBeenCalledTimes(2);
    expect(add).toHaveBeenCalledTimes(2);
    expect(add.mock.calls[0][0]).toBe('flask');
    expect(add.mock.calls[1][0]).toBe('part');
    expect((add.mock.calls[1] as unknown[])[7]).toMatchObject({ id: 'mossling.heart' });
    g.intentTouch(e.id, 4, 0, 0, 'intent', 'intent', 'positive', true);
    expect(add).toHaveBeenCalledTimes(2);
  });

  it('the presence push uses the grown box, so a grown presence pushes the player from further out', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const g = wiring(en);
    const pres = en.spawn(beast('huddler'), 60, 0, 10, 0, 10, birthHp(def), def.speed, 0, new Set(['presence']));
    pres.faction = 'neutral';
    pres.spawning = 0;
    setScale(pres, 3);
    const grown = pres.body.hw / 2 + 0.3;
    // outside the birth push radius, inside the grown one
    expect(def.size[0] / 2 + 0.3).toBeLessThan(grown - 0.05);
    const b = g.player.body;
    b.x = 10 + grown - 0.05;
    b.z = 10;
    g.pushPresences();
    expect(Math.hypot(b.x - 10, b.z - 10)).toBeCloseTo(grown, 6);
  });
});


describe('friendly intention routing and destruction (#185)', () => {
  it('a converted projection heals without growing, and full health lets positive shots pass', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const e = en.spawn(doubt, 51, 0, 3, 0, 3, birthHp(doubt), doubt.speed, 0, new Set());
    e.faction = 'self'; e.spawning = 0; e.hp = e.maxHp / 2;
    const g = wiring(en);
    const target = () => en.at(e.body.x, e.body.y + e.body.h / 2, e.body.z, 0, x => g.meets(x, 'positive'));
    expect(target()).toBe(e.id);
    const hp = e.hp;
    g.intentTouch(e.id, 4, 0, 0, 'intent', 'intent', 'positive', true);
    expect(e.hp).toBeCloseTo(hp + 2);
    g.intentTouch(e.id, e.maxHp * 2, 0, 0, 'intent', 'intent', 'positive', true);
    expect(e.hp).toBe(e.maxHp);
    expect(target()).toBe(-1);
    expect(g.meets(e, 'negative')).toBe(true);
    expect(e.scale).toBe(1);
    expect(e.body.hw).toBe(doubt.size[0]);
    expect(e.body.h).toBe(doubt.size[1]);
    expect(g.dropCreatureGrowthGift).not.toHaveBeenCalled();
  });

  it('player-caused harm can release a neutral creature, environmental harm still hides it', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const e = friend(en, CREATURE_BY_ID.get('huddler')!), g = wiring(en);
    g.rooms = new Map();
    for (let hit = 0; hit < 3; hit++) g.hurtEnemy(e, 99, 0, 0, { polarity: 'negative', warm: true }, null, true);
    expect(e.alive).toBe(false);
    const other = friend(en);
    en.hurt(other, 99, 0, 0);
    expect(other.alive).toBe(true);
    expect(other.hidden).toBe(true);
  });
  it("the game damage pipeline allows the player's explosive damage to release a creature", () => {
    const en = new Enemies(new THREE.Scene(), host());
    const e = friend(en, CREATURE_BY_ID.get('huddler')!), g = wiring(en);
    g.damageActor = Game.prototype.damageActor;
    g.blasts = { current: null };
    g.bus = { emit: (_name: string, event: object) => ({ ...event, cancelled: false }) };
    g.rooms = new Map();
    for (let hit = 0; hit < 3; hit++) g.damageActor(e, 99, 'explosion', 'test', g.player.id);
    expect(e.alive).toBe(false);
  });
});


describe('three player impacts and a smooth creature release (#1279)', () => {
  it.each(CREATURES.map(d => [d.id, d] as const))('%s survives any two player hits and shrinks on exactly the third', (_, def) => {
    const h = host(); h.died = vi.fn();
    const en = new Enemies(new THREE.Scene(), h), g = wiring(en);
    g.rooms = new Map();
    const e = en.spawn(def, 77, 0, 3, 0, 3, birthHp(def), def.speed, 0, new Set(['creature']));
    e.faction = 'neutral'; e.spawning = 0; e.hold = 1e6;
    setScale(e, 2.5);
    en.update(1 / 60);
    const view = en.viewOf(e.id)!;
    for (let hit = 1; hit <= 3; hit++) {
      g.hurtEnemy(e, hit === 2 ? 0.001 : 1e6, 0, 0, { polarity: 'negative', warm: true }, null, true);
      expect(e.hp).toBeCloseTo(e.maxHp * (3 - hit) / 3);
      expect(e.alive).toBe(hit < 3);
      if (hit < 3) {
        en.update(1 / 60);
        expect(view.rig!.mood).toBe('hurt');
        expect(h.died).not.toHaveBeenCalled();
      }
    }
    expect(h.died).toHaveBeenCalledTimes(1);
    expect(en.get(e.id)).toBeUndefined();
    expect(en.at(e.body.x, e.body.y + e.body.h / 2, e.body.z, 1)).toBe(-1);
    expect(en.viewOf(e.id)).toBe(view);
    const before = view.group.scale.x;
    en.update(CREATURE_FADE_SECONDS / 4);
    expect(view.group.scale.x).toBeGreaterThan(0);
    expect(view.group.scale.x).toBeLessThan(before);
    expect(view.rig!.mood).toBe('hurt');
    en.update(CREATURE_FADE_SECONDS / 4);
    expect(view.group.scale.x).toBeCloseTo(before * 0.5);
    en.update(CREATURE_FADE_SECONDS);
    expect(en.viewOf(e.id)).toBeUndefined();
    expect(view.group.parent).toBeNull();
    expect(h.died).toHaveBeenCalledTimes(1);
  });

  it('a continuous negative beam stroke cannot spend three lives with its repeat ticks', () => {
    const en = new Enemies(new THREE.Scene(), host()), g = wiring(en);
    const e = friend(en, CREATURE_BY_ID.get('huddler')!);
    g.rooms = new Map();
    g.damageActor = Game.prototype.damageActor;
    g.blasts = { current: null };
    g.bus = { emit: (_name: string, event: object) => ({ ...event, cancelled: false }) };
    for (let stroke = 1; stroke <= 3; stroke++) {
      g.intentTouch(e.id, 100, 0, 0, 'beam', 'beam', 'negative', true);
      for (let tick = 0; tick < 10; tick++) g.intentTouch(e.id, 100, 0, 0, 'beam', 'beam', 'negative', false);
      expect(e.alive).toBe(stroke < 3);
      expect(e.hp).toBeCloseTo(e.maxHp * (3 - stroke) / 3);
    }
  });

  it('positive healing restores lives without changing the existing gift or growth mechanics', () => {
    const en = new Enemies(new THREE.Scene(), host()), g = wiring(en);
    const e = friend(en, CREATURE_BY_ID.get('huddler')!); g.rooms = new Map();
    g.hurtEnemy(e, 100, 0, 0, { polarity: 'negative', warm: true }, null, true);
    expect(e.hp).toBeCloseTo(e.maxHp * 2/3);
    g.intentTouch(e.id, 100, 0, 0, 'intent', 'intent', 'positive', true);
    expect(e.hp).toBe(e.maxHp);
    expect(e.scale).toBeCloseTo(1 + 2 / 3);
    for (let hit = 1; hit <= 3; hit++) {
      g.hurtEnemy(e, 100, 0, 0, { polarity: 'negative', warm: true }, null, true);
      expect(e.alive).toBe(hit < 3);
    }
  });
});
