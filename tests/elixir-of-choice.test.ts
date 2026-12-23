// The Elixir of Choice (issue #347). Drunk, it asks first: the held-practice chooser (the Presence choice card, `Game.askHeldPractice`,
// built by #346) lists every practice of the treasure pool up to quality 3 that `choiceOffers` allows, the first one selected. The
// pick is gained (`gainChosen`, through `Inventory.gain`), and the flask is drunk. Closing the card keeps the flask. It is refused,
// flask kept, in the sandbox, during a transition, when no practice can be chosen, and when the practice picked is no longer offered.
// Nothing is drawn: the player picks. The unit tests use a synthetic catalogue; the game tests use the real one (the game's chooser
// reads the real treasure pool), and spy on `choiceOffers` only where a refusal must be forced. Game's methods run on a stand-in object
// (as in discernment-elixir.test.ts).

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { Player, type Carried } from '../src/entities/player';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { DRINK_IDS, POTIONS, POTION_IDS, type Flask } from '../src/content/potions';
import { ICE, RECIPES, VEGAN_RECIPES, brewOf, topMatches } from '../src/content/recipes';
import { ChoiceGuard } from '../src/content/presences/consent';
import { Rng, RunRandom } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus, type GameBus } from '../src/game/events';
import { itemText } from '../src/i18n/content';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { Inventory } from '../src/items/inventory';
import { CHOICE_MAX_QUALITY, ItemPools, choiceOffers, duplicateChoices, gainChosen } from '../src/items/pool';
import { defineItem, type HostApi, type ItemDef } from '../src/items/types';

const { denied } = vi.hoisted(() => ({ denied: vi.fn() }));

// `choiceOffers` is wrapped, not replaced: every call runs the real function unless a test forces its answer once
vi.mock('../src/items/pool', async importOriginal => {
  const real = await importOriginal<typeof import('../src/items/pool')>();
  return { ...real, choiceOffers: vi.fn(real.choiceOffers) };
});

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

const ID = 'elixir-of-choice';
const FLASK: Flask = { potion: ID };
const T = { quality: 0 as const, icon: { rows: [], palette: {} }, effect: '', color: 0, description: '' };
/** A synthetic practice: its id is its name, and its pools, quality and rarity are the given ones. */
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

/** The synthetic catalogue of the unit tests: a, b, c and Q3 are single treasure practices (Q3 at quality 3; Q4 at quality 4 is above the cap); s stacks; the rest
 *  are the practices the elixir never offers. */
const CATALOG: ItemDef[] = [
  item('a', { treasure: 1 }, { stackable: false, quality: 1 }),
  item('b', { treasure: 1 }, { stackable: false, quality: 1 }),
  item('c', { treasure: 1 }, { stackable: false, quality: 2 }),
  item('Q3', { treasure: 1 }, { stackable: false, quality: 3 }),
  item('Q4', { treasure: 1 }, { stackable: false, quality: 4 }),
  item('s', { treasure: 1 }, { quality: 0 }),
  item('R', { treasure: 1 }, { rarity: 'special', quality: 2 }),        // a rarity: never listed
  item('U', { treasure: 1 }, { rarity: 'unique', quality: 3 }),         // a rarity: never listed
  item('H', { sky: 1, treasure: 1 }, { quality: 1 }),                   // handed out by id (its pools include sky): never listed
  item('N', {}, { quality: 1 }),                                        // no pool draws it: never listed
  item('V', { vault: 1 }, { quality: 1 }),                              // not a treasure practice: never listed
  item('X', { treasure: 1 }, { quality: 5 as never }),                  // above quality 3: never listed
];

// ───────────────────────────── the recipes and the definition ─────────────────────────────

