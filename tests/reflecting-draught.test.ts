// The Reflecting Draught (issue #311, version B of duplication). Drunk, it asks nothing: one more copy of a practice lying
// uncollected in the room the player stands in (a pedestal or the floor, the room's practices finder of #343) goes into the
// hand, and the original stays where it lies. The practice the player looks at is copied, else the nearest. It is refused,
// flask kept, outside a room and when no practice lying in the room can be duplicated; the copy leaves the pools as they are.
// Game's methods run on a stand-in object (as in fresh-eyes-tincture.test.ts); the inventory and the pools are real, the
// pickups a stand-in list.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Player, type Carried } from '../src/entities/player';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { lineageOf } from '../src/content/patterns';
import { POTIONS, DRINK_IDS, type Flask } from '../src/content/potions';
import { ICE, RECIPES, VEGAN_RECIPES, brewOf } from '../src/content/recipes';
import { Rng, RunRandom } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { Inventory } from '../src/items/inventory';
import { ItemPools } from '../src/items/pool';
import { defineItem, type HostApi, type ItemDef } from '../src/items/types';

const { denied } = vi.hoisted(() => ({ denied: vi.fn() }));

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: (_t, key) => (key === 'denied' ? denied : () => {}) });
  return {
    sfx: silent, sfx2: silent, sfx3: silent, sfxHeart: silent, sfxStat: silent, sfxBoss: silent, sfxKairos: silent,
    sfxUi: silent, sfxWorld: silent,
    easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {}, resumeAudio: () => {},
    suspendAudio: () => {}, setWorldTimeScale: () => {}, updateOuterWindSound: () => {},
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

const REFLECT: Flask = { potion: 'reflecting-draught' };
const T = { quality: 0 as const, icon: { rows: [], palette: {} }, effect: '', color: 0, description: '' };
/** A synthetic practice: its id is its name, and its pools are the given ones. */
const item = (id: string, pools: ItemDef['pools'] = { treasure: 1 }, extra: Partial<ItemDef> = {}): ItemDef =>
  defineItem({ ...T, id, name: id, pools, ...extra });

const hostApi = () => ({
  bus: undefined, stats: () => ({}), defer: (fn: () => void) => fn(),
  heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => new Rng(1), message: () => {},
  has: () => false, toast: () => {}, consumeCopy: () => {}, playerFeet: () => ({ x: 0, y: 0, z: 0 }),
  checkpoint: () => null, setCheckpoint: () => {}, teleportPlayer: () => {}, invulnerable: () => {},
  grantStatus: () => {}, burst: () => {}, chime: () => {},
}) as unknown as HostApi;

const ids = (inv: Inventory) => inv.items.map(i => i.def.id);

/** A pickup of the stand-in list: the shape the game's `Pickups` gives a practice lying in a room. */
function pick(def: ItemDef | null, room: number, x: number, y: number, z: number, extra: Rig = {}): Rig {
  return { type: 'item', x, y, z, room, item: def, carried: null, taken: false, flying: false, homing: false, ...extra };
}

// ───────────────────────────── the recipes and the definition ─────────────────────────────

describe('the Reflecting Draught: its recipes and definition', () => {
  const comparisonEssence = PARTS.find(p => p.kind === 'essence' && lineageOf(p.source) === 'comparison')!;

  it('the vegan recipe is solar glass, tin ore and quicksilver ore, and brews the Draught in any order and with ice', () => {
    const bulb = [MAT.solarglass, MAT.tinore, MAT.quicksilverore];
    for (const order of [bulb, [bulb[1], bulb[2], bulb[0]], [bulb[2], bulb[0], bulb[1]]]) {
      expect(brewOf(order)).toBe('reflecting-draught');
    }
    expect(brewOf([...bulb, ICE])).toBe('reflecting-draught');
    expect(VEGAN_RECIPES.filter(r => r.potion === 'reflecting-draught')).toEqual([
      { potion: 'reflecting-draught', slots: [{ materials: [MAT.solarglass] }, { materials: [MAT.tinore] }, { materials: [MAT.quicksilverore] }] },
    ]);
  });

  it('the beings recipe is an essence of the Comparison lineage, solar glass and quicksilver ore, and brews the Draught in any order', () => {
    expect(comparisonEssence).toBeDefined();
    const bulb = [comparisonEssence, MAT.solarglass, MAT.quicksilverore];
    for (const order of [bulb, [bulb[2], bulb[0], bulb[1]], [bulb[1], bulb[2], bulb[0]]]) {
      expect(brewOf(order)).toBe('reflecting-draught');
    }
    expect(RECIPES.filter(r => r.potion === 'reflecting-draught')).toEqual([
      { potion: 'reflecting-draught', slots: [{ part: 'essence', lineage: 'comparison' }, { materials: [MAT.solarglass] }, { materials: [MAT.quicksilverore] }] },
    ]);
  });

  it('is a mind potion, tier 3, instant, with the solar glass liquid, an action, and a drink that containers can give', () => {
    const def = POTIONS['reflecting-draught'];
    expect(def).toMatchObject({ path: 'mind', tier: 3, duration: { kind: 'instant' }, liquid: 'mat.solarglass.hi' });
    expect(def.action).toBeTypeOf('function');
    expect(DRINK_IDS).toContain('reflecting-draught');
  });
});

// ───────────────────────────── the potion, through Game ─────────────────────────────

/** A game stand-in in `room` holding `held`, with `lying` pickups on the floor and the flask in hand. */
function rig(opts: { catalog: readonly ItemDef[]; held?: readonly string[]; lying?: Rig[]; room?: number; below?: boolean; yaw?: number; rootsSpots?: Rig[]; hand?: Carried[] }): Rig {
  const bus: GameBus = createBus();
  const player = new Player();
  player.hand = [...(opts.hand ?? [REFLECT])];
  player.select(0);
  player.body = { x: 20, y: 20, z: 20, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: false };
  player.yaw = opts.yaw ?? 0;
  player.pitch = 0;
  const stats = new StatSheet();
  const inventory = new Inventory(new Map(opts.catalog.map(i => [i.id, i])), [], stats, () => bus, hostApi);
  const pools = new ItemPools(opts.catalog);
  for (const id of opts.held ?? []) pools.gained(inventory.gain(id)!.instance.def);
  const lying = opts.lying ?? [];
  const g: Rig = Object.assign(Object.create(Game.prototype), {
    player, bus, inventory, pools, rng: new RunRandom(7), respawn: null, sandbox: false, dimension: null,
    realm: 'dungeon', room: opts.room ?? 5,
    pendingLetGo: false, pendingShed: false, pendingRebirth: false, pendingHeldChoice: null, pendingPresenceChoice: null,
    roomState: new Map(), challenges: new Map(), bossRooms: new Map(),
    rootsSpots: opts.rootsSpots ?? [], guardianGiftPickups: new WeakSet(),
    pickups: {
      list: lying,
      take(p: Rig) { p.taken = true; },
    },
    hud: {
      toast: vi.fn(), presenceOfferCard: vi.fn(), presenceChoiceCard: vi.fn(), closePresenceOffer: vi.fn(), setItems: vi.fn(),
      itemBanner: vi.fn(), flash: vi.fn(), toastPotionDrink: vi.fn(), bannerOpen: false, tollOpen: false,
    },
    hands: { placed: vi.fn(), holdUp: vi.fn() },
    particles: { burst: vi.fn() },
    potions: { drink: vi.fn() },
    heal: vi.fn(), clampHealth: vi.fn(),
    input: { modal: false, unlockFor: vi.fn(), suppress: vi.fn(), resume: vi.fn() },
  });
  Object.defineProperty(g, 'transitioning', { value: false, configurable: true });
  // `below` is a getter over the realm and the Ego ending: a stand-in names it outright
  Object.defineProperty(g, 'below', { value: opts.below ?? true, configurable: true });
  return g;
}

const ids2 = (g: Rig) => ids(g.inventory as Inventory);

describe('the Reflecting Draught: drinking it copies the lying practice, and the original stays', () => {
  const PEDESTAL = item('p'), OTHER = item('o'), RARE = item('R', { treasure: 1 }, { rarity: 'special' }), ONCE = item('a', { treasure: 1 }, { stackable: false });
  const CATALOG = [PEDESTAL, OTHER, RARE, ONCE, item('s')];

  it('one more copy of the practice lying in the room goes into the hand; the flask is drunk; the original is still lying', () => {
    const lying = pick(PEDESTAL, 5, 22, 20, 20);
    const g = rig({ catalog: CATALOG, lying: [lying] });
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    const before = g.pools.exportState();
    g.drink();
    expect(ids2(g)).toEqual(['p']);
    expect(g.player.hand).toEqual([]);
    expect(drinks).toHaveBeenCalledTimes(1);
    expect(g.potions.drink).toHaveBeenCalledWith(REFLECT);
    expect(g.pickups.list).toEqual([lying]);
    expect(lying.taken).toBe(false);
    expect(g.pools.exportState()).toEqual(before);
    expect(g.pendingHeldChoice).toBeNull();
    expect(g.hud.presenceChoiceCard).not.toHaveBeenCalled();
  });

  it('a stackable practice held already gets one more copy, and the lying original is still there', () => {
    const lying = pick(item('s'), 5, 22, 20, 20);
    const g = rig({ catalog: CATALOG, held: ['s'], lying: [lying] });
    g.drink();
    expect(ids2(g)).toEqual(['s', 's']);
    expect(lying.taken).toBe(false);
  });

  it('a practice laid at runtime (marked taken in the pools) stays taken after the copy: the pools do not move', () => {
    const laid = item('x', { treasure: 1 });
    const g = rig({ catalog: [...CATALOG, laid], lying: [pick(laid, 5, 22, 20, 20)] });
    g.pools.remove('x');
    g.drink();
    expect(ids2(g)).toEqual(['x']);
    expect(g.pools.isTaken('x')).toBe(true);
  });

  it('the practice the player looks at is copied, not a nearer one out of view', () => {
    // the player looks along +z (yaw pi); the far one is ahead, the near one behind
    const ahead = pick(item('a2', { treasure: 1 }), 5, 20, 20, 28);
    const behind = pick(item('b2', { treasure: 1 }), 5, 20, 20, 17);
    const catalog = [...CATALOG, ahead.item, behind.item];
    const g = rig({ catalog, lying: [behind, ahead], yaw: Math.PI });
    g.drink();
    expect(ids2(g)).toEqual(['a2']);
    expect(behind.taken).toBe(false);
  });

  it('with none in view, the nearest practice is copied', () => {
    const near = pick(item('n2', { treasure: 1 }), 5, 20, 20, 17);
    const far = pick(item('f2', { treasure: 1 }), 5, 20, 20, 13);
    const catalog = [...CATALOG, near.item, far.item];
    // the player looks along -z (yaw 0): both practices lie behind the look
    const g = rig({ catalog, lying: [far, near], yaw: 0 });
    g.drink();
    expect(ids2(g)).toEqual(['n2']);
  });

  it('a practice in another room is never copied', () => {
    const g = rig({ catalog: CATALOG, lying: [pick(PEDESTAL, 6, 22, 20, 20)] });
    denied.mockClear();
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.reflecting-draught.none');
    expect(g.player.hand).toEqual([REFLECT]);
    expect(ids2(g)).toEqual([]);
  });

  it('a taken or flying practice, an outer reward and a Roots spot are never copied', () => {
    const taken = pick(PEDESTAL, 5, 22, 20, 20, { taken: true });
    const flying = pick(PEDESTAL, 5, 22, 20, 20, { flying: true });
    const outer = pick(PEDESTAL, 5, 22, 20, 20, { outerRewardId: 'port:x' });
    const rootsPick = pick(PEDESTAL, 5, 22, 20, 20);
    const g = rig({ catalog: CATALOG, lying: [taken, flying, outer, rootsPick], rootsSpots: [{ pickup: rootsPick }] });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.reflecting-draught.none');
    expect(g.player.hand).toEqual([REFLECT]);
    expect(ids2(g)).toEqual([]);
  });
});

describe('the Reflecting Draught: refusals keep the flask', () => {
  const RARE = item('R', { treasure: 1 }, { rarity: 'special' }), ONCE = item('a', { treasure: 1 }, { stackable: false });
  const CATALOG = [RARE, ONCE];

  it('refused when no practice lying in the room can be duplicated: the toast, the denied sound, no drink, no copy', () => {
    const g = rig({ catalog: CATALOG, lying: [pick(RARE, 5, 22, 20, 20), pick(ONCE, 5, 21, 20, 20)] });
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    denied.mockClear();
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.reflecting-draught.none');
    expect(g.player.hand).toEqual([REFLECT]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(denied).toHaveBeenCalled();
    expect(ids2(g)).toEqual([]);
  });

  it('refused with no practice in the room at all', () => {
    const g = rig({ catalog: CATALOG });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.reflecting-draught.none');
    expect(g.player.hand).toEqual([REFLECT]);
  });

  it('refused outside a room (the surface, the tree, the sky): the outside toast, flask kept', () => {
    const copyable = item('p', { treasure: 1 });
    const g = rig({ catalog: [copyable], lying: [pick(copyable, 5, 22, 20, 20)], below: false });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.reflecting-draught.outside');
    expect(g.player.hand).toEqual([REFLECT]);
    expect(ids2(g)).toEqual([]);
  });

  it('refused in the sandbox and during a transition: flask kept, with that reason and no card', () => {
    const copyable = item('p', { treasure: 1 });
    const cases: [string, (g: ReturnType<typeof rig>) => void][] = [
      ['potion.reflecting-draught.sandbox', g => { g.sandbox = true; }],
      ['potion.reflecting-draught.transition', g => { Object.defineProperty(g, 'transitioning', { value: true, configurable: true }); }],
    ];
    for (const [toast, setup] of cases) {
      const g = rig({ catalog: [copyable], lying: [pick(copyable, 5, 22, 20, 20)] });
      setup(g);
      g.drink();
      expect(g.hud.toast, toast).toHaveBeenCalledWith(toast);
      expect(g.player.hand).toEqual([REFLECT]);
      expect(ids2(g)).toEqual([]);
    }
  });

  it('refused with no room at all (room -1)', () => {
    const copyable = item('p', { treasure: 1 });
    const g = rig({ catalog: [copyable], lying: [pick(copyable, -1, 22, 20, 20)], room: -1 });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.reflecting-draught.outside');
    expect(g.player.hand).toEqual([REFLECT]);
  });

  it('asks nothing: no offer card, no chooser card, the modal input is not opened', () => {
    const copyable = item('p', { treasure: 1 });
    const g = rig({ catalog: [copyable], lying: [pick(copyable, 5, 22, 20, 20)] });
    g.drink();
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
    expect(g.hud.presenceChoiceCard).not.toHaveBeenCalled();
    expect(g.input.modal).toBe(false);
  });
});

// ───────────────────────────── the text ─────────────────────────────

describe('the Reflecting Draught: its text', () => {
  const banned = /\b(cur(e|es|ed|a|as|ar|ación)|treatment|therap\w*|terapia\w*|medicin\w*|medicat\w*|medicament\w*|tratamiento\w*|doses?|dosis)\b/i;
  const keys = [
    'potion.reflecting-draught.name', 'potion.reflecting-draught.effect', 'potion.reflecting-draught.outside', 'potion.reflecting-draught.none',
    'potion.reflecting-draught.sandbox', 'potion.reflecting-draught.transition',
  ] as const;

  it('every key exists in English and Spanish, with no medicine word', () => {
    for (const [lang, cat] of [['en', EN], ['es', ES]] as const) {
      for (const key of keys) {
        expect(cat.messages[key], `${lang} ${key}`).toBeTruthy();
        expect(cat.messages[key], `${lang} ${key}`).not.toMatch(banned);
      }
    }
  });

  it('the name is the provisional word in both languages', () => {
    expect(EN.messages['potion.reflecting-draught.name']).toBe('Reflecting Draught');
    expect(ES.messages['potion.reflecting-draught.name']).toBe('Brebaje del reflejo');
  });
});
