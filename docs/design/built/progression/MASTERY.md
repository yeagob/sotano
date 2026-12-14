# The Roots' mastery level

Up: [progression](README.md) · Status: built (issue #147, owner's decision 8). The level is shown in the achievement notice and on the mastery stone of the Roots (issue #397); a screen that lists it is not built ([pending](../../not-built/progression/README.md)).

The Roots have a mastery level: **the number of achievements unlocked, capped at 100**. It is kept between runs. Each achievement adds one level, in any order. The level decides what the Roots lay on their floor ([REWARDS](../levels/roots/REWARDS.md)): at 0 the floor is poorer; at 100 it prepares a well-equipped player.

## Rules

- **The count.** The active achievement IDs determine mastery (capped at 100). Historical records keep dates but do not grant current levels. Mastery is computed, not stored; the difficulty already sealed into an ongoing run is not recomputed.
- **Any order, no sequence.** Every achievement counts the moment it is earned, however many in one run. A boss has two achievements (destroyed and turned to your side), and each first time counts.
- **No double award.** An achievement is unlocked once. A second time does nothing: no level, no notice.
- **When it applies.** The Roots are carved at the start of a run. A level earned during a run changes the Roots from the next run; the notice says "On your next waking".
- **The cap.** The Platinum release has 100 active achievements. Authentic Sun arrival after obtaining the other 99 grants Platinum, the final mastery level.
- **Separate from the page.** The page of the book and the mastery level are two numbers that do not touch: the page moves by walking the Roots and ending a run, the level by achievements.
- **Deterministic.** The Roots of a run depend only on the seed and the level the run started with.
- **The difficulty follows it.** The global difficulty is `1 + min(level, 100) / 100`: 1 at level 0, 2 at level 100. It raises the chance of the Yellow and Red tiers and the number of projections in a room, from the level the run started with ([DIFFICULTY](DIFFICULTY.md), issue #352). From level 99 the maximum counts for the Shadow's achievement (#353).

## Where the player sees it

- On the Roots' wall: the way-down room carries the level the run started with in Roman numerals (from level 1; no stone at 0), in sight of the spawn ([MASTERY-STONE](../levels/roots/MASTERY-STONE.md), issue #397).
- In the achievement notice: "Mastery of the Roots: 5 of 100" ([ACHIEVEMENTS §4](ACHIEVEMENTS.md#4-the-notice)).
- In the depths: more projections in a room, and more of them Yellow and Red, as the level rises ([DIFFICULTY](DIFFICULTY.md)).
- In the Roots themselves: more on the floor, along a curve that is strong for the first ten levels and then slower and slower up to 100 (issue #902, [REWARDS §2.1](../levels/roots/REWARDS.md#21-the-curve-issue-902)), an extra practice from level 10 (always Fartlek, the run) and a second from level 25 (always Child's Pose, the crouch; issue #277), a third from level 30 (always the Book of Secrets, which opens the Recipe Book), the Roots' call from level 50 (half of the mastery: at every run start what the Roots lay flies to the player, all but the Sanctuary's practice; issue #295, [CALL](../levels/roots/CALL.md)), an altar in the start room from level 80, a second Boundary at 100. The two practices the Roots offer (the Sanctuary chest and the way-down pedestal) are the same at every level.
- A screen that lists the achievements and the level is not built. It would come with the completion percentage of issue #180, which is not designed yet.
- The seven masteries the owner speaks of are the seven paths, the chakras, which are the seven states of being (#362), not mastery levels. Each path's achievement adds one level to the Roots' single level, like every achievement.

## Not decided

- Should the pause card show the mastery level? The default is no, until a progress screen is designed (#180). Recorded with the other open questions in [OPEN-QUESTIONS](../../not-built/progression/README.md).
