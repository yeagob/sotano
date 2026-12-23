// The Discernment Elixir (issue #346) and the held-practice chooser it owns (the Presence choice card, `Game.askHeldPractice`).
// Drunk, it asks first: the card lists every held practice that can be rerolled, one entry per practice, the most recent first
// and selected. A pick replaces that practice by a new draw from the treasure pool through the reroll core (`rerollPractice`
// over `rerollHeld` in src/items/pool.ts): never the same practice, and every copy of it becomes one copy of the new one.
// Closing the card keeps the flask. It is refused, flask kept, in the sandbox, during a transition, in a sealed fight and when
// nothing held can be let go. Game's methods run on a stand-in object (as in shedding-draught.test.ts); the inventory and the
// pools are real.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { Player, type Carried } from '../src/entities/player';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { pathOf } from '../src/content/patterns';
import { POTIONS, DRINK_IDS, type Flask } from '../src/content/potions';
import { ICE, RECIPES, VEGAN_RECIPES, brewOf } from '../src/content/recipes';
import { ChoiceGuard } from '../src/content/presences/consent';
import { Rng, RunRandom } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { itemText } from '../src/i18n/content';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { Inventory } from '../src/items/inventory';
import { ItemPools, rerollChoices, rerollPractice } from '../src/items/pool';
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

const FLASK: Flask = { potion: 'discernment-elixir' };
const T = { quality: 0 as const, icon: { rows: [], palette: {} }, effect: '', color: 0, description: '' };
/** A synthetic practice: its id is its name, and its pools are the given ones. */
const item = (id: string, pools: ItemDef['pools'] = { treasure: 1 }, extra: Partial<ItemDef> = {}): ItemDef =>
  defineItem({ ...T, id, name: id, pools, ...extra });

/** The stand-in host API of shedding-draught.test.ts: enough for every practice's one-shot gain. */
const hostApi = () => ({
  bus: undefined, stats: () => ({}), defer: (fn: () => void) => fn(),
  heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => new Rng(1), message: () => {},
  has: () => false, toast: () => {}, consumeCopy: () => {}, playerFeet: () => ({ x: 0, y: 0, z: 0 }),
  checkpoint: () => null, setCheckpoint: () => {}, teleportPlayer: () => {}, invulnerable: () => {},
  grantStatus: () => {}, burst: () => {}, chime: () => {},
}) as unknown as HostApi;

/** A real inventory and real pools over `catalog`, holding `held` in order (the pools know they are taken). */
function world(catalog: readonly ItemDef[], held: readonly string[]) {
  const bus: GameBus = createBus();
  const stats = new StatSheet();
  const inv = new Inventory(new Map(catalog.map(i => [i.id, i])), [], stats, () => bus, hostApi);
  const pools = new ItemPools(catalog);
  for (const id of held) pools.gained(inv.gain(id)!.instance.def);   // a pickup: the pool rule of stacking by default
  return { inv, pools, bus };
}

const ids = (inv: Inventory) => inv.items.map(i => i.def.id);
const sorted = (xs: readonly string[]) => [...xs].sort();

// ───────────────────────────── the recipes and the definition ─────────────────────────────

describe('the Discernment Elixir: its recipes and definition', () => {
  const doubtEssence = PARTS.find(p => p.kind === 'essence' && p.source === 'doubt')!;
  const panicHeart = PARTS.find(p => p.kind === 'heart' && p.source === 'panic')!;

  it('the vegan recipe is diamond, quicksilver ore and star stone, and brews the Elixir in any order and with ice', () => {
    const bulb = [MAT.diamond, MAT.quicksilverore, MAT.starstone];
    for (const order of [bulb, [bulb[1], bulb[2], bulb[0]], [bulb[2], bulb[0], bulb[1]]]) {
      expect(brewOf(order)).toBe('discernment-elixir');
    }
    expect(brewOf([...bulb, ICE])).toBe('discernment-elixir');
    expect(VEGAN_RECIPES.filter(r => r.potion === 'discernment-elixir')).toEqual([
      { potion: 'discernment-elixir', slots: [{ materials: [MAT.diamond] }, { materials: [MAT.quicksilverore] }, { materials: [MAT.starstone] }] },
    ]);
  });

  it('the beings recipe is an essence of a mind pattern, a heart of a will pattern and diamond, and brews the Elixir in any order', () => {
    expect(doubtEssence).toBeDefined();
    expect(panicHeart).toBeDefined();
    expect(pathOf('doubt')).toBe('mind');
    expect(pathOf('panic')).toBe('will');
    const bulb = [doubtEssence, panicHeart, MAT.diamond];
    for (const order of [bulb, [bulb[2], bulb[0], bulb[1]], [bulb[1], bulb[2], bulb[0]]]) {
      expect(brewOf(order)).toBe('discernment-elixir');
    }
    expect(RECIPES.filter(r => r.potion === 'discernment-elixir')).toEqual([
      { potion: 'discernment-elixir', slots: [{ part: 'essence', path: 'mind' }, { part: 'heart', path: 'will' }, { materials: [MAT.diamond] }] },
    ]);
  });

  it('is a mind potion, tier 3, instant, with the tin liquid, an action, and a drink that containers can give', () => {
    const def = POTIONS['discernment-elixir'];
    expect(def.path).toBe('mind');
    expect(def.tier).toBe(3);
    expect(def.duration).toEqual({ kind: 'instant' });
    expect(def.liquid).toBe('ore.tin.hi');
    expect(def.action).toBeTypeOf('function');
    expect(DRINK_IDS).toContain('discernment-elixir');
  });
});

