// The Fresh Eyes Tincture (issue #343): both recipes brew it; drinking it draws again every practice lying uncollected in the
// room the player stands in, from that room's pool, on the runtime loot stream. Held practices, other rooms and unopened
// chests do not change; a refusal keeps the flask in hand and emits no `drink`. Game's methods run on a stand-in object (as in
// starlight-draught.test.ts). The player is a real Player; the pickups are a stand-in list.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Player, type Carried } from '../src/entities/player';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { POTIONS, type Flask } from '../src/content/potions';
import { ICE, RECIPES, VEGAN_RECIPES, brewOf } from '../src/content/recipes';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { lineageOf } from '../src/content/patterns';
import { Rng, RunRandom } from '../src/core/rng';
import { createBus } from '../src/game/events';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { ItemPools } from '../src/items/pool';

const { denied } = vi.hoisted(() => ({ denied: vi.fn() }));

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: (_t, key) => (key === 'denied' ? denied : () => {}) });
  return {
    sfx: silent, sfx2: silent, sfx3: silent, sfxHeart: silent,
    easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {},
    setEcho: () => {}, starTheme: () => {},
  };
});

type Rig = Record<string, any>;

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 240000);

const FRESH: Flask = { potion: 'fresh-eyes-tincture' };
const QUICKSILVER = MAT.quicksilverore;
const distraction = PARTS.find(p => p.kind === 'mind' && lineageOf(p.source) === 'distraction')!;

/** A pickup of the stand-in list: the shape the game's `Pickups` gives a practice. */
function pick(item: string | null, room: number, x = 1, y = 2, z = 3): any {
  return { type: 'item', x, y, z, room, item: item ? ITEM_BY_ID.get(item)! : null, carried: null, taken: false, flying: false, homing: false };
}

/** The stand-in `Pickups`: the list, a `take` that marks, and an `add` that appends. */
function standInPickups(list: Rig[]) {
  return {
    list,
    take(p: Rig) { p.taken = true; },
    add(type: string, x: number, y: number, z: number, room: number, item: any) {
      const p = { type, x, y, z, room, item, carried: null, taken: false, flying: false, homing: false };
      list.push(p);
      return p;
    },
  };
}

/** A game stand-in in `room` with `pickups` and pools reserved for pedestals `reserved` (key → item id, reserved in order). */
function rig(opts: { room?: number; pickups?: Rig[]; reserved?: [string, string | null][]; seed?: number; chests?: Rig[]; rootsSpots?: Rig[]; hand?: Carried[] } = {}): Rig {
  const player = new Player();
  player.hand = [...(opts.hand ?? [FRESH])];
  player.select(0);
  player.body = { x: 20, y: 20, z: 20, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: false };
  const pools = new ItemPools(ITEMS);
  const pickups = opts.pickups ?? [];
  return Object.assign(Object.create(Game.prototype), {
    runItemById: new Map(ITEM_BY_ID),
    player,
    realm: 'dungeon',
    room: opts.room ?? 5,
    bus: createBus(),
    hud: { toast: vi.fn(), toastDrinkHint: vi.fn(), toastWithNotices: vi.fn(), toastPotionDrink: vi.fn() },
    hands: { placed: vi.fn(), holdUp: vi.fn(), update: vi.fn() },
    particles: { burst: vi.fn() },
    potions: { drink: vi.fn() },
    heal: vi.fn(),
    inventory: { gain: vi.fn(), lose: vi.fn(), has: () => false },
    pools,
    pickups: standInPickups(pickups),
    rng: new RunRandom(opts.seed ?? 11),
    floors: new Map(),
    rooms: new Map(),
    chests: opts.chests ?? [],
    rootsSpots: opts.rootsSpots ?? [],
    guardianGiftPickups: new WeakSet(),
  });
}

