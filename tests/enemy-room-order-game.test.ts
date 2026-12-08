// The frame order of the player's room (issue #471): the room the projections read as the player's is the room the body
// is in this frame, read before they act, so a projection chases from the very frame the player enters its room (before,
// trackPlace set it after the projections had acted, and every room entry lagged one tick). The room change itself
// (the game's room, roomEnter, allies through the door) stays in trackPlace, later in the frame. A real Game, built with
// the render, WebGL, the DOM, input and audio stubbed as boss-alliances-game.test.ts does.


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

import { encodeSeed } from '../src/core/seed';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { ENEMY_BY_ID } from '../src/content/enemies';

type Any = any; // the tests reach the Game's private parts, as the other game tests do

const T = { timeout: 120000 };
const SEED = encodeSeed(42);

/** A Game on SEED with floor 1 activated, and two of its plain rooms with a standable cell each. */
async function world() {
  const { Game } = await import('../src/game/game');
  const store: MetaStore = { text: JSON.stringify(defaultMeta()), read() { return this.text; }, write(t: string) { this.text = t; } } as Any;
  const g = new Game({} as HTMLCanvasElement, SEED, { meta: loadMeta(store), store });
  const live = g as Any;
  live.activate(1);
  const floor = live.floors.get(1);
  const plain = floor.rooms.filter((r: Any) => r.type === 'normal' && live.spawnCells(r).cells.length > 1);
  const [a, b] = plain;
  const spot = (r: Any, i = 0) => { const c = live.spawnCells(r).cells[i]; return live.standOn(r, c) as { x: number; y: number; z: number }; };
  return { g, live, a, b, spot };
}

/** Sets the player down at `at`, still. */
function place(live: Any, at: { x: number; y: number; z: number }) {
  Object.assign(live.player.body, { x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0 });
}

/** A craving (a projection that chases its target) standing in room `r`, done forming. */
function projection(live: Any, r: Any, at: { x: number; y: number; z: number }) {
  const def = ENEMY_BY_ID.get('craving')!;
  const e = live.enemies.spawn(def, live.actors.newId(), r.id, at.x, at.y, at.z, 10, def.speed, 0, new Set());
  live.actors.add(e);
  e.spawning = 0;
  return e;
}

/** Records the player's room as the projections see it, each time they act. */
function watch(live: Any) {
  const seen: number[] = [];
  const update = live.enemies.update.bind(live.enemies);
  live.enemies.update = (dt: number) => { seen.push(live.player.room); update(dt); };
  return seen;
}

describe('the player\'s room is current before the projections act (#471)', () => {
  it('a projection chases on the same frame the player enters its room', T, async () => {
    const { g, live, a, b, spot } = await world();
    expect(a && b).toBeTruthy();
    place(live, spot(a));
    g.step(); g.step();
    expect(live.room).toBe(a.id);
    const e = projection(live, b, spot(b, 1));
    const seen = watch(live);
    g.step();
    expect(e.targetId).toBe(-1);
    // one step into room b: the projections already read b, and the craving takes the player that same frame
    place(live, spot(b));
    g.step();
    expect(seen.at(-1)).toBe(b.id);
    expect(e.targetId).toBe(live.player.id);
    // trackPlace counted the room change in the same frame
    expect(live.room).toBe(b.id);
    expect(live.player.room).toBe(b.id);
  });

  it('a body moved out of the room later in the same frame ends the frame in the game\'s room', T, async () => {
    const { g, live, a, b, spot } = await world();
    place(live, spot(a));
    g.step(); g.step();
    expect(live.room).toBe(a.id);
    const e = projection(live, b, spot(b, 1));
    const seen = watch(live);
    // the body is in b when the projections act, and back in a (a push, a throw) before trackPlace reads it
    const update = live.enemies.update;
    live.enemies.update = (dt: number) => { update(dt); place(live, spot(a)); };
    place(live, spot(b));
    g.step();
    expect(seen.at(-1)).toBe(b.id);
    expect(e.targetId).toBe(live.player.id);
    // the room never changed: no room b counted, and the player's room is the game's again at the end of the frame
    expect(live.room).toBe(a.id);
    expect(live.player.room).toBe(a.id);
    expect(live.visited.has(b.id)).toBe(false);
    // the next frame the projection of b sees the player in a and lets go at once
    live.enemies.update = update;
    g.step();
    expect(seen.at(-1)).toBe(a.id);
    expect(e.targetId).toBe(-1);
  });

  it('where the feet are in no room the game\'s room holds, as trackPlace keeps it', T, async () => {
    const { g, live, a, spot } = await world();
    place(live, spot(a));
    g.step();
    expect(live.room).toBe(a.id);
    const roomAt = live.roomAt;
    live.roomAt = () => null;
    expect(live.playerRoom()).toBe(a.id);
    live.roomAt = roomAt;
    expect(live.playerRoom()).toBe(a.id);
  });
});
