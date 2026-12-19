import { beforeAll, describe, expect, it, vi } from 'vitest';
import { CardinalJourney, HORIZON_CUE_RADIUS } from '../src/audio/cardinal-journey';
import type { Game } from '../src/game/game';
import { RunRandom } from '../src/core/rng';
import { compassBearing, prescienceFrame } from '../src/game/prescience-compass';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { OUTER_LANDMARK_KEYS } from '../src/world/outer-landmark';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';

const cx = WORLD_SIZE.sx >> 1, cz = WORLD_SIZE.sz >> 1;
const tree = { x: cx + 0.5, z: cz + 0.5 };
function terrain(seed: number, version: number) {
  const run = new RunRandom(seed, version);
  return new Mountains(run.fork('mountains'), cx, cz, SURFACE_Y, WORLD_SIZE, outerLandmarkFactoryForRun(run), version);
}

describe('Prescience exterior bearing', () => {
  it('rotates with physical player yaw rather than map north', () => {
    const east = { x: tree.x + 100, z: tree.z };
    const north = { x: tree.x, z: tree.z - 100 };
    expect(compassBearing(tree, east, 0, 0)).toBe(90);
    expect(compassBearing(tree, east, -Math.PI / 2, 0)).toBe(0);
    expect(compassBearing(tree, north, -Math.PI / 2, 0)).toBe(270);
    expect(compassBearing(tree, { x: tree.x, z: tree.z + 100 }, -Math.PI, 0)).toBe(0);
  });

  for (const [seed, version] of [[42, 57], [156, 57], [42, 52]]) {
    it(`tracks all exact entrance bearings in seed ${seed}, gen ${version}`, () => {
      const t = terrain(seed, version), plans = t.biomes.outerLandmarks!;
      for (const region of OUTER_LANDMARK_KEYS) {
        const { x, z } = plans[region]!.entrance;
        const origin = { x: x + 120.5, z: z - 74.5 };
        const frame = prescienceFrame(origin, 0, tree, plans, region);
        expect(Object.keys(frame.markers).sort()).toEqual([...OUTER_LANDMARK_KEYS].sort());
        expect(frame.local).toBe(region);
        expect(frame.markers[region]).toBe(238); // 120 blocks left, 75 behind, not a cardinal shortcut
        const returned = prescienceFrame({ x: x + 0.5, z: z + 0.5 }, 0, tree, plans, region);
        expect(returned.local).toBe(region);
        expect(returned.markers[region]).toBeNull();
        expect(returned.tree).not.toBeNull();
      }
    });
  }

  it('follows saved world east/west semantics and a displaced approach instead of projecting onto its cardinal axis', () => {
    const current = terrain(42, 57).biomes.outerLandmarks!;
    const legacy = terrain(42, 52).biomes.outerLandmarks!;
    expect(current.port!.entrance.x).toBeLessThan(cx);
    expect(legacy.port!.entrance.x).toBeGreaterThan(cx);
    expect(current.mountain!.entrance.x).toBeGreaterThan(cx);
    expect(legacy.mountain!.entrance.x).toBeLessThan(cx);
    const approach = { x: current.mountain!.entrance.x - 420.5, z: tree.z };
    const f = prescienceFrame(approach, -Math.PI / 2, tree, current, 'mountain');
    expect(f.local).toBe('mountain');
    expect(f.markers.mountain).toBeGreaterThan(20);
    expect(f.markers.mountain).toBeLessThan(32);
    expect(f.tree).toBe(180);
  });

  it('keeps global markers on the plain without naming a local destination, even beside the tree', () => {
    const plans = terrain(42, 57).biomes.outerLandmarks;
    const frame = prescienceFrame(tree, 0, tree, plans, null);
    expect(Object.keys(frame.markers)).toHaveLength(4);
    expect(frame.local).toBeNull();
    expect(frame.tree).toBeNull();
  });

  it('does not invent entrances for old worlds; the tree return still works', () => {
    const plans = terrain(42, 51).biomes.outerLandmarks;
    expect(prescienceFrame({ x: tree.x - 100, z: tree.z }, 0, tree, plans, 'port'))
      .toEqual({ markers: {}, local: null, tree: 90 });
  });
});

describe('exterior Prescience HUD', () => {
  let gamePrototype: Game;
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    try {
      gamePrototype = (await import('../src/game/game')).Game.prototype;
    } finally {
      vi.unstubAllGlobals();
    }
  }, 240_000);

  function surface() {
    const t = terrain(42, 57);
    const dw = { terrain: t };
    const body = { x: t.cx, y: SURFACE_Y + 1, z: t.cz };
    const player = { body, yaw: 0, dead: false };
    const stats = { get: () => 1 };
    const game = Object.assign(Object.create(gamePrototype), {
      dw, world: dw, player, stats, realm: 'dungeon', tree: { storyAt: () => 0, hallSection: () => ({ r: 34 }) },
    }) as Game;
    return { game, player, stats, at: (radius: number, heading = 0) => {
      body.x = t.cx + radius * Math.cos(heading);
      body.z = t.cz + radius * Math.sin(heading);
      body.y = t.groundAt(Math.floor(body.x), Math.floor(body.z)) + 1;
    } };
  }

  it('appears at the same radius as the track and hides on return while the track continues', () => {
    const { game, at } = surface();
    const journey = new CardinalJourney();
    const { x, z } = game.player.body;
    let ms = 0;
    for (let r = 0; r <= HORIZON_CUE_RADIUS; r++) {
      at(r);
      const event = journey.sample(x + r, z, x, z, true, ms += 16);
      expect(!!game.prescienceCompass()).toBe(r === HORIZON_CUE_RADIUS);
      expect(event).toBe(r === HORIZON_CUE_RADIUS ? 'start' : null);
      if (event === 'start') journey.acceptStart();
    }
    at(HORIZON_CUE_RADIUS - 1);
    expect(game.prescienceCompass()).toBeNull();
    expect(journey.sample(x + HORIZON_CUE_RADIUS - 1, z, x, z, true, ms + 16)).toBeNull();
  });

  it('uses distance rather than an audio start, facing or single direction, and still requires the practice', () => {
    const { game, player, stats, at } = surface();
    at(HORIZON_CUE_RADIUS + 1, Math.PI / 3);
    expect(game.prescienceCompass()).not.toBeNull();
    player.yaw = Math.PI;
    expect(game.prescienceCompass()).not.toBeNull();
    stats.get = () => 0;
    expect(game.prescienceCompass()).toBeNull();
  });
});
