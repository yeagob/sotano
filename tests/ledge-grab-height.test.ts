import { expect, it } from 'vitest';
import { ITEM_BY_ID } from '../src/content/items';
import { StatSheet } from '../src/core/stats';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';
import { Player } from '../src/entities/player';
import type { Input } from '../src/input/input';
import { boxHits } from '../src/physics/voxel-collide';

function play(items: string[], top = 3, ceiling = Infinity, dt = 1 / 60) {
  const stats = new StatSheet(), bus = createBus();
  const api = { bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn) } as HostApi;
  const inv = new Inventory(ITEM_BY_ID, [], stats, () => bus, () => api);
  for (const id of items) expect(inv.gain(id)?.instance.def.id).toBe(id);
  const solid = (x: number, y: number, z: number) => y < 0 || (x === 2 && z === 0 && (y < top || (y >= ceiling && y < 9)));
  const p = new Player();
  p.spawnAt(1.69, 0, 0.5);
  p.yaw = -Math.PI / 2;
  p.body.onGround = true;
  const jumps: number[] = [];
  let catches = 0;
  const step = (jump = false, crouch = false, forward = 1) => {
    const input = { hit: (k: string) => k === 'jump' && jump, held: (k: string) => k === 'crouch' && crouch,
      move: { x: 0, y: forward }, lookDX: 0, lookDY: 0, sensitivity: 1 } as unknown as Input;
    p.update(dt, input, stats.all, solid, {
      jump: (v, air) => { jumps.push(air); return v; }, ledgeCatch: () => { catches++; }, land: () => {}, bump: v => v,
    });
    expect(boxHits(solid, p.body.x, p.body.y, p.body.z, p.body.hw, p.body.h)).toBe(false);
  };
  return { p, step, jumps, stats, catches: () => catches };
}

it.each([1 / 30, 1 / 60, 1 / 120])('a normal forward jump reaches a three-block column at dt %s', dt => {
  const r = play(['ledge-grab'], 3, Infinity, dt);
  r.step(true);
  for (let i = 0; i < 1 / dt && r.p.body.y < 3; i++) r.step();
  expect(r.p.body).toMatchObject({ y: 3, onGround: true });
  expect(r.catches()).toBe(1);
});

it.each([['double-jump', 'ledge-grab'], ['ledge-grab', 'double-jump']])(
  'collecting %s then %s keeps the air jump and mantles the instant the rising eye clears the lip', (a, b) => {
    const r = play([a, b]);
    expect(r.stats.all).toMatchObject({ airJumps: 1, ledgeGrab: 1 });
    r.step(true);
    for (let i = 0; i < 30 && r.p.body.y < 0.7; i++) r.step();
    expect(r.p.body.y).toBeGreaterThanOrEqual(0.7);
    r.step(true);
    for (let i = 0; i < 60 && r.p.eye.y < 3 && r.p.body.vy > 0; i++) r.step();
    expect(r.p.body).toMatchObject({ y: 3, onGround: true, vy: 0 });
    expect(r.jumps).toEqual([0, 1]);
    expect(r.p.airStep).toBe(1); // the mantle does not refund the spent air jump
  });

it.each([['lionsmane', 'ledge-grab'], ['ledge-grab', 'lionsmane']])(
  'with %s then %s, crouching when the top first becomes visible climbs into a one-block gap', (a, b) => {
    const r = play([a, b, 'balasana'], 3, 4);
    r.step(true);
    for (let i = 0; i < 60 && r.p.eye.y < 3 && r.p.body.vy > 0; i++) r.step();
    expect(r.p.eye.y).toBeGreaterThanOrEqual(3);
    expect(r.p.body.y).toBeLessThan(3); // standing body cannot fit under the ceiling
    r.step(false, true);
    expect(r.p.body).toMatchObject({ y: 3, onGround: true });
    expect(r.p.crouching).toBe(true);
    r.step(false, false, 0);
    expect(r.p.crouching).toBe(true);
  });

it.each([['no practice', ['lionsmane'], 3, Infinity], ['unreachable', ['ledge-grab'], 4, Infinity],
  ['sealed top', ['ledge-grab', 'lionsmane', 'balasana'], 3, 3]] as const)(
  'cannot mantle: %s', (_, items, top, ceiling) => {
    const r = play([...items], top, ceiling);
    r.step(true);
    for (let i = 0; i < 70; i++) r.step(false, r.p.eye.y >= 3 && ceiling === 3);
    expect(r.catches()).toBe(0);
    expect(r.p.body.y).toBe(0);
  });

it.each([1, 2])('still reaches a %i-block platform with the original ground jump and forward input', top => {
  const r = play(['ledge-grab'], top);
  r.step(true);
  for (let i = 0; i < 75 && !(r.p.body.onGround && r.p.body.y === top); i++) r.step();
  expect(r.p.body).toMatchObject({ y: top, onGround: true });
});

it('does not pull a rising jumper onto a visible lip without movement toward it', () => {
  const r = play(['lionsmane', 'ledge-grab']);
  r.step(true, false, 0);
  for (let i = 0; i < 12; i++) r.step(false, false, 0);
  expect(r.p.eye.y).toBeGreaterThan(3);
  expect(r.p.body.y).toBeLessThan(3);
  expect(r.catches()).toBe(0);
});
