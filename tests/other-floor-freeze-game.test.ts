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
import { bandOf, floorY, FIRST_FLOOR, SURFACE_Y } from '../src/world/floor';
import { ENEMY_BY_ID } from '../src/content/enemies';

type Any = any;

const T = { timeout: 120000 };
const SEED = encodeSeed(42);

async function world() {
  const { Game } = await import('../src/game/game');
  const store: MetaStore = { text: JSON.stringify(defaultMeta()), read() { return this.text; }, write(t: string) { this.text = t; } } as Any;
  const g = new Game({} as HTMLCanvasElement, SEED, { meta: loadMeta(store), store });
  const live = g as Any;
  live.activate(1);
  live.activate(2);
  const floor = live.floors.get(1);
  const plain = floor.rooms.filter((r: Any) => r.type === 'normal' && live.spawnCells(r).cells.length > 1);
  const [a, b] = plain;
  const spot = (r: Any, i = 0) => { const c = live.spawnCells(r).cells[i]; return live.standOn(r, c) as { x: number; y: number; z: number }; };
  return { g, live, a, b, spot };
}

function place(live: Any, at: { x: number; y: number; z: number }) {
  Object.assign(live.player.body, { x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0 });
}

function projection(live: Any, r: Any, at: { x: number; y: number; z: number }) {
  const def = ENEMY_BY_ID.get('craving')!;
  const e = live.enemies.spawn(def, live.actors.newId(), r.id, at.x, at.y, at.z, 10, def.speed, 0, new Set());
  live.actors.add(e);
  e.spawning = 0;
  return e;
}

async function fight() {
  const w = await world();
  const { live, g, a, spot } = w;
  place(live, spot(a));
  g.step(); g.step();
  const foe = projection(live, a, spot(a, 1));
  const ally = projection(live, a, spot(a, 2));
  ally.faction = 'self';
  const below = live.floors.get(2).rooms.find((r: Any) => r.type === 'normal' && live.spawnCells(r).cells.length > 1);
  return { ...w, foe, ally, below };
}

const state = (e: Any) => ({ ...e.body, hp: e.hp, faction: e.faction, spawning: e.spawning, timer: e.timer, clock: e.clock });

describe('the creatures of another floor are frozen', () => {
  it('stops the fight left above and starts it again when the player comes back', T, async () => {
    const { g, live, a, spot, foe, ally, below } = await fight();
    place(live, spot(below));
    g.step();
    const before = [state(foe), state(ally)];
    for (let i = 0; i < 120; i++) { place(live, spot(below)); g.step(); }
    expect([state(foe), state(ally)]).toEqual(before);
    expect(foe.targetId).toBe(-1);
    place(live, spot(a));
    for (let i = 0; i < 30; i++) g.step();
    expect([state(foe), state(ally)]).not.toEqual(before);
    expect(foe.targetId).not.toBe(-1);
  });

  it('counts the floor by the height of the player, also in the rock by the ceiling of the floor below', T, async () => {
    const { live, a, foe, spot } = await fight();
    expect(live.awayFromPlayer(foe)).toBe(false);
    place(live, { ...spot(a), y: floorY(2) + 13.9 });
    expect(bandOf(live.player.body.y)).toBe(2);
    live.room = a.id;
    expect(live.awayFromPlayer(foe)).toBe(true);
    place(live, { ...spot(a), y: floorY(1) - 1.9 });
    expect(live.awayFromPlayer(foe)).toBe(false);
  });

  it('never turns an ally of another floor hostile nor says so', T, async () => {
    const { live, a, spot, ally, foe, below } = await fight();
    const toast = vi.fn();
    live.hud = new Proxy({}, { get: (_t, k) => k === 'toast' ? toast : () => undefined });
    place(live, spot(below));
    ally.hp = 1;
    expect(live.damageActor(ally, 50, 'contact', 'craving', foe.id)).toBe(false);
    expect(live.intentTouch(foe.id, 500, 0, 0, 'projectile', 'judgement', 'positive', true, true)).toBe(false);
    expect([ally.faction, ally.hp, foe.faction]).toEqual(['self', 1, 'projection']);
    expect(toast).not.toHaveBeenCalled();
    place(live, spot(a));
    expect(live.damageActor(ally, 50, 'contact', 'craving', foe.id)).toBe(true);
    expect(ally.faction).toBe('projection');
    expect(toast).toHaveBeenCalledWith('toast.relapsed');
  });

  it('keeps the waves and the omens of a fight waiting, and clears no room of another floor', T, async () => {
    const { live, a, spot, foe, ally, below } = await fight();
    for (const e of [foe, ally]) live.enemies.dissolve(e);
    const st = live.roomState.get(a.id);
    Object.assign(st, { started: true, cleared: false, wave: 0, waves: [[]], queue: [] });
    live.omens = [{ room: a.id, def: 'craving', seq: 0, t: 0, breached: false, ...spot(a, 1) }];
    place(live, spot(below));
    live.updateOmens(0.25);
    expect(live.omens[0].t).toBe(0);
    live.omens = [];
    live.updateCombat(0.25);
    expect(st.cleared).toBe(false);
    place(live, spot(a));
    live.updateCombat(0.25);
    expect(st.cleared).toBe(true);
  });

  it('keeps awake a creature that fell to the floor of the player, and the surface freezes floor 0', T, async () => {
    const { live, a, spot, foe, below } = await fight();
    place(live, spot(below));
    Object.assign(foe.body, spot(below, 1));
    expect(live.awayFromPlayer(foe)).toBe(false);
    const roots = live.floors.get(FIRST_FLOOR).rooms[0];
    const one = projection(live, roots, { x: roots.hx + 6.5, y: roots.y0, z: roots.hz + 3.5 });
    place(live, { ...spot(a), y: SURFACE_Y + 1 });
    expect(live.awayFromPlayer(one)).toBe(true);
  });
});
