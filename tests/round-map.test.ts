// The round map (docs/design/built/feel/HUD.md "The round map"): one round map per story of the giant tree and per
// floor of the sky (the deck and the five halls), none on Totality's platforms, and the floors' grid map everywhere
// else. The model and its pixels are pure (src/game/round-map.ts); which map shows is `Game.roundMap`.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PALETTE } from '../src/content/palette';
import { Rng } from '../src/core/rng';
import { ROUND_MAP, roundHere, roundMapPixels, roundPx, skyRoundMap, treeRoundMap, type RoundMap, type TreeShape } from '../src/game/round-map';
import { buildSkyLayout } from '../src/sky/layout';
import { SKY_AXIS } from '../src/sky/floors/tree';
import { BALL_R } from '../src/world/branches';
import { floorY, SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { CANOPY_FLOOR_R, CROWN_RX, GiantTree, STARS_DISC_R, TREE_STORIES, TRUNK_WALL } from '../src/world/tree';
import { VoxelWorld } from '../src/world/world';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: silent, unlockAudio: () => {} };
});

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 60_000);

const STARS = TREE_STORIES.length - 1;
const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
const tree = new GiantTree(w, SURFACE_Y, i => new Rng(7 * 31 + i));
tree.grow(STARS);
const shape: TreeShape = {
  cx: tree.cx, cz: tree.cz, stories: TREE_STORIES, wall: TRUNK_WALL, stairAt: k => tree.stairAt(k), branches: tree.branchPlans,
  ballR: BALL_R, leaves: tree.leaves, crown: [CROWN_RX, tree.cz - 2], canopyFloor: CANOPY_FLOOR_R, starsDisc: STARS_DISC_R, pads: tree.pads,
};
const plans = buildSkyLayout(() => new Rng(3));
const sky = {
  cx: SKY_AXIS.x, cz: SKY_AXIS.z, halls: plans.tree.halls, trunkRadius: (y: number) => plans.tree.trunkRadius(y), door: plans.tree.door,
  gates: plans.tree.gates, places: plans.floors.map(f => f.graph.places),
};

const kinds = (m: RoundMap) => m.marks.map(k => k.kind);
const inDisc = (m: RoundMap, x: number, z: number) => {
  const [px, py] = roundPx(m, x, z), c = ROUND_MAP.disc / 2;
  return Math.hypot(px - c, py - c) <= c - 1;
};

describe('the giant tree: one round map per story', () => {
  it('every story has its map, its level among seven, the way up and the way down', () => {
    TREE_STORIES.forEach((s, i) => {
      const m = treeRoundMap(shape, i);
      expect(m.level).toEqual({ at: i, of: TREE_STORIES.length });
      expect(kinds(m).includes('up'), `${s.key} up`).toBe(i < STARS);
      expect(kinds(m).includes('down'), `${s.key} down`).toBe(i > 0);
      for (const k of m.marks) expect(inDisc(m, k.x, k.z), `${s.key} ${k.kind} on the disc`).toBe(true);
    });
  });

  it('the trunk stories are a hall inside a ring of bark', () => {
    for (let i = 0; i < 4; i++) {
      const m = treeRoundMap(shape, i), r = TREE_STORIES[i].r;
      expect(m.floors).toEqual([{ x: tree.cx, z: tree.cz, r: r - TRUNK_WALL }]);
      expect(m.walls).toEqual([{ x: tree.cx, z: tree.cz, r0: r - TRUNK_WALL, r1: r }]);
    }
  });

  it('the branches show the two empty limbs as lines, the six courses only by their balls (no line under a course), and the practices still in them', () => {
    const i = TREE_STORIES.findIndex(s => s.key === 'branches');
    const gift = [tree.branchPlans[0].ball[0], tree.branchPlans[0].ball[2]] as const;
    const m = treeRoundMap(shape, i, [gift]);
    // owner review of #891: a course has no limb under it, and the map draws no line over it either
    expect(m.limbs).toHaveLength(2);
    const empty = tree.branchPlans.filter(b => !b.course);
    expect(m.limbs.map(l => [l.bx, l.bz])).toEqual(empty.map(b => [b.tip[0], b.tip[2]]));
    // the map reaches every tip, the empty limbs' too
    for (const b of tree.branchPlans) expect(m.reach).toBeGreaterThan(Math.hypot(b.tip[0] - tree.cx, b.tip[2] - tree.cz) + 3);
    expect(kinds(m).filter(k => k === 'ball')).toHaveLength(6);
    expect(kinds(m).filter(k => k === 'gift')).toHaveLength(1);
    expect(treeRoundMap(shape, i).id).not.toBe(m.id);
  });

  it('the leaves show the crown, its floor and the Leaves; the stars show the disc and the pads', () => {
    const canopy = treeRoundMap(shape, TREE_STORIES.findIndex(s => s.key === 'canopy'));
    expect(canopy.crown).not.toBeNull();
    expect(canopy.rooms).toHaveLength(1);
    expect(kinds(canopy)).toContain('leaves');
    const stars = treeRoundMap(shape, STARS);
    expect(tree.pads.length).toBeGreaterThan(0);
    expect(kinds(stars).filter(k => k === 'pad' || k === 'padUp')).toHaveLength(tree.pads.length);
    expect(kinds(stars).filter(k => k === 'padUp')).toHaveLength(1);
  });
});

