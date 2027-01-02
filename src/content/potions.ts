import type { MessageKey } from '../i18n';
import type { Carried } from '../entities/player';
import type { ItemIcon, StatModSpec } from '../items/types';
import { pal, type PalToken, type PathName } from './palette';
import type { PartDef } from './parts';
import type { TravelTarget } from './travel';
import { ROOTS, SKYWARD, SURFACE } from './travel';

export const POTION_IDS = [
  'plain-tonic', 'restoring-draught', 'footing-tincture', 'spring-tonic',
  'clear-infusion', 'questioning-tincture', 'ember-tonic', 'patient-draught',
  'meal-small', 'meal-hearty', 'berserker-draught', 'rebirth-draught',
  'mending-tonic', 'full-restoring-draught',
  'nimble-tincture', 'nimble-cordial', 'nimble-elixir',
  'lucid-tincture', 'lucid-cordial', 'lucid-elixir',
  'tender-tincture', 'tender-cordial', 'tender-elixir',
  'steadfast-tincture', 'steadfast-cordial', 'steadfast-elixir',
  'echo-draught',
  'folding-tincture',
  'starlight-draught',
  'reconsidering-tincture',
  'shedding-draught',
  'homeward-draught',
  'skyward-draught',
  'surface-draught',
  'fresh-eyes-tincture',
  'discernment-elixir',
  'elixir-of-choice',
  'twinning-draught',
  'reflecting-draught',
  'kairos-elixir',
] as const;
export type PotionId = (typeof POTION_IDS)[number];

export interface Flask { unexpectedSpent?: true; potion: PotionId; iced?: true; extraSeconds?: number; echo?: string; sips?: number }

export type Duration =
  | { kind: 'instant' }
  | { kind: 'rooms'; rooms: number }
  | { kind: 'floor' };

/** 1 common, 2 uncommon, 3 rare: the weight of each potion in the chest and crate draws (issue #398). */
export type PotionTier = 1 | 2 | 3;

/**
 * What a potion's action reports when it is drunk (issue #398). `acted` takes the flask out of the hand and emits
 * `drink`; a refusal keeps the flask in the hand, plays the denied sound and shows `toast`, and emits nothing.
 * `asked` (issue #345): the action opened its own question first (the offer card); the flask stays in hand, with no
 * sound and no `drink`, until the question is answered: yes performs the action, no keeps the flask.
 * `drink`; a refusal keeps the flask in the hand, plays the denied sound and shows `toast`, and emits nothing. `asked`
 * (issue #430) opens an offer card: the flask stays in hand until the card's answer, and nothing is played yet.
 */
export type PotionOutcome = { acted: true } | { acted: false; toast: MessageKey } | { acted: false; asked: true };

/** The game's side of a potion action: the few things an action may do. `Game` implements it. */
export interface PotionHost {
  /** Starts the star state (the star heart's rules); a second star resets its time, never adds to it. */
  startStar(): void;
  /** Draws again every practice lying uncollected in the room the player stands in (issue #343); refused outside a room. */
  redrawRoomPractices(): PotionOutcome;
  /** Asks which held practice goes and lets it go for a new draw (issue #345): `asked`, or a refusal when none can. */
  reconsider(): PotionOutcome;
  /** Asks whether every held practice that can be let go is replaced by a new draw (issue #344): `asked`, or a refusal. */
  shedAll(): PotionOutcome;
  /** Asks which held practice goes on the held-practice chooser and replaces it by a new draw (issue #346): `asked`, or a refusal. */
  rerollChosen(): PotionOutcome;
  /** Asks which practice of the treasure pool, up to quality 3, the player takes into the hand (issue #347): `asked`, or a refusal. */
  chooseAnyPractice(): PotionOutcome;
  /** Asks which held practice gets one more copy on the held-practice chooser (issue #311): `asked`, or a refusal. */
  twinChosen(): PotionOutcome;
  /** Gives one more copy of the practice lying in the room the player stands in, the original staying where it lies (issue #311). */
  reflectInRoom(): PotionOutcome;
  stopTime(): PotionOutcome;
  /** The travel seam (issue #430): asks first on the offer card, then takes the player to `target`; a yes spends the flask. */
  askTravel(potion: PotionId, target: TravelTarget): PotionOutcome;
}

