// The Twinning Draught (issue #311, version A of duplication). Drunk, it asks first with the held-practice chooser (the Presence
// choice card, `Game.askHeldPractice`, #346): the card lists every held practice that can be duplicated, one entry each, the last
// practice taken first and selected. A pick gives one more copy of that practice through `Inventory.gain`; the pools do not move.
// Closing the card keeps the flask. It is refused, flask kept, in the sandbox, during a transition and when nothing held can be
// duplicated (a rare practice, a `stackable: false` one, a handed-out one). Game's methods run on a stand-in object (as in
// discernment-elixir.test.ts); the inventory and the pools are real.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import thread from '../src/content/items/menders-thread';
import { Player, type Carried } from '../src/entities/player';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { lineageOf } from '../src/content/patterns';
import { POTIONS, DRINK_IDS, type Flask } from '../src/content/potions';
import { ICE, RECIPES, VEGAN_RECIPES, brewOf } from '../src/content/recipes';
import { ChoiceGuard } from '../src/content/presences/consent';
import { Rng, RunRandom } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { Inventory } from '../src/items/inventory';
import { ItemPools, duplicateChoices, duplicatePractice } from '../src/items/pool';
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

const TWIN: Flask = { potion: 'twinning-draught' };
const T = { quality: 0 as const, icon: { rows: [], palette: {} }, effect: '', color: 0, description: '' };
/** A synthetic practice: its id is its name, and its pools are the given ones. */
const item = (id: string, pools: ItemDef['pools'] = { treasure: 1 }, extra: Partial<ItemDef> = {}): ItemDef =>
  defineItem({ ...T, id, name: id, pools, ...extra });

/** The stand-in host API of discernment-elixir.test.ts: enough for every practice's one-shot gain. */
const hostApi = () => ({
  bus: undefined, stats: () => ({}), defer: (fn: () => void) => fn(),
  heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => new Rng(1), message: () => {},
  has: () => false, toast: () => {}, consumeCopy: () => {}, playerFeet: () => ({ x: 0, y: 0, z: 0 }),
  checkpoint: () => null, setCheckpoint: () => {}, teleportPlayer: () => {}, invulnerable: () => {},
  grantStatus: () => {}, burst: () => {}, chime: () => {},
}) as unknown as HostApi;

/** A real inventory and real pools over `catalog`, holding `held` in order (a pickup's pool rule, as the game gives it). */
function world(catalog: readonly ItemDef[], held: readonly string[]) {
  const bus: GameBus = createBus();
  const stats = new StatSheet();
  const inv = new Inventory(new Map(catalog.map(i => [i.id, i])), [], stats, () => bus, hostApi);
  const pools = new ItemPools(catalog);
  for (const id of held) pools.gained(inv.gain(id)!.instance.def);
  return { inv, pools, bus };
}

const ids = (inv: Inventory) => inv.items.map(i => i.def.id);

// ───────────────────────────── the recipes and the definition ─────────────────────────────

