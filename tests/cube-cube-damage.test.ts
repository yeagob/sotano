// Issue #848: a loose cube that a thrown or kicked cube hits takes the damage a flying cube of that material deals an
// enemy at the same speed (cubeDamage), and shatters when none of its health is left. A low-force kick does not hit, and
// a cube that was neither thrown nor kicked does not hit. The real DebrisSystem, Game.cubeClash and Game.cubeStrikes run
// on a stand-in (Object.create(Game.prototype)) over a small in-memory world, as tests/throw-knockback.test.ts does.

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { BlastQueue } from '../src/combat/blasts';
import { TouchRouter } from '../src/combat/touch-router';
import { seedFx } from '../src/core/fx';
import { cubeDamage } from '../src/core/damage';
import { AIR, MAT, mat } from '../src/content/materials';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { Enemies, type EnemyHost } from '../src/entities/enemies';
import type { Enemy } from '../src/enemies/types';
import type { Actor } from '../src/entities/actors';
import { createBus } from '../src/game/events';
import { CUBE_HIT_SPEED, DEBRIS_SIZE } from '../src/physics/debris';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, setWorldTimeScale: () => {}, spatial: silent, unlockAudio: () => {} };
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
}, 60_000); // the game module is large: a cold import can outlast the default hook timeout

const STONE = MAT.stone, DIRT = MAT.dirt, BOMB = MAT.bomb;
const DT = 1 / 60;
const HS = DEBRIS_SIZE / 2;
const DOUBT = ENEMY_BY_ID.get('doubt')!; // a projection 0.32 blocks wide, 1.6 tall
const HP = 500;
/** The struck cube's centre, on the floor (its feet at y 0). */
const BX = 10.5, BZ = 10.5;
/** A throw at the top of the speed factor (1.5 x 9 blocks/s). */
const FAST_THROW = 13.5;
/** A plain kick (4.5 blocks/s, a standing kick at the base kick stat) hits; a kick below CUBE_HIT_SPEED does not. */
const PLAIN_KICK = 4.5;

/** A world of blocks the test places; every cell below y 0 is stone. */
function world() {
  const cells = new Map<string, number>();
  return {
    set: (x: number, y: number, z: number, m: number) => { cells.set(`${x},${y},${z}`, m); },
    solid: (x: number, y: number, z: number) => (y < 0 ? true : (cells.get(`${x},${y},${z}`) ?? AIR) !== AIR),
  };
}

/** A game stand-in: the real loose cubes (wired to the real cube clash) and the real projections over the world. */
function rig(w: ReturnType<typeof world>) {
  const host = {
    solid: (x: number, y: number, z: number) => w.solid(x, y, z),
    worldVersion: () => 1, actors: () => [] as Actor[], actor: () => undefined,
    room: () => ({ id: 0, x0: 0, y0: 0, z0: 0, w: 20, d: 20, hx: 0, hz: 0 }), elemVersion: () => 0,
    pickupsIn: () => [], hazard: () => null, contact: () => {}, practices: () => [], health: () => 8, bombs: () => 0,
    placeBomb: () => {}, projectileHit: () => {}, projectileBlock: () => false, smash: () => false, burst: () => {},
    died: () => {}, particles: () => {}, hurtActor: () => {}, affectActor: () => {}, arena: () => {}, summon: () => {},
    cue: () => {}, quake: () => {}, drop: () => {},
  } as unknown as EnemyHost;
  const enemies = new Enemies(new THREE.Scene(), host);
  const player = { id: 0, faction: 'self', hp: 8, invulnT: 0, starT: 0, shielded: false, body: { x: 0.5, y: 0, z: 0.5, hw: 0.3, h: 1.8 } };
  const g: Rig = Object.assign(Object.create(Game.prototype), {
    world: w, bus: createBus(), player, enemies, rooms: new Map(), blasts: new BlastQueue(), router: new TouchRouter(),
    particles: { burst() {}, hearts() {} }, hud: { shake() {}, toast() {}, presenceCard() {} },
    stats: { get: () => 0 }, elements: { wakeAround() {} }, chunks: { remeshNow() {} },
    actors: { all: () => [] }, bombCause: new Map(), bombBlast: new Map(), breakFx: 0, breakSfx: 0, realm: 'sky',
  });
  g.debris = g.newDebris();
  return g;
}

/** A loose cube of `material` settled on the floor at (x, z), by the real physics. */
function restingCube(g: Rig, material: number, x: number, z: number): number {
  const d = g.debris;
  const c = d.spawn(material, x, HS, z);
  for (let f = 0; f < 60; f++) d.update(DT);
  expect(d.isResting(c)).toBe(true);
  return c;
}

/** A cube of `material` at (x, z) flying along x at `speed` (toward +x, or toward -x with `sign` -1), flagged as thrown, kicked, or neither.
 *  It starts just above the floor and close to its target: on the floor it would land each frame and lose its speed to the ground. */
function flyingCube(g: Rig, material: number, x: number, z: number, speed: number, how: 'thrown' | 'kicked' | 'none', sign = 1): number {
  const d = g.debris;
  const c = d.spawn(material, x, HS + 0.2, z);
  d.launch(c, speed * sign, 0, 0);
  if (how === 'thrown') d.thrown[c] = 1;
  if (how === 'kicked') d.kicked[c] = 1;
  return c;
}

/** Runs the real cube physics (and so the real clashes) for `frames` frames. */
function run(g: Rig, frames: number) {
  for (let f = 0; f < frames; f++) g.debris.update(DT);
}

