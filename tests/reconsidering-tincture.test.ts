// The Reconsidering Tincture (issue #345) and the held-practice reroll core it owns (src/items/pool.ts `rerollHeld`).
// The core replaces ONE held copy by a fresh draw from a named pool on a runtime stream: never the same practice, never a
// rare or handed-out one, never a pool other than the named one, and the copy leaves with its own stacks. The potion asks
// first (its card names the practice), "Not yet" keeps the flask, and it is refused, flask kept, when nothing can go.
// Game's methods run on a stand-in object (as in starlight-draught.test.ts); the inventory and the pools are real.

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
import { ItemPools, isRerollable, lastRerollable, rerollHeld } from '../src/items/pool';
import { defineItem, type HostApi, type ItemDef, type ItemInstance } from '../src/items/types';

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

const FLASK: Flask = { potion: 'reconsidering-tincture' };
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

// ───────────────────────────── the recipes and the definition ─────────────────────────────

describe('the Reconsidering Tincture: its recipes and definition', () => {
  const rumination = PARTS.find(p => p.kind === 'mind' && p.source === 'rumination')!;

  it('the vegan recipe is dirt and quicksilver ore, and brews the Tincture in any order and with ice', () => {
    expect(brewOf([MAT.dirt, MAT.quicksilverore])).toBe('reconsidering-tincture');
    expect(brewOf([MAT.quicksilverore, MAT.dirt])).toBe('reconsidering-tincture');
    expect(brewOf([MAT.dirt, MAT.quicksilverore, ICE])).toBe('reconsidering-tincture');
    expect(VEGAN_RECIPES.filter(r => r.potion === 'reconsidering-tincture')).toEqual([
      { potion: 'reconsidering-tincture', slots: [{ materials: [MAT.dirt] }, { materials: [MAT.quicksilverore] }] },
    ]);
  });

  it('the beings recipe is a mind of Rumination and quicksilver ore, and brews the Tincture in any order', () => {
    expect(rumination).toBeDefined();
    expect(brewOf([rumination, MAT.quicksilverore])).toBe('reconsidering-tincture');
    expect(brewOf([MAT.quicksilverore, rumination])).toBe('reconsidering-tincture');
    expect(RECIPES.filter(r => r.potion === 'reconsidering-tincture')).toEqual([
      { potion: 'reconsidering-tincture', slots: [{ part: 'mind', pattern: 'rumination' }, { materials: [MAT.quicksilverore] }] },
    ]);
  });

  it('is a mind potion, tier 2, instant, with its own liquid, and it is a drink that containers can give', () => {
    const def = POTIONS['reconsidering-tincture'];
    expect(def.path).toBe('mind');
    expect(def.tier).toBe(2);
    expect(def.duration).toEqual({ kind: 'instant' });
    expect(def.liquid).toBe('ore.verdigris.hi');
    expect(def.action).toBeTypeOf('function');
    expect(DRINK_IDS).toContain('reconsidering-tincture');
  });
});

// ───────────────────────────── the reroll core, on its own ─────────────────────────────

