// A positive intention that hits a print on the photo wall opens that photo, enlarged, and deletes nothing (issue #500).
// A real Game built in Node, with the render, WebGL, the DOM, input and audio stubbed as in save-game-roundtrip.test.ts.
// The HUD is a fake that records the open; the wall's geometry (printFrame, printHit) is the real one.

import { describe, expect, it, vi } from 'vitest';

const probe = vi.hoisted(() => ({ opened: [] as string[] }));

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
// the board draws nothing here; its geometry (printFrame, printHit) is the real module's
vi.mock('../src/render/photo-board', async (orig) => {
  const { stub } = await import('./helpers/stub');
  return { ...(await orig<typeof import('../src/render/photo-board')>()), PhotoBoard: class { constructor() { return stub(); } } };
});
vi.mock('../src/render/photo-capture', async () => (await S())());
vi.mock('../src/render/tablets', async () => (await S())({ currentVoice: () => ({ lang: 'en' }), panelImages: { preloadPage: () => Promise.resolve() } }));
vi.mock('../src/render/wind-view', async () => (await S())());
vi.mock('../src/render/worm-view', async () => (await S())());
vi.mock('../src/sky/render/meditation-sky', async () => (await S())({ STAR_DIM: 0 }));
vi.mock('../src/input/input', async () => (await S())({ activeDevice: () => 'keyboard', onDeviceChange: () => undefined }));
vi.mock('../src/input/touch', async () => (await S())());
vi.mock('../src/input/fullscreen-button', async () => (await S())());
// the HUD: every method is a stub, except the one this test watches (a wall print opened)
vi.mock('../src/game/hud', async () => {
  const { stub, stubModule } = await import('./helpers/stub');
  class Hud {
    screenOpen = false;
    bannerOpen = false;
    constructor() { return new Proxy(this, { get: (t, k, r) => (k in t ? Reflect.get(t, k, r) : stub()) }); }
    openWallGrid(_g: unknown, id: string) { probe.opened.push(id); }
  }
  return stubModule({ Hud });
});
vi.mock('../src/realms/spinner', async () => (await S())());
vi.mock('../src/audio/sfx', async () => (await S())());
vi.mock('../src/audio/music', async () => (await S())());
vi.mock('../src/audio/meditation', async () => (await S())());
vi.mock('../src/audio/meditation-voice', async () => (await S())({ clipUrl: () => '' }));
vi.mock('../src/audio/sky', async () => (await S())());
vi.mock('../src/game/book-download', async () => (await S())());

type Any = any;

