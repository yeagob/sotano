# Floors (built)

Up: [levels](../README.md) · the ten underground floors, the place each one stands for, and how each is laid out.

Each floor is one band of the world, numbered as the design numbers it: floor 0 is the roots, floors 1 to 9 are Dante's circles in order, with the ninth frozen. A floor is one of two kinds of plan: the Tree of Life (floors 1 to 5, a fixed map of ten emanations joined by paths) and the random plan (floors 6 to 9, a start hub with branches that end at the important places). The roots and the Tree are 7 × 7 cells; from floor 6 down each floor is one ring of cells wider than the one above it, so the underground is a pyramid under the tree ([PYRAMID](PYRAMID.md)). The roots are a third, fixed tutorial plan. Every floor has a depth, a rock ramp, a fog, its own palette of wall, floor and trim, and a share of deepstone and obsidian in its rock that grows as you go down.

| Floor | Name on the HUD | Kind | Rock ramp | Vaults | Way down |
|---|---|---|---|---|---|
| 0 | The roots | tutorial plan | f1 | no | 1 thing |
| 1 | Limbo | Tree of Life | f1 | yes | 2 things |
| 2 | The winds | Tree of Life | f1 | yes | 3 things |
| 3 | The rain | Tree of Life | f2 | yes | 4 things |
| 4 | The weights | Tree of Life | f2 | yes | 5 things |
| 5 | The marsh | Tree of Life, ends in the great pit | f3 | yes | 1 practice |
| 6 | The walls | random | f3 | no | 2 practices |
| 7 | The rivers | random | f4 | no | 3 practices |
| 8 | The ditches | random | f4 | no | 4 practices |
| 9 | The ice | random, frozen | f4 | no | none: a hole into silence |

The HUD names come from the English catalogue (`level.*`). Vaults are a locked room that holds a practice behind a key; the deeper floors keep no vault so that the practices last the run.

## The palettes

Each floor's rooms are built from its own materials: walls and ceiling, the floor under the interior, and the trim of the pieces.

Rooms of floors 1 to 9 take their materials from their ambience ([AMBIENCES](../rooms/AMBIENCES.md)). This palette is what floor 0 and the boss rooms use.

| Floor | Walls | Floor | Trim |
|---|---|---|---|
| 0 | loam | loam | flagstone |
| 1 | brick | flagstone | brick |
| 2 | rubble | rubble | brick |
| 3 | wetbrick | ashlar | wetbrick |
| 4 | ashlar | wetbrick | ashlar |
| 5 | slate | darkbrick | slate |
| 6 | darkbrick | slate | darkbrick |
| 7 | darkbrick | darkbrick | slate |
| 8 | darkbrick | slate | slate |
| 9 | darkbrick | ashlar | ashlar |

## Rock by depth

The rock of a floor's band is mostly plain stone, with more of the hard kinds the deeper you go. Each floor's share of deepstone and obsidian, and the chance of dirt pockets and ore veins, is set in the level data.

| Floor | Deepstone | Obsidian | Dirt pockets | Ore veins |
|---|---|---|---|---|
| 0 | 0 | 0 | 0.45 | 0.04 |
| 1 | 0.05 | 0 | 0.15 | 0.07 |
| 2 | 0.15 | 0 | 0.10 | 0.08 |
| 3 | 0.30 | 0.02 | 0.06 | 0.08 |
| 4 | 0.45 | 0.04 | 0.04 | 0.09 |
| 5 | 0.60 | 0.06 | 0.02 | 0.10 |
| 6 | 0.75 | 0.10 | 0 | 0.10 |
| 7 | 0.85 | 0.15 | 0 | 0.11 |
| 8 | 0.90 | 0.22 | 0 | 0.12 |
| 9 | 0.90 | 0.30 | 0 | 0.12 |

## Ores by zone

The ore of a floor is the ore of its zone: its veins in the rock, and every ore block its rooms place (the `i` tile and the `~` and `!` decor slots), are that ore. The share of veins per floor is in the table above. Code: `ZONES`, `oreOf` in `src/content/levels.ts`; `fillRock` and `zoned` in `src/world/floor.ts`. Owner ruling D13 (2026-11-19); the choice of metals is the build's ([presences README](../../../not-built/presences/README.md#d13-the-presences-materials-owner-ruling-2026-11-19-built)).

