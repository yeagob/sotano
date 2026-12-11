// The Surface Draught (issue #784): a travel potion to the grass above the Roots (the band SURFACE). Both recipes brew it
// (a vegan one of grass and dirt; a beings one of a heart of the mountain goat and grass). Drinking it asks first on the
// offer card; a yes spends the flask and takes the player to the surface arrival cell through the realm gate; a no keeps the
// flask. It has no limit per run. It is refused (flask kept, no `drink`) in the sandbox, during a realm transition, while a
// fight seals a room, and when the player already stands on the surface. Game's methods run on a stand-in object (as in
// homeward-draught.test.ts). The player is a real Player.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Player, type Carried } from '../src/entities/player';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { POTION_IDS, POTIONS, type Flask } from '../src/content/potions';
import { ICE, RECIPES, VEGAN_RECIPES, brewOf } from '../src/content/recipes';
import { ROOTS, SURFACE as SURFACE_TARGET, SURFACE_BAND, travelRefusal } from '../src/content/travel';
import { createBus } from '../src/game/events';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { bandOf, floorY, SURFACE, SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { SURFACE_ARRIVAL, STAIR_TOP, WELL, stepPos, wellPos } from '../src/world/staircase';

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

const SURFACE_DRAUGHT: Flask = { potion: 'surface-draught' };
/** The arrival cell as the gate is asked for it: the surface arrival, as integers. */
const ARRIVAL = [5, 168, 5] as const;
/** A height deep in floor 7's band (the Roots are floor 0; the surface is above them). */
const DEEP_Y = floorY(7) + 2;
/** A height in the Roots' band (floor 0). */
const ROOTS_Y = floorY(0) + 2;
/** On the surface: the stand over the grass (STAIR_TOP, the first row above SURFACE_Y). */
const SURFACE_Y_STAND = SURFACE_Y + 1;
const goat = (): Carried => PARTS.find(p => p.kind === 'heart' && p.source === 'mountain-goat')!;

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
    floors: new Map(),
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

describe('the Surface Draught: its definition and recipes', () => {
  it('is an instant body potion of tier 2 on the grass liquid, with an action and no heal', () => {
    expect(POTION_IDS).toContain('surface-draught');
    expect(POTIONS['surface-draught']).toMatchObject({
      path: 'body', liquid: 'mat.grass.base', duration: { kind: 'instant' }, tier: 2,
    });
    expect(POTIONS['surface-draught'].action).toBeTypeOf('function');
    expect(POTIONS['surface-draught'].heal).toBeUndefined();
  });

  it('the vegan recipe is grass and dirt, and brews the Surface Draught in any order and with ice', () => {
    expect(brewOf([MAT.grass, MAT.dirt])).toBe('surface-draught');
    expect(brewOf([MAT.dirt, MAT.grass])).toBe('surface-draught');
    expect(brewOf([MAT.grass, MAT.dirt, ICE])).toBe('surface-draught');
    expect(VEGAN_RECIPES.find(r => r.potion === 'surface-draught')!.slots).toEqual([
      { materials: [MAT.grass] }, { materials: [MAT.dirt] },
    ]);
  });

  it('the beings recipe is a heart of the mountain goat and grass, and brews the Surface Draught in any order', () => {
    const h = goat();
    expect(h).toBeDefined();
    expect(brewOf([h, MAT.grass])).toBe('surface-draught');
    expect(brewOf([MAT.grass, h])).toBe('surface-draught');
    expect(brewOf([h, MAT.grass, ICE])).toBe('surface-draught');
    expect(RECIPES.find(r => r.potion === 'surface-draught')!.slots).toEqual([
      { part: 'heart', pattern: 'mountain-goat' }, { materials: [MAT.grass] },
    ]);
  });
});

describe('the surface as a place', () => {
  it('the target band is the code\'s SURFACE band, and the surface is the band above floor 0', () => {
    expect(SURFACE_BAND).toBe(SURFACE);
    expect(SURFACE_TARGET).toMatchObject({ id: 'surface', floor: SURFACE, arrival: 'surface' });
    expect(bandOf(SURFACE_Y_STAND)).toBe(SURFACE);
    expect(bandOf(ROOTS_Y)).toBe(ROOTS.floor);
  });

  it('the arrival is the top step of the staircase: the grass at the well\'s south-east corner, the stand over it', () => {
    expect(STAIR_TOP).toBe(SURFACE_Y + 1);
    expect(SURFACE_ARRIVAL).toEqual([WELL.x1, STAIR_TOP, WELL.z1]);
    expect(stepPos(STAIR_TOP)).toBe(wellPos(WELL.x1, WELL.z1));
    expect(SURFACE_ARRIVAL[0]).toBeLessThan(WORLD_SIZE.sx);
    expect(SURFACE_ARRIVAL[2]).toBeLessThan(WORLD_SIZE.sz);
  });

  it('the rule refuses a travel to the surface while the player already stands on it, and not from below', () => {
    const open = { sandbox: false, transition: false, ego: false, here: false };
    expect(travelRefusal({ ...open, here: bandOf(SURFACE_Y_STAND) === SURFACE_TARGET.floor })).toBe('here');
    expect(travelRefusal({ ...open, here: bandOf(DEEP_Y) === SURFACE_TARGET.floor })).toBeNull();
  });
});

describe('the Surface Draught: the offer card', () => {
  it('drinking it opens the card and keeps the flask in hand; no drink, no heal, no travel yet', () => {
    const g = rig([SURFACE_DRAUGHT], 0);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.hud.presenceOfferCard).toHaveBeenCalledWith(
      'potion.surface-draught.name', undefined, 'potion.surface-draught.question', false, undefined,
      { accept: 'potion.surface-draught.go', decline: 'potion.surface-draught.stay', controls: 'potion.surface-draught.controls' },
    );
    expect(g.pendingTravel).toEqual({ potion: 'surface-draught', target: SURFACE_TARGET });
    expect(g.player.hand).toEqual([SURFACE_DRAUGHT]);
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(drinks).not.toHaveBeenCalled();
    expect(g.gate.start).not.toHaveBeenCalled();
  });

  it('"Not yet" keeps the flask and everything else, and asks for nothing', () => {
    const g = rig([SURFACE_DRAUGHT], 0);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    g.resolvePresenceOffer(false);
    expect(g.player.hand).toEqual([SURFACE_DRAUGHT]);
    expect(g.gate.start).not.toHaveBeenCalled();
    expect(g.potions.drink).not.toHaveBeenCalled();
    expect(drinks).not.toHaveBeenCalled();
    expect(g.pendingTravel).toBeNull();
    expect(g.input.modal).toBe(false);
  });

  it('"Go up" spends the flask, emits drink and starts the passage to the surface arrival', () => {
    const g = rig([SURFACE_DRAUGHT], 0);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    g.resolvePresenceOffer(true);
    expect(g.player.hand).toEqual([]);
    expect(drinks).toHaveBeenCalledWith(expect.objectContaining({ potion: 'surface-draught', rooms: 0 }));
    expect(g.gate.start).toHaveBeenCalledWith({ to: 'dungeon', at: ARRIVAL, float: false });
    expect(g.pendingTravel).toBeNull();
  });
});

