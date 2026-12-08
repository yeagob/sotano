// A placed bomb (issue #620): for BOMB_GRACE seconds after placement a shot cannot push it, a kick waits for the
// BOMB_KICK_COOLDOWN, and its fuse is BOMB_FUSE, 0.5 s longer than the 1.8 s it was. The real Game methods (placeBomb,
// touchDebris, hitCube) run on a stand-in (Object.create(Game.prototype)) that holds only what they read; the loose
// cubes are the real DebrisSystem. The ground below y 0 is stone that never breaks.

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { BlastQueue } from '../src/combat/blasts';
import { TouchRouter } from '../src/combat/touch-router';
import { seedFx } from '../src/core/fx';
import { AIR, MAT, mat } from '../src/content/materials';
import { BOMB_FUSE, BOMB_GRACE, BOMB_KICK_COOLDOWN } from '../src/game/bomb';
import { createBus } from '../src/game/events';
import type { DebrisSystem } from '../src/physics/debris';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

type Rig = Record<string, any>;

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
});

const STONE = MAT.stone, FRAME = 1 / 60;

/** A world with the ground below y 0 and no blocks above it. */
function world() {
  const cells = new Map<string, number>();
  return {
    inside: () => true,
    get: (x: number, y: number, z: number) => (y < 0 ? STONE : cells.get(`${x},${y},${z}`) ?? AIR),
    set: (x: number, y: number, z: number, m: number) => { cells.set(`${x},${y},${z}`, m); },
    solid: (x: number, y: number, z: number) => (y < 0 ? true : (cells.get(`${x},${y},${z}`) ?? AIR) !== AIR),
    elemAt: () => 0,
    hp: (x: number, y: number, z: number) => mat(cells.get(`${x},${y},${z}`) ?? AIR).hp,
  };
}

/** A player standing on the ground at (5.5, 0, 5.5) facing -Z, with the game's methods on a stand-in. */
function rig(polarity: 'positive' | 'negative') {
  const w = world();
  const player = {
    id: 0, hp: 8, bombs: 3, hand: [] as unknown[],
    body: { x: 5.5, y: 0, z: 5.5, vx: 0, vz: 0, hw: 0.3, h: 1.8 },
    forward: new THREE.Vector3(0, 0, -1),
  };
  const g: Rig = Object.assign(Object.create(Game.prototype), {
    world: w,
    bus: createBus(),
    polarity,
    router: new TouchRouter(),
    player,
    hud: { shake() {}, toast() {}, presenceCard() {} },
    stats: { get: (k: string) => (k === 'kick' ? 1 : k === 'bombRadius' ? 2.6 : k === 'bombDamage' ? 40 : 0) },
    particles: { burst() {}, hearts() {} },
    elements: { wakeAround() {} },
    chunks: { remeshNow() {} },
    elemFx: 0,
    elemSfx: 0,
    actors: { all: () => [] },
    enemies: { list: [] },
    doors: { solidAt: () => false, list: [] },
    bombCause: new Map(), bombBlast: new Map(),
    blasts: new BlastQueue(),
    breakFx: 0,
    breakSfx: 0,
    realm: 'sky',
  });
  g.debris = g.newDebris();
  return { g, player };
}

/** The slot of the one live bomb. */
const bombOf = (d: DebrisSystem) => [...Array(d.max).keys()].find(i => d.isBomb(i))!;

describe('the bomb fuse (issue #620)', () => {
  it('the fuse is 0.5 s longer than the 1.8 s it was', () => {
    expect(BOMB_FUSE).toBeCloseTo(1.8 + 0.5, 9);
    expect(BOMB_GRACE).toBeCloseTo(0.5, 9);
  });

  it('a placed bomb starts with BOMB_FUSE and goes off when that fuse has run out', () => {
    seedFx(7);
    const { g } = rig('positive');
    // only the time matters here: the blast itself is tested in love-bomb.test.ts and the Game's own blasts
    let firedAt = -1, t = 0;
    g.debris.onFuse = () => { if (firedAt < 0) firedAt = t; };
    g.placeBomb();
    const slot = bombOf(g.debris);
    expect(g.debris.fuse[slot]).toBeCloseTo(BOMB_FUSE, 5);
    while (firedAt < 0 && t < 5) { t += FRAME; g.debris.update(FRAME); }
    expect(firedAt).toBeGreaterThan(0);
    // the fuse ends within one frame of 2.3 s, and not at the old 1.8 s
    expect(Math.abs(firedAt - BOMB_FUSE)).toBeLessThanOrEqual(FRAME + 1e-9);
  });
});

describe('the placement grace (issue #620)', () => {
  beforeEach(() => seedFx(7));

  it('the player cannot kick a bomb for the 0.8 s kick cooldown, and can after it', () => {
    const { g, player } = rig('negative');
    g.placeBomb();
    const slot = bombOf(g.debris);
    const i3 = slot * 3;
    expect(g.debris.cooldown[slot]).toBeCloseTo(BOMB_KICK_COOLDOWN, 5);
    expect(g.debris.grace[slot]).toBeCloseTo(BOMB_GRACE, 5);
    // walking into the bomb for every whole frame of the cooldown: no kick, its horizontal velocity stays zero
    const COOLDOWN_FRAMES = Math.round(BOMB_KICK_COOLDOWN * 60);
    for (let f = 0; f < COOLDOWN_FRAMES - 1; f++) {
      g.debris.update(FRAME);
      g.touchDebris();
      expect(g.debris.vel[i3]).toBe(0);
      expect(g.debris.vel[i3 + 2]).toBe(0);
    }
    expect(player.body.x).toBe(5.5);
    // the cooldown is over: the same contact kicks it, within the next frame or two
    let kicked = false;
    for (let f = 0; f < 3 && !kicked; f++) {
      g.debris.update(FRAME);
      g.touchDebris();
      kicked = g.debris.vel[i3] !== 0 || g.debris.vel[i3 + 2] !== 0;
    }
    expect(kicked).toBe(true);
  });

  it('a shot does not push a bomb during the grace, and pushes it after', () => {
    const { g } = rig('positive');
    g.placeBomb();
    const slot = bombOf(g.debris);
    const i3 = slot * 3;
    // a positive shot too: it would mend a loose cube, but a bomb is only ever pushed
    g.hitCube(slot, 4, 0, 0, 'positive');
    expect(g.debris.vel[i3]).toBe(0);
    expect(g.debris.isBomb(slot)).toBe(true);
    for (let t = 0; t < BOMB_GRACE + FRAME; t += FRAME) g.debris.update(FRAME);
    g.hitCube(slot, 4, 0, 0, 'negative');
    expect(g.debris.vel[i3]).toBeGreaterThan(0);
    expect(g.debris.isBomb(slot)).toBe(true);
  });

  it('a shot during the grace does not stop the fuse or set the bomb off', () => {
    const { g } = rig('negative');
    g.placeBomb();
    const slot = bombOf(g.debris);
    const before = g.debris.fuse[slot];
    g.hitCube(slot, 4, 0, 0, 'negative');
    expect(g.debris.fuse[slot]).toBe(before);
    expect(g.debris.isBomb(slot)).toBe(true);
  });
});
