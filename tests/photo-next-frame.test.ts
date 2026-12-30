// The photo waits for the block-break effects of its press (issue #1090). The shutter's sound, flash and toast fire at the
// press; the capture waits until the break effects alive at the press have ended (their real lifetimes: the particles
// are the real Particles class here, not a stub), or until the 1.0 s cap, whichever comes first. The automatic camera of
// a toll hole waits the same way. A real Game built in Node, as in photo-wall-intention.test.ts: the render, WebGL, the
// DOM, input and audio are stubbed. The capture is a counting stub; the HUD records its flash and toast.

import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { HEART } from '../src/entities/actors';
import { createBus } from '../src/game/events';
import { StatSheet } from '../src/core/stats';
import { PhotoAlbum } from '../src/game/polaroid';
import { noStore } from '../src/game/meta';
import { Particles } from '../src/render/particles';
import { AIR, MAT } from '../src/content/materials';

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
// the opening of a hole is a stand-in: the timing of the photo is what these tests read, not the floor's geometry
vi.mock('../src/world/floor', async (orig) => ({ ...(await orig<typeof import('../src/world/floor')>()), openHole: vi.fn() }));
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
vi.mock('../src/audio/sfx', async () => (await S())({ sfx3: { shutter: probe.shutter, photoGone: () => undefined, rumble: () => undefined, rareBreath: () => undefined, rareRoots: () => undefined, rareWonder: () => undefined } }));
vi.mock('../src/audio/music', async () => (await S())());
vi.mock('../src/audio/meditation', async () => (await S())());
vi.mock('../src/audio/meditation-voice', async () => (await S())({ clipUrl: () => '' }));
vi.mock('../src/audio/sky', async () => (await S())());
vi.mock('../src/game/book-download', async () => (await S())());

type Any = any;

async function realGame(): Promise<Any> {
  const { Game } = await import('../src/game/game');
  return new Game({} as HTMLCanvasElement, 'ABCD-EFGH') as Any;
}

/** One real frame, as frame() runs it: the world moves on (simulate), then the world is drawn (drawWorld). */
function frame(x: Any, dt = 0.05) {
  x.simulate(dt);
  x.drawWorld(dt, true);
}

function resetProbe() {
  probe.captures.length = 0; probe.shutter.mockClear(); probe.flash.mockClear(); probe.toast.mockClear();
}

