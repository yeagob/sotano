import { beforeAll, describe, expect, it, vi } from 'vitest';
import { HEART } from '../src/entities/actors';
import { BERSERK_DAMAGE, BERSERK_JUMP, BERSERK_RANGE, BERSERK_SPEED, BLOOD_CHARGE_SECONDS, BLOOD_SLOT_SOURCE, HEALTH_UNIT, berserk, berserkLevel, berserkStats, bloodFill, hasHeartRoom, heartCount, heartFits, isLayer, landHit, stoneHalve, tickBloodCharge, TOXIC_DAMAGE, TOXIC_PERIOD, TOXIC_RADIUS, toxic, toxicHits, type BloodCharge, type HeartLayer, type ToxicCandidate } from '../src/entities/hearts';
import { floorHeartChances, HEART_CHANCE, RARE_HEARTS, rollHeart } from '../src/content/tables/hearts';
import { Rng, RunRandom } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus } from '../src/game/events';
import { Game } from '../src/game/game';
import { Player } from '../src/entities/player';
import { LOCALES } from '../src/i18n/locales';

// The game module reads the browser's pointer query once at load; Node has no matchMedia.
vi.hoisted(() => {
  const g = globalThis as { matchMedia?: unknown };
  g.matchMedia ??= () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined });
});
// Sounds are recorded, not played: the game's audio needs a browser.
const sfx = vi.hoisted(() => ({ played: [] as string[] }));
vi.mock('../src/audio/sfx', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/audio/sfx')>();
  return { ...real, sfxHeart: new Proxy({}, { get: (_target, name) => (kind?: unknown) => { sfx.played.push(name === 'collected' ? `collected:${kind}` : String(name)); } }) as typeof real.sfxHeart };
});

const u = (n: number) => n * HEALTH_UNIT;

describe('stone heart', () => {
  it('halves every hit, rounded down, with no threshold', () => {
    expect(stoneHalve(u(30))).toBeCloseTo(u(15));
    expect(stoneHalve(u(60))).toBeCloseTo(u(30));
    expect(stoneHalve(u(100))).toBeCloseTo(u(50));
    expect(stoneHalve(u(25))).toBeCloseTo(u(12));
    expect(stoneHalve(u(1))).toBe(0);
  });

  it('halves only while it is the heart taking the hit, and is lost for good when spent', () => {
    const layers: HeartLayer[] = [{ kind: 'blue', hp: HEART }, { kind: 'stone', hp: HEART }];
    let r = landHit(layers, u(60));
    expect(r.halved).toBe(true);
    expect(layers[1].hp).toBeCloseTo(u(70));
    r = landHit(layers, u(200));
    expect(r.lost).toEqual(['stone']);
    expect(layers.map(l => l.kind)).toEqual(['blue']);
    expect(layers[0].hp).toBeCloseTo(u(70));
    r = landHit(layers, u(60));
    expect(r.halved).toBe(false);
    expect(layers[0].hp).toBeCloseTo(u(10));
  });
});

describe('layers', () => {
  it('spend the most recently picked up heart first, then red health', () => {
    const layers: HeartLayer[] = [{ kind: 'berserker', hp: HEART }, { kind: 'blue', hp: HEART }];
    const r = landHit(layers, u(150));
    expect(r.lost).toEqual(['blue']);
    expect(layers).toEqual([{ kind: 'berserker', hp: u(50) }]);
    expect(r.rest).toBe(0);
    expect(berserk(layers)).toBe(true);
    const r2 = landHit(layers, u(80));
    expect(r2.lost).toEqual(['berserker']);
    expect(r2.rest).toBeCloseTo(u(30));
    expect(berserk(layers)).toBe(false);
  });

  it('count as hearts beside the red ones', () => {
    expect(heartCount(HEART * 2 + 1, [{ kind: 'blue', hp: HEART }])).toBe(4);
  });

  it('toll payments are never halved', () => {
    const layers: HeartLayer[] = [{ kind: 'stone', hp: HEART }];
    expect(landHit(layers, HEART, false).lost).toEqual(['stone']);
  });
});