describe('the held-practice reroll core (rerollHeld)', () => {
  it('replaces the most recently gained rerollable practice, and the others stay with their copies', () => {
    // `a` is single here: under stacking by default a held stackable practice stays in the pools and may be drawn again
    const catalog = [item('a', { treasure: 1 }, { stackable: false }), item('R', { treasure: 1 }, { rarity: 'special' }), item('b'), item('c')];
    const { inv, pools } = world(catalog, ['a', 'R', 'b']);
    const before = inv.items.map(i => i.uid);
    const target = lastRerollable(inv, pools, 'treasure')!;
    expect(target.def.id).toBe('b');
    const r = rerollHeld(inv, pools, { uid: target.uid, pool: 'treasure' }, new Rng(3))!;
    expect(r).not.toBeNull();
    expect(r.removed).toBe('b');
    expect(r.added).toBe('c');
    expect(ids(inv)).toEqual(['a', 'R', 'c']);
    expect(inv.items[0].uid).toBe(before[0]);
    expect(inv.items[1].uid).toBe(before[1]);
  });

  it('the new practice is never the same one, whatever the draw', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { inv, pools } = world([item('a'), item('b')], ['a']);
      const copy = inv.items[0];
      const r = rerollHeld(inv, pools, { uid: copy.uid, pool: 'treasure' }, new Rng(seed));
      expect(r?.added, `seed ${seed}`).toBe('b');
      expect(ids(inv), `seed ${seed}`).toEqual(['b']);
    }
  });

  it('a stacked practice changes only its most recent copy, and that copy leaves with its own stacks', () => {
    const stacked = item('a', { treasure: 1 }, { stack: { max: 6, stats: [{ stat: 'damage', layer: 'add', value: 0.35 }] } });
    // `b` is single: the new copy can only be `c`, the one practice left that is not held
    const { inv, pools } = world([stacked, item('b', { treasure: 1 }, { stackable: false }), item('c')], ['a', 'b', 'a']);
    const [first, , last] = inv.items as ItemInstance[];
    inv.addStack(last, 2);
    expect(lastRerollable(inv, pools, 'treasure')).toBe(last);
    const r = rerollHeld(inv, pools, { uid: last.uid, pool: 'treasure' }, new Rng(9))!;
    expect(r.removed).toBe('a');
    expect(r.added).toBe('c');
    expect(inv.items.map(i => i.uid)).toEqual([first.uid, inv.items[1].uid, inv.items[2].uid]);
    // the first copy keeps no stacks: the saved form is the plain id, and the two stacks went with the copy
    expect(inv.serialize()).toEqual(['a', 'b', 'c']);
  });

  it('stacking by default: the new practice is a fresh gain under the pool rule; a single one leaves the pools, a stackable one stays', () => {
    const { inv, pools } = world([item('a'), item('s', { treasure: 1 }, { stackable: false })], ['a']);
    expect(pools.isTaken('a')).toBe(false);   // a held stackable practice stays in the pools
    const r = rerollHeld(inv, pools, { uid: inv.items[0].uid, pool: 'treasure' }, new Rng(6))!;
    expect(r.added).toBe('s');
    expect(pools.isTaken('s')).toBe(true);    // a single practice, once gained, leaves the pools
    expect(pools.isTaken('a')).toBe(false);   // the lost copy goes back to the pools
    // a stackable new practice stays in the pools after its gain, so it can be drawn again
    const { inv: inv2, pools: pools2 } = world([item('a'), item('b')], ['a']);
    const r2 = rerollHeld(inv2, pools2, { uid: inv2.items[0].uid, pool: 'treasure' }, new Rng(6))!;
    expect(r2.added).toBe('b');
    expect(pools2.isTaken('b')).toBe(false);  // stackable: still in the pools after its gain
  });

  it('draws only from the named pool: a vault practice comes from the vault, and an empty pool refuses with nothing changed', () => {
    const catalog = [item('a'), item('b'), item('v', { vault: 1 })];
    const { inv, pools } = world(catalog, ['a']);
    const copy = inv.items[0];
    const rng = new Rng(4);
    const state = rng.state();
    expect(rerollHeld(inv, pools, { uid: copy.uid, pool: 'boss' }, rng)).toBeNull();
    expect(rng.state()).toEqual(state);
    expect(ids(inv)).toEqual(['a']);
    expect(rerollHeld(inv, pools, { uid: copy.uid, pool: 'vault' }, rng)?.added).toBe('v');
    expect(ids(inv)).toEqual(['v']);
  });

  it('never draws a rare practice, and a practice that no pool draws or that is handed out is never rerollable', () => {
    const catalog = [item('a'), item('R', { treasure: 1 }, { rarity: 'special' }), item('b'), item('N', {}), item('S', { sky: 1 })];
    expect(isRerollable(catalog[0])).toBe(true);
    expect(isRerollable(catalog[1])).toBe(false);
    expect(isRerollable(catalog[3])).toBe(false);
    expect(isRerollable(catalog[4])).toBe(false);
    for (let seed = 1; seed <= 30; seed++) {
      const { inv, pools } = world(catalog, ['a']);
      const r = rerollHeld(inv, pools, { uid: inv.items[0].uid, pool: 'treasure' }, new Rng(seed));
      expect(r?.added, `seed ${seed}`).toBe('b');
    }
  });

  it('refuses when nothing held can be rerolled: nothing changes and no draw is made', () => {
    const { inv, pools } = world([item('R', { treasure: 1 }, { rarity: 'unique' }), item('b')], ['R']);
    expect(lastRerollable(inv, pools, 'treasure')).toBeUndefined();
    const rng = new Rng(2);
    const state = rng.state();
    expect(rerollHeld(inv, pools, { uid: inv.items[0].uid, pool: 'treasure' }, rng)).toBeNull();
    expect(ids(inv)).toEqual(['R']);
    expect(rng.state()).toEqual(state);
  });

  it('on the real catalog, a held treasure practice is replaced by another treasure practice, never the same one', () => {
    const real = ITEMS.filter(i => isRerollable(i) && (i.pools.treasure ?? 0) > 0);
    expect(real.length).toBeGreaterThan(2);
    const held = real[0].id;
    for (let seed = 1; seed <= 12; seed++) {
      const { inv, pools } = world(ITEMS, [held]);
      const r = rerollHeld(inv, pools, { uid: inv.items[0].uid, pool: 'treasure' }, new Rng(seed));
      expect(r, `seed ${seed}`).not.toBeNull();
      expect(r!.added, `seed ${seed}`).not.toBe(held);
      expect(real.map(i => i.id), `seed ${seed}`).toContain(r!.added);
      expect(r!.gain.instance.def.id).toBe(r!.added);
      expect(ids(inv)).toEqual([r!.added]);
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
    pendingLetGo: false, pendingRebirth: false,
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

// the treasure practices a rig may draw from: a, b (held), c, d; R is rare and never drawn
// `a` and `b` are single practices, so a held one is out of the pools (under stacking by default a held stackable one can be drawn again)
const CATALOG = [item('a', { treasure: 1 }, { stackable: false }), item('b', { treasure: 1 }, { stackable: false }), item('c'), item('d'),
  item('R', { treasure: 1 }, { rarity: 'special' })];

describe('the Reconsidering Tincture: drinking it asks first', () => {
  it('the card names the most recent rerollable practice; the flask stays and nothing changes until yes', () => {
    const g = rig(CATALOG, ['a', 'b']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.hud.presenceOfferCard).toHaveBeenCalledWith(
      POTIONS['reconsidering-tincture'].name, undefined, 'potion.reconsidering-tincture.question', false, undefined,
      { accept: 'potion.reconsidering-tincture.accept', decline: 'potion.reconsidering-tincture.decline', controls: 'potion.reconsidering-tincture.controls' },
      { practice: 'b' },
    );
    expect(g.input.modal).toBe(true);
    expect(g.player.hand).toEqual([FLASK]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual(['a', 'b']);
    expect(g.pendingLetGo).toBe(true);
  });

  it('yes: the most recent practice leaves, a new treasure practice (never the same one) comes, and the flask is drunk', () => {
    const g = rig(CATALOG, ['a', 'b']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    g.resolvePresenceOffer(true);
    const after = ids(g.inventory);
    expect(after[0]).toBe('a');
    expect(['c', 'd']).toContain(after[1]);
    expect(g.player.hand).toEqual([]);
    expect(drinks).toHaveBeenCalledWith(expect.objectContaining({ potion: 'reconsidering-tincture' }));
    expect(g.potions.drink).toHaveBeenCalledWith(FLASK);
    expect(g.hud.itemBanner).toHaveBeenCalledWith(expect.objectContaining({ id: after[1] }), expect.anything(), expect.anything(), expect.anything());
    expect(g.hud.presenceOfferCard).toHaveBeenCalledTimes(1);
    expect(g.pendingLetGo).toBe(false);
    expect(g.input.modal).toBe(false);
  });

  it('"Not yet" keeps the flask in hand, emits no drink and changes no practice', () => {
    const g = rig(CATALOG, ['a', 'b']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    denied.mockClear();
    g.resolvePresenceOffer(false);
    expect(g.player.hand).toEqual([FLASK]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual(['a', 'b']);
    expect(g.pendingLetGo).toBe(false);
    expect(denied).toHaveBeenCalled();
  });

  it('refused with no practice that can be rerolled: the flask is kept, the denied sound and the toast, no card, no drink', () => {
    const g = rig(CATALOG, ['R']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    denied.mockClear();
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.reconsidering-tincture.refused');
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
    expect(g.hud.toast).toHaveBeenCalledWith('potion.reconsidering-tincture.refused');
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([FLASK]);
    expect(ids(g.inventory)).toEqual(['a', 'b']);
  });
});

// ───────────────────────────── the text ─────────────────────────────

describe('the Reconsidering Tincture: its text', () => {
  const banned = /\b(cur(e|es|ed|a|as|ar|ación)|treatment|therap\w*|terapia\w*|medicin\w*|medicat\w*|medicament\w*|tratamiento\w*|doses?|dosis)\b/i;
  const keys = [
    'potion.reconsidering-tincture.name', 'potion.reconsidering-tincture.effect', 'potion.reconsidering-tincture.question',
    'potion.reconsidering-tincture.accept', 'potion.reconsidering-tincture.decline', 'potion.reconsidering-tincture.controls',
    'potion.reconsidering-tincture.controls.pad', 'potion.reconsidering-tincture.controls.touch', 'potion.reconsidering-tincture.refused',
  ] as const;

  it('every key exists in English and Spanish, with no medicine word', () => {
    for (const [lang, cat] of [['en', EN], ['es', ES]] as const) {
      for (const key of keys) {
        expect(cat.messages[key], `${lang} ${key}`).toBeTruthy();
        expect(cat.messages[key], `${lang} ${key}`).not.toMatch(banned);
      }
    }
  });

  it('the question names the practice in both languages, and the two buttons are the owner\'s words', () => {
    expect(EN.messages['potion.reconsidering-tincture.name']).toBe('Reconsidering Tincture');
    expect(ES.messages['potion.reconsidering-tincture.name']).toBe('Tintura de la reconsideración');
    expect(EN.messages['potion.reconsidering-tincture.question']).toBe('Let go of {practice}?');
    expect(ES.messages['potion.reconsidering-tincture.question']).toContain('{practice}');
    expect(EN.messages['potion.reconsidering-tincture.accept']).toBe('Let go');
    expect(EN.messages['potion.reconsidering-tincture.decline']).toBe('Not yet');
  });
});