describe('the shutter takes the photo once its break effects have settled (issue #1090)', () => {
  it('the press plays its cues at once, and the press frame does not take the photo', { timeout: 120000 }, async () => {
    const x = await realGame();
    resetProbe();
    x.enterPhoto('key');
    x.camera.position.set(1, 2, 3);

    expect(x.shutter()).toBe(true);
    expect(probe.shutter).toHaveBeenCalledTimes(1);
    expect(probe.flash).toHaveBeenCalledTimes(1);
    expect(probe.toast).toHaveBeenCalledTimes(1);
    expect(probe.toast).toHaveBeenCalledWith('toast.photo.taken');
    expect(x.photo).toBeNull();

    // the press frame is drawn: it only arms the photo
    x.drawWorld(0.016, true);
    expect(probe.captures).toHaveLength(0);
    expect(x.album.count).toBe(0);

    // with no break effect alive at the press, the next frame takes it, once
    frame(x);
    expect(probe.captures).toHaveLength(1);
    expect(probe.captures[0].renderer).toBe(x.renderer);
    expect(x.album.count).toBe(1);
    frame(x);
    expect(probe.captures).toHaveLength(1);
    expect(probe.shutter).toHaveBeenCalledTimes(1);
    expect(probe.flash).toHaveBeenCalledTimes(1);
    expect(probe.toast).toHaveBeenCalledTimes(1);
  });

  it.each([[MAT.stone, false], [MAT.affirmedcrate, false], [MAT.affirmedcrate, true]])('a block-break effect of material %i (opened=%s) alive at the press holds the photo until the effect has ended', { timeout: 120000 }, async (material, opening) => {
    const x = await realGame();
    resetProbe();
    x.enterPhoto('key');
    x.camera.position.set(1, 2, 3);
    // a real break: the block's chips are real particles with their own lifetimes
    x.world.set(4, 4, 4, material);
    expect(x.world.get(4, 4, 4)).toBe(material);
    expect(opening ? x.intentHitsBlock({ x:4,y:4,z:4,nx:0,ny:0,nz:1 },4,'positive') : x.breakBlock(4, 4, 4, 'hit', 'test', false)).toBe(true);
    expect(x.world.get(4, 4, 4)).toBe(AIR);
    const effects = opening ? x.particles.crateOpenings.list : x.particles.list;
    expect(effects.length).toBeGreaterThan(0);
    if (opening) expect(effects).toHaveLength(1);
    else if (material === MAT.affirmedcrate) expect(effects.filter((p: { len?: number }) => p.len)).toHaveLength(12);
    const breakParticles = effects.slice();
    const breakStamps: number[] = opening ? [] : breakParticles.map((p: { stamp: number }) => p.stamp);
    if (!opening) expect(new Set(breakStamps).size).toBe(breakParticles.length);
    const lastLife = Math.max(...breakParticles.map((p: { life: number }) => p.life));

    const pressAt: number = x.time;
    x.shutter();
    x.drawWorld(0.016, true);
    const settle: number = x.pendingShot.settleAt;
    expect(settle).toBeGreaterThan(x.time);
    expect(settle).toBeCloseTo(pressAt + lastLife, 9);

    // the frames run until the photo is taken: it is taken on the first frame at or after the end of the effect
    let frames = 0;
    while (probe.captures.length === 0 && frames++ < 100) frame(x);
    expect(probe.captures).toHaveLength(1);
    expect(frames).toBeGreaterThan(1);
    expect(x.time).toBeGreaterThanOrEqual(settle - 1e-9);
    expect(x.time - 0.05).toBeLessThan(settle);
    if (opening) expect(breakParticles.every((p: unknown) => !x.particles.crateOpenings.list.includes(p))).toBe(true);
    else expect(x.particles.list.every((p: { stamp: number }) => !breakStamps.includes(p.stamp))).toBe(true);
    expect(pressAt).toBeLessThanOrEqual(x.time);
    expect(x.album.count).toBe(1);
    expect(probe.shutter).toHaveBeenCalledTimes(1);
  });

  it('the cap of 1.0 s takes the photo even if an effect is still alive', { timeout: 120000 }, async () => {
    const x = await realGame();
    resetProbe();
    x.enterPhoto('key');
    x.camera.position.set(4, 5, 6);
    // a break effect that outlives the cap (synthetic: no real effect lasts past 1.0 s)
    x.noteBreakFx(5);
    const t0: number = x.time;

    x.shutter();
    x.drawWorld(0.016, true);
    expect(x.pendingShot.settleAt).toBeCloseTo(t0 + 1.0, 9);

    let frames = 0;
    while (probe.captures.length === 0 && frames++ < 100) frame(x);
    expect(probe.captures).toHaveLength(1);
    expect(x.time - t0).toBeGreaterThanOrEqual(1.0 - 1e-9);
    expect(x.time - t0).toBeLessThan(1.0 + 0.05 + 1e-9);
    // the photo keeps the press pose, not the pose of the frame it is taken on
    expect(probe.captures[0].pos).toEqual([4, 5, 6]);
    expect(x.album.count).toBe(1);
  });

  it('a floor change clears the pending shot but keeps the pending toll camera (owner decision, #1090)', { timeout: 120000 }, async () => {
    const x = await realGame();
    resetProbe();
    x.enterPhoto('key');
    x.noteBreakFx(5);
    x.shutter();
    x.drawWorld(0.016, true);
    x.pendingToll = { floor: 1, settleAt: x.time + 0.5 };
    expect(x.pendingShot).not.toBeNull();

    // the floor's carving and activation are stand-ins: the floor change is what the test reads
    x.carve = () => undefined;
    x.activate = () => undefined;
    x.enterFloor(1, { x: 0, y: 0, z: 0 });
    expect(x.pendingShot).toBeNull();
    expect(x.pendingToll).not.toBeNull();

    for (let i = 0; i < 4; i++) frame(x);
    expect(probe.captures).toHaveLength(0);
    expect(x.album.count).toBe(0);
  });

  it('a press with no photo mode open does nothing', { timeout: 120000 }, async () => {
    const x = await realGame();
    resetProbe();
    expect(x.photo).toBeNull();
    expect(x.shutter()).toBe(false);
    x.drawWorld(0.016, true);
    frame(x);
    expect(probe.captures).toHaveLength(0);
    expect(probe.shutter).not.toHaveBeenCalled();
    expect(probe.flash).not.toHaveBeenCalled();
    expect(probe.toast).not.toHaveBeenCalled();
    expect(x.album.count).toBe(0);
  });
});