describe('black heart', () => {
  it('is an extra heart like the blue one: a layer, one full heart, taken before the red health', () => {
    expect(isLayer('black')).toBe(true);
    const layers: HeartLayer[] = [];
    layers.push({ kind: 'black', hp: HEART });
    expect(heartCount(HEART * 2, layers)).toBe(3);
    const r = landHit(layers, u(60));
    expect(r.rest).toBe(0);
    expect(layers).toEqual([{ kind: 'black', hp: u(40) }]);
  });

  it('is spent before the blue heart under it, and is lost for good', () => {
    const layers: HeartLayer[] = [{ kind: 'blue', hp: HEART }, { kind: 'black', hp: HEART }];
    const r = landHit(layers, u(140));
    expect(r.lost).toEqual(['black']);
    expect(layers.map(l => l.kind)).toEqual(['blue']);
    expect(layers[0].hp).toBeCloseTo(u(60));
    expect(r.rest).toBe(0);
    expect(berserk(layers)).toBe(false);
  });

  it('is never halved (only the stone heart halves) and never a berserker heart', () => {
    const layers: HeartLayer[] = [{ kind: 'black', hp: HEART }];
    const r = landHit(layers, u(60));
    expect(r.halved).toBe(false);
    expect(r.dealt).toBeCloseTo(u(60));
    expect(berserk(layers)).toBe(false);
  });

  it('counts against the room for hearts: containers and extra hearts are at most fifteen', () => {
    expect(hasHeartRoom(8, [])).toBe(true);
    expect(hasHeartRoom(10, [{ kind: 'blue', hp: HEART }])).toBe(true);
    expect(hasHeartRoom(10, [{ kind: 'blue', hp: HEART }, { kind: 'black', hp: HEART }])).toBe(true);
    expect(hasHeartRoom(14, [])).toBe(true);
    expect(hasHeartRoom(14, [{ kind: 'blue', hp: HEART }])).toBe(false);
    expect(hasHeartRoom(15, [])).toBe(false);
    expect(hasHeartRoom(14, [], true)).toBe(false);
    // a running blood charge is a provisional container, so it holds a slot too (#498)
    expect(hasHeartRoom(10, [], true)).toBe(true);
  });

  it('is rare: 1 to 2 % of heart drops, below the blue and stone hearts', () => {
    expect(HEART_CHANCE.black).toEqual([0.01, 0.02]);
    expect(HEART_CHANCE.black[1]).toBeLessThan(HEART_CHANCE.blue[0]);
    expect(RARE_HEARTS).toContain('black');
    const chances = floorHeartChances(new RunRandom(3), 4), rng = new Rng(9), n = 40000;
    let black = 0;
    for (let i = 0; i < n; i++) if (rollHeart(rng, chances, 4) === 'black') black++;
    // a binomial estimate: within five standard errors of the chance drawn for this floor
    const se = Math.sqrt(chances.black * (1 - chances.black) / n);
    expect(Math.abs(black / n - chances.black)).toBeLessThan(5 * se);
  });

  describe('in the game (Game.collectHeart and heartLost, on a stub of the game)', () => {
    // The real methods run on a plain object with the systems they touch; the renderer is not needed.
    type GameMethods = { collectHeart(kind: string): boolean; heartLost(kind: string): void; heartFitsNow(kind: string): boolean };
    const methods = Game.prototype as unknown as GameMethods;
    const stub = (player: Player, maxHearts = 2) => {
      const toasts: string[] = [];
      const bus = { emit: (name: string, payload?: { amount?: number }) => ({ cancelled: false, amount: name === 'pickupCollect' ? payload?.amount ?? 0 : 0 }) };
      const game = {
        player, maxHp: HEART * maxHearts,
        stats: { get: (key: string) => (key === 'maxHearts' ? maxHearts : 0) },
        bus, hud: { toast: (key: string) => { toasts.push(key); } },
        particles: { burst: () => undefined }, heal: () => undefined, collect: () => true,
        heartFitsNow: methods.heartFitsNow,
      };
      return { game, toasts };
    };

    it('adds one full black heart at full health, without touching the red health, and toasts it', () => {
      const player = new Player();
      player.hp = HEART * 2;
      const { game, toasts } = stub(player);
      sfx.played.length = 0;
      expect(methods.collectHeart.call(game, 'black')).toBe(true);
      expect(player.layers).toEqual([{ kind: 'black', hp: HEART }]);
      expect(player.hp).toBe(HEART * 2);
      expect(toasts).toEqual(['heart.black']);
      expect(sfx.played).toEqual(['collected:black']);
    });

    it.each(['blue', 'black', 'stone', 'blood', 'star', 'berserker'])('plays the shared heart pickup once for a %s heart', kind => {
      const player = new Player();
      const { game } = stub(player);
      sfx.played.length = 0;
      expect(methods.collectHeart.call(game, kind)).toBe(true);
      expect(sfx.played).toEqual([`collected:${kind}`]);
    });

    it('stays on the floor when the room for hearts is full', () => {
      const player = new Player();
      player.hp = HEART * 2;
      player.layers = Array.from({ length: 13 }, () => ({ kind: 'blue' as const, hp: HEART }));
      const { game, toasts } = stub(player);
      expect(methods.collectHeart.call(game, 'black')).toBe(false);
      expect(player.layers).toHaveLength(13);
      expect(toasts).toEqual([]);
    });

    it('toasts its own line and plays the lost sound when a black heart is spent', () => {
      const player = new Player();
      const { game, toasts } = stub(player);
      sfx.played.length = 0;
      methods.heartLost.call(game, 'black');
      expect(toasts).toEqual(['heart.blackLost']);
      expect(sfx.played).toContain('layerLost');
    });

    it('has its pickup and lost lines in both shipped languages', () => {
      for (const locale of LOCALES) {
        expect(locale.messages['heart.black']).toBeTruthy();
        expect(locale.messages['heart.blackLost']).toBeTruthy();
      }
    });
  });
});