describe('the sky: one round map per floor', () => {
  it('the deck and the five halls each have a map, the way up closed until the guardian is won', () => {
    const shut = [false, false, false, false, false];
    for (let n = 0; n <= 5; n++) {
      const m = skyRoundMap(sky, n, shut);
      expect(m.level).toEqual({ at: n, of: 6 });
      expect(kinds(m), `floor ${n}`).toContain(n === 0 ? 'up' : 'closed');
      if (n > 0) expect(kinds(m)).toContain('down');
      if (n > 0) expect(m.places.length).toBeGreaterThan(0);
      for (const k of m.marks) expect(inDisc(m, k.x, k.z), `floor ${n} ${k.kind}`).toBe(true);
    }
    const won = skyRoundMap(sky, 2, [true, true, false, false, false]);
    expect(kinds(won)).toContain('up');
    expect(kinds(won)).not.toContain('closed');
  });
});

describe('the pixels', () => {
  const all = [...TREE_STORIES.map((_, i) => treeRoundMap(shape, i, [[tree.leaves.x0 + 8, tree.leaves.z0 + 3]])), ...[0, 1, 2, 3, 4, 5].map(n => skyRoundMap(sky, n, [true, false, false, false, false]))];

  it('are palette tokens on the canvas, never cold, and gold only for the player and a waiting practice', () => {
    for (const m of all) {
      const px = roundMapPixels(m);
      for (const p of px) {
        expect(PALETTE[p.tok], p.tok).toBeDefined();
        expect(p.tok.startsWith('cold.')).toBe(false);
        expect(p.x >= 0 && p.y >= 0 && p.x < ROUND_MAP.disc + ROUND_MAP.pips && p.y < ROUND_MAP.disc).toBe(true);
      }
      const gold = px.filter(p => p.tok === 'light.gold').length;
      // the player's pip (4 pixels) and, where a practice waits, its hollow diamond (8 pixels)
      expect(gold === 4 || gold === 12, `${m.id}: ${gold}`).toBe(true);
    }
  });

  it('the arrow stays on the disc when the body is beyond the map', () => {
    const m = treeRoundMap(shape, 0), c = ROUND_MAP.disc / 2;
    const [x, y] = roundHere(m, tree.cx + 500, tree.cz);
    expect(Math.hypot(x - c, y - c)).toBeLessThan(c);
    expect(roundHere(m, tree.cx, tree.cz)).toEqual([c, c]);
  });
});

