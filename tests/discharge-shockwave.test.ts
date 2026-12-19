// Discharge as a jump attack (issue #532). A long landing sends one shockwave: twice the old damage (8), about twice
// the old area (4.25 blocks, area ≈ 2 × 3²), a strong knock, once per landing; enemies outside it are untouched. The
// landing also wears the ground under the feet by 10% of the player's excavation strength (the `mining` stat), so one
// landing never breaks a normal block and repeated landings do. The item hook runs through the real Inventory; the Game
// methods run on a stand-in (Object.create(Game.prototype)) that records what they ask for.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ITEMS } from '../src/content/items';
import { SYNERGIES } from '../src/content/synergies';
import { mat } from '../src/content/materials';
import { Rng } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
import { prefersReducedMotion } from '../src/game/settings';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: silent, unlockAudio: () => {} };
});
vi.mock('../src/game/settings', async orig => ({ ...(await orig<typeof import('../src/game/settings')>()), prefersReducedMotion: vi.fn(() => false) }));

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 60_000);

// ───────────────────────── the hook, through the real Inventory ─────────────────────────

/** A host stub with the verbs the landing uses; everything else is absent (the hook never reaches it). */
function host() {
  const bus = createBus();
  const stats = new StatSheet();
  const pulse: unknown[][] = [];
  const blocks: unknown[][] = [];
  const api = {
    bus,
    stats: () => stats.all,
    has: () => false,
    hasTag: () => false,
    held: () => [],
    rng: () => new Rng(3),
    time: () => 0,
    memory: () => ({}),
    pulse: (...a: unknown[]) => { pulse.push(a); },
    damageBlock: (...a: unknown[]) => { blocks.push(a); return false; },
    message: () => {},
    defer: (fn: () => void) => bus.defer(fn),
  } as unknown as HostApi;
  const inv = new Inventory(new Map(ITEMS.map(i => [i.id, i])), SYNERGIES, stats, () => bus, () => api);
  return { bus, stats, inv, pulse, blocks };
}

const landing = (fallSpeed: number, x = 10.5, y = 3, z = 10.5) => ({ fallSpeed, cause: 'fall' as const, x, y, z, acted: new Set<string>() });

describe('Discharge: the landing wave', () => {
  it('a long landing sends one wave of 4.25 blocks, 8 damage and a strong knock', () => {
    const h = host();
    h.inv.gain('discharge');
    h.bus.emit('land', landing(12));
    h.bus.flush();
    expect(h.pulse).toEqual([[10.5, 3, 10.5, 4.25, 8, 24, expect.any(Number), 'discharge', true]]);
  });

  it('damage is at least twice the old 4 and the area about twice the old 3-block sphere', () => {
    const h = host();
    h.inv.gain('discharge');
    h.bus.emit('land', landing(12));
    h.bus.flush();
    const [, , , radius, damage, knock] = h.pulse[0] as number[];
    expect(damage).toBeGreaterThanOrEqual(2 * 4);
    expect((radius * radius) / (3 * 3)).toBeCloseTo(2, 1);
    expect(knock).toBeGreaterThan(6);
  });


  it('extra copies scale one wave and one floor mark, without compounding or extra damage', () => {
    const h = host();
    h.inv.gain('discharge');
    h.inv.gain('discharge');
    h.inv.gain('discharge');
    h.bus.emit('land', landing(12));
    expect(h.pulse).toEqual([[10.5, 3, 10.5, 4.25 * 1.5, 8, 48, expect.any(Number), 'discharge', true]]);
    expect(h.blocks).toHaveLength(1);
    expect(h.blocks[0][3]).toBeCloseTo(h.stats.all.mining * 0.1);
  });

  it('a short fall (under about two blocks) sends nothing and wears nothing', () => {
    const h = host();
    h.inv.gain('discharge');
    h.bus.emit('land', landing(9.9));
    h.bus.flush();
    expect(h.pulse).toEqual([]);
    expect(h.blocks).toEqual([]);
  });

  it('each landing is its own jump: two long landings are two waves', () => {
    const h = host();
    h.inv.gain('discharge');
    h.bus.emit('land', landing(12));
    h.bus.emit('land', landing(12));
    h.bus.flush();
    expect(h.pulse.length).toBe(2);
  });

  it('the ground under the feet takes 10% of the excavation strength (mining), in the block the feet stand on', () => {
    const h = host();
    h.inv.gain('discharge');
    h.bus.emit('land', landing(12, 10.5, 3, 10.5));
    h.bus.flush();
    expect(h.blocks).toEqual([[10, 2, 10, expect.any(Number), 'item', 'discharge']]);
    expect(h.blocks[0][3] as number).toBeCloseTo(h.stats.all.mining * 0.1, 6);
    expect(h.blocks[0][3] as number).toBeCloseTo(0.35, 6);
  });
});

