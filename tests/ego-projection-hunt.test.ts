import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Enemies, type EnemyHost } from '../src/entities/enemies';
import { Player } from '../src/entities/player';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { EGO_CAVE_PROJECTION_KINDS } from '../src/ego/native-projections';
import { EGO_HUNTS, EGO_SIGHT, hunting, ledShot } from '../src/ego/projection-hunt';
import type { Enemy, EnemyCtx } from '../src/enemies/types';

function field() {
  const p = new Player();
  p.id = 1; p.room = -10; p.spawnAt(0.5, 1, 0.5);
  let next = 1;
  const hits: { by: string; amount: number }[] = [];
  let fired = 0;
  const enemies: Enemies = new Enemies(new THREE.Scene(), {
    solid: (_x: number, y: number) => y < 1, worldVersion: () => 0, elemVersion: () => 0,
    actors: () => [p, ...enemies.list], actor: (id: number) => id === p.id ? p : enemies.list.find(e => e.id === id),
    room: (id: number) => ({ id, x0: -60, y0: 1, z0: -60, w: 120, d: 120 }), pickupsIn: () => [], hazard: () => null,
    steer: (e: Enemy, t: { x: number; z: number }) => {
      const x = t.x - e.body.x, z = t.z - e.body.z, l = Math.hypot(x, z) || 1;
      return [x / l, z / l];
    },
    draw: () => 0.5, practices: () => [], health: () => 24, bombs: () => 0, placeBomb: () => {},
    contact: (e: Enemy) => { hits.push({ by: e.def, amount: e.contactDamage }); },
    projectileFired: () => { fired++; },
    projectileHit: (_t: unknown, amount: number) => { hits.push({ by: 'shot', amount }); },
    hurtActor: (_t: unknown, amount: number, cause: string) => { hits.push({ by: cause, amount }); },
    burst: (e: Enemy, r: number) => { if (Math.hypot(e.body.x - p.body.x, e.body.z - p.body.z) <= r) hits.push({ by: e.def, amount: 8 }); },
    affectActor: () => { hits.push({ by: 'hold', amount: 0 }); },
    projectileBlock: () => false, smash: () => false, died: () => {}, particles: () => {}, arena: () => {},
    summon: () => {}, cue: () => {}, quake: () => {}, drop: () => {}, suffocate: () => {},
  } as unknown as EnemyHost);
  const place = (kind: string, z: number) => {
    const def = hunting(ENEMY_BY_ID.get(kind)!);
    const e = enemies.spawn(def, ++next, p.room, 0.5, 1, 0.5 + z, 60, def.speed, def.contactDamage, new Set(['ego-projection']));
    e.spawning = 0; e.targetId = p.id;
    return e;
  };
  return { p, enemies, place, hits, fired: () => fired };
}

const SHOOTERS = ['critic', 'tribunal', 'backlog'];
const run = (enemies: Enemies, seconds: number, tick = () => {}) => {
  for (let i = 0; i < seconds * 60; i++) { tick(); enemies.update(1 / 60); }
};

describe('the projections of the Ego cave hunt', () => {
  it('gives every kind of the cave its own hunt', () => {
    expect(Object.keys(EGO_HUNTS).sort()).toEqual([...EGO_CAVE_PROJECTION_KINDS].sort());
  });

  it.each(EGO_CAVE_PROJECTION_KINDS.map(k => [k]))('%s comes from the edge of its sight and does something to a player who stands still', kind => {
    const { enemies, place, hits } = field();
    const e = place(kind, EGO_SIGHT - 2);
    run(enemies, 26);
    expect(Math.hypot(e.body.x - 0.5, e.body.z - 0.5), kind).toBeLessThan(EGO_HUNTS[kind].engage + 2);
    expect(hits.length, kind).toBeGreaterThan(0);
    enemies.dispose();
  });

  it('leaves a player beyond its sight alone', () => {
    const { enemies, place } = field();
    const e = place('doubt', EGO_SIGHT + 6);
    run(enemies, 5);
    expect(Math.abs(e.body.z - (0.5 + EGO_SIGHT + 6))).toBeLessThan(1);
    enemies.dispose();
  });

  it.each(SHOOTERS.map(k => [k]))('%s fires real shots', kind => {
    const { enemies, place, fired } = field();
    place(kind, 7);
    run(enemies, 8);
    expect(fired(), kind).toBeGreaterThan(0);
    enemies.dispose();
  });

  it('leads a shot along the way the player runs, and not when they stand', () => {
    const aims: number[] = [];
    const e = { body: { x: 0, y: 1, z: 0, h: 2 } } as unknown as Enemy;
    const ctx = (vx: number) => ({
      target: () => ({ id: 1, x: 0, y: 1, z: 9, vx, vz: 0 }), dist: () => 9,
      shootAt: (_e: Enemy, x: number) => { aims.push(x); }, bolt: (_e: Enemy, dx: number) => { aims.push(dx); },
    }) as unknown as EnemyCtx;
    ledShot(ctx(0)).shootAt(e, 0, 2, 9);
    ledShot(ctx(4)).shootAt(e, 0, 2, 9);
    ledShot(ctx(0)).bolt(e, 0, 0, 1, 9, 4);
    ledShot(ctx(4)).bolt(e, 0, 0, 1, 9, 4);
    expect(aims[0]).toBe(0);
    expect(aims[1]).toBeGreaterThan(2);
    expect(aims[2]).toBeCloseTo(0);
    expect(aims[3]).toBeGreaterThan(0.2);
  });

  it('keeps a shot in the air when the player crosses into the next strip', () => {
    const { p, enemies, place, fired } = field();
    place('critic', 8);
    for (let i = 0; i < 600 && !fired(); i++) enemies.update(1 / 60);
    expect(enemies.pressure().projectiles).toBe(1);
    p.room = -11;
    enemies.rehome(p.room);
    enemies.update(1 / 60);
    expect(enemies.pressure().projectiles).toBe(1);
    enemies.dispose();
  });
});
