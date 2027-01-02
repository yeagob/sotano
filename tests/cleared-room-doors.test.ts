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

import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';

type Any = any

const T = { timeout: 120000 };

async function game(seed: string) {
  const { Game } = await import('../src/game/game');
  const store: MetaStore & { text: string | null } = {
    text: JSON.stringify(defaultMeta()), read() { return this.text; }, write(s: string) { this.text = s; },
  };
  const g = new Game({} as HTMLCanvasElement, seed, { meta: loadMeta(store), store });
  return g as Any;
}

function stand(g: Any, room: Any) {
  g.player.spawnAt(room.hx + 6.5, room.y0 + 1, room.hz + 3.5);
  g.room = g.player.room = room.id;
  tick(g);
}

function tick(g: Any) {
  g.updateCombat(0);
  g.updateChallenges(0);
  g.settleDoors();
}

function clear(g: Any, room: Any) {
  const st = g.roomState.get(room.id);
  st.wave = st.waves.length - 1;
  st.queue = [];
  tick(g);
}

const doorsOf = (g: Any, room: Any) => g.doors.list.filter((d: Any) => d.rooms.includes(room.id));
const fights = (r: Any) => r.enemies.length > 0 && (r.type === 'normal' || r.type === 'path');

function pair(g: Any, a: (r: Any) => boolean, b: (r: Any) => boolean) {
  for (const d of g.doors.list) {
    if (d.locked) continue;
    const [p, q] = d.rooms.map((id: number) => g.rooms.get(id));
    if (a(p) && b(q)) return { door: d, a: p, b: q };
    if (a(q) && b(p)) return { door: d, a: q, b: p };
  }
  throw new Error('no such pair of rooms');
}

describe('a room with nothing left to fight opens every door it has', () => {
  it('opens the door it shares with a fight the player left through the wall', T, async () => {
    const g = await game('ABCD-EFGH');
    g.activate(1);
    const { door, a, b } = pair(g, fights, fights);
    stand(g, b);
    clear(g, b);
    expect(doorsOf(g, b).some((d: Any) => d.sealed)).toBe(false);

    stand(g, a);
    expect(door.sealed).toBe(true);

    stand(g, b);
    expect(doorsOf(g, b).some((d: Any) => d.sealed)).toBe(false);
    g.doors.update(1, g.player.body.x, g.player.body.y, g.player.body.z, 0.3, 1.8, () => true);
    expect(door.open).toBe(1);

    stand(g, a);
    expect(doorsOf(g, a).every((d: Any) => d.sealed)).toBe(true);
  });

  it('opens every door when it is cleared after the fight next door began', T, async () => {
    const g = await game('ABCD-EFGH');
    g.activate(1);
    const { door, a, b } = pair(g, fights, fights);
    stand(g, a);
    stand(g, b);
    expect(door.sealed).toBe(true);
    clear(g, b);
    expect(g.roomState.get(a.id).cleared).toBe(false);
    expect(doorsOf(g, b).some((d: Any) => d.sealed)).toBe(false);
  });

  it('opens every door of a room befriended in an earlier run, entered through the wall from a live fight', T, async () => {
    const g = await game('ABCD-EFGH');
    g.activate(1);
    const { door, a, b } = pair(g, fights, fights);
    stand(g, a);
    expect(door.sealed).toBe(true);
    g.keeper.roomAllied = () => true;
    g.visitTreeRoom(b);
    stand(g, b);
    expect(g.roomState.get(a.id).cleared).toBe(false);
    expect(doorsOf(g, b).some((d: Any) => d.sealed)).toBe(false);
  });

  it('clears a room whose last projections were killed next door, and brings back those still alive there', T, async () => {
    const g = await game('ABCD-EFGH');
    g.activate(1);
    const { a, b } = pair(g, fights, fights);
    stand(g, a);
    const st = g.roomState.get(a.id);
    st.wave = st.waves.length - 1;
    st.queue = [];
    const spawn = () => g.spawnEnemy(a.enemies[0], a, 0, b.hx + 6.5, b.y0 + 1, b.hz + 3.5);
    const stray = spawn();
    tick(g);
    expect(st.cleared).toBe(false);

    g.roomWatch = { tick: () => true };
    g.solid = (_x: number, y: number) => y < a.y0;
    tick(g);
    expect(stray.body.x).toBeGreaterThan(a.x0);
    expect(stray.body.x).toBeLessThan(a.x0 + a.w);
    expect(stray.body.z).toBeGreaterThan(a.z0);
    expect(stray.body.z).toBeLessThan(a.z0 + a.d);
    expect(st.cleared).toBe(false);

    stand(g, b);
    Object.assign(stray.body, { x: b.hx + 6.5, z: b.hz + 3.5 });
    g.enemies.kill(stray);
    tick(g);
    expect(st.cleared).toBe(true);
    stand(g, a);
    expect(doorsOf(g, a).some((d: Any) => d.sealed)).toBe(false);
  });

  it('a boss still standing shuts its doors again when the player comes back', T, async () => {
    const g = await game('ABCD-EFGH');
    g.activate(1);
    const { door, a, b } = pair(g, r => r.type === 'boss' && r.floor === 1, r => r.type !== 'boss');
    g.enterBossRoom(a);
    stand(g, a);
    expect(door.sealed).toBe(true);
    g.bossRooms.get(a.floor).spawned = true;
    g.roomState.get(b.id).cleared = true;
    stand(g, b);
    expect(door.sealed).toBe(false);
    stand(g, a);
    expect(door.sealed).toBe(true);
  });
});
