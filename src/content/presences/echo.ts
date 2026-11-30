import type { Rng } from '../../core/rng';
import { isPromised, isUnlockGift } from '../../items/pool';
import type { ItemDef } from '../../items/types';
import listener from './listener';

// The Echo (docs/design/built/presences/ECHO.md). Its body is the Listener's model until it has its own art (the art
// agent's follow-up); only its identity and words are its own.
export default {
  ...listener,
  id: 'echo',
  name: 'The Echo',
  pattern: 'Learning from failure',
};

/** What a death keeps for the Echo (ECHO.md): half the bombs or half the keys carried, or one practice of quality one or two. */
export type EchoKept = { kind: 'bomb' | 'key'; count: number } | { kind: 'practice'; item: string };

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
  if (kind === 'practice') return { kind: 'practice', item: rng.pick(practices).id };
  return { kind, count: Math.floor((kind === 'bomb' ? carried.bombs : carried.keys) / 2) };
}

/** What the Echo gives back on the touch: the stored bombs or keys as one pickup each, or the stored practice. A practice
 *  no longer in the catalogue gives nothing. */
export type EchoRelease = { type: 'key' | 'bomb' } | { type: 'item'; item: ItemDef };

export function echoReleases(kept: EchoKept, itemOf: (id: string) => ItemDef | undefined): EchoRelease[] {
  if (kept.kind === 'practice') {
    const item = itemOf(kept.item);
    return item ? [{ type: 'item', item }] : [];
  }
  return Array.from({ length: kept.count }, () => ({ type: kept.kind }));
}
