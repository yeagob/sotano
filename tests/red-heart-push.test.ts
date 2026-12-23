// A loose red heart of the Roots at full health is pushed, not taken (issue #473, docs/design/built/player/hearts/RED.md).
// The physics is checked on `Pickups` with a plain solid function (a floor with a shaft down to the floor below); the
// touch and the magnet rules run on the real Game methods over a stub of the game.

import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { HEART } from '../src/entities/actors';
import { Pickups, PUSH_FRICTION, PUSH_SPEED, PUSH_WAIT, type Pickup } from '../src/entities/pickups';
import { Player } from '../src/entities/player';
import { Game } from '../src/game/game';
import { FIRST_FLOOR } from '../src/content/levels';
import type { HeartKind } from '../src/content/heart-art';
import { bandOf, floorY } from '../src/world/floor';

// The game module reads the browser's pointer query once at load; Node has no matchMedia.
vi.hoisted(() => {
  const g = globalThis as { matchMedia?: unknown };
  g.matchMedia ??= () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined });
});
// Sounds are recorded, not played: the game's audio needs a browser.
const sfx = vi.hoisted(() => ({ played: [] as string[] }));
vi.mock('../src/audio/sfx', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/audio/sfx')>();
  const sink = (name: string) => () => { sfx.played.push(name); };
  return {
    ...real,
    sfx: new Proxy({}, { get: (_t, name) => sink(String(name)) }) as typeof real.sfx,
    sfxHeart: new Proxy({}, { get: (_t, name) => sink(String(name)) }) as typeof real.sfxHeart,
  };
});

const DT = 1 / 60;

/**
 * Floor 0's slab is two blocks thick (its top at y 10); the floor below is rock up to y 4 (its top at y 5). A shaft of
 * 2 x 2 blocks at x 2..3, z -1..0 runs through the slab: open (air) or closed (solid). A wall stands at x 2 when `wall`.
 */
function world(hole: 'open' | 'closed', wall = false) {
  const inHole = (x: number, z: number) => x >= 2 && x < 4 && z >= -1 && z < 1;
  return (x: number, y: number, z: number) => {
    if (x < -10 || x >= 10 || z < -10 || z >= 10) return false;
    if (y <= 4) return true;
    if (wall && x === 2 && (y === 10 || y === 11)) return true;
    if (y >= 8 && y <= 9) return !(hole === 'open' && inHole(x, z));
    return false;
  };
}

/** A red heart resting on the slab at (0.5, 10, 0.5), in the Roots' room `room`. */
function restingHeart(solid: (x: number, y: number, z: number) => boolean, room = 3) {
  const pickups = new Pickups(new THREE.Scene());
  const p = pickups.add('heart', 0.5, 10, 0.5, room, null, 0, null, 'red');
  for (let t = 0; t < 1; t += DT) pickups.update(DT, solid);
  return { pickups, p };
}

describe('a pushed red heart (Pickups.push)', () => {
  it('slides away from the push, slows by friction and stops about two blocks on', () => {
    const solid = world('closed');
    const { pickups, p } = restingHeart(solid);
    expect(p.y).toBeCloseTo(10, 5);
    expect(pickups.push(p, 1, 0)).toBe(true);
    expect(p.pushed).toBe(true);
    let lowest = p.y;
    for (let t = 0; t < 3; t += DT) { pickups.update(DT, solid); lowest = Math.min(lowest, p.y); }
    const stop = PUSH_SPEED * PUSH_SPEED / (2 * PUSH_FRICTION);
    // the friction steps are whole frames: the stop is within a frame of the continuous distance
    expect(p.x - 0.5).toBeGreaterThan(stop - 0.1);
    expect(p.x - 0.5).toBeLessThan(stop + 0.1);
    expect(p.z).toBeCloseTo(0.5, 5);
    expect(p.pushed).toBe(false);
    expect(p.flying).toBe(false);
    expect(lowest).toBeCloseTo(10, 5);
    expect(p.taken).toBe(false);
  });

  it('bounces off a wall and stays on the floor short of it', () => {
    const solid = world('closed', true);
    const { pickups, p } = restingHeart(solid);
    pickups.push(p, 1, 0);
    let reached = p.x;
    for (let t = 0; t < 3; t += DT) { pickups.update(DT, solid); reached = Math.max(reached, p.x); }
    expect(reached).toBeLessThan(2);
    expect(p.x).toBeLessThan(2);
    expect(p.x).toBeGreaterThan(0.5);
    expect(p.y).toBeCloseTo(10, 5);
  });

  it('is refused while it waits from its last push, and pushed again once the wait is over', () => {
    const solid = world('closed');
    const { pickups, p } = restingHeart(solid);
    expect(pickups.push(p, 1, 0)).toBe(true);
    expect(pickups.push(p, 1, 0)).toBe(false);
    for (let t = 0; t < PUSH_WAIT + DT; t += DT) pickups.update(DT, solid);
    expect(pickups.push(p, 1, 0)).toBe(true);
  });

  it('is refused for an empty direction and for a taken pickup', () => {
    const solid = world('closed');
    const { pickups, p } = restingHeart(solid);
    expect(pickups.push(p, 0, 0)).toBe(false);
    pickups.take(p);
    expect(pickups.push(p, 1, 0)).toBe(false);
  });
});

