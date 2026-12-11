// Boss alliances in a whole Game (issue #537; docs/design/built/bosses/FIGHT-FLOW.md §7, SAVE.md §1): a boss persuaded with
// positive intentions stays on the player's side in every later run, is met friendly on its floor with no fight and no
// reward, and turns hostile again when the player attacks it (saved at once). A hostile boss beaten in combat pays the
// floor's reward once per run. A real Game, built with the render, WebGL, the DOM, input and audio stubbed as
// save-autosave-game.test.ts does; the save record is an in-memory store.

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

import { stub } from './helpers/stub';
import { encodeSeed } from '../src/core/seed';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { MemoryRunStore } from '../src/save/run-store';
import { RunAutosave } from '../src/save/run-autosave';
import { PRESENCE_TALK } from '../src/content/presences';
import { FOLLOW_GRACE, WANDERER_PACE } from '../src/content/presences/wanderer-walk';
import { EN } from '../src/i18n/locales/en';
const en = EN.messages as Record<string, string>;

// The Wanderer, met and followed in a whole Game (issue #468, WANDERER.md): the first meeting is a line and no offer, the
// Wanderer walks its loop at the player's walking speed, one complete lap followed from any point on the loop gives one
// gift, and the gift is never given twice. The player is driven through the Game's own input and movement; only the
// render, audio and HUD are stubs (as the boss tests are).

type Any = any;
const DT = 1 / 60;
const T = { timeout: 300000 };

function memoryStore(): MetaStore & { text: string | null } {
  return { text: JSON.stringify(defaultMeta()), read() { return this.text; }, write(t: string) { this.text = t; } };
}

/** A Game on floor 1 of a seed whose Wanderer waits there, with a movement the test sets. */
async function world() {
  const { Game } = await import('../src/game/game');
  const store = memoryStore();
  const g = new Game({} as HTMLCanvasElement, encodeSeed(42), { meta: loadMeta(store), store } as Any) as Any;
  const autosave = new RunAutosave(new MemoryRunStore(), () => 7000);
  await autosave.open();
  g.attachRunSave(autosave);
  const move = { x: 0, y: 0 };
  // no key, pad or touch is held: the test's move is the only input
  const base: Any = { move, hit: () => false, held: () => false, dashDir: null, lookDX: 0, lookDY: 0, endFrame() {}, suppress() {}, resume() {}, unlockFor() {}, modal: false, locked: false, engaged: false };
  g.input = new Proxy(base, { get: (t, k) => (k in t ? t[k] as Any : stub()), set: (t, k, v) => { t[k as string] = v; return true; } });
  let w: Any = null;
  for (let k = 1; k <= 13 && !w; k++) {
    g.activate(k);
    w = g.enemies.list.find((e: Any) => e.def === 'wanderer') ?? null;
  }
  if (!w) throw new Error('no Wanderer on this seed');
  return { g, w, move, player: g.player as Any };
}

/** The player's body steps toward the Wanderer while it is further than `reach`, and stands still inside it. */
function follow(live: Any, w: Any, move: { x: number; y: number }, reach = 2) {
  const b = live.player.body;
  const dx = w.body.x - b.x, dz = w.body.z - b.z, d = Math.hypot(dx, dz);
  move.x = 0; move.y = d > reach ? 1 : 0;
  live.player.yaw = Math.atan2(-dx, -dz);
}

/** The gifts lying in the Wanderer's room: pickups the lap put there, not yet taken. */
const giftsIn = (live: Any, room: number) => live.pickups.list.filter((q: Any) => !q.taken && q.room === room && (q.type === 'item' || q.type === 'heart'));

/** Steps until the Wanderer has left (its lap was given), or the frame budget is spent; returns the frames taken. */
function followUntilGone(live: Any, w: Any, move: { x: number; y: number }, max: number): number {
  for (let t = 0; t < max; t++) {
    if (!live.enemies.list.includes(w)) return t;
    follow(live, w, move);
    live.step(DT);
  }
  return max;
}

/** The first meeting: the player comes within talk reach, and the Wanderer is met. */
function meet(live: Any, w: Any) {
  const b = live.player.body;
  b.x = w.body.x + 1.5; b.z = w.body.z; b.y = w.body.y;
  live.step(DT);
}

describe('the Wanderer: the first meeting is a line (issue #468)', () => {
  it('meeting it offers nothing and gives nothing: it starts walking, and no gift is in the room', T, async () => {
    const { g, w } = await world();
    const room = w.room;
    meet(g, w);
    expect(g.pendingPresenceOffer).toBeNull();
    expect(g.input.modal).toBe(false);
    expect(w.tags.has('walking')).toBe(true);
    expect(g.wanderLaps.get(w.id)).toBeDefined();
    expect(giftsIn(g, room)).toHaveLength(0);
    expect(g.codex).not.toContain('wanderer');
  });

  it('the first line is short and enigmatic, with no word about the gift, in both languages', () => {
    const line = PRESENCE_TALK.wanderer.lines[0];
    expect(line).toBe('presence.wanderer.1');
    expect(en[line]).toBe('Shall we share the road?');
    expect(en[line]).not.toMatch(/gift|give|offer|take|follow|lap|walk/i);
  });

  it('the Wanderer walks at the player base walking speed (4.6 blocks a second), not a stroll', T, async () => {
    const { g, w } = await world();
    meet(g, w);
    const before = { x: w.body.x, z: w.body.z };
    g.step(DT);
    // after one frame the body has moved its pace, once the velocity has built up
    for (let i = 0; i < 30; i++) g.step(DT);
    const moved = Math.hypot(w.body.x - before.x, w.body.z - before.z);
    expect(WANDERER_PACE).toBe(4.6);
    expect(moved).toBeGreaterThan(WANDERER_PACE * 0.5 * (31 * DT));
  });
});

