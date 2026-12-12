// The Homeward Draught (issue #430): the first user of the travel seam. Both recipes brew it; drinking it asks first on the
// offer card, a yes spends the flask and takes the player to the Roots (floor 0) through the realm gate, a no keeps the
// flask; it has no limit per run; it is refused (flask kept, no `drink`) in the sandbox, during a realm transition, while a
// fight seals a room, and when the player already stands in the Roots. Game's methods run on a stand-in object (as in
// starlight-draught.test.ts). The player is a real Player.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Player, type Carried } from '../src/entities/player';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { POTION_IDS, POTIONS, type Flask } from '../src/content/potions';
import { ICE, RECIPES, VEGAN_RECIPES, brewOf } from '../src/content/recipes';
import { ROOTS, travelRefusal } from '../src/content/travel';
import { createBus } from '../src/game/events';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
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

const HOMEWARD: Flask = { potion: 'homeward-draught' };
const ROOTS_CELL = [30, 156, 30] as const;
/** A height deep in floor 7's band (the Roots are floor 0; the surface is above them). */
const DEEP_Y = floorY(7) + 2;
const ROOTS_Y = floorY(0) + 2;
const heart = (): Carried => PARTS.find(p => p.kind === 'heart' && brewOf([p, MAT.root]) === 'homeward-draught')!;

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
    floors: new Map([[ROOTS.floor, { spawn: [30.5, 156, 30.5] }]]),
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

describe('the Homeward Draught: its definition and recipes', () => {
  it('is an instant emotion potion of tier 2 on the root liquid, with an action and no heal', () => {
    expect(POTION_IDS).toContain('homeward-draught');
    expect(POTIONS['homeward-draught']).toMatchObject({
      path: 'emotion', liquid: 'mat.root.hi', duration: { kind: 'instant' }, tier: 2,
    });
    expect(POTIONS['homeward-draught'].action).toBeTypeOf('function');
    expect(POTIONS['homeward-draught'].heal).toBeUndefined();
  });

  it('the vegan recipe is living root and root bark, and brews the Homeward Draught in any order and with ice', () => {
    expect(brewOf([MAT.root, MAT.rootbark])).toBe('homeward-draught');
    expect(brewOf([MAT.rootbark, MAT.root])).toBe('homeward-draught');
    expect(brewOf([MAT.root, MAT.rootbark, ICE])).toBe('homeward-draught');
    expect(VEGAN_RECIPES.find(r => r.potion === 'homeward-draught')!.slots).toEqual([
      { materials: [MAT.root] }, { materials: [MAT.rootbark] },
    ]);
  });

  it('the beings recipe is a heart of an emotion pattern and living root, and brews the Homeward Draught in any order', () => {
    const h = heart();
    expect(h).toBeDefined();
    expect(brewOf([h, MAT.root])).toBe('homeward-draught');
    expect(brewOf([MAT.root, h])).toBe('homeward-draught');
    expect(brewOf([h, MAT.root, ICE])).toBe('homeward-draught');
    expect(RECIPES.find(r => r.potion === 'homeward-draught')!.slots).toEqual([
      { part: 'heart', path: 'emotion' }, { materials: [MAT.root] },
    ]);
  });
});

describe('the travel rule', () => {
  it('refuses in the order the player is told: sandbox, transition, ego, here; otherwise acts', () => {
    const open = { sandbox: false, transition: false, ego: false, here: false };
    expect(travelRefusal(open)).toBeNull();
    expect(travelRefusal({ ...open, sandbox: true, transition: true, ego: true, here: true })).toBe('sandbox');
    expect(travelRefusal({ ...open, transition: true, ego: true, here: true })).toBe('transition');
    expect(travelRefusal({ ...open, ego: true, here: true })).toBe('ego');
    expect(travelRefusal({ ...open, here: true })).toBe('here');
  });
});

describe('the Homeward Draught: the offer card', () => {
  it('drinking it opens the card and keeps the flask in hand; no drink, no heal, no travel yet', () => {
    const g = rig([HOMEWARD], 0);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.hud.presenceOfferCard).toHaveBeenCalledWith(
      'potion.homeward-draught.name', undefined, 'potion.homeward-draught.question', false, undefined,
      { accept: 'potion.homeward-draught.go', decline: 'potion.homeward-draught.stay', controls: 'potion.homeward-draught.controls' },
    );
    expect(g.pendingTravel).toEqual({ potion: 'homeward-draught', target: ROOTS });
    expect(g.player.hand).toEqual([HOMEWARD]);
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(drinks).not.toHaveBeenCalled();
    expect(g.gate.start).not.toHaveBeenCalled();
  });

  it('"Not yet" keeps the flask and everything else, and asks for nothing', () => {
    const g = rig([HOMEWARD], 0);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    g.resolvePresenceOffer(false);
    expect(g.player.hand).toEqual([HOMEWARD]);
    expect(g.gate.start).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(drinks).not.toHaveBeenCalled();
    expect(g.pendingTravel).toBeNull();
    expect(g.input.modal).toBe(false);
  });

  it('"Go home" spends the flask, emits drink and starts the passage to floor 0', () => {
    const g = rig([HOMEWARD], 0);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    g.resolvePresenceOffer(true);
    expect(g.player.hand).toEqual([]);
    expect(drinks).toHaveBeenCalledWith(expect.objectContaining({ potion: 'homeward-draught', rooms: 0 }));
    expect(g.gate.start).toHaveBeenCalledWith({ to: 'dungeon', at: ROOTS_CELL, float: false });
    expect(g.pendingTravel).toBeNull();
  });
});

