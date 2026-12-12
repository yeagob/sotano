# The Art of Nourishment

Up: [Practices](README.md) · See [the original recipe book](RECIPE-BOOK.md).

**The Art of Nourishment** (*El arte de nutrirte*) is an ordinary one-star Mind practice in the ordinary treasure pool, available through runtime loot rolls. It does not enter the seed's pre-reserved pedestals or scripted Roots rolls, so existing versioned seed assignments are unchanged. There is no mastery requirement, fight, achievement threshold or authored pedestal. Its icon is a bark-coloured book stamped with a seedling, read at the same scale as any other practice.

Its first genuine acquisition unlocks a separate **Nourishment** tab in the in-game menu. The personal record already tracks discovered practices; the tab reads that entry and works after Continue and across subsequent runs, including when the practice is no longer held. A run that already held the practice still opens it while held. Older saves require no migration.

The book also opens for good through two wins (issue #379, owner, 2026-12-10): **Every Way Out** (`tree.branches.all`, which lays Walk Slowly) and **winning the Panda** (the guardian of sky floor 1, won by positive hits). Each keeps the practice as discovered in the same record (`Game.achieved`, `Game.guardianWon`). An older save that already holds Every Way Out opens the book on read, with nothing written. The practice stays in its treasure pool as the third way in. There is no separate achievement for the book. Existing saved pedestal reservations and pickup ids keep their authoritative values; new regular item draws can include the new practice.

The Nourishment tab uses the same potion and ingredient cards and live stat data as the original book. Its source is the plant-and-mineral alternatives of the alembic matcher, not a second list of formulas. No creature parts, meals or offerings appear in this tab. The Echo Draught is the one material-type exception to the shorthand: its part-free route uses leaves and a cloud block. The original book does not list the plant-and-mineral routes. Neither book changes how the alembic matches recipes.

J or D-pad Down opens the available recipe book, preferring the original if both are available. Left and right switch the two tabs while either is open and both are available; up and down scroll. Mouse and touch can select either tab directly. J, Esc, B and the close button keep their existing behavior.

The implementation does not add a separate achievement, alter potion balance, or change the old stackable **Nourishment** practice.