describe('the Wanderer: invitation and reward (issue #868)', () => {
  it('waits before meeting and while the invitation is open, then one followed lap gives exactly one gift', T, async () => {
    const { g, w, move } = await world();
    const room = w.room;
    const before = { x: w.body.x, z: w.body.z, seq: w.seq };
    // The player has not met it yet: it must not start an invisible lap elsewhere in the floor.
    for (let t = 0; t < 180; t++) g.step(DT);
    expect(Math.hypot(w.body.x - before.x, w.body.z - before.z)).toBeLessThan(0.01);
    expect(w.seq).toBe(before.seq);
    let bannerOpen = true;
    const hud = g.hud;
    g.hud = new Proxy(hud, { get: (target, key) => key === 'bannerOpen' ? bannerOpen : target[key] });
    meet(g, w);
    expect(w.tags.has('walking')).toBe(true);
    const met = { x: w.body.x, z: w.body.z, seq: w.seq };
    // Real cards stay open until dismissed: reading beyond the old two-second grace must not lose the lap.
    for (let t = 0; t < 300; t++) g.step(DT);
    expect(Math.hypot(w.body.x - met.x, w.body.z - met.z)).toBeLessThan(0.01);
    expect(w.seq).toBe(met.seq);
    expect(giftsIn(g, room)).toHaveLength(0);
    bannerOpen = false;
    const frames = followUntilGone(g, w, move, 1800);
    expect(frames).toBeLessThan(1800);
    expect(giftsIn(g, room)).toHaveLength(1);
    move.x = 0; move.y = 0;
    for (let t = 0; t < 180; t++) g.step(DT);
    expect(giftsIn(g, room)).toHaveLength(1);
  });
});

describe('the Wanderer: one lap followed gives one gift (issue #468)', () => {
  it('a player who follows one complete lap gets exactly one gift, and only at the end of the lap', T, async () => {
    const { g, w, move } = await world();
    const room = w.room;
    meet(g, w);
    const frames = followUntilGone(g, w, move, 60 * 60);
    // the Wanderer has gone: the lap was given, once, in the frame it completed
    expect(g.enemies.list.includes(w)).toBe(false);
    expect(g.wanderLaps.get(w.id)).toBeUndefined();
    expect(giftsIn(g, room)).toHaveLength(1);
    // a complete lap of 36 cells at 4.6 blocks a second takes about eight seconds of following
    expect(frames).toBeGreaterThan(36 / (WANDERER_PACE / 1.6) * 60 * 0.5);
  });

  it('a lap begun at another point of the loop wraps round the loop and still gives exactly one gift', T, async () => {
    const { g, w, move } = await world();
    const room = w.room;
    meet(g, w);
    // the player stands in the middle of the room for six seconds, out of reach while the Wanderer walks on: the first
    // lap is lost, and the lap that follows begins on a cell further round the loop, not the first one
    move.x = 0; move.y = 0;
    const b = g.player.body;
    b.x = 89.5; b.z = 74.5; b.y = w.body.y;
    for (let t = 0; t < 60 * 6; t++) g.step(DT);
    expect(giftsIn(g, room)).toHaveLength(0);
    expect(w.seq).not.toBe(0);
    const startAt = w.seq;
    const frames = followUntilGone(g, w, move, 60 * 60);
    expect(startAt).not.toBe(0);
    expect(frames).toBeLessThan(60 * 60);
    expect(g.enemies.list.includes(w)).toBe(false);
    expect(giftsIn(g, room)).toHaveLength(1);
  });

  it('repeated frames after the lap give nothing more: the gift is granted once, never twice', T, async () => {
    const { g, w, move } = await world();
    const room = w.room;
    meet(g, w);
    followUntilGone(g, w, move, 60 * 60);
    const after = giftsIn(g, room).length;
    expect(after).toBe(1);
    move.x = 0; move.y = 0;
    for (let t = 0; t < 60 * 20; t++) g.step(DT);
    expect(giftsIn(g, room)).toHaveLength(1);
    expect(g.wanderLaps.size).toBe(0);
  });

  it('a step behind for a moment keeps the lap (the grace), so the gift still comes once', T, async () => {
    const { g, w, move } = await world();
    const room = w.room;
    meet(g, w);
    let frames = 0;
    for (let t = 0; t < 60 * 60 && g.enemies.list.includes(w); t++, frames++) {
      follow(g, w, move);
      // out of reach for half a second in every six seconds: shorter than the grace, so the lap goes on
      if (t % 360 < 30) { move.x = 0; move.y = 0; }
      g.step(DT);
    }
    expect(FOLLOW_GRACE).toBeGreaterThan(30 * DT);
    expect(g.enemies.list.includes(w)).toBe(false);
    expect(giftsIn(g, room)).toHaveLength(1);
  });
});
