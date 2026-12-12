// Timed effects survive room clears, floors and broken-door fights; only gameplay time consumes them.
// A real Game built in Node with the render, WebGL, the DOM, input and audio stubbed, as tests/save-autosave-game.test.ts does.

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

import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';

type Any = any; // the tests reach the Game's private parts, as the other game tests do

const T = { timeout: 120000 };

async function game(seed: string) {
  const { Game } = await import('../src/game/game');
  const store: MetaStore & { text: string | null } = {
    text: JSON.stringify(defaultMeta()), read() { return this.text; }, write(s: string) { this.text = s; },
  };
  const g = new Game({} as HTMLCanvasElement, seed, { meta: loadMeta(store), store });
  return g as Any;
}

/** Puts the player inside a room and lets the real combat update see it (dt 0: no time passes). */
function enter(g: Any, live: Any, room: Any) {
  g.player.spawnAt(room.hx + 6.5, room.y0 + 1, room.hz + 3.5);
  g.player.body.onGround = true;
  live.room = g.player.room = room.id;
  live.depth = live.groundBand = live.maxDepth = room.floor;
  live.visited.add(room.id);
  live.updateCombat(0);
}

/** The room's last wave is down: the next combat update clears it by its normal path. */
function clear(live: Any, room: Any) {
  live.roomState.get(room.id).wave = live.roomState.get(room.id).waves.length - 1;
  live.updateCombat(0);
}

const rooms = (live: Any) => live.potions.active.find((a: Any) => a.potion === 'ember-tonic')?.seconds;

describe('timed potions and room transitions', () => {
  it('room clears do not consume a timed effect', T, async () => {
    const live = await game('ABCD-EFGH');
    live.activate(1);
    live.potions.drink({ potion: 'ember-tonic' });
    expect(rooms(live)).toBe(180);

    // an open room: no projections, so it was never a fight. Walking through it changes nothing.
    const open = [...live.rooms.values()].find((r: Any) => r.floor === 1 && r.enemies.length === 0 && r.type !== 'boss');
    expect(open).toBeDefined();
    enter(live, live, open);
    expect(live.roomState.get(open.id)).toMatchObject({ cleared: true, sealed: false, shut: false });
    expect(rooms(live)).toBe(180);

    // a fight: entering and clearing it does not change the potion timer
    const fight = [...live.rooms.values()].find((r: Any) => r.floor === 1 && r.enemies.length > 0 && (r.type === 'normal' || r.type === 'path'));
    expect(fight).toBeDefined();
    enter(live, live, fight);
    expect(live.roomState.get(fight.id)).toMatchObject({ started: true, sealed: true, shut: true, cleared: false });
    expect(rooms(live)).toBe(180);
    clear(live, fight);
    expect(live.roomState.get(fight.id).cleared).toBe(true);
    expect(rooms(live)).toBe(180);
  });

  it('bombed and standing doorways do not affect the timer', T, async () => {
    const live = await game('ABCD-EFGH');
    live.activate(1);
    live.potions.drink({ potion: 'ember-tonic' });

    const bombed = [...live.rooms.values()].find((r: Any) => r.floor === 1 && r.enemies.length > 0 && (r.type === 'normal' || r.type === 'path'));
    for (const d of live.doors.list) if (d.rooms.includes(bombed.id)) live.doors.break(d);
    enter(live, live, bombed);
    expect(live.roomState.get(bombed.id)).toMatchObject({ started: true, sealed: true, shut: false });
    clear(live, bombed);
    expect(live.roomState.get(bombed.id).cleared).toBe(true);
    expect(rooms(live)).toBe(180);

    // a fight with a standing doorway still counts
    const fight = [...live.rooms.values()].find((r: Any) => r.floor === 1 && r.enemies.length > 0 && r.id !== bombed.id && (r.type === 'normal' || r.type === 'path'));
    enter(live, live, fight);
    clear(live, fight);
    expect(rooms(live)).toBe(180);
  });

  it('the floor-0 basement: dropping below the Roots into the next band keeps a room potion', T, async () => {
    const live = await game('ABCD-EFGH');
    live.activate(0);
    live.potions.drink({ potion: 'ember-tonic' });
    live.potions.drink({ potion: 'spring-tonic' });

    // a Roots room, and a body that falls below floor 0's band (dug or dropped): the next floor is entered
    const pit = [...live.rooms.values()].find((r: Any) => r.floor === 0 && r.template === 'roots-pit');
    expect(pit).toBeDefined();
    live.player.spawnAt(pit.hx + 6.5, 149, pit.hz + 3.5);
    live.player.body.onGround = true;
    live.room = live.player.room = pit.id;
    live.trackPlace(0);
    expect(live.maxDepth).toBe(1);
    // both timed effects continue through floor entry
    expect(live.potions.has('spring-tonic')).toBe(true);
    expect(rooms(live)).toBe(180);

    // walking the lower band and clearing a fight does not change it
    const open = [...live.rooms.values()].find((r: Any) => r.floor === 1 && r.enemies.length === 0 && r.type !== 'boss');
    enter(live, live, open);
    expect(rooms(live)).toBe(180);
    const fight = [...live.rooms.values()].find((r: Any) => r.floor === 1 && r.enemies.length > 0 && (r.type === 'normal' || r.type === 'path'));
    enter(live, live, fight);
    clear(live, fight);
    expect(rooms(live)).toBe(180);
  });
});
