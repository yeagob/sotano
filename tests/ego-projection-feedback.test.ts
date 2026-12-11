import { expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { EgoProjectionFeedback } from '../src/ego/projection-feedback';
import { Enemies, type EnemyHost } from '../src/entities/enemies';

function rig() {
  const scene = new THREE.Scene();
  const feedback = new EgoProjectionFeedback(scene);
  const motes = scene.children[0] as THREE.InstancedMesh;
  const died = vi.fn();
  const noop = () => {};
  const enemies = new Enemies(scene, {
    caveBatch: true,
    solid: (_x: number,y: number) => y < 1,
    room: (_id: number) => ({ id: -10, x0: -20, z0: 0, y0: 1, w: 40, d: 60 }),
    worldVersion: () => 1, elemVersion: () => 1, actors: () => [], actor: () => undefined,
    circuit: () => undefined, hazard: () => null, contact: noop, practices: () => [],
    health: () => 100, placeBomb: noop, bombs: () => 0, draw: () => .5, projectileHit: noop,
    died, particles: (...args: Parameters<EgoProjectionFeedback['particles']['burst']>) => feedback.particles.burst(...args),
    arena: noop, summon: noop, summonNear: () => false, summoned: () => 0,
    burst: noop, drop: noop, pickupsIn: () => [], projectileBlock: () => false,
    smash: () => false, suffocate: noop, hurtActor: noop, affectActor: noop, cue: noop, quake: noop,
  } as EnemyHost);
  const base = ENEMY_BY_ID.get('doubt')!;
  const spawn = () => {
    const e = enemies.spawn({ ...base, behaviour: { name: 'still', update: noop } }, 1, -10, 0, 1, 10, 20, 1, 0, new Set());
    e.spawning = 0; e.body.onGround = true;
    return e;
  };
  return { scene, enemies, feedback, motes, died, spawn };
}

it('uses normal projection damage, knockback, cold flash and impact chips in the cave batch', () => {
  const r = rig(), e = r.spawn();
  try {
    expect(r.feedback.hit(r.enemies, e, 4, 6, 8)).toBe(true);
    expect(e.hp).toBe(16);
    expect(e.body.vx).toBeCloseTo(1.8);
    expect(e.body.vz).toBeCloseTo(2.4);
    expect(e.flash).toBeGreaterThan(0);
    r.enemies.update(1 / 60);
    r.feedback.update(1 / 60);
    const attributes = r.scene.children.filter(node => node.name === 'ego-projection-batch')
      .map(node => (node as THREE.InstancedMesh).geometry.getAttribute('egoGlow')).filter(Boolean);
    expect(attributes.some(attr => Array.from(attr.array).some(channel => channel > 0))).toBe(true);
    expect(Math.hypot(e.body.x, e.body.z - 10)).toBeGreaterThan(.03);
    expect(r.motes.count).toBeGreaterThanOrEqual(5);
    expect(r.died).not.toHaveBeenCalled();
  } finally { r.enemies.dispose(); r.feedback.dispose(); }
});

it('emits native release chips and light only on natural death, and releases scene buffers', () => {
  const r = rig(), e = r.spawn();
  try {
    expect(r.feedback.hit(r.enemies, e, 99, 0, -1)).toBe(true);
    expect(e.alive).toBe(false);
    expect(r.died).toHaveBeenCalledExactlyOnceWith(e);
    r.feedback.update(1 / 60);
    expect(r.motes.count).toBeGreaterThan(12);
    r.feedback.update(1);
    expect(r.motes.count).toBe(0);
    const other = r.spawn();
    r.enemies.dissolve(other);
    r.feedback.update(1 / 60);
    expect(r.motes.count).toBe(0);
    expect(r.died).toHaveBeenCalledTimes(1);
  } finally { r.enemies.dispose(); r.feedback.dispose(); }
  expect(r.motes.parent).toBeNull();
});
