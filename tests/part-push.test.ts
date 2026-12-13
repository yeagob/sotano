// A monster part on the floor is pushed when the hand has no room for it, like a red heart (issue #867,
// docs/design/built/projections/PARTS.md). A pushed part keeps its identity and can still be used. The physics is
// checked on `Pickups` with a plain solid function (a floor with a shaft down to the floor below); the touch runs on the
// real Game method over a stub of the game.

import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Pickups, PUSH_FRICTION, PUSH_SPEED, PUSH_WAIT, type Pickup } from '../src/entities/pickups';
import { Player, type Carried } from '../src/entities/player';
import { Game } from '../src/game/game';
import { PART_BY_ID, type PartDef } from '../src/content/parts';
import { brewOf, partsOf } from '../src/content/recipes';
import { carriedFrom, carriedPlain } from '../src/game/run-carried';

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
// A part's icon is drawn on a canvas, which Node does not have: a texture stands in for it.
vi.mock('../src/render/icons', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/render/icons')>();
  return { ...real, iconTexture: () => new THREE.Texture() };
});

const DT = 1 / 60;
const PART = PART_BY_ID.get('doubt.heart')!;
const OTHER = PART_BY_ID.get('doubt.mind')!;
type Methods = {
  pushesLoose(p: Pickup): boolean;
  pushLoose(p: Pickup, b: { x: number; z: number; vx: number; vz: number }): void;
  touchPickups(): void;
};
const methods = Game.prototype as unknown as Methods;

/**
 * Floor 0's slab is two blocks thick (its top at y 10); the floor below is rock up to y 4 (its top at y 5). A shaft of
 * 2 x 2 blocks at x 2..3, z -1..0 runs through the slab: open (air) or closed (solid).
 */
function world(hole: 'open' | 'closed') {
  const inHole = (x: number, z: number) => x >= 2 && x < 4 && z >= -1 && z < 1;
  return (x: number, y: number, z: number) => {
    if (x < -10 || x >= 10 || z < -10 || z >= 10) return false;
    if (y <= 4) return true;
    if (y >= 8 && y <= 9) return !(hole === 'open' && inHole(x, z));
    return false;
  };
}

/** A part resting on the slab at (0.5, 10, 0.5), in the room `room`. */
function restingPart(solid: (x: number, y: number, z: number) => boolean, part: PartDef = PART, room = 3) {
  const pickups = new Pickups(new THREE.Scene());
  const p = pickups.add('part', 0.5, 10, 0.5, room, null, 0, part);
  for (let t = 0; t < 1; t += DT) pickups.update(DT, solid);
  return { pickups, p };
}

describe('a dropped part is pushable (Pickups.push)', () => {
  it('slides away from the push, slows by friction and stops about two blocks on, still a part', () => {
    const solid = world('closed');
    const { pickups, p } = restingPart(solid);
    expect(p.y).toBeCloseTo(10, 5);
    expect(pickups.push(p, 1, 0)).toBe(true);
    let lowest = p.y;
    for (let t = 0; t < 3; t += DT) { pickups.update(DT, solid); lowest = Math.min(lowest, p.y); }
    const stop = PUSH_SPEED * PUSH_SPEED / (2 * PUSH_FRICTION);
    expect(p.x - 0.5).toBeGreaterThan(stop - 0.1);
    expect(p.x - 0.5).toBeLessThan(stop + 0.1);
    expect(lowest).toBeCloseTo(10, 5);
    expect(p.pushed).toBe(false);
    expect(p.flying).toBe(false);
    expect(p.taken).toBe(false);
    expect(p.type).toBe('part');
    expect(p.carried).toBe(PART);
  });

  it('is refused while it waits from its last push', () => {
    const solid = world('closed');
    const { pickups, p } = restingPart(solid);
    expect(pickups.push(p, 1, 0)).toBe(true);
    expect(pickups.push(p, 1, 0)).toBe(false);
    for (let t = 0; t < PUSH_WAIT + DT; t += DT) pickups.update(DT, solid);
    expect(pickups.push(p, 1, 0)).toBe(true);
  });
});

