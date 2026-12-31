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

A layout already used on the floor is twenty times less likely to be drawn again. A floor file may list in `keeps` the only shared layouts it still draws. Rooms that need building weigh a quarter more, which keeps the half-and-half rule.

## Nooks

A nook is a far, high or deep spot that may hold something. One pale stone marks it. `NOOK_GIFT` draws: nothing 8, key 3, bomb 3, heart 2, chest 2, ore 2 (out of 20). A key found in a nook is one of the floor's usual keys, not an extra one.

## Heights and liquids

Rooms may be 9 blocks high, and pits and pools 3 deep. One layer of rock still separates a 3-deep pit from the lava between floors. Water can also stand above the floor, inside a rim of blocks, so breaking the rim makes it fall. Ice can lie flush with the floor or cover water. The characters are in [ROOMS](../../../../architecture/ROOMS.md#3-templates).

## Budget

Checked by `tests/floor-character.test.ts`. A face is one visible side of a block, which is what a room costs to draw; mixing materials costs nothing.

| Floor | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| Faces before (generation 68) | 16,205 | 16,660 | 16,999 | 17,167 | 17,512 | 13,294 | 18,578 | 22,438 | 35,414 |
| Faces now | 16,166 | 16,967 | 17,330 | 16,484 | 17,168 | 13,280 | 18,392 | 22,708 | 35,985 |
| Limit | 20,200 | 20,800 | 21,200 | 21,400 | 21,900 | 16,600 | 23,200 | 28,000 | 44,200 |

- One room: 1,800 faces, or 2,700 when it takes more than two cells.
- Details: 14 per room, one draw call per floor for all of them.
- Measured in the browser from one corner of the same share of rooms (average): floor 7, 1,578 draw calls before and 1,545 now, 320 and 336 thousand triangles; floor 8, 1,165 and 1,233 draw calls, 292 and 329 thousand triangles.

Code: `src/content/floors/`, `src/content/tables/nooks.ts`, `zoneRooms` and `roomLook` in `src/world/floor.ts`, `src/render/ambience-props.ts`.
