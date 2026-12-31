# Ambiences, nooks and the visual budget

Up: [rooms](README.md) · Status: common pieces built (issue #1383, generation 69), richer rooms (issue #1433). The rooms each floor still wants are in [FLOOR-CHARACTER](../../../not-built/levels/FLOOR-CHARACTER.md).

## Ambiences

Floors 1 to 9 each have three ambiences. An ambience is a set of materials for a room's shell: wall, floor, trim, and optionally a base row, a ceiling, pillars, posts every few blocks, floor and wall patches, and hanging or growing details (icicles, stalactites, roots, chains, crystals, ferns, grass, mushrooms, vines, rubble). Floor 0 has none and looks as before.

- **Zones.** Rooms joined by doors share an ambience, about one zone for every seven rooms, and the zones grow in turns so the three ambiences share the floor. The start always has the floor's first ambience, and every ambience appears on every floor.
- **Shared walls.** Each room keeps its own face of a shared wall, so a doorway shows the change.
- **Boss rooms** keep the level's own palette and carry no ambience.
- **Safe materials.** Nothing that burns is used in a shell.
- **Details** hang at least three blocks above the floor or stand against a wall, away from doors and lamps. They have no collision, and they go when the block that holds them breaks.

## Worn blocks, frames and carved rooms

Drawing only: the generated world, its collisions and what a block gives do not change.

- **Variants.** Sixteen materials have five extra tiles each, picked when a chunk is meshed: stones of another tone, a worn one, growth on top, growth hanging from an edge or under a ceiling, and growth climbing from the foot of a wall. The growth is moss, ash on dark stone and frost on ice. It gathers near water, stays away from lava and never covers the pale stone of a nook. Each block and each patch of wall also has a slightly different tone. None of it adds a face or a draw call.
- **Frames.** The plain door frame takes the colour of its floor. The brass and obsidian frames keep theirs, because they say what is behind the door.
- **Plants and rubble** follow each ambience's `props`. Leaves end at floor 5; from floor 6 the same shapes are ash, crystal or frost. Rubble takes the material of the wall it fell from.
- **Carved rooms.** Each floor lists in `carved` the five or six rooms that have door arches, corner posts and a base and head on free pillars. They have no collision, and each piece goes with the block that holds it.
- **Left plain:** floor 0, the central temple, the sky and the Ego's cave.

## Fewer repeats

Every room that fits comes out once before any comes back on the same floor. A floor's own rooms weigh double the shared ones, and a floor file may list in `keeps` the only shared layouts it still draws. When fewer than about half the rooms so far need building with the doors they really have, the next one is taken from those that do, which keeps the half-and-half rule. The rooms on the [peaceful way to the boss](README.md#a-peaceful-way-to-the-boss) are drawn only among those that can be walked, so the other branches build more. A few may still come back for that reason, never a third time.

A room may have `variants`: other `rows`, `layers`, `height`, `ceiling`, `ambiences` or `nooks` for the same idea. They share the room's chance and count as the same room, so two versions of one room are not drawn on a floor while another room is still waiting. The next run may bring another version. The generator still mirrors each room, changes its ambience with the zone, and grows the tree's roots through other places in each run.

Measured on 16 runs, normal and path rooms:

| Floor | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| Rooms in a run, average | 20.8 | 20.6 | 20.5 | 20.4 | 16.4 | 16.7 | 22.9 | 28.6 | 34.6 |
| Different ones | 20.6 | 20.3 | 20.5 | 20.4 | 16.4 | 16.6 | 22.9 | 28.3 | 34.6 |
| The floor's own rooms to draw from | 34 | 34 | 38 | 40 | 50 | 58 | 70 | 82 | 94 |
| Rooms also seen in the run before | 65 % | 67 % | 60 % | 62 % | 59 % | 37 % | 41 % | 47 % | 38 % |

## Nooks

A nook is a far, high or deep spot that may hold something. One pale stone marks it. `NOOK_GIFT` draws: nothing 8, key 3, bomb 3, heart 2, chest 2, ore 2 (out of 20). A key found in a nook is one of the floor's usual keys, not an extra one.

## Heights and liquids

Rooms may be 9 blocks high, and pits and pools 3 deep. One layer of rock still separates a 3-deep pit from the lava between floors. Water can also stand above the floor, inside a rim of blocks, so breaking the rim makes it fall. Ice can lie flush with the floor or cover water. The characters are in [ROOMS](../../../../architecture/ROOMS.md#3-templates).

## Budget

Checked by `tests/floor-character.test.ts`. A face is one visible side of a block, which is what a room costs to draw; mixing materials costs nothing.

| Floor | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| Faces before (generation 68) | 16,205 | 16,660 | 16,999 | 17,167 | 17,512 | 13,294 | 18,578 | 22,438 | 35,414 |
| Faces now, with the rooms of every floor | 18,083 | 18,932 | 17,896 | 17,156 | 17,914 | 15,078 | 20,124 | 26,715 | 42,523 |
| Limit | 20,200 | 20,800 | 21,200 | 21,400 | 21,900 | 16,600 | 23,200 | 28,000 | 44,200 |

- One more room costs about 0.19 KB of compressed download, 1.9 KB of memory and 0.1 ms when the nine floors are built (on a PC). How many rooms exist does not change the frame cost; what each one shows does.
- One room: 1,800 faces, or 2,700 when it takes more than two cells.
- Details: 24 per room and at most 1,400 triangles, one draw call per room, and only in rooms within 34 blocks of the player, where the fog ends. A carved room adds one more draw call and at most 1,600 triangles.
- Before and after #1433, from the same spots of six rooms on floors 1 to 9 (seed 7717): 6 to 25 % fewer triangles and 4 to 14 more draw calls, because the details of a whole floor are no longer drawn at once.
- Measured in the browser from one corner of the same share of rooms (average of two seeds, before and now): floor 3, 563 and 657 draw calls, 124 and 143 thousand triangles; floor 7, 1,104 and 1,296 draw calls, 280 and 312 thousand triangles. The added cost is the larger rooms and what they hold.
- A heart or a key on the floor is one mesh per colour, so what the nooks hold stays cheap (`src/entities/pickups.ts`).

Code: `src/content/floors/`, `src/content/tables/nooks.ts`, `zoneRooms` and `roomLook` in `src/world/floor.ts`, `src/render/ambience-props.ts`, `src/render/carvings.ts`, `src/content/tile-variants.ts`, `src/render/tile-variants.ts`.
