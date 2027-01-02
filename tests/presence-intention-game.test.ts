// A positive intention that reaches a presence starts its interaction, as if the player had walked into its zone (issue
// #1082): the nearest presence within TALK_REACH of the impact, the Boundary's Sanctuary once while open, a negative
// intention nothing, one interaction per flight. Runs in a whole Game, as the other game tests do: the render, WebGL, the
// DOM, input and audio are stubbed.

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

import { PRESENCE_BY_ID } from '../src/content/presences';
import { PARTS } from '../src/content/parts';
import { birthHp } from '../src/enemies/types';
import boundaryDef from '../src/content/presences/boundary';
import { TALK_REACH } from '../src/content/presences';
import { stub } from './helpers/stub';
import type { Game as GameT } from '../src/game/game';

type Any = any; // the Game's private parts, as the other game tests reach them

/** A fresh Game on floor 0 (the Roots), where no presence of its own stands. */
async function freshGame(): Promise<GameT> {
  const { Game } = await import('../src/game/game');
  return new Game({} as HTMLCanvasElement, 'ABCD-EFGH');
}

/** A presence of `id` standing `dx`, `dz` blocks from the player's feet, in a room of floor 0. */
function spawnPresence(x: Any, id: string, dx: number, dz: number): Any {
  const def = PRESENCE_BY_ID.get(id)!;
  const room = [...x.rooms.values()].find((r: Any) => r.floor === 0);
  const b = x.player.body;
  const e = x.enemies.spawn(def, x.actors.newId(), room.id, b.x + dx, b.y, b.z + dz, birthHp(def), def.speed, 0, new Set(['presence']));
  e.faction = 'neutral';
  e.spawning = 0;
  x.actors.add(e);
  return e;
}

/** The player walks 30 blocks away: nothing near the player, so only the intention can reach the presence. */
function walkFar(x: Any) {
  x.player.body.x += 30;
  x.player.body.z += 30;
}

/** A Mender with the two parts it asks for in hand, so its offer is ready on the approach. */
function giveMenderParts(x: Any) {
  x.player.hand = [PARTS.find(p => p.kind === 'heart')!, PARTS.find(p => p.kind === 'mind')!];
}

describe('a positive intention that reaches a presence starts its interaction (issue #1082)', () => {
  const T = { timeout: 60000 };

  it('a positive impact within TALK_REACH of a presence starts its interaction with the player far away', T, async () => {
    const g = await freshGame(), x = g as Any;
    const e = spawnPresence(x, 'mender', 1.0, 0);
    giveMenderParts(x);
    walkFar(x);
    x.hearPresences(e.body.x + 1.0, e.body.y, e.body.z, 'positive', {});
    expect(x.pendingPresenceOffer?.id).toBe('mender');
    expect(x.pendingPresenceOffer?.enemyId).toBe(e.id);
  });

  it('a negative impact at the same spot starts nothing', T, async () => {
    const g = await freshGame(), x = g as Any;
    const e = spawnPresence(x, 'mender', 1.0, 0);
    giveMenderParts(x);
    walkFar(x);
    x.hearPresences(e.body.x + 1.0, e.body.y, e.body.z, 'negative', {});
    expect(x.pendingPresenceOffer).toBeNull();
    expect(e.tags.has('answering')).toBe(false);
  });

  it('an impact beyond TALK_REACH, or two blocks or more above or below the presence, starts nothing', T, async () => {
    const g = await freshGame(), x = g as Any;
    const e = spawnPresence(x, 'mender', 1.0, 0);
    giveMenderParts(x);
    walkFar(x);
    x.hearPresences(e.body.x + TALK_REACH + 0.5, e.body.y, e.body.z, 'positive', {});
    expect(x.pendingPresenceOffer).toBeNull();
    x.hearPresences(e.body.x + 1.0, e.body.y + 2.5, e.body.z, 'positive', {});
    expect(x.pendingPresenceOffer).toBeNull();
    x.hearPresences(e.body.x + 1.0, e.body.y, e.body.z, 'positive', {});
    expect(x.pendingPresenceOffer?.id).toBe('mender');
  });

  it('one intention flight starts one interaction: a second impact of the same flight does not, a new flight does', T, async () => {
    const g = await freshGame(), x = g as Any;
    const e = spawnPresence(x, 'mender', 1.0, 0);
    giveMenderParts(x);
    walkFar(x);
    const flight = {};
    x.hearPresences(e.body.x + 1.0, e.body.y, e.body.z, 'positive', flight);
    expect(x.pendingPresenceOffer?.id).toBe('mender');
    x.pendingPresenceOffer = null;
    x.hearPresences(e.body.x + 1.0, e.body.y, e.body.z, 'positive', flight);
    expect(x.pendingPresenceOffer).toBeNull();
    x.hearPresences(e.body.x + 1.0, e.body.y, e.body.z, 'positive', {});
    expect(x.pendingPresenceOffer?.id).toBe('mender');
  });

  it('the nearest presence is chosen: a farther one within reach of the same impact does not start', T, async () => {
    const g = await freshGame(), x = g as Any;
    const near = spawnPresence(x, 'mender', 1.0, 0);
    const far = spawnPresence(x, 'mender', 2.0, 0.5);
    giveMenderParts(x);
    walkFar(x);
    x.hearPresences(near.body.x, near.body.y, near.body.z, 'positive', {});
    expect(x.pendingPresenceOffer?.enemyId).toBe(near.id);
    expect(far.tags.has('answering')).toBe(false);
  });

  it('a declined offer is asked again when a positive intention reaches the presence', T, async () => {
    const g = await freshGame(), x = g as Any;
    const e = spawnPresence(x, 'mender', 1.0, 0);
    giveMenderParts(x);
    walkFar(x);
    e.tags.add('offer-declined');
    x.hearPresences(e.body.x + 1.0, e.body.y, e.body.z, 'positive', {});
    expect(x.pendingPresenceOffer?.enemyId).toBe(e.id);
  });
});

