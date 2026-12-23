// Issue #534: a thrown block that hits a projection knocks it back along the impact, far enough to see. A kicked block
// keeps the old knock. A miss moves nothing, and a wall stops the knock: the projection never goes through it. The real
// Game.cubeStrikes and Game.damageActor run on a stand-in (Object.create(Game.prototype)) that holds only what they read;
// the projection is a real Enemies body moved by the real voxel physics, and the loose cubes are the real DebrisSystem.
// The world is a small in-memory stand-in: every cell below y 0 is stone.

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Player, type PlayerMedium } from '../src/entities/player';
import { StatSheet } from '../src/core/stats';
import { Inventory } from '../src/items/inventory';
import { ITEM_BY_ID } from '../src/content/items';
import { CREATURE_BY_ID } from '../src/content/creatures';
import { PRESENCE_BY_ID } from '../src/content/presences';
import { ContactGate } from '../src/entities/actors';
import { FreezeCrystals } from '../src/combat/freeze-crystals';
import { FreezeCrystalView } from '../src/render/freeze-crystal-view';
import type { Input } from '../src/input/input';
import { BlastQueue } from '../src/combat/blasts';
import { TouchRouter } from '../src/combat/touch-router';
import { seedFx } from '../src/core/fx';
import { AIR, MAT } from '../src/content/materials';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { Enemies, type EnemyHost } from '../src/entities/enemies';
import type { Enemy } from '../src/enemies/types';
import type { Actor } from '../src/entities/actors';
import { createBus } from '../src/game/events';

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

const STONE = MAT.stone, BRICK = MAT.brick;
const DT = 1 / 60;
const DOUBT = ENEMY_BY_ID.get('doubt')!; // a projection 0.32 blocks wide, 1.6 tall
const HP = 500;
/** The projection's centre, standing on the floor (feet at y 0). */
const BX = 10.5, BZ = 10.5;

/** A world of blocks the test places; every cell below y 0 is stone. */
function world() {
  const cells = new Map<string, number>();
  return {
    set: (x: number, y: number, z: number, m: number) => { cells.set(`${x},${y},${z}`, m); },
    solid: (x: number, y: number, z: number) => (y < 0 ? true : (cells.get(`${x},${y},${z}`) ?? AIR) !== AIR),
  };
}

/** A game stand-in: the real loose cubes and the real projections over the world above. */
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

/** A projection standing still at (BX, BZ): its hold keeps its own behaviour out of the way, so only a knock moves it. */
function projection(g: Rig): Enemy {
  const e = g.enemies.spawn(DOUBT, 7, 0, BX, 0, BZ, HP, 1, 0, new Set<string>()) as Enemy;
  e.spawning = 0;
  e.hold = 1e9;
  return e;
}

/** Flies one loose cube from `from` at `v` (horizontal, blocks/s), stepped by hand, through the real cube strikes.
 *  Returns true when it hit the projection. */
function fly(g: Rig, from: { x: number; z: number }, v: { x: number; z: number }, thrown: boolean): boolean {
  const d = g.debris;
  const c = d.spawn(STONE, from.x, 0.6, from.z);
  d.launch(c, v.x, 0, v.z);
  d.thrown[c] = thrown ? 1 : 0;
  const e = g.enemies.list[0] as Enemy;
  const hp0 = e.hp;
  for (let f = 0; f < 240; f++) {
    d.pos[c * 3] += d.vel[c * 3] * DT;
    d.pos[c * 3 + 2] += d.vel[c * 3 + 2] * DT;
    g.cubeStrikes();
    if (e.hp < hp0) return true;
  }
  return false;
}

/** Lets the projection's own physics run for one second and returns how far it moved along x. */
function settle(g: Rig, e: Enemy): number {
  const x0 = e.body.x;
  for (let f = 0; f < 60; f++) g.enemies.update(DT);
  return e.body.x - x0;
}

