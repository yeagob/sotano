import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  const noop = () => undefined;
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
const { ascend, ascendCut } = vi.hoisted(() => ({ ascend: vi.fn(), ascendCut: vi.fn() }));
vi.mock('../src/audio/sfx', async () => (await S())({ sfxWorld: new Proxy({}, { get: (_t, k) => k === 'ascend' ? ascend : k === 'ascendCut' ? ascendCut : () => {} }) }));
vi.mock('../src/audio/music', async () => (await S())());
vi.mock('../src/audio/meditation', async () => (await S())());
vi.mock('../src/audio/meditation-voice', async () => (await S())({ clipUrl: () => '' }));
vi.mock('../src/audio/sky', async () => (await S())());
vi.mock('../src/game/book-download', async () => (await S())());

import { defaultMeta, type MetaStore } from '../src/game/meta';
import { encodeSeed, GEN_VERSION } from '../src/core/seed';
import { AIR, MAT } from '../src/content/materials';
import { EGO_ARENA, egoCaveColumn } from '../src/world/ego-cave';
import { EGO_LIFE } from '../src/ego/separation-encounter';

const T = { timeout: 120000 };
type Any = any;

async function cave(empty = true): Promise<Any> {
  const { Game } = await import('../src/game/game');
  const store: MetaStore = { read: () => JSON.stringify(defaultMeta()), write: () => {} };
  const g = new Game({} as HTMLCanvasElement, encodeSeed(42), { meta: defaultMeta(), store }, false, GEN_VERSION, true) as Any;
  g.simulateUnlocked = true;
  g.input = { lookDX: 0, lookDY: 0, sensitivity: 1, move: { x: 0, y: 0 }, playing: true, held: () => false, hit: () => false, hitBy: () => null, digit: () => -1, touchSlot: -1 };
  for (let i = 0; i < 30; i++) g.egoFrame(1 / 60);
  if (empty) for (const e of g.egoEnemies.list) g.egoEnemies.dissolve(e);
  return g;
}
const press = (g: Any, action: string) => {
  g.input.hit = (a: string) => a === action;
  g.egoFrame(1 / 60);
  g.input.hit = () => false;
};
const run = (g: Any, seconds: number, each = () => {}) => {
  for (let i = 0; i < seconds * 60; i++) { each(); g.egoFrame(1 / 60); }
};
const lit = (g: Any) => [...g.egoBlocks.debris.fuse].filter((f: number) => f > 0).length;
const polarity = (g: Any, to: string) => { if (g.polarity !== to) g.togglePolarity(); };
const arena = (g: Any) => { g.debugEgoEncounter(); g.egoFrame(1 / 60); };

describe('bombs in the Ego zone', () => {
  it('places a negative bomb in the tunnel, whose blast opens rock and hurts whoever stands on it', T, async () => {
    const g = await cave(), p = g.player;
    polarity(g, 'negative'); p.bombs = 2;
    press(g, 'bomb');
    expect(p.bombs).toBe(1);
    expect(lit(g)).toBe(1);
    const hp = p.hp, edits = g.egoWorld.snapshotEdits().length;
    p.invulnT = 0;
    run(g, 3);
    expect(lit(g)).toBe(0);
    expect(g.egoWorld.snapshotEdits().length).toBeGreaterThan(edits);
    expect(p.hp).toBeLessThan(hp);
  });

  it('refuses a positive bomb in the tunnel and in the arena, and keeps it in the counter', T, async () => {
    const g = await cave(), p = g.player;
    polarity(g, 'positive'); p.bombs = 1;
    press(g, 'bomb');
    expect([p.bombs, lit(g)]).toEqual([1, 0]);
    arena(g);
    press(g, 'bomb');
    expect([p.bombs, lit(g)]).toEqual([1, 0]);
    const edits = g.egoWorld.snapshotEdits().length;
    g.withEgoBlocks(() => g.loveBlast(p.body.x, p.body.y, p.body.z, 'bomb'));
    expect(g.egoWorld.snapshotEdits().length).toBe(edits);
  });

  it('hurts a projection in reach with its bomb power and sets off the bomb beside it', T, async () => {
    const g = await cave(false), p = g.player;
    polarity(g, 'negative'); p.bombs = 3;
    const foe = g.egoEnemies.list.find((x: Any) => x.alive);
    foe.spawning = 0; foe.hp = foe.maxHp = 1000;
    const get = g.stats.get.bind(g.stats);
    g.stats.get = (k: string) => k === 'bombDamage' ? 200 : get(k);
    const hits: Any[] = [];
    const damage = g.damageActor.bind(g);
    g.damageActor = (...a: Any[]) => { hits.push(a); return damage(...a); };
    press(g, 'bomb'); run(g, .5); press(g, 'bomb');
    expect(lit(g)).toBe(2);
    run(g, 2.1, () => { p.invulnT = 1; foe.body.x = p.body.x + 1; foe.body.y = p.body.y; foe.body.z = p.body.z + 1; });
    expect(lit(g)).toBe(0);
    expect(hits.filter(a => a[0] === foe && a[2] === 'explosion').map(a => a[1])).toEqual([40, 40]);
  });

  it('leaves the arena floor whole under the strongest bombs, and the Ego barely notices them', T, async () => {
    const g = await cave(), p = g.player;
    polarity(g, 'negative');
    arena(g);
    const get = g.stats.get.bind(g.stats);
    g.stats.get = (k: string) => k === 'bombRadius' ? 8 : k === 'bombDamage' ? 500 : get(k);
    const ego = g.egoEncounter;
    g.withEgoBlocks(() => { for (let i = 0; i < 18; i++) g.detonatePlayerBomb(ego.contact.x, 2, ego.contact.z); });
    let low = EGO_LIFE;
    run(g, .5, () => { p.invulnT = 1; low = Math.min(low, ego.life); });
    expect(low).toBeLessThan(EGO_LIFE - 100);
    expect(low).toBeGreaterThan(EGO_LIFE - 2000);
    for (let z = EGO_ARENA.startZ + 1; z < 1018; z++) for (let x = -EGO_ARENA.halfWidth; x <= EGO_ARENA.halfWidth; x++) {
      if (egoCaveColumn(g.seed, x, z).floor !== EGO_ARENA.floorY) continue;
      expect(g.egoWorld.get(x, 0, z)).not.toBe(AIR);
    }
    expect(ego.phase).toBe('approach');
  });

  it('never opens the bedrock round the cave nor shortens the way', T, async () => {
    const g = await cave(), p = g.player;
    polarity(g, 'negative');
    const get = g.stats.get.bind(g.stats);
    g.stats.get = (k: string) => k === 'bombRadius' ? 8 : k === 'bombDamage' ? 500 : get(k);
    p.spawnAt(.5, 1, 40);
    for (let i = 0; i < 6; i++) g.withEgoBlocks(() => g.detonatePlayerBomb(.5, 1 - i * 2, 40));
    run(g, 1, () => { p.invulnT = 1; });
    for (let x = -20; x <= 20; x++) for (let z = 20; z < 60; z++) expect(g.egoWorld.get(x, -8, z)).toBe(MAT.bedrock);
  });
});