describe('the Elixir of Choice: its recipes and definition', () => {
  const part = (source: string, kind: 'flesh' | 'mind' | 'heart') => PARTS.find(p => p.source === source && p.kind === kind)!;

  it('the vegan recipe is diamond, cloud and obsidian, brews the Elixir in any order and with ice, and is the only one that matches', () => {
    const bulb = [MAT.diamond, MAT.cloud, MAT.obsidian];
    for (const order of [bulb, [bulb[1], bulb[2], bulb[0]], [bulb[2], bulb[0], bulb[1]]]) {
      expect(brewOf(order)).toBe(ID);
    }
    expect(brewOf([...bulb, ICE])).toBe(ID);
    expect(topMatches(bulb).map(r => r.potion)).toEqual([ID]);
    expect(VEGAN_RECIPES.filter(r => r.potion === ID)).toEqual([
      { potion: ID, slots: [{ materials: [MAT.diamond] }, { materials: [MAT.cloud] }, { materials: [MAT.obsidian] }] },
    ]);
  });

  it('the beings recipe is twelve routes: one flesh, one mind and one heart, each from a different creature of three places', () => {
    const routes = RECIPES.filter(r => r.potion === ID);
    expect(routes).toHaveLength(12);
    const bulbs: Carried[][] = routes.map(r => r.slots.map(s => {
      if ('materials' in s) throw new Error('the beings recipe has no material slot');
      const p = PARTS.find(x => x.source === s.pattern && x.kind === s.part);
      if (!p) throw new Error(`no ${s.part} of ${s.pattern}`);
      return p;
    }));
    const sea = new Set<string>();
    for (const route of routes) {
      const patterns = route.slots.map(s => ('pattern' in s ? s.pattern : '')).sort();
      // the depth is the Backlog, the mountain the goat, the sea a harbour creature (the ray or the shark)
      expect(patterns).toContain('backlog');
      expect(patterns).toContain('mountain-goat');
      const seaOne = patterns.find(p => p === 'harbour-ray' || p === 'harbour-shark');
      expect(seaOne).toBeDefined();
      sea.add(seaOne!);
      expect(route.slots.map(s => ('part' in s ? s.part : '')).sort()).toEqual(['flesh', 'heart', 'mind']);
    }
    expect(sea).toEqual(new Set(['harbour-ray', 'harbour-shark']));
    for (const [i, bulb] of bulbs.entries()) {
      for (const order of [bulb, [...bulb].reverse(), [bulb[1], bulb[2], bulb[0]]]) {
        expect(brewOf(order), `route ${i}`).toBe(ID);
      }
      expect(brewOf([...bulb, ICE]), `route ${i} with ice`).toBe(ID);
      // a bulb matches exactly one route: nothing ties with it
      expect(topMatches(bulb), `route ${i}`).toHaveLength(1);
      expect(topMatches(bulb).map(r => r.potion), `route ${i}`).toEqual([ID]);
    }
    expect(new Set(bulbs.map(b => b.map(p => (p as { id: string }).id).sort().join('|'))).size).toBe(12);
  });

  it('a bulb of creatures from one place, or of a creature that is not one of the three places, does not brew it', () => {
    expect(brewOf([part('backlog', 'flesh'), part('backlog', 'mind'), part('mountain-goat', 'heart')])).not.toBe(ID);
    expect(brewOf([part('harbour-ray', 'flesh'), part('harbour-shark', 'mind'), part('mountain-goat', 'heart')])).not.toBe(ID);
    expect(brewOf([part('backlog', 'flesh'), part('harbour-ray', 'mind'), part('golden-eagle', 'heart')])).not.toBe(ID);
  });

  it('is a will potion, tier 3, instant, with the starresin liquid and an action, and a drink that containers can give', () => {
    const def = POTIONS[ID];
    expect(def.path).toBe('will');
    expect(def.tier).toBe(3);
    expect(def.duration).toEqual({ kind: 'instant' });
    expect(def.liquid).toBe('mat.starresin.hi');
    expect(def.action).toBeTypeOf('function');
    expect(POTION_IDS).toContain(ID);
    expect(DRINK_IDS).toContain(ID);
  });
});

// ───────────────────────────── the list the chooser offers ─────────────────────────────

