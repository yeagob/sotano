// The Outer Void's lava trap (OUTER-VOID.md, "The lava trap"): the trap opens an open pit, 25 blocks across, from the
// feet down to the bottom of floor 9, where the lava sea begins. Nothing is built round the pit. Falling into the lava
// hurts at the lava's normal rate and never kills at once, and the trap's projections rise where the body lands in the
// lava, not ten blocks above it. As in chest-realm.test.ts, Game's methods run on a stand-in object that holds only what
// they read.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { ELEMENTS, EL_LAVA, elemKind } from '../src/content/elements';
import { Player } from '../src/entities/player';
import { RunRandom } from '../src/core/rng';
import { floorY, LAST_FLOOR, SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { EDGE_R, Mountains } from '../src/world/mountains';
import { VoxelWorld } from '../src/world/world';
import { BEDROCK, LAVA_FLOOR, LAVA_TOP, TRAP_DEPTH, TRAP_HALF } from '../src/world/void';
import type { Input } from '../src/input/input';
import { BASE_STATS } from '../src/core/stats';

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
});

type Internals = {
  voidTrap(): void;
  playerElements(dt: number): void;
};

const LAVA = ELEMENTS[EL_LAVA]!;

describe('the lava trap', () => {
  it('opening the trap does not kill the player in the lava; the pit is cut and the projections wait for the landing', () => {
    const player = new Player();
    player.spawnAt(4.5, 150.5, 4.5);
    const set = vi.fn();
    const g = Object.assign(Object.create(Game.prototype), {
      player, world: { set },
      dw: { terrain: { trapped: () => true, shaft: () => [[4, 150, 4]] }, solid: () => true, elemAt: () => 0 },
      finishDeath: vi.fn(), spawnBurning: vi.fn(), burningDue: 0,
    });
    (g as unknown as Internals).voidTrap();
    expect(g.finishDeath).not.toHaveBeenCalled();
    expect(g.spawnBurning).not.toHaveBeenCalled();
    expect(set).toHaveBeenCalledWith(4, 150, 4, AIR);
    expect(g.burningDue).toBeGreaterThan(0);
  });

  it('a body that lands in the lava damages it at the lava rate and raises the projections at the landing', () => {
    const player = new Player();
    player.spawnAt(4.5, 146.5, 4.5);
    const damageActor = vi.fn();
    const spawnBurning = vi.fn();
    const elementFx = vi.fn();
    const g = Object.assign(Object.create(Game.prototype), {
      player, stats: { get: () => 0 }, world: { get: () => 0 }, playerIn: new Set(), drownT: 0, lavaSpent: 0,
      burningDue: 6, tempWater: { near: () => false },
      bodyMedium: () => ({ feet: LAVA, mid: LAVA, head: null }),
      elementAt: () => null, fireShielded: () => false, hotSource: () => null,
      actorEnterLeave: vi.fn(), damageActor, spawnBurning, elementFx,
    });
    (g as unknown as Internals).playerElements(1 / 60);
    expect(damageActor).toHaveBeenCalledTimes(1);
    expect(damageActor.mock.calls[0][1]).toBe(LAVA.harm);
    expect(spawnBurning).toHaveBeenCalledTimes(1);
    const [x, y, z] = spawnBurning.mock.calls[0];
    expect(x).toBe(player.body.x);
    expect(y).toBe(player.body.y);
    expect(z).toBe(player.body.z);
    expect(g.burningDue).toBe(0);
    expect(elementFx).toHaveBeenCalledWith('catch', player.body.x, player.body.y, player.body.z);
  });

  it('the landing window runs out when the body never reaches the lava, and nothing rises later', () => {
    const player = new Player();
    player.spawnAt(4.5, 150.5, 4.5);
    const spawnBurning = vi.fn();
    const g = Object.assign(Object.create(Game.prototype), {
      player, stats: { get: () => 0 }, world: { get: () => 0 }, playerIn: new Set(), drownT: 0, lavaSpent: 0,
      burningDue: 6, tempWater: { near: () => false },
      bodyMedium: () => ({ feet: null, mid: null, head: null }),
      elementAt: () => null, fireShielded: () => false, hotSource: () => null,
      actorEnterLeave: vi.fn(), damageActor: vi.fn(), spawnBurning, elementFx: vi.fn(),
    });
    for (let i = 0; i < 60 * 8; i++) (g as unknown as Internals).playerElements(1 / 60);
    expect(g.burningDue).toBe(0);
    expect(spawnBurning).not.toHaveBeenCalled();
    expect(g.damageActor).not.toHaveBeenCalled();
  });
});

// The real terrain: a point far out in the Void, the same seed the Void's tests use.
const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;
const make = () => new Mountains(new RunRandom(0xBEEF).fork('mountains'), CX, CZ, SURFACE_Y, WORLD_SIZE);
const spot = (): { x: number; z: number } => ({ x: Math.round(CX + Math.cos(2.2) * (EDGE_R + 50)), z: Math.round(CZ + Math.sin(2.2) * (EDGE_R + 50)) });