describe('the Fresh Eyes Tincture: its recipes', () => {
  it('the vegan recipe is living root and quicksilver ore, in any order and with ice', () => {
    expect(brewOf([MAT.root, QUICKSILVER])).toBe('fresh-eyes-tincture');
    expect(brewOf([QUICKSILVER, MAT.root])).toBe('fresh-eyes-tincture');
    expect(brewOf([MAT.root, QUICKSILVER, ICE])).toBe('fresh-eyes-tincture');
    expect(VEGAN_RECIPES.find(r => r.potion === 'fresh-eyes-tincture')!.slots).toEqual([
      { materials: [MAT.root] }, { materials: [QUICKSILVER] },
    ]);
  });

  it('the beings recipe is a mind of the Distraction lineage and quicksilver ore, in any order and with ice', () => {
    expect(distraction).toBeDefined();
    expect(brewOf([distraction, QUICKSILVER])).toBe('fresh-eyes-tincture');
    expect(brewOf([QUICKSILVER, distraction])).toBe('fresh-eyes-tincture');
    expect(brewOf([distraction, QUICKSILVER, ICE])).toBe('fresh-eyes-tincture');
    expect(RECIPES.find(r => r.potion === 'fresh-eyes-tincture')!.slots).toEqual([
      { part: 'mind', lineage: 'distraction' }, { materials: [QUICKSILVER] },
    ]);
  });

  it('the potion is an instant, mind-path, tier 2 drink', () => {
    expect(POTIONS['fresh-eyes-tincture']).toMatchObject({ path: 'mind', tier: 2, duration: { kind: 'instant' }, liquid: 'ore.quicksilver.hi' });
  });
});

describe('the Fresh Eyes Tincture: its text', () => {
  it('has a name, an effect and every refusal in English and Spanish, with no medicine word', () => {
    const banned = /\b(cur(e|es|ed|a|as|ar|ación)|treatment|therap\w*|terapia\w*|medicin\w*|medicat\w*|medicament\w*|tratamiento\w*|doses?|dosis)\b/i;
    const keys = ['name', 'effect', 'outside', 'none'].map(k => `potion.fresh-eyes-tincture.${k}`);
    for (const [lang, cat] of [['en', EN], ['es', ES]] as const) {
      for (const key of keys) {
        const text = cat.messages[key as keyof typeof cat.messages] as string;
        expect(text, `${lang} ${key}`).toBeTruthy();
        expect(text, `${lang} ${key}`).not.toMatch(banned);
      }
    }
    expect(EN.messages['potion.fresh-eyes-tincture.name']).toBe('Fresh Eyes Tincture');
    expect(ES.messages['potion.fresh-eyes-tincture.name']).toBe('Tintura de ojos nuevos');
  });
});