describe('black heart aura (#178)', () => {
  // the player's body centre is at (0, 1, 0); a projection 1 tall stands on the floor at y = 0.5 so its centre is level with it
  const at = (x: number, z: number, over: Partial<ToxicCandidate> = {}): ToxicCandidate => ({
    kind: 'projection', faction: 'projection', alive: true, spawning: 0,
    body: { x, y: 0.5, z, h: 1, hw: 0.3 }, spec: { kind: 'projection' }, ...over,
  });

  it('is two blocks around the player, measured to the edge of the projection', () => {
    expect(TOXIC_RADIUS).toBe(2);
    expect(toxicHits(at(1, 0), 0, 1, 0)).toBe(true);
    expect(toxicHits(at(2.3, 0), 0, 1, 0)).toBe(true);
    expect(toxicHits(at(1.6, 1.6), 0, 1, 0)).toBe(true);
    expect(toxicHits(at(2.4, 0), 0, 1, 0)).toBe(false);
    expect(toxicHits(at(0, 4), 0, 1, 0)).toBe(false);
    // above or below the player by more than the radius is out of reach
    expect(toxicHits({ ...at(0, 0), body: { x: 0, y: 4, z: 0, h: 1, hw: 0.3 } }, 0, 1, 0)).toBe(false);
  });

  it('hurts hostile projections and bosses, never allies, creatures, presences, the player or the materialising', () => {
    expect(toxicHits(at(1, 0, { spec: { kind: 'boss' } }), 0, 1, 0)).toBe(true);
    expect(toxicHits(at(1, 0, { faction: 'self' }), 0, 1, 0)).toBe(false);
    expect(toxicHits(at(1, 0, { faction: 'neutral', spec: { kind: 'creature' } }), 0, 1, 0)).toBe(false);
    expect(toxicHits(at(1, 0, { spec: { kind: 'creature' } }), 0, 1, 0)).toBe(false);
    expect(toxicHits(at(1, 0, { faction: 'neutral', spec: { kind: 'presence' } }), 0, 1, 0)).toBe(false);
    expect(toxicHits(at(0, 0, { kind: 'player', faction: 'self', spec: undefined }), 0, 1, 0)).toBe(false);
    expect(toxicHits(at(1, 0, { spawning: 0.5 }), 0, 1, 0)).toBe(false);
    expect(toxicHits(at(1, 0, { alive: false }), 0, 1, 0)).toBe(false);
  });

  it('is on while any black heart is held, once however many', () => {
    expect(toxic([])).toBe(false);
    expect(toxic([{ kind: 'blue', hp: HEART }])).toBe(false);
    expect(toxic([{ kind: 'blue', hp: HEART }, { kind: 'black', hp: 1 }])).toBe(true);
  });

  describe('in the game (Game.toxicAura on a stub of the game)', () => {
    type AuraGame = { toxicAura(dt: number): void };
    const aura = (Game.prototype as unknown as AuraGame).toxicAura;
    const stub = (player: Player, actors: ToxicCandidate[]) => {
      const hits: { target: ToxicCandidate; amount: number; kind: string; kx: number; kz: number }[] = [];
      const blocks: unknown[] = [];
      const game = {
        player, toxicT: 0, toxicMoteT: 0, toxicMotes: 0,
        actors: { all: () => actors },
        damageActor: (target: ToxicCandidate, amount: number, kind: string, _source: string, _owner: number, kx = 0, kz = 0) => { hits.push({ target, amount, kind, kx, kz }); return true; },
        damageBlock: (...a: unknown[]) => { blocks.push(a); return false; },
        breakBlock: (...a: unknown[]) => { blocks.push(a); return false; },
        particles: { burst: () => undefined },
      };
      return { game, hits, blocks };
    };
    const holding = () => {
      const player = new Player();
      player.body.x = 0; player.body.y = 0.1; player.body.z = 0;
      player.layers = [{ kind: 'black', hp: HEART }];
      return player;
    };

    it('Toxicity provides exactly one aura with or without a black heart', () => {
      for (const black of [false, true]) {
        const player = holding();
        if (!black) player.layers = [];
        const { game, hits } = stub(player, [at(1.5, 0)]);
        Object.assign(game, { inventory: { has: (id: string) => id === 'toxicity' } });
        aura.call(game, 1);
        expect(hits).toHaveLength(1);
      }
    });

    it('touches each projection in reach once a second for its damage, with no knockback, and no blocks', () => {
      const near = at(1.5, 0), far = at(5, 0), ally = at(-1, 0, { faction: 'self' });
      const { game, hits, blocks } = stub(holding(), [near, far, ally]);
      sfx.played.length = 0;
      aura.call(game, TOXIC_PERIOD * 0.5);
      expect(hits).toHaveLength(0);
      aura.call(game, TOXIC_PERIOD * 0.5);
      expect(hits).toEqual([{ target: near, amount: TOXIC_DAMAGE, kind: 'item', kx: 0, kz: 0 }]);
      expect(sfx.played).toContain('blackAura');
      for (let i = 0; i < 4; i++) aura.call(game, TOXIC_PERIOD);
      expect(hits).toHaveLength(5);
      expect(blocks).toEqual([]);
    });

    it('is silent when nothing is in reach', () => {
      const { game, hits } = stub(holding(), [at(6, 0)]);
      sfx.played.length = 0;
      aura.call(game, TOXIC_PERIOD);
      expect(hits).toHaveLength(0);
      expect(sfx.played).not.toContain('blackAura');
    });

    it('stops when the black heart is spent, and when the player is dead', () => {
      const player = holding();
      const { game, hits } = stub(player, [at(1, 0)]);
      aura.call(game, TOXIC_PERIOD);
      expect(hits).toHaveLength(1);
      landHit(player.layers, HEART);
      expect(player.layers).toEqual([]);
      for (let i = 0; i < 3; i++) aura.call(game, TOXIC_PERIOD);
      expect(hits).toHaveLength(1);
      player.layers = [{ kind: 'black', hp: HEART }];
      player.dead = true;
      aura.call(game, TOXIC_PERIOD);
      expect(hits).toHaveLength(1);
    });
  });
});

