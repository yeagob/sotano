// Shootable lights (issue #1086): a tutorial projector's lamp opens its tutorial once; a torch or a wall lamp takes one
// step of brightness per hit, up for a positive intention and down for a negative one, clamped; a new run, a new floor and
// a load start every light at its base; the census keeps the brightness regenerated. Built on the real dressing of a closed
// room (as torch-support.test.ts) and the real wall panels (tablets.ts), with the canvas stubbed.

import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { GAME_CENSUS } from '../src/save/run-census';
import { LIGHT_BASE, LIGHT_MAX, LIGHT_MIN, LIGHT_STEP, shotPanelFace, shotProjector, stepLight } from '../src/render/light-steps';
import { RoomDressing } from '../src/render/room-dressing';
import { RoomLight } from '../src/render/room-light';
import type { DressingRoom, DressingWorld } from '../src/render/dressing-plan';
import { PROJECTOR_REACH, PanelImages, Tablets } from '../src/render/tablets';
import { SEED_DROP, SEED_OUT } from '../src/render/panel-holo';
import { panelMount } from '../src/render/panel-layout';
import { loadBook, panelAt, type RoomKey, type Side } from '../src/content/book';
import { Intents, intentFromStats, type IntentHooks } from '../src/combat/intents';
import { BASE_STATS } from '../src/core/stats';

// The wall lamps and the panels paint canvases: the node test environment has none (as torch-support.test.ts does).
function stubContext(): CanvasRenderingContext2D {
  const ctx: unknown = new Proxy(function stub() {}, {
    get: (_t, key) => (key === 'measureText' ? () => ({ width: 0 }) : ctx),
    apply: () => ctx,
    set: () => true,
  });
  return ctx as CanvasRenderingContext2D;
}
vi.stubGlobal('document', {
  createElement: () => ({ width: 0, height: 0, getContext: () => stubContext() }),
});

/** A closed box of blocks: a floor, a ceiling and four walls around the room's air. */
function closedRoom(): { room: DressingRoom; world: DressingWorld } {
  const room: DressingRoom = { id: 11, x0: 0, y0: 0, z0: 0, w: 13, d: 7, height: 8, open: new Uint8Array(13 * 7).fill(1) };
  const solid = new Set<string>();
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const air = (x: number, y: number, z: number) => x >= room.x0 && x < room.x0 + room.w && z >= room.z0 && z < room.z0 + room.d && y >= room.y0 && y < room.y0 + room.height;
  for (let x = room.x0 - 1; x <= room.x0 + room.w; x++) for (let z = room.z0 - 1; z <= room.z0 + room.d; z++) {
    for (let y = room.y0 - 1; y <= room.y0 + room.height; y++) if (!air(x, y, z)) solid.add(key(x, y, z));
  }
  return { room, world: { solid: (x, y, z) => solid.has(key(x, y, z)), elemAt: () => 0 } };
}

/** A dressed floor with the room light. `sources` are its torches' light sources, in the order the dressing made them. */
function dress(floor = 1) {
  const { room, world } = closedRoom();
  const scene = new THREE.Group();
  const light = new RoomLight(100);
  const addSource = vi.spyOn(light, 'addSource');
  const dressing = new RoomDressing(scene, light);
  dressing.addFloor(floor, [room], world);
  const sourcesOf = (from: number) => addSource.mock.results.slice(from).map(r => r.value as Src);
  const sources = sourcesOf(0);
  return { room, world, scene, light, dressing, sources, addSource, sourcesOf };
}
type Src = { x: number; y: number; z: number; energy: number };

/** The torch's energy in a still frame: `update(0)` keeps the flame's clock, so two reads differ only by the level. */
function energies(dressing: RoomDressing, sources: { energy: number }[]): number[] {
  dressing.update(0, () => false);
  return sources.map(s => s.energy);
}

