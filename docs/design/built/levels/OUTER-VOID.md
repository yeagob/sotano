# The Outer Void

Up: [built levels](README.md) · Status: built (issue #330, GEN_VERSION 41; the biomes GEN_VERSION 42; the lava sea at floor 9's walking level, the cavern over it and the way down, the dungeon's sea GEN_VERSION 43; the fall counts its floors and skips their tolls and boss rooms, owner decisions, no generation change) · Architecture: [LEVELS §14](../../../architecture/LEVELS.md#14-the-outer-void-issue-330) · Reference: the owner's voxel project for the procedural feel (issue #330, export v1)

The newer landmarks and creatures are tracked separately in [Outer landmarks](OUTER-LANDMARKS.md). That work is not enabled in the baseline described here.

## What the player finds

Past the initial zone (the plain, the ring of mountains and the far plain of [SURFACE](SURFACE.md)), the land does not end. It goes on in every direction, as far as the player walks.

- **The ground** rolls slightly: between ten blocks under the grass and thirteen above it, never a cliff between neighbours. Its relief grows over 96 blocks from the far plain's flat edge, so the seam is invisible.
- **Water** fills every low place up to the grass level: lakes and seas. Their beds are loam.
- **Trees** stand on the flat grass: a trunk of four to six logs, a canopy of leaves. **Bushes** are single leaf blocks on the grass. Both are seeded and never grow in water or on slopes.
- **Fog** closes the view at about 90 blocks, warm and dim, so the land reads as a horizon of silhouettes and the next trees appear as you walk.
- **Far out, four biomes** (below): the land changes as you walk north, south, east or west.
- **Dug blocks can be placed back.** A block picked up from the Void's ground can be placed on the ground you aim at, as anywhere else in the world, wherever the Void lets you dig (above its lava). Where it cannot store the block, the placement is refused and the block stays in your hand.
- **Nothing else** is placed there yet. The four cardinal elements, the giant structures and the Boss Rush column (issues #331, #332) are not built.
- **The deep desert** lies in the south of the desert: a basin of sand to the bedrock where a great worm lives (issue #354, [worm-desert](worm-desert/README.md)).
- **Creatures** live in flocks in the forests, the heights, the ice and the desert, never in the plain Void ([HABITATS](../creatures/HABITATS.md)); hostile beings tied to concrete places are decided, not built ([OUTER-HOSTILES](../../not-built/creatures/OUTER-HOSTILES.md)).
- **Nothing else** is placed there yet. The other three cardinal elements, the giant structures and the Boss Rush column (issues #331, #332) are not built.

## Biomes

The owner's brief: *walk far north, south, east or west and the biome changes; a desert to the south, an icy land to the north, a sea on one side with a small village, a harbour and a little boat, and a mountainous land on the other with a temple at the top; far away, at least two minutes of walking from the start of the Void.*

- **Where.** Nothing changes closer than **1 150 blocks** from the tree's axis (`BIOME_R` in `src/world/biomes.ts`, one constant for the owner to tune): the Void begins at 600, and 550 blocks is two minutes at walking speed (4.6 blocks a second). From 1 150 to 1 250 the biomes blend in. Inside 1 150 the Void is exactly what it was.
- **Which.** In generation 53, **west (−x) is the sea and east (+x) the mountains**. Generations 50–52 retain the opposite placement on Continue and old seed links. South (+z) remains desert, north (−z) remains ice. Each starts from a quarter of the circle. A slow noise bends the borders by up to 0.35 radians, so they wander rather than run straight, and the ground's height blends across them so it never steps; the top blocks switch where one biome takes over.
- **Sea.** The Void's own relief, lowered under the water (from about 2 to 10 blocks deep). Its bed and its shores are sand.
- **The legacy stilt village (generations 50–51)** stands once per run in the east, 1 250 to 1 400 blocks from the axis, in open water (the bed is carved down to 8 blocks under the surface round it). Five houses of crate walls with log corners, a door toward the walkway and small windows, roofs stepped in flagstone or stone, and a crate in a corner; each on a 9 × 9 deck on log posts that stand on the sea bed. A walkway joins the houses, a dock runs 17 blocks out to sea and ends in a T with two log bollards, and beside the dock floats a rowboat (7 × 3: a crate hull at the water's level, a rim of logs and a seat). Everything is made of blocks the game had; no text, no items.
- **Desert (south).** Dunes of sand from 1 to 12 blocks above the grass (two crossing waves and the Void's noise), sand three blocks deep over stone. No trees, no water, except where it blends into a neighbour. From 1 450 to 1 750 blocks due south lies the deep desert, where the sand goes down to the bedrock with no lava under it ([worm-desert](worm-desert/README.md)).
- **Mountains.** A massif of eight seeded peaks, the highest **100 blocks** above the grass and the others 46 to 84, round the highest. Every slope rises at most **one block between neighbours** (the peaks are cones of slope 0.6 with a gentle roughness, and the highest of them all), so every summit is climbed by jumping. Grass and trees in the foothills, bare stone from about 24 to 36 blocks up with patches of ice above 50, and an ice cap above about 84 to 92.
- **The legacy temple (generations 50–51)** stands on a flat round summit of the highest peak (14 blocks of plateau, at 100), at least 200 blocks past 1 150. Three tiers of ashlar (19 blocks across with its stairs, then 11, then 7), a stair of flagstone on each of the four sides that climbs one block a step from the plateau to the top tier, and on the top tier a flagstone floor, four brass pillars, an altar of star stone, and an ashlar roof crowned with brass. Its foundation fills down to the ground wherever the summit is lower. The [summit labyrinth and new harbour](OUTER-LANDMARKS.md) replace the original sites in generation 52 and follow the new east/west direction in generation 53.
- **Ice (north).** A frozen lowland of small relief: ice on the low ground and in wide patches, bare stone between. Its lakes are frozen: two blocks of ice over the water. Spires of ice (a column of four to six blocks on a wider foot) rise here and there. No trees.
- **New block:** **sand** (`sand`, packed with the pale stone's warm ramp and the earth pattern, so it reads as rippled sand). The rest are blocks the game had: ice, stone, crate, log, leaves, flagstone, ashlar, brass frame, star stone.

## Digging

The initial zone is diggable too (owner, 2026-11-28: every block breaks, see [SURFACE](SURFACE.md)). In the Outer Void the player can break the soil and the blocks that stand on it, and the trees. The bedrock under the lava sea cannot be broken, and nor can the lava.

## The lava sea and the way down

The owner's rule: the lava is a sea under the ground, at the level of the bottom of floor 9, the frozen bottom of the dungeon. It reaches the horizon in every direction, and a dig through the Outer Void crust can fall to it. Breaking blocks in the dungeon does not open a shaft through its floors (issue #469).

- **The level.** The sea's surface is world height **8**, `floorY(LAST_FLOOR)`: the walking level of floor 9, 159 blocks under the grass. Its top cell is height 7; it is seven layers deep (heights 1 to 7) on the bedrock at height 0. The dungeon's floors and the Void share one height scale. `tests/lava-trap.test.ts` pins the surface to `floorY(LAST_FLOOR)`. (The sea's top cell is 7 and not 8 because the stored dungeon is carved lazily: a sea cell at height 8 would flood the air of floor 9's rooms.)
- **Under the Void** the sea is formula: every column has it, so it reaches the horizon with nothing stored. Over it lies a **cavern**, open air from the sea up to a **crust** of soil TRAP_DEPTH (10) blocks thick under the local ground. The crust is the ground you stand on; the cavern is the air you fall through.
- **Mountain wildlife.** [Mountain goats and golden eagles](MOUNTAIN-WILDLIFE.md) inhabit the exposed climb in the modern landscape; neither gates the temple.
- **Under the initial zone's ring** (the mountains around the dungeon, which you cannot dig) the same sea lies under the soil skirt, so it is the same sea in every direction.
- **In the stored dungeon** the rock from height 1 to 7 is the sea, written when the run starts, before any floor is carved: an air cell with a lava source. Floor 9's room floors (its brick, heights 6 and 7) are carved over it; its air (8 and up) is not sea. The silence chamber under floor 9's boss room (heights 1 to 4) is carved dry, walled by the sea.

**The way down.** Digging the block under your feet at ten blocks under the ground (the crust's last block, depth 9 from the top) opens the way down:

- **In the Void** the dug block gives onto the cavern and the body falls on its own: about 150 blocks through open air, at the game's terminal fall speed, in about four and a half seconds, into the sea.
- **Where the body lands in the lava** five projections of the roster rise beside it, burning, if the body reaches the lava within six seconds of the dig. They are neutral: they do not attack the player, they dissolve in the lava. The death screen says that the lava held you, as it does elsewhere.
- The lava hurts at its normal rate, over time: never at once. The usual invulnerability between hits, shields and the post-traumatic lava walk apply, and a revive saves you as it does anywhere.
- **The fall counts the floors it passes.** The deepest floor steps through every floor between the top of the fall and the sea, one by one, as a normal descent does: each floor is activated, the floor below is carved, and the floor is counted once (its arrival, its first visit, the HUD's floor name and its toast). The fall pays no toll and enters no boss room: the floors' holes and fights wait for the landing.

**The view from the fall.** A fall in the open air (the cavern above the sea) draws the terrain down to the sea (the render range reaches the sea's layer, and the sea's chunks are meshed for a viewer in the cavern: `chunksNear(…, deep)`), and the fog's far distance opens to 170 blocks (`FALL_FAR` in `src/game/game.ts`), so the sea shows from the top of the fall and clears as the body nears it. Over the ground the fog keeps its 90 blocks, and the crust hides the sea. The owner chose this over a 90-block fog that would hide the sea 150 blocks down.

**Cold arrival and Continue.** Outer-voxel request preparation is budgeted separately from inner terrain: 6 ms for blocks and 3 ms for elements per rendering update. At least one eligible outer request in each layer can be prepared even when it runs long, and its neighbours remain in the original queue for later updates. The worker receives the same data; chunks, view distance, terrain detail and save compatibility do not change. Inner edits keep their normal per-frame request limit.


## Numbers

| Thing | Value |
|---|---|
| Edge of the initial zone | 600 blocks from the tree's axis |
| Relief | from -10 to +13 blocks above the grass |
| Water level | the grass |
| Lava sea | surface at world height 8, 159 blocks under the grass (floor 9's walking level); layers at heights 1 to 7; bedrock at 0 |
| Crust over the cavern | 10 blocks under the local ground (the way down is its last block) |
| Fog | from 6 to 90 blocks; 170 blocks in open air (the fall) |
| Chunks drawn round the player | 96 blocks in the Void (176 on the plain) |
| Biomes | from 1 150 blocks from the axis, blended in over 100 |
| Mountains | eight peaks, the highest 100 blocks above the grass, slopes of at most one block |
| Temple | 19 × 19 blocks, 15 high, on the summit at 100 |
| Village | 1 250 to 1 400 blocks west in v53; east in v50–v52. Five houses in v50–v51, eight in v52–v53. See [landmark plans](OUTER-LANDMARKS.md). |
| Dunes | from 1 to 12 blocks above the grass, sand 3 deep |
| Frozen lakes | 2 blocks of ice over the water |

## Checked

- Tests (`tests/lava-trap.test.ts`, the fall): a body falling one frame at a time from the top of floor 1 to the sea counts floors 1 to 9 once each, in order; one step past the floors counts each of them once; a fall through a boss room enters no room and the floors below still count; a fall over a floor's hole with its boss defeated asks no toll, and the same body standing on it is asked; a walk through the same boss room still enters it. The earlier note that a Void fall set floor 9 "in one step" was not reproduced by falls one frame at a time (the frame's step is capped at 0.05 s, under one band); it may have come from a teleport or a large step in the browser check.
- In a browser (dev server, a random seed, teleporting with `spawnAt`): each biome, the village from its dock and from a roof, the boat, the temple from its plateau and from inside its shrine, the slopes of the massif, the seam at 1 150. The Void's lakes were not drawn before this change (the streamed chunks never queued their element layer); they are now.
- Captures in greyscale of the ice, the desert, the village, the temple and the mountain slope: the blocks part by value (sand pale, ice mid, stone and ashlar darker, crate and log mid-dark).
- Tests (`tests/lava-trap.test.ts`, GEN_VERSION 43): the sea's surface is floor 9's walking level and seven layers deep on the bedrock; the sea reaches far columns and the ring; the cavern is open air under a crust of TRAP_DEPTH; the stored dungeon's rock from height 1 to 5 is sea; a dig at the crust's last block gives onto the cavern and the body falls to the sea in under six seconds; breaking blocks in the stored dungeon does not cut a shaft; a dig one block short or beside the feet opens nothing; the sea's chunks are meshed only for a viewer in the cavern. `tests/outer-void.test.ts` and `tests/outer-biomes.test.ts` check the crust and the cavern under the Void and the biomes; `tests/levels.test.ts` skips the sea in its lava scan; `tests/roots-easy.test.ts` re-records the world's voxels at 43 (the sea is in the rock).

## What is not checked yet

- The rest of the art gate of [sotano-art](../../../../.claude/skills/sotano-art/SKILL.md): the colour-blind filters, captures in `?gallery`, and a dedicated art pass on the ground, the water and the fog colour (`fog.warm` is reused in every biome, so the desert, the ice and the sea share the same warm haze).
- The look of the biomes is the build agent's; the owner has to confirm the sand's colour, the village and the temple.
- The look of the fall (the sea from the cavern, the fog at 170, the burning landing) was not seen by eye: the landing menu covered the capture in the browser pane. It needs a run in the game and the art gate.
- **Not built: a sea seen from the start.** The sea is at floor 9's walking level, 150 blocks below the start, and the crust hides it from the ground. Nothing shows it from the start area.
- **Open question (owner): the silence chamber.** Floor 9's silence (heights 1 to 4) is now dry air walled by the sea. Should silence be under the sea, or stay a dry room?
- **Decided (owner): the fall counts as descending, and it is not a descent through the floors' holes.** The depth follows the band of the body's height, in the Void, and the deepest floor steps through every floor the fall passes, once each (see the way down above). The fall pays no toll and enters no boss room. Built in `trackPlace` and `enterFloor` (`src/game/game.ts`), with the flag `falling` that `digFall` sets, and that the landing or the sea's surface (floor 9's walking level) clears. A fall that passes several floors in one frame still counts each of them (`tests/lava-trap.test.ts`). The owner has not yet decided the teleport to the crown; it is not built.
- The fog closes at 90 blocks, so the summit does not see far; and the plain Void's view radius (96) is kept for the mountains.
- The three-party architecture review of [LEVELS §14](../../../architecture/LEVELS.md#14-the-outer-void-issue-330) (engineer, architect and mediator).
- Placing blocks out there: the breaking is wired, placing is not verified.

## The edge of the world (#1248)

New runs have a finite rectangular exterior. Each boundary is exactly 1000 complete cells beyond the authored outermost face of the Ice (north), Diamond (south), Mountain (east) castle and the seaward harbour (west). The sea had no prior far shore, so the harbour is its stable authored reference. The terrain formula and all landmarks inside remain intact; outside the rectangle the only natural terrain is the existing flat Hell sea and its bedrock, plus the single falling-water strip at the maritime western lip. No new land, trees, biome flocks or cached landscape are generated beyond the edge. There is no invisible wall. Nearby streaming includes the sea below so the lip can be seen; reaching Hell is still the existing Perséfone milestone. The old G65 exterior is preserved on Continue by the optional `finiteExterior` input, absent in previous saves.
