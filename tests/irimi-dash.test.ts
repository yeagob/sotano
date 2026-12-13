import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Player, type PlayerHooks, type PlayerMedium } from '../src/entities/player';
import { computeStats, type Stats } from '../src/core/stats';
import { hitsToBreak } from '../src/core/damage';
import { AIR, MAT, MATERIALS, mat } from '../src/content/materials';
import { ITEMS } from '../src/content/items';
import { createBus } from '../src/game/events';
import { dashCells, dashTouches, DASH_DAMAGE, DASH_MINING, DASH_TIME } from '../src/entities/dash';
import type { DashDir } from '../src/input/gestures';
import type { Input } from '../src/input/input';
import { RunRandom } from '../src/core/rng';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { DEPTH, Mountains } from '../src/world/mountains';
import { VoxelWorld } from '../src/world/world';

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
}, 240000);

const DT = 1 / 60;
const dry: PlayerMedium = { feet: null, head: null };
const key = (x: number, y: number, z: number) => `${x},${y},${z}`;

function blocks(o: { breakable?: [number, number, number][]; hard?: [number, number, number][] }) {
  const soft = new Set((o.breakable ?? []).map(c => key(...c)));
  const hard = new Set((o.hard ?? []).map(c => key(...c)));
  const broken: string[] = [];
  const asked: [number, number, number][] = [];
  const solid = (x: number, y: number, z: number) => y < 0 || soft.has(key(x, y, z)) || hard.has(key(x, y, z));
  const dashBreak = (x: number, y: number, z: number) => {
    asked.push([x, y, z]);
    if (!soft.has(key(x, y, z))) return false;
    soft.delete(key(x, y, z));
    broken.push(key(x, y, z));
    return true;
  };
  return { solid, dashBreak, broken, asked };
}

function rig(w: ReturnType<typeof blocks>) {
  const p = new Player();
  const stats: Stats = computeStats([{ stat: 'dash', layer: 'add', value: 1, source: 'test' }]);
  const hooks: PlayerHooks = { jump: v => v, land: () => {}, bump: v => v, dashBreak: w.dashBreak };
  let pending: DashDir | null = null;
  const input = {
    hit: (a: string) => a === 'dash' && pending !== null,
    get dashDir() { return pending; },
    held: () => false,
    move: { x: 0, y: 0 },
    lookDX: 0, lookDY: 0, sensitivity: 0.0022,
  } as unknown as Input;
  const step = (dt = DT, dir: DashDir | null = null) => {
    pending = dir;
    p.update(dt, input, stats, w.solid, hooks, dry);
    pending = null;
  };
  const run = (seconds: number) => { for (let t = 0; t < seconds - 1e-9; t += DT) step(); };
  return { p, step, run };
}

describe('Irimi is a tier 4 practice', () => {
  it('has quality 4 and keeps the dash stat', () => {
    const irimi = ITEMS.find(i => i.id === 'irimi')!;
    expect(irimi.quality).toBe(4);
    expect(irimi.stats).toMatchObject([{ stat: 'dash', layer: 'add', value: 1 }]);
  });
});

