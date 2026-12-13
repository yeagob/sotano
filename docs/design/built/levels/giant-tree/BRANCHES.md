# The branches

Up: [giant tree](README.md) · Status: built (issue #329, the six main branches, 2026-11-26; issue #891, eight branches at about 45 degrees and three to five times longer, 2026-12-13). Not seen in the browser yet.

The branches are the story that leaves the trunk. In the owner's words, each main branch is a mobility and jump trial: a classic platform course with its own mechanic, "challenging, not frustrating". Its difficulty rises along the branch, and the only punishment for failing is the fall. Eight branches leave the hall of the branch story, about 45 degrees apart. Six of them are limbs of bough with a course above each one, and each course ends in its ball of leaves, which holds a mobility practice at its centre. The other two (at 45 and 225 degrees) are bare limbs to a tip platform, with nothing on them (see "Empty limbs" below).

**Issue #891 (owner decision, option C).** The branches were too short for the world, so the world is bigger. The limbs are three times their former length, measured from the trunk's wall: the tip is 118 blocks from the trunk's centre (the old limb was 34 blocks out from the wall, so 16 + 3 × 34 = 118). The world is now 256 by 256 blocks (`WORLD_SPAN` in `src/world/grid.ts`), up from 239 by 149, with the trunk at its centre and the dungeon centred in it (`DUNGEON_X`, `DUNGEON_Z`). A ball of radius five at the tip reaches 123 blocks, so 256 leaves a margin of about 5 blocks on each side. The seed and the generation version change (generation 62, see [RNG](../../../../architecture/RNG.md)). Memory: the block data layer grows from about 15 MB to about 27 MB (one byte per cell over the whole 256 by 428 by 256 volume). The element layer is stored in 16³ blocks: about 1 MB when the world is made and about 4 MB once the floors are carved, where the dense layer would have been another 27 MB. Measured on seed 0xBEEF with the arrays counted in `arrayBuffers`: 53.5 MiB before the block store, 31.0 MiB after it. The mountains test's ceiling is back to 40 MB.

## What the player meets

- **Eight branches, every run, always the same.** They leave at 0, 45, 90, 135, 180, 225, 270 and 315 degrees. The six courses are at 0, 90, 135, 180, 270 and 315 degrees (slide, lift, crumble, switch, pulse, beams, in that order); the two empty limbs are at 45 and 225 degrees. Every layout and every jump distance is fixed: the seed does not change them, so a course can be learnt. The one thing the seed draws is the decoration of the beams' branch: six loose cubes of bough, high over its course, out of every jump's reach.
- **Free order, one start.** Every branch starts in the same hall, the top story of the trunk, where the hollows' stair arrives. Take them in any order.
- **The limb.** Each limb leaves the hall at its floor through a tunnel in the wall. Its solid bough is one block wide, straight out from the trunk to a round platform under its ball. On a diagonal the one block is rounded to the grid, so it has corner blocks beside its spine. The one exception is the junction with the stair: from one block before the stair's foot to four blocks past it, the limb is five blocks wide (v −2 to 2), so the walk can go round the stair. A walk along the limb takes you to the tip, under the ball.
- **The course.** A short stair of three steps climbs from the limb to the start ledge, three blocks over the limb, at the course's foot. The course lies on the branch's outer end, the last 27 blocks before the tip, so the bare limb from the trunk's wall to the stair is now about 75 blocks long. The courses were not lengthened in #891: only the limb was. The course then crosses about eighteen blocks of air, rising four blocks to the perch. The perch is a plank that runs through a hole in the side of the ball, into its hollow centre.
- **The fall.** A fall from a piece onto the limb lands three to seven blocks below it. Walk back to the stair by the trunk and start again. No practice and no block is needed to get back. A fall that steps off the side of the one-block limb lands on the ground under the tree. That is the intended high price of the fall: the narrow limb is there on purpose, so the player is not kept from falling, and falling all the way down costs. The way back from the ground is not guaranteed, and it does not have to be.
- **The ball and its practice.** The ball of leaves is as before: radius five, eight blocks over the tip. It now has a hollow at its centre, a hole on the course's side for the perch, and a three-by-three eye on top that lets the sky in. The branch's practice floats in the hollow and is taken by touch, like the Leaves' gift. If you already hold that practice (from a room, say), its ball is empty.

## The six mechanics

The pieces of a course are whole blocks, and the moving ones move one block at a time. A body standing on a moving piece is carried with it. A block never appears inside a body: the piece waits until you are clear. Each mechanic has its own block, so a platform says what it does before you touch it ([DECISIONS](../../../../art/DECISIONS.md) §14.8).

| # | Angle | Mechanic | Block | How it rises in difficulty | Practice |
|---|---|---|---|---|---|
| 1 | 0°| **Platforms moving sideways**, three wide, back and forth across the line | raft wood | the first moves one block either side every 3.2 s; later ones move two, and faster (one step every 0.4 s on the last) | Fartlek (Shift sprint, #263) |
| 2 | 90°| **Platforms moving up and down**: board each one where it meets the step before, and ride it up to the next | raft wood | two blocks of travel, then three; the last cycles in 3.6 s | Double Jump (#293) |
| 3 | 135°| **Platforms that give way** a set time after you first stand on them, and come back three seconds later | dry leaves | 1.2 s at first, then 1.0, 0.9, 0.8 and 0.7 s; the pieces narrow from three wide to two | Flow (faster movement) |
| 4 | 180°| **Pairs that alternate**: landing on one colour brings the other, and the piece you leave goes. Jump to the other colour, never in place. Back on still ground for a second, the pairs reset | pale bough / shade bough | the zig-zag climbs a block every other hop | the wall jump (#294) |
| 5 | 270°| **Platforms on a rhythm**: each is solid for part of a 3.2 s cycle, each one 0.8 s after the one before, so a wave runs out along the branch | breath leaves | solid 2.0 s at first, then 1.8 and 1.6 s | Irimi (dash, #261) |
| 6 | 315°| **Narrow beams and single cubes in the air**: precision jumps | bough | a beam five long, single cubes on and off the line, a second beam, two cubes to the ball | Child's Pose (crouch, #262) |

**The jumps.** Every hop is made with one ground jump at base stats (rise 1.26, reach about 2.8 level and 2.0 at a block up). A hop up one block crosses one block of air. A level hop crosses at most two. Nothing asks more than one block up. The difficulty comes from timing and narrowness, never from a jump at its limit.

**Why each practice sits where it does.** Each practice sits on the course that asks the most of what it gives. The sideways movers reward running across them (Fartlek), and the lifts reward the extra jump. On the dry leaves speed is everything (Flow). The alternating pairs suit the wall bounce. The rhythm suits the dash's sense of timing. On the beams an edge is the danger, and the crouch never falls off one (Child's Pose).

## The six practices (owner, 2026-11-26)

The owner named the six in #329:

1. **Double jump**: item `double-jump` (#293). It is built on its own branch (`port/293-double-jump`) and merged later. Until then, its ball is empty.
2. **Faster movement, first**: the Shift sprint (#263). This is **Fartlek** (`fartlek`, its effect "Hold Shift to run 45% faster").
3. **Faster movement, second**: the owner left this "to identify". The build uses **Flow** (`flow`). It is the one built practice whose effect is a faster walk (move speed +30%) and that carries the movement tag. The other practices that raise move speed are a meal or potion stack (Mindful Eating, Nourishment, Tea Ceremony) or an all-stat practice (Satori), not a movement practice. **To confirm with the owner.**
4. **Wall bounce**: the wall jump, item `wall-jump` (#294). It is built on its own branch and referenced here by id. Until it is merged, its ball is empty.
5. **Dash**: Irimi (`irimi`, #261).
6. **Crouch**: Child's Pose (`balasana`, #262).

The Triple Jump is not one of the six: it is the Leaves' gift (LEAVES.md) and the sky's.

## All six in one run

The run holds the six branch practices at once, however each one was taken. At that moment the achievement **Every Way Out** (`tree.branches.all`, [ACHIEVEMENTS](../../progression/ACHIEVEMENTS.md) §1) unlocks, and Camina Despacio is laid (#340, item `walk-slow`, built on its own branch). It goes on a pedestal at the centre of the branch story's hall: the room where every branch starts and the top of the trunk's climb (#328's core; the owner left the room "to define" and expected the core). The practice and its effect (a time control while crouched) are not built here. Only the hook is: if the build has no `walk-slow` item, nothing is laid. Until the double jump and the wall jump are merged, nobody can hold all six.

## Empty limbs (issue #891)

Two of the eight limbs, at 45 and 225 degrees, carry no course, no ball and no practice. Each is a bare limb of bough, one block wide, to a tip platform. The owner's option C asked for two empty branches (issue #891: "Dejar dos de las ramas vacías, sin contenido"). The owner accepted these two empty limbs (option C), which is an exception to the earlier rule that there are no decorative limbs: these two are the empty branches the owner asked for. The canopy's own boughs and the six courses give the tree its silhouette.

The branches are the zone the HUD names "the branches". The sky starts to turn to night here.

Tested in `tests/tree-climb.test.ts`:

- Every seed grows the same eight branches: six courses, each with its own mechanic and its still pieces in place, and two empty limbs. The seed changes only the beams' loose cubes, which lie high over the course.
- Every mechanic's block stands in the world once its course runs, for every seed.
- Each ball has a hollow centre reached on foot from the perch through its hole.
- The six practices are all different, and the built ones exist.
- The real Player at base stats (one ground jump, no block) crosses every branch, from its ledge to its ball's centre, with the moving pieces running.
- The solid limb is one block wide, five wide only at the junction with the stair (one block before the stair's foot to four past it).
- A fall onto the limb walks back to the ledge with the real Player, through the junction. No piece is in jump reach from the limb.
- The pieces at run time: a slide carries its rider, a crumble goes and comes back, never inside a body, and the pairs alternate and reset.
- The gifts lie at the ball centres, and the hook's spot is open floor.

**Open (issue #891, not yet solved).** The 135-degree course (the crumble, third branch) is on a diagonal. Its pieces are packed to the diagonal lattice and rasterised as bands, but the real Player still cannot cross it in the tests: a crumble piece goes under the body before the next jump lands, and neighbouring pieces share some cells, so clearing one leaves a block behind. The tests for that course fail (`tests/tree-climb.test.ts`). The fix is a design decision for the owner (the crumble timing, or the course's spacing and direction) and is not part of this change. The other five courses pass.

Code: `src/world/branches.ts` (the six plans, their layouts, `BRANCH_PRACTICES`), `src/world/course.ts` (the moving, giving-way, alternating and pulsing pieces at run time), `src/world/tree.ts` (the limbs, ledges, still pieces, balls and holes), `src/game/branch-gifts.ts` (the gifts, the moment, the Camina Despacio hook), `src/game/game.ts` (the courses before the body moves, the gifts at run start, the achievement's event).

The fifth branch’s start platform also holds [Ledge Grab](../../practices/body/LEDGE-GRAB.md), an optional seventh gift. It neither replaces one of the six gifts in the balls nor counts toward their achievement or Walk Slowly.

The sixth branch has one additional optional Body practice on its starting ledge: [Yielding to the Wall](../../practices/body/WALL-SLIDE.md). It is not part of the six-gift unlock. It is laid in new runs only; restoring a run keeps its saved pickups.
