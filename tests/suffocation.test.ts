// Issue #480: a projection whose body stays inside solid blocks takes a tick every second until it dies or
// `unbury` frees it. Ghosts, creatures and bosses take none; armour does not turn a tick aside.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Enemies, SUFFOCATION_INTERVAL, SUFFOCATION_TICK, type EnemyHost } from '../src/entities/enemies';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { birthHp, type Enemy, type EnemyDef } from '../src/enemies/types';
import type { Actor } from '../src/entities/actors';
import { boxHits } from '../src/physics/voxel-collide';
import { causeName } from '../src/i18n/content';
import { setLocale } from '../src/i18n';
import { LOCALES } from '../src/i18n/locales';

const ROOM = { id: 0, x0: 0, y0: 0, z0: 0, w: 13, d: 7, hx: 0, hz: 0 };
const key = (x: number, y: number, z: number) => `${x},${y},${z}`;

/** A room with a floor at y = -1, its solid blocks, and a player standing far from the fight. */
function rig() {
  const blocks = new Set<string>();
  const solid = (x: number, y: number, z: number) => y < 0 || blocks.has(key(x, y, z));
  const player = {
    id: 1, kind: 'player', def: 'player', faction: 'self', hp: 24, tags: new Set<string>(), room: 0, alive: true, spawning: 0,
    body: { x: 11.5, y: 0, z: 6.5, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true },
  } as Actor;
  const ticks: { id: number; amount: number }[] = [];
  const deaths: number[] = [];
  let en!: Enemies;
  const host = {
    draw: () => 0.5, solid, worldVersion: () => blocks.size, actors: () => [player], actor: (id: number) => (id === 1 ? player : undefined),
    room: () => ROOM, elemVersion: () => 0, pickupsIn: () => [],
    hazard: () => null, contact: () => {}, practices: () => [], health: () => 48, bombs: () => 0, placeBomb: () => {}, projectileHit: () => {}, projectileBlock: () => false,
    smash: () => false, burst: () => {}, died: (e: Enemy) => deaths.push(e.id), particles: () => {}, hurtActor: () => {},
    affectActor: () => {}, arena: () => {}, summon: () => {}, cue: () => {}, quake: () => {}, drop: () => {},
    suffocate: (e: Enemy, amount: number) => { ticks.push({ id: e.id, amount }); en.suffocate(e, amount); },
  } as EnemyHost;
  en = new Enemies(new THREE.Scene(), host);
  const add = (def: EnemyDef, x: number, y: number, z: number, id = 10) => {
    const e = en.spawn(def, id, 0, x, y, z, birthHp(def), def.speed, def.contactDamage, new Set());
    e.spawning = 0;
    return e;
  };
  const run = (seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) en.update(1 / 60); };
  return { en, add, run, blocks, ticks, deaths };
}

const DOUBT = ENEMY_BY_ID.get('doubt')!;

/** Fills a 5 × 5 × 5 block around the body at (3.5, 0, 3.5): no free spot within unbury's reach. */
function entomb(blocks: Set<string>) {
  for (let x = 1; x <= 5; x++) for (let z = 1; z <= 5; z++) for (let y = 0; y <= 4; y++) blocks.add(key(x, y, z));
}