describe('the Surface Draught: where it takes the player', () => {
  it('drinking it from a deep floor reaches the surface when the passage runs', () => {
    const g = rig([SURFACE_DRAUGHT], 0, DEEP_Y);
    expect(bandOf(DEEP_Y)).toBe(7);
    g.drink();
    g.resolvePresenceOffer(true);
    const [travel] = g.gate.start.mock.calls[0];
    g.passRealm(travel);
    expect(g.teleportPlayer).toHaveBeenCalledWith(...ARRIVAL);
    expect(g.realm).toBe('dungeon');
  });

  it('works from the Roots too, and from the sky: the passage is the one the sky already uses', () => {
    const roots = rig([SURFACE_DRAUGHT], 0, ROOTS_Y);
    roots.drink();
    roots.resolvePresenceOffer(true);
    expect(roots.gate.start).toHaveBeenCalledWith({ to: 'dungeon', at: ARRIVAL, float: false });
    const sky = rig([SURFACE_DRAUGHT], 0, 40, { realm: 'sky' });
    sky.drink();
    sky.resolvePresenceOffer(true);
    expect(sky.gate.start).toHaveBeenCalledWith({ to: 'dungeon', at: ARRIVAL, float: false });
  });

  it('can be drunk again: a second flask asks again and takes the player up again, with no limit per run', () => {
    const g = rig([SURFACE_DRAUGHT, SURFACE_DRAUGHT], 0, DEEP_Y);
    g.drink();
    g.resolvePresenceOffer(true);
    g.player.body.y = DEEP_Y; // the player goes back down
    g.drink();
    g.resolvePresenceOffer(true);
    expect(g.gate.start).toHaveBeenCalledTimes(2);
    expect(g.player.hand).toEqual([]);
  });
});

