import { describe, expect, it, vi } from 'vitest';
import { Game } from '../src/game/game';

vi.hoisted(() => {
  const g = globalThis as { matchMedia?: unknown };
  g.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});

vi.mock('../src/audio/sfx', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/audio/sfx')>();
  return { ...real, sfx: { ...real.sfx, break: () => {} } };
});

describe('the bedroom door and a good bomb', () => {
  it('opens the bedroom door and no other', () => {
    const door = (rooms: [number, number]) => ({ id: rooms[1], rooms, broken: false, locked: true, x0: 0, x1: 0, y0: 0, y1: 2, z0: 0, z1: 2, cx: 0, cy: 1, cz: 1 });
    const bedroom = door([4, 4]), other = door([4, 5]), broken: unknown[] = [];
    const game = Object.assign(Object.create(Game.prototype), {
      doors: { list: [bedroom, other], break: (d: unknown) => { broken.push(d); } },
      bus: { emit: (_: string, e: object) => e }, particles: { burst: () => {} },
    });
    game.blastDoors(1, 1, 1, 3, 'bomb', true);
    expect(broken).toEqual([bedroom]);
    game.blastDoors(1, 1, 1, 3, 'bomb');
    expect(broken).toContain(other);
  });
});