describe('the Fresh Eyes Tincture: the room it is drunk in', () => {
  it('draws again both visible pedestal practices of the room, takes the flask and emits drink', () => {
    const pools = new ItemPools(ITEMS);
    pools.reserve([{ key: 'a', pool: 'treasure' }, { key: 'b', pool: 'treasure' }], new Rng(3));
    const oldA = pools.reservedFor('a')!, oldB = pools.reservedFor('b')!;
    const pa = pick(oldA, 5, 1, 2, 3), pb = pick(oldB, 5, 4, 2, 6);
    const g = rig({ pickups: [pa, pb] });
    g.pools = pools;
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(pa.taken).toBe(true);
    expect(pb.taken).toBe(true);
    const fresh = g.pickups.list.filter((q: Rig) => q.type === 'item' && !q.taken);
    expect(fresh).toHaveLength(2);
    expect(fresh.every((q: Rig) => q.room === 5)).toBe(true);
    expect(fresh.map((q: Rig) => q.item.id)).not.toContain(oldA);
    expect(fresh.map((q: Rig) => q.item.id)).not.toContain(oldB);
    expect(g.player.hand).toEqual([]);
    expect(g.potions.drink).toHaveBeenCalledWith(FRESH);
    expect(drinks).toHaveBeenCalledWith(expect.objectContaining({ potion: 'fresh-eyes-tincture' }));
    expect(g.hud.toast).not.toHaveBeenCalled();
  });

  it('the new practices keep their pedestals: the reservation of each moves to the draw', () => {
    const pools = new ItemPools(ITEMS);
    pools.reserve([{ key: 'a', pool: 'treasure' }], new Rng(3));
    const oldA = pools.reservedFor('a')!;
    const pa = pick(oldA, 5);
    const g = rig({ pickups: [pa] });
    g.pools = pools;
    g.redrawRoomPractices();
    const fresh = g.pickups.list.find((q: Rig) => q.type === 'item' && !q.taken);
    expect(pools.reservedFor('a')).toBe(fresh.item.id);
    expect(pools.exportState().reservedIds).toContain(fresh.item.id);
    expect(pools.exportState().reservedIds).not.toContain(oldA);
  });

  it('held practices, other rooms and their pickups do not change', () => {
    const pools = new ItemPools(ITEMS);
    pools.reserve([{ key: 'a', pool: 'treasure' }, { key: 'w', pool: 'treasure' }], new Rng(4));
    const pa = pick(pools.reservedFor('a')!, 5);
    const other = pick(pools.reservedFor('w')!, 6);
    const g = rig({ pickups: [pa, other], room: 5 });
    g.pools = pools;
    const heldBefore = g.player.hand.slice();
    g.redrawRoomPractices();
    expect(other.taken).toBe(false);
    expect(g.pickups.list).toContain(other);
    expect(other.item.id).toBe(pools.reservedFor('w'));
    expect(g.player.hand).toEqual(heldBefore);
    expect(g.inventory.gain).not.toHaveBeenCalled();
    expect(g.inventory.lose).not.toHaveBeenCalled();
  });

  it('an opened chest spill is drawn again, its old practice goes back to the pool, and the new one is taken', () => {
    const pools = new ItemPools(ITEMS);
    const spill = ITEM_BY_ID.get(pools.drawRuntime('treasure', new Rng(9)))!;
    expect(pools.isTaken(spill.id)).toBe(true);
    const ps = { ...pick(null, 5), item: spill };
    const g = rig({ pickups: [ps] });
    g.pools = pools;
    g.redrawRoomPractices();
    expect(ps.taken).toBe(true);
    const fresh = g.pickups.list.find((q: Rig) => q.type === 'item' && !q.taken);
    expect(fresh.item.id).not.toBe(spill.id);
    expect(pools.isTaken(spill.id)).toBe(false);
    expect(pools.isTaken(fresh.item.id)).toBe(true);
  });

  it('an unopened chest is untouched: no pickup is made for it and it stays closed', () => {
    const pools = new ItemPools(ITEMS);
    const chest = { spec: { room: 5, x: 9, y: 9, z: 9, keys: 1, item: null }, opened: false, refused: false };
    const g = rig({ chests: [chest] });
    g.pools = pools;
    const before = g.pickups.list.length;
    expect(g.redrawRoomPractices()).toEqual({ acted: false, toast: 'potion.fresh-eyes-tincture.none' });
    expect(chest.opened).toBe(false);
    expect(g.pickups.list.length).toBe(before);
  });

  it('a practice the Roots lay is not drawn here (its own draws), and a flying one waits until it lands', () => {
    const pools = new ItemPools(ITEMS);
    pools.reserve([{ key: 'r', pool: 'treasure' }, { key: 'f', pool: 'treasure' }], new Rng(5));
    const roots = pick(pools.reservedFor('r')!, 5), flying = { ...pick(pools.reservedFor('f')!, 5), flying: true };
    const g = rig({ pickups: [roots, flying], rootsSpots: [{ pickup: roots }] });
    g.pools = pools;
    expect(g.redrawRoomPractices()).toEqual({ acted: false, toast: 'potion.fresh-eyes-tincture.none' });
    expect(roots.taken).toBe(false);
    expect(flying.taken).toBe(false);
  });

  it('a redraw never gives the same practice back when the pool has another', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const pools = new ItemPools(ITEMS);
      pools.reserve([{ key: 'a', pool: 'treasure' }], new Rng(seed));
      const old = pools.reservedFor('a')!;
      const g = rig({ pickups: [pick(old, 5)], seed });
      g.pools = pools;
      g.redrawRoomPractices();
      const fresh = g.pickups.list.find((q: Rig) => q.type === 'item' && !q.taken);
      expect(fresh.item.id, `seed ${seed}`).not.toBe(old);
    }
  });

  it('a second tincture draws the room again, and the practice it leaves is not drawn back at once', () => {
    const pools = new ItemPools(ITEMS);
    pools.reserve([{ key: 'a', pool: 'treasure' }], new Rng(6));
    const g = rig({ pickups: [pick(pools.reservedFor('a')!, 5)], hand: [FRESH, FRESH] });
    g.pools = pools;
    g.drink();
    const first = g.pickups.list.find((q: Rig) => q.type === 'item' && !q.taken);
    g.drink();
    const second = g.pickups.list.find((q: Rig) => q.type === 'item' && !q.taken);
    expect(second).not.toBe(first);
    expect(second.item.id).not.toBe(first.item.id);
    expect(g.player.hand).toEqual([]);
  });

  it('the draw uses the runtime loot stream, never Math.random and never a fork', () => {
    const pools = new ItemPools(ITEMS);
    pools.reserve([{ key: 'a', pool: 'treasure' }], new Rng(8));
    const run = new RunRandom(13);
    const streamSpy = vi.spyOn(run, 'stream');
    const forkSpy = vi.spyOn(run, 'fork');
    const random = vi.spyOn(Math, 'random');
    const before = run.streamState('loot');
    const g = rig({ pickups: [pick(pools.reservedFor('a')!, 5)] });
    g.pools = pools;
    g.rng = run;
    g.redrawRoomPractices();
    expect(streamSpy).toHaveBeenCalledWith('loot');
    // the loot stream seeds itself once from its own fork; the draw makes no other fork
    for (const call of forkSpy.mock.calls) expect(call).toEqual(['run', 'loot']);
    expect(random).not.toHaveBeenCalled();
    expect(run.streamState('loot')).not.toEqual(before);
    random.mockRestore();
  });

  it('the same seed draws the same practice in the same room', () => {
    const draw = () => {
      const pools = new ItemPools(ITEMS);
      pools.reserve([{ key: 'a', pool: 'treasure' }], new Rng(21));
      const g = rig({ pickups: [pick(pools.reservedFor('a')!, 5)], seed: 33 });
      g.pools = pools;
      g.redrawRoomPractices();
      return g.pickups.list.find((q: Rig) => q.type === 'item' && !q.taken).item.id;
    };
    expect(draw()).toBe(draw());
  });
});

describe('the Fresh Eyes Tincture: refusals keep the flask', () => {
  it('a room with no lying practice refuses: the flask stays in hand, the denied sound plays and no drink is emitted', () => {
    const g = rig({ room: 7, pickups: [pick(null, 5)] });
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    denied.mockClear();
    g.drink();
    expect(g.player.hand).toEqual([FRESH]);
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(drinks).not.toHaveBeenCalled();
    expect(denied).toHaveBeenCalled();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.fresh-eyes-tincture.none');
  });

  it('outside a room (the surface, the tree, the sky) it refuses and keeps the flask', () => {
    const pools = new ItemPools(ITEMS);
    pools.reserve([{ key: 'a', pool: 'treasure' }], new Rng(2));
    const g = rig({ room: -1, pickups: [pick(pools.reservedFor('a')!, -1)] });
    g.pools = pools;
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.player.hand).toEqual([FRESH]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.fresh-eyes-tincture.outside');
  });

  it('the pools are not touched by a refusal', () => {
    const g = rig({ room: 7, pickups: [] });
    const before = JSON.stringify(g.pools.exportState());
    g.redrawRoomPractices();
    expect(JSON.stringify(g.pools.exportState())).toBe(before);
  });
});