describe('the Homeward Draught: where it takes the player', () => {
  it('drinking it from a deep floor moves the player to floor 0 when the passage runs', () => {
    const g = rig([HOMEWARD], 0, DEEP_Y);
    expect(bandOf(DEEP_Y)).toBe(7);
    g.drink();
    g.resolvePresenceOffer(true);
    const [travel] = g.gate.start.mock.calls[0];
    g.passRealm(travel);
    expect(g.teleportPlayer).toHaveBeenCalledWith(...ROOTS_CELL);
    expect(g.realm).toBe('dungeon');
  });

  it('works from the surface and the tree (above floor 0) too', () => {
    const g = rig([HOMEWARD], 0, SURFACE_Y + 1);
    g.drink();
    g.resolvePresenceOffer(true);
    expect(g.gate.start).toHaveBeenCalledTimes(1);
    expect(g.player.hand).toEqual([]);
  });

  it('works from the sky: the passage to the dungeon is the gate the sky already uses', () => {
    const g = rig([HOMEWARD], 0, 40, { realm: 'sky' });
    g.drink();
    g.resolvePresenceOffer(true);
    expect(g.gate.start).toHaveBeenCalledWith({ to: 'dungeon', at: ROOTS_CELL, float: false });
  });

  it('can be drunk again: a second flask asks again and takes the player there again, with no limit per run', () => {
    const g = rig([HOMEWARD, HOMEWARD], 0, DEEP_Y);
    g.drink();
    g.resolvePresenceOffer(true);
    g.player.body.y = DEEP_Y; // the player goes back down
    g.drink();
    g.resolvePresenceOffer(true);
    expect(g.gate.start).toHaveBeenCalledTimes(2);
    expect(g.player.hand).toEqual([]);
  });
});

describe('the Homeward Draught: refusals keep the flask and emit nothing', () => {
  it('is refused in the sandbox: it says so, plays the denied sound, and opens no card', () => {
    const g = rig([HOMEWARD], 0, DEEP_Y, { sandbox: { name: 'scenario' } });
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    denied.mockClear();
    g.drink();
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.homeward-draught.sandbox');
    expect(denied).toHaveBeenCalled();
    expect(g.player.hand).toEqual([HOMEWARD]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.gate.start).not.toHaveBeenCalled();
  });

  it('is refused during a realm transition: the gate is busy, the flask stays', () => {
    const g = rig([HOMEWARD], 0, DEEP_Y, { gate: { busy: true, start: vi.fn() } });
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.homeward-draught.transition');
    expect(g.player.hand).toEqual([HOMEWARD]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
  });

  it('works during a fight: a sealed room does not hold the player, the card opens and the flask waits', () => {
    const g = rig([HOMEWARD], 0, DEEP_Y, { roomState: new Map([[7, { sealed: true, cleared: false, started: true }]]) });
    g.drink();
    expect(g.hud.presenceOfferCard).toHaveBeenCalled();
    expect(g.player.hand).toEqual([HOMEWARD]);
  });

  it('is refused while the Ego ending holds the player, and the card does not open', () => {
    const g = rig([HOMEWARD], 0, DEEP_Y, { egoGodsVisual: true });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.homeward-draught.ego');
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([HOMEWARD]);
  });

  it('is refused when the player already stands in the Roots: a no-op, the flask stays', () => {
    const g = rig([HOMEWARD], 0, ROOTS_Y);
    expect(bandOf(ROOTS_Y)).toBe(ROOTS.floor);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.homeward-draught.here');
    expect(g.player.hand).toEqual([HOMEWARD]);
    expect(drinks).not.toHaveBeenCalled();
  });

  it('a card answered after a fight began still travels: nothing holds the player', () => {
    const g = rig([HOMEWARD], 0, DEEP_Y);
    g.drink();
    g.roomState.set(7, { sealed: true, cleared: false, started: true });
    g.resolvePresenceOffer(true);
    expect(g.gate.start).toHaveBeenCalled();
    expect(g.player.hand).toEqual([]);
  });
});

describe('the Homeward Draught: its text', () => {
  it('has its name, effect, question, answers, controls and refusals in English and Spanish, with no medicine word', () => {
    const banned = /\b(cur(e|es|ed|a|as|ar|ación)|treatment|therap\w*|terapia\w*|medicin\w*|medicat\w*|medicament\w*|tratamiento\w*|doses?|dosis)\b/i;
    const keys = [
      'name', 'effect', 'question', 'go', 'stay', 'controls', 'controls.pad', 'controls.touch', 'sandbox', 'transition', 'ego', 'here',
    ].map(k => `potion.homeward-draught.${k}`);
    for (const [lang, cat] of [['en', EN], ['es', ES]] as const) {
      for (const key of keys) {
        expect(cat.messages[key as keyof typeof cat.messages], `${lang} ${key}`).toBeTruthy();
        expect(cat.messages[key as keyof typeof cat.messages], `${lang} ${key}`).not.toMatch(banned);
      }
    }
    expect(EN.messages['potion.homeward-draught.name']).toBe('Homeward Draught');
    expect(ES.messages['potion.homeward-draught.name']).toBe('Brebaje del regreso');
  });
});