/** A potion's own action, beyond heal and stats; `Game.drink()` reads it before the flask leaves the hand. */
export type PotionAction = (host: PotionHost) => PotionOutcome;

export interface PotionDef {
  id: PotionId;
  path: PathName;
  liquid: PalToken;
  name: MessageKey;
  effect: MessageKey;
  phrase: MessageKey;
  duration: Duration;
  tier: PotionTier;
  heal?: number;
  stats?: readonly StatModSpec[];
  locks?: number;
  berserk?: true;
  /** Cooked in a kitchen, never brewed: it has no recipe. */
  meal?: true;
  /** Drinking it asks first, then starts a new run keeping the practices in hand (game.ts; never in the sandbox). */
  rebirth?: true;
  echo?: true;
  /** A special action (issue #398): when it refuses, the flask stays in hand. */
  action?: PotionAction;
  sips?: number;
}

const INSTANT: Duration = { kind: 'instant' };
const FLOOR: Duration = { kind: 'floor' };
const ROOMS = (rooms: number): Duration => ({ kind: 'rooms', rooms });

type Extra = Pick<PotionDef, 'heal' | 'stats' | 'locks' | 'meal' | 'berserk' | 'rebirth' | 'echo' | 'action' | 'sips'>;

const mul = (stat: StatModSpec['stat'], value: number): StatModSpec => ({ stat, layer: 'mul', value });
const add = (stat: StatModSpec['stat'], value: number): StatModSpec => ({ stat, layer: 'add', value });

const potion = (id: PotionId, path: PathName, liquid: PalToken, duration: Duration, tier: PotionTier, extra: Extra = {}): PotionDef =>
  ({ id, path, liquid, duration, tier, name: `potion.${id}.name` as MessageKey, effect: `potion.${id}.effect` as MessageKey, phrase: `potion.${id}.phrase` as MessageKey, ...extra });

/** The Starlight Draught's action: the star state, as the star heart starts it (issue #398). */
const startStar: PotionAction = host => { host.startStar(); return { acted: true }; };

/** The Fresh Eyes Tincture's action: the room's lying practices are drawn again (issue #343). */
const redrawRoomPractices: PotionAction = host => host.redrawRoomPractices();
/** The Reconsidering Tincture's action: asks first, then replaces the most recent rerollable practice (issue #345). */
const reconsider: PotionAction = host => host.reconsider();
/** The Homeward Draught's action: asks first, then takes the player to the Roots through the travel seam (issue #430). */
const goHome: PotionAction = host => host.askTravel('homeward-draught', ROOTS);

/** The Skyward Draught's action: asks first, then takes the player to the sky's arrival deck through the realm gate (issue #785). */
const goSkyward: PotionAction = host => host.askTravel('skyward-draught', SKYWARD);
/** The Shedding Draught's action: asks first, then replaces every rerollable held practice (issue #344). */
const shed: PotionAction = host => host.shedAll();
/** The Surface Draught's action: asks first, then takes the player up to the grass above the Roots (issue #784). */
const goSurface: PotionAction = host => host.askTravel('surface-draught', SURFACE);
/** The Discernment Elixir's action: the held-practice chooser, then the chosen practice is rerolled (issue #346). */
const chooseReroll: PotionAction = host => host.rerollChosen();
/** The Elixir of Choice's action: the chooser lists the treasure, and the pick is gained (issue #347). */
const chooseAny: PotionAction = host => host.chooseAnyPractice();
/** The Twinning Draught's action: the held-practice chooser, the last practice taken first, then one more copy (issue #311). */
const chooseTwin: PotionAction = host => host.twinChosen();
/** The Reflecting Draught's action: one more copy of the practice lying in this room, the original staying (issue #311). */
const reflect: PotionAction = host => host.reflectInRoom();
const stopTime: PotionAction = host => host.stopTime();

/** The chance weight of a potion of each tier in a chest's draw (issue #398): 6, 3 and 1. */
export const CHEST_TIER_WEIGHT: Readonly<Record<PotionTier, number>> = { 1: 6, 2: 3, 3: 1 };
/** The chance weight of a potion of each tier in a crate's draw: 3 and 1; tier 3 never drops from a crate. */
export const CRATE_TIER_WEIGHT: Readonly<Record<PotionTier, number>> = { 1: 3, 2: 1, 3: 0 };

