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

import { encodeRunSnapshot, type RunSnapshot } from '../src/save/run-snapshot';
import { decodeRunSnapshot } from '../src/save/run-snapshot-parse';
import { calmRefusal } from '../src/save/run-calm';
import { CASTLE_HOMES, RESIDENT } from '../src/content/presences/castle-homes';
import { residentPlaces } from '../src/game/castle-residents';
import type { Game as GameT } from '../src/game/game';

type Any = any;

function settle(g: GameT) {
  for (let i = 0; i < 600 && calmRefusal(g.calmView()) !== null; i++) g.step();
  expect(calmRefusal(g.calmView())).toBeNull();
}

async function calmGame(seed = '4EAAAZGP'): Promise<GameT> {
  const { Game } = await import('../src/game/game');
  const g = new Game({} as HTMLCanvasElement, seed);
  settle(g);
  return g;
}

const residents = (x: Any): Any[] => x.enemies.list.filter((e: Any) => e.alive && e.tags.has(RESIDENT));
const places = (x: Any) => residentPlaces(x.dw.terrain.biomes.outerLandmarks, x.dw.terrain.surfaceY);

function visit(x: Any, castle: string, gap = 12) {
  const p = places(x).find(q => q.home.castle === castle)!;
  Object.assign(x.player.body, { x: p.at.x + gap, y: p.at.y, z: p.at.z, vx: 0, vy: 0, vz: 0 });
  x.castleResidents.update(1, x.player.body);
}

function leave(x: Any) {
  x.player.body.x += 4000;
  x.castleResidents.update(1, x.player.body);
}

const state = (x: Any) => JSON.stringify([x.codex, x.covenant, x.player.hand, x.player.hp, x.inventory.owned ?? null, [...x.stats.mods ?? []]]);

