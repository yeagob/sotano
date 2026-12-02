# The circles (floors 6 to 9)

Up: [floors](README.md) · Status: built.

The last four underground floors are Dante's circles six to nine, laid out as random plans in the style of Isaac: rooms joined at random round a start hub, with the special rooms at the ends of the branches. Each is one ring of cells wider than the floor above it ([PYRAMID](PYRAMID.md)). Each circle is harder, with more rock and more elements than the one above, and the ninth is frozen.

## How the plans work

- **Size.** Floor 6 is 9 × 9 cells with 18 to 21 rooms, floor 7 11 × 11 with 24 to 28, floor 8 13 × 13 with 30 to 34, floor 9 15 × 15 with 36 to 40 ([PYRAMID](PYRAMID.md)).
- **The hub.** The start room opens on every side it can; three branches or more grow from it, and it is the middle of the floor's network.
- **The boss.** The boss room ends a branch, at least half the floor's longest walk from the start, never beside it, at least a third of the floor's width away across it, at least two cells in from the floor's edge. It holds the way down.
- **The treasure.** The far end of another branch holds the treasure room.
- **No vault.** These floors keep no locked vault: the vault rooms become normal rooms, so the catalogue of practices lasts the whole run.
- **A challenge room.** A challenge room may take a dead end on any hostile floor, two plans in five (see [rooms/CHALLENGE](../rooms/CHALLENGE.md)); on these floors it ends a branch of its own, the vault's slot when it can.
- **Bigger rooms.** Templates that spread over more than one cell are chosen more often here: their weight is multiplied by 3 to 4 on these floors (see [rooms/MULTI-CELL](../rooms/MULTI-CELL.md)).

## The circles

| Floor | Circle name on the HUD | The room that marks it |
|---|---|---|
| 6 | The walls | `dis-hall`: the walls of Dis, a ditch of lava beyond the graves of flame |
| 7 | The rivers | `river` and `giants-well`: a river of lava, and trenches cut by the sides |
| 8 | The ditches | `ditches`: a row of holes the player builds across |
| 9 | The ice | `cocytus`: the frozen bottom, its pools ice |

The names are the HUD's; they name a place, not a figure. The rooms that mark each circle are in [ELEMENT-ROOMS](../rooms/ELEMENT-ROOMS.md) and [TEMPLATES](../rooms/TEMPLATES.md).

## The frozen ninth

- **Ice.** Every pool of water carved on floor 9 is ice on its surface; the water under the ice stays liquid. Ice is solid, breakable and slippery (see [ICE-AND-WOOD](../../elements/ICE-AND-WOOD.md)).
- **The Shadow's room.** The boss room of floor 9 is the Shadow's, and it is the biggest room in the game: four cells of space, 28 blocks by 16 and 8 high, with cover of every material of the floor (dark brick, ashlar, stone, crates, obsidian, lead ore, dirt and ice) and the fight started from opposite corners (see [Arenas](../../bosses/ARENAS.md#the-shadows-room-built)).
- **Silence below.** The boss room's hole drops the player into the silence chamber, the one place with no toll (see [SILENCE](SILENCE.md)).

## Using Dante

The circles borrow Dante's structure and images, never his figures. The rule the owner set: projections are patterns, never people; no one is punished in a circle; there is no gore. The names of the circles, the order, and the places (the winds, the rain, the ice) come from the poem. Nothing in a circle is a named sinner.

## Way down

The way down from floors 6 to 8 is a two-by-two shaft in the boss room; the toll applies (see [TOLL](TOLL.md)). Floor 9 has no toll.

Code: `src/world/floorplan.ts` (the random generator and the dead ends), `src/world/floor.ts` (ice in the ninth floor's pools, the silence chamber, no vaults below floor 5), `src/content/levels.ts` (the circles, palettes, rock and the frozen flag), `src/content/rooms.ts` (the circle templates).
