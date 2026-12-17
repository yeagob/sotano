// The gift does not pay an exchange: an ally tosses one of its own ordinary parts onto the floor.
import { PART_BY_ID, PART_KINDS, type PartDef, type PartKind } from '../content/parts';
import type { Carried } from '../entities/player';
import { isFlask } from '../content/potions';
import type { RunRandom } from '../core/rng';
import { secretPieceOf, type SecretPiece } from '../world/secret-room';

export const ALLY_GIFT_ROOMS = 4;
export const ALLY_GIFT_REACH = 8;
export const ALLY_GIFT_TRIALS = 50;
export const ALLY_STATION_CHANCE = 0.01;

export interface AllyGiftMemory {
  /** Stable across actor-id reassignment on Continue. Never recycled in this run. */
  slot: number;
  joinedMs: number;
  rooms: number[];
  trials: number;
  given: PartKind[];
  exchanges: string[];
}

export function newAllyGiftMemory(slot: number, joinedMs: number): AllyGiftMemory {
  return { slot, joinedMs, rooms: [], trials: 0, given: [], exchanges: [] };
}

export function copyAllyGiftMemory(a: AllyGiftMemory): AllyGiftMemory {
  return { ...a, rooms: [...a.rooms], given: [...a.given], exchanges: [...a.exchanges] };
}

/** A relapse breaks companionship, but does not restore spent attempts or previously given parts. */
export function rejoinForGifts(a: AllyGiftMemory, joinedMs: number): void {
  a.joinedMs = joinedMs;
  a.rooms = [];
}

/** The caller confirms both bodies are in the genuinely sealed room at its first completion. */
export function countAllyRoom(a: AllyGiftMemory, room: number, nowMs: number): boolean {
  // Converting the last foe is not the same as fighting alongside it in that room.
  if (nowMs <= a.joinedMs || a.rooms.includes(room)) return false;
  a.rooms.push(room);
  return true;
}

type GiftRoll = { changed: boolean; part: PartDef | null };
const NO_ROLL: GiftRoll = { changed: false, part: null };
const MISSED: GiftRoll = { changed: true, part: null };

function availableParts(a: AllyGiftMemory, source: string): PartDef[] {
  return PART_KINDS.flatMap(kind => {
    const part = !a.given.includes(kind) && PART_BY_ID.get(`${source}.${kind}`);
    return part ? [part] : [];
  });
}

/** Each eligible ally gets at most 50 positive station-hit rolls over its life, across both kinds of station. */
export function rollAllyStation(a: AllyGiftMemory, source: string, run: RunRandom): GiftRoll {
  if (a.rooms.length < ALLY_GIFT_ROOMS || a.trials >= ALLY_GIFT_TRIALS) return NO_ROLL;
  const choices = availableParts(a, source);
  if (!choices.length) return NO_ROLL;
  const r = run.fork('ally-gift', a.slot, 'station', ++a.trials);
  if (!r.chance(ALLY_STATION_CHANCE)) return MISSED;
  const part = r.pick(choices);
  a.given.push(part.kind);
  return { changed: true, part };
}

export type AllyExchangeNeed = 'heart' | 'mind' | 'mender' | SecretPiece;

/** Body/mind/heart/essence already available to the player, with blocks and flasks left out. */
function usableParts(items: readonly Carried[]): PartDef[] {
  return items.filter((p): p is PartDef => typeof p === 'object' && !isFlask(p));
}

/** The offer's missing ingredient, not simply the presence's preferred part. Held and nearby gifts prevent duplicate help. */
export function missingAllyExchangeParts(
  need: AllyExchangeNeed, items: readonly Carried[], given: ReadonlySet<SecretPiece>,
): ((p: PartDef) => boolean) | null {
  const available = usableParts(items);
  if (need === 'mender') {
    const kinds = new Set(available.map(p => p.kind));
    return kinds.size >= 2 ? null : p => !kinds.has(p.kind);
  }
  if (need === 'shell' || need === 'silk') {
    return given.has(need) || available.some(p => secretPieceOf(p.id) === need) ? null : p => secretPieceOf(p.id) === need;
  }
  return available.some(p => p.kind === need) ? null : p => p.kind === need;
}

/**
 * A qualifying ally always gives its missing ingredient for a demand, once per ally and demand (#903). The caller
 * offers the demand to companions in slot order and stops at the first that gives. A non-qualifying ally records nothing.
 */
export function rollAllyExchange(
  a: AllyGiftMemory, source: string, run: RunRandom, key: string, matches: (p: PartDef) => boolean,
): GiftRoll {
  if (a.rooms.length < ALLY_GIFT_ROOMS || a.exchanges.includes(key)) return NO_ROLL;
  const choices = availableParts(a, source).filter(matches);
  if (!choices.length) return NO_ROLL;
  a.exchanges.push(key);
  const part = run.fork('ally-gift', a.slot, 'exchange', key).pick(choices);
  a.given.push(part.kind);
  return { changed: true, part };
}
