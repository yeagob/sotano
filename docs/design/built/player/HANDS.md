# Hands: what you carry

How the player's hand holds loose blocks and parts, how many it holds, and what it does not hold.

Part of [the player](README.md).

## What the player sees and feels

- By default you carry two blocks, one in each hand. What you carry is shown in your hands, at the bottom of the view; the hand shows the top of the stack.
- Walking into a loose block picks it up if your hand has room. If your hand is full, you kick it instead ([KICK-AND-THROW.md](../blocks/KICK-AND-THROW.md)).
- Bombs cannot be picked up. Walking into one kicks it.
- Parts, the things a released projection leaves behind, also take a slot in your hand, like a block. Walking into one lifts it if there is room. They have no effect when carried. On floors 1 to 4 the toll window lists the parts you carry, and a part given there is gone. You place or throw a part exactly as you would a block. A placed part lies on the floor and can be picked up again after a short delay.
- Keys and bombs are counters. They are not held in the hand and cost no slot.
- Picking up a practice, or a part, raises your hands for about a second and a half. While they are raised you cannot cast.

## How the hands and the view show who you are becoming

Asked by the owner on 2027-01-02 (issue #1497): progression must also be seen, and stay very subtle. Everything here is read from the practices held, so a new run starts bare, a continued run looks as it did, and a lost practice takes its trace with it. Nothing is saved apart and no seed is read.

| What | When | Look |
|---|---|---|
| Sleeve | First practice | The cuff rolls back three texels and shows the hand and the wrist. |
| Mark on the back of the hand | The path with most practices; the first to get there on a tie | The path's glyph is drawn in four steps, one per practice, with a faint halo in its colour. With the seven paths open it is the crown's shape in white light. |
| Bracelet | Every practice | One bead in the colour of its path, 12 to a cord, the last 36 shown. A burden (a harmful practice) threads a dull grey bead and leaves nothing else. |
| Stitch on the cuff | Each opened path (four practices) | Three stitches in its colour, up to seven. |
| Keepsake | Every practice that is not a burden | Worn on the hand (a ring, a thread, a mended seam, a vine), hanging from the top edge (a bell, a moon, a shell) or floating at the sides (a letter, a bird, a flame). The latest three of each kind show, never the same form twice, and one per spot of the hand. |
| Root at the edge | A path with two practices | A fine root grows along the edge of the view and opens a bud of light when the path opens. |

- The hanging things swing as you turn and the floating ones lag a little. With reduced motion all of them stay still.
- They are drawn with the hands, under the HUD. They keep clear of the crosshair, the hearts, the map and the floor's name on a desktop and on a phone. Nothing collides, and the photo camera does not see them.
- While you hold up a new practice nothing changes. Its trace appears when the hands come down.
- Under the adaptive quality's decoration steps, step 2 hides the floating things and step 3 also the hanging ones and the roots. The hands always keep theirs.

Code: `src/content/keepsakes.ts` (which practice leaves what, the drawings and the rule), `src/render/arm-progress.ts` (the arms), `src/render/around-view.ts` (the edges), `src/render/voxel-shape.ts`. Test: `tests/keepsakes.test.ts`, which fails when a practice has no keepsake.

## The rule behind it

Carrying is the one way the player moves matter. The hands are the limit: a limit is what makes climbing back up a problem to plan, not a repetition to endure ([first draft, sections 4 and 6](README.md)). The base is two hands, one block each (the owner's decision, issue #50); before that it was one. Parts are collectible but not items: they take a slot and have no effect of their own. Keys and bombs are the only counters that cost no slot.

Code: `src/entities/player.ts` (the hand and the stack), `src/game/game.ts` (walking into a loose block, lines 1691-1728; the parts pickup, lines 2088-2092; placing and throwing, lines 1913-1980), `src/content/parts.ts` (the header: parts have no effect), `src/render/hands.ts` (the hands in view and the raised hand, lines 111-122).

## The carry stat

The number of blocks you can hold is the carry stat, floored. Its base is 2 (`src/core/stats.ts`). Items add to it: Second Brain adds one, and Letters from a Stoic adds three. Alone, with the two hands, Second Brain gives three blocks and Letters from a Stoic gives five.

## Open questions

1. **The name of the carry item.** The first design draft named a practice "Builder's Hands" that gives plus one carry, and "carry 2 blocks" in its practices list. In the code the plus one comes from a practice called Second Brain (`src/content/items/secondbrain.ts`, the stat line). Is the name the owner's choice, and which name should players see? The same item and its name belong to the practices section.