describe('the lava sea sits at the bottom of floor 9', () => {
  it('its top layer is the bottom air layer of floor 9, eight layers deep on the bedrock at the bottom of the world', () => {
    expect(SURFACE_Y + LAVA_TOP).toBe(floorY(LAST_FLOOR));
    expect(LAVA_TOP - LAVA_FLOOR).toBe(7);
    expect(SURFACE_Y + LAVA_FLOOR).toBe(1);
    expect(SURFACE_Y + BEDROCK).toBe(0);
  });

  it('the sea is lava under the Void and bedrock below it, at floor 9 wherever the ground is', () => {
    const m = make();
    const { x, z } = spot();
    expect(m.block(x, SURFACE_Y + BEDROCK, z)).toBe(MAT.bedrock);
    for (let y = SURFACE_Y + LAVA_FLOOR; y <= SURFACE_Y + LAVA_TOP; y++) {
      expect(m.block(x, y, z)).toBe(AIR);
      expect(elemKind(m.elemAt(x, y, z))).toBe(EL_LAVA);
    }
    expect(m.block(x, SURFACE_Y + LAVA_TOP + 1, z)).not.toBe(AIR);
  });
});

describe('the open pit', () => {
  it('cuts a square of 25 by 25 from the feet down to the sea, and nothing outside that square', () => {
    const m = make();
    const { x, z } = spot();
    const feet = SURFACE_Y + m.height(x, z) - TRAP_DEPTH;
    const cells = m.shaft(x + 0.5, feet + 0.5, z + 0.5);
    const depth = feet - (SURFACE_Y + LAVA_TOP + 1) + 1;
    expect(cells.length).toBe((2 * TRAP_HALF + 1) ** 2 * depth);
    for (const [cx, cy, cz] of cells) {
      expect(Math.abs(cx - x)).toBeLessThanOrEqual(TRAP_HALF);
      expect(Math.abs(cz - z)).toBeLessThanOrEqual(TRAP_HALF);
      expect(cy).toBeGreaterThan(SURFACE_Y + LAVA_TOP);
      expect(cy).toBeLessThanOrEqual(feet);
    }
  });

  it('builds nothing: the ground outside the pit keeps its formula, and the pit ends on the lava', () => {
    const m = make();
    const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
    w.terrain = m;
    const { x, z } = spot();
    const feet = SURFACE_Y + m.height(x, z) - TRAP_DEPTH;
    for (const [cx, cy, cz] of m.shaft(x + 0.5, feet + 0.5, z + 0.5)) w.set(cx, cy, cz, AIR);
    for (let y = feet; y > SURFACE_Y + LAVA_TOP; y--) {
      expect(w.get(x, y, z)).toBe(AIR);
      expect(w.get(x - TRAP_HALF, y, z + TRAP_HALF)).toBe(AIR);
    }
    expect(elemKind(w.elemAt(x, SURFACE_Y + LAVA_TOP, z))).toBe(EL_LAVA);
    for (let y = feet; y > SURFACE_Y + LAVA_TOP; y--) {
      for (const dx of [TRAP_HALF + 1, -TRAP_HALF - 1]) expect(w.get(x + dx, y, z)).toBe(m.base(x + dx, y, z));
    }
  });

  it('a body dropped from the trap reaches the sea in under six seconds, the window the landing waits in', () => {
    const m = make();
    const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
    w.terrain = m;
    const { x, z } = spot();
    const top = SURFACE_Y + m.height(x, z), feet = top - TRAP_DEPTH;
    // the player dug this column down to his feet himself, so the air over him is his own shaft
    for (let y = feet + 1; y <= top; y++) w.set(x, y, z, AIR);
    for (const [cx, cy, cz] of m.shaft(x + 0.5, feet + 0.5, z + 0.5)) w.set(cx, cy, cz, AIR);
    const solid = (sx: number, sy: number, sz: number) => w.get(sx, sy, sz) !== AIR;
    const p = new Player();
    p.spawnAt(x + 0.5, feet, z + 0.5);
    const pressed = new Set<string>();
    const input = { hit: (a: string) => pressed.has(a), held: (a: string) => pressed.has(a), move: { x: 0, y: 0 }, lookDX: 0, lookDY: 0, sensitivity: 0 } as unknown as Input;
    const hooks = { jump: (v: number) => v, land: () => {}, bump: (v: number) => v };
    const sea = SURFACE_Y + LAVA_TOP + 1.5;
    let t = 0;
    while (p.body.y > sea && t < 12) { p.update(1 / 60, input, { ...BASE_STATS }, solid, hooks); t += 1 / 60; }
    expect(p.body.y).toBeLessThanOrEqual(sea);
    expect(t).toBeLessThan(6);
  }, 20000);
});