describe('which map shows (Game.roundMap)', () => {
  const game = (x: number, y: number, z: number) => {
    const g: any = Object.create(Game.prototype);
    g.realm = 'dungeon'; g.tree = tree; g.player = { body: { x, y, z } }; g.leavesGift = null; g.branchGifts = []; g.roundCache = null; g.sky = null;
    return g as InstanceType<typeof Game>;
  };

  it('hides both maps in two generated exterior dives and restores the sea chart after surfacing', async () => {
    const { Mountains } = await import('../src/world/mountains');
    const { RunRandom } = await import('../src/core/rng');
    const { WEST_SEA_GENERATION } = await import('../src/core/seed');
    const { outerLandmarkFactoryForRun } = await import('../src/world/outer-landmark-content');
    const { Hud } = await import('../src/game/hud');
    const rng = new RunRandom(42, WEST_SEA_GENERATION);
    const terrain = new Mountains(rng.fork('mountains'), tree.cx, tree.cz, SURFACE_Y, WORLD_SIZE,
      outerLandmarkFactoryForRun(rng), rng.genVersion);
    const dw = { terrain, elemAt: terrain.elemAt.bind(terrain), solid: () => false };
    const port = terrain.biomes.village;
    for (const offset of [-15, 15]) {
      const g = game(port.x - 45, SURFACE_Y - 4, port.z + offset);
      Object.assign(g, { dw, world: dw });
      Object.assign(g.player, { eyeHeight: 1.5 });
      expect(terrain.voidAt(g.player.body.x, g.player.body.z)).toBe(true);
      expect(g.elementAt(g.player.body.x, g.player.body.y + g.player.eyeHeight, g.player.body.z)?.key).toBe('water');
      expect(g.exteriorMapZone()).toBe('port'); // the normal exterior path would otherwise render a map
      expect(g.starMap()).toEqual({ kind: 'uncharted' });
      const ctx = { clearRect() {}, fillRect() {} };
      const hud = Object.assign(Object.create(Hud.prototype), {
        mapOn: true, screenOpen: false, map: { style: { display: '' }, getContext: () => ctx },
        mapArrow() {}, mapCompass() {}, sizeMapCanvas: () => ctx,
      });
      hud.updateMap(g, 0.1);
      expect(hud.map.style.display).toBe('none');
      g.player.body.y = SURFACE_Y + 3;
      expect(g.starMap()).toMatchObject({ kind: 'outer', zone: 'port' });
      hud.updateMap(g, 0.1);
      expect(hud.map.style.display).toBe('');
    }
  });

  it('preserves the floor chart on the inner side of the actual starting-region perimeter', async () => {
    const { EDGE_R, Mountains } = await import('../src/world/mountains');
    const terrain = new Mountains(new Rng(42), tree.cx, tree.cz, SURFACE_Y, WORLD_SIZE);
    const g = game(tree.cx + EDGE_R + 0.25, floorY(0), tree.cz);
    const dw = { terrain };
    Object.assign(g, {
      dw, world: dw, depth: 0, floors: new Map([[0, { plan: { w: 1, h: 1 }, rooms: [] }]]),
      visited: new Set(), starMarks: {},
    });
    Object.assign(g.player, { eyeHeight: 1.5 });
    vi.spyOn(g, 'elementAt').mockReturnValue({ key: 'water' } as ReturnType<typeof g.elementAt>);
    expect(g.starMap()).toEqual({ kind: 'uncharted' });
    g.player.body.x = tree.cx + EDGE_R - 0.25; // same height and water; only crossing the defined perimeter changes
    expect(g.starMap()).toMatchObject({ kind: 'floor', depth: 0 });
    g.player.body.y = floorY(2);
    Object.assign(g, { depth: 2, floors: new Map([[2, { plan: { w: 1, h: 1 }, rooms: [] }]]) });
    expect(g.starMap()).toMatchObject({ kind: 'floor', depth: 2 });
  });

  it('a round map in every story of the tree, inside the trunk at its foot', () => {
    TREE_STORIES.forEach((s, i) => {
      const [y0] = tree.range(i);
      const m = game(tree.cx + 0.5, y0 + 3, tree.cz + 0.5).roundMap();
      expect(m !== 'grid' && m !== null && m.level.at, s.key).toBe(i);
      expect(game(tree.cx + 0.5, y0 + 3, tree.cz + 0.5).starMap()).toMatchObject({kind:'round', sky:false,map:{level:{at:i}}});
    });
  });

  it('the grid under the ground and on the surface outside the trunk', () => {
    expect(game(tree.cx + 0.5, floorY(2), tree.cz + 0.5).roundMap()).toBe('grid');
    expect(game(tree.cx + TREE_STORIES[0].r + 6, tree.range(0)[0] + 3, tree.cz + 0.5).roundMap()).toBe('grid');
  });

  it('height alone never shows the tree: a high jump in the forest keeps the surface map (issue #893)', () => {
    // a forest point far beyond the trunk and the branches' balls. Since issue #891 the north limb's ball stands 67 blocks
    // north of the trunk and the east and west balls 112 out (the branch story's map reaches 118), so the point is out in
    // the north-east, 120 blocks from the trunk: past every story's reach
    const fx = tree.cx + 100.5, fz = tree.cz + 66.5;
    const branchMap = treeRoundMap(shape, TREE_STORIES.findIndex(s => s.key === 'branches'));
    expect(Math.hypot(fx - tree.cx, fz - tree.cz)).toBeGreaterThan(branchMap.reach);
    for (const i of [1, 2, 3, 4]) {
      const [y0] = tree.range(i);
      expect(game(fx, y0 + 1, fz).roundMap(), TREE_STORIES[i].key).toBe('grid');
      const g: any = game(fx, y0 + 1, fz);
      g.floors = new Map();
      expect(g.starMap().kind, TREE_STORIES[i].key).toBe('crown');
    }
    // the same height inside the trunk still shows the story's map
    const inside = game(tree.cx + 0.5, tree.range(1)[0] + 1, tree.cz + 0.5).roundMap();
    expect(inside !== 'grid' && inside !== null && inside.level.at).toBe(1);
  });

  it('in the sky: the deck and the halls have their map, Totality none', () => {
    const g: any = game(0, 0, 0);
    g.realm = 'sky';
    g.sky = { floorAt: (y: number) => (y < 36 ? 0 : y < 71 ? 1 : 6), creatures: { all: () => [] }, plans };
    g.player.body = { x: SKY_AXIS.x, y: 33, z: SKY_AXIS.z };
    expect((g.roundMap() as RoundMap).level.at).toBe(0);
    g.player.body.y = 40;
    expect((g.roundMap() as RoundMap).level.at).toBe(1);
    g.player.body.y = 300;
    expect(g.roundMap()).toBeNull();
    expect(g.starMap()).toEqual({kind:'uncharted'});
    for (let n=0;n<=5;n++) {
      g.sky.floorAt = () => n;
      expect(g.starMap()).toMatchObject({kind:'round',sky:true,map:{level:{at:n}}});
    }
  });
});