describe('a positive intention on a print of the photo wall (issue #500)', () => {
  it('opens the photo it hits, enlarged, and deletes nothing; other intentions and other places do nothing', { timeout: 120000 }, async () => {
    const { Game } = await import('../src/game/game');
    const { photoBoardPx, printFrame } = await import('../src/render/photo-board');
    const g = new Game({} as HTMLCanvasElement, 'ABCD-EFGH');
    const x = g as Any;
    const SRC = 'data:image/jpeg;base64,AAAA';
    for (const id of ['a', 'b', 'c']) expect(x.album.add({ id, floor: 1, at: 1, src: SRC })).not.toBeNull();
    const m = x.photoMount;
    expect(m).toBeTruthy();
    expect(x.photoBlocks.length).toBeGreaterThan(0);
    const { w: W, h: H } = photoBoardPx();

    /** The world point on the wall's face under a canvas point of the board, the way a shot meets it. */
    const onWall = (u: number, v: number) => ({ x: m.x + m.w / 2 - u / W * m.w, y: m.y + m.h / 2 - v / H * m.h });
    const shot = (p: { x: number; y: number }, polarity = 'positive', nz = -1) => {
      // the block the shot meets is the wall's own block, in front of the board (z0 + 7); its face points at the player (-z)
      x.bus.emit('intentHit', { kind: 'block', target: -1, x: p.x, y: p.y, z: Math.ceil(m.z) + 0.5, nx: 0, ny: 0, nz, vx: 0, vy: 0, vz: 1, intent: { polarity } });
    };
    const centreOf = (id: string) => {
      const f = printFrame(x.album.find(id)!.slot, W, H);
      return onWall(f.x + f.w / 2, f.y + f.h / 2);
    };

    // a negative intention on the print, a shot from behind the board, and a hit on the margin: none opens a photo
    shot(centreOf('b'), 'negative');
    shot(centreOf('b'), 'positive', 1);
    expect(probe.opened).toEqual([]);
    // a shot on the margin opens the nearest print (issue #529): one photo, and nothing is deleted
    shot(onWall(2, 2));
    expect(probe.opened.length).toBe(1);
    probe.opened.length = 0;

    // the positive intention on print b opens b, and nothing is deleted
    shot(centreOf('b'));
    expect(probe.opened).toEqual(['b']);
    expect(x.album.count).toBe(3);
    expect(['a', 'b', 'c'].every(id => x.album.find(id))).toBe(true);

    // another print opens its own photo; the others stay
    shot(centreOf('a'));
    expect(probe.opened).toEqual(['b', 'a']);
    expect(x.album.count).toBe(3);

    // while an information banner is up, the wall does not open a photo under it
    x.hud.bannerOpen = true;
    shot(centreOf('c'));
    x.hud.bannerOpen = false;
    expect(probe.opened).toEqual(['b', 'a']);
    expect(x.album.count).toBe(3);
  });

  it('a hit exactly on the board face, or a hair short of it (float rounding), opens the print (issue #500 review)', { timeout: 120000 }, async () => {
    const { Game } = await import('../src/game/game');
    const { photoBoardPx, printFrame } = await import('../src/render/photo-board');
    const g = new Game({} as HTMLCanvasElement, 'ABCD-EFGH');
    const x = g as Any;
    expect(x.album.add({ id: 'a', floor: 1, at: 1, src: 'data:image/jpeg;base64,AAAA' })).not.toBeNull();
    const m = x.photoMount;
    const z0 = Math.ceil(m.z) - 7; // the board's block is the cell z0 + 7; its face toward the player is at z0 + 7
    const { w: W, h: H } = photoBoardPx();
    const f = printFrame(x.album.find('a')!.slot, W, H);
    const u = f.x + f.w / 2, v = f.y + f.h / 2;
    const px = m.x + m.w / 2 - u / W * m.w, py = m.y + m.h / 2 - v / H * m.h;
    const hitAt = (z: number) => x.bus.emit('intentHit', { kind: 'block', target: -1, x: px, y: py, z, nx: 0, ny: 0, nz: -1, vx: 0, vy: 0, vz: 1, intent: { polarity: 'positive' } });
    const before = probe.opened.length;

    hitAt(z0 + 7);
    expect(probe.opened.slice(before)).toEqual(['a']);

    hitAt(z0 + 7 - 1e-9);
    expect(probe.opened.slice(before)).toEqual(['a', 'a']);
    expect(x.album.count).toBe(1);
  });

  it('a negative intention on the board does not damage it: its blocks, the wall and the prints stay (PHOTOS §5)', { timeout: 120000 }, async () => {
    const { Game } = await import('../src/game/game');
    const g = new Game({} as HTMLCanvasElement, 'ABCD-EFGH');
    const x = g as Any;
    expect(x.album.add({ id: 'a', floor: 1, at: 1, src: 'data:image/jpeg;base64,AAAA' })).not.toBeNull();
    const cells: [number, number, number][] = x.photoBlocks.slice();
    expect(cells.length).toBeGreaterThan(0);
    const before = cells.map(([a, b, c]) => x.world.get(a, b, c));

    // a strong negative intention (mining 1e6) on every board block: each refuses, as it does for the kitchen
    for (const [a, b, c] of cells) expect(x.intentHitsBlock({ x: a, y: b, z: c, nx: 0, ny: 0, nz: -1 }, 1e6, 'negative')).toBe(false);

    expect(cells.map(([a, b, c]) => x.world.get(a, b, c))).toEqual(before);
    expect(x.photoBlocks).toEqual(cells);
    expect(x.photoMount).toBeTruthy();
    expect(x.album.count).toBe(1);
  });
});
