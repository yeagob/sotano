// The alembic holds up to three ingredients. Any mixture containing a being's part
// brews with a negative intention; block-only mixtures brew with a positive intention.
// Wrong polarity preserves both ingredients and brew uses, with feedback in the game.

import type { Polarity } from '../combat/polarity';
import type { Carried } from '../entities/player';
import { ascended, isFlask, POTIONS, type Flask } from '../content/potions';
import { partsOf, resolve } from '../content/recipes';
import type { GameBus } from './events';

/** Things the bulb holds at once. A fourth bounces off (BREWING-RULES §2). */
export const BULB = 3;
/** Brews per alembic per run. */
export const BREWS = 3;
/** Seconds after a counted intention hit during which further hits do nothing: one swing or beam counts once. */
export const HIT_GAP = 0.6;

export interface Alembic {
  /** Tree labs never exhaust; determined by their authored position, not saved as Infinity. */
  unlimited?: boolean;
  bulb: Carried[];
  brews: number;
  /** Seconds until the next intention hit counts again. */
  cool: number;
}

export type FeedResult = 'fed' | 'full' | 'cold' | 'alone' | 'fulfilled';
export type HitResult = 'brew' | 'needs-positive' | 'needs-negative' | 'empty' | 'cold' | 'cool';

/** Mixed ingredients follow their being parts; otherwise the mixture is plant/mineral. */
export function brewPolarity(bulb: readonly Carried[]): Polarity {
  return partsOf(bulb).length ? 'negative' : 'positive';
}

export function newAlembic(unlimited = false): Alembic {
  return { bulb: [], brews: BREWS, cool: 0, ...(unlimited ? { unlimited: true } : {}) };
}

export function isCold(a: Alembic) {
  return !a.unlimited && a.brews <= 0;
}

/** Puts one thing from the hand into the bulb. */
export function feed(a: Alembic, item: Carried): FeedResult {
  if (isCold(a)) return 'cold';
  const flask = typeof item === 'object' && isFlask(item);
  if (flask && !ascended(item)) return 'fulfilled';
  if (a.bulb.length && (flask || a.bulb.some(c => typeof c === 'object' && isFlask(c)))) return 'alone';
  if (a.bulb.length >= BULB) return 'full';
  a.bulb.push(item);
  return 'fed';
}

/** An intention hits the alembic. Only the first hit of each HIT_GAP counts. */
export function hit(a: Alembic, polarity: Polarity): HitResult {
  if (a.cool > 0) return 'cool';
  a.cool = HIT_GAP;
  if (isCold(a)) return 'cold';
  if (!a.bulb.length) return 'empty';
  if (polarity !== brewPolarity(a.bulb)) return brewPolarity(a.bulb) === 'negative' ? 'needs-negative' : 'needs-positive';
  a.bulb = [];
  if (!a.unlimited) a.brews--;
  return 'brew';
}

export function tick(a: Alembic, dt: number) {
  a.cool = Math.max(0, a.cool - dt);
}

export interface BrewOutcome { result: HitResult; flask: Flask | null }

export function brew(a: Alembic, polarity: Polarity, bus: GameBus, x: number, y: number, z: number): BrewOutcome {
  const contents = a.bulb.length;
  const flask = resolve(a.bulb);
  const result = hit(a, polarity);
  if (result !== 'brew') return { result, flask: null };
  // an item may ice the flask (Apprenticeship): its hook sets `iced` on the payload
  const ev = bus.emit('brew', { potion: flask.potion, iced: !!flask.iced, contents, x, y, z });
  if (ev.iced) flask.iced = true;
  if (ev.extraSeconds && POTIONS[flask.potion].duration.kind !== 'instant') flask.extraSeconds = ev.extraSeconds;
  return { result, flask };
}

/** Ticks each laboratory once, however many of its tiles the labs map holds. */
export function tickLabs(labs: Iterable<Alembic>, dt: number) {
  for (const a of new Set(labs)) tick(a, dt);
}