| Zone | Floors | Ore | What it stands for |
|---|---|---|---|
| (the roots) | 0 | Iron ore | value hidden in the rock |
| I, the Cellar of Habits | 1 to 2 | Iron ore | value hidden in the rock |
| II, the Flooded Rooms | 3 to 4 | Copper ore | what carries a feeling, turned green where the water reached it |
| III, the Ledger Halls | 5 to 6 | Tin ore | the measure the old rules were weighed with |
| IV, the Furnace | 7 to 8 | Quicksilver ore | what takes every shape the heat gives it |
| V, the Frozen Bottom | 9 | Lead ore | the weight that sank to the bottom, waiting to be turned |

The Cartographer charts its floor for a part of the mind ([CARTOGRAPHER](../../presences/CARTOGRAPHER.md)); the ore is no longer asked for by any presence.

## Roots and moss in the rock

The rock of every floor holds a living root (strands two blocks tall) and tufts of cave moss (no presence asks for them since the owner's ruling of 2026-12-02: the Gardener asks for leaves, living wood and grass, see [GARDENER](../../presences/GARDENER.md)). Each is a share of the rock that is not ore: 3 % on the roots, 2 % on floors 1 and 2, 1.5 % on 3 and 4, 1 % on 5 and 6, 0.8 % on 7 to 9 (`garden` in `src/content/levels.ts`). They come from the rock's own hash, not a new draw, so the rooms and plans are unchanged. No room template holds them.

Bigger rooms become more likely as you go down: the weight of templates that spread over more than one cell grows from 1 on the roots to 4 on floors 8 and 9 (see [rooms/MULTI-CELL](../rooms/MULTI-CELL.md)).

## Ambient creatures

Creatures of the place are not projections: they do not attack, they live in rooms and keep the player company. Each kind appears on the floors it is listed for, a few of them in normal and start rooms.

| Creature | Floors |
|---|---|
| Wonder, Rootling, Mossling | 0 |
| Chirper | 1 to 2 |
| Leafling, Star-mite | 1 to 5 |
| Delver | 1 to 3 |
| Bubbler, Ferryback | 3 to 4 |
| Drifter, Inkmite | 5 to 6 |
| Cinderwalker | 7 to 8 |
| Huddler | 9 |

Their own behaviour is in the bestiary; the roots' creatures are in [ROOTS](ROOTS.md).

## Documents

| Document | Contents |
|---|---|
| [ROOTS.md](ROOTS.md) | Floor 0: the earth and the fixed tutorial, its lessons on the walls, its peaceful creatures |
| [F1.md](F1.md) | Floor 1, the cellar under the house: its story, ambiences, rooms and nooks (#1383) |
| [F2.md](F2.md) | Floor 2, the broken tower: its story, ambiences, rooms and nooks (#1383) |
| [F3.md](F3.md) | Floor 3, the flooded cloister: its story, ambiences, rooms and nooks (#1383) |
| [F4.md](F4.md) | Floor 4, the counting house: its story, ambiences, rooms and nooks (#1383) |
| [F5.md](F5.md) | Floor 5, the sunken garden: its story, ambiences, rooms and nooks (#1383) |
| [F6.md](F6.md) | Floor 6, the burning city: its story, ambiences, rooms and nooks (#1383) |
| [F7.md](F7.md) | Floor 7, where two rivers meet: its story, ambiences, rooms and nooks (#1383) |
| [F8.md](F8.md) | Floor 8, the ten steps down: its story, ambiences, rooms and nooks (#1383) |
| [F9.md](F9.md) | Floor 9, the frozen lake: its story, ambiences, rooms and nooks (#1383) |
| [TREE-OF-LIFE.md](TREE-OF-LIFE.md) | Floors 1 to 5: the ten emanations, the paths, the mirrored floors, the great pit |
| [CIRCLES.md](CIRCLES.md) | Floors 6 to 9: the random plans, the walls of Dis and the ice, the rules for using Dante |
| [PYRAMID.md](PYRAMID.md) | The root pyramid: floors 6 to 9 grow one ring of cells wider each, a start hub with branches to the important places (#457) |
| [PACING.md](PACING.md) | Pacing of the deep circles: quiet rooms and crossings break long runs of fights on floors 8 and 9, a Listener on every random floor (#488, built and on at generation 64) |
| [SILENCE.md](SILENCE.md) | The chamber under the ninth floor, standing still to be carried up, and the loop back |
| [TOLL.md](TOLL.md) | The way down from each floor, and what the toll asks for |
| [LAVA-BELOW.md](LAVA-BELOW.md) | Lava in the rock between floors 5 and 9: pockets and sheets that grow with depth, never on the way down |

Code: `src/content/levels.ts` (every number in these tables), `src/world/floor.ts` (how a floor is built), `src/world/floorplan.ts` (the Tree and tutorial plans and the random generator).