// ───────────────────────────── the chooser's list and the reroll, on their own ─────────────────────────────

describe('the held-practice chooser list and the reroll of a chosen practice', () => {
  // a, b, c and d are single treasure practices (a and b are held in some tests); s stacks; R is rare and never drawn
  const CATALOG = [item('a', { treasure: 1 }, { stackable: false }), item('b', { treasure: 1 }, { stackable: false }),
    item('c', { treasure: 1 }, { stackable: false }), item('d', { treasure: 1 }, { stackable: false }),
    item('R', { treasure: 1 }, { rarity: 'special' }), item('s')];

  it('rerollChoices lists each rerollable held practice once, the most recently gained first, and nothing that cannot go', () => {
    const { inv, pools } = world(CATALOG, ['a', 'R', 'b', 's', 's']);
    expect(rerollChoices(inv, pools, 'treasure')).toEqual(['s', 'b', 'a']);
  });

  it('rerollChoices is empty when only a rare practice is held', () => {
    const { inv, pools } = world(CATALOG, ['R']);
    expect(rerollChoices(inv, pools, 'treasure')).toEqual([]);
  });

  it('a chosen practice is replaced by another treasure practice, and the same one never comes back', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const { inv, pools } = world(CATALOG, ['a', 'b', 'R']);
      const r = rerollPractice(inv, pools, 'a', 'treasure', new Rng(seed));
      expect(r?.removed, `seed ${seed}`).toBe('a');
      expect(['c', 'd', 's'], `seed ${seed}`).toContain(r?.added);
      expect(sorted(ids(inv)), `seed ${seed}`).toEqual(sorted(['b', 'R', r!.added]));
    }
  });

  it('several copies of the chosen practice become one copy of the new one', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { inv, pools } = world(CATALOG, ['s', 'a', 's', 's']);
      const r = rerollPractice(inv, pools, 's', 'treasure', new Rng(seed));
      expect(r?.removed, `seed ${seed}`).toBe('s');
      expect(ids(inv).filter(id => id === 's'), `seed ${seed}`).toEqual([]);
      expect(inv.items.length, `seed ${seed}`).toBe(2);
      expect(ids(inv)).toContain('a');
    }
  });

  it('refuses a practice that cannot be rerolled: nothing changes and no draw is made', () => {
    const { inv, pools } = world(CATALOG, ['R', 'a']);
    const rng = new Rng(4);
    const state = rng.state();
    expect(rerollPractice(inv, pools, 'R', 'treasure', rng)).toBeNull();
    expect(rng.state()).toEqual(state);
    expect(ids(inv)).toEqual(['R', 'a']);
  });
});

// ───────────────────────────── the potion, through Game ─────────────────────────────

