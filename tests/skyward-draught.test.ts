// The Skyward Draught (issue #785): the cloud potion that replaces the Canopy Draught. Both recipes brew it; drinking it asks
// first on the offer card, a yes spends the flask and takes the player to the sky's first floor (the arrival deck, storey 0)
// through the realm gate, a no keeps the flask; it has no limit per run; it is refused (flask kept, no `drink`) in the
// sandbox, during a realm transition, while a fight seals a room, and when the player already stands on the arrival deck.
// Game's methods run on a stand-in object (as in homeward-draught.test.ts). The player is a real Player.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Player, type Carried } from '../src/entities/player';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { DRINK_IDS, POTION_IDS, POTIONS, type Flask } from '../src/content/potions';
import { ICE, RECIPES, VEGAN_RECIPES, brewOf } from '../src/content/recipes';
import { SKY_ARRIVAL_NEAR, travelRefusal } from '../src/content/travel';
import { Rng } from '../src/core/rng';
import { createBus } from '../src/game/events';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { ARRIVAL, DECK_Y } from '../src/sky/floors/tree';
import { buildSkyLayout } from '../src/sky/layout';
import { bandOf, floorY, SURFACE_Y } from '../src/world/floor';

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

/** The sky's real layout (the same seed the sky tests use): its arrival deck is the first floor's place. */
const PLANS = buildSkyLayout(() => new Rng(3));
const DECK = PLANS.tree.deck;
/** The cell the potion takes the player to: the arrival deck, floored as the gate's cells are. */
const DECK_CELL = [Math.floor(DECK.x), DECK.y, Math.floor(DECK.z)];

const SKYWARD: Flask = { potion: 'skyward-draught' };
/** A height deep in floor 7's band (the dungeon; the surface and the tree are above floor 0). */
const DEEP_Y = floorY(7) + 2;
const eagleMind = (): Carried => PARTS.find(p => p.kind === 'mind' && p.source === 'golden-eagle')!;

/** A game stand-in holding `hand` with the choice on `active`, standing at `y` in the dungeon unless `extra` says otherwise. */
function rig(hand: Carried[], active: number | null, y = DEEP_Y, extra: Rig = {}): Rig {
  const player = new Player();
  player.hand = [...hand];
  if (active !== null) player.select(active);
  player.body = { x: 20, y, z: 20, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: false };
  return Object.assign(Object.create(Game.prototype), {
    player,
    bus: createBus(),
    realm: 'dungeon',
    sandbox: null,
    dimension: null,
    restartT: 0, expelT: 0, revealT: -1, gate: { busy: false, start: vi.fn() },
    roomState: new Map(), challenges: new Map(), bossRooms: new Map(),
    floors: new Map([[0, { spawn: [30.5, 156, 30.5] }]]),
    skyRealm: () => ({ plans: PLANS }),
    pendingTravel: null, pendingRebirth: false, rebirthKeep: null,
    hud: { toast: vi.fn(), toastPotionDrink: vi.fn(), toastWithNotices: vi.fn(), presenceOfferCard: vi.fn(), closePresenceOffer: vi.fn() },
    input: { modal: false, suppress: vi.fn(), resume: vi.fn(), unlockFor: vi.fn() },
    hands: { placed: vi.fn() },
    potions: { drink: vi.fn() },
    heal: vi.fn(),
    particles: { burst: vi.fn() },
    teleportPlayer: vi.fn(),
    stream: vi.fn(),
    ...extra,
  });
}

describe('the Skyward Draught: its definition and recipes', () => {
  it('is an instant mind potion of tier 2 on the cloud liquid, with an action and no heal', () => {
    expect(POTION_IDS).toContain('skyward-draught');
    expect(POTIONS['skyward-draught']).toMatchObject({
      path: 'mind', liquid: 'mat.cloud.hi', duration: { kind: 'instant' }, tier: 2,
    });
    expect(POTIONS['skyward-draught'].action).toBeTypeOf('function');
    expect(POTIONS['skyward-draught'].heal).toBeUndefined();
  });

  it('is found in chests and crates like every drink, before the player has ever reached the sky', () => {
    expect(DRINK_IDS).toContain('skyward-draught');
  });

  it('the vegan recipe is two cloud cubes, and brews the Skyward Draught in any order and with ice', () => {
    expect(brewOf([MAT.cloud, MAT.cloud])).toBe('skyward-draught');
    expect(brewOf([MAT.cloud, MAT.cloud, ICE])).toBe('skyward-draught');
    expect(VEGAN_RECIPES.find(r => r.potion === 'skyward-draught')!.slots).toEqual([
      { materials: [MAT.cloud] }, { materials: [MAT.cloud] },
    ]);
  });

  it('the beings recipe is a mind of the golden eagle and a cloud cube, and brews the Skyward Draught in any order', () => {
    const m = eagleMind();
    expect(m).toBeDefined();
    expect(brewOf([m, MAT.cloud])).toBe('skyward-draught');
    expect(brewOf([MAT.cloud, m])).toBe('skyward-draught');
    expect(brewOf([m, MAT.cloud, ICE])).toBe('skyward-draught');
    expect(RECIPES.find(r => r.potion === 'skyward-draught')!.slots).toEqual([
      { part: 'mind', pattern: 'golden-eagle' }, { materials: [MAT.cloud] },
    ]);
  });

  it('the Echo keeps its own vegan route: leaves and cloud still brew the Echo Draught', () => {
    expect(brewOf([MAT.leaves, MAT.cloud])).toBe('echo-draught');
  });
});