describe('a thrown block that hits a projection (issue #534)', () => {
  beforeEach(() => { seedFx(534); });

  it('knocks the projection back along the impact, far enough to see', () => {
    const g = rig(world());
    const e = projection(g);
    expect(fly(g, { x: BX - 2.5, z: BZ }, { x: 12, z: 0 }, true)).toBe(true);
    const moved = settle(g, e);
    expect(moved).toBeGreaterThan(1);
    expect(Math.abs(e.body.z - BZ)).toBeLessThan(0.05);
  });

  it('a kicked block keeps the old knock, far smaller than a thrown one', () => {
    const g = rig(world());
    const e = projection(g);
    expect(fly(g, { x: BX - 2.5, z: BZ }, { x: 12, z: 0 }, false)).toBe(true);
    const kicked = settle(g, e);
    expect(kicked).toBeLessThan(0.5);

    const g2 = rig(world());
    const e2 = projection(g2);
    expect(fly(g2, { x: BX - 2.5, z: BZ }, { x: 12, z: 0 }, true)).toBe(true);
    expect(settle(g2, e2)).toBeGreaterThan(3 * kicked);
  });

  it('a miss moves nothing', () => {
    const g = rig(world());
    const e = projection(g);
    const missZ = BZ + DOUBT.size[0] + 0.5; // a cube flying past the projection's side, clear of its box
    expect(fly(g, { x: BX - 2.5, z: missZ }, { x: 12, z: 0 }, true)).toBe(false);
    expect(e.hp).toBe(HP);
    expect(settle(g, e)).toBeCloseTo(0, 9);
    expect(e.body.z).toBeCloseTo(BZ, 9);
  });

  it('a wall stops the knock: the projection never goes through it', () => {
    const w = world();
    // a brick wall on the far side, 0.18 of a block past the projection's edge: the knock would carry it through
    const wallX = 11;
    w.set(wallX, 0, 10, BRICK);
    w.set(wallX, 1, 10, BRICK);
    const g = rig(w);
    const e = projection(g);
    expect(fly(g, { x: BX - 2.5, z: BZ }, { x: 12, z: 0 }, true)).toBe(true);
    settle(g, e);
    expect(e.body.x + e.body.hw).toBeLessThanOrEqual(wallX + 1e-6);
    expect(e.body.x).toBeGreaterThan(BX - 0.5);
  });
});


function practiceRig(id?: string) {
  const w = world();
  const g = rig(Object.assign(w, { elemAt: () => 0 }));
  g.realm = 'dungeon';
  g.doors = { solidAt: () => false };
  g.hud.hurt = () => {};
  g.hands = { placed() {} };
  g.stats = new StatSheet();
  g.inventory = new Inventory(ITEM_BY_ID, [], g.stats, () => g.bus, () => g.makeApi());
  if (id) expect(g.inventory.gain(id)).not.toBeNull();
  const p = new Player(() => g.inventory.has('grounding') ? 0.5 : 1);
  p.spawnAt(BX - 0.45, 0, BZ);
  p.body.onGround = true;
  p.yaw = -Math.PI / 2;
  p.hp = 24;
  g.player = p;
  g.contacts = new ContactGate();
  g.time = 1;
  return { g, p, w };
}