export const POTIONS: Record<PotionId, PotionDef> = {
  'plain-tonic': potion('plain-tonic', 'body', 'bone.faded', INSTANT, 1, { heal: 4 }),
  'restoring-draught': potion('restoring-draught', 'body', 'living.glow', INSTANT, 1, { heal: 8, sips: 2 }),
  'footing-tincture': potion('footing-tincture', 'body', 'mat.deepstone.hi', ROOMS(3), 1, { stats: [{ stat: 'kick', layer: 'mul', value: 1.5 }], sips: 3 }),
  'spring-tonic': potion('spring-tonic', 'body', 'mat.grass.hi', FLOOR, 1, { stats: [{ stat: 'jump', layer: 'mul', value: 1.4 }], sips: 3 }),
  'clear-infusion': potion('clear-infusion', 'mind', 'el.water.surface', ROOMS(3), 1, {
    stats: [{ stat: 'range', layer: 'mul', value: 1.3 }, { stat: 'shotSpeed', layer: 'mul', value: 1.2 }], sips: 3,
  }),
  'questioning-tincture': potion('questioning-tincture', 'mind', 'iron.hi', FLOOR, 2, { locks: 1 }),
  'ember-tonic': potion('ember-tonic', 'will', 'el.ember.hot', ROOMS(3), 1, { stats: [{ stat: 'fireRate', layer: 'mul', value: 1.3 }], sips: 3 }),
  // meals: cooked in a kitchen (game/kitchen.ts), eaten with the drink key like any flask
  'meal-small': potion('meal-small', 'body', 'bone.faded', INSTANT, 1, { heal: 4, meal: true }),
  'meal-hearty': potion('meal-hearty', 'body', 'copper.base', INSTANT, 1, { heal: 8, meal: true }),
  'patient-draught': potion('patient-draught', 'will', 'copper.base', FLOOR, 1, { stats: [{ stat: 'mining', layer: 'mul', value: 1.6 }], sips: 3 }),
  'berserker-draught': potion('berserker-draught', 'will', 'heart.berserker.ember', ROOMS(2), 2, { berserk: true }),
  'rebirth-draught': potion('rebirth-draught', 'mind', 'path.milagros.glow', INSTANT, 3, { rebirth: true }),
  'mending-tonic': potion('mending-tonic', 'body', 'bone.dim', INSTANT, 1, { heal: 6, sips: 3 }),
  'full-restoring-draught': potion('full-restoring-draught', 'body', 'heart.blood.base', INSTANT, 2, { heal: 12, sips: 3 }),
  'nimble-tincture': potion('nimble-tincture', 'body', 'path.body.base', ROOMS(2), 1, { stats: [mul('moveSpeed', 1.2)], sips: 3 }),
  'nimble-cordial': potion('nimble-cordial', 'body', 'path.body.glow', ROOMS(3), 2, { stats: [mul('moveSpeed', 1.3)], sips: 3 }),
  'nimble-elixir': potion('nimble-elixir', 'body', 'path.body.dark', FLOOR, 2, { stats: [mul('moveSpeed', 1.3), mul('jump', 1.2)], sips: 3 }),
  'lucid-tincture': potion('lucid-tincture', 'mind', 'path.mind.base', ROOMS(2), 1, { stats: [mul('shotSpeed', 1.2)], sips: 3 }),
  'lucid-cordial': potion('lucid-cordial', 'mind', 'path.mind.glow', ROOMS(3), 2, { stats: [mul('shotSpeed', 1.3)], sips: 3 }),
  'lucid-elixir': potion('lucid-elixir', 'mind', 'path.mind.dark', FLOOR, 2, { stats: [mul('shotSpeed', 1.3), mul('range', 1.2)], sips: 3 }),
  'tender-tincture': potion('tender-tincture', 'emotion', 'path.emotion.base', ROOMS(2), 1, { stats: [add('luck', 0.5)], sips: 3 }),
  'tender-cordial': potion('tender-cordial', 'emotion', 'path.emotion.glow', ROOMS(3), 2, { stats: [add('luck', 1)], sips: 3 }),
  'tender-elixir': potion('tender-elixir', 'emotion', 'path.emotion.dark', FLOOR, 2, { stats: [add('luck', 1), mul('invuln', 1.2)], sips: 3 }),
  'steadfast-tincture': potion('steadfast-tincture', 'will', 'path.will.base', ROOMS(2), 1, { stats: [mul('damage', 1.2)], sips: 3 }),
  'steadfast-cordial': potion('steadfast-cordial', 'will', 'path.will.glow', ROOMS(3), 2, { stats: [mul('damage', 1.3)], sips: 3 }),
  'steadfast-elixir': potion('steadfast-elixir', 'will', 'path.will.dark', FLOOR, 2, { stats: [mul('damage', 1.3), mul('fireRate', 1.2)], sips: 3 }),
  'echo-draught': potion('echo-draught', 'mind', 'path.milagros.base', ROOMS(2), 3, { echo: true, sips: 3 }),
  'folding-tincture': potion('folding-tincture', 'body', 'mat.dirt.hi', ROOMS(3), 1, { stats: [{ stat: 'crouch', layer: 'add', value: 1 }], sips: 3 }),
  'starlight-draught': potion('starlight-draught', 'will', 'light.gold', INSTANT, 2, { action: startStar }),
  'reconsidering-tincture': potion('reconsidering-tincture', 'mind', 'ore.verdigris.hi', INSTANT, 2, { action: reconsider }),
  'shedding-draught': potion('shedding-draught', 'body', 'mat.oldbark.hi', INSTANT, 3, { action: shed }),
  'homeward-draught': potion('homeward-draught', 'emotion', 'mat.root.hi', INSTANT, 2, { action: goHome }),
  'skyward-draught': potion('skyward-draught', 'mind', 'mat.cloud.hi', INSTANT, 2, { action: goSkyward }),
  'surface-draught': potion('surface-draught', 'body', 'mat.grass.base', INSTANT, 2, { action: goSurface }),
  'fresh-eyes-tincture': potion('fresh-eyes-tincture', 'mind', 'ore.quicksilver.hi', INSTANT, 2, { action: redrawRoomPractices }),
  'discernment-elixir': potion('discernment-elixir', 'mind', 'ore.tin.hi', INSTANT, 3, { action: chooseReroll }),
  'elixir-of-choice': potion('elixir-of-choice', 'will', 'mat.starresin.hi', INSTANT, 3, { action: chooseAny }),
  'twinning-draught': potion('twinning-draught', 'emotion', 'mat.meteorglass.hi', INSTANT, 3, { action: chooseTwin }),
  'reflecting-draught': potion('reflecting-draught', 'mind', 'mat.solarglass.hi', INSTANT, 3, { action: reflect }),
  'kairos-elixir': potion('kairos-elixir', 'will', 'path.milagros.dark', INSTANT, 3, { action: stopTime, sips: 3 }),
};