describe('blood charge (#498)', () => {
  it('completes after about 30 seconds of uninterrupted charge, and reports its fill on the way', () => {
    const c: BloodCharge = { t: 0 };
    expect(BLOOD_CHARGE_SECONDS).toBe(30);
    let seconds = 0;
    while (!tickBloodCharge(c, 1 / 60)) { seconds += 1 / 60; expect(bloodFill(c)).toBeLessThan(1); }
    seconds += 1 / 60;
    expect(seconds).toBeGreaterThan(29.9);
    expect(seconds).toBeLessThan(30.1);
    expect(c.t).toBe(BLOOD_CHARGE_SECONDS);
    expect(bloodFill(c)).toBe(1);
  });
});

describe('blood heart at full health (#146)', () => {
  const slot = (stats: StatSheet) => stats.add({ stat: 'maxHearts', layer: 'add', value: 1, source: BLOOD_SLOT_SOURCE });

  it('each blood heart taken at full health adds one heart container, and the run clears them', () => {
    const stats = new StatSheet();
    expect(stats.get('maxHearts')).toBe(3);
    slot(stats);
    slot(stats);
    expect(stats.get('maxHearts')).toBe(5);
    stats.removeSource(BLOOD_SLOT_SOURCE);
    expect(stats.get('maxHearts')).toBe(3);
  });

  it('never opens past the fifteen heart slots shared with blue, stone and berserker hearts', () => {
    const stats = new StatSheet();
    for (let i = 0; i < 20; i++) slot(stats);
    expect(stats.get('maxHearts')).toBe(15);
    expect(hasHeartRoom(stats.get('maxHearts'), [])).toBe(false);
    expect(hasHeartRoom(10, [{ kind: 'blue', hp: HEART }])).toBe(true);
    expect(hasHeartRoom(14, [{ kind: 'blue', hp: HEART }])).toBe(false);
    expect(hasHeartRoom(3, [])).toBe(true);
  });
});

