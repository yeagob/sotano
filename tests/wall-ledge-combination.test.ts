import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import exposure from '../src/content/items/exposure';
import { ITEM_BY_ID } from '../src/content/items';
import { Inventory } from '../src/items/inventory';
import { isDuplicable } from '../src/items/pool';
import type { HostApi } from '../src/items/types';
import { createBus } from '../src/game/events';
import { BASE_STATS, StatSheet } from '../src/core/stats';
import { Player } from '../src/entities/player';
import type { Input } from '../src/input/input';
import { boxHits } from '../src/physics/voxel-collide';

const floor = (_x: number, y: number) => y === 0;
const panel = (x: number, y: number, z: number) => x === 2 && y >= 2 && y < 8 && z >= 0 && z < 4;
const room = (x: number, y: number, z: number) => floor(x, y) || panel(x, y, z);

function player(wall: boolean, ledge: boolean, solid = room, x = 1.15, y = 1, initialGround = true) {
  const p = new Player();
  p.spawnAt(x, y, 1.5);
  p.yaw = -Math.PI / 2;
  p.body.onGround = initialGround;
  let catches = 0;
  let press = false;
  const move = { x: 0, y: 1 };
  const input = {
    hit: (a: string) => press && a === 'jump', held: () => false, move, lookDX: 0, lookDY: 0, sensitivity: 0,
  } as unknown as Input;
  const stats = { ...BASE_STATS, wallSlide: Number(wall), ledgeGrab: Number(ledge) };
  const hooks = { jump: (v: number) => v, land: () => {}, bump: (v: number) => v, ledgeCatch: () => { catches++; } };
  const step = (frames: number, f = 1, s = 0, jump = false) => {
    move.x = s;
    move.y = f;
    press = jump;
    for (let n = 0; n < frames; n++) {
      p.update(1 / 60, input, stats, solid, hooks);
      expect(boxHits(solid, p.body.x, p.body.y, p.body.z, p.body.hw, p.body.h)).toBe(false);
      press = false;
    }
  };
  return { p, step, catches: () => catches };
}

describe('walking, wall cling and ledge handoffs use real Player voxel collision', () => {
  it.each([[true, false], [false, true], [true, true]])('never climbs by walking into a flat wall (%s / %s)', (wall, ledge) => {
    const flat = (x: number, y: number) => floor(x, y) || (x === 2 && y >= 1);
    const { p, step, catches } = player(wall, ledge, flat);
    step(100);
    expect(p.body.x).toBeGreaterThan(1.6);
    expect(p.body.y).toBe(1);
    expect(p.body.onGround).toBe(true);
    expect(p.clinging).toBe(false);
    expect(catches()).toBe(0);
  });

  it('jumps into the wall, climbs, traverses, and stops at both vertical edges without Ledge Grab', () => {
    const { p, step } = player(true, false);
    step(65, 1, 0, true);
    expect(p.clinging).toBe(true);
    p.pitch = 1.55;
    step(150);
    const top = p.body.y;
    expect(top + p.body.h).toBeCloseTo(8, 1);
    expect(p.body.x).toBeLessThan(2);
    step(25);
    expect(p.body.y).toBe(top);
    const z = p.body.z;
    step(12, 0, 1);
    expect(p.body.z).toBeGreaterThan(z + 0.4);
    step(180, -1);
    expect(p.body.y).toBeCloseTo(2, 1);
    expect(p.clinging).toBe(true);
  });

  it('Ledge Grab alone catches a real ledge, not a featureless wall while airborne', () => {
    const flat = (x: number, y: number) => floor(x, y) || (x === 2 && y >= 1);
    const a = player(false, true, flat, 1.69, 6, false);
    a.step(24);
    expect(a.catches()).toBe(0);
    expect(a.p.body.y).toBeLessThan(5);
    const b = player(false, true, room, 1.69, 6.35, false);
    b.step(40, 0);
    expect(b.catches()).toBe(1);
    expect(b.p.body.y + b.p.body.h).toBeCloseTo(8, 1);
    b.step(1);
    expect(b.p.body).toMatchObject({ x: 2.5, y: 8, onGround: true });
  });

  it('with both, continued up mantles the genuine top, even after turning sideways', () => {
    const { p, step, catches } = player(true, true);
    step(65, 1, 0, true);
    expect(p.clinging).toBe(true);
    p.yaw = 0; p.pitch = 1.55;
    for (let i = 0; i < 180 && catches() === 0; i++) step(1);
    expect(catches()).toBe(1);
    expect(p.clinging).toBe(false);
    expect(p.body).toMatchObject({ x: 2.5, y: 8, onGround: true });
  });

  it('with both, sustained down releases at the unsupported lower edge without an instant recatch', () => {
    const { p, step, catches } = player(true, true);
    step(65, 1, 0, true);
    expect(p.clinging).toBe(true);
    p.pitch = 1.55;
    const x = p.body.x, z = p.body.z;
    step(180, -1);
    expect(p.clinging).toBe(false);
    expect(catches()).toBe(0);
    expect(p.body.onGround).toBe(true);
    expect(p.body.y).toBe(1);
    expect(p.body.x).toBeLessThan(x);
    expect(p.body.z).toBeCloseTo(z);
  });

  it('with both, a ceiling above the wall is not a mantle', () => {
    // The lip clears the torso in front; the overhang makes the top landing unusable.
    const capped = (x: number, y: number, z: number) => room(x, y, z) || (x === 2 && y === 9 && z >= 0 && z < 4);
    const { p, step, catches } = player(true, true, capped);
    step(65, 1, 0, true);
    expect(p.clinging).toBe(true);
    p.pitch = 1.55;
    step(180);
    expect(catches()).toBe(0);
    expect(p.clinging).toBe(true);
    expect(p.body.x).toBeLessThan(2);
  });
});