/** A game stand-in holding `held` in its inventory over `catalog`, with the flask in hand. */
function rig(catalog: readonly ItemDef[], held: readonly string[], hand: Carried[] = [FLASK]): Rig {
  const bus = createBus();
  const player = new Player();
  player.hand = [...hand];
  player.select(0);
  player.body = { x: 20, y: 20, z: 20, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: false };
  const stats = new StatSheet();
  const inventory = new Inventory(new Map(catalog.map(i => [i.id, i])), [], stats, () => bus, hostApi);
  const pools = new ItemPools(catalog);
  for (const id of held) pools.gained(inventory.gain(id)!.instance.def);   // a pickup: the pool rule of stacking by default
  const g: Rig = Object.assign(Object.create(Game.prototype), {
    runItemById: new Map(catalog.map(i => [i.id, i])),
    player, bus, inventory, pools, rng: new RunRandom(7), respawn: null, sandbox: false,
    pendingLetGo: false, pendingShed: false, pendingRebirth: false, pendingHeldChoice: null, pendingPresenceChoice: null,
    choiceGuard: new ChoiceGuard(), roomState: new Map(), challenges: new Map(), bossRooms: new Map(),
    hud: {
      toast: vi.fn(), presenceOfferCard: vi.fn(), presenceChoiceCard: vi.fn(), closePresenceOffer: vi.fn(), setItems: vi.fn(),
      itemBanner: vi.fn(), flash: vi.fn(), toastPotionDrink: vi.fn(), bannerOpen: false, tollOpen: false,
    },
    hands: { placed: vi.fn(), holdUp: vi.fn() },
    particles: { burst: vi.fn() },
    potions: { drink: vi.fn() },
    heal: vi.fn(), clampHealth: vi.fn(), reofferRoots: vi.fn(),
    input: { modal: false, unlockFor: vi.fn(), suppress: vi.fn(), resume: vi.fn() },
  });
  // `transitioning` is a getter over the world's fade timers: the stand-in is never between runs
  Object.defineProperty(g, 'transitioning', { value: false, configurable: true });
  return g;
}

const CHOOSE = 'potion.discernment-elixir.question';
/** The options the card was opened with: the practice ids are read through the card's own labels. */
const cardOf = (g: Rig) => (g.hud.presenceChoiceCard as ReturnType<typeof vi.fn>).mock.calls[0];