describe('the automatic toll camera waits for the hole\'s break effects (issue #1090)', () => {
  type Rig = Any;
  /** A run at floor `k` with the hole open to pay, the polaroid held, and the real particles (their lifetimes are real). */
  async function tollRig(k: number): Promise<Rig> {
    const { Game } = await import('../src/game/game');
    const hole = { x: 0, z: 0, size: 2, yTop: 0 };
    const st = { open: false };
    const player = { id: 1, dead: false, hp: 16, layers: [{ kind: 'blue', hp: HEART }, { kind: 'stone', hp: HEART }], hand: [] as unknown[], keys: 2, bombs: 1, body: { x: 0, y: 0, z: 0 }, invulnT: 0 };
    return Object.assign(Object.create(Game.prototype), {
      player, stats: new StatSheet(), st,
      floors: new Map([[k, { hole }]]), bossRooms: new Map([[k, st]]),
      inventory: { items: [], lose: () => undefined, has: () => true },
      album: new PhotoAlbum(noStore), photoSpent: new Set<number>(),
      hud: { setItems: () => undefined, shake: () => undefined, toast: () => undefined },
      particles: new Particles(new THREE.Scene()),
      bus: createBus(),
      dw: {},
      time: 10, breakFxEndsAt: -Infinity, pendingShot: null, pendingToll: null, photo: null, sandbox: null,
      input: { suppress: () => undefined, takePinch: () => undefined, cameraMode: false },
    });
  }
  /** One frame's clock as simulate runs it: the time moves on, the toll camera is checked, then the particles move. */
  function tick(g: Rig, dt = 0.05) {
    g.time += dt;
    g.settleTollPhoto();
    g.particles.update(dt, { x: 0, z: 0 });
  }

  it('the frame the hole opens does not enter photo mode; the camera comes up once the effects are gone', { timeout: 120000 }, async () => {
    const { Game } = await import('../src/game/game');
    const g = await tollRig(1);
    expect(Game.prototype.payToll.call(g, 1, ['layer:1', 'key:0'])).toBe(true);
    // the hole's burst is alive, and the camera is not up on the frame it opens
    expect(g.particles.list.length).toBeGreaterThan(0);
    expect(g.photo).toBeNull();
    const settle: number = g.pendingToll.settleAt;

    let ticks = 0;
    while (!g.photo && ticks++ < 100) tick(g);
    expect(g.photo).toEqual({ floor: 1, reason: 'toll', zoom: 1 });
    expect(ticks).toBeGreaterThan(1);
    expect(g.time).toBeGreaterThanOrEqual(settle - 1e-9);
    expect(g.time - 0.05).toBeLessThan(settle);
    expect(g.pendingToll).toBeNull();
  });

  it('the 1.0 s cap brings the toll camera up even if an effect is still alive', { timeout: 120000 }, async () => {
    const { Game } = await import('../src/game/game');
    const g = await tollRig(1);
    g.noteBreakFx(5);
    const t0: number = g.time;
    expect(Game.prototype.payToll.call(g, 1, ['layer:1', 'key:0'])).toBe(true);
    expect(g.pendingToll.settleAt).toBeCloseTo(t0 + 1.0, 9);

    let ticks = 0;
    while (!g.photo && ticks++ < 100) tick(g);
    expect(g.photo).toEqual({ floor: 1, reason: 'toll', zoom: 1 });
    expect(g.time - t0).toBeGreaterThanOrEqual(1.0 - 1e-9);
    expect(g.time - t0).toBeLessThan(1.0 + 0.05 + 1e-9);
  });
});
