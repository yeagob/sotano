import { table } from '../../core/tables';

export type NookGift = 'none' | 'key' | 'bomb' | 'heart' | 'chest' | 'ore';

export const NOOK_GIFT = table<NookGift>('nook-gift', 'structure', [
  { value: 'none', weight: 8 },
  { value: 'key', weight: 3 },
  { value: 'bomb', weight: 3 },
  { value: 'heart', weight: 2 },
  { value: 'chest', weight: 2 },
  { value: 'ore', weight: 2 },
]);