// ───────────────────────── the Game methods on a stand-in ─────────────────────────

interface Foe { id: number; kind: string; faction: string; alive: boolean; spawning: number; body: { x: number; y: number; z: number; h: number } }

function foe(id: number, x: number, z: number, over: Partial<Foe> = {}): Foe {
  return { id, kind: 'projection', faction: 'projection', alive: true, spawning: 0, body: { x, y: 2, z, h: 1 }, ...over };
}

/** The fields the wave and the hit read; the rest absorbs nothing. */
function rig(foes: Foe[]) {
  const g: any = Object.create(Game.prototype);
  const hud = { shake: vi.fn(), rumble: vi.fn() };
  const particles = { burst: vi.fn(), mote: vi.fn() };
  const damageActor = vi.fn(() => true);
  Object.assign(g, {
    player: { id: 1, kind: 'player' },
    actors: { all: () => foes },
    damageActor,
    hud,
    particles,
    bus: createBus(),
    waves: [],
  });
  return { g, hud, particles, damageActor };
}

describe('Discharge: the wave hits the projections inside it, once each', () => {
  it('a projection inside the radius takes 8 damage and is shoved away; one outside is untouched', () => {
    const near = foe(10, 12.5, 10.5);     // 2 blocks east of the landing
    const far = foe(11, 15.5, 10.5);      // 5 blocks: outside 4.25
    const { g, damageActor } = rig([near, far]);
    (Game.prototype as any).pulse.call(g, 10.5, 2, 10.5, 4.25, 8, 12, 0, 'discharge', true);
    expect(damageActor).toHaveBeenCalledTimes(1);
    const [target, amount, kind, source, owner, kx, kz] = damageActor.mock.calls[0] as unknown as [Foe, number, string, string, number, number, number];
    expect(target).toBe(near);
    expect(amount).toBe(8);
    expect(kind).toBe('item');
    expect(source).toBe('discharge');
    expect(owner).toBe(1);
    expect(kx).toBeCloseTo(4 * (1 - Math.hypot(2, 0.5) / 4.25), 6); // source-specific radial falloff
    expect(kz).toBeCloseTo(0, 6);
  });


  it('push falls off radially while damage remains the same, and other pulse sources stay unchanged', () => {
    const a = foe(20, 10.6, 10.5), b = foe(21, 14.5, 10.5);
    const {g, damageActor} = rig([a,b]);
    (Game.prototype as any).pulse.call(g,10.5,2,10.5,4.25,8,24,0,'discharge',true);
    expect(damageActor).toHaveBeenCalledTimes(2);
    const [near, far] = damageActor.mock.calls as unknown as [Foe, number, string, string, number, number, number][];
    expect(near[1]).toBe(8); expect(far[1]).toBe(8);
    expect(near[5]).toBeGreaterThan(far[5]); expect(far[5]).toBeGreaterThan(0);
    expect(near[5]).toBeCloseTo(8 * (1 - Math.hypot(0.1, 0.5) / 4.25));
    damageActor.mockClear();
    (Game.prototype as any).pulse.call(g,10.5,2,10.5,4.25,8,12,0,'other',false);
    expect((damageActor.mock.calls[0] as unknown as [Foe, number, string, string, number, number, number])[5]).toBeCloseTo(4);
    expect((damageActor.mock.calls[1] as unknown as [Foe, number, string, string, number, number, number])[5]).toBeCloseTo(4);
  });

  it('the real damage and enemy hurt pipeline applies the radial velocity, not just a mocked pulse', async () => {
    const { Enemies } = await import('../src/entities/enemies');
    const g: any = Object.create(Game.prototype);
    const enemy: any = Object.assign(foe(10, 10.6, 10.5), {
      spec: { armor: 0 }, tags: new Set<string>(), hp: 100, maxHp: 100,
      body: { x: 10.6, y: 1.5, z: 10.5, h: 1, vx: 0, vz: 0 },
    });
    const far: any = Object.assign(foe(11, 14.5, 10.5), {
      spec: { armor: 0 }, tags: new Set<string>(), hp: 100, maxHp: 100,
      body: { x: 14.5, y: 1.5, z: 10.5, h: 1, vx: 0, vz: 0 },
    });
    const enemies: any = Object.create(Enemies.prototype);
    enemies.revealBar = vi.fn();
    Object.assign(g, {
      player: { id: 1, kind: 'player', body: {} }, actors: { all: () => [enemy, far] },
      enemies, blasts: { current: null }, bus: createBus(), waves: [],
      hud: { shake: vi.fn(), rumble: vi.fn() }, particles: { burst: vi.fn(), mote: vi.fn() },
      splitOnHit: vi.fn(),
    });
    (Game.prototype as any).pulse.call(g,10.5,2,10.5,4.25,8,24,0,'discharge',true);
    expect(enemy.hp).toBe(92); expect(far.hp).toBe(92);
    expect(enemy.body.vx).toBeCloseTo(24 * (1 - 0.1 / 4.25));
    expect(far.body.vx).toBeCloseTo(24 * (1 - 4 / 4.25));
    expect(enemy.body.vx).toBeGreaterThan(12);
    expect(far.body.vx).toBeGreaterThan(0);
  });

  it('one landing hits each projection once, never twice', () => {
    const foes = [foe(10, 12, 10.5), foe(11, 9, 10), foe(12, 10.5, 13)];
    const { g, damageActor } = rig(foes);
    (Game.prototype as any).pulse.call(g, 10.5, 2, 10.5, 4.25, 8, 12, 0, 'discharge', true);
    const ids = damageActor.mock.calls.map(c => (c as unknown as [Foe])[0].id);
    expect(ids.sort()).toEqual([10, 11, 12]);
  });

  it('dead, spawning and allied actors are not hit', () => {
    const { g, damageActor } = rig([foe(10, 12, 10.5, { alive: false }), foe(11, 9, 10, { spawning: 1 }), foe(12, 10, 10, { faction: 'self' })]);
    (Game.prototype as any).pulse.call(g, 10.5, 2, 10.5, 4.25, 8, 12, 0, 'discharge', true);
    expect(damageActor).not.toHaveBeenCalled();
  });

  it('the ring expands over its time and then ends; the camera shakes lightly and vibration follows', () => {
    const { g, hud, particles } = rig([]);
    (Game.prototype as any).pulse.call(g, 10.5, 2, 10.5, 4.25, 8, 12, 0, 'discharge', true);
    expect(g.waves.length).toBe(1);
    expect(hud.shake).toHaveBeenCalledWith(0.12);
    (Game.prototype as any).updateWaves.call(g, 0.1);
    const early = particles.mote.mock.calls.map(c => (c[0] as { x: number; z: number }));
    const earlyRadius = Math.hypot(early[0].x - 10.5, early[0].z - 10.5);
    expect(earlyRadius).toBeGreaterThan(0);
    expect(earlyRadius).toBeLessThan(4.25);
    (Game.prototype as any).updateWaves.call(g, 0.2);
    const later = particles.mote.mock.calls.slice(early.length).map(c => (c[0] as { x: number; z: number }));
    expect(Math.hypot(later[0].x - 10.5, later[0].z - 10.5)).toBeGreaterThan(earlyRadius);
    (Game.prototype as any).updateWaves.call(g, 0.4);
    expect(g.waves.length).toBe(0);
  });

  it('with reduced motion the wave is still drawn and vibrates, but the camera does not shake', () => {
    vi.mocked(prefersReducedMotion).mockReturnValue(true);
    try {
      const { g, hud, particles } = rig([]);
      (Game.prototype as any).pulse.call(g, 10.5, 2, 10.5, 4.25, 8, 12, 0, 'discharge', true);
      expect(hud.shake).not.toHaveBeenCalled();
      expect(hud.rumble).toHaveBeenCalled();
      (Game.prototype as any).updateWaves.call(g, 0.1);
      const drawn = particles.mote.mock.calls.map(c => (c[0] as { x: number; z: number }));
      const radii = drawn.map(m => Math.hypot(m.x - 10.5, m.z - 10.5));
      expect(Math.min(...radii)).toBeCloseTo(4.25, 6);
    } finally {
      vi.mocked(prefersReducedMotion).mockReturnValue(false);
    }
  });
});

