// Suffocation (issue #480) in a whole Game: a tick goes through actorDamage as kind 'suffocate', owned by the world, so an
// item can see or cancel it; an uncancelled tick is plain harm (armour does not reduce it) and a lethal one emits actorDeath.
// The render, WebGL, the DOM, input and audio are stubbed as boss-alliances-game.test.ts does.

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
vi.mock('../src/render/atlas', async () => (await S())());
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

import { encodeSeed, OUTER_STATIONS_GENERATION, WEST_SEA_GENERATION } from '../src/core/seed';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { ENEMY_BY_ID } from '../src/content/enemies';
import { birthHp } from '../src/enemies/types';
import { AIR, MAT } from '../src/content/materials';

const SEED = encodeSeed(42);
function memoryStore(): MetaStore { const text = JSON.stringify(defaultMeta()); return { read: () => text, write: () => undefined } as unknown as MetaStore; }

type Any = any;

async function world(generation?: number) {
  const { Game } = await import('../src/game/game');
  const live = new Game({} as HTMLCanvasElement, SEED, { meta: loadMeta(memoryStore()), store: memoryStore() }, false, generation) as unknown as Any;
  live.activate(1);
  const room = live.floors.get(1).rooms[0];
  const def = { ...ENEMY_BY_ID.get('doubt')!, armor: 0.9 };
  const e = live.enemies.spawn(def, 900, room.id, room.x0 + 3.5, 0, room.z0 + 3.5, birthHp(def), def.speed, def.contactDamage, new Set()) as Any;
  e.spawning = 0;
  return { live, e };
}

describe('suffocation (#480): the damage pipeline of a whole Game', () => {
  it('Wu Wei doubles the actual surface breath refill without changing underwater drain or buried-head recovery', async () => {
    const { live } = await world();
    const p = live.player;
    live.bodyMedium = () => ({ feet: null, mid: null, head: null });
    live.playerHeadBuried = () => false;
    p.breath = 0;
    live.playerElements(.5);
    expect(p.breath).toBeCloseTo(2);
    live.inventory.gain('freediving');
    expect(live.inventory.has('freediving')).toBe(true);
    expect(live.stats.get('breath')).toBe(32);
    p.breath = 0;
    live.playerElements(.5);
    expect(p.breath).toBeCloseTo(4);
    p.breath = 31;
    live.playerElements(.5);
    expect(p.breath).toBe(32);
    live.bodyMedium = () => ({ feet: null, mid: null, head: { key: 'water', breath: true, harm: 0 } });
    p.breath = 10;
    live.playerElements(.5);
    expect(p.breath).toBeCloseTo(9.5);
    live.bodyMedium = () => ({ feet: null, mid: null, head: null });
    live.playerHeadBuried = () => true;
    live.playerElements(.5);
    expect(p.breath).toBeCloseTo(9.5);
  }, 120000);

  it.each([WEST_SEA_GENERATION, OUTER_STATIONS_GENERATION])('v%i runs placement, gravity and buried breath together in a native world', async (generation) => {
    const { live } = await world(generation);
    expect(live.rng.genVersion).toBe(generation);
    const t = live.dw.terrain, p = live.player, w = live.world;
    const x = t.cx + 120, y = t.surfaceY + 40, z = t.cz + 1530;
    w.set(x, y, z, MAT.stone);
    live.teleport(x + .5, y + 1.01, z + .5);
    w.set(x, y + 5, z, MAT.sand); w.set(x, y + 6, z, MAT.sand);
    expect(live.sandFall.pending).toBeGreaterThan(0);
    for (let i = 0; i < 5; i++) live.updateSand(1 / 120);
    expect(w.get(x, y + 4, z)).toBe(AIR);
    live.updateSand(1 / 120);
    expect(w.get(x, y + 4, z)).toBe(MAT.sand);
    for (let i = 0; i < 60; i++) live.updateSand(1 / 120);
    expect(w.get(x, y + 1, z)).toBe(MAT.sand);
    expect(w.get(x, y + 2, z)).toBe(MAT.sand);
    const hp = p.hp;
    for (let i = 0; i < 119; i++) live.playerSolidBreath(1 / 120);
    expect(p.hp).toBe(hp);
    for (let i = 0; i < 3; i++) live.playerSolidBreath(1 / 120);
    expect(p.hp).toBe(hp - 2);
    w.set(x, y + 2, z, AIR); p.invulnT = 0;
    for (let i = 0; i < 160; i++) live.playerSolidBreath(1 / 120);
    expect(p.hp).toBe(hp - 2);
  }, 120000);
  it('a tick is an actorDamage of kind suffocate owned by the world, and armour does not reduce it', async () => {
    const { live, e } = await world();
    const seen: Any[] = [];
    live.bus.on('actorDamage', { priority: 50, source: 'test', id: 'watch-suffocate', fn: (ev: Any) => { if (ev.kind === 'suffocate') seen.push({ ...ev }); } });
    e.hp = 10;
    live.suffocate(e, 2);
    expect(seen.length).toBe(1);
    expect(seen[0]).toMatchObject({ target: e.id, targetKind: 'projection', kind: 'suffocate', source: 'suffocate', owner: 'world', amount: 2 });
    expect(e.hp).toBe(8);
  }, 120000);

  it('an item that cancels the tick keeps the projection whole', async () => {
    const { live, e } = await world();
    live.bus.on('actorDamage', { priority: 60, source: 'test', id: 'cancel-suffocate', fn: (ev: Any) => { if (ev.kind === 'suffocate') ev.cancel(); } });
    e.hp = 10;
    live.suffocate(e, 2);
    expect(e.hp).toBe(10);
    expect(e.alive).toBe(true);
  }, 120000);

  it('a lethal tick releases a hostile projection through the death path', async () => {
    const { live, e } = await world();
    const deaths: Any[] = [];
    live.bus.on('actorDeath', { priority: 50, source: 'test', id: 'watch-death', fn: (ev: Any) => { deaths.push({ ...ev }); } });
    e.hp = 2;
    live.suffocate(e, 2);
    expect(e.alive).toBe(false);
    expect(deaths.some(d => d.target === e.id)).toBe(true);
  }, 120000);
});
