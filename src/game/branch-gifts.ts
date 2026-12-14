// The branches' gifts (issue #329, docs/design/built/levels/giant-tree/BRANCHES.md): the mobility practice at the centre
// of each branch's ball of leaves, the moment all six are held in one run, and the hook for what that moment opens. Pure:
// the game lays the practices, watches the moment and calls the hook.

import type { ItemDef } from '../items/types';
import { isHandedOut } from '../items/pool';
import { BRANCH_PRACTICES, type BranchPlan } from '../world/branches';
import { LEGACY_BRANCH_PRACTICES, type LegacyBranchPlan } from '../world/branches-legacy';

/** Where a branch's practice floats: the centre of its ball of leaves, over the perch (feet height, tile centre). */
export interface BranchGift { branch: number; item: string; x: number; y: number; z: number }

/** The gifts to lay at run start, one per branch whose practice exists in this build (`has`). The double jump (#293) and
 *  the wall jump (#294) are built on their own branches: until they are merged, their balls hold nothing. */
export function branchGifts(plans: readonly BranchPlan[], has: (id: string) => boolean): BranchGift[] {
  // one object per branch, at its end (owner review of #891): nothing is laid anywhere else on a branch
  return plans.flatMap(b => {
    const item = BRANCH_PRACTICES[b.index];
    return item && has(item) ? [{ branch: b.index, item, x: b.ball[0] + 0.5, y: b.ball[1], z: b.ball[2] + 0.5 }] : [];
  });
}

/** Original six ball gifts and the two practice anchors on the old starting ledges. */
export function legacyBranchGifts(plans: readonly LegacyBranchPlan[], has: (id: string) => boolean): BranchGift[] {
  const fixed = plans.flatMap(b => {
    const item = LEGACY_BRANCH_PRACTICES[b.index];
    return item && has(item) ? [{ branch: b.index, item, x: b.ball[0] + 0.5, y: b.ball[1], z: b.ball[2] + 0.5 }] : [];
  });
  for (const [index, item] of [[4, 'ledge-grab'], [5, 'wall-slide']] as const) {
    if (!has(item)) continue;
    const branch = plans.find(b => b.index === index);
    const ledge = branch?.pieces[0];
    const cell = ledge?.kind === 'static' ? ledge.cells.find(c => c[2] === branch?.zl) : undefined;
    if (branch && cell) fixed.push({ branch: index, item, x: cell[0] + 0.5, y: cell[1] + 1, z: cell[2] + 0.5 });
  }
  return fixed;
}

/** Never a branch's swap: the Triple Jump is the Leaves' gift and the sky's (owner's decision on #891). */
export const NEVER_A_BRANCH_SWAP = 'triple-jump';

/** The movement practices a branch's ball may swap in (owner's decision on #891): the Body practices whose effect is how
 *  the body moves, the family of the six branch rewards. The item data's `movement` tag is not this family (it leaves out
 *  the Double Jump, the Wall Jump and Ledge Grab, and marks Stretch, whose effect is a pull on pickups), so the family is
 *  named here: the run (Fartlek), the faster walk (Flow), the dash (Irimi), the crouch that passes under gaps and never
 *  falls off an edge (Child's Pose), the higher jump (Lion's Mane), the extra jumps (Double Jump, Wall Jump), the cling
 *  (Yielding to the Wall) and the catch of an edge (Ledge Grab). Never the Triple Jump (NEVER_A_BRANCH_SWAP). */
export const BRANCH_SWAP_MOVEMENT: readonly string[] = [
  'fartlek', 'flow', 'irimi', 'balasana', 'lionsmane', 'double-jump', 'wall-jump', 'wall-slide', 'ledge-grab',
];

/** The duplicate rule (owner's decision on #891): when the player already holds the practice a course's ball holds, the
 *  ball holds instead one random movement practice the player does not hold. These are the candidates: the movement
 *  practices (BRANCH_SWAP_MOVEMENT) a pool can hand out (never one handed out by id only, such as Walk Slowly), never the
 *  Triple Jump, never one `skip` names (held, or waiting in another ball). The game draws one with
 *  `ItemPools.drawAmong`; with none left, the ball empties, as it did before the rule. */
export function branchSwapCandidates(items: readonly ItemDef[], skip: (id: string) => boolean): string[] {
  return items.filter(i => BRANCH_SWAP_MOVEMENT.includes(i.id) && i.id !== NEVER_A_BRANCH_SWAP && !isHandedOut(i) && !skip(i.id)).map(i => i.id);
}

/** The moment of the achievement (`tree.branches.all`): the run holds the six branch practices at once, however each one
 *  was taken (a practice already held from a room empties its ball, as the Leaves' gift does). */
export function holdsAllBranchPractices(held: (id: string) => boolean, legacy = false): boolean {
  return (legacy ? LEGACY_BRANCH_PRACTICES : BRANCH_PRACTICES).every(held);
}

/** "Andar despacio" (the owner's words; Camina Despacio, #340, item id `walk-slow`, built on its own branch): what the
 *  six branch practices open. NOT BUILT HERE: the practice and its effect (a time control while crouched) are #340's. The
 *  hook: when the moment comes, the game puts the practice on a pedestal at the centre of the room where the branches
 *  start, the branch story's hall, the top of the trunk's climb (#328's core). If the item does not exist in this build,
 *  nothing is laid. */
export const WALK_SLOW_ITEM = 'walk-slow';

/** The pedestal's cell for "Andar despacio": the centre of the branch story's hall, on its floor (`floor` is the feet
 *  height of the hall's floor). The practice floats over it. */
export function walkSlowSpot(cx: number, cz: number, floor: number): { x: number; y: number; z: number } {
  return { x: cx, y: floor, z: cz };
}
