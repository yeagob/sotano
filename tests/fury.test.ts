import { describe, expect, it, vi } from 'vitest';
import { Game } from '../src/game/game';
import { HEART } from '../src/entities/actors';
import { furyCharge } from '../src/game/fury';
import fury from '../src/content/items/kindling';
import kiai from '../src/content/items/kiai';
import { copyLimit } from '../src/items/types';

vi.hoisted(() => {
  const g = globalThis as { matchMedia?: unknown };
  g.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});

vi.mock('../src/audio/sfx', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/audio/sfx')>();
  return { ...real, sfx2: { ...real.sfx2, boom: () => {} }, sfx3: { ...real.sfx3, loveBoom: () => {} } };
});

describe('Controlled Fury', () => {
  it('keeps fractional damage and emits one release per full heart', () => {
    const a = furyCharge(0, 0.125);
    expect(a).toEqual({ count: 0, remainder: 0.125 });
    expect(furyCharge(a.remainder, HEART * 2 - 0.125)).toEqual({ count: 2, remainder: 0 });
    expect(furyCharge(3.125, -2)).toEqual({ count: 0, remainder: 3.125 });
  });

  it('keeps one copy of both reviewed practices with their approved reward pools', () => {
    expect(copyLimit(fury)).toBe(1);
    expect(fury.quality).toBe(3);
    expect(copyLimit(kiai)).toBe(1);
    expect(kiai.quality).toBe(4);
    expect(kiai.pools).toEqual({ secret: 1 });
  });

  for (const polarity of ['positive', 'negative'] as const) {
    it(`reuses the ${polarity} beings route but never touches terrain, debris or player`, () => {
      const body = { x: 2, y: 1, z: 2, h: 2 };
      const player = { kind: 'player', id: 'player', body, alive: true, spawning: 0 };
      const being = { kind: 'projection', id: 21, body: { ...body, x: 3 }, alive: true, spawning: 0 };
      const game = Object.assign(Object.create(Game.prototype), {
        player, actors: { all: () => [player, being] }, stats: { get: () => 3 }, time: 0,
        inventory: { has: () => false }, router: { blast: vi.fn(), owns: () => false },
        bus: { emit: vi.fn((_name, payload) => payload) },
        particles: { burst: vi.fn(), hearts: vi.fn() }, hud: { shake: vi.fn() },
        damageActor: vi.fn(), intentTouch: vi.fn(),
        damageBlock: vi.fn(), repairBlock: vi.fn(), loveLava: vi.fn(), wormBlast: vi.fn(),
        heal: vi.fn(), hearPresences: vi.fn(), blastDoors: vi.fn(),
        debris: { get max() { throw new Error('beings-only blast must not touch loose blocks or fuses'); } },
      });
      game.blast({ x: 2, y: 2, z: 2, radius: 3, damage: 0, actorDamage: 9, source: 'kindling',
        owner: player.id, cause: { origin: 'kindling', gen: 0 }, furyPolarity: polarity });
      expect(game.router.blast).toHaveBeenCalledWith({ x: 2, y: 2, z: 2 }, 3, polarity, true, 'explosion');
      if (polarity === 'positive') {
        expect(game.intentTouch).toHaveBeenCalledWith(21, 9, 1, 0, 'item', 'missile', 'positive', true);
        expect(game.damageActor).not.toHaveBeenCalled();
      } else {
        expect(game.damageActor).toHaveBeenCalledTimes(1);
        expect(game.damageActor.mock.calls[0][0]).toBe(being);
        expect(game.intentTouch).not.toHaveBeenCalled();
      }
      for (const name of ['damageBlock', 'repairBlock', 'loveLava', 'wormBlast', 'heal', 'blastDoors', 'hearPresences']) {
        expect(game[name]).not.toHaveBeenCalled();
      }
      expect(game.bus.emit.mock.calls.some((c: unknown[]) => c[0] === 'bombBlast')).toBe(false);
    });
  }
});