describe('a flying cube hits another loose cube (issue #848)', () => {
  beforeEach(() => { seedFx(848); });

  it('a thrown cube damages a cube it hits on impact, by the enemy formula at its speed', () => {
    const g = rig(world());
    const t = restingCube(g, STONE, BX, BZ);
    const spy = vi.spyOn(g, 'cubeClash');
    flyingCube(g, STONE, BX - 1, BZ, 9, 'thrown');
    run(g, 60);
    expect(spy).toHaveBeenCalledTimes(1); // one pass, one hit
    const speed = spy.mock.calls[0][2] as number;
    expect(speed).toBeGreaterThanOrEqual(CUBE_HIT_SPEED);
    expect(g.debris.isAlive(t)).toBe(true);
    expect(g.debris.health[t]).toBeCloseTo(mat(STONE).hp - cubeDamage(STONE, speed), 5);
  });

  it('a plain kick hits a cube; a kick below the hit speed does not', () => {
    const hard = rig(world());
    const t1 = restingCube(hard, STONE, BX, BZ);
    const hardSpy = vi.spyOn(hard, 'cubeClash');
    flyingCube(hard, STONE, BX - 1, BZ, PLAIN_KICK, 'kicked');
    run(hard, 120);
    expect(hardSpy).toHaveBeenCalledTimes(1);
    expect(hard.debris.health[t1]).toBeLessThan(mat(STONE).hp);

    const soft = rig(world());
    const t2 = restingCube(soft, STONE, BX, BZ);
    const softSpy = vi.spyOn(soft, 'cubeClash');
    flyingCube(soft, STONE, BX - 1, BZ, CUBE_HIT_SPEED - 1, 'kicked');
    run(soft, 120);
    expect(softSpy).not.toHaveBeenCalled();
    expect(soft.debris.health[t2]).toBe(mat(STONE).hp);
  });

  it('a cube that was neither thrown nor kicked does not hit another cube', () => {
    const g = rig(world());
    const t = restingCube(g, STONE, BX, BZ);
    const spy = vi.spyOn(g, 'cubeClash');
    flyingCube(g, STONE, BX - 1, BZ, 9, 'none');
    run(g, 60);
    expect(spy).not.toHaveBeenCalled();
    expect(g.debris.health[t]).toBe(mat(STONE).hp);
  });

  it('the damage on a cube equals the damage the same flying cube deals an enemy at the same speed', () => {
    // the enemy: the cube's own strike (cubeStrikes) at speed 9, with no physics step between
    const ge = rig(world());
    const e = ge.enemies.spawn(DOUBT, 7, 0, BX, 0, BZ, HP, 1, 0, new Set<string>()) as Enemy;
    e.spawning = 0;
    e.hold = 1e9;
    const hpBefore = e.hp;
    const a = ge.debris.spawn(STONE, BX - 0.4, HS, BZ);
    ge.debris.launch(a, 9, 0, 0);
    ge.debris.thrown[a] = 1;
    ge.cubeStrikes();
    const enemyDamage = hpBefore - e.hp;

    // the cube: the same flying cube at the same speed 9 hits a resting cube (the handler the clash calls)
    const gc = rig(world());
    const t = restingCube(gc, STONE, BX, BZ);
    const c = gc.debris.spawn(STONE, BX - 0.5, HS + 0.5, BZ);
    gc.debris.launch(c, 9, 0, 0);
    gc.debris.thrown[c] = 1;
    gc.cubeClash(c, t, 9);
    const cubeDamageDealt = mat(STONE).hp - gc.debris.health[t];

    expect(enemyDamage).toBeGreaterThan(0);
    expect(cubeDamageDealt).toBeCloseTo(enemyDamage, 5);
    expect(cubeDamageDealt).toBeCloseTo(cubeDamage(STONE, 9), 5);
  });

  it('a struck cube survives a hard hit with health left, and shatters on the next one', () => {
    const g = rig(world());
    const t = restingCube(g, STONE, BX, BZ);
    // the speed factor of cubeDamage tops out at 1.5 x 9 blocks/s: two such hits are more than stone's health
    flyingCube(g, STONE, BX - 1, BZ, FAST_THROW, 'thrown');
    run(g, 120);
    expect(g.debris.isAlive(t)).toBe(true);
    expect(g.debris.health[t]).toBeGreaterThan(0);

    flyingCube(g, STONE, BX + 1, BZ, FAST_THROW, 'thrown', -1); // from the other side: the first cube rests on the near one
    run(g, 120);
    expect(g.debris.isAlive(t)).toBe(false);
  });

  it('a dirt cube, the softest, breaks on a single hard hit from stone', () => {
    const g = rig(world());
    const t = restingCube(g, DIRT, BX, BZ);
    flyingCube(g, STONE, BX - 1, BZ, 9, 'thrown');
    run(g, 60);
    expect(cubeDamage(STONE, 9)).toBeGreaterThan(mat(DIRT).hp);
    expect(g.debris.isAlive(t)).toBe(false);
  });

  it('a bomb neither hits a cube nor takes a hit from one', () => {
    const g = rig(world());
    const bomb = restingCube(g, BOMB, BX, BZ);
    g.debris.fuse[bomb] = 30; // a bomb's fuse, long enough to outlast the test
    const spy = vi.spyOn(g, 'cubeClash');
    flyingCube(g, STONE, BX - 1, BZ, 9, 'thrown');
    run(g, 60);
    expect(spy).not.toHaveBeenCalled();
    expect(g.debris.isAlive(bomb)).toBe(true);
  });
});
