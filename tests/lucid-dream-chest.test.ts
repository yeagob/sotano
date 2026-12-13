// A chest opened during a Lucid Dream drops its contents (issue #871). The phase lets the body pass through blocks, but
// the pickups are not phased: a pickup that the chest spits out falls on the world's blocks and rests on them. Before the
// fix the phase's solid test reached the pickups too, so they fell through the world and were removed at y < -10.
// Runs in a whole Game with the render, WebGL, the DOM, input and audio stubbed (as suffocation-game.test.ts does).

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

import { encodeSeed } from '../src/core/seed';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { MAT } from '../src/content/materials';
import { PHASE_SECONDS, PHASE_STATUS, PHASE_CAP } from '../src/game/phase';

const SEED = encodeSeed(42);
const FRAME = 1 / 60;

function memoryStore(): MetaStore { const text = JSON.stringify(defaultMeta()); return { read: () => text, write: () => undefined } as unknown as MetaStore; }

type Any = any; // the test reaches the Game's private parts, as the other game tests do

/** A free cell beside the chest, on the same floor, with air above it: where the body stands to open it. */
function standCell(live: Any, s: Any): [number, number, number] {
  for (let r = 1; r <= 4; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const x = s.x + dx, z = s.z + dz, y = s.y;
    if (live.world.solid(x, y - 1, z) && !live.world.solid(x, y, z) && !live.world.solid(x, y + 1, z) && !live.world.solid(x, y + 2, z)) return [x, y, z];
  }
  throw new Error(`no cell beside the chest at ${s.x},${s.y},${s.z}`);
}

/** Opens a closed free chest of floor 1 from a free cell beside it, and returns the pickups the chest spits out. */
function openChest(live: Any, chest: Any, steps: number) {
  const s = chest.spec;
  const cell = standCell(live, s);
  live.teleport(cell[0] + 0.5, cell[1], cell[2] + 0.5);
  const before = live.pickups.list.length;
  live.step(FRAME);
  expect(chest.opened).toBe(true);
  expect(live.world.get(s.x, s.y, s.z)).toBe(MAT.chestopen);
  for (let i = 0; i < steps; i++) live.step(FRAME);
  const near = (p: Any) => Math.hypot(p.x - (s.x + 0.5), p.z - (s.z + 0.5)) < 4;
  return live.pickups.list.slice(before).filter(near) as Any[];
}

describe('a chest opened in a Lucid Dream drops its contents (issue #871)', () => {
  it('the contents fall onto the blocks and stay there after the phase ends, as with a chest opened without a phase', async () => {
    const { Game } = await import('../src/game/game');
    const live = new Game({} as HTMLCanvasElement, SEED, { meta: loadMeta(memoryStore()), store: memoryStore() }, false) as unknown as Any;
    live.activate(1);
    // a closed free chest of floor 1 that no Sanctuary, landmark or vault guards
    const chests = live.chests as Any[];
    const free = chests.filter(c => !c.opened && !c.spec.guard && !c.spec.meditation && !c.spec.outerId && c.spec.keys === 0);
    expect(free.length).toBeGreaterThanOrEqual(2);

    // the control: a chest opened without a phase drops what it kept onto the floor
    const plain = openChest(live, free[0], 180);
    expect(plain.length).toBeGreaterThan(0);
    for (const p of plain) {
      expect(p.taken, 'a plain chest content is not lost').toBe(false);
      expect(live.world.solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)), 'a plain chest content rests in the air').toBe(false);
    }

    // the lucid dream: the pickup that starts the phase is the same as the item's, the body is beside the next chest
    live.statuses.clear();
    live.grantStatus(PHASE_STATUS, PHASE_SECONDS, { add: true, cap: PHASE_CAP });
    expect(live.phasing).toBe(true);
    const spat = openChest(live, free[1], 60);
    expect(spat.length).toBeGreaterThan(0);
    // two seconds into the phase the contents are still there, in the air
    for (const p of spat) {
      expect(p.taken, 'a content of a chest opened in a phase is not lost').toBe(false);
      expect(live.world.solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)), 'a content of a chest opened in a phase is inside a block').toBe(false);
    }

    // run past the end of the phase: the contents have fallen to the floor and rest on it
    for (let i = 0; i < 300; i++) live.step(FRAME);
    expect(live.phasing).toBe(false);
    for (const p of spat) {
      expect(p.taken, 'a content of a chest opened in a phase is removed after the phase').toBe(false);
      expect(p.y, 'a content of a chest opened in a phase fell through the world').toBeGreaterThan(free[1].spec.y - 2);
      expect(live.world.solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))).toBe(false);
      expect(live.world.solid(Math.floor(p.x), Math.floor(p.y - 0.01), Math.floor(p.z))).toBe(true);
    }
  }, 300000);
});