describe('the dash breaks the blocks in its way', () => {
  it('a wall of soft blocks breaks and the dash covers its full 4.5 blocks', () => {
    const w = blocks({ breakable: [[4, 0, 0], [4, 1, 0], [5, 0, 0], [5, 1, 0]] });
    const r = rig(w);
    r.p.spawnAt(1.5, 0, 0.5); r.p.yaw = -Math.PI / 2;
    r.run(0.2);
    const x0 = r.p.body.x;
    r.step(DT, 'forward');
    r.run(0.3);
    expect(w.broken.sort()).toEqual(['4,0,0', '4,1,0', '5,0,0', '5,1,0']);
    expect(r.p.body.x - x0).toBeCloseTo(4.5, 1);
  });

  it('a block it cannot break stops it, and nothing behind that block breaks', () => {
    const w = blocks({ hard: [[4, 0, 0], [4, 1, 0]], breakable: [[5, 0, 0], [5, 1, 0]] });
    const r = rig(w);
    r.p.spawnAt(1.5, 0, 0.5); r.p.yaw = -Math.PI / 2;
    r.run(0.2);
    r.step(DT, 'forward');
    r.run(0.3);
    expect(w.broken).toEqual([]);
    expect(r.p.body.x + r.p.body.hw).toBeLessThanOrEqual(4 + 1e-6);
  });

  it('a dash looking down never digs below the feet it started from', () => {
    const w = blocks({});
    const r = rig(w);
    r.p.spawnAt(1.5, 0, 0.5); r.p.yaw = -Math.PI / 2; r.p.pitch = -0.6;
    r.run(0.2);
    r.step(DT, 'forward');
    r.run(0.3);
    expect(w.asked.every(([, y]) => y >= 0)).toBe(true);
    expect(r.p.body.y).toBeGreaterThanOrEqual(0);
  });

  it('the cells of a body start at the floor it is given', () => {
    expect(dashCells({ x: 0.5, y: 0, z: 0.5, hw: 0.3, h: 1.8 })).toEqual([[0, 0, 0], [0, 1, 0]]);
    expect(dashCells({ x: 0.5, y: -0.5, z: 0.5, hw: 0.3, h: 1.8 }, 0)).toEqual([[0, 0, 0], [0, 1, 0]]);
  });

  it('it breaks up to deepstone in one dash, and never chips obsidian, frames or bedrock', () => {
    for (const k of ['dirt', 'stone', 'brick', 'ore', 'deepstone'] as const) expect(hitsToBreak(DASH_MINING, mat(MAT[k]))).toBe(1);
    for (const k of ['obsidian', 'frame', 'bedrock'] as const) expect(hitsToBreak(DASH_MINING, mat(MAT[k]))).toBeGreaterThan(1);
  });

  it('the game breaks a soft block through the block pipeline and leaves a hard one untouched', () => {
    const at: Record<string, number> = { '1,0,0': MAT.dirt, '2,0,0': MAT.obsidian, '3,0,0': MAT.frame, '4,0,0': MAT.bedrock };
    const damageBlock = vi.fn(() => true);
    const g: Rig = Object.assign(Object.create(Game.prototype), {
      world: { get: (x: number, y: number, z: number) => at[key(x, y, z)], hp: (x: number, y: number, z: number) => mat(at[key(x, y, z)]).hp, inside: () => true },
      solid: () => true,
      damageBlock,
    });
    expect(g.dashBreak(1, 0, 0)).toBe(true);
    expect(damageBlock).toHaveBeenCalledWith(1, 0, 0, DASH_MINING, 'melee', 'irimi');
    for (const x of [2, 3, 4]) expect(g.dashBreak(x, 0, 0)).toBe(false);
    expect(damageBlock).toHaveBeenCalledTimes(1);
  });
});

describe('the dash breaks exterior blocks too (a tree in the open)', () => {
  // A tree outside the block array: `inside` is false and the terrain says the block is breakable, as in the open world.
  function openGame(tree: Set<string>) {
    const broke: string[] = [];
    const world = {
      get: (x: number, y: number, z: number) => (tree.has(key(x, y, z)) ? MAT.log : AIR),
      solid: (x: number, y: number, z: number) => tree.has(key(x, y, z)),
      hp: () => mat(MAT.log).hp,
      inside: () => false,
      breakable: (_x: number, y: number) => y >= 0,
      damaged: new Map<number, number>(),
      damageKey: () => 0,
    };
    const g: Rig = Object.assign(Object.create(Game.prototype), {
      world, egoWorld: null, bus: createBus(),
      breakBlock(x: number, y: number, z: number) {
        broke.push(key(x, y, z));
        tree.delete(key(x, y, z));
        return true;
      },
    });
    return { g, broke };
  }

  it('a dash into a tree breaks its trunk through the block pipeline, as it breaks a block in a room', () => {
    const { g, broke } = openGame(new Set([key(4, 0, 0)]));
    expect(g.dashBreak(4, 0, 0)).toBe(true);
    expect(broke).toEqual(['4,0,0']);
    expect(g.dashBreak(4, 0, 0)).toBe(false);
  });

  it('an exterior block the world does not let break stays, and the dash stops at it', () => {
    const { g, broke } = openGame(new Set([key(4, 0, 0)]));
    g.world.breakable = () => false;
    expect(g.dashBreak(4, 0, 0)).toBe(false);
    expect(broke).toEqual([]);
  });

  it('a dash across open ground into a tree breaks its trunk and runs on through the gap', () => {
    const { g, broke } = openGame(new Set([key(4, 0, 0), key(4, 1, 0)]));
    const r = rig({
      solid: (x: number, y: number, z: number) => y < 0 || g.solid(x, y, z),
      dashBreak: (x: number, y: number, z: number) => g.dashBreak(x, y, z),
      broken: broke,
      asked: [] as [number, number, number][],
    });
    r.p.spawnAt(1.5, 0, 0.5); r.p.yaw = -Math.PI / 2;
    r.run(0.2);
    const x0 = r.p.body.x;
    r.step(DT, 'forward');
    r.run(0.3);
    expect(broke.sort()).toEqual(['4,0,0', '4,1,0']);
    expect(r.p.body.x - x0).toBeCloseTo(4.5, 1);
  });
});