describe('blood heart in the game (#498)', () => {
  // The real Game methods on a stand-in object (Object.create(Game.prototype)) that holds only what they read:
  // the stat sheet, the player, the bus, the HUD toast, the particles and the few systems the damage path calls.
  let Game: typeof import('../src/game/game').Game;
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    try {
      ({ Game } = await import('../src/game/game'));
    } finally {
      vi.unstubAllGlobals();
    }
  }, 120000);

  // `extra` heart containers beyond the three the player starts with; hp is set from the resulting maximum.
  function rig(extra: number, hpOf: (maxHp: number) => number) {
    const stats = new StatSheet();
    for (let i = 0; i < extra; i++) stats.add({ stat: 'maxHearts', layer: 'add', value: 1, source: 'test' });
    const maxHp = Math.floor(stats.get('maxHearts')) * HEART;
    const player = new Player();
    player.hp = hpOf(maxHp);
    const toast = vi.fn();
    const g = Object.assign(Object.create(Game.prototype), {
      player, stats, bus: createBus(), hud: { toast, setBerserk: () => {} }, particles: { burst: () => {} },
      potions: { active: [] }, berserkOn: false, blasts: { current: null }, allyOwns: () => false, hurtFeedback: () => {},
    }) as Game;
    return { g, player, stats, toast };
  }
  type GameMethods = { collectHeart(kind: string): boolean; updateHearts(dt: number): void; damageActor(...a: unknown[]): boolean };
  // read after beforeAll, when the game module is loaded
  const m = new Proxy({} as Record<string, unknown>, { get: (_t, name) => (Game.prototype as unknown as Record<string, unknown>)[name as string] }) as unknown as GameMethods;
  /** Runs the game's heart clock for `seconds` in 60 steps a second (the frame clock the game uses). */
  const run = (g: Game, seconds: number) => { for (let i = 0; i < Math.round(seconds * 60); i++) m.updateHearts.call(g, 1 / 60); };
  const hit = (g: Game, player: Player, amount: number) => m.damageActor.call(g, player, amount, 'contact', 'test', 'world');

  it('picking one up grants a provisional container: it charges, the containers and the health stay as they were', () => {
    const { g, player, stats, toast } = rig(0, max => max - HEART);
    expect(m.collectHeart.call(g, 'blood')).toBe(true);
    expect(player.blood).toEqual({ t: 0 });
    expect(stats.get('maxHearts')).toBe(3);
    expect(player.hp).toBe(2 * HEART);
    expect(toast).toHaveBeenCalledWith('heart.blood');
  });

  it('a second blood heart waits while a charge runs, and the fifteen-slot cap refuses one outright', () => {
    const { g, player, toast } = rig(0, max => max);
    player.blood = { t: 5 };
    expect(m.collectHeart.call(g, 'blood')).toBe(false);
    expect(player.blood).toEqual({ t: 5 });
    expect(toast).not.toHaveBeenCalled();
    const full = rig(15, max => max);
    expect(m.collectHeart.call(full.g, 'blood')).toBe(false);
    expect(full.player.blood).toBeNull();
    expect(heartFits('blood', HEART * 3, HEART * 3, 3, [], true)).toBe(false);
    expect(heartFits('blood', HEART * 3, HEART * 3, 3, [])).toBe(true);
  });

  it('an uninterrupted charge completes after about 30 seconds: the max container count rises by one', () => {
    const { g, player, stats } = rig(0, max => max - HEART);
    m.collectHeart.call(g, 'blood');
    run(g, 29);
    expect(player.blood).not.toBeNull();
    expect(stats.get('maxHearts')).toBe(3);
    run(g, 1.5);
    expect(player.blood).toBeNull();
    expect(stats.get('maxHearts')).toBe(4);
  });

  it('a small hit during the charge removes the whole provisional container and its fill, and nothing is granted', () => {
    const { g, player, stats, toast } = rig(0, max => max);
    m.collectHeart.call(g, 'blood');
    run(g, 12);
    const before = player.hp;
    expect(hit(g, player, HEALTH_UNIT)).toBe(true);
    expect(player.blood).toBeNull();
    expect(player.hp).toBeCloseTo(before - HEALTH_UNIT);
    expect(toast).toHaveBeenLastCalledWith('heart.bloodBroken');
    run(g, 40);
    expect(stats.get('maxHearts')).toBe(3);
    expect(toast).not.toHaveBeenCalledWith('heart.bloodSlot');
  });

  it('a hit after the container has completed does not remove it', () => {
    const { g, player, stats, toast } = rig(0, max => max);
    m.collectHeart.call(g, 'blood');
    run(g, 31);
    expect(stats.get('maxHearts')).toBe(4);
    const before = player.hp;
    expect(hit(g, player, HEALTH_UNIT)).toBe(true);
    expect(stats.get('maxHearts')).toBe(4);
    expect(player.blood).toBeNull();
    expect(player.hp).toBeCloseTo(before - HEALTH_UNIT);
    expect(toast).not.toHaveBeenCalledWith('heart.bloodBroken');
  });

  it('a hit that does no damage (an invulnerable player) leaves the charge running', () => {
    const { g, player, stats } = rig(0, max => max);
    m.collectHeart.call(g, 'blood');
    run(g, 5);
    player.invulnT = 1;
    expect(hit(g, player, HEALTH_UNIT)).toBe(false);
    expect(player.blood).toEqual({ t: expect.closeTo(5, 1) });
    run(g, 26);
    expect(stats.get('maxHearts')).toBe(4);
  });
});

