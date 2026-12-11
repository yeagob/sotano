// The tree's unlocks and its last alembic (issue #379). The vegan book (the Art of Nourishment) is discovered by Every Way Out
// (tree.branches.all) or by winning the Panda, and stays open in every later run; the Book of Secrets stays open once it was
// held; the top pad of the giant tree's stars holds the last alembic, and no kitchen is placed in the tree. The whole-Game
// tests build a real Game with the render, WebGL, the DOM, input and audio stubbed (as boss-alliances-game.test.ts does).

import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  const noop = () => undefined;
  // a 2D context that accepts every call (icons and textures draw into it)
  const ctx: unknown = new Proxy(function () { /* ctx */ }, {
    get: (_t, k) => (k === 'then' ? undefined : k === 'canvas' ? { width: 64, height: 64 } : k === 'measureText' ? () => ({ width: 1 }) : k === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }) : ctx),
    apply: () => ctx, set: () => true,
  });
  g.matchMedia ??= () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
  g.devicePixelRatio ??= 1;
  g.addEventListener ??= noop;
  g.removeEventListener ??= noop;
  g.innerWidth ??= 800; g.innerHeight ??= 600;
  g.document ??= {
    addEventListener: noop, removeEventListener: noop,
    body: { classList: { add: noop, remove: noop, toggle: noop, contains: () => false } },
    createElement: () => ({ getContext: () => ctx, width: 64, height: 64, style: {}, classList: { add: noop, remove: noop }, addEventListener: noop, appendChild: noop, toDataURL: () => '' }),
    getElementById: () => null, querySelector: () => null,
  };
  g.requestAnimationFrame ??= noop;
});

const S = async () => (await import('./helpers/stub')).stubModule;
vi.mock('three', async (orig) => ({ ...(await orig<typeof import('three')>()), WebGLRenderer: (await import('./helpers/stub')).stub }));
vi.mock('../src/render/atlas', async () => {
  const {CanvasTexture}=await import('three');
  return (await S())({buildAtlas:()=>new CanvasTexture(document.createElement('canvas'))});
});
vi.mock('../src/render/chakra-wall', async () => (await S())({ chakraWallBlocks: () => [] }));
vi.mock('../src/render/chunks', async () => (await S())({ OUTER_VIEW: 64, VOID_VIEW: 64 }));
vi.mock('../src/render/companion-view', async () => (await S())());
vi.mock('../src/render/debris-view', async () => (await S())());
vi.mock('../src/render/hands', async () => (await S())());
vi.mock('../src/render/mastery-stone', async () => (await S())());
vi.mock('../src/render/missile-view', async () => (await S())({ LOVE_BLAST: 0, MISSILE_TRAIL: 0 }));
vi.mock('../src/render/page-stone', async () => (await S())());
vi.mock('../src/render/particles', async () => (await S())());
vi.mock('../src/render/photo-board', async () => (await S())());
vi.mock('../src/render/photo-capture', async () => (await S())());
vi.mock('../src/render/tablets', async () => (await S())({ currentVoice: () => ({ lang: 'en' }), panelImages: { preloadPage: () => Promise.resolve() } }));
vi.mock('../src/render/wind-view', async () => (await S())());
vi.mock('../src/render/worm-view', async () => (await S())());
vi.mock('../src/sky/render/meditation-sky', async () => (await S())({ STAR_DIM: 0 }));
vi.mock('../src/input/input', async () => (await S())({ activeDevice: () => 'keyboard', onDeviceChange: () => undefined }));
vi.mock('../src/input/touch', async () => (await S())());
vi.mock('../src/input/fullscreen-button', async () => (await S())());
vi.mock('../src/game/hud', async () => (await S())());
vi.mock('../src/realms/spinner', async () => (await S())());
vi.mock('../src/audio/sfx', async () => (await S())());
vi.mock('../src/audio/music', async () => (await S())());
vi.mock('../src/audio/meditation', async () => (await S())());
vi.mock('../src/audio/meditation-voice', async () => (await S())({ clipUrl: () => '' }));
vi.mock('../src/audio/sky', async () => (await S())());
vi.mock('../src/game/book-download', async () => (await S())());

import { AIR, MAT } from '../src/content/materials';
import { NOURISHMENT_ITEM } from '../src/content/items/art-of-nourishment';
import { SECRETS_ITEM } from '../src/content/items/bookofsecrets';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { fixedPracticeAt } from '../src/content/tables/roots-mastery';
import { encodeSeed, TREE_LABS_GENERATION } from '../src/core/seed';
import { Rng } from '../src/core/rng';
import { AchievementKeeper } from '../src/game/achievement-keeper';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { ItemPools, isHandedOut } from '../src/items/pool';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { GiantTree, TREE_STORIES } from '../src/world/tree';
import { VoxelWorld } from '../src/world/world';
import { walkRoute } from './helpers/walker';

type Any = any; // the tests reach the Game's private parts, as the other game tests do