describe('the Elixir of Choice: the practices it may hand out', () => {
  it('the list is every treasure practice up to quality 3, lowest quality first, held stackable copies included', () => {
    const { inv, pools } = world(CATALOG, ['a']);
    const offers = choiceOffers(CATALOG, inv, pools);
    expect(CHOICE_MAX_QUALITY).toBe(3);
    // a is held and does not stack: not offered; s stacks, so it is listed even when held
    expect(sorted(offers)).toEqual(sorted(['s', 'b', 'c', 'Q3']));
    expect(offers.indexOf('s')).toBeLessThan(offers.indexOf('b'));
    expect(offers.indexOf('c')).toBeLessThan(offers.indexOf('Q3'));
  });

  it('a rarity, a practice no pool draws, a practice outside the treasure pool and one above quality 3 are never listed', () => {
    const { inv, pools } = world(CATALOG, []);
    const offers = choiceOffers(CATALOG, inv, pools);
    for (const id of ['R', 'U', 'H', 'N', 'V', 'X', 'Q4']) expect(offers, id).not.toContain(id);
    expect(sorted(offers)).toEqual(sorted(['s', 'a', 'b', 'c', 'Q3']));
  });

  it('a non-stacking practice lying out in the world (a pedestal, or taken from a chest) is not listed either', () => {
    const { inv, pools } = world(CATALOG, []);
    pools.remove('b');   // taken, as a chest or a pedestal lays it
    expect(choiceOffers(CATALOG, inv, pools)).not.toContain('b');
  });

  it('on the real catalogue every treasure practice without a rarity, up to quality 3 and drawn by no other rule, is listed, and no other', () => {
    const inv = new Inventory(new Map(ITEMS.map(i => [i.id, i])), [], new StatSheet(), () => createBus(), hostApi);
    const pools = new ItemPools(ITEMS);
    const expected = ITEMS.filter(i => !i.rarity && (i.pools.treasure ?? 0) > 0 && i.quality <= 3
      && !i.pools.sky && !i.pools.covenant && !i.pools.roots && !i.pools.unlock && !i.pools.secret).map(i => i.id);
    expect(expected.length).toBeGreaterThan(0);
    expect(sorted(choiceOffers(ITEMS, inv, pools))).toEqual(sorted(expected));
  });

  it('gainChosen gives one copy of the chosen practice and takes it out of the pools, and gives nothing for an unknown id', () => {
    const { inv, pools } = world(CATALOG, []);
    expect(gainChosen(inv, pools, 'c')?.instance.def.id).toBe('c');
    expect(ids(inv)).toEqual(['c']);
    expect(pools.isOut('c')).toBe(true);
    expect(gainChosen(inv, pools, 'nope')).toBeNull();
    expect(ids(inv)).toEqual(['c']);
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
  for (const id of held) pools.gained(inventory.gain(id)!.instance.def, inventory.copyCount(id));   // a pickup: the pool rule of stacking by default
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

const QUESTION = 'potion.elixir-of-choice.question';
const cardOf = (g: Rig) => (g.hud.presenceChoiceCard as ReturnType<typeof vi.fn>).mock.calls[0];
const offersOn = (g: Rig): string[] => choiceOffers(ITEMS, g.inventory, g.pools);

describe('the Elixir of Choice: drinking it opens the chooser, and the pick decides', () => {
  it('the card lists the real treasure offers, the first selected, and the flask stays in hand with no drink', () => {
    const g = rig(ITEMS, []);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    const [name, question, options, request, list] = cardOf(g);
    expect(name).toBe(POTIONS[ID].name);
    expect(question).toBe(QUESTION);
    expect(options).toHaveLength(offersOn(g).length);
    expect(request).toBeUndefined();
    expect(list).toBe(true);
    expect(g.pendingHeldChoice.ids).toEqual(offersOn(g));
    expect(g.input.modal).toBe(true);
    expect(g.player.hand).toEqual([FLASK]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual([]);
  });

  it('no card lists a rarity-flagged practice, one above quality 3, or one outside the treasure pool', () => {
    const g = rig(ITEMS, []);
    g.drink();
    for (const id of g.pendingHeldChoice.ids as string[]) {
      const def = ITEM_BY_ID.get(id)!;
      expect(def.rarity, id).toBeUndefined();
      expect(def.quality, id).toBeLessThanOrEqual(3);
      expect(def.pools.treasure ?? 0, id).toBeGreaterThan(0);
    }
    expect(g.pendingHeldChoice.ids.length).toBeGreaterThan(0);
  });

  it('a pick adds that practice to the hand and drinks the flask', () => {
    const g = rig(ITEMS, []);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    const pick = g.pendingHeldChoice.ids[3] as string;
    g.resolvePresenceChoice(3);
    expect(ids(g.inventory)).toEqual([pick]);
    expect(g.player.hand).toEqual([]);
    expect(drinks).toHaveBeenCalledTimes(1);
    expect(g.potions.drink).toHaveBeenCalledWith(FLASK);
    expect(g.pendingHeldChoice).toBeNull();
    expect(g.input.modal).toBe(false);
  });

  it('a practice at quality 3 can be chosen, and so can a stackable practice already held (it becomes a second copy)', () => {
    const offers = offersOn(rig(ITEMS, []));
    const q3 = offers.find(id => ITEM_BY_ID.get(id)!.quality === 3)!;
    const stack = offers.find(id => ITEM_BY_ID.get(id)!.stackable !== false)!;
    expect(q3).toBeDefined();
    const g = rig(ITEMS, []);
    g.drink();
    g.resolvePresenceChoice(g.pendingHeldChoice.ids.indexOf(q3));
    expect(ids(g.inventory)).toEqual([q3]);
    const h = rig(ITEMS, [stack]);
    h.drink();
    expect(h.pendingHeldChoice.ids).toContain(stack);
    h.resolvePresenceChoice(h.pendingHeldChoice.ids.indexOf(stack));
    expect(ids(h.inventory)).toEqual([stack, stack]);
  });

  it('closing the card without a choice keeps the flask: no change, no drink', () => {
    const g = rig(ITEMS, []);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    denied.mockClear();
    g.resolvePresenceChoice(-1);
    expect(g.player.hand).toEqual([FLASK]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual([]);
    expect(g.pendingHeldChoice).toBeNull();
    expect(g.input.modal).toBe(false);
    expect(denied).toHaveBeenCalled();
  });

  it('the card\'s Not now closes it through the same answer, and keeps the flask', () => {
    const g = rig(ITEMS, []);
    g.drink();
    g.act('presence-offer-decline');
    expect(g.player.hand).toEqual([FLASK]);
    expect(g.pendingHeldChoice).toBeNull();
    expect(ids(g.inventory)).toEqual([]);
  });

  it('a practice no longer offered when the pick is made is refused: flask kept, denied sound and toast, nothing gained', async () => {
    const { choiceOffers: spy } = await import('../src/items/pool');
    const rare = ITEMS.find(i => i.rarity)!;
    const g = rig(ITEMS, []);
    // the card lists a rarity-flagged practice (forced once); the pick re-checks the real list, which never holds it
    vi.mocked(spy).mockReturnValueOnce([rare.id]);
    g.drink();
    expect(g.pendingHeldChoice.ids).toEqual([rare.id]);
    denied.mockClear();
    g.resolvePresenceChoice(0);
    expect(g.hud.toast).toHaveBeenCalledWith('potion.elixir-of-choice.refused');
    expect(g.player.hand).toEqual([FLASK]);
    expect(ids(g.inventory)).toEqual([]);
    expect(denied).toHaveBeenCalled();
  });

  it('refused when no practice can be chosen: flask kept, the denied sound and the toast, no card, no drink', async () => {
    const { choiceOffers: spy } = await import('../src/items/pool');
    vi.mocked(spy).mockReturnValueOnce([]);
    const g = rig(ITEMS, []);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    denied.mockClear();
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.elixir-of-choice.refused');
    expect(g.hud.presenceChoiceCard).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([FLASK]);
    expect(drinks).not.toHaveBeenCalled();
    expect(denied).toHaveBeenCalled();
    expect(ids(g.inventory)).toEqual([]);
  });

  it('refused in the sandbox and during a transition (or while the dimension is open): flask kept, with that reason and no card', () => {
    const cases: [string, (g: Rig) => void][] = [
      ['potion.elixir-of-choice.sandbox', g => { g.sandbox = true; }],
      ['potion.elixir-of-choice.transition', g => { Object.defineProperty(g, 'transitioning', { value: true, configurable: true }); }],
      ['potion.elixir-of-choice.transition', g => { g.dimension = { id: 'test' }; }],
    ];
    for (const [toast, setup] of cases) {
      const g = rig(ITEMS, []);
      setup(g);
      g.drink();
      expect(g.hud.toast, toast).toHaveBeenCalledWith(toast);
      expect(g.hud.presenceChoiceCard, toast).not.toHaveBeenCalled();
      expect(g.player.hand, toast).toEqual([FLASK]);
      expect(ids(g.inventory), toast).toEqual([]);
    }
  });

  it('the card names each listed practice in the language on screen', () => {
    const g = rig(ITEMS, []);
    g.drink();
    const options = cardOf(g)[2] as (() => string)[];
    expect(options.map(fn => fn())).toEqual(g.pendingHeldChoice.ids.map((id: string) => itemText(ITEM_BY_ID.get(id)!).name));
  });
});

// ───────────────────────────── the text ─────────────────────────────

describe('the Elixir of Choice: its text', () => {
  const banned = /\b(cur(e|es|ed|a|as|ar|ación)|treatment|therap\w*|terapia\w*|medicin\w*|medicat\w*|medicament\w*|tratamiento\w*|doses?|dosis)\b/i;
  const keys = [
    'potion.elixir-of-choice.name', 'potion.elixir-of-choice.effect', 'potion.elixir-of-choice.question',
    'potion.elixir-of-choice.sandbox', 'potion.elixir-of-choice.transition', 'potion.elixir-of-choice.refused',
  ] as const;

  it('every key exists in English and Spanish, with no medicine word', () => {
    for (const [lang, cat] of [['en', EN], ['es', ES]] as const) {
      for (const key of keys) {
        expect(cat.messages[key], `${lang} ${key}`).toBeTruthy();
        expect(cat.messages[key], `${lang} ${key}`).not.toMatch(banned);
      }
    }
  });

  it('the name and the question are the proposed words in both languages, and the effect says three stars in both', () => {
    expect(EN.messages['potion.elixir-of-choice.name']).toBe('Elixir of Choice');
    expect(ES.messages['potion.elixir-of-choice.name']).toBe('Elixir de la elección');
    expect(EN.messages[QUESTION]).toBe('Which practice do you want to take?');
    expect(ES.messages[QUESTION]).toBe('¿Qué práctica quieres llevarte?');
    expect(EN.messages['potion.elixir-of-choice.effect']).toContain('three stars');
    expect(ES.messages['potion.elixir-of-choice.effect']).toContain('tres estrellas');
  });
});

describe('Walk at Your Own Pace copy cap through the game', () => {
  const ID = 'fartlek', practice = ITEM_BY_ID.get(ID)!;
  const four = Array<string>(4).fill(ID);
  const filter = new Set(ITEMS.filter(item => item.id !== ID).map(item => item.id));

  it('Choice grants the fourth, then removes all pool and potion eligibility', () => {
    const g = rig(ITEMS, four.slice(1));
    expect(offersOn(g)).toContain(ID);
    g.resolveChoice(ID, FLASK);
    expect(g.inventory.copyCount(ID)).toBe(4);
    expect(g.pools.isTaken(ID)).toBe(true);
    expect(g.pools.canDrawFrom('treasure', filter)).toBe(false);
    expect(g.pools.drawAmong([ID], new Rng(2))).toBeUndefined();
    expect(g.pools.drawRuntime('treasure', new Rng(2))).not.toBe(ID);
    expect(offersOn(g)).not.toContain(ID);
    expect(duplicateChoices(g.inventory)).not.toContain(ID);
    expect(g.grant(ID)).toBe(false);
    expect(g.absorbPickup({ type: 'item', item: practice, taken: false })).toBe(false);
    expect(g.loseItem(ID)).toBe(true);
    expect(g.pools.isTaken(ID)).toBe(false);
    expect(offersOn(g)).toContain(ID);
  });

  it('Twinning grants the fourth and refuses the fifth without spending the potion', () => {
    const twin: Flask = { potion: 'twinning-draught' };
    const g = rig(ITEMS, four.slice(1), [twin]);
    expect(duplicateChoices(g.inventory)).toContain(ID);
    g.resolveTwin(ID, twin);
    expect(g.inventory.copyCount(ID)).toBe(4);
    expect(g.pools.isTaken(ID)).toBe(true);
    expect(g.player.hand).toEqual([]);
    g.player.hand = [twin]; g.player.select(0);
    g.resolveTwin(ID, twin);
    expect(g.inventory.copyCount(ID)).toBe(4);
    expect(g.player.hand).toEqual([twin]);
  });

  it('Reflecting can grant the fourth from a laid practice but cannot choose it at the cap', () => {
    const g = rig(ITEMS, four.slice(1));
    g.room = 1; g.realm = 'dungeon';
    const laid = { type: 'item', room: 1, item: practice, x: 21, y: 20, z: 20 };
    g.pickups = { list: [laid] };
    g.guardianGiftPickups = new Set();
    g.rootsSpots = [];
    expect(g.reflectInRoom()).toEqual({ acted: true });
    expect(g.inventory.copyCount(ID)).toBe(4);
    expect(g.pools.isTaken(ID)).toBe(true);
    expect(g.reflectInRoom()).toEqual({ acted: false, toast: 'potion.reflecting-draught.none' });
    expect(g.pickups.list).toEqual([laid]);
  });

  it('after Continue an overfull legacy list leaves four and pool eligibility is reconstructed', () => {
    const g = rig(ITEMS, []);
    g.syncWeapon = vi.fn();
    g.restorePractices({ practices: { items: [...four, ID], memory: {}, pools: g.pools.exportState() } });
    expect(g.inventory.copyCount(ID)).toBe(4);
    expect(g.pools.isTaken(ID)).toBe(true);
    expect(offersOn(g)).not.toContain(ID);
  });
});
