# The branches

Up: [giant tree](README.md) · Status: built (issue #329, the six main branches, 2026-11-26; issue #891, eight longer branches about 45 degrees apart, 2026-12-14). Not seen in the browser yet.

The branches are the story that leaves the trunk. In the owner's words, each main branch is a mobility and jump trial: a classic platform course with its own mechanic, "challenging, not frustrating". Its difficulty rises along the branch, and the only punishment for failing is the fall. Eight branches leave the hall of the branch story, about 45 degrees apart. Six of them are only their platforming: a course that leaves the trunk and ends in its ball of leaves, which holds a mobility practice at its centre. No limb runs under them. The other two are bare limbs (see [Empty limbs](#empty-limbs-issue-891)).

## What the player meets

- **Eight branches, every run, always the same.** They leave the trunk at 0, 45, 90, 135, 180, 225, 270 and 315 degrees (0 is east, 90 is south, towards +z). The six courses are at 0 (slide), 90 (lift), 135 (crumble), 180 (pairs), 270 (beams) and 315 (pulse). The limbs at 45 and 225 degrees are empty. Every layout and every jump distance is fixed: the seed does not change them, so a course can be learnt. The seed draws nothing on the branches. (The beams' branch had six loose cubes of bough high over its course; the owner's review of #891 removed them, so nothing floating over a course can read as a reward.)
- **Free order, one start.** Every branch starts in the same hall, the top story of the trunk, where the hollows' stair arrives. Take them in any order.
- **The limb.** Each branch leaves the hall at its floor through a tunnel in the wall. On a course, the bough is only a short stub, one block wide, from the tunnel to the junction with the course's stair. The junction runs from one block before the stair's foot to four blocks past it, five blocks wide (v −2 to 2). On a diagonal it is one block longer at each end and seven lanes wide, because there a single row or lane of blocks touches the next only at corners. Past the junction there is nothing under the course: no limb, no tip platform, no safety line (owner review of #891: a line under the course let a player walk to the end and climb to the reward). A branch is made only of its platforming. An empty limb (below) is a one-block line of bough to a round platform at its tip; on a diagonal it steps corner to corner, with a block in each corner so it can be walked.
- **The length.** Each limb is as long as the world allows along its direction (issue #891). The table below has the numbers.
- **The course.** The course runs the whole limb, as one challenge from just outside the trunk to the ball at the tip (owner feedback on #891: never a corridor and then the challenge). Its stair's foot stands 23 to 27 blocks from the trunk's centre, three to seven outside the trunk's face. A short stair of three steps climbs from the limb to the start ledge, three blocks over the limb. From there the course is the mechanic's layout (the table below) repeated in rounds along the limb. Each round rises from the ledge's height to three blocks over it. Between two rounds there is one still rest piece, two blocks long and three over the ledge, then a drop of three blocks onto the next round's first piece. When no whole round fits before the tip, the rest is filled with the round's hardest pieces at three over the ledge: the fastest slide, the shortest crumble, the last lift with its still step, the two colours of the pairs still alternating, the shortest pulse, single cubes for the beams. The last of them leads to the perch, a plank that runs through a hole in the side of the ball, into its hollow centre. Every round keeps the layout's numbers: the crumble's delays (1.2, 1.2, 1.0, 0.9, 0.8 and 0.7 seconds, back in 3), the lifts' and slides' travel and timing. Only the pulse's phases run on along the whole course, 0.8 seconds a piece, so its wave keeps going outwards. How long each course is:

| Angle | Course | Course length (stair's foot to tip) | Whole rounds | Then |
|---|---|---|---|---|
| 0 | Slide | 87 | 4 | the perch |
| 90 | Lift | 42 | 1 | two more lifts, each after a still step, and a last still step |
| 135 | Crumble | 67 (diagonal, about 71 blocks) | 3 | the perch |
| 180 | Pairs | 87 | 4 | the perch |
| 270 | Beams | 44 | 1 | eight single cubes |
| 315 | Pulse | 67 (diagonal, about 71 blocks) | 3 | the perch |
- **The fall.** A fall from a piece past the junction lands on nothing of the tree: it is a fall to the ground under the tree. That is the price of the fall, and the owner wants it: there is no safety line. The way back from the ground is not guaranteed, and it does not have to be. A walk alone reaches the start ledge and no further: no reward is reached without the platforming.
- **The ball and its practice.** One object per branch, at its end: the six practices, one in each ball, and nothing else anywhere on a branch (owner review of #891). The ball of leaves is as before: radius five, eight blocks over the tip, which on a course is now open air. It now has a hollow at its centre, a hole on the course's side for the perch, and a three-by-three eye on top that lets the sky in. The branch's practice floats in the hollow and is taken by touch, like the Leaves' gift. If you already hold that practice (from a room or the Roots, say), the ball holds instead one random body practice you do not hold (see [The duplicate rule](#the-duplicate-rule-owners-decision-on-891)).

## The length of the limbs (issue #891)

The owner asked for limbs three to five times longer, eight of them, so that the end of one branch is far from the next and no jump between two branch ends skips a platform. The world's size is **not** changed: the box stays 239 by 149 blocks (`WORLD_SIZE`, `src/world/floor.ts`), and the trunk stays at its centre, (119, 74). Every limb reaches as far as that box allows. Five times the old length would be longer than any direction allows, so the box is the limit everywhere.

How it is measured. The old limb ended 50 blocks from the trunk's centre. The trunk's wall at the branch story is 20 blocks round, so the old limb was 30 blocks long outside the trunk (a little more on the two side lines, about 33). The new length is measured the same way, from the trunk's face to the centre of the tip. The margin is the distance from the outermost block built at the tip to the nearest edge of the box: the ball of leaves (radius 5) on a course, the tip platform (radius 3) on an empty limb. Every margin is at least 2 blocks. The constants are `BRANCH_REACH` in `src/world/branches.ts`; `tests/tree-climb.test.ts` checks each margin against the real box, and checks that one block more would break it.

| Angle | Course | Tip from the trunk's centre | Length outside the trunk | Times the old 30 | Margin to the box |
|---|---|---|---|---|---|
| 0 | slide | 112 | 92 | 3.07 | 2 (east edge) |
| 45 | empty | 97.6 | 77.6 | 2.59 | 2 (south edge) |
| 90 | lift | 67 | 47 | 1.57 | 2 (south edge) |
| 135 | crumble | 94.8 | 74.8 | 2.49 | 2 (south edge) |
| 180 | pairs | 112 | 92 | 3.07 | 2 (west edge) |
| 225 | empty | 97.6 | 77.6 | 2.59 | 2 (north edge) |
| 270 | beams | 67 | 47 | 1.57 | 2 (north edge) |
| 315 | pulse | 94.8 | 74.8 | 2.49 | 2 (north edge) |

**Accepted exceptions.** Only east and west (0 and 180) reach three times the old length. The world is 149 blocks from north to south, so with the trunk at z 74 a tip can reach z 141 at most, with its ball 2 blocks from the edge: 67 from the centre, 1.57 times. The diagonals are held by the same north and south edges: 2.49 times on a course, 2.59 on an empty limb, which has no ball. These are below the three times the issue asks for because the box does not allow more, and the owner ruled out a bigger world. Measured against the old limb from inside the trunk's wall (34 blocks, from 16 to 50), the multipliers are a little lower: 2.82 east and west, 2.32 and 2.41 on the diagonals, 1.50 north and south.

**A course on a diagonal.** Two courses lie on diagonals (the crumble at 135 and the pulse at 315). The grid has no whole-block step one block long on a diagonal, so the layout is laid on the diagonal grid: a block of the layout along the branch is about 1.06 blocks, and a block of air between two pieces stays one block of air (the nearest blocks are a knight's move apart). A block sideways is a diagonal step of 1.41 blocks, so the pieces are wider there, and a lane is a staircase of blocks, never a chain of corners. The timings are the same. The pulse is on a diagonal because its pieces all lie in one line, three wide. The beams, whose hops shift sideways, are on an axis. The real body crosses all six courses in the tests.

## The six mechanics

The pieces of a course are whole blocks, and the moving ones move one block at a time. A body standing on a moving piece is carried with it. A block never appears inside a body: the piece waits until you are clear. Each mechanic has its own block, so a platform says what it does before you touch it ([DECISIONS](../../../../art/DECISIONS.md) §14.8).

| # | Angle | Mechanic | Block | How it rises in difficulty | Practice |
|---|---|---|---|---|---|
| 1 | 0 (east) | **Platforms moving sideways**, three wide, back and forth across the line | raft wood | the first moves one block either side every 3.2 s; later ones move two, and faster (one step every 0.4 s on the last) | Tender la mano (Lend a Hand, the grappling hook, #1076) |
| 2 | 90 (south) | **Platforms moving up and down**: board each one where it meets the step before, and ride it up to the next | raft wood | two blocks of travel, then three; the last cycles in 3.6 s | Double Jump (#293) |
| 3 | 135 | **Platforms that give way** a set time after you first stand on them, and come back three seconds later | dry leaves | 1.2 s at first, then 1.0, 0.9, 0.8 and 0.7 s; the pieces narrow from three wide to two | Yielding to the Wall (wall cling) |
| 4 | 180 (west) | **Pairs that alternate**: landing on one colour brings the other, and the piece you leave goes. Jump to the other colour, never in place. Back on still ground for a second, the pairs reset | pale bough / shade bough | the zig-zag climbs a block every other hop | the wall jump (#294) |
| 5 | 315 | **Platforms on a rhythm**: each is solid for part of a 3.2 s cycle, each one 0.8 s after the one before, so a wave runs out along the branch | breath leaves | solid 2.0 s at first, then 1.8 and 1.6 s | Irimi (dash, #261) |
| 6 | 270 (north) | **Narrow beams and single cubes in the air**: precision jumps | bough | a beam five long, single cubes on and off the line, a second beam, two cubes to the ball | Ledge Grab |

**The jumps.** Every hop is made with one ground jump at base stats (rise 1.26, reach about 2.8 level and 2.0 at a block up). A hop up one block crosses one block of air. A level hop crosses at most two. Nothing asks more than one block up. The difficulty comes from timing and narrowness, never from a jump at its limit.

**Why each practice sits where it does.** Each practice sits on the course that asks the most of what it gives. The sideways movers reward a hand that reaches across a moving gap (Tender la mano, the hook, #1076; it took Fartlek's place, and Fartlek stays in the treasure pool), and the lifts reward the extra jump. The dry leaves give way under you, and the cling holds you on a wall (Yielding to the Wall). The alternating pairs suit the wall bounce. The rhythm suits the dash's sense of timing. On the beams an edge is the danger, and the catch of an edge saves you (Ledge Grab).

## The six practices (owner's decision on #891)

Each course holds one fixed body practice, in its ball at the end of the branch, and nothing else (`BRANCH_PRACTICES`, `src/world/branches.ts`). They are not drawn: the same six in every run. The owner named five; the sixth was Fartlek, kept from the six of 2026-11-26, until the owner put Tender la mano in its place (2026-12-19, #1076):

1. **Tender la mano** (`lend-a-hand`, Lend a Hand, the grappling hook on the right button, #1076, [design](../../../not-built/practices/LEND-A-HAND.md)), on the sideways movers (0). It is handed out by id only (no pool draws it), so it lives in this ball and nowhere else. Fartlek (`fartlek`, the Shift sprint, #263) left the branch and stays in the treasure pool as before (one copy, unchanged).
2. **Double Jump** (`double-jump`, #293), on the lifts (90).
3. **Yielding to the Wall** (`wall-slide`, the wall cling), on the dry leaves (135).
4. **Wall Jump** (`wall-jump`, #294), on the alternating pairs (180).
5. **Irimi** (`irimi`, the dash, #261), on the rhythm (315).
6. **Ledge Grab** (`ledge-grab`), on the beams (270).

Flow and Child's Pose were branch practices before; they are no longer on the branches. Ledge Grab and Yielding to the Wall entered the treasure draw in generation 62 (#891). In new G65 runs, Wall Jump and Ledge Grab are exclusively the fixed gifts at their own branches and are non-stackable. They cannot drop, reroll or duplicate in the general pool or return via the Echo. A Rebirth carries a legitimately earned new-rule gift, but legacy gifts cannot prove their source and must be obtained at their branch in the next run. The old G65 lottery and held copies remain exact while Continuing a playtest run; the persisted `branchMobilityOnly` input separates the two rules. Defy Gravity is also exclusive to its existing fixed branch in newly started runs (`wallSlideBranchOnly`); older G65 runs retain their exact prior lottery and can Continue. Rebirth preserves only gifts acquired under their corresponding exclusive branch rule. Double Jump stays in the normal pool.

The actual branch pickup is a durable milestone: after taking any of the six gifts or its replacement, the run checkpoints the acquired practice and the now-empty ball together. Continue restores the remaining balls (including any swapped practice at its original anchor) without rerolling or duplicating the collected gift. The hall's completion reward and the crown's Leaves gift use the same checkpoint. Ordinary pickups elsewhere do not acquire this behavior merely by sharing a movement practice id. See [RUN-SAVE §10](../../../not-built/progression/RUN-SAVE.md#10-when-the-run-is-saved-and-when-the-save-ends).

### The duplicate rule (owner's decision on #891)

When the player holds the practice a ball holds, at any time before taking it, the ball's practice is swapped for one random movement practice that the player does not hold (owner: only movement, the family of the branch rewards). The movement practices are the Body practices whose effect is how the body moves: Fartlek (run), Flow (faster walk), Irimi (dash), Child's Pose (crouch: it passes under gaps and never falls off an edge, so it counts as movement), Lion's Mane (higher jump), Double Jump, Wall Jump, Yielding to the Wall and Ledge Grab (`BRANCH_SWAP_MOVEMENT`). The item data's `movement` tag is not used: it leaves out the Double Jump, the Wall Jump and Ledge Grab, and it marks Stretch, whose effect pulls pickups. Breathing, eating, therapy, sleep and all-stat practices are never drawn. Never the Triple Jump, never Walk Slowly, Tender la mano (a movement practice, but handed out by id only: the first ball's) or any practice handed out only by id, never one the player holds, and never one still waiting in another ball. The draw is uniform, on the run's `gifts` stream, and the practice is taken from the pools, so no room hands it out again. If no candidate is left, the ball empties, as every held ball did before the rule. The swapped practice does not count for Every Way Out, which still asks for the six. Code: `branchSwapCandidates` (`src/game/branch-gifts.ts`), `ItemPools.drawAmong` (`src/items/pool.ts`), `swapHeldBranchGifts` (`src/game/game.ts`). Tests: `tests/branch-swap.test.ts`.

The Triple Jump is not one of the six: it is the Leaves' gift (LEAVES.md) and the sky's.

## All six in one run

The run holds the six branch practices at once, however each one was taken. At that moment the achievement **Every Way Out** (`tree.branches.all`, [ACHIEVEMENTS](../../progression/ACHIEVEMENTS.md) §1) unlocks, and Camina Despacio is laid (#340, item `walk-slow`, built on its own branch). It goes on a pedestal at the centre of the branch story's hall: the room where every branch starts and the top of the trunk's climb (#328's core; the owner left the room "to define" and expected the core). The practice and its effect (a time control while crouched) are not built here. Only the hook is: if the build has no `walk-slow` item, nothing is laid.

## Empty limbs (issue #891)

Two of the eight limbs, at 45 and 225 degrees, carry no course, no ball and no practice, as the issue asks ("two of the branches empty"). Each is a bare limb of bough, one block wide, to its tip platform. 225 is one of them because the hall's stair arrives near that side. There are no other decorative limbs.

The branches are the zone the HUD names "the branches". The sky starts to turn to night here.

Tested in `tests/tree-climb.test.ts`:

- Every seed grows the same eight branches at 0 to 315 degrees: six courses, each with its own mechanic and its still pieces in place, and two empty limbs. The seed changes nothing outside the trunk.
- The box is 239 by 149 with the trunk at (119, 74); each limb's tip, its platform and its ball keep at least 2 blocks from every edge, an empty limb's whole tip platform stands, one block more would break the margin, no limb is more than five times the old one, and east and west are at least three times it.
- Every mechanic's block stands in the world once its course runs, for every seed.
- Each course is one challenge the length of its limb: its mechanic's pieces start within eight blocks of the stair's foot, end within the ball's reach of the tip, and are never more than ten blocks apart; the crumble keeps its delays.
- Each ball has a hollow centre reached on foot from the perch through its hole.
- The six practices are all different, and the built ones exist.
- The real Player at base stats (one ground jump, no block) crosses every course, the two on diagonals included, from its ledge to its ball's centre, with the moving pieces running.
- The solid limb is one block wide (with its corner blocks on a diagonal), wider only at the junction with the stair (u −1 to 4 and five lanes on an axis, u −2 to 5 and seven lanes on a diagonal), and a course's stops there. An empty limb has nothing over its tip; a course has nothing under its ball.
- Past the junction, nothing of the tree lies under a course, from the ground to two blocks over the old limb, and every fall off a piece lands below the branch story.
- A walk from the hall reaches each course's start ledge and never its perch or its ball's hollow.
- The pieces at run time: a slide carries its rider, a crumble goes and comes back, never inside a body, and the pairs alternate and reset.
- One object per branch: with every practice offered, only the six are laid, each at its ball's centre. The hook's spot is open floor.

Code: `src/world/branches.ts` (the eight plans, their angles and lengths, the six layouts, the diagonal grid, `BRANCH_PRACTICES`), `src/world/course.ts` (the moving, giving-way, alternating and pulsing pieces at run time), `src/world/tree.ts` (the limbs, ledges, still pieces, balls and holes), `src/game/branch-gifts.ts` (the gifts, the moment, the Camina Despacio hook), `src/game/game.ts` (the courses before the body moves, the gifts at run start, the achievement's event).

[Ledge Grab](../../practices/body/LEDGE-GRAB.md) and [Yielding to the Wall](../../practices/body/WALL-SLIDE.md) used to lie on the start ledges of the fifth and sixth branches, as extra gifts. Since #891 they are two of the six, each in its course's ball.