/** Every potion that is drunk from a bottle: the whole list without the meals. */
export const DRINK_IDS: readonly PotionId[] = POTION_IDS.filter(id => !POTIONS[id].meal);
/** Every meal, the food the kitchen cooks (game/kitchen.ts). Containers give food from this list (issue #610). */
export const MEAL_IDS: readonly PotionId[] = POTION_IDS.filter(id => POTIONS[id].meal === true);

export function isFlask(c: Carried): c is Flask {
  return typeof c === 'object' && 'potion' in c;
}

export function flaskRooms(f: Flask): number {
  const d = POTIONS[f.potion].duration;
  return d.kind === 'rooms' ? d.rooms + (f.iced ? 1 : 0) : 0;
}

/** Provisional tuning: one old room is 60 s; old floor-wide effects get 4 min. Ice adds 60 s. */
export const POTION_ROOM_SECONDS = 60;
export const POTION_FLOOR_SECONDS = 240;
export function flaskSeconds(f: Flask): number {
  const d = POTIONS[f.potion].duration;
  if (d.kind === 'instant') return 0;
  return (d.kind === 'floor' ? POTION_FLOOR_SECONDS : d.rooms * POTION_ROOM_SECONDS) + (f.iced ? POTION_ROOM_SECONDS : 0) + (f.extraSeconds ?? 0);
}

export const flaskSips = (potion: PotionId): number => POTIONS[potion].sips ?? 1;

export function sipsLeft(f: Flask): number {
  const total = flaskSips(f.potion);
  return Math.max(1, Math.min(f.sips ?? total, total));
}