describe('the residents of the castles in a whole Game (#1283)', () => {
  const T = { timeout: 90_000 };

  it('places nobody near the start, and all ten once over the four castles', T, async () => {
    const x = await calmGame() as Any;
    expect(residents(x)).toHaveLength(0);
    const met: string[] = [];
    for (const castle of ['port', 'mountain', 'ice', 'desert']) {
      visit(x, castle);
      const here = residents(x);
      expect(here.map(e => e.def).sort()).toEqual(CASTLE_HOMES.filter(h => h.castle === castle).map(h => h.id).sort());
      for (const e of here) {
        expect([e.faction, e.room, x.actors.get(e.id) === e]).toEqual(['neutral', -1, true]);
        met.push(e.def);
      }
      leave(x);
      expect(residents(x)).toHaveLength(0);
      for (const e of here) expect(x.actors.get(e.id)).toBeUndefined();
    }
    expect(x.rng.root).toBe((await calmGame() as Any).rng.root);
    expect(met.sort()).toEqual(CASTLE_HOMES.map(h => h.id).sort());
  });

  it('is never harmed, never hostile, and opens no exchange and no progress', T, async () => {
    const x = await calmGame() as Any;
    const first = vi.spyOn(x, 'firstTime'), emit = vi.spyOn(x.bus, 'emit');
    const cards = vi.fn();
    x.hud = new Proxy(x.hud, { get: (t, k) => k === 'presenceCard' ? cards : k === 'presenceOfferCard' || k === 'presenceChoiceCard' ? () => { throw new Error('a resident opened an exchange'); } : t[k] });
    x.input = new Proxy(x.input, { get: (t, k) => k === 'modal' ? false : t[k] });
    const before = state(x);
    for (const castle of ['port', 'mountain', 'ice', 'desert']) {
      visit(x, castle);
      for (const e of residents(x)) {
        const b = e.body;
        const hp = e.hp;
        for (const kind of ['intent', 'explosion', 'fire', 'item', 'cut', 'melee']) {
          expect(x.damageActor(e, 9999, kind, 'test', x.player.id, 1, 0)).toBe(false);
          expect(x.damageActor(e, 9999, kind, 'lava', 'world')).toBe(false);
        }
        x.intentTouch(e.id, 9999, 1, 0, 'intent', 'intent', 'negative', true);
        x.intentTouch(e.id, 5, 1, 0, 'intent', 'intent', 'positive', true);
        x.setFaction(e, 'projection', 'test');
        const [dx, dz] = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([i, k]) => [0, 1].every(h => !x.solid(Math.floor(b.x + i), Math.floor(b.y) + h, Math.floor(b.z + k))))!;
        Object.assign(x.player.body, { x: b.x + dx, y: b.y, z: b.z + dz });
        for (let i = 0; i < 12; i++) x.castleResidents.update(1 / 30, x.player.body);
        x.updatePresences(); x.touchGuards(); x.updateBoundaries(); x.syncTricksterVisibility();
        expect(e.tags.has('met'), e.def).toBe(true);
        x.hearPresences(b.x, b.y + 1, b.z, 'negative');
        expect(e.tags.has('silent'), e.def).toBe(true);
        x.hearPresences(b.x, b.y + 1, b.z, 'positive');
        expect(e.tags.has('silent'), e.def).toBe(false);
        x.enemies.update(1 / 30);
        expect([e.alive, e.hidden, e.hp, e.faction], e.def).toEqual([true, false, hp, 'neutral']);
      }
      leave(x);
    }
    expect(x.pendingPresenceOffer).toBeNull();
    expect(x.pendingPresenceChoice).toBeNull();
    expect(state(x)).toBe(before);
    expect(first.mock.calls.filter(c => c[0] === 'bestiary')).toHaveLength(0);
    expect(emit.mock.calls.filter(c => c[0] === 'presenceMet')).toHaveLength(0);
    const said = cards.mock.calls.map(c => c[1][0] as string);
    for (const h of CASTLE_HOMES) if (h.greeting.length) expect(said.filter(l => l === h.greeting[0])).toHaveLength(1);
    expect(said.filter(l => l.startsWith('presence.boundary'))).toHaveLength(0);
  });

  it('moves the body the renderer reads, and lets the player pass', T, async () => {
    const g = await calmGame(), x = g as Any;
    visit(x, 'port', 20);
    const stand = { ...x.player.body };
    const e = residents(x).find(q => q.def === 'child')!;
    let fastest = 0;
    for (let i = 0; i < 1200; i++) {
      Object.assign(x.player.body, stand);
      g.step();
      fastest = Math.max(fastest, Math.hypot(e.body.vx, e.body.vz));
    }
    expect(fastest).toBeCloseTo(1.3, 1);
    Object.assign(x.player.body, { x: e.body.x + 0.1, y: e.body.y, z: e.body.z });
    x.pushPresences();
    expect(Math.hypot(x.player.body.x - e.body.x, x.player.body.z - e.body.z)).toBeLessThan(1);
  });

  it('writes nothing in the save, changes no run stream, and is home again on Continue', T, async () => {
    const { Game } = await import('../src/game/game');
    const g = await calmGame(), x = g as Any;
    const plain = g.snapshot(1000) as RunSnapshot;
    const at = { ...x.player.body };
    for (const castle of ['port', 'mountain', 'ice', 'desert']) {
      visit(x, castle);
      for (let i = 0; i < 300; i++) x.castleResidents.update(1 / 30, x.player.body);
      if (castle !== 'desert') leave(x);
    }
    expect(residents(x)).toHaveLength(2);
    Object.assign(x.player.body, at);
    const saved = g.snapshot(1000) as RunSnapshot;
    expect(saved).toEqual(plain);
    const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ'), y = h as Any;
    expect(h.resume(decodeRunSnapshot(encodeRunSnapshot(saved))!)).toEqual({ ok: true });
    expect(residents(y)).toHaveLength(0);
    expect(h.snapshot(1000)).toEqual(saved);
    visit(y, 'port');
    expect(residents(y).map(e => e.def).sort()).toEqual(['child', 'gardener', 'mender']);
    expect(y.enemies.list.filter((e: Any) => e.alive && e.def === 'gardener' && e.tags.has('presence')).length).toBeLessThanOrEqual(1);
  });
});