const STARS = TREE_STORIES.findIndex(s => s.key === 'stars');
const SEED = encodeSeed(42);

function memoryStore(text: string | null = JSON.stringify(defaultMeta())): MetaStore {
  return { read: () => text, write: (t: string) => { text = t; } } as MetaStore;
}

/** A whole Game on SEED with the record in `store`. */
async function gameWith(store: MetaStore): Promise<Any> {
  const { Game } = await import('../src/game/game');
  return new Game({} as HTMLCanvasElement, SEED, { meta: loadMeta(store), store }) as Any;
}

/** The discovered practice ids the save holds, read back through a fresh tracker on the same store. */
const discovered = (store: MetaStore, id: string) => new AchievementKeeper(loadMeta(store), store).discoveredPractice(id);

/** A tree in a new world (the tree-labs generation), grown with the given seed; the world is the tree's own. */
function treeWorld(seed: number) {
  const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
  for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) w.data[w.idx(x, SURFACE_Y, z)] = MAT.grass;
  const tree = new GiantTree(w, SURFACE_Y, i => new Rng(seed * 31 + i), () => false, TREE_LABS_GENERATION);
  return { w, tree };
}

/** Standing cells reachable from `from` at height y, by the grid walk of tree-labs.test.ts (the same rule the walker uses). */
function reachable(w: VoxelWorld, from: [number, number], to: [number, number], y: number): boolean {
  const key = (x: number, z: number) => `${x},${z}`;
  const queue: [number, number][] = [from], seen = new Set([key(...from)]);
  for (let i = 0; i < queue.length; i++) {
    const [x, z] = queue[i]; if (x === to[0] && z === to[1]) return true;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz, k = key(nx, nz);
      if (!w.inside(nx, y, nz) || seen.has(k) || !w.solid(nx, y - 1, nz) || w.solid(nx, y, nz) || w.solid(nx, y + 1, nz)) continue;
      seen.add(k); queue.push([nx, nz]);
    }
  }
  return false;
}

describe('the top alembic of the giant tree (issue #379)', () => {
  it('stands on the top pad, beside its centre cell, in the top story, with the pad still open', () => {
    for (const seed of [1, 42, 12345]) {
      const { w, tree } = treeWorld(seed);
      const top = tree.topPad();
      tree.grow(STARS);
      // the pad the route ends on is the one the alembic was placed for
      expect(tree.pads[tree.pads.length - 1]).toMatchObject({ x: top.x, y: top.y, z: top.z, up: true });
      const lab = tree.laboratory(STARS)!;
      expect(lab).toEqual({ x: top.x + 1, y: top.y, z: top.z + 1 });
      expect(w.get(lab.x, lab.y, lab.z)).toBe(MAT.alembic);
      expect(w.get(lab.x + 1, lab.y, lab.z)).toBe(MAT.alembic);
      // the cell that sends the player up is not the alembic's, and its air is kept
      expect(w.get(top.x, top.y, top.z)).toBe(AIR);
      expect(w.get(top.x, top.y - 1, top.z)).toBe(MAT.starstone);
      expect(w.get(top.x, top.y + 1, top.z)).toBe(AIR);
    }
  });

  it('is in the top story and its work area keeps inside that story band, under the sky', () => {
    const { w, tree } = treeWorld(42);
    tree.grow(STARS);
    const lab = tree.laboratory(STARS)!;
    const [y0, y1] = tree.range(STARS);
    expect(tree.storyAt(lab.y)).toBe(STARS);
    expect(lab.y - 1).toBeGreaterThanOrEqual(y0);
    expect(lab.y + 2).toBeLessThanOrEqual(y1);
    expect(y1).toBe(w.sy - 1);
    // the stars' pads sit below the sky's limit with room over them (the clamp never moves the top pad)
    expect(lab.y).toBeLessThan(w.sy - 8);
  });

  it('is reachable: from the top pad a walker steps off the centre and stands in front of the alembic', () => {
    const { w, tree } = treeWorld(42);
    const top = tree.topPad();
    tree.grow(STARS);
    const lab = tree.laboratory(STARS)!;
    expect(reachable(w, [top.x, top.z], [lab.x, lab.z + 1], lab.y)).toBe(true);
    const start = { x: top.x + 0.5, y: top.y, z: top.z + 0.5 };
    const front = { x: lab.x + 0.5, y: top.y, z: lab.z + 1.5 };
    const route = [{ x: top.x + 0.5, y: top.y, z: lab.z + 1.5 }, front];
    expect(walkRoute((x, y, z) => w.solid(x, y, z), start, route).ok).toBe(true);
  });

  it('is the only station of the top story: no kitchen is placed in the tree, and the stars hold two alembic cells', () => {
    const { w, tree } = treeWorld(42);
    tree.grow(STARS);
    const [y0, y1] = tree.range(STARS);
    let kitchens = 0, alembics = 0;
    for (let y = y0; y <= y1; y++) for (let z = tree.cz - 60; z <= tree.cz + 60; z++) for (let x = tree.cx - 60; x <= tree.cx + 60; x++) {
      const m = w.get(x, y, z);
      if (m === MAT.kitchen) kitchens++;
      else if (m === MAT.alembic) alembics++;
    }
    expect(kitchens).toBe(0);
    expect(alembics).toBe(2);
  });

  it('is laid only in the tree-labs generations, and the older generation places none', () => {
    const legacy = new GiantTree(new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz), SURFACE_Y, i => new Rng(i), () => false, 54);
    expect(legacy.laboratory(STARS)).toBeNull();
    expect(treeWorld(42).tree.laboratory(STARS)).not.toBeNull();
  });
});