describe('the touch of a dropped part (Game, on a stub of the game)', () => {
  /**
   * A stub with the real touch rule; the player stands at the origin with the given hand, the part 0.5 blocks away.
   * `carry` is the hand's size (the `carry` stat, two blocks by default).
   */
  function stub(hand: Carried[], carry = 2, part: PartDef = PART, x = 0.5, y = 10, room = 3) {
    const player = new Player();
    player.hand = hand;
    player.body.x = 0; player.body.y = y; player.body.z = 0;
    const pickups = new Pickups(new THREE.Scene());
    const p = pickups.add('part', x, y, 0, room, null, 0, part);
    const game = {
      player, pickups,
      stats: { get: (key: string) => (key === 'carry' ? carry : 0) },
      hands: { holdUp: vi.fn() },
      hud: { toast: vi.fn(), toastDrinkHint: vi.fn() },
      carriedName: () => 'part',
      absorbPickup: vi.fn(() => true),
      pushesLoose: methods.pushesLoose, pushLoose: methods.pushLoose,
    };
    return { game, p, pickups, player };
  }

  it('is pushed, not taken, when the hand has no room for it', () => {
    const { game, p, player } = stub([OTHER, PART], 2);
    sfx.played.length = 0;
    methods.touchPickups.call(game);
    expect(p.taken).toBe(false);
    expect(p.pushed).toBe(true);
    expect(p.vx).toBeGreaterThan(0);
    expect(Math.abs(p.vz)).toBeLessThan(1e-9);
    expect(player.hand).toHaveLength(2);
    expect(game.hud.toast).not.toHaveBeenCalled();
    expect(sfx.played).toContain('kick');
  });

  it('is taken into the hand as before while the hand has room', () => {
    const { game, p, player } = stub([], 2);
    methods.touchPickups.call(game);
    expect(p.taken).toBe(true);
    expect(p.pushed).toBeFalsy();
    expect(player.hand[0]).toBe(PART);
  });
});

describe('a moved part keeps its identity and can be used', () => {
  it('through an open shaft it falls to the floor below, and stays a part of the same identity', () => {
    const solid = world('open');
    const brewed = brewOf([PART]);
    const { pickups, p } = restingPart(solid, PART, 3);
    pickups.push(p, 1, 0);
    for (let t = 0; t < 4; t += DT) pickups.update(DT, solid);
    expect(p.y).toBeCloseTo(5, 5);
    expect(p.taken).toBe(false);
    expect(p.room).toBe(3);
    expect(p.carried).toBe(PART);
    // a saved part loads as the same part: the save keeps its id, and the id gives back the same definition
    expect(carriedFrom(carriedPlain(PART))).toBe(PART);
    expect(partsOf([PART])).toEqual([PART]);
    expect(brewOf([p.carried as PartDef])).toBe(brewed);
  });

  it('a part moved to the floor below is taken there, and brews as it did before it moved', () => {
    const solid = world('open');
    const brewed = brewOf([PART]);
    const { pickups, p } = restingPart(solid, PART, 3);
    pickups.push(p, 1, 0);
    for (let t = 0; t < 4; t += DT) pickups.update(DT, solid);
    // the player walks down to it on the floor below, with an empty hand
    const player = new Player();
    player.hand = [];
    player.body.x = p.x; player.body.y = p.y; player.body.z = p.z;
    const game = {
      player, pickups,
      stats: { get: (key: string) => (key === 'carry' ? 2 : 0) },
      hands: { holdUp: vi.fn() },
      hud: { toast: vi.fn(), toastDrinkHint: vi.fn() },
      carriedName: () => 'part',
      absorbPickup: vi.fn(() => true),
      pushesLoose: methods.pushesLoose, pushLoose: methods.pushLoose,
    };
    methods.touchPickups.call(game);
    expect(p.taken).toBe(true);
    expect(player.hand).toHaveLength(1);
    expect(player.hand[0]).toBe(PART);
    expect(partsOf(player.hand)).toEqual([PART]);
    expect(brewOf(player.hand)).toBe(brewed);
  });
});