describe('suffocation (#480): an entombed projection takes a tick every second and dies', () => {
  it('loses SUFFOCATION_TICK points once per SUFFOCATION_INTERVAL and dies when its health is spent', () => {
    expect(SUFFOCATION_TICK).toBe(2);
    expect(SUFFOCATION_INTERVAL).toBe(1);
    const { add, run, blocks, ticks, deaths } = rig();
    entomb(blocks);
    const e = add(DOUBT, 3.5, 0, 3.5);
    expect(boxHits((x, y, z) => blocks.has(key(x, y, z)), e.body.x, e.body.y, e.body.z, e.body.hw, e.body.h)).toBe(true);
    e.hp = 5;
    run(0.8);
    expect(ticks).toEqual([]);
    expect(e.hp).toBe(5);
    run(0.4);
    expect(ticks).toEqual([{ id: e.id, amount: SUFFOCATION_TICK }]);
    expect(e.hp).toBe(3);
    run(1);
    expect(ticks.length).toBe(2);
    expect(e.hp).toBe(1);
    expect(e.alive).toBe(true);
    run(1);
    expect(ticks.length).toBe(3);
    expect(e.alive).toBe(false);
    expect(deaths).toEqual([e.id]);
  });

  it('a projection freed by unbury after one tick stops taking ticks', () => {
    const { add, run, blocks, ticks } = rig();
    entomb(blocks);
    const e = add(DOUBT, 3.5, 0, 3.5);
    e.hp = 100;
    run(1.2);
    expect(ticks.length).toBe(1);
    // open the column above the body: unbury lifts it out onto the open cell
    for (let y = 2; y <= 4; y++) blocks.delete(key(3, y, 3));
    run(1 / 60);
    expect(e.body.y).toBeGreaterThanOrEqual(2);
    expect(boxHits((x, y, z) => blocks.has(key(x, y, z)) || y < 0, e.body.x, e.body.y, e.body.z, e.body.hw, e.body.h)).toBe(false);
    const hp = e.hp;
    run(4);
    expect(ticks.length).toBe(1);
    expect(e.hp).toBe(hp);
    expect(e.alive).toBe(true);
  });

  it('a body a stone lands on and that unbury frees in the same frame takes no tick', () => {
    const { add, run, blocks, ticks } = rig();
    const e = add(DOUBT, 3.5, 0, 3.5);
    e.hp = 100;
    run(0.2);
    const cx = Math.floor(e.body.x), cz = Math.floor(e.body.z);
    for (let y = 0; y <= 1; y++) blocks.add(key(cx, y, cz));
    run(2);
    expect(ticks).toEqual([]);
    expect(e.hp).toBe(100);
  });

  it('a ghost, which passes through walls by design, takes no ticks', () => {
    const { add, run, blocks, ticks } = rig();
    entomb(blocks);
    const e = add(DOUBT, 3.5, 0, 3.5);
    e.ghost = true;
    e.hp = 100;
    run(3);
    expect(ticks).toEqual([]);
    expect(e.hp).toBe(100);
    expect(e.choke).toBe(0);
  });

  it('a creature and a boss are not projections and take no ticks', () => {
    const { add, run, blocks, ticks } = rig();
    entomb(blocks);
    const creature = add({ ...DOUBT, kind: 'creature' }, 3.5, 0, 3.5, 20);
    const boss = add({ ...DOUBT, kind: 'boss' }, 3.5, 0, 3.5, 21);
    creature.hp = 100; boss.hp = 100;
    run(3);
    expect(ticks).toEqual([]);
    expect(creature.hp).toBe(100);
    expect(boss.hp).toBe(100);
  });

  it('armour does not turn a tick aside: the same points every second', () => {
    const { add, run, blocks, ticks } = rig();
    entomb(blocks);
    const armoured = add({ ...DOUBT, armor: 0.9 }, 3.5, 0, 3.5);
    armoured.hp = 100;
    run(2.2);
    expect(ticks.map(t => t.amount)).toEqual([SUFFOCATION_TICK, SUFFOCATION_TICK]);
    expect(armoured.hp).toBe(100 - 2 * SUFFOCATION_TICK);
  });

  it('a body that is free never accumulates the time of a trap', () => {
    const { add, run, blocks, ticks } = rig();
    entomb(blocks);
    const e = add(DOUBT, 3.5, 0, 3.5);
    e.hp = 100;
    run(0.9);
    for (let y = 0; y <= 4; y++) for (let z = 1; z <= 5; z++) for (let x = 1; x <= 5; x++) blocks.delete(key(x, y, z));
    run(1);
    expect(e.choke).toBe(0);
    expect(ticks).toEqual([]);
  });
});

describe('suffocation (#480): the cause has its text in every language', () => {
  it('a tick names its cause, in English and Spanish', () => {
    for (const code of LOCALES.map(l => l.code)) {
      setLocale(code);
      expect(causeName('suffocate')).not.toBe(causeName('???'));
      expect(causeName('suffocate').trim()).not.toBe('');
    }
    setLocale('en');
    expect(causeName('suffocate')).toBe('suffocation in the stone');
    setLocale('es');
    expect(causeName('suffocate')).toBe('la asfixia en la piedra');
    setLocale('en');
  });
});
