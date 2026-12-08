import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DISENGAGE_MARGIN, Enemies, type EnemyHost } from '../src/entities/enemies';
import { birthHp, defineEnemy, TX, type Enemy, type EnemyCtx, type TargetView } from '../src/enemies/types';
import type { RoomArea } from '../src/enemies/flowfield';
import { pal } from '../src/content/palette';
import margin from '../src/content/enemies/margin';
import type { Actor } from '../src/entities/actors';

// Projections keep to their own room (issue #471). A room is a 13 × 7 box; room 1 stands far away from room 0 in
// the world, so a player tagged to one room can be physically next to a projection of the other only in a test.
// The floor is the solid layer below y = 0, so bodies stand on it.
const ROOM_0: RoomArea = { id: 0, x0: 0, y0: 0, z0: 0, w: 13, d: 7, hx: 0, hz: 0, height: 5 };
const ROOM_1: RoomArea = { id: 1, x0: 200, y0: 0, z0: 0, w: 13, d: 7, hx: 200, hz: 0, height: 5 };
const DIAGONAL = Math.hypot(13, 7);

/** A probe that records what its behaviour sees as its target, every frame. */
const seen: (TargetView | null)[] = [];
const probe = defineEnemy({
  id: 'probe', name: 'Probe', pattern: '…', hp: 10, speed: 0, size: [0.3, 1.9], contactDamage: 0, cost: 1,
  minFloor: 1, maxFloor: 13, drops: {}, elements: {},
  behaviour: { name: 'probe', update(e: Enemy, ctx: EnemyCtx) { seen.push(ctx.target(e)); } },
  model: [{ size: [8 * TX, 8 * TX, 8 * TX], pos: [0, 4 * TX, 0], color: pal('paper.base') }],
});

function player(room: number, x: number, z: number): Actor {
  return {
    id: 1, kind: 'player', def: 'player', faction: 'self', room, alive: true, spawning: 0, hp: 48, tags: new Set(),
    body: { x, y: 0, z, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true },
  } as unknown as Actor;
}

function world(actors: Actor[]) {
  const affected: string[] = [];
  const contacts: number[] = [];
  const host = {
    solid: (_x: number, y: number) => y < 0,
    worldVersion: () => 1,
    actors: () => actors,
    actor: (id: number) => actors.find(a => a.id === id),
    room: (id: number) => ({ 0: ROOM_0, 1: ROOM_1 } as Record<number, RoomArea>)[id],
    elemVersion: () => 0,
    pickupsIn: () => [],
    hazard: () => null,
    contact: (_e: Enemy, target: Actor) => { contacts.push(target.id); },
    practices: () => [],
    health: () => 48,
    bombs: () => 0,
    placeBomb: () => {},
    projectileHit: () => {},
    projectileBlock: () => false,
    smash: () => false,
    burst: () => {},
    died: () => {},
    particles: () => {},
    hurtActor: () => {},
    affectActor: (_t: Actor, effect: string) => { affected.push(effect); },
    arena: () => {},
    summon: () => {},
    cue: () => {},
    quake: () => {},
    drop: () => {},
  } as unknown as EnemyHost;
  return { host, affected, contacts };
}

/** A set with one projection of `def` in room 0 at (x, z), and the player in `room` at (px, pz). */
function setup(def: typeof probe | typeof margin, x: number, z: number, room: number, px: number, pz: number) {
  const p = player(room, px, pz);
  const w = world([p]);
  const en = new Enemies(new THREE.Scene(), w.host);
  const e = en.spawn(def, 2, 0, x, 0, z, birthHp(def), def.speed, 0, new Set(), 'black');
  const actors = w.host.actors() as Actor[];
  actors.push(e);
  e.spawning = 0;
  return { en, e, p, w };
}

const frames = (en: Enemies, seconds: number) => { for (let i = 0; i < Math.round(seconds * 60); i++) en.update(1 / 60); };

