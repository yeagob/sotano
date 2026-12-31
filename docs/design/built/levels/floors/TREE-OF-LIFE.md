# The Tree-of-Life floors (floors 1 to 5)

Up: [floors](README.md) · Status: built.

The first five circles are laid out as the Tree of Life: ten emanation rooms on three pillars, joined by corridors. Each floor is bigger, more themed and more complex than the one above, its rooms built from its own materials. The fifth is the last of them and ends in a great pit that leads down to the random floors.

## The map

The Tree is a fixed grid of seven by seven cells. The map of one floor is the ten emanations and the paths between them. Read it north to south, row by row; a dot is an empty cell:

| Row (north first) | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| 1 | · | · | · | K | · | · | · |
| 2 | · | B | + | + | + | C | · |
| 3 | · | + | · | + | · | + | · |
| 4 | · | G | + | T | + | M | · |
| 5 | · | + | · | + | · | + | · |
| 6 | · | O | + | Y | + | N | · |
| 7 | · | · | + | L | + | · | · |

Row 1 is the crown's side and row 7 the kingdom's side; columns run west to east.

- **L, the kingdom.** The start room, where you land, at the south of the map.
- **K, the crown.** The boss room and the way down, at the north.
- **T, the heart.** The treasure room, at the centre.
- **Y, the foundation.** The vault, a locked room with its practice behind a key (on floors 1 to 5, all of which keep vaults).
- **B, C, G, M, O, N.** Emanation rooms, normal rooms that hold projections.
- **+, the paths.** Corridor cells between the emanations.

Every two cells that touch are joined, so the Tree has loops, as the Tree of Life does. The map is deterministic: the same on every run. Only the rooms in it vary, through the templates that each cell may take.

## Mirrored floors

Floors alternate north and south: floor 1 is one way up, floor 2 is the other, and so on. So the crown of one floor lies over the kingdom of the next, and the way down of each floor lands in the start room below it.

## How the rooms grow

- The cells of the map are the room's place on the map. A room may spread into the empty cells beside it (see [rooms/MULTI-CELL](../rooms/MULTI-CELL.md)), so a floor grows its rooms without changing the map.
- Templates are chosen by the floor range each one names. Lava first appears on floor 3, fire on floor 2 (see [ELEMENT-ROOMS](../rooms/ELEMENT-ROOMS.md)).
- The number of projections a normal room holds grows with its open floor and with the floor's depth.
- A floor may hold one challenge room (see [rooms/CHALLENGE](../rooms/CHALLENGE.md)). On the Tree floors it takes an ordinary one-cell normal room, a dead end when the map has one, never a room next to the start.

## The great pit (floor 5)

Floor 5 ends in the central temple. A 43 × 25 court under a cross vault gathers six branching root buttresses around an eleven-block-wide yin-yang of obsidian and pale stone. The boss fights on the uninterrupted floor. The practice rests beyond the seal and the side aisles remain open after payment. The boss's fall cracks the seal along its circular edge, but that mark is hidden: the seal's drawing already marks the way down. The player's own hits on the seal still crack it and those cracks show (issue #1000). Two shallow steps narrow the mouth to a dry seven-block-deep landing in floor 6’s start room. Generations 50–58 retain the older two-cell great pit and its four-by-four shaft.

On floors 1 to 4 the boss room (the crown) is a dome-shaped hall with its practice on a dais, and the way down is a two-by-two shaft.

## The Tree's rules as built

- The floors are carved by the same rules as every floor: height up to 8, pits up to 2 deep, rock between bands, the shaft clear (see [levels](../README.md)).
- Every place of every room is reached on foot, without breaking or placing a block ([rooms](../rooms/README.md#every-place-can-be-reached)).
- Its paths are always open: every adjacent pair of cells is joined. Variation in which paths are open, locked or hidden is not built (see [TREE-PATHS](../../../not-built/levels/TREE-PATHS.md)).

Code: `src/world/floorplan.ts` (the Tree layout, the mirroring, the wide crown), `src/world/floor.ts` (the crown's shaft, the floor's vault), `src/content/levels.ts` (the circles, palettes and rock of floors 1 to 5), `src/content/rooms.ts` (the templates by floor).

## The return journey

Ordinary encounters and challenges remember the home cell of every fully reconciled roster across runs. All waves must finish with their own projections alive and friendly. On another visit the current seed supplies the inhabitants. Living companions count once, and returning pays no encounter reward.

Meeting or persuading an allied boss on floors 1 through 5 wakes a pale rising current in the shaft used to enter that floor. Step under it from the lower landing. The current ends at the upper lip; move sideways onto the rim or fall back through. Stepping out of the column rearms the ascent. The rise sounds: the owner's *expansion* recording starts with the lift and its hit lands on the arrival at the upper floor ([AUDIO](../../feel/AUDIO.md)). Each current belongs to its own landing, including the first floor’s return to the tutorial.

The first reconciled floor grants *One Voice*. Befriending all five Tree bosses grants the separate *Yin and Yang* achievement. The floors below remain shadows, even when a projection there turns friendly during that visit.
