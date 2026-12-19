# Attitude (formerly Discharge)

Up: [Body folder](README.md) · [all practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Old path tags | Body; also none |
| Path (chakra) | [Root](../chakras/ROOT.md) |
| Quality | 2 of 4 |
| Found in | treasure rooms |
| Inspired by | — |
| Code | `src/content/items/discharge.ts` |

## What it means

Step strongly as you walk; your attitude transforms who you really are.

## What it does

Landing from a fall of about two blocks or more sends a shockwave out of your feet: 4.25 blocks, 8 points to every projection in it, shoved back hard. The ground under your feet takes a light mark (10% of your excavation strength, the `mining` stat, per landing) that builds up with every landing: the first landing on an intact block cannot break it and leaves at least one HP (or its original HP if smaller); later landings on that damaged block can break it, even on sand or ice.

The wave is a ring on the ground that expands to its full radius in 0.35 s, with a light camera shake and vibration where the device supports it. With reduced motion the ring is drawn whole and only fades, and the camera does not shake; the vibration stays.

## Stats and events

- when you land after a fall of about two blocks (fall speed 10 or more): a shockwave of 4.25 blocks (about twice the area of the old 3), 8 damage to projections (twice the old 4), knocked away with a maximum strength of 24, falling linearly to zero at the outer edge, once per landing. Each extra copy adds 25% of the first radius and 50% of the first maximum push, additively; damage and floor wear do not scale
- the same landing: 10% of the `mining` stat (3.5 by default: 0.35) of damage to the block the feet stand on, through the shared block damage (armour applies, so a dirt block breaks in about 9 landings and a stone block takes about 286)

## Synergies and chakra

- [Root path](../chakras/ROOT.md) (counts the root tag; four practices open the path)

## Open questions

- Nearby blocks do not tremble yet (the chunk renderer has no per-block offset); the wave's dust on the ground stands in for it.
- The mark is light by design, but armour cuts it to the 10% floor on armoured blocks. Whether stone and brick should break in a few landings is the owner's tuning call.
- The Shadow's copy of this landing (its own ring of 3 blocks and 4 points, `docs/design/built/bosses/SHADOW.md`) keeps the old numbers.
