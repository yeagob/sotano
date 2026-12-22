import type { ItemDef } from '../items/types';
import type { SavedPickup } from '../save/run-snapshot';

/** Exclusion happens before ItemPools constructs weights, reservations and its all-items fallback. */
export function outerDrawableItems(items: readonly ItemDef[], newWorld: boolean): readonly ItemDef[] {
  return newWorld ? items.filter(i => i.id !== 'selfefficacy' && i.id !== 'thoughtstopping') : items;
}

/** Check the pending pickups against their canonical plan: one pickup per landmark reward, holding that reward's practice. */
export function validateOuterRewardPickups(saved: readonly SavedPickup[], liveById: ReadonlyMap<string, string>): SavedPickup[] | null {
  const seen = new Set<string>();
  const result: SavedPickup[] = [];
  for (const pickup of saved) {
    const id = pickup.outerRewardId;
    if (id !== undefined) {
      if (seen.has(id) || pickup.type !== 'item' || liveById.get(id) !== pickup.item) return null;
      seen.add(id);
    }
    result.push(pickup);
  }
  return result;
}
