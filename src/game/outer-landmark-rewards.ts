import type { ItemDef } from '../items/types';

/** Exclusion happens before ItemPools constructs weights, reservations and its all-items fallback. */
export function outerDrawableItems(items: readonly ItemDef[], newWorld: boolean): readonly ItemDef[] {
  return newWorld ? items.filter(i => i.id !== 'selfefficacy' && i.id !== 'thoughtstopping') : items;
}
