// The Shedding Draught (issue #344). Drunk, it asks first; on yes every held practice that can be rerolled is replaced, one
// copy at a time, by a new draw from the treasure pool through the held-practice reroll core (`rerollEachHeld` over
// `rerollHeld` in src/items/pool.ts). The practices that cannot be rerolled stay, the held count is unchanged, a practice let
// go never comes back in the same draw, "Not yet" keeps the flask, and it is refused, flask kept, when nothing can go.
// Game's methods run on a stand-in object (as in reconsidering-tincture.test.ts); the inventory and the pools are real.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ITEMS } from '../src/content/items';
import { Player, type Carried } from '../src/entities/player';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { POTIONS, DRINK_IDS, type Flask } from '../src/content/potions';
import { ICE, RECIPES, VEGAN_RECIPES, brewOf } from '../src/content/recipes';
import { Rng, RunRandom } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { Inventory } from '../src/items/inventory';
import { ItemPools, canRerollAny, isRerollable, rerollEachHeld } from '../src/items/pool';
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

const FLASK: Flask = { potion: 'shedding-draught' };
const T = { quality: 0 as const, icon: { rows: [], palette: {} }, effect: '', color: 0, description: '' };
/** A synthetic practice: its id is its name, and its pools are the given ones. */
const item = (id: string, pools: ItemDef['pools'] = { treasure: 1 }, extra: Partial<ItemDef> = {}): ItemDef =>
  defineItem({ ...T, id, name: id, pools, ...extra });

/** The stand-in host API of items.test.ts: enough for every practice's one-shot gain. */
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

describe('the Shedding Draught: its recipes and definition', () => {
  const impulseHeart = PARTS.find(p => p.kind === 'heart' && p.source === 'impulse')!;
  const impulseMind = PARTS.find(p => p.kind === 'mind' && p.source === 'impulse')!;

  it('the vegan recipe is old bark, quicksilver ore and young leaves, and brews the Draught in any order and with ice', () => {
    const bulb = [MAT.oldbark, MAT.quicksilverore, MAT.youngleaf];
    for (const order of [bulb, [bulb[1], bulb[2], bulb[0]], [bulb[2], bulb[0], bulb[1]]]) {
      expect(brewOf(order)).toBe('shedding-draught');
    }
    expect(brewOf([...bulb, ICE])).toBe('shedding-draught');
    expect(VEGAN_RECIPES.filter(r => r.potion === 'shedding-draught')).toEqual([
      { potion: 'shedding-draught', slots: [{ materials: [MAT.oldbark] }, { materials: [MAT.quicksilverore] }, { materials: [MAT.youngleaf] }] },
    ]);
  });

  it('the beings recipe is a heart and a mind of a body pattern with quicksilver ore, and brews the Draught in any order', () => {
    expect(impulseHeart).toBeDefined();
    expect(impulseMind).toBeDefined();
    const bulb = [impulseHeart, impulseMind, MAT.quicksilverore];
    for (const order of [bulb, [bulb[2], bulb[0], bulb[1]], [bulb[1], bulb[2], bulb[0]]]) {
      expect(brewOf(order)).toBe('shedding-draught');
    }
    expect(RECIPES.filter(r => r.potion === 'shedding-draught')).toEqual([
      { potion: 'shedding-draught', slots: [{ part: 'heart', path: 'body' }, { part: 'mind', path: 'body' }, { materials: [MAT.quicksilverore] }] },
    ]);
  });

  it('is a body potion, tier 3, instant, with its own liquid, and a drink that containers can give', () => {
    const def = POTIONS['shedding-draught'];
    expect(def.path).toBe('body');
    expect(def.tier).toBe(3);
    expect(def.duration).toEqual({ kind: 'instant' });
    expect(def.liquid).toBe('mat.oldbark.hi');
    expect(def.action).toBeTypeOf('function');
    expect(DRINK_IDS).toContain('shedding-draught');
  });
});

// ───────────────────────────── the reroll loop, on its own ─────────────────────────────

