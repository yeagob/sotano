// The shutter takes the photo one rendered frame after the press (issue #1090), so the block-break effects of the press
// frame are gone from the photo and the hole stays. A real Game built in Node, as in photo-wall-intention.test.ts: the
// render, WebGL, the DOM, input and audio are stubbed. The capture is a counting stub; the HUD records its flash and toast.

import { describe, expect, it, vi } from 'vitest';

const probe = vi.hoisted(() => ({
  captures: [] as { renderer: unknown; pos: [number, number, number] }[],
  shutter: vi.fn(),
  flash: vi.fn(),
  toast: vi.fn(),
}));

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
vi.mock('../src/render/photo-board', async () => {
  const { stub } = await import('./helpers/stub');
  return { ...(await import('../src/render/photo-board')), PhotoBoard: class { constructor() { return stub(); } } };
});
// the capture: a counting stub that records the renderer and the camera position it was given
vi.mock('../src/render/photo-capture', async () => (await S())({
  capturePhoto: (renderer: unknown, _scene: unknown, camera: { position: { x: number; y: number; z: number } }) => {
    const { x, y, z } = camera.position;
    probe.captures.push({ renderer, pos: [x, y, z] });
    return 'data:image/jpeg;base64,AAAA';
  },
}));
vi.mock('../src/render/tablets', async () => (await S())({ currentVoice: () => ({ lang: 'en' }), panelImages: { preloadPage: () => Promise.resolve() } }));
vi.mock('../src/render/wind-view', async () => (await S())());
vi.mock('../src/render/worm-view', async () => (await S())());
vi.mock('../src/sky/render/meditation-sky', async () => (await S())({ STAR_DIM: 0 }));
vi.mock('../src/input/input', async () => (await S())({ activeDevice: () => 'keyboard', onDeviceChange: () => undefined }));
vi.mock('../src/input/touch', async () => (await S())());
vi.mock('../src/input/fullscreen-button', async () => (await S())());
// the HUD: every method is a stub, except the flash and the toast this test counts
vi.mock('../src/game/hud', async () => {
  const { stub, stubModule } = await import('./helpers/stub');
  class Hud {
    screenOpen = false;
    bannerOpen = false;
    flash(color: number) { probe.flash(color); }
    toast(key: string) { probe.toast(key); }
    constructor() { return new Proxy(this, { get: (t, k, r) => (k in t ? Reflect.get(t, k, r) : stub()) }); }
  }
  return stubModule({ Hud });
});
vi.mock('../src/realms/spinner', async () => (await S())());
vi.mock('../src/audio/sfx', async () => (await S())({ sfx3: { shutter: probe.shutter, photoGone: () => undefined } }));
vi.mock('../src/audio/music', async () => (await S())());
vi.mock('../src/audio/meditation', async () => (await S())());
vi.mock('../src/audio/meditation-voice', async () => (await S())({ clipUrl: () => '' }));
vi.mock('../src/audio/sky', async () => (await S())());
vi.mock('../src/game/book-download', async () => (await S())());

type Any = any;

describe('the shutter takes the photo on the frame after the press (issue #1090)', () => {
  it('the press plays its cues at once, and the photo is taken one rendered frame later', { timeout: 120000 }, async () => {
    const { Game } = await import('../src/game/game');
    const x = new Game({} as HTMLCanvasElement, 'ABCD-EFGH') as Any;
    probe.captures.length = 0; probe.shutter.mockClear(); probe.flash.mockClear(); probe.toast.mockClear();
    x.enterPhoto('key');
    expect(x.photoMode).toBe(true);
    x.camera.position.set(1, 2, 3);

    expect(x.shutter()).toBe(true);
    // the press frame: the sound, the flash and the toast fire; no photo yet, photo mode is closed
    expect(probe.shutter).toHaveBeenCalledTimes(1);
    expect(probe.flash).toHaveBeenCalledTimes(1);
    expect(probe.toast).toHaveBeenCalledWith('toast.photo.taken');
    expect(probe.toast).toHaveBeenCalledTimes(1);
    expect(x.photoMode).toBe(false);
    expect(x.album.count).toBe(0);
    expect(probe.captures).toHaveLength(0);

    // the press frame is drawn: the photo is still not taken on it
    x.drawWorld(0.016, true);
    expect(probe.captures).toHaveLength(0);
    expect(x.album.count).toBe(0);

    // the next rendered frame takes the photo, once, with the renderer, and adds it to the album
    x.drawWorld(0.016, true);
    expect(probe.captures).toHaveLength(1);
    expect(probe.captures[0].renderer).toBe(x.renderer);
    expect(x.album.count).toBe(1);
    x.drawWorld(0.016, true);
    expect(probe.captures).toHaveLength(1);
    expect(x.album.count).toBe(1);
    // the cues were not repeated by the capture
    expect(probe.shutter).toHaveBeenCalledTimes(1);
    expect(probe.flash).toHaveBeenCalledTimes(1);
  });

  it('the photo keeps the camera pose of the press, not the pose of the frame it is taken on', { timeout: 120000 }, async () => {
    const { Game } = await import('../src/game/game');
    const x = new Game({} as HTMLCanvasElement, 'ABCD-EFGH') as Any;
    probe.captures.length = 0;
    x.enterPhoto('key');
    x.camera.position.set(4, 5, 6);
    x.shutter();
    x.camera.position.set(40, 50, 60);
    x.drawWorld(0.016, true);
    x.drawWorld(0.016, true);
    expect(probe.captures.map(c => c.pos)).toEqual([[4, 5, 6]]);
  });

  it('a press with no photo mode open does nothing', { timeout: 120000 }, async () => {
    const { Game } = await import('../src/game/game');
    const x = new Game({} as HTMLCanvasElement, 'ABCD-EFGH') as Any;
    probe.captures.length = 0; probe.shutter.mockClear(); probe.flash.mockClear(); probe.toast.mockClear();
    expect(x.photoMode).toBe(false);
    expect(x.shutter()).toBe(false);
    x.drawWorld(0.016, true);
    x.drawWorld(0.016, true);
    expect(probe.captures).toHaveLength(0);
    expect(probe.shutter).not.toHaveBeenCalled();
    expect(probe.flash).not.toHaveBeenCalled();
    expect(probe.toast).not.toHaveBeenCalled();
    expect(x.album.count).toBe(0);
  });
});