describe('stepLight: one step per hit, clamped (issue #1086)', () => {
  it('a positive hit raises the level one step and a negative one lowers it', () => {
    expect(LIGHT_BASE).toBe(1);
    expect(stepLight(LIGHT_BASE, 'positive')).toBeCloseTo(1 + LIGHT_STEP, 10);
    expect(stepLight(LIGHT_BASE, 'negative')).toBeCloseTo(1 - LIGHT_STEP, 10);
  });

  it('clamps at the limits: a hit at a limit in its own direction does nothing more', () => {
    let up = LIGHT_BASE;
    for (let i = 0; i < 10; i++) up = stepLight(up, 'positive');
    expect(up).toBe(LIGHT_MAX);
    expect(stepLight(LIGHT_MAX, 'positive')).toBe(LIGHT_MAX);
    let down = LIGHT_BASE;
    for (let i = 0; i < 10; i++) down = stepLight(down, 'negative');
    expect(down).toBe(LIGHT_MIN);
    expect(stepLight(LIGHT_MIN, 'negative')).toBe(LIGHT_MIN);
  });

  it('stays on the step grid over many hits (no drift)', () => {
    let level = LIGHT_BASE;
    for (const p of ['positive', 'negative', 'negative', 'positive', 'positive'] as const) level = stepLight(level, p);
    expect(level).toBeCloseTo(1.25, 10);
  });
});

describe('a torch takes the hit and steps its light (room-dressing.ts shootLight)', () => {
  it('a positive hit brightens the nearest torch one step, a negative hit dims it, and both clamp at the limits', () => {
    const { dressing, sources } = dress();
    const [lamp] = sources;
    const base = energies(dressing, sources);
    const at = [lamp!.x, lamp!.y, lamp!.z] as const;
    expect(dressing.shootLight(...at, 0.12, 'positive')).toBe(true);
    const up = energies(dressing, sources);
    expect(up[0]! / base[0]!).toBeCloseTo(1 + LIGHT_STEP, 5);
    expect(up[1]).toBeCloseTo(base[1]!, 10); // another torch is not touched

    for (let i = 0; i < 10; i++) dressing.shootLight(...at, 0.12, 'positive');
    const max = energies(dressing, sources);
    expect(max[0]! / base[0]!).toBeCloseTo(LIGHT_MAX, 5);
    dressing.shootLight(...at, 0.12, 'positive');
    expect(energies(dressing, sources)[0]).toBeCloseTo(max[0]!, 10);

    for (let i = 0; i < 20; i++) dressing.shootLight(...at, 0.12, 'negative');
    const min = energies(dressing, sources);
    expect(min[0]! / base[0]!).toBeCloseTo(LIGHT_MIN, 5);
  });

  it('a negative hit lowers the light by one step', () => {
    const { dressing, sources } = dress();
    const base = energies(dressing, sources);
    const at = [sources[0]!.x, sources[0]!.y, sources[0]!.z] as const;
    dressing.shootLight(...at, 0.12, 'negative');
    expect(energies(dressing, sources)[0]! / base[0]!).toBeCloseTo(1 - LIGHT_STEP, 5);
  });

  it('a shot that reaches no light changes nothing and is not taken', () => {
    const { dressing, sources } = dress();
    const base = energies(dressing, sources);
    expect(dressing.shootLight(500, 500, 500, 0.12, 'positive')).toBe(false);
    expect(energies(dressing, sources)).toEqual(base);
  });

  it('a new floor, a new run or a load starts every light at its base', () => {
    const first = dress();
    const base = energies(first.dressing, first.sources);
    const at = [first.sources[0]!.x, first.sources[0]!.y, first.sources[0]!.z] as const;
    first.dressing.shootLight(...at, 0.12, 'positive');
    expect(energies(first.dressing, first.sources)[0]).toBeCloseTo(base[0]! * (1 + LIGHT_STEP), 5);

    // a new floor of the same rooms carves its dressing again: addFloor replaces it, and its torches start at the base
    const before = first.addSource.mock.results.length;
    first.dressing.addFloor(1, [first.room], first.world);
    const again = first.sourcesOf(before);
    expect(again.length).toBe(first.sources.length);
    expect(energies(first.dressing, again)).toEqual(base);

    // a new run builds a new dressing on a new room light: the base again
    const run = dress();
    expect(energies(run.dressing, run.sources)).toEqual(base);
  });
});

