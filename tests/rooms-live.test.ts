import { afterAll, describe, expect, it, vi } from 'vitest';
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

import { mkdirSync, writeFileSync } from 'node:fs';
import { FLOOR_DESIGNS } from '../src/content/floors';
import { encodeSeed } from '../src/core/seed';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { RoomMatch, type LiveReport } from './helpers/rooms/live';
import { versionsOn } from './helpers/rooms/sample';

const listed = (name: string) => (process.env[name] ?? '').split(',').filter(Boolean);
const only = new Set(listed('ROOMS')), wanted = listed('ROOM_FLOORS').map(Number), out = process.env.ROOM_REPORT;
const floors = (wanted.length ? wanted : FLOOR_DESIGNS.map(d => d.floor)).filter(k => versionsOn(k, only).length);
const reports: LiveReport[] = [];

function store(): MetaStore {
  return { text: JSON.stringify(defaultMeta()), read() { return this.text; }, write(t: string) { this.text = t; } } as MetaStore & { text: string };
}

describe.runIf(process.env.ROOM_LIVE)('every room in the live game', () => {
  for (const k of floors) it(`floor ${k}`, { timeout: 3600000 }, async () => {
    const { Game } = await import('../src/game/game');
    const saved = store();
    const match = new RoomMatch(new Game({} as HTMLCanvasElement, encodeSeed(1), { meta: loadMeta(saved), store: saved }));
    const found = match.playFloor(k, only);
    reports.push(...found.reports);
    expect(found.missing, 'rooms that never came out').toEqual([]);
    expect(found.reports.filter(r => r.fails.length).map(r => `${r.id}: ${r.fails.join(' | ')}`)).toEqual([]);
  });
});

afterAll(() => {
  if (!out) return;
  mkdirSync(out, { recursive: true });
  for (const k of new Set(reports.map(r => r.floor))) writeFileSync(`${out}/floor-${k}.json`, JSON.stringify(reports.filter(r => r.floor === k), null, 1));
});