describe('a projection targets only the player of its own room', () => {
  it('targets the player in its room', () => {
    seen.length = 0;
    const { en } = setup(probe, 6.5, 3.5, 0, 9.5, 3.5);
    frames(en, 0.5);
    expect(seen.at(-1)?.id).toBe(1);
  });

  it('does not target a player of another room, however near it stands in the world', () => {
    seen.length = 0;
    const { en } = setup(probe, 6.5, 3.5, 1, 7.5, 3.5);
    frames(en, 0.5);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every(t => t === null)).toBe(true);
  });

  it('drops its target when the player leaves its room, and takes it again on the way back', () => {
    seen.length = 0;
    const { en, e, p } = setup(probe, 6.5, 3.5, 0, 9.5, 3.5);
    frames(en, 0.5);
    expect(e.targetId).toBe(1);
    p.room = 1; p.body.x = 208.5;
    frames(en, 0.2);
    expect(e.targetId).toBe(-1);
    expect(seen.at(-1)).toBeNull();
    p.room = 0; p.body.x = 9.5;
    frames(en, 0.5);
    expect(seen.at(-1)?.id).toBe(1);
  });

  it('disengages from a player of its room who is beyond the room diagonal plus the margin', () => {
    seen.length = 0;
    // the far corner of the room is still in reach (13.4 blocks, the room's diagonal is 14.8)
    const corner = setup(probe, 0.5, 0.5, 0, 12.5, 6.5);
    frames(corner.en, 0.5);
    expect(corner.e.targetId).toBe(1);
    // the reach is the diagonal plus DISENGAGE_MARGIN (2): 1 block past the diagonal is still followed, 3 is not
    expect(DISENGAGE_MARGIN).toBe(2);
    const within = setup(probe, 0.5, 0.5, 0, 0.5 + DIAGONAL + 1, 0.5);
    frames(within.en, 0.5);
    expect(within.e.targetId).toBe(1);
    // a player tagged to the room but past the reach (a dug way, a fall) is not followed
    seen.length = 0;
    const far = setup(probe, 0.5, 0.5, 0, 0.5 + DIAGONAL + 3, 0.5);
    frames(far.en, 0.5);
    expect(far.e.targetId).toBe(-1);
    expect(seen.at(-1)).toBeNull();
  });
});

describe('contact stays in the room', () => {
  it('touches only the player of its own room', () => {
    const { en, w } = setup(probe, 6.5, 3.5, 1, 6.5, 3.5);
    frames(en, 0.2);
    expect(w.contacts).toEqual([]);
  });
});

describe('The Margin marks only the ground of its own room', () => {
  it('marks the player of its room with a slowing field, and shoots at them', () => {
    const { en, w } = setup(margin, 6.5, 3.5, 0, 9.5, 3.5);
    frames(en, 4);
    expect(en.pressure().hazards).toBeGreaterThan(0);
    expect(w.affected).toContain('slow');
  });

  it('places no mark and no shot on a player of another room, for as long as they stay there', () => {
    const { en, w } = setup(margin, 6.5, 3.5, 1, 208.5, 3.5);
    frames(en, 10);
    expect(en.pressure()).toEqual({ hazards: 0, projectiles: 0 });
    expect(w.affected).not.toContain('slow');
  });

  it('a mark left in its room is gone at once when the player leaves, and cannot slow them in the other room', () => {
    const { en, w, p } = setup(margin, 6.5, 3.5, 0, 9.5, 3.5);
    frames(en, 2.5);
    expect(en.pressure().hazards).toBeGreaterThan(0);
    p.room = 1; p.body.x = 208.5;
    en.update(1 / 60);
    expect(en.pressure().hazards).toBe(0);
    w.affected.length = 0;
    frames(en, 1);
    expect(w.affected).not.toContain('slow');
  });

  it('a shot in flight is gone when the player leaves its room', () => {
    const { en, p } = setup(margin, 6.5, 3.5, 0, 9.5, 3.5);
    for (let i = 0; i < 600 && en.pressure().projectiles === 0; i++) en.update(1 / 60);
    expect(en.pressure().projectiles).toBeGreaterThan(0);
    p.room = 1; p.body.x = 208.5;
    en.update(1 / 60);
    expect(en.pressure().projectiles).toBe(0);
  });
});