describe('a tutorial projector opens its tutorial once (tablets.ts lampAt, light-steps.ts shotProjector)', () => {
  const room = 'roots-hall' as RoomKey;
  const side: Side = 'north';

  class Ready extends PanelImages {
    settled(): boolean { return true; }
    preload(): Promise<void> { return Promise.resolve(); }
  }

  it('a shot at a shown panel\'s lamp reaches it; before it is shown, or while a painting hangs there, nothing is', async () => {
    const tablets = new Tablets(new THREE.Group(), new Ready());
    tablets.mountRoom(room, 0, 0, 0, 'teaching');
    const m = panelMount(room, side, 0, 0, 0, 'teaching');
    // the seed of light under the sheet, out from the wall (panel-holo.ts holoEmitter)
    const seed = [m.x + SEED_OUT * Math.sin(m.rotY), m.y - m.h / 2 - SEED_DROP, m.z + SEED_OUT * Math.cos(m.rotY)] as const;
    expect(tablets.lampAt(...seed, 0.12)).toBeNull();
    await tablets.show(room, side, panelAt(loadBook('en'), 1, room, side, 'teaching'), 1);
    expect(tablets.lampAt(...seed, 0.12)).toBeNull();
    await tablets.show(room, side, panelAt(loadBook('en'), 2, room, side, 'teaching'), 2);
    expect(tablets.lampAt(...seed, 0.12)).not.toBeNull();
    expect(tablets.lampAt(seed[0] + 5, seed[1], seed[2], 0.12)).toBeNull();
    expect(tablets.lampAt(seed[0] + PROJECTOR_REACH + 0.2, seed[1], seed[2], 0.12)).toBeNull();
  });

  it('the first shot opens the tutorial; a shot while one is open does nothing more', () => {
    const canvas = { id: 'panel' } as unknown as HTMLCanvasElement;
    const opened: HTMLCanvasElement[] = [];
    const show = (c: HTMLCanvasElement) => { opened.push(c); };
    expect(shotProjector(canvas, false, show)).toBe(true);
    expect(opened).toEqual([canvas]);
    // the tutorial is now open: the next shot ends at the projector but opens nothing new
    expect(shotProjector(canvas, true, show)).toBe(true);
    expect(opened).toHaveLength(1);
  });

  it('a positive intention on a panel face opens its tutorial; a negative one only darkens the sheet and opens nothing', () => {
    const canvas = { id: 'face' } as unknown as HTMLCanvasElement;
    const opened: HTMLCanvasElement[] = [];
    const show = (c: HTMLCanvasElement) => { opened.push(c); };
    expect(shotPanelFace(canvas, 'negative', show)).toBe(true);
    expect(opened).toEqual([]);
    expect(shotPanelFace(canvas, 'positive', show)).toBe(true);
    expect(opened).toEqual([canvas]);
  });

  it('a negative intention on a projector lamp opens its tutorial once', () => {
    const canvas = { id: 'lamp' } as unknown as HTMLCanvasElement;
    const opened: HTMLCanvasElement[] = [];
    const show = (c: HTMLCanvasElement) => { opened.push(c); };
    expect(shotProjector(canvas, false, show)).toBe(true);
    expect(shotProjector(canvas, true, show)).toBe(true);
    expect(opened).toEqual([canvas]);
  });

  it('an intention that hits a projector is taken there: it does not reach the enemies or the walls', () => {
    const calls: string[] = [];
    const hooks: IntentHooks = {
      solid: () => false,
      hitBlock: () => { calls.push('block'); return false; },
      tier: () => 0,
      debrisAt: () => -1,
      hitDebris: () => {},
      enemyAt: () => { calls.push('enemy'); return -1; },
      hitEnemy: () => {},
      splash: () => {},
      shootLight: () => { calls.push('light'); return true; },
      hit: () => {},
      nearestBlock: () => null,
      nearestEnemy: () => null,
    };
    const intents = new Intents(new THREE.Scene(), hooks);
    intents.fire(intentFromStats(BASE_STATS, 'negative'), new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());
    intents.update(0.05);
    expect(calls).toEqual(['light']);
  });
});

describe('the census keeps the brightness regenerated (run-census.ts)', () => {
  it('the dressing, which holds every torch and its brightness, is regenerated and says so', () => {
    expect(GAME_CENSUS.dressing?.cls).toBe('regenerated');
    expect(GAME_CENSUS.dressing?.why).toContain('base');
  });
});
