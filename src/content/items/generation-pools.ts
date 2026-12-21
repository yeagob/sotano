import type { ItemDef } from '../../items/types';
import { WALL_PRACTICES_GENERATION } from '../../core/seed';
import { lucidDreamPoolItems } from './luciddream';

/** The practices that joined the treasure rooms' draw in generation 62 (issue #891). Before it they were handed out by id
 *  only (the giant tree's branches), never drawn. */
export const WALL_PRACTICES: ReadonlySet<string> = new Set(['ledge-grab', 'wall-slide']);

/** The catalogue as a generation's pools see it: every change to what the pools may draw is gated here by the generation
 *  that made it, so an old seed code keeps its reservations (Lucid Dream from generation 60, the wall practices from 62). */
export function generationPoolItems(items: readonly ItemDef[], generation: number, lucidUnlocked?: boolean): readonly ItemDef[] {
  const lucid = lucidDreamPoolItems(items, generation, lucidUnlocked);
  return generation >= WALL_PRACTICES_GENERATION ? lucid : lucid.map(item => (WALL_PRACTICES.has(item.id) ? { ...item, pools: { unlock: 1 } } : item));
}