describe('the Twinning Draught: its recipes and definition', () => {
  const comparisonEssence = PARTS.find(p => p.kind === 'essence' && lineageOf(p.source) === 'comparison')!;

  it('the vegan recipe is meteor glass, tin ore and quicksilver ore, and brews the Draught in any order and with ice', () => {
    const bulb = [MAT.meteorglass, MAT.tinore, MAT.quicksilverore];
    for (const order of [bulb, [bulb[1], bulb[2], bulb[0]], [bulb[2], bulb[0], bulb[1]]]) {
      expect(brewOf(order)).toBe('twinning-draught');
    }
    expect(brewOf([...bulb, ICE])).toBe('twinning-draught');
    expect(VEGAN_RECIPES.filter(r => r.potion === 'twinning-draught')).toEqual([
      { potion: 'twinning-draught', slots: [{ materials: [MAT.meteorglass] }, { materials: [MAT.tinore] }, { materials: [MAT.quicksilverore] }] },
    ]);
  });

  it('the beings recipe is an essence of the Comparison lineage, meteor glass and tin ore, and brews the Draught in any order', () => {
    expect(comparisonEssence).toBeDefined();
    const bulb = [comparisonEssence, MAT.meteorglass, MAT.tinore];
    for (const order of [bulb, [bulb[2], bulb[0], bulb[1]], [bulb[1], bulb[2], bulb[0]]]) {
      expect(brewOf(order)).toBe('twinning-draught');
    }
    expect(RECIPES.filter(r => r.potion === 'twinning-draught')).toEqual([
      { potion: 'twinning-draught', slots: [{ part: 'essence', lineage: 'comparison' }, { materials: [MAT.meteorglass] }, { materials: [MAT.tinore] }] },
    ]);
  });

  it('is an emotion potion, tier 3, instant, with the meteor glass liquid, an action, and a drink that containers can give', () => {
    const def = POTIONS['twinning-draught'];
    expect(def).toMatchObject({ path: 'emotion', tier: 3, duration: { kind: 'instant' }, liquid: 'mat.meteorglass.hi' });
    expect(def.action).toBeTypeOf('function');
    expect(DRINK_IDS).toContain('twinning-draught');
  });
});

// ───────────────────────────── the choices and the copy, on their own ─────────────────────────────

describe('the duplicable practices and the copy of one', () => {
  // a and b are stackable: false (one copy only); R is rare; K is handed out by id; N is drawn by no pool; s and t stack
  const CATALOG = [item('a', { treasure: 1 }, { stackable: false }), item('b', { treasure: 1 }, { stackable: false }),
    item('R', { treasure: 1 }, { rarity: 'special' }), item('K', { sky: 1 }), item('N', {}), item('s'), item('t')];

  it('duplicateChoices lists each duplicable held practice once, the most recently gained first, and nothing else', () => {
    const { inv } = world(CATALOG, ['a', 's', 'R', 't', 'K', 'N', 's']);
    expect(duplicateChoices(inv)).toEqual(['s', 't']);
    expect(duplicateChoices(world(CATALOG, ['a', 'b', 'R', 'K', 'N']).inv)).toEqual([]);
    expect(duplicateChoices(world(CATALOG, ['a', 's', 't']).inv)).toEqual(['t', 's']);
  });

  it('duplicatePractice gives one more copy of a stackable practice and moves no pool', () => {
    const { inv, pools } = world(CATALOG, ['s', 't']);
    const before = pools.exportState();
    const r = duplicatePractice(inv, 's');
    expect(r?.instance.def.id).toBe('s');
    expect(ids(inv)).toEqual(['s', 't', 's']);
    expect(pools.exportState()).toEqual(before);
  });

  it('duplicatePractice refuses a practice that cannot be duplicated, and a practice not held: nothing changes', () => {
    const { inv, pools } = world(CATALOG, ['a', 'R', 'K', 'N']);
    const before = pools.exportState();
    for (const id of ['a', 'R', 'K', 'N', 's']) expect(duplicatePractice(inv, id), id).toBeNull();
    expect(ids(inv)).toEqual(['a', 'R', 'K', 'N']);
    expect(pools.exportState()).toEqual(before);
  });
});

// ───────────────────────────── the potion, through Game ─────────────────────────────

