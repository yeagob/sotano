# Fire

Up: [elements](README.md) · Status: built.

Fire stands for passion and anger: it clears what no longer serves you, and it spreads if you are careless. In the build it is a flame that lives in a cell, burns what can burn, and goes out in a few seconds unless it is eternal.

## What the player meets

- **Eternal flames.** A template places a flame on the floor (`f`). It never goes out by itself. It is the fire of the braziers and hearths, and it is a source.
- **Burning down.** Any other flame decays: each level lasts half a second, so a fire fed by a flame runs down step by step and dies.
- **Spreading.** A flame lights flammable neighbours. Each tick each flammable neighbour catches with a chance of 0.08, and at most 12 blocks catch per tick everywhere.
- **Burning wood.** Wood that catches (crates, living wood, leaves, and the tree's other woods) does not vanish: it stays in place, solid, and burns for eight burn ticks, half a second apart (four seconds). Beside lava it burns faster, with a burn tick every 0.2 s (1.6 seconds in all), but it still burns over time. A burning block is removed when its wood is used up, and it leaves a flame in its cell that burns down; a block the player breaks first goes out with its fire.
- **Spreading from wood.** A burning block lights each flammable neighbour on a burn tick with a chance of 0.05 at its start, rising to 0.14 toward its end, and doubling with the other fires active in the world (up to nine). The chance never passes one in two. A block that burns its whole life lights a given neighbour about half the time, so a row of crates burns in a chain over time, never all at once and never every block.
- **Flammable blocks.** Crates, living wood and leaves burn. Grass does not: it is not flammable, and it stays grass by a fire.
- **Loose cubes.** A flammable loose cube that falls into fire is removed. A bomb in fire goes off at once.
- **Going out.** Water puts a flame out (see [REACTIONS.md](REACTIONS.md)). A flame that loses the block under it goes out, so breaking a brazier's pillar or the crate under a flame puts the flame out.
- **Hurt.** Fire hurts 4 points, half a heart, each time the invulnerability window opens. It does not set the player alight: there is no burning status yet (see [BURNING-STATUS](../../not-built/elements/BURNING-STATUS.md)).
- **Wading.** Fire does not slow you and you do not swim in it.
- **A practice that uses it.** Kindling, a built practice: when a projection hurts the player, fire bursts out of the player, and flammable blocks within two blocks catch. It is the only practice that touches fire in the build (see [ELEMENT-PRACTICES](../../not-built/elements/ELEMENT-PRACTICES.md) for the ones that do not yet exist).
- **Light.** Fire glows and warms the blocks near it.

## How projections meet fire

| Projection | In fire |
|---|---|
| Burnout | fire-immune: walks through fire at its normal speed; when it spends its run it leaves a slowing field, not a fire |
| Critic | avoids fire; touch harm 2 |
| Panic | avoids fire; on entering it swells |
| Alarm | avoids fire; on entering it swells |

Burnout is the one projection that lives in fire. The design also had it leave burning blocks behind; that is not built (see [BURNING-CUBES](../../not-built/elements/BURNING-CUBES.md)).

## Where it is in the rooms

Fire is the protagonist of `hearth` (rows of eternal flames over crates) and of the braziers in `terraces`, `font`, `reliquary`, `dis-hall`, `tombs` and `path-coals`, among others. The validator keeps a flame off the door approaches, the centre, the shaft and anything that burns beside it. The list is in [ELEMENT-ROOMS](../levels/rooms/ELEMENT-ROOMS.md).

Code: `src/content/elements.ts` (decay 0.5 s, ignition 0.08 and 12 per tick, eternal flames; the burn constants `BURN_TICKS`, `BURN_TICK_S`, `LAVA_BURN_TICK_S`, `SPREAD_*`), `src/world/elements.ts` (`kindle`, the burn pass, `spreadChance`, going out when unsupported), `src/game/game.ts` (`ignite` event, `burnOut` through the break path, loose flammable cubes removed in fire), `src/content/materials.ts` (flammable flags). Tests: `tests/elements.test.ts`, the burning wood block (burn time, lava rate, seeded spread).


### Living wood and leaves (#849)

An open flame can still destroy living roots, bark, branches and leaves that it touches. Green fuel has a lower chance to
catch from an open flame, and fire passed along by a burning block can reach green fuel only on a block with an open face.
The short ember left by burnt green fuel cannot relight another green block. Crates still carry fire, and direct lava contact
still sets green wood alight. This changes neither world generation nor the save format.
