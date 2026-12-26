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
import { RESIDENT } from '../src/content/presences/homes';
import { PARTS } from '../src/content/parts';
import { MAT } from '../src/content/materials';
import { HOME_IDS } from '../src/game/home-meetings';
import { followedWay } from '../src/game/guides';
import type { Game as GameT } from '../src/game/game';

type Any = any;
interface Card { name: string; lines: string[]; params?: Record<string, unknown> }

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

function listen(x: Any) {
  const cards: Card[] = [], offers: Any[] = [];
  const own: Any = {
    presenceCard: (name: string, lines: string[], params?: Any, _k?: string, read?: () => void) => { cards.push({ name, lines: [...lines], params }); read?.(); },
    presenceListen: () => undefined, listenReady: true, bannerOpen: false, tollOpen: false, sanctuaryOpen: false,
    presenceOfferCard: (...a: Any[]) => { offers.push(a); }, closePresenceOffer: () => undefined, dismissBanner: () => undefined,
  };
  x.hud = new Proxy(x.hud, { get: (t, k) => k in own ? own[k] : t[k], set: () => true });
  let modal = false;
  x.input = new Proxy(x.input, { get: (t, k) => k === 'modal' ? modal : t[k], set: (_t, k, v) => { if (k === 'modal') modal = v; return true; } });
  return { cards, offers };
}

const residents = (x: Any): Any[] => x.enemies.list.filter((e: Any) => e.alive && e.tags.has(RESIDENT));
const homeOf = (x: Any, id: string) => x.homes().find((h: Any) => h.id === id)!;

function arrive(x: Any, id: string): Any {
  if (id === 'gardener' && !x.tree.isGrown(1)) x.growStory(1);
  const { at } = homeOf(x, id);
  Object.assign(x.player.body, { x: at.x + 12.5, y: at.y, z: at.z + 0.5, vx: 0, vy: 0, vz: 0 });
  x.homeResidents.update(1, x.player.body);
  const e = residents(x).find(q => q.def === id);
  expect(e, id).toBeDefined();
  approach(x, e);
  return e;
}

function approach(x: Any, e: Any) {
  const b = e.body, spots = [];
  for (const r of [1, 1.4, 2]) for (let k = 0; k < 16; k++) spots.push([Math.cos(k * Math.PI / 8) * r, Math.sin(k * Math.PI / 8) * r]);
  for (const [dx, dz] of spots) {
    if ([0, 1].some(h => x.solid(Math.floor(b.x + dx), Math.floor(b.y) + h, Math.floor(b.z + dz)))) continue;
    Object.assign(x.player.body, { x: b.x + dx, y: b.y, z: b.z + dz, vx: 0, vy: 0, vz: 0 });
    const eye = b.y + x.player.eyeHeight;
    if (!x.solid(Math.floor(b.x + dx / 2), Math.floor(eye), Math.floor(b.z + dz / 2))) return;
  }
  throw new Error(`no way to ${e.def}`);
}

const tick = (x: Any, seconds = 1 / 30) => { for (let t = 0; t < seconds - 1e-9; t += 1 / 30) x.homeResidents.update(1 / 30, x.player.body); };

function away(x: Any, e: Any) {
  const at = { ...x.player.body };
  x.player.body.x += 30;
  tick(x);
  Object.assign(x.player.body, at);
  if (e.alive) approach(x, e);
}

const part = (kind: string) => PARTS.find(p => p.kind === kind)!;
const lying = (x: Any) => x.pickups.list.filter((q: Any) => !q.taken);
const answer = (x: Any, yes = true) => { expect(x.pendingPresenceOffer?.home).toBe(true); x.resolvePresenceOffer(yes); };

const EXCHANGE: Record<string, (x: Any, e: Any) => void> = {
  gardener: (x, e) => {
    x.player.hand = [MAT.leaves];
    tick(x); answer(x);
    expect(x.homeMeetings.done.has('gardener')).toBe(false);
    x.player.hand = [MAT.stone, MAT.grass];
    away(x, e); tick(x); answer(x);
    expect(x.player.hand).toEqual([MAT.stone]);
  },
  mender: x => { x.player.hand = [part('shell') ?? PARTS[0]]; tick(x); answer(x); expect(x.player.hand).toEqual([]); },
  child: (x, e) => {
    tick(x); answer(x);
    for (let k = 0; k < 3; k++) x.bus.emit('blockPlaced', { afterPact: false });
    away(x, e); tick(x); answer(x);
  },
  elder: x => { tick(x); for (let k = 0; k < 12 && x.elderStory; k++) x.elderRead(); },
  cartographer: x => { x.player.hand = [part('mind')]; tick(x); answer(x); },
  listener: x => { x.player.hand = [part('heart')]; tick(x); answer(x); expect(x.pendingPresenceChoice).toBeNull(); },
  echo: x => { x.startInputs.echoKept = { kind: 'bomb', count: 4 }; tick(x); },
  boundary: x => {
    const door = homeOf(x, 'boundary').door, open = () => door.filter((c: Any) => x.world.get(c.x, c.y, c.z) === 0).length;
    expect([door.length, open()]).toEqual([9, 0]);
    tick(x, 14);
    expect(open()).toBe(9);
  },
  trickster: x => {
    const max = x.stats.get('maxHearts');
    tick(x); answer(x);
    expect(x.stats.get('maxHearts')).toBe(max - 1);
  },
  wanderer: (x, e) => {
    tick(x);
    for (let k = 0; k < 30 * 120 && x.homeLap; k++) { Object.assign(x.player.body, { x: e.body.x - 1.6, y: e.body.y, z: e.body.z }); tick(x); }
  },
};
const GIFTS: Record<string, number> = { gardener: 0, cartographer: 0, echo: 2 };