/** A game stand-in holding `held` in its inventory over `catalog`, with the flask in hand. */
function rig(catalog: readonly ItemDef[], held: readonly string[], hand: Carried[] = [TWIN]): Rig {
  const bus = createBus();
  const player = new Player();
  player.hand = [...hand];
  player.select(0);
  player.body = { x: 20, y: 20, z: 20, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: false };
  const stats = new StatSheet();
  const inventory = new Inventory(new Map(catalog.map(i => [i.id, i])), [], stats, () => bus, () => ({ ...hostApi(), stats: () => stats.all }));
  const pools = new ItemPools(catalog);
  for (const id of held) pools.gained(inventory.gain(id)!.instance.def);
  const g: Rig = Object.assign(Object.create(Game.prototype), {
    player, bus, inventory, pools, rng: new RunRandom(7), respawn: null, sandbox: false, dimension: null,
    pendingLetGo: false, pendingShed: false, pendingRebirth: false, pendingHeldChoice: null, pendingPresenceChoice: null,
    choiceGuard: new ChoiceGuard(), roomState: new Map(), challenges: new Map(), bossRooms: new Map(), rootsSpots: [],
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

const CHOOSE = 'potion.twinning-draught.question';
const cardOf = (g: Rig) => (g.hud.presenceChoiceCard as ReturnType<typeof vi.fn>).mock.calls[0];

describe('the Twinning Draught: drinking it opens the chooser, and the pick decides', () => {
  it('can twin the promised Thread only after it has been obtained', () => {
    const empty = rig([thread], []);
    empty.drink();
    expect(empty.hud.presenceChoiceCard).not.toHaveBeenCalled();
    expect(empty.player.hand).toEqual([TWIN]);
    const g = rig([thread], [thread.id]);
    g.drink();
    expect(g.pendingHeldChoice.ids).toEqual([thread.id]);
    g.resolvePresenceChoice(0);
    expect(ids(g.inventory)).toEqual([thread.id, thread.id]);
    expect(g.player.hand).toEqual([]);
  });

  const CATALOG = [item('a', { treasure: 1 }, { stackable: false }), item('b', { treasure: 1 }, { stackable: false }),
    item('R', { treasure: 1 }, { rarity: 'special' }), item('K', { sky: 1 }), item('s'), item('t')];

  it('the card lists every held practice that can be duplicated, the last taken first and selected, and the flask stays in hand', () => {
    const g = rig(CATALOG, ['s', 'a', 'R', 't']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    const [name, question, options, request, list] = cardOf(g);
    expect(name).toBe(POTIONS['twinning-draught'].name);
    expect(question).toBe(CHOOSE);
    expect(options).toHaveLength(2);
    expect(request).toBeUndefined();
    expect(list).toBe(true);
    expect(g.pendingHeldChoice.ids).toEqual(['t', 's']);
    expect(g.input.modal).toBe(true);
    expect(g.player.hand).toEqual([TWIN]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual(['s', 'a', 'R', 't']);
  });

  it('the last practice taken, picked first, gets one more copy; the flask is drunk and the pools do not move', () => {
    const g = rig(CATALOG, ['s', 'a', 'R', 't']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    const before = g.pools.exportState();
    g.drink();
    g.resolvePresenceChoice(0);   // the list is t, s: index 0 is the last practice taken
    expect(ids(g.inventory)).toEqual(['s', 'a', 'R', 't', 't']);
    expect(g.player.hand).toEqual([]);
    expect(drinks).toHaveBeenCalledTimes(1);
    expect(g.potions.drink).toHaveBeenCalledWith(TWIN);
    expect(g.pendingHeldChoice).toBeNull();
    expect(g.input.modal).toBe(false);
    expect(g.pools.exportState()).toEqual(before);
  });

  it('a chosen practice, picked from the chooser, gets one more copy and the others do not change', () => {
    const g = rig(CATALOG, ['s', 'a', 'R', 't']);
    g.drink();
    g.resolvePresenceChoice(1);   // index 1 is s
    expect(ids(g.inventory)).toEqual(['s', 'a', 'R', 't', 's']);
    expect(g.player.hand).toEqual([]);
    expect(g.potions.drink).toHaveBeenCalledWith(TWIN);
  });

  it('closing the card without a choice keeps the flask: no copy, no drink, no sound of a gain', () => {
    const g = rig(CATALOG, ['s', 'a']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    denied.mockClear();
    g.resolvePresenceChoice(-1);
    expect(g.player.hand).toEqual([TWIN]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual(['s', 'a']);
    expect(g.pendingHeldChoice).toBeNull();
    expect(g.input.modal).toBe(false);
    expect(denied).toHaveBeenCalled();
  });

  it('the card\'s Not now button closes it through the same answer, and keeps the flask', () => {
    const g = rig(CATALOG, ['s', 'a']);
    g.drink();
    g.act('presence-offer-decline');
    expect(g.player.hand).toEqual([TWIN]);
    expect(g.pendingHeldChoice).toBeNull();
    expect(ids(g.inventory)).toEqual(['s', 'a']);
  });

  it('refused when nothing held can be duplicated: flask kept, the denied sound and the toast, no card, no drink', () => {
    const g = rig(CATALOG, ['a', 'b', 'R', 'K']);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    denied.mockClear();
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.twinning-draught.refused');
    expect(g.hud.presenceChoiceCard).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([TWIN]);
    expect(drinks).not.toHaveBeenCalled();
    expect(denied).toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual(['a', 'b', 'R', 'K']);
  });

  it('refused in the sandbox and during a transition: flask kept, with that reason and no card', () => {
    const cases: [string, (g: Rig) => void][] = [
      ['potion.twinning-draught.sandbox', g => { g.sandbox = true; }],
      ['potion.twinning-draught.transition', g => { Object.defineProperty(g, 'transitioning', { value: true, configurable: true }); }],
    ];
    for (const [toast, setup] of cases) {
      const g = rig(CATALOG, ['s', 'a']);
      setup(g);
      g.drink();
      expect(g.hud.toast, toast).toHaveBeenCalledWith(toast);
      expect(g.hud.presenceChoiceCard, toast).not.toHaveBeenCalled();
      expect(g.player.hand, toast).toEqual([TWIN]);
      expect(ids(g.inventory), toast).toEqual(['s', 'a']);
    }
  });

  it('a pick that is no longer held when answered keeps the flask: nothing is copied', () => {
    const g = rig(CATALOG, ['s', 'a']);
    g.drink();
    g.inventory.lose('s');   // the card is open, so this is only a stand-in for a copy that left before the answer
    denied.mockClear();
    g.resolvePresenceChoice(0);
    expect(g.hud.toast).toHaveBeenCalledWith('potion.twinning-draught.refused');
    expect(g.player.hand).toEqual([TWIN]);
    expect(ids(g.inventory)).toEqual(['a']);
    expect(denied).toHaveBeenCalled();
  });
});

// ───────────────────────────── the text ─────────────────────────────

describe('the Twinning Draught: its text', () => {
  const banned = /\b(cur(e|es|ed|a|as|ar|ación)|treatment|therap\w*|terapia\w*|medicin\w*|medicat\w*|medicament\w*|tratamiento\w*|doses?|dosis)\b/i;
  const keys = [
    'potion.twinning-draught.name', 'potion.twinning-draught.effect', 'potion.twinning-draught.question',
    'potion.twinning-draught.sandbox', 'potion.twinning-draught.transition', 'potion.twinning-draught.refused',
  ] as const;

  it('every key exists in English and Spanish, with no medicine word', () => {
    for (const [lang, cat] of [['en', EN], ['es', ES]] as const) {
      for (const key of keys) {
        expect(cat.messages[key], `${lang} ${key}`).toBeTruthy();
        expect(cat.messages[key], `${lang} ${key}`).not.toMatch(banned);
      }
    }
  });

  it('the name and the question are the provisional words in both languages', () => {
    expect(EN.messages['potion.twinning-draught.name']).toBe('Twinning Draught');
    expect(ES.messages['potion.twinning-draught.name']).toBe('Brebaje gemelo');
    expect(EN.messages[CHOOSE]).toBe('Which practice do you want one more copy of?');
    expect(ES.messages[CHOOSE]).toBe('¿De qué práctica quieres una copia más?');
  });
});
