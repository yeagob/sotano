# Four fixed trunk stair challenges

[Levels under review](README.md)

Status — approved fixed routes and water column, awaiting integration.

## Route

The four spiral centres, headroom, landings, direction, heights and entry points stay fixed. No random draw chooses the obstacles. Numbering starts at the first step above the walking floor.

| Flight | Fixed changes | Route without a practice |
|---|---|---|
| Roots | Half treads at 4, 10 and 17 | Use ordinary jumps on the remaining tread. No mining or building. |
| Rings | Half tread at 3, short leaps at 7 and 16, missing step 11 | Land on 10, place one block and jump to 12. A double jump can clear the two-block rise instead. Whole steps separate the jumps. |
| Galleries | Water replaces 2–8, a leap at 11 and missing steps 16–17 | Swim into step 9. Carry two blocks to restore a path over the break. |
| Hollows | Short leaps at 3, 9, 11 and 18, earth on 6, missing steps 13–14 | Dig out the passage, keep two blocks and reuse them at the bend. Jump again after the repair. |

The last flight combines excavation, carrying, placement and tighter jumps. Every repair fits the starting hand capacity. Later staircases keep their original layout.

New runs also keep a way that needs no digging and no building ([TRUNK](../../built/levels/giant-tree/TRUNK.md#a-peaceful-way-up-1441), #1441).

Since #1449, new runs use more broken flights, climbed by jumps ([TRUNK](../../built/levels/giant-tree/TRUNK.md#the-climb-by-jumps-1449)). The routes above stay for runs saved with them.

## Existing runs

New games record `inputs.treeLayout.stagedStairs`. On Continue, a missing flag selects the original breaks at step 13 with lengths 5, 6, 7 and 8 and their original works. The layout applies to both sides of a landing, the distant worker and floors reached later. This keeps a repair or standing position on the same flight. No seed stream, global generation version, save version or progression flag changes. Opening a prototype save in an older build that ignores the flag is unsupported.

## Review

Use Play with `S2AA-AABL`. Ascend all four flights. Try Rings with an ordinary jump, a double jump and one placed block. Try Galleries with two blocks and Hollows starting empty, using negative intent and picking up earth. Check Continue before and after a repair. The climb tests cover player collision and jumping, swimming, base placement reach, original stairs and the unchanged world outside the four flights.