describe('the ten at home in a whole Game (#1283)', () => {
  const T = { timeout: 180_000 };

  it('completes each home meeting once: greeting, exchange, history, a later visit, and never a farewell', T, async () => {
    const x = await calmGame() as Any, { cards } = listen(x);
    const emit = vi.spyOn(x.bus, 'emit'), covenant = [...x.covenant], codex = [...x.codex], drops = x.rng.streamState('drops');
    for (const id of HOME_IDS) {
      const e = arrive(x, id);
      cards.length = 0;
      tick(x);
      expect(cards[0], id).toMatchObject({ name: `presence.${id}.name` });
      expect(cards[0].lines.slice(0, 2), id).toEqual([`presence.${id}.home.greet1`, `presence.${id}.home.greet2`]);
      const before = lying(x).length;
      EXCHANGE[id](x, e);
      expect(x.homeMeetings.done.has(id), id).toBe(true);
      const told = cards.at(-1)!;
      expect(told.lines.slice(-2), id).toEqual([`presence.${id}.home.story1`, `presence.${id}.home.story2`]);
      const given = lying(x).length - before;
      if (id in GIFTS) expect(given, id).toBe(GIFTS[id]);
      else expect(given, id).toBeGreaterThan(0);
      x.player.hand = [part('mind'), part('heart'), MAT.leaves, MAT.grass];
      cards.length = 0;
      away(x, e); tick(x); tick(x, 2);
      expect(cards.map(c => c.lines), id).toEqual([[`presence.${id}.home.again`]]);
      expect([x.pendingPresenceOffer, x.pendingPresenceChoice, x.elderStory, e.alive]).toEqual([null, null, null, true]);
      expect(lying(x).length, id).toBe(before + given);
      x.player.hand = [];
    }
    expect(emit.mock.calls.filter(c => c[0] === 'presenceMet')).toHaveLength(0);
    expect(x.covenant).toEqual(covenant);
    expect(x.codex).toEqual(codex);
    expect(x.threadDropped).toBe(false);
    expect(x.rng.streamState('drops')).toEqual(drops);
  });

  it('declines without a loss, and the Trickster stays', T, async () => {
    const x = await calmGame() as Any, { cards } = listen(x);
    const e = arrive(x, 'trickster'), max = x.stats.get('maxHearts');
    tick(x); tick(x); answer(x, false);
    expect(cards.at(-1)!.lines).toEqual(['presence.trickster.home.decline']);
    expect([e.alive, x.stats.get('maxHearts'), x.homeMeetings.done.size]).toEqual([true, max, 0]);
    tick(x);
    expect(x.pendingPresenceOffer).toBeNull();
  });

  it('is never harmed, falls silent and comes back, and silence only delays the guide', T, async () => {
    const x = await calmGame() as Any, { cards } = listen(x);
    for (const id of HOME_IDS) {
      const e = arrive(x, id), hp = e.hp;
      for (const kind of ['intent', 'explosion', 'fire', 'item', 'cut', 'melee']) expect(x.damageActor(e, 9999, kind, 'test', x.player.id, 1, 0)).toBe(false);
      x.setFaction(e, 'projection', 'test');
      e.tags.add('silent');
      cards.length = 0;
      tick(x);
      expect(cards).toHaveLength(0);
      e.tags.delete('silent');
      tick(x);
      expect(cards).toHaveLength(1);
      x.hearPresences(e.body.x, e.body.y + 1, e.body.z, 'negative');
      expect(e.tags.has('silent')).toBe(true);
      expect(cards.at(-1)!.lines[0]).toMatch(/silent$/);
      x.hearPresences(e.body.x, e.body.y + 1, e.body.z, 'positive');
      expect([e.tags.has('silent'), e.alive, e.hp, e.faction]).toEqual([false, true, hp, 'neutral']);
    }
  });

  it('opens a way at each guide, follows it, ends it on arrival, and never touches Prescience', T, async () => {
    const x = await calmGame() as Any, { cards } = listen(x), stat = x.stats.get('prescience');
    x.updateHabitats(0);
    for (const id of ['child', 'cartographer', 'listener', 'trickster']) {
      arrive(x, id);
      x.updateEntered();
      cards.length = 0;
      tick(x);
      expect(cards[0].lines, id).toHaveLength(3);
      expect(cards[0].lines[2]).toBe(`presence.${id}.home.way`);
      expect(cards[0].params?.place).toBeTruthy();
    }
    expect(x.homeMeetings.ways).toHaveLength(4);
    expect([...x.homeMeetings.entered].sort()).toEqual(['desert', 'ice', 'mountain', 'port']);
    const way = followedWay(x.homeMeetings)!;
    expect(x.wayCompass()?.id).toBe(way);
    expect(x.starMap().marks.length).toBeGreaterThan(0);
    arrive(x, way); tick(x);
    expect(followedWay(x.homeMeetings)).not.toBe(way);
    expect(x.stats.get('prescience')).toBe(stat);
    expect(x.prescienceCompass()).toBeNull();
    const t = x.dw.terrain;
    for (const [dx, up] of [[0.5, 1], [60, 1]]) {
      Object.assign(x.player.body, { x: t.cx + dx, y: t.surfaceY + up, z: t.cz + 0.5 });
      expect(x.wayCompass()?.id).toBe(followedWay(x.homeMeetings));
    }
    x.player.body.y = t.surfaceY - 30;
    expect(x.wayCompass()).toBeNull();
  });

  it('gives a home, not a castle, to a player who has Prescience', T, async () => {
    const x = await calmGame() as Any;
    listen(x);
    x.stats.add({ stat: 'prescience', layer: 'add', value: 1, source: 'test' });
    arrive(x, 'child'); x.updateEntered(); tick(x);
    expect(x.homeMeetings.ways).toHaveLength(1);
    expect(HOME_IDS).toContain(x.homeMeetings.ways[0]);
  });

  it('keeps the homes on Continue: nothing is given twice, and what was half done goes on', T, async () => {
    const { Game } = await import('../src/game/game');
    const g = await calmGame(), x = g as Any, at = { ...x.player.body };
    const plain = g.snapshot(1000) as RunSnapshot;
    expect(plain.extra.homeMeetings).toBeUndefined();
    listen(x);
    for (const id of ['mender', 'boundary', 'child']) {
      const e = arrive(x, id);
      tick(x);
      if (id !== 'child') EXCHANGE[id](x, e);
      else { tick(x); answer(x); x.bus.emit('blockPlaced', { afterPact: false }); }
      x.updateEntered();
    }
    x.homeResidents.clear();
    for (const q of lying(x)) q.taken = true;
    Object.assign(x.player.body, at);
    settle(g);
    const saved = decodeRunSnapshot(encodeRunSnapshot(g.snapshot(1000) as RunSnapshot))!;
    expect(saved.extra.homeMeetings).toMatchObject({ met: ['child', 'mender', 'boundary'], done: ['mender', 'boundary'], blocks: 1, entered: ['port', 'desert'] });
    expect(saved.random).toEqual(plain.random);
    const h = new Game({} as HTMLCanvasElement, 'ZZZZ-ZZZZ'), y = h as Any;
    expect(h.resume(saved)).toEqual({ ok: true });
    expect(y.homeMeetings.snapshot()).toEqual(saved.extra.homeMeetings);
    const { cards } = listen(y);
    for (const c of homeOf(y, 'boundary').door) expect(y.world.get(c.x, c.y, c.z)).toBe(0);
    const e = arrive(y, 'mender');
    y.player.hand = [part('heart')];
    tick(y);
    expect([cards.at(-1)!.lines, y.pendingPresenceOffer, y.player.hand.length]).toEqual([['presence.mender.home.again'], null, 1]);
    expect(e.tags.has('met')).toBe(true);
    arrive(y, 'child'); tick(y);
    expect(cards.at(-1)).toMatchObject({ lines: ['presence.child.more'], params: { n: 2 } });
    expect(h.resume({ ...saved, extra: { ...saved.extra, homeMeetings: undefined } })).toEqual({ ok: true });
    expect(y.homeMeetings.snapshot()).toBeNull();
  });

  it('refuses a broken home record', T, async () => {
    const g = await calmGame(), s = g.snapshot(1000) as RunSnapshot;
    const read = (homeMeetings: unknown) => decodeRunSnapshot(encodeRunSnapshot({ ...s, extra: { ...s.extra, homeMeetings } } as RunSnapshot));
    expect(read({ met: ['child'], done: [] })).not.toBeNull();
    for (const bad of [{ met: ['nobody'], done: [] }, { met: [], done: ['child'] }, { met: ['child', 'child'], done: [] }, { met: ['child'], done: [], blocks: 9 },
      { met: ['gardener'], done: [], garden: [MAT.stone] }, { met: [], done: [], ways: ['moon'] }]) expect(read(bad)).toBeNull();
  });
});
