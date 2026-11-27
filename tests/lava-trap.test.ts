// The Outer Void's lava trap (OUTER-VOID.md, "The lava trap"): falling into the lava hurts at the lava's normal rate
// and never kills at once, and the trap's projections rise where the body lands in the lava, not ten blocks above it.
// As in chest-realm.test.ts, Game's methods run on a stand-in object that holds only what they read.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AIR } from '../src/content/materials';
import { ELEMENTS, EL_LAVA } from '../src/content/elements';
import { Player } from '../src/entities/player';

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
  it('opening the trap does not kill the player in the lava; the shaft is cut and the projections wait for the landing', () => {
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
