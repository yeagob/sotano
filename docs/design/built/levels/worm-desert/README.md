[Levels (built)](../README.md) · [Design](../../../README.md)

# The deep desert

Status: built (issue #354). Code: `src/world/worm-desert.ts` (the basin), `src/world/mountains.ts` (its columns), `src/world/sand-fall.ts` (the falling sand), `src/entities/sand-worm.ts` (its worm). The south cardinal destination of the secret rooms ([CARDINAL-WALK](../../../not-built/levels/secret-rooms/CARDINAL-WALK.md)). Its worm has its own document: [WORM](WORM.md).

The deep desert is a round basin of sand in the south of the Outer Void's desert, where the great worm can carve deep tunnels. It is the place the backlog called "Gusanos de Dune"; the novel is credited as a reference ([SOURCES](../../../../lore/SOURCES.md), `dune`) and never named in the game.

## Documents

| Document | Contents |
|---|---|
| [README.md](README.md) | The place: where it is, how it is reached, its sand, what is under it |
| [WORM.md](WORM.md) | The worm: the cracks that announce it, the cobra that opens the first surfacing and the cobra or leap of the later ones, riding its back, calming it from the head, steering it, the dismount and its rewards |

## How the player reaches it

- **Walk south.** From the tree, walk south (+z) through the Outer Void ([OUTER-VOID](../OUTER-VOID.md)): past the desert's blend at 1 250 blocks the dunes begin, and at **1 450 blocks** from the tree's axis the deep sand starts. The basin is centred **1 600 blocks** due south, **150 blocks** in radius. It is about five minutes of walking from the tree.
- **South only.** The basin is a formula of the tree's axis, not of the seed: every run puts it at the same place, and no walk north, east or west reaches it (`tests/worm-desert.test.ts`, three seeds). The basin remains fixed, but calling the worm does not require reaching it (#895).
- **No portal.** The design left the portal open ([CARDINAL-WALK](../../../not-built/levels/secret-rooms/CARDINAL-WALK.md)). The desert lies inside the endless Outer Void, so the walk itself is the way in; the portals of the other cardinal rooms are still open.

## The sand

- **Deep sand.** Inside the basin the ground is sand from its top down to the **bedrock, 100 blocks under the grass**. There is no lava sea and no lava trap under it (owner: no hell under the desert). Outside the basin the desert is as it was: three blocks of sand over stone, the lava sea under it, and the trap ten blocks down.
- **The ground.** Inside the rim the dunes flatten over 40 blocks into a low swell, two to four blocks above the grass, so the worm's back is the highest thing in sight. Neighbouring columns never differ by more than a block, across the rim too.
- **Sand falls.** Sand has no hold of its own, as in Minecraft: when the cell under a sand block turns to air (dug, cracked, blown up), the block falls cell by cell until it rests, and the sand above follows. Digging into the basin leaves the hole at the top: the column comes down to fill it. This is true of every sand block of the Outer Void (the desert's three blocks and the sea's shores too). The fall moves at most 48 blocks a step, so a collapse never stalls the frame; in new-generation worlds a support tick runs at 20 Hz and sand can settle through occupied cells. The player can be buried and must dig or get their head clear; solid suffocation costs two health points per second of continuous exposure. It is separate from underwater breath: while buried, the aquatic reserve and drowning cooldown are held until the head is free. Brief edge/foot contact is not suffocation; the Sky does not feed the dungeon's sand clock. Normal dirt and stone never fall merely because their support is removed; legacy generations retain their older body-blocking sand.
- **The worm reshapes it.** The worm breaks the sand under the surface along its path and the sand above falls in, so its wake is a sunken track and the basin's surface changes as it wanders ([WORM](WORM.md)). Its breaks share the budget of 48 removals or moves per step.
- **Digging.** Every cell of the basin's sand can be broken, down to the cell over the bedrock. The bedrock cannot.

## The diamond castle (#661)

A pale, non-emissive fortress stands just south-east of the arrival point, within the desert. Its four 34-block spires and twin gate towers frame a 55-block-wide covered maze, with a central crown 48 blocks above the gallery floor. The taller outer walls stand on three procedurally profiled diamond terraces, each four blocks wide and exactly three blocks higher than the last. The terraces are too tall to scale with a normal jump; smoked recessed windows start at least seven blocks above the platform and have diamond backing. At the foot of the pyramid the solid portcullis closes a low passage. Mine a two-block-high breach with ordinary attacks, lure the worm in or steer it through. Walk along the lower gallery and climb the angled stair to the maze; the same path leads back out. Its low turn and lateral stair stay out of the worm's deepest cut without making any wall immune. All 121 chambers connect from the upper landing, and the breach stays open after reloading. Nine caches lie in distinct sectors, three more on plinths outside. All twelve require one, two or three keys. Outside plinths have terraced approaches. A worm never destroys a chest or its narrow buried stair: the individual treads emerge from a deep trench and leave a way up to the lock. Other diamond walls, roof, floor and ground remain destructible. Ordinary mining can dismantle even a tread. Diamond is tier 4: 160 HP, the same armour as obsidian, and takes ordinary mining damage. Its pale, cut facets do not emit light.

The worm's front slice cuts all ordinary terrain in its path, independent of mining hardness, with material chips and a placed grind. It also bites through material as the head moves vertically in the cobra's lunge; the warning is loose surface dust, not a row of terrain removed in advance. Settling sand sends a smaller dry thud and dust from the resting voxel. Neither action spawns loot. Sand that loses support falls as a voxel and remains a voxel when the run is reloaded; replay also wakes unsupported sand over saved excavation. The geological boundary under the basin is still the world boundary, not a removable material.

Integration: this module supplies structure and chest descriptors; their registration, opening and generation-version selection belong to the shared exterior update.

## Where the worm rises

The worm can rise across the desert, not just in the basin (#895). Calling begins 150 blocks inside its real boundaries, including the sides. The first call has a seeded 120–180 second budget, reduced by footsteps and landing impacts; leaving the call area resets it. A loud tremor warns that the worm is about to rise near the player. Outside the deep basin it can swim, attack and be ridden, but does not excavate the shallow dunes. Its three patterns (the burrow ambush, the bite, the cobra crush) are in [WORM](WORM.md#its-three-patterns-owner-after-pr-412).

## Once per run

The basin and its worm are in every run. The worm gives its gifts once per run: after the dismount it dives and does not rise again until the next run (the shared rule of the secret rooms, [secret rooms](../../../not-built/levels/secret-rooms/README.md#shared-rules)). The achievement is kept across runs, as every achievement is.

## Numbers

| Thing | Value |
|---|---|
| Centre of the basin | 1 600 blocks due south (+z) of the tree's axis |
| Radius of the deep sand | 150 blocks: its edge is the worm's wall (the head within 142, the body within 150) |
| Sand to the bedrock | 100 blocks under the grass |
| The basin's ground | 2 to 4 blocks above the grass, flattened over the last 40 blocks inside the rim |
| Falling sand | 20 Hz support ticks in v52; 48 combined removals/moves per step at most; 4 096 waiting at most |

## The mirror below

As above, so below ([COSMOLOGY](../../../../lore/COSMOLOGY.md) §1): the deep desert has no mirror in the depth yet. Open for the owner.

## What is not checked yet

- The art gate of [sotano-art](../../../../../.claude/skills/sotano-art/SKILL.md) (captures in `?gallery`, greyscale and colour-blind filters) was not run for the basin or the worm.
- The walk was not played in a browser end to end at walking speed.