it('Defy Gravity is a tier-three passive Miracle with only one copy from any source', () => {
  const d = ITEM_BY_ID.get('wall-slide')!;
  expect(d.quality).toBe(3);
  expect(d.tags).toEqual(['root', 'body', 'movement', 'milagros']);
  expect(isDuplicable(d)).toBe(false);
  const stats = new StatSheet(), bus = createBus();
  const api = { bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn) } as HostApi;
  const inv = new Inventory(ITEM_BY_ID, [], stats, () => bus, () => api);
  expect(inv.gain(d.id)).toBeTruthy();
  expect(inv.gain(d.id)).toBeFalsy();
  expect(stats.get('wallSlide')).toBe(1);
});

describe('grounded wall contact with Exposure', () => {
  let Game: typeof import('../src/game/game').Game;
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    try { ({ Game } = await import('../src/game/game')); }
    finally { vi.unstubAllGlobals(); }
  }, 120000);

  it.each([[false, false], [true, false], [false, true], [true, true]])(
    'wall contact still damages side blocks but does not climb (%s / %s)', (wall, ledge) => {
      const flat = (x: number, y: number) => floor(x, y) || (x === 2 && y >= 1);
      const { p, step, catches } = player(wall, ledge, flat);
      const damageBlock = vi.fn(() => true);
      const crush = exposure.stats!.find(mod => mod.stat === 'crush')!.value;
      const game = Object.assign(Object.create(Game.prototype), {
        player: p, stats: { get: () => crush }, bus: createBus(), damageBlock, contactT: 0, statuses: new Map(),
        world: {
          get: (x: number, y: number) => flat(x, y) ? MAT.dirt : AIR,
          idx: (x: number, y: number, z: number) => x * 10000 + y * 100 + z,
        },
      });
      const { touchBlocks } = Game.prototype as unknown as { touchBlocks(dt: number): void };
      for (let frame = 0; frame < 60; frame++) {
        step(1);
        touchBlocks.call(game, 1 / 60);
      }
      expect(damageBlock).toHaveBeenCalled();
      expect(damageBlock.mock.calls[0]).toEqual([2, 1, 1, expect.any(Number), 'crush', 'contact', true, { x: -1, y: 0, z: 0 }]);
      expect(damageBlock.mock.calls.every((args: unknown[]) => args[0] === 2 && Number(args[1]) >= 1 && args[5] === 'contact')).toBe(true);
      expect(p.body).toMatchObject({ y: 1, onGround: true });
      expect(p.clinging).toBe(false);
      expect(catches()).toBe(0);
    },
  );
});
