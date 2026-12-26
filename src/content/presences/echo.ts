import type { Rng } from '../../core/rng';
import { isPromised, isUnlockGift } from '../../items/pool';
import type { ItemDef } from '../../items/types';
import { presenceBase } from './base';

// The Echo (docs/design/built/presences/ECHO.md). Its body is the Listener's model until it has its own art (the art
// agent's follow-up); only its identity and words are its own.
export default {
  ...presenceBase,
  id: 'echo',
  name: 'The Echo',
  pattern: 'Learning from failure',
};

/** What a death keeps for the Echo (ECHO.md): half the bombs or half the keys carried, or one practice of quality one or two.
 *  A kept practice also holds its `pool`, every keepable practice the death carried (absent in older records): the Echo
 *  prefers one of them the player does not hold (echoPractice). `item` is the death's own draw, always in the pool. */
export type EchoKept = { kind: 'bomb' | 'key'; count: number } | { kind: 'practice'; item: string; pool?: string[] };

/** What the player carried when the run ended. */
export interface CarriedAtDeath {
  bombs: number;
  keys: number;
  practices: readonly ItemDef[];
}

/** The practices a death may keep: quality one or two, never a promised piece or an unlock, which only their own source hands out. */
export function keepablePractices(practices: readonly ItemDef[]): ItemDef[] {
  return practices.filter(item => (item.quality === 1 || item.quality === 2) && !isPromised(item) && !isUnlockGift(item));
}

/**
 * The one thing a death keeps (ECHO.md), or undefined when nothing is kept. The three kinds are the bombs (half, rounded
 * down: two or more carried), the keys (the same) and one practice of quality one or two. The kind is drawn at random
 * from the kinds that apply; a practice is then drawn from the keepable ones. Two draws at most, from the given stream only.
 */
export function keepForEcho(carried: CarriedAtDeath, rng: Rng): EchoKept | undefined {
  const practices = keepablePractices(carried.practices);
  const kinds: Array<'bomb' | 'key' | 'practice'> = [];
  if (carried.bombs >= 2) kinds.push('bomb');
  if (carried.keys >= 2) kinds.push('key');
  if (practices.length) kinds.push('practice');
  if (!kinds.length) return undefined;
  const kind = rng.pick(kinds);
  if (kind === 'practice') {
    // the death's draw is the first entry of the pool; the rest follow in carried order (one rule: echoPractice)
    const drawn = rng.pick(practices).id;
    return { kind: 'practice', item: drawn, pool: [drawn, ...new Set(practices.map(item => item.id).filter(id => id !== drawn))] };
  }
  return { kind, count: Math.floor((kind === 'bomb' ? carried.bombs : carried.keys) / 2) };
}

/**
 * The practice a kept Echo gives back (ECHO.md, "Which practice it gives back"): the first entry of the kept pool, in its
 * order, that the catalogue has and the player does not hold. The pool is the practices the player had in the previous
 * run, and its first entry is the death's draw. When every entry is held, the death's draw (`item`) is given again. An older
 * record with no pool has only `item` to give. No draw is made here.
 */
export function echoPractice(kept: { item: string; pool?: readonly string[] }, owns: (id: string) => boolean, exists: (id: string) => boolean): string {
  const order = kept.pool?.length ? kept.pool : [kept.item];
  return order.find(id => exists(id) && !owns(id)) ?? kept.item;
}

/** What the Echo gives back on the touch: the stored bombs or keys as one pickup each, or the stored practice. A practice
 *  no longer in the catalogue gives nothing. `owns` tells whether the player holds a practice now (it defaults to none). */
export type EchoRelease = { type: 'key' | 'bomb' } | { type: 'item'; item: ItemDef };

export function echoReleases(kept: EchoKept, itemOf: (id: string) => ItemDef | undefined, owns: (id: string) => boolean = () => false): EchoRelease[] {
  if (kept.kind === 'practice') {
    const item = itemOf(echoPractice(kept, owns, id => itemOf(id) !== undefined));
    return item && !(item.maxCopies === 1 && owns(item.id)) ? [{ type: 'item', item }] : [];
  }
  return Array.from({ length: kept.count }, () => ({ type: kept.kind }));
}
