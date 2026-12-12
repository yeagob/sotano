# Levels (built)

- [Ice wardens at the northern temple](ICE-WARDENS.md): five to ten structural guardians in a fresh run at the castle; older saves retain their roster.

Up: [built](../README.md) · the world as the player can walk it: the thirteen places from the roots to heaven, and the rooms inside them.

The world is one stack of places. Ten underground floors go down from the roots (floor 0) into the layers of the unconscious, named after Dante's circles from floor 1 to 9, the ninth frozen. Below the ninth is silence, a sealed chamber that loops back to heaven. Above the surface a giant tree rises through the sky, built as seven stories you climb, and above its crown lies heaven. Each floor is a band of 16 blocks, and a room may never touch the floor above or below it.

The giant tree sends wooden roots down into the ground. Many spread and branch from its foot; fewer reach deeper, with only slender tips reaching the upper part of floor 5. Rooms and passages remain open where they cut through the ground.

Vertical rules that hold for every level (the validator and the tests enforce them):

- Floors are stacked 16 blocks apart. A room's interior is 5 to 8 blocks high (`MAX_ROOM_H` is 8) and its two brick layers sit above it, so no room reaches the floor above or below.
- Pools and dips dig at most 2 blocks into the floor. Deep pools get a brick lining.
- Three rock layers separate one band from the next. The tests carve every element room across every pair of bands and fail if any of that rock is air.
- Layers (single blocks above the floor) sit at heights 1 to height minus 3, leaving two blocks of headroom over anything you can stand on.
- The shaft between floors (the boss room's hole to the next start room) stays clear in every flip of the room.
- The surface has grass at height 167, dirt under it from 159 to 166, and open sky above it up to height 427 (`src/world/floor.ts`). No house stands on the surface; a wide plain of grass round the tree (304 blocks from the trunk's axis) is ringed by terraced mountains at most as tall as the tree, with stairs up their walls ([SURFACE](SURFACE.md)). The open sky above the grass counts as depth 0 for anything that asks how deep the player is (`depthOf`).

Code: the floor structure in `src/world/floor.ts` and `src/world/floorplan.ts`, the level data in `src/content/levels.ts`, the giant tree in `src/world/tree.ts`, the surface and its mountains in `src/world/mountains.ts`, the silence and heaven loop in `src/game/game.ts`.

| Folder or document | Contents |
|---|---|
| [Cloud sanctuaries](CLOUD-SANCTUARIES.md) | The five open-air guardian floors, the rising staircases and the Elephant’s underwater second phase |
| [floors/](floors/README.md) | The ten underground floors: the roots, the Tree-of-Life floors, the circles, the silence chamber, the way down and the toll |
| [roots/](roots/README.md) | The Roots (floor 0): the book on their walls, the teaching and easy layouts, the rewards by mastery, the page stone, the mastery stone |
| [rooms/](rooms/README.md) | The room templates, their height and ceilings, rooms bigger than their cell, challenge rooms and doors |
| [DIMENSION.md](DIMENSION.md) | The dimension behind the secret room's frame: the owner's statue game as a realm, the fireworks phrase, the post-it of marks and its unlock, Remember Breathing, the return portal, its controls |
| [SECRET-ROOM.md](SECRET-ROOM.md) | The secret room and its portal: always in the run, in a free cell of its floor, sealed, found by digging, shown on the map for a thread and a shell (issue #414) |
| [SURFACE.md](SURFACE.md) | The surface round the tree: the plain, the ring of mountains, its ledges, stairs and passes (issue #10) |
| [OUTDOOR-CLIMATES.md](OUTDOOR-CLIMATES.md) | The four region skies and gradual outdoor light, visual wind and coastal glint (#677) |
| [OUTER-VOID.md](OUTER-VOID.md) | The Outer Void past the surface: endless undulating ground, trees, lakes, digging and the lava trap (issue #330), and its four far biomes: sea and stilt village, desert, mountains and temple, ice |
| [worm-desert/](worm-desert/README.md) | The deep desert, 1 600 blocks south: a basin of sand to the bedrock, falling sand, its great worm, ridden and calmed, and a diamond castle maze with twelve locked caches (#354, #661) |
| [giant-tree/](giant-tree/README.md) | The giant tree above the surface: seven stories, the trunk, the branches, the canopy and the stars |
| [totality/](totality/README.md) | Totality, the last stretch of the sky above the crown: the climb, the updraft, the Earth and the Sun in view, and the entrance to the Sun |

What is designed and not built (the Tree's paths, the upper kinds of map, the climb from the roots, the ending) is in [not-built/levels](../../not-built/levels/README.md).
The giant tree's roots run through the underground (issue #579): 44 roots and their offshoots leave the trunk's foot and wind down, dense under the trunk and on floors 1 to 3, fewer on floor 4, and eight reach floor 5; none goes below it. They are the seed's own, the same whatever the rooms, and each one ends inside a room of its last floor. Where a room meets them, its walls, floor and ceiling keep the root bark. On floors 1 to 5 the roots also break into the normal and path rooms and stay there as obstacles you walk round or dig through: a root above head height (three blocks up) hangs from the ceiling; lower down it blocks a tile only away from the four door positions (three tiles in front of each), the room's centre and anything laid on the floor, never more than half the room's walkable tiles, and never so that a walkable tile is cut off from the doors. A tile the root blocks is a whole column of root bark from the floor to the ceiling, so there is no stub to climb and fall from, and tiles with water, lava or a flame are never filled. Where a root was refused low down, it hangs to head height, as if cut back to clear the way. Floor 0 (the Roots' teaching floor) and the start, boss, treasure, vault and challenge rooms, and rooms with a presence or with terraces, keep their interiors clear. Code: `growTreeRoots` and `rootsThroughRooms` in `src/world/floor.ts`; tests: `tests/tree-terrain-roots.test.ts`.
- [The isolated cave below the Shadow](EGO-CAVE.md): one long walk between held ice and contained fire.