describe('heart drops', () => {
  it('draw each kind\'s chance inside its range, from the seed, per floor', () => {
    const a = floorHeartChances(new RunRandom(7), 3), b = floorHeartChances(new RunRandom(7), 3), c = floorHeartChances(new RunRandom(8), 3);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    for (const k of RARE_HEARTS) {
      expect(a[k]).toBeGreaterThanOrEqual(HEART_CHANCE[k][0]);
      expect(a[k]).toBeLessThanOrEqual(HEART_CHANCE[k][1]);
    }
  });

  it('are mostly red, and the berserker heart is the rarest', () => {
    const chances = floorHeartChances(new RunRandom(11), 2), rng = new Rng(5), n = 40000;
    const counts = new Map<string, number>();
    for (let i = 0; i < n; i++) { const k = rollHeart(rng, chances, 2); counts.set(k, (counts.get(k) ?? 0) + 1); }
    expect((counts.get('red') ?? 0) / n).toBeGreaterThan(0.6);
    for (const k of RARE_HEARTS) expect((counts.get(k) ?? 0) / n).toBeCloseTo(chances[k], 1);
    expect(Math.min(...RARE_HEARTS.map(k => HEART_CHANCE[k][1]))).toBe(HEART_CHANCE.berserker[1]);
  });
});

