import { describe, expect, it } from 'vitest';
import { DEITIES } from '../src/sky/creatures/deities';
import { FRONT_CONE, inFront } from '../src/sky/creatures/front';
import { SIGNS, signOf } from '../src/sky/creatures/signs';
import { ANIMALS, type DeityCtx, type SkyHost } from '../src/sky/types';
import { VIEW_CONE, watchFight } from './helpers/sky-view';

const SELF_DRAWN: Record<string, readonly string[]> = {
  panda: ['toss', 'press', 'sit', 'yawn', 'shove', 'thicket', 'chew', 'peekaboo', 'tumble', 'cradle'],
  koala: [],
  elephant: ['trunk-spray', 'memory-stone', 'dust-bath', 'low-rumble', 'heavy-water', 'trunk-lift'],
  lion: ['noon-sun'],
  horse: ['snort', 'gallop', 'panic', 'snaking', 'send'],
};

describe('the warning of every attack', () => {
  it('has a sign in the world: its own drawing or a sign from the table', () => {
    for (const a of ANIMALS) for (const attack of DEITIES[a].attacks) {
      expect(SELF_DRAWN[a].includes(attack.id) !== (signOf(a, attack.id) !== null), `${a} ${attack.id}`).toBe(true);
    }
  });

  it('draws finite points near the fight and never uses the deity\'s own rolls', () => {
    const body = { x: 3, y: 10, z: 4, hw: 1, h: 3 };
    const ctx = {
      host: { player: () => ({ body: { x: 9, y: 8, z: 4 }, aim: { x: 1, y: 0, z: 0 } }) },
      deity: { body }, plan: { seat: { x: 0, y: 8, z: 0 } },
      get rng() { throw new Error('a sign rolled'); },
    } as unknown as DeityCtx;
    for (const a of ANIMALS) for (const [id, sign] of Object.entries(SIGNS[a])) for (const p of sign(ctx, 3)) {
      expect(Number.isFinite(p.x + p.y + p.z), id).toBe(true);
      expect(Math.hypot(p.x - 9, p.z - 4), id).toBeLessThan(16);
    }
  });
});

describe('the front of the player', () => {
  const host = (yaw: number, wall = false) => ({
    player: () => ({ eye: { x: 0, y: 1.6, z: 0 }, aim: { x: Math.cos(yaw), y: 0, z: Math.sin(yaw) } }),
    world: () => ({ solid: (x: number) => wall && x === 4 }),
  }) as unknown as SkyHost;
  const body = { x: 8, y: 0, z: 0, h: 3 };

  it('is the cone of 35 degrees with nothing solid between', () => {
    expect(FRONT_CONE).toBeCloseTo(VIEW_CONE, 9);
    expect(inFront(host(0), body)).toBe(true);
    expect(inFront(host(0.55), body)).toBe(true);
    expect(inFront(host(0.7), body)).toBe(false);
    expect(inFront(host(0, true), body)).toBe(false);
    expect(inFront(host(0), { ...body, y: 20 })).toBe(false);
  });
});

describe('attacks begin in front of a player who stands still', () => {
  const least = [0.6, 0.3, 0.6, 0.3, 0.3];
  for (let floor = 1; floor <= 5; floor++) {
    it(`${ANIMALS[floor - 1]}: far more often than chance, and it still attacks`, () => {
      const rs = [3, 11, 29, 40].map(s => watchFight(floor, 'still', 60, s));
      const starts = rs.flatMap(r => r.starts);
      expect(starts.length).toBeGreaterThan(0);
      expect(starts.filter(s => s.inView).length / starts.length).toBeGreaterThanOrEqual(least[floor - 1]);
      for (const r of rs) expect(r.outside).toBe(0);
    }, 60_000);
  }

  it('a player who spins cannot hold an attack back', () => {
    const r = watchFight(1, 'turning', 60, 29);
    expect(r.starts.length).toBeGreaterThanOrEqual(3);
  }, 60_000);

  it('is the same for the same seed', () => {
    expect(watchFight(1, 'turning', 20, 29).trace).toBe(watchFight(1, 'turning', 20, 29).trace);
  }, 60_000);
});
