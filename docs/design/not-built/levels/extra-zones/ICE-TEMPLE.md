# Northern ice labyrinth (#662)

Candidate for the next compatible generation. The northern Outer Void still uses its existing biome and lake surface; this landmark is not a separate realm. The historical generations must not acquire it retroactively.

From the ice arrival, look north. Two peaked ribs mark a five-block-wide opening. An unroofed labyrinth beyond it holds 81 chambers. Light comes through the open sky and high slots in the outside wall. Four stepped corner pinnacles, paired portal spires, projecting buttresses and repeated pointed ribs belong to the ice itself: there is no new material, door, dynamic light or texture. Both outside portals are open. Retracing a route never costs a key.

The temple is 55 × 55 blocks, with a short stair apron on each approach. Its northern and southern portals both open onto the lowlands. Inside, the entire walking surface is level, solid ice. Five-block-wide lanes have at least three empty blocks overhead. The architecture leaves the terrain's existing ice physics and destructibility intact. A seed chooses the maze once on a dedicated stream; the collision and chunk painters read the same small immutable lookup tables.

Ten treasure sites favour widely separated blind alleys. From shorter to longer routes measured from the southern facade, the first four chests take one key each, the next four take two, and the last two take three. No door or thoroughfare depends on spending a key. Chest actors, saved opened state, rewards, and historical-world routing belong to the common exterior landmark integration; do not mark this design as built until those paths pass together.

Regression: `tests/ice-temple.test.ts` flood-fills the walkable voxel space, not the abstract maze, over 100 seeds. It checks all 81 rooms, both exits, every chest tile, key counts, and that both stairs meet real seeded ice terrain without a step over one block.