describe('a pushed red heart and the descent', () => {
  it('through an open shaft it falls to the floor below and stays there, as a pickup', () => {
    const solid = world('open');
    const { pickups, p } = restingHeart(solid, 3);
    pickups.push(p, 1, 0);
    for (let t = 0; t < 4; t += DT) pickups.update(DT, solid);
    expect(p.y).toBeCloseTo(5, 5);
    expect(p.taken).toBe(false);
    expect(p.flying).toBe(false);
    expect(p.room).toBe(3);
    expect(p.type).toBe('heart');
    expect(p.heart).toBe('red');
    expect(pickups.list).toContain(p);
  });

  it('a closed shaft holds it on the floor: it never falls through', () => {
    const solid = world('closed');
    const { pickups, p } = restingHeart(solid);
    pickups.push(p, 1, 0);
    let lowest = p.y;
    for (let t = 0; t < 4; t += DT) { pickups.update(DT, solid); lowest = Math.min(lowest, p.y); }
    expect(lowest).toBeCloseTo(10, 5);
    expect(p.y).toBeCloseTo(10, 5);
    expect(p.taken).toBe(false);
  });
});

describe('the touch and the magnet of a red heart (Game, on a stub of the game)', () => {
  type Methods = {
    pushesLoose(p: Pickup): boolean;
    pushLoose(p: Pickup, b: { x: number; z: number; vx: number; vz: number }): void;
    heartFitsNow(kind: HeartKind): boolean;
    touchPickups(): void;
    pullPickups(dt: number): void;
  };
  const methods = Game.prototype as unknown as Methods;
  const Y0 = floorY(FIRST_FLOOR);

  /**
   * A stub with the real touch and magnet rules; the player stands at the origin, the heart 0.5 blocks away.
   * `maxHearts` is the containers stat (the twelve shared slots fill with containers and extra hearts).
   */
  function stub(hp: number, y = Y0, maxHearts = 0) {
    const player = new Player();
    player.hp = hp;
    player.body.x = 0; player.body.y = y; player.body.z = 0;
    const pickups = new Pickups(new THREE.Scene());
    const p = pickups.add('heart', 0.5, y, 0, 3, null, 0, null, 'red');
    const game = {
      player, maxHp: HEART * 4, pickups,
      stats: { get: (key: string) => (key === 'magnet' ? 3 : key === 'maxHearts' ? maxHearts : 0) },
      absorbPickup: vi.fn(() => true),
      pushesLoose: methods.pushesLoose, pushLoose: methods.pushLoose, heartFitsNow: methods.heartFitsNow,
    };
    return { game, p, pickups };
  }

  it('pushes a red heart at full health: it is not taken, not healed and slides off the player', () => {
    const { game, p } = stub(HEART * 4);
    sfx.played.length = 0;
    methods.touchPickups.call(game);
    expect(game.absorbPickup).not.toHaveBeenCalled();
    expect(game.player.hp).toBe(HEART * 4);
    expect(p.taken).toBe(false);
    expect(p.pushed).toBe(true);
    expect(p.vx).toBeGreaterThan(0);
    expect(Math.abs(p.vz)).toBeLessThan(1e-9);
    expect(sfx.played).toContain('kick');
  });

  it('takes the heart as before when the player is hurt: it heals through the touch rule', () => {
    const { game, p } = stub(HEART * 2);
    methods.touchPickups.call(game);
    expect(game.absorbPickup).toHaveBeenCalledWith(p);
    expect(p.pushed).toBeFalsy();
  });

  it('a red heart below the Roots is an ordinary pickup again, even at full health', () => {
    const { game, p } = stub(HEART * 4, floorY(FIRST_FLOOR + 1));
    expect(bandOf(p.y)).toBe(FIRST_FLOOR + 1);
    methods.touchPickups.call(game);
    expect(game.absorbPickup).toHaveBeenCalledWith(p);
    expect(p.pushed).toBeFalsy();
  });

  it('a blue heart at full health is not pushed (only red hearts are)', () => {
    // a blue heart is only the same pickup with another kind (its glow needs a browser canvas, which the test does not have)
    const { game, p } = stub(HEART * 4);
    p.heart = 'blue';
    expect(game.pushesLoose(p)).toBe(false);
    methods.touchPickups.call(game);
    expect(game.absorbPickup).toHaveBeenCalledWith(p);
  });

  it('the magnet does not drag a red heart back to a player at full health, and does when hurt', () => {
    const full = stub(HEART * 4);
    full.p.age = 1;
    const x0 = full.p.x;
    methods.pullPickups.call(full.game, DT);
    expect(full.p.x).toBe(x0);

    const hurt = stub(HEART * 2);
    hurt.p.age = 1;
    const hx0 = hurt.p.x;
    methods.pullPickups.call(hurt.game, DT);
    expect(hurt.p.x).toBeLessThan(hx0);
  });

  it('a red heart below the Roots is attracted only while the player is hurt (issue #555)', () => {
    const below = floorY(FIRST_FLOOR + 1);
    const full = stub(HEART * 4, below);
    full.p.age = 1;
    const x0 = full.p.x;
    methods.pullPickups.call(full.game, DT);
    expect(full.p.x).toBe(x0);
    expect(full.p.flying).toBeFalsy();

    const hurt = stub(HEART * 2, below);
    hurt.p.age = 1;
    const hx0 = hurt.p.x;
    methods.pullPickups.call(hurt.game, DT);
    expect(hurt.p.x).toBeLessThan(hx0);
  });

  it('a layer heart is attracted only when there is room for it in the containers (issue #555)', () => {
    // fifteen slots are all taken by containers: the touch refuses a blue heart, so the magnet must not drag it
    const full = stub(HEART * 4, Y0, 15);
    full.p.heart = 'blue';
    full.p.age = 1;
    const x0 = full.p.x;
    methods.pullPickups.call(full.game, DT);
    expect(full.p.x).toBe(x0);

    const room = stub(HEART * 4, Y0, 14);
    room.p.heart = 'blue';
    room.p.age = 1;
    const rx0 = room.p.x;
    methods.pullPickups.call(room.game, DT);
    expect(room.p.x).toBeLessThan(rx0);
  });
});
