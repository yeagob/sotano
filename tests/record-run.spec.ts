import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  const noop = () => undefined;
  const ctx: unknown = new Proxy(function () { return undefined; }, {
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
vi.mock('../src/game/illumination-finale', async () => (await S())());

import { defaultMeta, loadMeta } from '../src/game/meta';
import { ITEM_BY_ID } from '../src/content/items';
import { MAT } from '../src/content/materials';
import { PART_BY_ID } from '../src/content/parts';
import { POTIONS } from '../src/content/potions';
import { GEN_VERSION, encodeSeed } from '../src/core/seed';
import { calmRefusal } from '../src/save/run-calm';
import { encodeSave } from '../src/save/file';

type Any = any;
const OUT = process.env.RECORD_OUT ?? '';
const SEED = encodeSeed(42);
const PRACTICES = ['gratitude', 'boxbreathing', 'deepfocus', 'kaizen', 'flow', 'shield'];
const DEEPEST = 3;

async function start(): Promise<Any> {
  const { Game } = await import('../src/game/game');
  const text = JSON.stringify(defaultMeta());
  const store = { read: () => text, write: () => undefined };
  const g = new Game({} as HTMLCanvasElement, SEED, { meta: loadMeta(store as Any), store } as Any) as Any;
  g.runId = 'a1b2c3d4';
  return g;
}

function settled(g: Any): Any {
  for (let i = 0; i < 900; i++) {
    if (calmRefusal(g.calmView()) === null) break;
    g.step();
  }
  expect(calmRefusal(g.calmView())).toBeNull();
  return g.snapshot(1_700_000_000_000);
}

async function write(name: string, snapshot: Any) {
  const run = { runVersion: snapshot.header.runVersion, genVersion: snapshot.header.genVersion, snapshot: { ...snapshot, egoJournal: undefined } };
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, `g${GEN_VERSION}-${name}.rootsave`), await encodeSave({ meta: defaultMeta(), photos: { v: 1, photos: [] }, run } as Any));
}

it('records a run just begun', { timeout: 300000 }, async () => {
  await write('fresh', settled(await start()));
});

it('records a run on floor 3', { timeout: 300000 }, async () => {
  const g = await start();
  settled(g);
  for (const id of PRACTICES) if (ITEM_BY_ID.has(id)) g.grant(id);
  const met = new Set<string>();
  for (let k = 1; k <= DEEPEST; k++) {
    g.enterFloor(k, g.player.body);
    const f = g.floors.get(k), arena = f.rooms.find((r: Any) => r.type === 'boss');
    if (k < DEEPEST) {
      g.bossRooms.set(k, { room: arena.id, wake: 0, spawned: true, defeated: true, rewarded: true, t: 0, open: true, warned: true, dust: 0, asked: false, lift: true, allyThisRun: true });
      Object.assign(g.roomState.get(arena.id), { cleared: true, started: true });
    }
    const being = g.enemies.list.find((e: Any) => e.alive && e.tags.has('presence') && !['listener', 'gardener'].includes(e.def) && f.rooms.some((r: Any) => r.id === e.room));
    if (being && !met.size) { g.meet?.(being); met.add(being.def); g.releasePresence?.(being); }
  }
  g.allies.record('boss', 'impostor');
  g.allies.record('projection', 'doubt');
  const p = g.player, f = g.floors.get(DEEPEST);
  p.spawnAt(...f.spawn);
  g.depth = g.groundBand = DEEPEST;
  p.hp = 3; p.keys = 4; p.bombs = 5;
  p.layers = [{ kind: 'stone', hp: 2 }];
  p.hand = [MAT.stone, PART_BY_ID.values().next().value, { potion: Object.keys(POTIONS)[0] }];
  g.heardLesson = true;
  if ('cloudWins' in g) { g.cloudWins = ['panda']; g.cloudGifts = ['self-distancing']; g.grant('self-distancing'); }
  const [x, y, z] = f.spawn.map(Math.floor);
  g.dw.set(x + 1, y, z, MAT.crate);
  g.dw.set(x, y - 1, z + 1, 0);
  g.playStart = g.time - 1234;
  await write('deep', settled(g));
});