describe('the vegan book, the Art of Nourishment (issue #379)', () => {
  it('a fresh profile has neither book discovered, and no book is open', async () => {
    const store = memoryStore();
    const g = await gameWith(store);
    expect(discovered(store, NOURISHMENT_ITEM)).toBe(false);
    expect(g.recipeAccess).toEqual({ recipes: false, nourishment: false });
  }, 120000);

  it('Every Way Out records the book as discovered in the save, and the book opens with no copy held', async () => {
    const store = memoryStore();
    const g = await gameWith(store);
    g.achieved('branchPracticesAll', { practices: 6 });
    expect(g.keeper.unlocked('tree.branches.all')).toBe(true);
    expect(discovered(store, NOURISHMENT_ITEM)).toBe(true);
    expect(g.inventory.has(NOURISHMENT_ITEM)).toBe(false);
    expect(g.recipeAccess.nourishment).toBe(true);
    // a later run (a new Game on the same save) opens the book as well
    const later = await gameWith(store);
    expect(later.recipeAccess.nourishment).toBe(true);
  }, 120000);

  it('the Panda won records the book, and no other guardian does', async () => {
    const store = memoryStore();
    const g = await gameWith(store);
    g.guardianWon('koala');
    expect(discovered(store, NOURISHMENT_ITEM)).toBe(false);
    g.guardianWon('panda');
    expect(discovered(store, NOURISHMENT_ITEM)).toBe(true);
    expect((await gameWith(store)).recipeAccess.nourishment).toBe(true);
  }, 120000);

  it('the sky realm reports every win to the game, so the Panda is recorded when the realm wins it', async () => {
    const store = memoryStore();
    const g = await gameWith(store);
    const sky = g.skyRealm();
    expect(typeof sky.onGuardianWon).toBe('function');
    sky.onGuardianWon('panda');
    expect(discovered(store, NOURISHMENT_ITEM)).toBe(true);
  }, 120000);

  it('an older save that already holds Every Way Out opens the book, and nothing is written for it', async () => {
    const store = memoryStore(JSON.stringify({ ...defaultMeta(), achievements: { 'tree.branches.all': 1 } }));
    const older = await gameWith(store);
    expect(older.recipeAccess.nourishment).toBe(true);
    expect(discovered(store, NOURISHMENT_ITEM)).toBe(false);
  }, 120000);

  it('the book keeps its treasure pool as a third way in', () => {
    const item = ITEM_BY_ID.get(NOURISHMENT_ITEM)!;
    expect(item.pools).toEqual({ treasure: 1 });
    expect(isHandedOut(item)).toBe(false);
  });
});

describe('the Book of Secrets as a permanent unlock (issue #379)', () => {
  it('stays open once it was held in a run, with no copy held in the next one', async () => {
    const store = memoryStore();
    const g = await gameWith(store);
    expect(g.recipeAccess.recipes).toBe(false);
    // the first acquisition, as the item-gained handler records it (game.ts firstTime)
    g.firstTime('practices', SECRETS_ITEM);
    expect(discovered(store, SECRETS_ITEM)).toBe(true);
    const later = await gameWith(store);
    expect(later.inventory.has(SECRETS_ITEM)).toBe(false);
    expect(later.stats.get('recipes')).toBe(0);
    expect(later.recipeAccess.recipes).toBe(true);
  }, 120000);

  it('leaves the random pools: no draw ever gives it, and the Roots still lay it on their mastery-30 site as before', () => {
    const pools = new ItemPools(ITEMS);
    const item = ITEM_BY_ID.get(SECRETS_ITEM)!;
    expect(isHandedOut(item)).toBe(true);
    const rng = new Rng(7);
    for (let i = 0; i < 2000; i++) expect(pools.drawRuntime('treasure', rng)).not.toBe(SECRETS_ITEM);
    const drawn = new Set<string>();
    for (let i = 0; i < 2000; i++) expect(pools.drawRoots(rng, undefined, drawn)).not.toBe(SECRETS_ITEM);
    expect(fixedPracticeAt(2, 29)).toBeNull();
    expect(fixedPracticeAt(2, 30)).toBe(SECRETS_ITEM);
  });
});
