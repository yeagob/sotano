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
import { CREATURE_BY_ID } from '../src/content/creatures';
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
  const def = CREATURE_BY_ID.get('mossling')!;
  const e = live.enemies.spawn(def, 900, room.id, room.x0 + 3.5, 0, room.z0 + 3.5, birthHp(def), def.speed, def.contactDamage, new Set()) as Any;
  e.spawning = 0;
  return { live, e };
}


describe('Mossling rest (#769)', () => {
  async function setup() {
    const { live, e } = await world();
    live.enemies.list = [e];
    const b = live.player.body;
    Object.assign(b, { x: e.body.x, z: e.body.z, vx: 0, vz: 0, onGround: true });
    live.player.hp = live.maxHp - 8;
    return { live, e, b };
  }
  it('waits one second, heals a half heart over five seconds, and breathes for a final second', async () => {
    const { live, e } = await setup();
    const hp = live.player.hp;
    live.updateRest(1);
    expect(live.player.hp).toBe(hp);
    expect(e.mossRestActive).toBe(true);
    live.updateRest(2.5);
    expect(live.player.hp).toBeCloseTo(hp + 2);
    live.updateRest(2.5);
    expect(live.player.hp).toBeCloseTo(hp + 4);
    expect(e.tags.has('rested')).toBe(true);
    expect(e.mossRestActive).toBe(true);
    live.updateRest(1);
    expect(e.mossRestActive).toBe(false);
    live.player.hp = hp;
    live.updateRest(10);
    expect(live.player.hp).toBe(hp);
  });
  it('does not consume rest at full health; interruption retains only the actual healed budget', async () => {
    const { live, e, b } = await setup();
    live.player.hp = live.maxHp;
    live.updateRest(10);
    expect(e.tags.has('rested')).toBe(false);
    expect(e.mossRestActive).toBe(false);
    const hp = live.maxHp - 8;
    live.player.hp = hp;
    live.updateRest(1);
    live.updateRest(2);
    expect(live.player.hp).toBeCloseTo(hp + 1.6);
    b.vx = 1;
    live.updateRest(.1);
    expect(e.mossRestActive).toBe(false);
    b.vx = 0;
    // Simulates serialized tags after continuing a save.
    e.tags = new Set([...e.tags]); e.mossRest = undefined;
    live.updateRest(1);
    expect(live.player.hp).toBeCloseTo(hp + 1.6);
    live.updateRest(5);
    expect(live.player.hp).toBeCloseTo(hp + 4);
    expect(e.tags.has('rested')).toBe(true);
  });
  it('never restarts a completed legacy Mossling', async () => {
    const { live, e } = await setup();
    const hp = live.player.hp;
    e.tags.add('rested');
    live.updateRest(10);
    expect(live.player.hp).toBe(hp);
    expect(e.mossRestActive).toBe(false);
  });
});