describe('Grounding in the real Game contact and block launch paths', () => {
  function collide(held: boolean, standing = true, wall = false) {
    const { g, p, w } = practiceRig(held ? 'grounding' : undefined);
    const e = projection(g);
    e.contactDamage = 2;
    p.body.onGround = standing;
    if (wall) {
      w.set(11, 0, 10, STONE);
      w.set(11, 1, 10, STONE);
    }
    g.contact(e, p);
    const vx = p.body.vx;
    expect(p.hp).toBe(22);
    expect(e.hp).toBe(HP);
    return { vx, moved: e.body.x - BX, e };
  }

  it('halves grounded push without modifying either health, repels 2 blocks, and preserves airborne knockback', () => {
    const standing = collide(false);
    expect(Math.abs(standing.vx)).toBeGreaterThan(0);
    const rooted = collide(true);
    expect(rooted.vx).toBeCloseTo(standing.vx * 0.5);
    expect(rooted.moved).toBeGreaterThanOrEqual(2);
    const airNormal = collide(false, false);
    const airHeld = collide(true, false);
    expect(airNormal.vx).toBeCloseTo(airHeld.vx);
    expect(airHeld.moved).toBe(0);
    const blocked = collide(true, true, true);
    expect(blocked.moved).toBeGreaterThan(0);
    expect(blocked.e.body.x + blocked.e.body.hw).toBeLessThan(11.001);
  });

  function launch(held: boolean, kick: boolean) {
    const { g, p } = practiceRig(held ? 'grounding' : undefined);
    const d = g.debris;
    let c = 0;
    if (kick) {
      for (let i = 0; i < g.stats.get('carry'); i++) p.gain(STONE);
      c = d.spawn(STONE, p.body.x + 0.65, 0.60, BZ);
      d.cooldown[c] = 0;
      g.touchDebris();
    } else {
      p.gain(STONE);
      g.throwTop();
    }
    const active: Uint8Array = kick ? d.kicked : d.thrown;
    expect(active[c]).toBe(1);
    const x = d.pos[c * 3], speed = d.vel[c * 3];
    for (let i = 0; active[c] && i < 360; i++) d.update(1 / 120);
    expect(active[c]).toBe(0);
    return { speed, range: d.pos[c * 3] - x };
  }

  it.each([[true, 2], [false, 1.5]])('changes actual impulse and traveled range, kick=%s', (kick, factor) => {
    const control = launch(false, kick);
    const rooted = launch(true, kick);
    expect(rooted.speed).toBeCloseTo(control.speed * factor);
    expect(rooted.range).toBeGreaterThan(control.range * 1.2);
  });

  it('leaves normal movement, jumping, dash and self-generated lift unchanged', () => {
    const base = practiceRig(), rooted = practiceRig('grounding');
    const dry: PlayerMedium = { feet: null, head: null };
    expect(rooted.g.inventory.gain('grounding')).toBeNull();
    for (const { p, w, g } of [base, rooted]) {
      p.push(1, 0.5, 0, 'self');
      expect(p.body.vx).toBe(1);
      expect(p.body.vy).toBe(0.5);
      const tick = (jump: boolean) => p.update(DT, {
        hit: (a: string) => jump && a === 'jump', held: () => false,
        move: { x: 0, y: 1 }, lookDX: 0, lookDY: 0, sensitivity: 1,
      } as unknown as Input, g.stats.all, w.solid, { jump: v => v, land() {}, bump: () => 0 }, dry);
      for (let i = 0; i < 20; i++) tick(false);
      expect(p.body.x).toBeGreaterThan(BX - 0.45);
      tick(true);
      expect(p.body.y).toBeGreaterThan(0);
      expect(p.startDash('forward', 1, dry)).toBe(true);
      for (let i = 0; i < 20; i++) tick(false);
    }
    expect(rooted.p.body).toEqual(base.p.body);
  });
});

describe('Slow Down through the live Game freeze path', () => {
  it('ignores a closer presence and freezes a dungeon creature only once a crystal has hit it', () => {
    const { g, p } = practiceRig('guarding-the-centre');
    p.spawnAt(BX - 3, 0, BZ);
    g.freezeCrystals = new FreezeCrystals();
    g.freezeCrystalView = new FreezeCrystalView(new THREE.Scene());
    const def = CREATURE_BY_ID.get('mossling')!;
    const creature: Enemy = g.enemies.spawn(def, 8, 0, BX, 0, BZ, 20, 1, 0, new Set());
    creature.faction = 'neutral';
    creature.spawning = 0;
    creature.body.vx = 0.6;
    const gardener: Enemy = g.enemies.spawn(PRESENCE_BY_ID.get('gardener')!, 9, -1, BX - 1.5, 0, BZ, 20, 0, 0, new Set());
    gardener.spawning = 0;
    g.updateFreezeCrystals(3);
    expect(g.freezeCrystals.flight?.target).toBe(creature.id);
    expect(creature.frozen).toBe(0);
    expect(creature.body.vx).toBe(0.6);
    for (let i = 0; i < 35 && creature.frozen === 0; i++) g.updateFreezeCrystals(DT);
    expect(creature.frozen).toBe(3);
    expect(creature.body.vx).toBe(0);
    expect(gardener.frozen).toBe(0);
    expect(p.ice.left).toBe(0);
    expect(g.inventory.gain('guarding-the-centre')).toBeNull();
  });
});