describe('the Surface Draught: refusals keep the flask and emit nothing', () => {
  it('is refused in the sandbox: it says so, plays the denied sound, and opens no card', () => {
    const g = rig([SURFACE_DRAUGHT], 0, DEEP_Y, { sandbox: { name: 'scenario' } });
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    denied.mockClear();
    g.drink();
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.surface-draught.sandbox');
    expect(denied).toHaveBeenCalled();
    expect(g.player.hand).toEqual([SURFACE_DRAUGHT]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.gate.start).not.toHaveBeenCalled();
  });

  it('is refused during a realm transition: the gate is busy, the flask stays', () => {
    const g = rig([SURFACE_DRAUGHT], 0, DEEP_Y, { gate: { busy: true, start: vi.fn() } });
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.surface-draught.transition');
    expect(g.player.hand).toEqual([SURFACE_DRAUGHT]);
    expect(drinks).not.toHaveBeenCalled();
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
  });

  it('works during a fight: a sealed room does not hold the player, the card opens and the flask waits', () => {
    const g = rig([SURFACE_DRAUGHT], 0, DEEP_Y, { roomState: new Map([[7, { sealed: true, cleared: false, started: true }]]) });
    g.drink();
    expect(g.hud.presenceOfferCard).toHaveBeenCalled();
    expect(g.player.hand).toEqual([SURFACE_DRAUGHT]);
  });

  it('is refused while the Ego ending holds the player, and the card does not open', () => {
    const g = rig([SURFACE_DRAUGHT], 0, DEEP_Y, { egoGodsVisual: true });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.surface-draught.ego');
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([SURFACE_DRAUGHT]);
  });

  it('is refused when the player already stands on the surface: a no-op, the flask stays', () => {
    const g = rig([SURFACE_DRAUGHT], 0, SURFACE_Y_STAND);
    expect(bandOf(SURFACE_Y_STAND)).toBe(SURFACE);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    g.drink();
    expect(g.hud.toast).toHaveBeenCalledWith('potion.surface-draught.here');
    expect(g.hud.presenceOfferCard).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([SURFACE_DRAUGHT]);
    expect(drinks).not.toHaveBeenCalled();
  });

  it('a card answered after a fight began still travels: nothing holds the player', () => {
    const g = rig([SURFACE_DRAUGHT], 0, DEEP_Y);
    g.drink();
    g.roomState.set(7, { sealed: true, cleared: false, started: true });
    g.resolvePresenceOffer(true);
    expect(g.gate.start).toHaveBeenCalled();
    expect(g.player.hand).toEqual([]);
  });
});

describe('the Surface Draught: its text', () => {
  it('has its name, effect, question, answers, controls and refusals in English and Spanish, with no medicine word', () => {
    const banned = /\b(cur(e|es|ed|a|as|ar|ación)|treatment|therap\w*|terapia\w*|medicin\w*|medicat\w*|medicament\w*|tratamiento\w*|doses?|dosis)\b/i;
    const keys = [
      'name', 'effect', 'question', 'go', 'stay', 'controls', 'controls.pad', 'controls.touch', 'sandbox', 'transition', 'ego', 'here',
    ].map(k => `potion.surface-draught.${k}`);
    for (const [lang, cat] of [['en', EN], ['es', ES]] as const) {
      for (const key of keys) {
        expect(cat.messages[key as keyof typeof cat.messages], `${lang} ${key}`).toBeTruthy();
        expect(cat.messages[key as keyof typeof cat.messages], `${lang} ${key}`).not.toMatch(banned);
      }
    }
    expect(EN.messages['potion.surface-draught.name']).toBe('Surface Draught');
    expect(ES.messages['potion.surface-draught.name']).toBe('Brebaje de la superficie');
  });
});