describe('the dash against the real open world', () => {
  const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;
  const SOIL = SURFACE_Y - 2;
  const spot = (a: number, r: number): [number, number] => [Math.round(CX + Math.cos(a) * r), Math.round(CZ + Math.sin(a) * r)];
  /** The game's world as it is wired: a block array plus the real Mountains terrain, with the real breakable and set. */
  function openGame() {
    const world = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
    world.terrain = new Mountains(new RunRandom(0xBEEF).fork('mountains'), CX, CZ, SURFACE_Y, WORLD_SIZE);
    const broke: string[] = [];
    const g: Rig = Object.assign(Object.create(Game.prototype), {
      world, egoWorld: null, bus: createBus(),
      breakBlock(x: number, y: number, z: number) {
        broke.push(key(x, y, z));
        world.set(x, y, z, AIR);
        return true;
      },
    });
    return { g, world, broke };
  }

  it('a tree trunk on the open ground is outside the array and breaks', () => {
    const { g, world, broke } = openGame();
    const [x, z] = spot(1.0, 200);
    const y = SURFACE_Y + 1;
    world.set(x, y, z, MAT.log);
    expect(world.inside(x, y, z)).toBe(false);
    expect(world.breakable(x, y, z)).toBe(true);
    expect(g.dashBreak(x, y, z)).toBe(true);
    expect(broke).toEqual([key(x, y, z)]);
    expect(world.get(x, y, z)).toBe(AIR);
  });

  it('the surface soil breaks, and a hard block on the same spot does not', () => {
    const { g, world, broke } = openGame();
    const [x, z] = spot(1.0, 200);
    world.set(x, SOIL, z, MAT.dirt);
    expect(world.inside(x, SOIL, z)).toBe(false);
    expect(g.dashBreak(x, SOIL, z)).toBe(true);
    world.set(x, SOIL, z, MAT.obsidian);
    expect(g.dashBreak(x, SOIL, z)).toBe(false);
    expect(world.get(x, SOIL, z)).toBe(MAT.obsidian);
    expect(broke).toEqual([key(x, SOIL, z)]);
  });

  it('every breakable block type on the open ground breaks exactly when one dash breaks it outright', () => {
    const { g, world, broke } = openGame();
    const [x, z] = spot(1.0, 200);
    const breaks: Record<string, boolean> = {};
    for (const m of MATERIALS.filter(m => m.id !== AIR && isFinite(m.hp))) {
      world.set(x, SOIL, z, m.id);
      expect(world.get(x, SOIL, z), m.key).toBe(m.id);
      breaks[m.key] = g.dashBreak(x, SOIL, z);
      expect(breaks[m.key], m.key).toBe(hitsToBreak(DASH_MINING, m) === 1);
      world.set(x, SOIL, z, AIR);
    }
    const results = Object.values(breaks);
    expect(results).toContain(true);
    expect(results).toContain(false);
    expect(broke.length).toBe(results.filter(Boolean).length);
  });

  it('the dash digs no lower than the soil\'s bottom layer: the air under it stays', () => {
    const { g, world, broke } = openGame();
    const [x, z] = spot(1.0, 200);
    const floor = SURFACE_Y - DEPTH;
    expect(world.get(x, floor - 1, z)).toBe(AIR);
    expect(g.dashBreak(x, floor - 1, z)).toBe(false);
    expect(broke).toEqual([]);
  });
});

describe('the dash in the Ego cave', () => {
  /** The cave's own blocks, as `damageEgoBlock` reads them: the cave world's get, hp, breakable and damage map. */
  function caveGame(cells: Map<string, number>, phase: string) {
    const broke: string[] = [];
    const cave = {
      get: (x: number, y: number, z: number) => cells.get(key(x, y, z)) ?? AIR,
      solid: (x: number, y: number, z: number) => (cells.get(key(x, y, z)) ?? AIR) !== AIR,
      hp: (x: number, y: number, z: number) => mat(cells.get(key(x, y, z)) ?? AIR).hp,
      breakable: (x: number, y: number, z: number) => (cells.get(key(x, y, z)) ?? AIR) !== AIR,
      idx: (x: number, y: number, z: number) => key(x, y, z),
      damaged: new Map<string, number>(),
    };
    const g: Rig = Object.assign(Object.create(Game.prototype), {
      egoBlocks: { world: cave }, egoEncounter: { phase }, bus: createBus(),
      breakEgoBlock(x: number, y: number, z: number) {
        broke.push(key(x, y, z));
        cells.delete(key(x, y, z));
        return true;
      },
    });
    return { g, broke };
  }

  it('a dash breaks a cave block in the approach phase, through the cave damage pipeline', () => {
    const { g, broke } = caveGame(new Map([['1,0,0', MAT.dirt]]), 'approach');
    expect(g.egoDashBreak(1, 0, 0)).toBe(true);
    expect(broke).toEqual(['1,0,0']);
    expect(g.egoDashBreak(1, 0, 0)).toBe(false);
  });

  it('a hard cave block stays, and no cave block breaks outside the approach phase', () => {
    const hard = caveGame(new Map([['1,0,0', MAT.obsidian]]), 'approach');
    expect(hard.g.egoDashBreak(1, 0, 0)).toBe(false);
    expect(hard.broke).toEqual([]);
    const idle = caveGame(new Map([['1,0,0', MAT.dirt]]), 'settled');
    expect(idle.g.egoDashBreak(1, 0, 0)).toBe(false);
    expect(idle.broke).toEqual([]);
  });
});