describe('a positive intention restarts an interaction that was already answered (issue #1459)', () => {
  const T = { timeout: 60000 };

  function listen(x: Any) {
    const cards: string[][] = [];
    x.hud = new Proxy({}, { get: (_t, k) => k === 'presenceCard' ? (_name: string, lines: string[]) => cards.push([...lines]) : k === 'sanctuaryOpen' || k === 'tollOpen' || k === 'bannerOpen' ? false : stub() });
    return cards;
  }

  it('a presence answers every new intention, without the wait between its replies', T, async () => {
    const g = await freshGame(), x = g as Any;
    const e = spawnPresence(x, 'mender', 1.0, 0);
    const cards = listen(x);
    walkFar(x);
    for (let n = 1; n <= 3; n++) {
      x.hearPresences(e.body.x, e.body.y, e.body.z, 'positive', {});
      expect(cards).toHaveLength(n);
    }
  });

  it('the shots already in flight when it starts do not start it again', T, async () => {
    const g = await freshGame(), x = g as Any;
    const e = spawnPresence(x, 'mender', 1.0, 0);
    const cards = listen(x), first = {}, second = {};
    walkFar(x);
    x.intents.list.push(first, second);
    x.hearPresences(e.body.x, e.body.y, e.body.z, 'positive', first);
    x.hearPresences(e.body.x, e.body.y, e.body.z, 'positive', second);
    expect(cards).toHaveLength(1);
    x.hearPresences(e.body.x, e.body.y, e.body.z, 'positive', {});
    expect(cards).toHaveLength(2);
    x.intents.list.length = 0;
  });

  it('the Boundary of the Roots opens its Sanctuary again after a "not now"', T, async () => {
    const g = await freshGame(), x = g as Any;
    const c = x.chests.find((q: Any) => q.spec.meditation && !q.opened);
    const e = x.enemies.list.find((q: Any) => q.tags.has('boundary') && q.room === c.spec.room);
    listen(x);
    const open = vi.spyOn(x, 'openSanctuary').mockImplementation((done: Any) => done('cancel'));
    const shot = {};
    x.hearPresences(e.body.x, e.body.y, e.body.z, 'positive', shot);
    expect(open).toHaveBeenCalledTimes(1);
    expect(c.refused).toBe(true);
    x.intentOpensChest(c.spec.x, c.spec.y, c.spec.z, shot);
    expect(open).toHaveBeenCalledTimes(1);
    x.hearPresences(e.body.x, e.body.y, e.body.z, 'positive', {});
    expect(open).toHaveBeenCalledTimes(2);
  });
});

describe('a positive intention that reaches the Boundary opens its Sanctuary once (issue #1082)', () => {
  const T = { timeout: 60000 };

  /** A Boundary with a guarded chest in its vault, and a hud whose Sanctuary flag the test controls. */
  function guardedBoundary(x: Any, sanctuary: { open: boolean }) {
    const room = [...x.rooms.values()].find((r: Any) => r.floor === 0);
    const b = x.player.body;
    const e = x.enemies.spawn(boundaryDef, x.actors.newId(), room.id, b.x + 1.0, b.y, b.z, birthHp(boundaryDef), boundaryDef.speed, 0, new Set(['boundary']));
    e.faction = 'neutral';
    e.spawning = 0;
    x.actors.add(e);
    x.chests.push({ spec: { guard: true, room: e.room, x: 0, y: 0, z: 0 }, opened: false, refused: false, view: stub() });
    x.hud = new Proxy({}, { get: (_t, k) => (k === 'sanctuaryOpen' ? sanctuary.open : k === 'tollOpen' || k === 'bannerOpen' ? false : stub()) });
    return e;
  }

  it('the first positive impact within reach opens the meditation, a second one while it is open does not', T, async () => {
    const g = await freshGame(), x = g as Any;
    const sanctuary = { open: false };
    const e = guardedBoundary(x, sanctuary);
    const open = vi.spyOn(x, 'openSanctuary').mockImplementation(() => { sanctuary.open = true; });
    walkFar(x);
    x.hearPresences(e.body.x + 0.5, e.body.y, e.body.z, 'positive', {});
    expect(open).toHaveBeenCalledTimes(1);
    x.hearPresences(e.body.x + 0.5, e.body.y, e.body.z, 'positive', {});
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('after a "not now" a new positive impact opens it again, and standing beside it does not', T, async () => {
    const g = await freshGame(), x = g as Any;
    const e = guardedBoundary(x, { open: false });
    const open = vi.spyOn(x, 'openSanctuary').mockImplementation((done: Any) => done('cancel'));
    x.touchGuards();
    x.touchGuards();
    expect(open).toHaveBeenCalledTimes(1);
    x.hearPresences(e.body.x + 0.5, e.body.y, e.body.z, 'positive', {});
    expect(open).toHaveBeenCalledTimes(2);
    x.touchGuards();
    expect(open).toHaveBeenCalledTimes(2);
  });

  it('a negative impact within reach does not open it', T, async () => {
    const g = await freshGame(), x = g as Any;
    const e = guardedBoundary(x, { open: false });
    const open = vi.spyOn(x, 'openSanctuary').mockImplementation(() => undefined);
    walkFar(x);
    x.hearPresences(e.body.x + 0.5, e.body.y, e.body.z, 'negative', {});
    expect(open).not.toHaveBeenCalled();
  });
});
