# The Roots' mastery level

Up: [progression](README.md) · Status: built (issue #147, owner's decision 8). The level is shown in the achievement notice and on the mastery stone of the Roots (issue #397); a screen that lists it is not built ([pending](../../not-built/progression/README.md)).

The Roots have a mastery level: **the number of achievements unlocked, capped at 100**. It is kept between runs. Each achievement adds one level, in any order. The level decides what the Roots lay on their floor ([REWARDS](../levels/roots/REWARDS.md)): at 0 the floor is poorer; at 100 it prepares a well-equipped player.

## Rules

- **The count.** `mastery = min(100, number of unlocked achievement ids that exist in the catalogue)`. An id in the save that the catalogue no longer has is kept in the save and not counted. So a save from before #362 loads without error, and its five state achievements (`state.*`), which the seven paths replaced, simply stop counting: a player who held them loses those levels. The owner accepted this for the alpha (tested in `tests/chakras.test.ts`). The level is computed, never stored, so it cannot drift from the achievements (`mastery` in `src/game/achievements.ts`).
- **Any order, no sequence.** Every achievement counts the moment it is earned, however many in one run. A boss has two achievements (destroyed and turned to your side), and each first time counts.
- **No double award.** An achievement is unlocked once. A second time does nothing: no level, no notice.
- **When it applies.** The Roots are carved at the start of a run. A level earned during a run changes the Roots from the next run; the notice says "On your next waking".
- **The cap.** 100 achievements exist in total once the 22 pending of issue #179 are defined, so the cap is reached exactly when all of them are. Today 81 exist, the entries of `ACHIEVEMENTS` in `src/content/achievements.ts` (29 for the bosses: 14 destroyed, 14 turned to your side and the Shadow at the maximum difficulty of #353; 7 for the six meditations and the hour; the first brew; the first meal; 4 pages of the book; the 6 of #179; "Made Omh"; the 3 of the blocks and projections; the 8 of the seven chakras of #362, which replaced the 5 states; the 15 of the owner's list, six synergies and nine presences; the tree's branches of #329; the ending of illumination of #351; the bestiary complete of #360; the deep desert's worm, ridden and slain, of #354; and the full photo wall of #355). With the 22 pending of #179 that would be 103 in total, three above the cap of 100: the owner accepts being above 100 for now, and keeps every proposed achievement (the question stays open in #179; achievements of the book may be removed later). And the reward table has a named step at every level from 1 to 40. Three of the four pages (54, 69 and 100) cannot be earned until the book has that many pages, so with a book of 9 pages the highest level reachable is 78.
- **Separate from the page.** The page of the book and the mastery level are two numbers that do not touch: the page moves by walking the Roots and ending a run, the level by achievements.
- **Deterministic.** The Roots of a run depend only on the seed and the level the run started with.
- **The difficulty follows it.** The global difficulty is `1 + min(level, 100) / 100`: 1 at level 0, 2 at level 100. It raises the chance of the Yellow and Red tiers and the number of projections in a room, from the level the run started with ([DIFFICULTY](DIFFICULTY.md), issue #352). From level 99 the maximum counts for the Shadow's achievement (#353).

## Where the player sees it

- On the Roots' wall: the way-down room carries the level the run started with in Roman numerals (from level 1; no stone at 0), in sight of the spawn ([MASTERY-STONE](../levels/roots/MASTERY-STONE.md), issue #397).
- In the achievement notice: "Mastery of the Roots: 5 of 100" ([ACHIEVEMENTS §4](ACHIEVEMENTS.md#4-the-notice)).
- In the depths: more projections in a room, and more of them Yellow and Red, as the level rises ([DIFFICULTY](DIFFICULTY.md)).
- In the Roots themselves: more on the floor, an extra practice from level 10 (always Fartlek, the run) and a second from level 25 (always Child's Pose, the crouch; issue #277), a third from level 30 (always the Book of Secrets, which opens the Recipe Book), the Roots' call from level 50 (half of the mastery: at every run start what the Roots lay flies to the player, all but the Sanctuary's practice; issue #295, [CALL](../levels/roots/CALL.md)), an altar in the start room from level 80, a second Boundary at 100. The two practices the Roots offer (the Sanctuary chest and the way-down pedestal) are the same at every level.
- A screen that lists the achievements and the level is not built. It would come with the completion percentage of issue #180, which is not designed yet.

## Not decided

- **Seven masteries or one level (#362).** The owner speaks of seven masteries now, one per path (the seven chakras). What is built, and what this document's rules say, is one mastery level: every achievement adds one level, capped at 100, and the level alone decides the Roots' floor and the difficulty. The two meet in three places: *The count* (one number, not seven), *The cap* (100 for all achievements together) and the rewards table (one step per level of the one number). Each path has one achievement (`chakra.<id>`), which today adds one level to the one mastery. What should the design say: (a) the seven path masteries are the seven path achievements inside the one level (today's code, nothing to change); (b) each path keeps a mastery of its own, counted from its achievements, beside the one level; or (c) the one level is replaced by seven? Provisional: (a), with this question open.

- Should the pause card show the mastery level? The default is no, until a progress screen is designed (#180). Recorded with the other open questions in [OPEN-QUESTIONS](../../not-built/progression/README.md).