describe('the shedding loop (rerollEachHeld over rerollHeld)', () => {
  it('replaces every rerollable held practice, copy by copy, and the held count is unchanged', () => {
    // a and b are single practices; c and d are the two the treasure can give; R is rare and N is in no pool
    const catalog = [item('a', { treasure: 1 }, { stackable: false }), item('b', { treasure: 1 }, { stackable: false }),
      item('c', { treasure: 1 }, { stackable: false }), item('d', { treasure: 1 }, { stackable: false }),
      item('R', { treasure: 1 }, { rarity: 'special' }), item('N', {})];
    for (let seed = 1; seed <= 30; seed++) {
      const { inv, pools } = world(catalog, ['a', 'b', 'R', 'N']);
      const done = rerollEachHeld(inv, pools, 'treasure', new Rng(seed));
      expect(done.map(r => r.removed).sort(), `seed ${seed}`).toEqual(['a', 'b']);
      expect(sorted(done.map(r => r.added)), `seed ${seed}`).toEqual(['c', 'd']);
      expect(inv.items.length, `seed ${seed}`).toBe(4);
      expect(sorted(ids(inv)), `seed ${seed}`).toEqual(['N', 'R', 'c', 'd']);
    }
  });

  it('a practice that cannot be rerolled stays where it is, with its own copy', () => {
    const catalog = [item('a', { treasure: 1 }, { stackable: false }), item('c', { treasure: 1 }, { stackable: false }), item('R', { treasure: 1 }, { rarity: 'unique' }), item('S', { sky: 1 })];
    const { inv, pools } = world(catalog, ['R', 'a']);
    const rare = inv.items[0].uid;
    const sky = inv.gain('S')!;   // a sky gift handed out by id: held, never rerollable
    pools.gained(sky.instance.def);
    const done = rerollEachHeld(inv, pools, 'treasure', new Rng(5));
    expect(done.map(r => r.removed)).toEqual(['a']);
    expect(inv.items[0].uid).toBe(rare);
    expect(ids(inv)).toEqual(['R', 'S', 'c']);   // the new practice is gained at the end, as any pickup
  });

  it('a practice let go never comes back in the same draw, even a stackable one that a pool would give again', () => {
    // a and b are stackable: they stay in the pools while held, so without the avoid list either could replace the other
    const catalog = [item('a'), item('b'), item('c', { treasure: 1 }, { stackable: false }), item('d', { treasure: 1 }, { stackable: false })];
    for (let seed = 1; seed <= 40; seed++) {
      const { inv, pools } = world(catalog, ['a', 'b']);
      const done = rerollEachHeld(inv, pools, 'treasure', new Rng(seed));
      expect(done.length, `seed ${seed}`).toBe(2);
      for (const r of done) expect(['a', 'b'], `seed ${seed}`).not.toContain(r.added);
      expect(inv.items.length, `seed ${seed}`).toBe(2);
      for (const id of ids(inv)) expect(['a', 'b'], `seed ${seed}`).not.toContain(id);
    }
  });

  it('a copy the pool has nothing for is kept: nothing is made up, and the held count is unchanged', () => {
    // one treasure practice, c, for two held copies of a stackable a: the first copy takes c, the second has nothing left
    const catalog = [item('a'), item('c', { treasure: 1 }, { stackable: false })];
    const { inv, pools } = world(catalog, ['a', 'a']);
    const done = rerollEachHeld(inv, pools, 'treasure', new Rng(3));
    expect(done.map(r => r.added)).toEqual(['c']);
    expect(inv.items.length).toBe(2);
    expect(ids(inv).sort()).toEqual(['a', 'c']);
  });

  it('refuses when nothing can be let go: no copy changes, no draw is made, and the test says so', () => {
    const { inv, pools } = world([item('R', { treasure: 1 }, { rarity: 'unique' }), item('b')], ['R']);
    expect(canRerollAny(inv, pools, 'treasure')).toBe(false);
    const rng = new Rng(2);
    const state = rng.state();
    expect(rerollEachHeld(inv, pools, 'treasure', rng)).toEqual([]);
    expect(rng.state()).toEqual(state);
    expect(ids(inv)).toEqual(['R']);
  });

  it('on the real catalog, every held treasure practice is replaced by another one that was not held, and the count is unchanged', () => {
    const real = ITEMS.filter(i => isRerollable(i) && (i.pools.treasure ?? 0) > 0);
    expect(real.length).toBeGreaterThan(4);
    const held = real.slice(0, 3).map(i => i.id);
    for (let seed = 1; seed <= 12; seed++) {
      const { inv, pools } = world(ITEMS, held);
      const done = rerollEachHeld(inv, pools, 'treasure', new Rng(seed));
      expect(done.length, `seed ${seed}`).toBe(held.length);
      expect(inv.items.length, `seed ${seed}`).toBe(held.length);
      for (const id of ids(inv)) {
        expect(held, `seed ${seed}`).not.toContain(id);
        expect(real.map(i => i.id), `seed ${seed}`).toContain(id);
      }
    }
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
    player, bus, inventory, pools, rng: new RunRandom(7), respawn: null, sandbox: false,
    pendingLetGo: false, pendingShed: false, pendingRebirth: false,
    hud: {
      toast: vi.fn(), presenceOfferCard: vi.fn(), closePresenceOffer: vi.fn(), setItems: vi.fn(), itemBanner: vi.fn(),
      flash: vi.fn(), toastPotionDrink: vi.fn(), bannerOpen: false, tollOpen: false,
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

// `a` and `b` are single practices held; `c` and `d` are the two single treasure practices left; R is rare and never drawn
const CATALOG = [item('a', { treasure: 1 }, { stackable: false }), item('b', { treasure: 1 }, { stackable: false }),
  item('c', { treasure: 1 }, { stackable: false }), item('d', { treasure: 1 }, { stackable: false }),
  item('R', { treasure: 1 }, { rarity: 'special' })];

const ANSWERS = { accept: 'potion.shedding-draught.accept', decline: 'potion.shedding-draught.decline', controls: 'potion.shedding-draught.controls' };

describe('the Shedding Draught: drinking it asks first', () => {
  it('the card asks once about every practice that can be let go; the flask stays, and nothing changes until yes', () => {
    const g = rig(CATALOG, ['a', 'b', 'R']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.hud.presenceOfferCard).toHaveBeenCalledWith(
      POTIONS['shedding-draught'].name, undefined, 'potion.shedding-draught.question', false, undefined, ANSWERS,
    );
    expect(g.input.modal).toBe(true);
    expect(g.player.hand).toEqual([FLASK]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual(['a', 'b', 'R']);
    expect(g.pendingShed).toBe(true);
  });

  it('yes: every rerollable practice is replaced by a new treasure practice, the rare one stays, and the flask is drunk', () => {
    const g = rig(CATALOG, ['a', 'b', 'R']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    g.resolvePresenceOffer(true);
    expect(ids(g.inventory)).toHaveLength(3);
    expect(ids(g.inventory)).toContain('R');
    expect(sorted(ids(g.inventory).filter(id => id !== 'R'))).toEqual(['c', 'd']);
    expect(g.player.hand).toEqual([]);
    expect(drinks).toHaveBeenCalledTimes(1);
    expect(drinks).toHaveBeenCalledWith(expect.objectContaining({ potion: 'shedding-draught' }));
    expect(g.potions.drink).toHaveBeenCalledWith(FLASK);
    expect(g.hud.itemBanner).toHaveBeenCalledTimes(2);   // one pickup banner per new practice
    expect(g.hud.presenceOfferCard).toHaveBeenCalledTimes(1);
    expect(g.pendingShed).toBe(false);
    expect(g.input.modal).toBe(false);
  });

  it('"Not yet" keeps the flask in hand, emits no drink and changes no practice', () => {
    const g = rig(CATALOG, ['a', 'b', 'R']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    denied.mockClear();
    g.resolvePresenceOffer(false);
    expect(g.player.hand).toEqual([FLASK]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual(['a', 'b', 'R']);
    expect(g.pendingShed).toBe(false);
    expect(denied).toHaveBeenCalled();
  });

  it('refused with no practice that can be let go: the flask is kept, the denied sound and the toast, no card, no drink', () => {
    const g = rig(CATALOG, ['R']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    denied.mockClear();
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.shedding-draught.refused');
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([FLASK]);
    expect(drinks).not.toHaveBeenCalled();
    expect(denied).toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual(['R']);
  });

  it('refused when the pools have nothing left to draw: the flask is kept and the held practices are unchanged', () => {
    const g = rig(CATALOG, ['a', 'b']);
    g.pools.remove('c');
    g.pools.remove('d');
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.shedding-draught.refused');
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([FLASK]);
    expect(ids(g.inventory)).toEqual(['a', 'b']);
  });
});

// ───────────────────────────── the text ─────────────────────────────

describe('the Shedding Draught: its text', () => {
  const banned = /\b(cur(e|es|ed|a|as|ar|ación)|treatment|therap\w*|terapia\w*|medicin\w*|medicat\w*|medicament\w*|tratamiento\w*|doses?|dosis)\b/i;
  const keys = [
    'potion.shedding-draught.name', 'potion.shedding-draught.effect', 'potion.shedding-draught.question',
    'potion.shedding-draught.accept', 'potion.shedding-draught.decline', 'potion.shedding-draught.controls',
    'potion.shedding-draught.controls.pad', 'potion.shedding-draught.controls.touch', 'potion.shedding-draught.refused',
  ] as const;

  it('every key exists in English and Spanish, with no medicine word', () => {
    for (const [lang, cat] of [['en', EN], ['es', ES]] as const) {
      for (const key of keys) {
        expect(cat.messages[key], `${lang} ${key}`).toBeTruthy();
        expect(cat.messages[key], `${lang} ${key}`).not.toMatch(banned);
      }
    }
  });

  it('the names and the two buttons are the proposed words in both languages', () => {
    expect(EN.messages['potion.shedding-draught.name']).toBe('Shedding Draught');
    expect(ES.messages['potion.shedding-draught.name']).toBe('Brebaje de la muda');
    expect(EN.messages['potion.shedding-draught.question']).toBe('Let go of every practice that can be let go?');
    expect(EN.messages['potion.shedding-draught.accept']).toBe('Let go');
    expect(EN.messages['potion.shedding-draught.decline']).toBe('Not yet');
    expect(ES.messages['potion.shedding-draught.accept']).toBe('Soltar');
    expect(ES.messages['potion.shedding-draught.decline']).toBe('Todavía no');
  });
});
