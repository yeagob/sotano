// Loose cubes under the two polarities (issue #479). A negative intention shatters a loose block, as before. A
// positive one never breaks it: it places the cube back into its cell when a face neighbour of that cell is solid
// and the cell is free, and otherwise pushes it with physics. A bomb is only pushed, whatever the polarity. The real
// Game.hitCube runs on a stand-in (Object.create(Game.prototype)) that holds only what it reads; the loose cubes are
// the real DebrisSystem. The world is a small in-memory stand-in whose ground (every cell below y 0) is stone.

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { BlastQueue } from '../src/combat/blasts';
import type { Polarity } from '../src/combat/polarity';
import { TouchRouter } from '../src/combat/touch-router';
import { seedFx } from '../src/core/fx';
import { AIR, MAT } from '../src/content/materials';
import { EL_FIRE, EL_LAVA, EL_WATER, SOURCE, elemByte } from '../src/content/elements';
import { createBus } from '../src/game/events';
import { sfx } from '../src/audio/sfx';
import { Pickups } from '../src/entities/pickups';
import { Beam, GreatCut } from '../src/combat/weapons';
import { intentFromStats } from '../src/combat/intents';
import { BASE_STATS } from '../src/core/stats';

// every cue is a spy, so a test can read which sound a path played (the spies are cleared before each test)
vi.mock('../src/audio/sfx', () => {
  const cues = new Map<string, ReturnType<typeof vi.fn>>();
  const spied = new Proxy({}, { get: (_t, k) => { const name = String(k); if (!cues.has(name)) cues.set(name, vi.fn()); return cues.get(name); } });
  return { sfx: spied, sfx2: spied, sfx3: spied, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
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

const STONE = MAT.stone, BRICK = MAT.brick, BOMB = MAT.bomb;

/** A world of blocks the test places; every cell below y 0 is stone. */
function world() {
  const cells = new Map<string, number>();
  const elems = new Map<string, number>();
  return {
    inside: () => true,
    get: (x: number, y: number, z: number) => (y < 0 ? STONE : cells.get(`${x},${y},${z}`) ?? AIR),
    set: (x: number, y: number, z: number, m: number) => { cells.set(`${x},${y},${z}`, m); },
    solid: (x: number, y: number, z: number) => (y < 0 ? true : (cells.get(`${x},${y},${z}`) ?? AIR) !== AIR),
    elemAt: (x: number, y: number, z: number) => elems.get(`${x},${y},${z}`) ?? 0,
    setElem: (x: number, y: number, z: number, b: number) => { elems.set(`${x},${y},${z}`, b); },
  };
}

/** A game stand-in with no body near the test cells (the player stands at (50, 1, 50)). */
function rig(polarity: Polarity) {
  const w = world();
  const player = { id: 0, hp: 8, body: { x: 50.5, y: 1, z: 50.5, hw: 0.3, h: 1.8 }, forward: new THREE.Vector3(0, 0, -1) };
  const g: Rig = Object.assign(Object.create(Game.prototype), {
    world: w,
    bus: createBus(),
    polarity,
    router: new TouchRouter(),
    player,
    hud: { shake() {}, toast() {}, presenceCard() {} },
    stats: { get: () => 0 },
    particles: { burst() {}, hearts() {} },
    elements: { wakeAround() {} },
    chunks: { remeshNow() {} },
    actors: { all: () => [] },
    enemies: { list: [] },
    pickups: new Pickups(new THREE.Group()),
    doors: { solidAt: () => false, inDoorway: () => false, list: [] },
    bombCause: new Map(), bombBlast: new Map(),
    blasts: new BlastQueue(),
    breakFx: 0,
    breakSfx: 0,
    realm: 'sky',
  });
  g.debris = g.newDebris();
  return { g, w, player };
}

/** Two seconds of loose-cube time at the usual frame step. */
const runFor = (g: Rig, seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) g.debris.update(1 / 60); };

describe('loose cubes under positive and negative intentions (issue #479)', () => {
  beforeEach(() => { seedFx(7); vi.clearAllMocks(); });

  it('a positive hit pushes a loose cube in the air and keeps it alive', () => {
    const { g, w } = rig('positive');
    const set = vi.spyOn(w, 'set');
    const c = g.debris.spawn(STONE, 5.5, 3.5, 5.5);
    g.hitCube(c, 4, 1, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(true);
    expect(g.debris.vel[c * 3]).toBeCloseTo(4, 5);
    runFor(g, 0.3);
    expect(g.debris.isAlive(c)).toBe(true);
    expect(g.debris.pos[c * 3]).toBeGreaterThan(5.5);
    expect(set).not.toHaveBeenCalled();
  });

  it('a positive hit next to a wall places the cube back into its cell, as scenery', () => {
    const { g, w } = rig('positive');
    w.set(6, 1, 5, BRICK); // the wall, on the +x face of the cube's cell (5, 1, 5)
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(c, 4, 1, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(false);
    expect(g.debris.count).toBe(0);
    expect(w.get(5, 1, 5)).toBe(STONE);
  });

  it('a positive hit on a cube resting on the floor places it in its cell', () => {
    const { g, w } = rig('positive');
    const c = g.debris.spawn(STONE, 5.5, 0.36, 5.5); // in cell (5, 0, 5), on the stone ground below
    g.hitCube(c, 0, 1, 3, 'positive');
    expect(g.debris.isAlive(c)).toBe(false);
    expect(w.get(5, 0, 5)).toBe(STONE);
  });

  it('places and discharges a fully charged cube on the fifth positive hit, including mixed polarity', () => {
    const { g, w } = rig('positive');
    g.inventory = { has: (id: string) => id === 'rapport' };
    g.bus.on('looseCubeHit', { source: 'rapport', priority: 0, fn: (e: any) => { e.chargeInstead = true; } });
    w.set(6, 1, 5, BRICK);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    for (let n = 0; n < 4; n++) {
      g.hitCube(c, 4, 0, 0, n % 2 === 0 ? 'positive' : 'negative');
      expect(g.debris.rapportLevel(c)).toBe(n + 1);
      expect(w.get(5, 1, 5)).toBe(AIR);
    }
    g.hitCube(c, 4, 0, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(false);
    expect(g.debris.rapportLevel(c)).toBe(0);
    expect(w.get(5, 1, 5)).toBe(STONE);
    expect(g.blasts.pending).toBe(0);
  });

  it('discharges without placing when the fifth hit meets an occupied cell and can be charged again', () => {
    const { g, w } = rig('positive');
    g.inventory = { has: (id: string) => id === 'rapport' };
    g.bus.on('looseCubeHit', { source: 'rapport', priority: 0, fn: (e: any) => { e.chargeInstead = true; } });
    w.set(5, 0, 5, BRICK);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.debris.spawn(STONE, 5.3, 1.6, 5.3);
    for (let n = 0; n < 5; n++) g.hitCube(c, 4, 0, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(true);
    expect(g.debris.rapportLevel(c)).toBe(0);
    expect(w.get(5, 1, 5)).toBe(AIR);
    expect(g.debris.vel[c * 3]).toBeCloseTo(4);
    g.hitCube(c, 4, 0, 0, 'negative');
    expect(g.debris.rapportLevel(c)).toBe(1);
  });

  it('a positive hit pushes instead of placing when the cell is occupied by another loose cube', () => {
    const { g, w } = rig('positive');
    w.set(5, 0, 5, BRICK); // the floor of cell (5, 1, 5)
    const a = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.debris.spawn(STONE, 5.3, 1.6, 5.3); // its centre is in the same cell
    g.hitCube(a, 4, 0, 0, 'positive');
    expect(g.debris.isAlive(a)).toBe(true);
    expect(g.debris.vel[a * 3]).toBeCloseTo(4, 5);
    expect(w.get(5, 1, 5)).toBe(AIR);
  });

  it('a positive hit pushes instead of placing when the player stands in the cell', () => {
    const { g, w, player } = rig('positive');
    w.set(6, 1, 5, BRICK);
    player.body.x = 5.5; player.body.y = 1; player.body.z = 5.5;
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(c, 4, 0, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(true);
    expect(w.get(5, 1, 5)).toBe(AIR);
  });

  it('a negative hit still shatters a loose cube, next to a wall or not', () => {
    const { g, w } = rig('negative');
    w.set(6, 1, 5, BRICK);
    const set = vi.spyOn(w, 'set');
    const next = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(next, 4, 0, 0, 'negative');
    expect(g.debris.isAlive(next)).toBe(false);
    const alone = g.debris.spawn(STONE, 20.5, 3.5, 20.5);
    g.hitCube(alone, 4, 0, 0, 'negative');
    expect(g.debris.isAlive(alone)).toBe(false);
    expect(set).not.toHaveBeenCalled();
  });

  it('a bomb is only pushed, by either polarity: never placed, never broken', () => {
    for (const polarity of ['positive', 'negative'] as const) {
      const { g, w } = rig(polarity);
      w.set(6, 1, 5, BRICK); // a wall beside the bomb's cell: it would be placed if it were a loose cube
      const set = vi.spyOn(w, 'set');
      const b = g.debris.spawn(BOMB, 5.5, 1.5, 5.5);
      g.debris.fuse[b] = 1.8;
      g.hitCube(b, 4, 0, 0, polarity);
      expect(g.debris.isAlive(b), polarity).toBe(true);
      expect(g.debris.fuse[b], polarity).toBeGreaterThan(1.7);
      expect(g.debris.vel[b * 3], polarity).toBeCloseTo(4, 5);
      expect(set, polarity).not.toHaveBeenCalled();
    }
  });

  it('a positive hit pushes instead of placing when the cell is a doorway', () => {
    const { g, w } = rig('positive');
    g.realm = 'dungeon'; // doorways exist in the dungeon only: Game.below (realm === 'dungeon') gates the doorway test
    g.doors.inDoorway = () => true; // this test only
    w.set(6, 1, 5, BRICK);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(c, 4, 0, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(true);
    expect(g.debris.vel[c * 3]).toBeCloseTo(4, 5);
    expect(w.get(5, 1, 5)).toBe(AIR);
  });

  it('a positive hit pushes instead of placing when an actor other than the player stands in the cell', () => {
    const { g, w } = rig('positive');
    g.actors.all = () => [{ alive: true, body: { x: 5.5, y: 1, z: 5.5, hw: 0.3, h: 1.8 } }]; // this test only
    w.set(6, 1, 5, BRICK);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(c, 4, 0, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(true);
    expect(g.debris.vel[c * 3]).toBeCloseTo(4, 5);
    expect(w.get(5, 1, 5)).toBe(AIR);
  });

  it('a positive hit pushes instead of placing when the cell holds water, lava or fire', () => {
    for (const kind of [EL_WATER, EL_LAVA, EL_FIRE]) {
      const { g, w } = rig('positive');
      w.setElem(5, 1, 5, elemByte(kind, SOURCE));
      w.set(6, 1, 5, BRICK); // the wall that would place the cube if the cell were free
      const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
      g.hitCube(c, 4, 0, 0, 'positive');
      expect(g.debris.isAlive(c), `element ${kind}`).toBe(true);
      expect(w.get(5, 1, 5), `element ${kind}`).toBe(AIR);
    }
  });

  it('a mend emits blockPlace and blockPlaced exactly once, in the placement order', () => {
    const { g, w } = rig('positive');
    w.set(6, 1, 5, BRICK);
    const order: string[] = [];
    const emit = vi.spyOn(g.bus, 'emit').mockImplementation((name: any, payload: any) => { order.push(name); return { ...payload, cancelled: false }; });
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(c, 4, 1, 0, 'positive');
    expect(order).toEqual(['blockPlace', 'blockPlaced']);
    expect(emit.mock.calls[0][1]).toEqual({ x: 5, y: 1, z: 5, material: STONE });
    expect(emit.mock.calls[1][1]).toEqual({ afterPact: false });
    expect(w.get(5, 1, 5)).toBe(STONE);
  });

  it('a mend that a blockPlace hook cancels leaves the cube flying and the world unchanged', () => {
    const { g, w } = rig('positive');
    w.set(6, 1, 5, BRICK);
    const emit = vi.spyOn(g.bus, 'emit').mockImplementation((name: any, payload: any) => ({ ...payload, cancelled: name === 'blockPlace' }));
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(c, 4, 1, 0, 'positive');
    expect(emit.mock.calls.map(call => call[0])).toEqual(['blockPlace']);
    expect(g.debris.isAlive(c)).toBe(true);
    expect(w.get(5, 1, 5)).toBe(AIR);
  });

  it('a positive push plays the ground-bounce sound and not the place sound', () => {
    const { g, w } = rig('positive');
    w.set(5, 0, 5, BRICK);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    w.set(5, 1, 5, BRICK); // a solid block in the cell: the cell is taken, so the cube is pushed, not placed
    g.hitCube(c, 4, 1, 0, 'positive');
    expect(g.debris.isAlive(c)).toBe(true);
    expect(sfx.bounce).toHaveBeenCalledTimes(1);
    expect(sfx.place).not.toHaveBeenCalled();
  });

  it('a mend plays the place sound and not the bounce sound', () => {
    const { g, w } = rig('positive');
    w.set(6, 1, 5, BRICK);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(c, 4, 1, 0, 'positive');
    expect(sfx.place).toHaveBeenCalledTimes(1);
    expect(sfx.bounce).not.toHaveBeenCalled();
  });

  it('a mend in the sky realm writes the cell without the Placed marking', () => {
    const { g, w: world } = rig('positive');
    const w: any = world;
    w.set(6, 1, 5, BRICK);
    // the sky world marks a write Placed only while its `placing` flag is set (SKY.md §3.4): record the flag at each write
    const flags: boolean[] = [];
    const set = w.set;
    w.placing = false;
    w.set = (x: number, y: number, z: number, m: number) => { flags.push(w.placing); set(x, y, z, m); };
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.hitCube(c, 4, 1, 0, 'positive');
    expect(w.get(5, 1, 5)).toBe(STONE);
    expect(flags).toEqual([false]);
  });
});

describe('Remember Breathing and the loose cubes in its path (issue #641)', () => {
  beforeEach(() => { seedFx(7); vi.clearAllMocks(); });

  /**
   * A real Beam over the game's own weapon host (its touchCubes and clearCubes are the game's), held and released
   * from (5.5, 1.5, 1.5) toward +Z, through the cell (5, 1, 5) of the cube the test spawns. Only the host's reads of
   * the player, the shot and the blocks are stood in.
   */
  function breath(polarity: Polarity, weapon: 'beam' | 'greatcut' = 'beam') {
    const { g, w } = rig(polarity);
    const state = { casting: true };
    const shot = intentFromStats(BASE_STATS, polarity);
    const host = {
      ...g.makeWeaponHost(),
      casting: () => state.casting,
      eye: () => new THREE.Vector3(5.5, 1.5, 1.5),
      forward: () => new THREE.Vector3(0, 0, 1),
      stats: () => ({ ...BASE_STATS }),
      solid: (x: number, y: number, z: number) => w.solid(x, y, z),
      breakable: () => false,
      targets: () => [],
      shot: () => ({ ...shot, tags: new Set<string>() }),
      strike: (_w: unknown, damage: number, mining: number, reach: number) => ({ damage, mining, reach, tags: new Set<string>(), polarity }),
      hit: () => {},
      affirmBeam: () => false,
      clearProjectiles: () => {},
      swingHands: () => {},
      chargeHands: () => {},
    };
    const beam = weapon === 'beam' ? new Beam(new THREE.Scene(), host as any) : new GreatCut(new THREE.Scene(), host as any);
    const runBreath = () => {
      state.casting = true;
      for (let t = 0; t < 2 - 1e-9; t += 1 / 60) beam.update(1 / 60);
      state.casting = false;
      for (let t = 0; t < 2 - 1e-9; t += 1 / 60) beam.update(1 / 60);
    };
    return { g, w, runBreath };
  }

  it('a positive breath pushes a loose cube in its path and does not destroy it', () => {
    const { g, w, runBreath } = breath('positive');
    const set = vi.spyOn(w, 'set');
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    runBreath();
    expect(g.debris.isAlive(c)).toBe(true);
    expect(g.debris.vel[c * 3 + 2]).toBeGreaterThan(0); // pushed along the breath, toward +Z
    expect(set).not.toHaveBeenCalled();
  });

  it('a positive breath places a loose cube in its path back into its cell beside a wall', () => {
    const { g, w, runBreath } = breath('positive');
    w.set(6, 1, 5, BRICK); // the wall on the +x face of the cube's cell (5, 1, 5)
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    runBreath();
    expect(g.debris.isAlive(c)).toBe(false);
    expect(w.get(5, 1, 5)).toBe(STONE);
  });

  it('a positive breath pushes a bomb in its path and does not set it off', () => {
    const { g, runBreath } = breath('positive');
    const b = g.debris.spawn(BOMB, 5.5, 1.5, 5.5);
    g.debris.fuse[b] = 1.8;
    runBreath();
    expect(g.debris.isAlive(b)).toBe(true);
    expect(g.debris.fuse[b]).toBeGreaterThan(1.7);
    expect(g.debris.vel[b * 3 + 2]).toBeGreaterThan(0);
  });

  it.each(['positive', 'negative'] as const)('one entire %s breath adds one stage, not one per ray or tick', polarity => {
    const { g, runBreath } = breath(polarity);
    g.inventory = { has: (id: string) => id === 'rapport' };
    g.bus.on('looseCubeHit', { source: 'rapport', priority: 0, fn: (e: any) => { e.chargeInstead = true; } });
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    runBreath();
    expect(g.debris.carriedCharge(c)).toBe(polarity === 'positive' ? -1 : 1);
  });

  it.each(['positive', 'negative'] as const)('four distinct %s breaths charge once each; the fifth resolves once', polarity => {
    const { g, w, runBreath } = breath(polarity);
    g.inventory = { has: (id: string) => id === 'rapport' };
    g.bus.on('looseCubeHit', { source: 'rapport', priority: 0, fn: (e: any) => { e.chargeInstead = true; } });
    w.set(6, 1, 5, BRICK);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    for (let n = 1; n <= 4; n++) {
      runBreath();
      expect(g.debris.rapportLevel(c)).toBe(n);
      expect(g.debris.isAlive(c)).toBe(true);
    }
    runBreath();
    expect(g.debris.isAlive(c)).toBe(false);
    expect(g.debris.rapportLevel(c)).toBe(0);
    expect(w.get(5, 1, 5)).toBe(polarity === 'positive' ? STONE : AIR);
    expect(g.blasts.pending).toBe(0);
  });

  it('a fifth positive breath does not begin a new charge while a blocked placement stays in its path', () => {
    const { g, w, runBreath } = breath('positive');
    g.inventory = { has: (id: string) => id === 'rapport' };
    g.bus.on('looseCubeHit', { source: 'rapport', priority: 0, fn: (e: any) => { e.chargeInstead = true; } });
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    g.debris.setRapportCharge(c, 4);
    runBreath();
    expect(g.debris.isAlive(c)).toBe(true);
    expect(g.debris.rapportLevel(c)).toBe(0);
    expect(w.get(5, 1, 5)).toBe(AIR);
    runBreath();
    expect(g.debris.rapportLevel(c)).toBe(1);
  });

  it('a negative breath still destroys a loose cube in its path', () => {
    const { g, w, runBreath } = breath('negative');
    const set = vi.spyOn(w, 'set');
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    runBreath();
    expect(g.debris.isAlive(c)).toBe(false);
    expect(set).not.toHaveBeenCalled();
  });

  // One Clear Cut is the great cut: its sweep follows the stroke's polarity too (issue #641)
  it('a positive One Clear Cut pushes a loose cube in its sweep and does not destroy it', () => {
    const { g, w, runBreath } = breath('positive', 'greatcut');
    const set = vi.spyOn(w, 'set');
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    runBreath();
    expect(g.debris.isAlive(c)).toBe(true);
    expect(g.debris.vel[c * 3 + 2]).toBeGreaterThan(0); // pushed along the sweep, toward +Z
    expect(set).not.toHaveBeenCalled();
  });

  it('a positive One Clear Cut places a loose cube in its sweep back into its cell beside a wall', () => {
    const { g, w, runBreath } = breath('positive', 'greatcut');
    w.set(6, 1, 5, BRICK);
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    runBreath();
    expect(g.debris.isAlive(c)).toBe(false);
    expect(w.get(5, 1, 5)).toBe(STONE);
  });

  it('a negative One Clear Cut still destroys a loose cube in its sweep', () => {
    const { g, w, runBreath } = breath('negative', 'greatcut');
    const set = vi.spyOn(w, 'set');
    const c = g.debris.spawn(STONE, 5.5, 1.5, 5.5);
    runBreath();
    expect(g.debris.isAlive(c)).toBe(false);
    expect(set).not.toHaveBeenCalled();
  });
});