describe('Discharge: the landing mark is cumulative, and one landing never breaks a normal block', () => {
  /** A stand-in world holding one block (at key 0) of `material`, with the real damage pipeline (damageBlock). */
  function block(material: number) {
    const g: any = Object.create(Game.prototype);
    const damaged = new Map<number, number>();
    const world = {
      damaged,
      get: () => material,
      inside: () => true,
      hp: () => damaged.get(0) ?? mat(material).hp,
      idx: () => 0,
      damageKey: () => 0,
    };
    const breakBlock = vi.fn(() => true);
    Object.assign(g, { world, bus: createBus(), breakBlock });
    const hit = () => (Game.prototype as any).damageBlock.call(g, 10, 2, 10, 0.35, 'item', 'discharge');
    return { damaged, breakBlock, hit };
  }

  it('one landing leaves a mark on a stone block and does not break it', () => {
    const b = block(4); // stone
    b.hit();
    expect(b.breakBlock).not.toHaveBeenCalled();
    expect(b.damaged.get(0)).toBeLessThan(mat(4).hp);
    expect(b.damaged.get(0)).toBeGreaterThan(mat(4).hp - 0.1);
  });

  it('the mark accumulates landing after landing, by the same step each time', () => {
    const b = block(4);
    b.hit();
    const a1 = b.damaged.get(0)!;
    b.hit();
    const a2 = b.damaged.get(0)!;
    b.hit();
    const a3 = b.damaged.get(0)!;
    expect(a2).toBeLessThan(a1);
    expect(a3).toBeLessThan(a2);
    expect(a1 - a2).toBeCloseTo(a2 - a3, 6);
  });

  it('dirt may break under repeated landings (9 of them at 0.35 against 3 HP)', () => {
    const b = block(1); // dirt
    for (let i = 0; i < 8; i++) b.hit();
    expect(b.breakBlock).not.toHaveBeenCalled();
    b.hit();
    expect(b.breakBlock).toHaveBeenCalledTimes(1);
  });
});

describe('Discharge: intact floor safety with extreme mining', () => {
  it.each([1, 17, 58])('protects an intact material %i on first landing, but not the next', material => {
    const g: any = Object.create(Game.prototype);
    const damaged = new Map<number, number>();
    const world = { damaged, get: () => material, inside: () => true,
      hp: () => damaged.get(0) ?? mat(material).hp, idx: () => 0, damageKey: () => 0 };
    const breakBlock = vi.fn(() => true);
    Object.assign(g, { world, bus: createBus(), breakBlock });
    const hit = () => g.damageBlock(0, 0, 0, 100000, 'item', 'discharge');
    hit();
    expect(breakBlock).not.toHaveBeenCalled();
    expect(damaged.get(0)).toBeCloseTo(1);
    hit();
    expect(breakBlock).toHaveBeenCalledTimes(1);
  });
});
