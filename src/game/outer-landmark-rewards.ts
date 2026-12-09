import type { ItemDef } from '../items/types';
import type { SavedPickup } from '../save/run-snapshot';
import { OUTER_LANDMARK_GENERATION } from '../world/outer-landmark-content';

/** Exclusion happens before ItemPools constructs weights, reservations and its all-items fallback. */
export function outerDrawableItems(items: readonly ItemDef[], newWorld: boolean): readonly ItemDef[] {
  return newWorld ? items.filter(i => i.id !== 'selfefficacy' && i.id !== 'thoughtstopping') : items;
}

type WorldPoint = Pick<SavedPickup, 'x' | 'y' | 'z'>;
interface PreviewPortMove { from: WorldPoint; to: WorldPoint }

/** Check the pending pickups against their canonical plan. Early v52 test builds used one
 *  different ice reward; only that exact pending pair is upgraded, at its preserved position. */
export function validateOuterRewardPickups(
  saved: readonly SavedPickup[], liveById: ReadonlyMap<string, string>, genVersion: number, previewPort?: PreviewPortMove,
): SavedPickup[] | null {
  const seen = new Set<string>();
  const result: SavedPickup[] = [];
  for (let pickup of saved) {
    if (genVersion === OUTER_LANDMARK_GENERATION && pickup.type === 'item'
        && pickup.outerRewardId === 'ice:guarding-the-centre' && pickup.item === 'guarding-the-centre'
        && liveById.get('ice:thoughtstopping') === 'thoughtstopping') {
      pickup = { ...pickup, outerRewardId: 'ice:thoughtstopping', item: 'thoughtstopping' };
    }
    if (genVersion === OUTER_LANDMARK_GENERATION && previewPort && pickup.type === 'item'
        && pickup.outerRewardId === 'port:freediving' && pickup.item === 'freediving'
        && pickup.x === previewPort.from.x && pickup.y === previewPort.from.y && pickup.z === previewPort.from.z) {
      pickup = { ...pickup, ...previewPort.to };
    }
    const id = pickup.outerRewardId;
    if (id !== undefined) {
      if (seen.has(id) || pickup.type !== 'item' || liveById.get(id) !== pickup.item) return null;
      seen.add(id);
    }
    result.push(pickup);
  }
  return result;
}