describe('the Skyward Draught: the offer card', () => {
  it('drinking it opens the card and keeps the flask in hand; no drink, no heal, no travel yet', () => {
    const g = rig([SKYWARD], 0);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.hud.presenceOfferCard).toHaveBeenCalledWith(
      'potion.skyward-draught.name', undefined, 'potion.skyward-draught.question', false, undefined,
      { accept: 'potion.skyward-draught.go', decline: 'potion.skyward-draught.stay', controls: 'potion.skyward-draught.controls' },
    );
    expect(g.pendingTravel).toEqual({ potion: 'skyward-draught', target: { id: 'skyward', sky: true } });
    expect(g.player.hand).toEqual([SKYWARD]);
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(drinks).not.toHaveBeenCalled();
    expect(g.gate.start).not.toHaveBeenCalled();
  });

  it('"Not yet" keeps the flask and everything else, and asks for nothing', () => {
    const g = rig([SKYWARD], 0);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    g.resolvePresenceOffer(false);
    expect(g.player.hand).toEqual([SKYWARD]);
    expect(g.gate.start).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(drinks).not.toHaveBeenCalled();
    expect(g.pendingTravel).toBeNull();
    expect(g.input.modal).toBe(false);
  });

  it('"Go up" spends the flask, emits drink and starts the passage to the sky', () => {
    const g = rig([SKYWARD], 0);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    g.resolvePresenceOffer(true);
    expect(g.player.hand).toEqual([]);
    expect(drinks).toHaveBeenCalledWith(expect.objectContaining({ potion: 'skyward-draught', rooms: 0 }));
    expect(g.gate.start).toHaveBeenCalledWith({ to: 'sky', at: DECK_CELL, float: true });
    expect(g.pendingTravel).toBeNull();
  });
});

describe('the Skyward Draught: where it takes the player', () => {
  it('drinking it from a deep floor starts the passage to the sky, on the first floor of the sky (the arrival deck)', () => {
    expect(bandOf(DEEP_Y)).toBe(7);
    const g = rig([SKYWARD], 0, DEEP_Y);
    g.drink();
    g.resolvePresenceOffer(true);
    expect(g.gate.start).toHaveBeenCalledTimes(1);
    const [travel] = g.gate.start.mock.calls[0];
    expect(travel).toEqual({ to: 'sky', at: DECK_CELL, float: true });
    // the first floor is storey 0 of the sky's tree: its deck and the arrival cell of src/sky/floors/tree.ts
    expect(DECK.y).toBe(DECK_Y);
    expect(DECK.x).toBe(ARRIVAL.x);
    expect(DECK.z).toBe(ARRIVAL.z);
  });

  it('works from the surface too, and asks the same question there', () => {
    const g = rig([SKYWARD], 0, SURFACE_Y + 1);
    g.drink();
    g.resolvePresenceOffer(true);
    expect(g.gate.start).toHaveBeenCalledWith({ to: 'sky', at: DECK_CELL, float: true });
    expect(g.player.hand).toEqual([]);
  });

  it('can be drunk again: a second flask asks again and takes the player up again, with no limit per run', () => {
    const g = rig([SKYWARD, SKYWARD], 0, DEEP_Y);
    g.drink();
    g.resolvePresenceOffer(true);
    g.player.body.y = DEEP_Y; // the player is back down in the dungeon
    g.drink();
    g.resolvePresenceOffer(true);
    expect(g.gate.start).toHaveBeenCalledTimes(2);
    expect(g.player.hand).toEqual([]);
  });

  it('from the sky, far from the arrival deck, it is drunk and moves the player back to the deck', () => {
    const far = { x: DECK.x + 30, y: DECK.y, z: DECK.z };
    const g = rig([SKYWARD], 0, far.y, { realm: 'sky' });
    g.player.body.x = far.x;
    g.player.body.z = far.z;
    g.drink();
    g.resolvePresenceOffer(true);
    expect(g.gate.start).toHaveBeenCalledWith({ to: 'sky', at: DECK_CELL, float: true });
    expect(g.player.hand).toEqual([]);
  });
});

