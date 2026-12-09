import type { ItemDef } from '../items/types';

/** Exclusion happens before ItemPools constructs weights, reservations and its all-items fallback. */
export function outerDrawableItems(items: readonly ItemDef[], newWorld: boolean): readonly ItemDef[] {
  return newWorld ? items.filter(i => i.id !== 'selfefficacy') : items;
}

/** Keep the same sky completion and gift mechanics, but leave the ice practice with its only v52 source. */
export function outerSkyGift(piece: string, iceActive: boolean): string {
  return iceActive && piece === 'guarding-the-centre' ? 'boxbreathing' : piece;
}
