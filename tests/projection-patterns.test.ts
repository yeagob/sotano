import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Enemies, type EnemyHost } from '../src/entities/enemies';
import type { Actor } from '../src/entities/actors';
import { birthHp, type Enemy, type EnemyDef } from '../src/enemies/types';
import doubt from '../src/content/enemies/doubt';
import impulse from '../src/content/enemies/impulse';
import shortcut from '../src/content/enemies/shortcut';
import mirrors from '../src/content/enemies/hall-of-mirrors';

// Use the real target search, voxel collisions, warning field and contact gate (#535).
function scene(def: EnemyDef, x = 2.5, playerX = 6.5, hz = 60) {
  const p = { id: 1, kind: 'player', def: 'player', faction: 'self', room: 0, alive: true,
    spawning: 0, hp: 48, tags: new Set(),
    body: { x: playerX, y: 0, z: 3.5, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true },
  } as unknown as Actor;
  const actors = [p], contact: number[] = [], hits: number[] = [];
  const map = { wall: -5, lava: -5, roof: 5 };
  const host = {
    solid: (i: number, j: number, k: number) => i < 0 || k < 0 || i > 12 || k > 6 || j < 0 || j >= map.roof || i === map.wall,
    worldVersion: () => 1, elemVersion: () => 0, actors: () => actors,
    actor: (id: number) => actors.find(a => a.id === id),
    room: () => ({ id: 0, x0: 0, y0: 0, z0: 0, w: 13, d: 7, hx: 0, hz: 0, height: 5 }),
    hazard: (_e: Actor, i: number) => i === map.lava ? 'avoid' : null,
    contact: (a: Enemy, t: Actor) => { if (t === p) contact.push(a.contactDamage); },
    hurtActor: (a: Actor, amount: number) => { if (a === p) hits.push(amount); },
    particles() {}, cue() {}, smash: () => false,
  } as unknown as EnemyHost;
  const en = new Enemies(new THREE.Scene(), host);
  const e = en.spawn(def, 2, 0, x, 0, 3.5, birthHp(def), def.speed, def.contactDamage, new Set());
  actors.push(e); e.spawning = 0;
  function tick(n = 1) { for (let i = 0; i < n; i++) en.update(1 / hz); }
  function until(state: string) {
    for (let i = 0; i < 6 * hz && e.state !== state; i++) tick();
    expect(e.state).toBe(state);
  }
  return { en, e, p, tick, until, map, hits, contact };
}

describe('Doubt makes a decision', () => {
  it.each([30, 60, 120])('retreats, warns, then hurts by contact only at %i Hz', hz => {
    const { en, e, until, contact, hits } = scene(doubt, 2.5, 6.5, hz);
    until('flinch');
    const x = e.body.x;
    until('decide');
    expect(e.body.x).toBeLessThan(x);
    expect(en.pressure().hazards).toBe(1);
    expect(contact).toEqual([]);
    until('recover');
    expect(contact[0]).toBe(doubt.contactDamage);
    expect(hits).toEqual([]);
    expect(e.armed).toBe(false);
  });
  it.each(['dodge', 'cover', 'lava', 'leave', 'ally'])('cannot follow or force a hit: %s', response => {
    const { e, until, p, map, contact, tick, hits } = scene(doubt);
    until('decide');
    const aim = e.aimZ;
    if (response === 'dodge') p.body.z += 2;
    if (response === 'cover') map.wall = 5;
    if (response === 'lava') map.lava = 5;
    if (response === 'leave') p.room = 1;
    if (response === 'ally') e.faction = 'self';
    tick(95);
    expect(contact).toEqual([]);
    expect(hits).toEqual([]);
    if (response === 'cover' || response === 'lava') expect(e.body.x).toBeLessThan(5);
    if (response === 'dodge') expect(e.aimZ).toBe(aim);
  });
});

describe('Impulse commits to its first landing', () => {
  it('does not track a sidestep or hit before touchdown', () => {
    const { e, until, tick, p, hits } = scene(impulse);
    until('marked');
    p.body.x += 3;
    until('air');
    tick(23);
    expect(e.body.y).toBeGreaterThan(2);
    expect(hits).toEqual([]);
    until('move');
    expect(e.body.x).toBeCloseTo(6.5, 0);
    expect(e.body.onGround).toBe(true);
    expect(hits).toEqual([]);
  });
  it('does not announce a landing through a solid wall', () => {
    const { en, e, map, tick } = scene(impulse);
    e.timer = 0; map.wall = 5;
    tick(10);
    expect(en.pressure().hazards).toBe(0);
    expect(e.state).toBe('move');
  });
  it('aborts when a wall intervenes during the crouch', () => {
    const { e, until, map, tick } = scene(impulse);
    until('marked'); map.wall = 5;
    tick(45);
    expect(e.body.onGround).toBe(true);
    expect(e.body.x).toBeLessThan(5);
    expect(e.body.vy).toBe(0);
  });
  it('cancels a mark when its owner turns friendly', () => {
    const { e, until, tick, contact, hits } = scene(impulse);
    until('marked'); e.faction = 'self';
    tick(50);
    expect(e.body.onGround).toBe(true);
    expect(contact).toEqual([]);
    expect(hits).toEqual([]);
  });
  it('cancels a leap onto a newly unsafe mark', () => {
    const { e, until, map } = scene(impulse);
    until('marked'); map.lava = 6;
    until('move');
    expect(e.body.onGround).toBe(true);
    expect(e.body.vy).toBe(0);
  });
});

describe('The Easy Way Out follows surfaces', () => {
  it('climbs, crosses, hangs, falls and announces the damaging ring only on landing', () => {
    const { en, e, until, hits } = scene(shortcut, 1.5, 4.5);
    until('climb'); until('ceiling');
    expect(e.body.y).toBeGreaterThan(4.4);
    until('hang');
    expect(e.body.x).toBeGreaterThan(2.5);
    expect(en.pressure().hazards).toBe(1);
    until('fall'); until('move');
    expect(e.flyY).toBe(-1);
    expect(e.body.onGround).toBe(true);
    expect(hits).toEqual([]);
    expect(en.pressure().hazards).toBe(1);
  });
  it.each(['roof', 'ally', 'leave'])('loses its grip on %s and comes back down', reason => {
    const { e, p, until, tick, map } = scene(shortcut, 1.5, 4.5);
    until('ceiling');
    if (reason === 'roof') map.roof = 12;
    if (reason === 'ally') e.faction = 'self';
    if (reason === 'leave') p.room = 1;
    tick(55);
    expect(e.flyY).toBe(-1);
    expect(e.body.onGround).toBe(true);
  });
  it('rejects a ceiling path over lava', () => {
    const { e, map, tick } = scene(shortcut, 1.5, 4.5);
    map.lava = 2; tick(200);
    expect(e.flyY).toBe(-1);
  });
});

describe('The Hall of Mirrors fixes a lane', () => {
  it.each(['still', 'dodge', 'build', 'remove', 'convert'])('resolves once and never extends past the warning: %s', answer => {
    const { en, e, p, map, hits, tick } = scene(mirrors);
    e.timer = 0;
    if (answer === 'remove') map.wall = 4;
    tick(15);
    expect(en.pressure()).toEqual({ hazards: 1, projectiles: 0 });
    expect(hits).toEqual([]);
    if (answer === 'dodge') p.body.z += 2;
    if (answer === 'convert') e.faction = 'self';
    if (answer === 'build') map.wall = 4;
    if (answer === 'remove') map.wall = -5;
    tick(55);
    expect(hits).toEqual(answer === 'still' ? [4] : []);
  });
});
