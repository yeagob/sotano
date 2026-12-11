// The presences that complete an exchange leave (issue #640; owner): the Mender at its Give, the Child at its gift, the
// Gardener when all three of its materials are given, and the Cartographer when its chart is done with no secret left.
// The Elder keeps its place (ELDER.md; unit-tested in presences-messengers.test.ts). A leaving presence does not come back
// in the same run, and the save stays valid (a round trip through a fresh Game). Runs in a whole Game, as the other game
// tests do: the render, WebGL, the DOM, input and audio are stubbed.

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

import { encodeRunSnapshot, type RunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { calmRefusal } from '../src/save/run-calm';
import { PRESENCE_BY_ID } from '../src/content/presences';
import { GARDEN_MATERIALS } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { CHILD_BUILD_BLOCKS } from '../src/game/build-count';
import { birthHp } from '../src/enemies/types';
import { encodeSeed } from '../src/core/seed';
import type { Game as GameT } from '../src/game/game';

type Any = any; // the scripted run reaches the Game's private parts, as the other game tests do

/** Steps the world until the moment is calm (the drops of an exchange are delayed actions), at most `max` steps. */
function settle(g: GameT, max = 600): string | null {
  for (let i = 0; i < max; i++) {
    const why = calmRefusal(g.calmView());
    if (why === null) return null;
    g.step();
  }
  return calmRefusal(g.calmView());
}

/** A fresh Game at a calm moment. */
async function calmGame(seed = 'ABCD-EFGH'): Promise<GameT> {
  const { Game } = await import('../src/game/game');
  const g = new Game({} as HTMLCanvasElement, seed);
  expect(settle(g)).toBeNull();
  return g;
}

/** Snapshot, JSON, parse, resume in a fresh Game: the resumed Game. Its snapshot must equal the first one. */
async function roundTrip(g: GameT): Promise<GameT> {
  const { Game } = await import('../src/game/game');
  // a reward's pickups are flung out and land over a few seconds: advance them first, so the settle is short
  for (let n = 0; n < 180; n++) (g as Any).pickups.update(1 / 60, (x: number, y: number, z: number) => (g as Any).solid(x, y, z));
  expect(settle(g)).toBeNull();
  const first = g.snapshot(1000) as RunSnapshot;
  expect(first).not.toBeNull();
  const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ');
  expect(h.resume(decodeRunSnapshot(encodeRunSnapshot(first))!)).toEqual({ ok: true });
  expect(h.snapshot(1000)).toEqual(first);
  return h;
}

/** A presence of `id`, placed beside the player at the player's height, in a room of floor 0. Floor 0 holds no presence of
 *  its own, so nothing else is near. */
function place(x: Any, id: string): Any {
  const def = PRESENCE_BY_ID.get(id)!;
  const room = [...x.rooms.values()].find((r: Any) => r.floor === 0);
  const b = x.player.body;
  const e = x.enemies.spawn(def, x.actors.newId(), room.id, b.x + 1.2, b.y, b.z, birthHp(def), def.speed, 0, new Set(['presence']));
  e.faction = 'neutral';
  e.spawning = 0;
  x.actors.add(e);
  return e;
}

/** Walks the player away from every presence and back, so a card that was answered may ask again (the card is asked after
 *  the player steps away and returns). */
function stepAwayAndBack(x: Any) {
  const b = x.player.body;
  const at = { x: b.x, z: b.z };
  b.x += 30;
  x.updatePresences();
  b.x = at.x; b.z = at.z;
}

const alive = (x: Any, e: Any) => e.alive && x.enemies.list.includes(e);
/** The living presences of this id in a Game (the beings of every room and the Gardener's roomless spot). */
const living = (g: GameT, id: string): Any[] => (g as Any).enemies.list.filter((e: Any) => e.alive && e.def === id);

describe('a presence leaves once its exchange is complete (issue #640)', () => {
  const T = { timeout: 60000 };

  it('the Mender leaves at its Give, does not come back in the run, and the save keeps it gone', T, async () => {
    const g = await calmGame(), x = g as Any;
    const e = place(x, 'mender');
    x.player.hand = [PARTS.find(p => p.kind === 'heart')!, PARTS.find(p => p.kind === 'mind')!];
    x.updatePresences();
    expect(x.pendingPresenceOffer?.id).toBe('mender');
    x.resolvePresenceOffer(true);
    expect(alive(x, e)).toBe(false);
    expect(x.player.hand).toHaveLength(0);
    stepAwayAndBack(x);
    expect(x.pendingPresenceOffer).toBeNull();
    expect(living(g, 'mender')).toHaveLength(0);
    const h = await roundTrip(g);
    expect(living(h, 'mender')).toHaveLength(0);
  });

  it('the Child leaves when its gift is taken; a refused gift keeps it, and it asks again', T, async () => {
    const g = await calmGame(), x = g as Any;
    const e = place(x, 'child');
    x.childBuilds.set(e.id, x.builds.mark());
    for (let n = 0; n < CHILD_BUILD_BLOCKS; n++) x.builds.record();
    x.updatePresences();
    expect(x.pendingPresenceOffer?.id).toBe('child');
    x.resolvePresenceOffer(false);
    expect(alive(x, e)).toBe(true);

    stepAwayAndBack(x);
    x.updatePresences();
    expect(x.pendingPresenceOffer?.id).toBe('child');
    x.resolvePresenceOffer(true);
    expect(alive(x, e)).toBe(false);
    expect(x.childBuilds.has(e.id)).toBe(false);
    stepAwayAndBack(x);
    expect(x.pendingPresenceOffer).toBeNull();
    expect(living(g, 'child')).toHaveLength(0);
    const h = await roundTrip(g);
    expect(living(h, 'child')).toHaveLength(0);
  });

  it('the Gardener stays on a partial give, and leaves when its three materials are all given', T, async () => {
    // seeds 1 to 40 each have a quiet spot for the Gardener (GARDENER.md); the run's own Gardener is brought beside the player
    const g = await calmGame(encodeSeed(1)), x = g as Any;
    const [e] = living(g, 'gardener');
    expect(e).toBeTruthy();
    const b = x.player.body;
    Object.assign(e.body, { x: b.x + 1.2, y: b.y, z: b.z });
    x.player.hand = [GARDEN_MATERIALS[0]];
    x.updatePresences();
    expect(x.pendingPresenceOffer?.id).toBe('gardener');
    x.resolvePresenceOffer(true);
    expect(alive(x, e)).toBe(true);
    expect(x.gardenGiven.get(e.id)).toEqual([GARDEN_MATERIALS[0]]);
    // a Continue in the middle of the agreement: the Gardener is placed again and keeps what it holds
    const partial = await roundTrip(g);
    const again = living(partial, 'gardener');
    expect(again).toHaveLength(1);
    expect((partial as Any).gardenGiven.get(again[0].id)).toEqual([GARDEN_MATERIALS[0]]);

    stepAwayAndBack(x);
    x.player.hand = [GARDEN_MATERIALS[1], GARDEN_MATERIALS[2]];
    x.updatePresences();
    expect(x.pendingPresenceOffer?.id).toBe('gardener');
    x.resolvePresenceOffer(true);
    expect(alive(x, e)).toBe(false);
    // the record keeps the materials in the order the hand gave them: all three, once each
    expect([...x.gardenGiven.get(e.id)].sort()).toEqual([...GARDEN_MATERIALS].sort());
    stepAwayAndBack(x);
    expect(x.pendingPresenceOffer).toBeNull();
    // the whole agreement is given: a Continue does not place the Gardener again
    const h = await roundTrip(g);
    expect(living(h, 'gardener')).toHaveLength(0);
    const later = await roundTrip(h);
    expect(living(later, 'gardener')).toHaveLength(0);
  });

  it('the Cartographer leaves on its chart when its floor holds no secret', T, async () => {
    const g = await calmGame(), x = g as Any;
    x.floors.get(0).secret = null;
    const e = place(x, 'cartographer');
    x.player.hand = [PARTS.find(p => p.kind === 'mind')!];
    x.updatePresences();
    expect(x.pendingPresenceOffer?.id).toBe('cartographer');
    x.resolvePresenceOffer(true);
    expect(alive(x, e)).toBe(false);
    const room = [...x.rooms.values()].find((r: Any) => r.floor === 0);
    expect(x.starMarks.charted.has(room.id)).toBe(true);
    stepAwayAndBack(x);
    expect(x.pendingPresenceOffer).toBeNull();
    const h = await roundTrip(g);
    expect(living(h, 'cartographer')).toHaveLength(0);
  });

  it('the Cartographer stays after charting while its floor still holds a secret (CARTOGRAPHER.md)', T, async () => {
    const g = await calmGame(), x = g as Any;
    x.floors.get(0).secret = { floor: 0, gx: 0, gz: 0 };
    const e = place(x, 'cartographer');
    x.player.hand = [PARTS.find(p => p.kind === 'mind')!];
    x.updatePresences();
    x.resolvePresenceOffer(true);
    expect(alive(x, e)).toBe(true);
  });
});
