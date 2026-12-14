// The branches' gifts (issue #329, docs/design/built/levels/giant-tree/BRANCHES.md): the mobility practice at the centre
// of each branch's ball of leaves, the moment all six are held in one run, and the hook for what that moment opens. Pure:
// the game lays the practices, watches the moment and calls the hook.

import { BRANCH_PRACTICES, type BranchPlan } from '../world/branches';

/** Where a branch's practice floats: the centre of its ball of leaves, over the perch (feet height, tile centre). */
export interface BranchGift { branch: number; item: string; x: number; y: number; z: number }

/** The gifts to lay at run start, one per branch whose practice exists in this build (`has`). The double jump (#293) and
 *  the wall jump (#294) are built on their own branches: until they are merged, their balls hold nothing. */
export function branchGifts(plans: readonly BranchPlan[], has: (id: string) => boolean): BranchGift[] {
  const fixed = plans.flatMap(b => {
    const item = BRANCH_PRACTICES[b.index];
    return item && has(item) ? [{ branch: b.index, item, x: b.ball[0] + 0.5, y: b.ball[1], z: b.ball[2] + 0.5 }] : [];
  });
  for (const [index, item] of [[4, 'ledge-grab'], [5, 'wall-slide']] as const) {
    if (!has(item)) continue;
    const branch = plans.find(b => b.index === index);
    const ledge = branch?.pieces[0];
    // the ledge's cell on the branch's line, at its first block (u 2)
    const on = branch?.onCourse(2, 0);
    const cell = ledge?.kind === 'static' && on ? ledge.cells.find(c => c[0] === on[0] && c[2] === on[2]) : undefined;
    if (branch && cell) fixed.push({ branch: index, item, x: cell[0] + 0.5, y: cell[1] + 1, z: cell[2] + 0.5 });
  }
  return fixed;
}

/** Optional body practice on the sixth branch's starting perch; the original ball gift is unchanged. */
export function wallSlideGift(plans: readonly BranchPlan[], has: (id: string) => boolean): BranchGift[] {
  const item = 'wall-slide';
  const branch = plans.find(plan => plan.index === 5);
  const cells = branch?.pieces[0]?.cells;
  if (!branch || !cells?.length || !has(item)) return [];
  const [x, y, z] = cells[Math.floor(cells.length / 2)];
  return [{ branch: branch.index, item, x: x + 0.5, y: y + 1, z: z + 0.5 }];
}

/** The moment of the achievement (`tree.branches.all`): the run holds the six branch practices at once, however each one
 *  was taken (a practice already held from a room empties its ball, as the Leaves' gift does). */
export function holdsAllBranchPractices(held: (id: string) => boolean): boolean {
  return BRANCH_PRACTICES.every(held);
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