export const sipSeconds = (f: Flask): number => Math.round(flaskSeconds(f) / flaskSips(f.potion));
export const sipHeal = (f: Flask): number => (POTIONS[f.potion].heal ?? 0) / flaskSips(f.potion);

export function afterSip(f: Flask): Flask | null {
  const left = sipsLeft(f) - 1;
  return left > 0 ? { ...f, sips: left } : null;
}

export const ASCENTS: Partial<Record<PotionId, PotionId>> = {
  'plain-tonic': 'mending-tonic', 'mending-tonic': 'restoring-draught', 'restoring-draught': 'full-restoring-draught',
  'nimble-tincture': 'nimble-cordial', 'nimble-cordial': 'nimble-elixir',
  'lucid-tincture': 'lucid-cordial', 'lucid-cordial': 'lucid-elixir',
  'tender-tincture': 'tender-cordial', 'tender-cordial': 'tender-elixir',
  'steadfast-tincture': 'steadfast-cordial', 'steadfast-cordial': 'steadfast-elixir',
  'meal-small': 'meal-hearty',
};

export function ascended(f: Flask): Flask | null {
  const potion = ASCENTS[f.potion];
  if (!potion) return null;
  const { sips, ...rest } = f;
  const next: Flask = { ...rest, potion };
  if (sips !== undefined) next.sips = Math.min(sips, flaskSips(potion));
  if (POTIONS[potion].duration.kind === 'instant') { delete next.iced; delete next.extraSeconds; }
  return next;
}

export function flaskDef(f: Flask): Pick<PartDef, 'id' | 'icon' | 'color'> {
  return { id: `flask.${f.potion}${f.echo ? `.${f.echo}` : ''}${f.iced ? '.iced' : ''}${sipsLeft(f) < flaskSips(f.potion) ? `.${sipsLeft(f)}` : ''}`, icon: flaskIcon(f.potion, sipsLeft(f)), color: pal(POTIONS[f.potion].liquid) };
}

export function carriedDef(c: PartDef | Flask): Pick<PartDef, 'id' | 'icon' | 'color'> {
  if (isFlask(c)) return flaskDef(c);
  return c.familyItem ? { id: c.familyItem.id, icon: c.familyItem.icon, color: c.color } : c;
}

/** The kitchen's meals are food, not bottles (issue #291): a chicken drumstick for the flesh meal, a bowl of soup for the hearty one. */
const MEAL_ICONS: Partial<Record<PotionId, ItemIcon>> = {
  'meal-small': {
    rows: [
      '............',
      '........bbb.',
      '........bbb.',
      '...ccccbbb..',
      '..chhcccbb..',
      '.chhccccc...',
      '.hccccccd...',
      '.ccccccccd..',
      '.ccccccccd..',
      '.cccccccd...',
      '..ccccdd....',
      '............',
    ],
    palette: { b: pal('bone.paper'), c: pal('copper.base'), h: pal('copper.hi'), d: pal('copper.dark') },
  },
  'meal-hearty': {
    rows: [
      '............',
      '............',
      '.wwwwwwwwww.',
      '.wssgsssgsw.',
      '..wssssssw..',
      '..wkkkkkkw..',
      '...kkkkkk...',
      '....kkkk....',
      '...kkkkkk...',
      '..kkkkkkkk..',
      '............',
      '............',
    ],
    palette: { w: pal('limestone.hi'), k: pal('limestone.base'), s: pal('copper.dark'), g: pal('mat.grass.hi') },
  },
};

const BOTTLE_LEVELS = 5;

export function flaskIcon(potion: PotionId, left = flaskSips(potion)): ItemIcon {
  const meal = MEAL_ICONS[potion];
  if (meal) return meal;
  const empty = BOTTLE_LEVELS - Math.ceil(BOTTLE_LEVELS * left / flaskSips(potion));
  let level = 0;
  return {
    rows: [
      '............',
      '....oooo....',
      '.....oo.....',
      '.....oo.....',
      '....oggo....',
      '...ogllgo...',
      '..ogllllgo..',
      '..ogllllgo..',
      '..ogllllgo..',
      '..ogllllgo..',
      '...oggggo...',
      '....oooo....',
    ].map(row => row.includes('l') && level++ < empty ? row.replaceAll('l', '.') : row),
    palette: { o: pal('ink.void'), g: pal('bone.paper'), l: pal(POTIONS[potion].liquid) },
  };
}