describe('berserker hearts stack (#554)', () => {
  it('one heart, or the draught alone, is level one; each further heart is one more level; the draught adds nothing to hearts', () => {
    const heart = (): HeartLayer => ({ kind: 'berserker', hp: HEART });
    expect(berserkLevel([], false)).toBe(0);
    expect(berserkLevel([], true)).toBe(1);
    expect(berserkLevel([heart()], false)).toBe(1);
    expect(berserkLevel([heart()], true)).toBe(1);
    expect(berserkLevel([heart(), heart()], false)).toBe(2);
    expect(berserkLevel([heart(), heart(), heart()], true)).toBe(3);
    expect(berserkLevel([{ kind: 'blue', hp: HEART }], false)).toBe(0);
  });

  it('one heart gives exactly the single-heart values: damage, jump and range ×1.5, ×1.5, ×0.3; move speed ×1.5', () => {
    expect(BERSERK_DAMAGE).toBe(1.5);
    expect(BERSERK_JUMP).toBe(1.5);
    expect(BERSERK_RANGE).toBe(0.3);
    expect(BERSERK_SPEED).toBe(1.5);
    expect(berserkStats(0)).toEqual([]);
    expect(berserkStats(1)).toEqual([
      { stat: 'damage', value: 1.5 }, { stat: 'moveSpeed', value: 1.5 }, { stat: 'jump', value: 1.5 }, { stat: 'range', value: 0.3 },
    ]);
  });

  it('two hearts apply damage, jump and range again (×2.25, ×2.25, ×0.09); move speed stays ×1.5', () => {
    const two = Object.fromEntries(berserkStats(2).map(m => [m.stat, m.value]));
    expect(two.damage).toBeCloseTo(2.25);
    expect(two.jump).toBeCloseTo(2.25);
    expect(two.range).toBeCloseTo(0.09);
    expect(two.moveSpeed).toBe(1.5);
  });

  it('three hearts: damage and jump ×3.375, range ×0.027, move speed ×1.5', () => {
    const three = Object.fromEntries(berserkStats(3).map(m => [m.stat, m.value]));
    expect(three.damage).toBeCloseTo(3.375);
    expect(three.jump).toBeCloseTo(3.375);
    expect(three.range).toBeCloseTo(0.027);
    expect(three.moveSpeed).toBe(1.5);
  });
});

describe('berserker stacking in the game (#554)', () => {
  // The real heart clock on a stand-in object (Object.create(Game.prototype)): the stat sheet, the player and the
  // few systems the clock calls. The berserk tread and the black aura are left out: they are not under test here.
  function rig() {
    const stats = new StatSheet();
    const player = new Player();
    const g = Object.assign(Object.create(Game.prototype), {
      player, stats, bus: createBus(), hud: { toast: () => {}, setBerserk: () => {}, shake: () => {} },
      particles: { burst: () => {} }, potions: { active: [] }, berserkOn: false, appliedBerserkLevel: 0,
      berserkTread: () => {}, toxicAura: () => {},
    }) as Game;
    return { g, player, stats };
  }
  const tick = (g: Game) => (Game.prototype as unknown as { updateHearts(dt: number): void }).updateHearts.call(g, 1 / 60);
  const heart = (): HeartLayer => ({ kind: 'berserker', hp: HEART });

  it('the stats follow the number of berserker hearts held, and fall back when one is spent', () => {
    const { g, player, stats } = rig();
    const base = new StatSheet();
    tick(g);
    expect(stats.get('damage')).toBe(base.get('damage'));

    player.layers = [heart()];
    tick(g);
    expect(stats.get('damage')).toBeCloseTo(base.get('damage') * 1.5);
    expect(stats.get('jump')).toBeCloseTo(base.get('jump') * 1.5);
    expect(stats.get('range')).toBeCloseTo(base.get('range') * 0.3);
    expect(stats.get('moveSpeed')).toBeCloseTo(base.get('moveSpeed') * 1.5);

    player.layers.push(heart());
    tick(g);
    expect(stats.get('damage')).toBeCloseTo(base.get('damage') * 2.25);
    expect(stats.get('jump')).toBeCloseTo(base.get('jump') * 2.25);
    expect(stats.get('range')).toBeCloseTo(base.get('range') * 0.09);
    expect(stats.get('moveSpeed')).toBeCloseTo(base.get('moveSpeed') * 1.5);

    player.layers.push(heart());
    tick(g);
    expect(stats.get('damage')).toBeCloseTo(base.get('damage') * 3.375);
    expect(stats.get('range')).toBeCloseTo(base.get('range') * 0.027);

    player.layers.pop();
    tick(g);
    expect(stats.get('damage')).toBeCloseTo(base.get('damage') * 2.25);

    player.layers = [];
    tick(g);
    expect(stats.get('damage')).toBe(base.get('damage'));
    expect(stats.get('range')).toBe(base.get('range'));
    expect(g.berserk).toBe(false);
  });

  it('the draught alone is one level, and a dead player has none', () => {
    const { g, player, stats } = rig();
    const base = new StatSheet();
    (g.potions as unknown as { active: unknown[] }).active.push({ potion: 'berserker-draught' });
    tick(g);
    expect(stats.get('damage')).toBeCloseTo(base.get('damage') * 1.5);
    player.dead = true;
    tick(g);
    expect(stats.get('damage')).toBe(base.get('damage'));
  });
});
