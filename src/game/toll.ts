import type { Carried } from '../entities/player';
import { HEART } from '../entities/actors';
import type { HeartLayer } from '../entities/hearts';

export function handTollIds(hand: readonly Carried[]): string[] {
  return hand.map((_, i) => `hand:${i}`);
}

/** Each independently selectable copy, with an ordinal when several copies share a practice. */
export function practiceTollEntries<T extends { def: { id: string } }>(items: readonly T[], eligible: (item: T) => boolean) {
  const counts = new Map<string, number>();
  for (const item of items) if (eligible(item)) counts.set(item.def.id, (counts.get(item.def.id) ?? 0) + 1);
  const seen = new Map<string, number>();
  return items.flatMap((item, index) => {
    if (!eligible(item)) return [];
    const ordinal = (seen.get(item.def.id) ?? 0) + 1;
    seen.set(item.def.id, ordinal);
    return [{ id: `item:${index}`, item, ordinal, total: counts.get(item.def.id)! }];
  });
}

export function tollIndex(at: string | undefined): number | null {
  const i = Number(at);
  return at !== undefined && Number.isInteger(i) && i >= 0 && String(i) === at ? i : null;
}

/** The health base heart `i` holds, in damage points: its own part of the health, never rounded up or down. */
export const baseFill = (hp: number, i: number) => Math.max(0, Math.min(HEART, hp - i * HEART));

/**
 * One tile per heart the toll can take, each one separately: `heart:i` for every base heart that holds health,
 * then `layer:j` for every bonus heart. A base heart is paid in health only; the container stays.
 */
export function heartTollIds(hp: number, layers: readonly HeartLayer[]): string[] {
  const base = Array.from({ length: Math.ceil(hp / HEART - 1e-9) }, (_, i) => `heart:${i}`);
  return [...base, ...layers.map((_, j) => `layer:${j}`)];
}

/** What giving the chosen hearts does: the health left, which bonus hearts go, and the health the base hearts took. */
export interface HeartToll {
  /** Health left, in damage points. */
  hp: number;
  /** Bonus heart indexes to remove (into `layers`), each one whole. */
  layers: number[];
  /** Health given with the base hearts, in damage points. */
  lost: number;
}

/**
 * The payment of these hearts, or null when it cannot be paid: a base heart that is not there, or a payment that
 * would leave no health. Each red heart selection costs HEART points from the red health pool, even a partial tile.
 * Containers stay; bonus hearts never touch base health.
 */
export function heartTollPlan(hp: number, layers: readonly HeartLayer[], base: readonly number[], bonus: readonly number[]): HeartToll | null {
  const count = Math.ceil(hp / HEART - 1e-9);
  if (base.some(i => !Number.isInteger(i) || i < 0 || i >= count) || bonus.some(j => !Number.isInteger(j) || j < 0 || j >= layers.length)) return null;
  if (new Set(base).size !== base.length || new Set(bonus).size !== bonus.length) return null;
  const lost = base.length * HEART;
  const left = hp - lost;
  if (left <= 1e-9) return null;
  return { hp: left, layers: [...bonus], lost };
}

/** The base and bonus indexes of the heart tiles a player chose (`heart:i` and `layer:j`). */
export function splitHeartPicks(ids: Iterable<string>): { base: number[]; bonus: number[] } {
  const base: number[] = [], bonus: number[] = [];
  for (const id of ids) {
    const [kind, at] = id.split(':'), i = tollIndex(at);
    if (i === null) continue;
    if (kind === 'heart') base.push(i);
    else if (kind === 'layer') bonus.push(i);
  }
  return { base, bonus };
}

/**
 * The parts of the toll window that scroll, by selector: the card (desktop, and a phone in portrait), the offering
 * layout (a phone), its first section and its summary list (a landscape phone). The window rebuilds its markup on
 * every choice, so each scroll offset is taken before the rebuild and put back after it.
 */
export const TOLL_SCROLLERS = ['.card', '.offering-layout', '.offering-layout > section:first-child', '.offering-summary ul', '.toll-practice'] as const;

/** A part of a window that has a scroll offset, as a DOM element is seen by the toll. */
export interface TollScroller { scrollTop: number }
/** The window: anything that finds its scrolling parts by selector (the `#toll` element in the game). */
export interface TollRoot { querySelector(selector: string): TollScroller | null }
/** Each scrolling part found in the window, with its offset, in the order of `TOLL_SCROLLERS`. */
export type TollScrollMemory = ReadonlyArray<readonly [selector: string, top: number]>;

/** The offsets of the scrolling parts that exist now. A window that was never drawn remembers nothing. */
export function rememberTollScroll(root: TollRoot, selectors: readonly string[] = TOLL_SCROLLERS): TollScrollMemory {
  const kept: [string, number][] = [];
  for (const selector of selectors) {
    const el = root.querySelector(selector);
    if (el) kept.push([selector, el.scrollTop]);
  }
  return kept;
}

/** Puts each remembered offset back on the part that now stands where it was. A part that is gone is skipped. */
export function restoreTollScroll(root: TollRoot, kept: TollScrollMemory): void {
  for (const [selector, top] of kept) {
    const el = root.querySelector(selector);
    if (el) el.scrollTop = top;
  }
}
