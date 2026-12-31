# Ambiences, nooks and the visual budget

Up: [rooms](README.md) · Status: common pieces built (issue #1383, generation 69). The rooms each floor still wants are in [FLOOR-CHARACTER](../../../not-built/levels/FLOOR-CHARACTER.md).

## Ambiences

Floors 1 to 9 each have three ambiences. An ambience is a set of materials for a room's shell: wall, floor, trim, and optionally a base row, a ceiling, pillars, posts every few blocks, floor and wall patches, and hanging or growing details (icicles, stalactites, roots, chains, crystals, ferns). Floor 0 has none and looks as before.

- **Zones.** Rooms joined by doors share an ambience, about one zone for every seven rooms, and the zones grow in turns so the three ambiences share the floor. The start always has the floor's first ambience, and every ambience appears on every floor.
- **Shared walls.** Each room keeps its own face of a shared wall, so a doorway shows the change.
- **Boss rooms** keep the level's own palette and carry no ambience.
- **Safe materials.** Nothing that burns is used in a shell.
- **Details** hang at least three blocks above the floor or stand against a wall, away from doors and lamps. They have no collision, and they go when the block that holds them breaks.

## Fewer repeats

Every room that fits comes out once before any comes back on the same floor. A floor's own rooms weigh double the shared ones, and a floor file may list in `keeps` the only shared layouts it still draws. When fewer than about half the rooms so far need building with the doors they really have, the next one is taken from those that do, which keeps the half-and-half rule. Until every floor reaches its number of rooms, a few still come back.

A room may have `variants`: other `rows`, `layers`, `height`, `ceiling`, `ambiences` or `nooks` for the same idea. They share the room's chance and count as the same room, so two versions of one room are not drawn on a floor while another room is still waiting. The next run may bring another version. The generator still mirrors each room, changes its ambience with the zone, and grows the tree's roots through other places in each run.

How many rooms a floor needs, measured on 16 runs:

| Floor | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| Normal and path rooms in a run, most | 21 | 21 | 21 | 21 | 17 | 18 | 25 | 31 | 37 |
| Rooms of its own to reach | 24 | 24 | 26 | 26 | 28 | 32 | 38 | 46 | 56 |
| Rooms also seen in the run before, now | 93 % | 94 % | 91 % | 91 % | 89 % | 87 % | 98 % | 96 % | 99 % |
| The same with that many rooms (simulated) | 79 % | 77 % | 75 % | 82 % | 64 % | 55 % | 62 % | 63 % | 58 % |

## Nooks

A nook is a far, high or deep spot that may hold something. One pale stone marks it. `NOOK_GIFT` draws: nothing 8, key 3, bomb 3, heart 2, chest 2, ore 2 (out of 20). A key found in a nook is one of the floor's usual keys, not an extra one.

## Heights and liquids

Rooms may be 9 blocks high, and pits and pools 3 deep. One layer of rock still separates a 3-deep pit from the lava between floors. Water can also stand above the floor, inside a rim of blocks, so breaking the rim makes it fall. Ice can lie flush with the floor or cover water. The characters are in [ROOMS](../../../../architecture/ROOMS.md#3-templates).

## Budget

Checked by `tests/floor-character.test.ts`. A face is one visible side of a block, which is what a room costs to draw; mixing materials costs nothing.

| Floor | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| Faces before (generation 68) | 16,205 | 16,660 | 16,999 | 17,167 | 17,512 | 13,294 | 18,578 | 22,438 | 35,414 |
| Faces now, with the rooms of every floor | 17,713 | 19,506 | 17,632 | 18,188 | 17,811 | 14,902 | 20,752 | 25,937 | 39,372 |
| Limit | 20,200 | 20,800 | 21,200 | 21,400 | 21,900 | 16,600 | 23,200 | 28,000 | 44,200 |

- One room: 1,800 faces, or 2,700 when it takes more than two cells.
- Details: 14 per room, one draw call per floor for all of them.
- Measured in the browser from one corner of the same share of rooms (average of two seeds, before and now): floor 3, 563 and 724 draw calls, 124 and 150 thousand triangles; floor 7, 1,104 and 1,297 draw calls, 280 and 318 thousand triangles. The added cost is the larger rooms and what they hold.
- A heart or a key on the floor is one mesh per colour, so what the nooks hold stays cheap (`src/entities/pickups.ts`).

Code: `src/content/floors/`, `src/content/tables/nooks.ts`, `zoneRooms` and `roomLook` in `src/world/floor.ts`, `src/render/ambience-props.ts`.
