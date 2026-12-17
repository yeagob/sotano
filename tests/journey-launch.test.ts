import { describe, expect, it } from 'vitest';
import { BASE_STATS } from '../src/core/stats';
import { Player, type PlayerHooks, type PlayerMedium } from '../src/entities/player';
import type { Input } from '../src/input/input';
const DT = 1 / 60;
const GROUND = 20;
const base = (x = .5, z = .5) => ({ x, y: GROUND, z, vx: 0, vy: 0, vz: 0, hw: .3, h: 1.8, onGround: true });
const ground = (_x: number, y: number) => y < GROUND;
const input = (jump = false, x = 0, y = 0) => ({
  move: { x, y }, lookDX: 0, lookDY: 0, sensitivity: .0022, held: () => false,
  hit: (name: string) => jump && name === 'jump', dashDir: null,
}) as unknown as Input;
const dry: PlayerMedium = { feet: null, head: null };
const hooks: PlayerHooks = { jump: v => v, land: () => {}, bump: v => v };

describe('Journey launches through Player.update', () => {
  function jump(sand: boolean, desertSand: boolean, journey = true) {
    const p = new Player();
    Object.assign(p.body, base());
    const dune = journey ? { desertSand, sand: () => sand, dune: () => sand, blocked: ground } : undefined;
    const speeds: number[] = [];
    for (let i = 0; i < 2; i++) {
      p.update(DT, input(i === 0), BASE_STATS, ground, hooks, dry, { dune });
      speeds.push(p.body.vy);
    }
    return speeds;
  }
  it('adds height and hang time only when jumping from desert sand', () => {
    const normal = jump(true,true,false), flight = jump(true,true);
    expect(jump(false,true)).toEqual(normal);
    expect(jump(true,false)).toEqual(normal);
    expect(flight[0]).toBeGreaterThan(normal[0]);
    expect(flight[0]-flight[1]).toBeCloseTo(.7*(normal[0]-normal[1]));
  });
  it('hops up an uphill sand step but stays grounded on cloud steps', () => {
    for (const desertSand of [true,false]) {
      const p = new Player();
      Object.assign(p.body, base(.69), {vx: 4});
      const solid = (x: number,y: number) => y < GROUND || x === 1 && y === GROUND;
      p.update(DT, input(false,1), BASE_STATS, solid, hooks, dry, { dune: { desertSand, sand: solid, dune: solid, blocked: solid } });
      expect(p.body.y).toBe(GROUND+1);
      expect(p.body.vy > 0).toBe(desertSand);
      expect(p.body.onGround).toBe(!desertSand);
    }
  });
});