describe('the Discernment Elixir: drinking it opens the chooser, and the pick decides', () => {
  const CATALOG = [item('a', { treasure: 1 }, { stackable: false }), item('b', { treasure: 1 }, { stackable: false }),
    item('c', { treasure: 1 }, { stackable: false }), item('d', { treasure: 1 }, { stackable: false }),
    item('R', { treasure: 1 }, { rarity: 'special' }), item('s')];

  it('the card lists every held practice that can go, the most recent first and selected, and the flask stays in hand', () => {
    const g = rig(CATALOG, ['a', 'b', 'R']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    const [name, question, options, request, list] = cardOf(g);
    expect(name).toBe(POTIONS['discernment-elixir'].name);
    expect(question).toBe(CHOOSE);
    expect(options).toHaveLength(2);
    expect(request).toBeUndefined();
    expect(list).toBe(true);
    expect(g.pendingHeldChoice).not.toBeNull();
    expect(g.input.modal).toBe(true);
    expect(g.player.hand).toEqual([FLASK]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual(['a', 'b', 'R']);
  });

  it('a pick replaces that practice with another treasure practice, and the flask is drunk', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = rig(CATALOG, ['a', 'b', 'R']);
      g.rng = new RunRandom(seed);
      const drinks = vi.fn();
      g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
      g.drink();
      g.resolvePresenceChoice(1);   // the list is b, a: index 1 is a
      expect(ids(g.inventory), `seed ${seed}`).toHaveLength(3);
      expect(ids(g.inventory), `seed ${seed}`).not.toContain('a');
      expect(ids(g.inventory), `seed ${seed}`).toContain('R');
      expect(ids(g.inventory), `seed ${seed}`).toContain('b');
      expect(sorted(ids(g.inventory).filter(id => id !== 'b' && id !== 'R')), `seed ${seed}`).toHaveLength(1);
      expect(g.player.hand, `seed ${seed}`).toEqual([]);
      expect(drinks, `seed ${seed}`).toHaveBeenCalledTimes(1);
      expect(g.potions.drink).toHaveBeenCalledWith(FLASK);
      expect(g.pendingHeldChoice).toBeNull();
      expect(g.input.modal).toBe(false);
    }
  });

  it('a practice held more than once becomes one copy of the new practice', () => {
    const g = rig(CATALOG, ['a', 's', 's']);
    g.drink();
    g.resolvePresenceChoice(0);   // the list is s, a: index 0 is s
    expect(ids(g.inventory)).toHaveLength(2);
    expect(ids(g.inventory)).not.toContain('s');
    expect(ids(g.inventory)).toContain('a');
    expect(g.player.hand).toEqual([]);
  });

  it('closing the card without a choice keeps the flask: no change, no drink', () => {
    const g = rig(CATALOG, ['a', 'b']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    denied.mockClear();
    g.resolvePresenceChoice(-1);
    expect(g.player.hand).toEqual([FLASK]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual(['a', 'b']);
    expect(g.pendingHeldChoice).toBeNull();
    expect(g.input.modal).toBe(false);
    expect(denied).toHaveBeenCalled();
  });

  it('the card\'s Not now button closes it through the same answer, and keeps the flask', () => {
    const g = rig(CATALOG, ['a', 'b']);
    g.drink();
    g.act('presence-offer-decline');
    expect(g.player.hand).toEqual([FLASK]);
    expect(g.pendingHeldChoice).toBeNull();
    expect(ids(g.inventory)).toEqual(['a', 'b']);
  });

  it('refused when nothing held can be let go: flask kept, the denied sound and the toast, no card, no drink', () => {
    const g = rig(CATALOG, ['R']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    denied.mockClear();
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.discernment-elixir.refused');
    expect(g.hud.presenceChoiceCard).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([FLASK]);
    expect(drinks).not.toHaveBeenCalled();
    expect(denied).toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual(['R']);
  });

  it('refused in the sandbox and during a transition: flask kept, with that reason and no card', () => {
    const cases: [string, (g: Rig) => void][] = [
      ['potion.discernment-elixir.sandbox', g => { g.sandbox = true; }],
      ['potion.discernment-elixir.transition', g => { Object.defineProperty(g, 'transitioning', { value: true, configurable: true }); }],
    ];
    for (const [toast, setup] of cases) {
      const g = rig(CATALOG, ['a', 'b']);
      setup(g);
      g.drink();
      expect(g.hud.toast, toast).toHaveBeenCalledWith(toast);
      expect(g.hud.presenceChoiceCard, toast).not.toHaveBeenCalled();
      expect(g.player.hand, toast).toEqual([FLASK]);
      expect(ids(g.inventory), toast).toEqual(['a', 'b']);
    }
  });

  it('works during a fight: a sealed room does not stop it, and the card opens', () => {
    const g = rig(CATALOG, ['a', 'b']);
    g.roomState.set(4, { sealed: true, cleared: false });
    g.drink();
    expect(g.hud.presenceChoiceCard).toHaveBeenCalled();
    expect(g.hud.toast).not.toHaveBeenCalledWith('potion.discernment-elixir.sealed');
  });

  it('a pick that the core refuses at the answer keeps the flask: the pools gave nothing since the card opened', () => {
    const g = rig(CATALOG, ['a', 'b']);
    g.drink();
    g.pools.remove('c');
    g.pools.remove('d');
    g.pools.remove('s');
    denied.mockClear();
    g.resolvePresenceChoice(1);
    expect(g.hud.toast).toHaveBeenCalledWith('potion.discernment-elixir.refused');
    expect(g.player.hand).toEqual([FLASK]);
    expect(ids(g.inventory)).toEqual(['a', 'b']);
    expect(denied).toHaveBeenCalled();
  });

  it('on the real catalog the card names each listed practice in the language on screen', () => {
    const real = ITEMS.filter(i => !i.rarity && (i.pools.treasure ?? 0) > 0);
    const [x, y] = [real[0].id, real[1].id];
    const g = rig(ITEMS, [x, y]);
    g.drink();
    const options = cardOf(g)[2] as (() => string)[];
    expect(options.map(fn => fn())).toEqual([itemText(ITEM_BY_ID.get(y)!).name, itemText(ITEM_BY_ID.get(x)!).name]);
  });
});

// ───────────────────────────── the text ─────────────────────────────

describe('the Discernment Elixir: its text', () => {
  const banned = /\b(cur(e|es|ed|a|as|ar|ación)|treatment|therap\w*|terapia\w*|medicin\w*|medicat\w*|medicament\w*|tratamiento\w*|doses?|dosis)\b/i;
  const keys = [
    'potion.discernment-elixir.name', 'potion.discernment-elixir.effect', 'potion.discernment-elixir.question',
    'potion.discernment-elixir.sandbox', 'potion.discernment-elixir.transition',
    'potion.discernment-elixir.refused',
  ] as const;

  it('every key exists in English and Spanish, with no medicine word', () => {
    for (const [lang, cat] of [['en', EN], ['es', ES]] as const) {
      for (const key of keys) {
        expect(cat.messages[key], `${lang} ${key}`).toBeTruthy();
        expect(cat.messages[key], `${lang} ${key}`).not.toMatch(banned);
      }
    }
  });

  it('the name and the question are the proposed words in both languages', () => {
    expect(EN.messages['potion.discernment-elixir.name']).toBe('Discernment Elixir');
    expect(ES.messages['potion.discernment-elixir.name']).toBe('Elixir del discernimiento');
    expect(EN.messages[CHOOSE]).toBe('Which practice do you want to let go for a new one?');
    expect(ES.messages[CHOOSE]).toBe('¿Qué práctica quieres soltar por una nueva?');
  });
});
