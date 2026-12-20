import { table, type RollContext } from '../../core/tables';
import type { Rng } from '../../core/rng';
import type { PotionId } from '../potions';
import { CRATE_FLASK_DRINKS } from './crates';
import type { PickupKind } from '../../game/events';

/** What a room leaves behind when its last projection dissolves (rolled per room). */
export const ROOM_CLEAR = table<PickupKind | null>('room-clear', 'runtime', [
  { value: 'heart', weight: 3, luck: 0.25 },
  { value: 'bomb', weight: 2, luck: 0.25 },
  { value: 'key', weight: 2, luck: 0.25 },
  { value: null, weight: 7 },
]);

/** A potion substitutes a normal success; it never turns an empty roll into a drop (base odds: 50% × 5% = 2.5%). */
export const ROOM_CLEAR_POTION_SHARE = 0.05;

export interface RoomClearReward { pickup: PickupKind | null; potion: PotionId | null }

/** Use a separate fork so the legacy drop/empty roll and every other RNG stream keep their original sequence. */
export function rollRoomClearReward(ordinary: Rng, potion: Rng, ctx: RollContext): RoomClearReward {
  const pickup = ROOM_CLEAR.roll(ordinary, ctx) ?? null;
  if (pickup && potion.chance(ROOM_CLEAR_POTION_SHARE)) {
    const drink = CRATE_FLASK_DRINKS.roll(potion, ctx);
    if (drink) return { pickup: null, potion: drink };
  }
  return { pickup, potion: null };
}