describe('the dash hurts what it touches', () => {
  const enemy = (id: number, x: number, faction = 'projection') => ({
    id, alive: true, spawning: 0, faction, body: { x, y: 0, z: 0.5, hw: 0.4, h: 1.6 },
  });

  function strikeRig(list: unknown[]) {
    const player = new Player();
    player.body = { x: 5, y: 0, z: 0.5, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
    const damageActor = vi.fn(() => true);
    const g: Rig = Object.assign(Object.create(Game.prototype), {
      player, enemies: { list }, damageActor, particles: { burst: vi.fn() },
    });
    return { g, player, damageActor };
  }

  it('a projection on the path takes the dash damage once per dash; a far one and an ally do not', () => {
    const passed = enemy(1, 3), far = enemy(2, 12), ally = enemy(3, 4.5, 'self');
    const { g, player, damageActor } = strikeRig([passed, far, ally]);
    g.dashStrike({ x: 1, y: 0, z: 0.5 });
    expect(damageActor).toHaveBeenCalledTimes(1);
    expect(damageActor).toHaveBeenCalledWith(passed, DASH_DAMAGE, 'melee', 'irimi', player.id, expect.any(Number), expect.any(Number));
    g.dashStrike({ x: 1, y: 0, z: 0.5 });
    expect(damageActor).toHaveBeenCalledTimes(1);
    player.startDash('forward', 1, dry);
    g.dashStrike({ x: 1, y: 0, z: 0.5 });
    expect(damageActor).toHaveBeenCalledTimes(2);
  });

  it('touching is read along the whole path of the frame, not only where the body ends', () => {
    const body = { x: 5, y: 0, z: 0.5, hw: 0.3, h: 1.8 };
    expect(dashTouches({ x: 1, y: 0, z: 0.5 }, body, { x: 3, y: 0, z: 0.5, hw: 0.4, h: 1.6 })).toBe(true);
    expect(dashTouches({ x: 1, y: 0, z: 0.5 }, body, { x: 3, y: 0, z: 3, hw: 0.4, h: 1.6 })).toBe(false);
    expect(dashTouches({ x: 1, y: 0, z: 0.5 }, body, { x: 3, y: 4, z: 0.5, hw: 0.4, h: 1.6 })).toBe(false);
  });
});

describe('the dash frames make the player untouchable', () => {
  function hurtRig() {
    const player = new Player();
    player.body = { x: 5, y: 0, z: 0.5, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
    const bus = createBus();
    const emit = vi.spyOn(bus, 'emit');
    const g: Rig = Object.assign(Object.create(Game.prototype), {
      player, bus, contacts: { ready: () => true }, time: 0, blasts: { current: null },
    });
    return { g, player, emit };
  }

  it('no hit and no contact lands while the dash runs; a hit reaches the damage pipeline once it ends', () => {
    const { g, player, emit } = hurtRig();
    expect(player.startDash('forward', 1, dry)).toBe(true);
    expect(player.invulnT).toBeGreaterThanOrEqual(DASH_TIME - 1e-9);
    expect(g.damageActor(player, 8, 'contact', 'test', 99)).toBe(false);
    const attacker = { id: 99, def: 'test', alive: true, spawning: 0, contactDamage: 8 };
    g.contact(attacker, player);
    expect(emit).not.toHaveBeenCalled();

    player.invulnT = 0;
    g.bus.on('actorDamage', { priority: 150, source: 'test', fn: (e: { cancel(): void }) => e.cancel() });
    expect(g.damageActor(player, 8, 'contact', 'test', 99)).toBe(false);
    expect(emit).toHaveBeenCalledWith('actorDamage', expect.objectContaining({ target: player.id, amount: 8 }));
  });
});