describe('the Skyward Draught: refusals keep the flask and emit nothing', () => {
  it('is refused in the sandbox: it says so, plays the denied sound, and opens no card', () => {
    const g = rig([SKYWARD], 0, DEEP_Y, { sandbox: { name: 'scenario' } });
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    denied.mockClear();
    g.drink();
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.skyward-draught.sandbox');
    expect(denied).toHaveBeenCalled();
    expect(g.player.hand).toEqual([SKYWARD]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.gate.start).not.toHaveBeenCalled();
  });

  it('is refused during a realm transition: the gate is busy, the flask stays, no drink', () => {
    const g = rig([SKYWARD], 0, DEEP_Y, { gate: { busy: true, start: vi.fn() } });
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.skyward-draught.transition');
    expect(g.player.hand).toEqual([SKYWARD]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
  });

  it('works during a fight: a sealed room does not hold the player, the card opens and the flask waits', () => {
    const g = rig([SKYWARD], 0, DEEP_Y, { roomState: new Map([[7, { sealed: true, cleared: false, started: true }]]) });
    g.drink();
    expect(g.hud.presenceOfferCard).toHaveBeenCalled();
    expect(g.player.hand).toEqual([SKYWARD]);
  });

  it('is refused while the Ego ending holds the player, and the card does not open', () => {
    const g = rig([SKYWARD], 0, DEEP_Y, { egoGodsVisual: true });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.skyward-draught.ego');
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([SKYWARD]);
  });

  it('is refused during the Ego ending, which never leads back through the cloud realm', () => {
    const g = rig([SKYWARD], 0, DEEP_Y, { egoWorld: {} });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.skyward-draught.ego');
    expect(g.player.hand).toEqual([SKYWARD]);
    expect(g.gate.start).not.toHaveBeenCalled();
  });

  it('is refused when the player already stands on the arrival deck: a no-op, the flask stays', () => {
    const g = rig([SKYWARD], 0, DECK.y, { realm: 'sky' });
    g.player.body.x = DECK.x;
    g.player.body.z = DECK.z;
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.skyward-draught.here');
    expect(g.player.hand).toEqual([SKYWARD]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
  });

  it('a card answered after a fight began still travels: nothing holds the player', () => {
    const g = rig([SKYWARD], 0, DEEP_Y);
    g.drink();
    g.roomState.set(7, { sealed: true, cleared: false, started: true });
    g.resolvePresenceOffer(true);
    expect(g.gate.start).toHaveBeenCalled();
    expect(g.player.hand).toEqual([]);
  });

  it('the rule itself: a refusal is the first that holds, in the order the player is told about them', () => {
    const open = { sandbox: false, transition: false, ego: false, here: false };
    expect(travelRefusal(open)).toBeNull();
    expect(travelRefusal({ ...open, sandbox: true, transition: true })).toBe('sandbox');
    expect(travelRefusal({ ...open, here: true })).toBe('here');
    expect(SKY_ARRIVAL_NEAR).toBeGreaterThan(0);
  });
});

describe('the Skyward Draught: its text', () => {
  it('has its name, effect, question, answers, controls and refusals in English and Spanish, with no medicine word', () => {
    const banned = /\b(cur(e|es|ed|a|as|ar|ación)|treatment|therap\w*|terapia\w*|medicin\w*|medicat\w*|medicament\w*|tratamiento\w*|doses?|dosis)\b/i;
    const keys = [
      'name', 'effect', 'question', 'go', 'stay', 'controls', 'controls.pad', 'controls.touch', 'sandbox', 'transition', 'ego', 'here',
    ].map(k => `potion.skyward-draught.${k}`);
    for (const [lang, cat] of [['en', EN], ['es', ES]] as const) {
      for (const key of keys) {
        expect(cat.messages[key as keyof typeof cat.messages], `${lang} ${key}`).toBeTruthy();
        expect(cat.messages[key as keyof typeof cat.messages], `${lang} ${key}`).not.toMatch(banned);
      }
    }
    expect(EN.messages['potion.skyward-draught.name']).toBe('Skyward Draught');
    expect(ES.messages['potion.skyward-draught.name']).toBe('Brebaje de las nubes');
  });
});
