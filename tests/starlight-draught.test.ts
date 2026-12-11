// The Starlight Draught (issue #398): the first user of the potion action seam. Both recipes brew it; drinking it starts
// the star state (starT = STAR_SECONDS, the star heart's rule), a second one resets the time and never adds to it, and
// it never heals. A refused action keeps the flask in hand, plays the denied sound and emits no `drink`.
// Game's methods run on a stand-in object (as in carried-game.test.ts). The player is a real Player.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Player, type Carried } from '../src/entities/player';
import { STAR_SECONDS } from '../src/entities/hearts';
import { MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { POTIONS, type Flask } from '../src/content/potions';
import { ICE, brewOf, RECIPES, VEGAN_RECIPES } from '../src/content/recipes';
import { createBus } from '../src/game/events';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';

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

const STARLIGHT: Flask = { potion: 'starlight-draught' };
const golden = PARTS.find(p => p.kind === 'heart' && p.source === 'golden-eagle')!;

/** A game stand-in holding `hand`, the choice on `active`, with a real player and a bus. */
function rig(hand: Carried[], active: number | null = 0): Rig {
  const player = new Player();
  player.hand = [...hand];
  if (active !== null) player.select(active);
  player.body = { x: 20, y: 20, z: 20, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: false };
  return Object.assign(Object.create(Game.prototype), {
    player,
    bus: createBus(),
    hud: { toast: vi.fn(), toastDrinkHint: vi.fn(), toastWithNotices: vi.fn(), toastPotionDrink: vi.fn() },
    hands: { placed: vi.fn(), holdUp: vi.fn(), update: vi.fn() },
    particles: { burst: vi.fn() },
    potions: { drink: vi.fn() },
    heal: vi.fn(),
  });
}

describe('the Starlight Draught: its recipes', () => {
  it('the vegan recipe is meteorglass and diamond, and brews the Starlight Draught in any order', () => {
    expect(brewOf([MAT.meteorglass, MAT.diamond])).toBe('starlight-draught');
    expect(brewOf([MAT.diamond, MAT.meteorglass])).toBe('starlight-draught');
    expect(brewOf([MAT.diamond, MAT.meteorglass, ICE])).toBe('starlight-draught');
    expect(VEGAN_RECIPES.find(r => r.potion === 'starlight-draught')!.slots).toEqual([
      { materials: [MAT.meteorglass] }, { materials: [MAT.diamond] },
    ]);
  });

  it('the beings recipe is a golden eagle heart and meteorglass, and brews the Starlight Draught in any order', () => {
    expect(brewOf([golden, MAT.meteorglass])).toBe('starlight-draught');
    expect(brewOf([MAT.meteorglass, golden])).toBe('starlight-draught');
    expect(brewOf([golden, MAT.meteorglass, ICE])).toBe('starlight-draught');
    expect(RECIPES.find(r => r.potion === 'starlight-draught')!.slots).toEqual([
      { part: 'heart', pattern: 'golden-eagle' }, { materials: [MAT.meteorglass] },
    ]);
  });
});

describe('the Starlight Draught: what drinking it does', () => {
  it('starts the star state for STAR_SECONDS, takes the flask, and emits drink without healing', () => {
    const g = rig([STARLIGHT], 0);
    const drinks = vi.fn();
    g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
    expect(g.player.starT).toBe(0);
    g.drink();
    expect(g.player.starT).toBe(STAR_SECONDS);
    expect(STAR_SECONDS).toBe(30);
    expect(g.heal).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([]);
    expect(g.potions.drink).toHaveBeenCalledWith(STARLIGHT);
    expect(drinks).toHaveBeenCalledWith(expect.objectContaining({ potion: 'starlight-draught' }));
  });

  it('a second draught resets the star time to 30 and never adds to it', () => {
    const g = rig([STARLIGHT, STARLIGHT], 0);
    g.drink();
    g.player.starT = 10; // time passes in the world
    g.drink();
    expect(g.player.starT).toBe(STAR_SECONDS);
    expect(g.player.starT).not.toBeGreaterThan(STAR_SECONDS);
  });

  it('a star heart and the draught start the same state: the same starT', () => {
    const g = rig([STARLIGHT], 0);
    g.startStar();
    expect(g.player.starT).toBe(STAR_SECONDS);
  });
});

describe('the potion action seam: a refused drink keeps the flask', () => {
  it('a refused action keeps the flask in hand, plays the denied sound, shows its toast and emits no drink', () => {
    const def = POTIONS['starlight-draught'];
    const saved = def.action;
    def.action = () => ({ acted: false, toast: 'toast.noBombs' });
    try {
      const g = rig([STARLIGHT], 0);
      const drinks = vi.fn();
      g.bus.on('drink', { priority: 0, source: 'test', fn: drinks });
      denied.mockClear();
      g.drink();
      expect(g.player.hand).toEqual([STARLIGHT]);
      expect(g.potions.drink).not.toHaveBeenCalled();
      expect(g.heal).not.toHaveBeenCalled();
      expect(drinks).not.toHaveBeenCalled();
      expect(g.player.starT).toBe(0);
      expect(denied).toHaveBeenCalled();
      expect(g.hud.toast).toHaveBeenCalledWith('toast.noBombs');
    } finally {
      def.action = saved;
    }
  });
});

describe('the Starlight Draught: its text', () => {
  it('has a name and an effect in English and Spanish, with no medicine word', () => {
    const banned = /\b(cur(e|es|ed|a|as|ar|ación)|treatment|therap\w*|terapia\w*|medicin\w*|medicat\w*|medicament\w*|tratamiento\w*|doses?|dosis)\b/i;
    for (const [lang, cat] of [['en', EN], ['es', ES]] as const) {
      for (const key of ['potion.starlight-draught.name', 'potion.starlight-draught.effect'] as const) {
        expect(cat.messages[key], `${lang} ${key}`).toBeTruthy();
        expect(cat.messages[key], `${lang} ${key}`).not.toMatch(banned);
      }
    }
    expect(EN.messages['potion.starlight-draught.name']).toBe('Starlight Draught');
    expect(ES.messages['potion.starlight-draught.name']).toBe('Brebaje de luz estelar');
  });
});
