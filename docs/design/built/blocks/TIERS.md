# Tiers and materials

The five tiers of breakable blocks, the built materials in each, and how many hits each takes.

Part of [blocks](README.md).

## What the player sees and feels

- Blocks differ by how long they take to break. Tier 0 blocks break in one or two hits from a starting intention. Tier 1 blocks take about four. Tier 2 blocks take eight to fifteen. Tier 3 blocks take eighty hits or more, and they are a real time wall.
- Tier 3 blocks are where the time wall is real: at the starting fire rate, an obsidian block takes about thirty seconds of steady fire, and a pedestal or star stone about forty-five.
- A crate hit by negative intentions breaks into a brief spray of wooden slats and chips. Positive projectile intentions instead open the hinged lid without changing the crate's original texture, spit any reward upward like a chest, and make the crate shrink away peacefully. Both consume the same block health, so mixed hits accumulate and the final polarity decides the effect (issue #1350). The crate is destroyed entirely either way: no loose cube can be picked up or rebuilt from its fragments. A crate can give a key, a heart, a small bomb, or a potion or meal when it breaks. Five percent of eligible breaks give one potion or meal instead of another base reward: four of those five are food (a meal) and one is a potion, so food is four times as common as potions from a crate (issue #610). The chance of any reward still varies by floor and seed, normally 10–30 percent, with a mastery adjustment in the Roots. Where that adjustment would put the total below five percent, the total is five percent and all base rewards are potions or meals. A crate copied by Affirmation still has no contents, and burning gives no loot. Already loose crates remain usable until they themselves break.
- Every block of the world breaks with enough hits, the surface and the Outer Void included (owner, 2026-11-28). The exceptions are fixed by design: bedrock is the floor of the world under the lava sea (the Outer Void), and the chests, the alembic, the kitchen, heartwood and the sun seal never break. Chests open only with a key, or by walking up to one.

## The rule behind it

Every breakable block breaks with enough hits. Armour reduces the damage of each hit, but never to zero: at least a tenth always gets through, so "with enough intent you can break anything" holds, while the high tiers are still a real time wall. The tiers and their hit points are data, not code, and the materials list is the one place they are set.

Code: `src/content/materials.ts` (the material definitions, the tier, hit points and armour of each), `src/core/damage.ts` (the hits a block takes, lines 9-25).

## Hits at base mining

The hits below are for a starting intention with mining 3.5 and no items. The number of hits is the hit points divided by the damage a hit does after armour, rounded up. Every item that changes mining changes the count.

| Tier | Material | Hit points | Armour | Hits |
|---|---|---|---|---|
| 0 | Dirt | 3 | 0 | 1 |
| 0 | Grass | 3 | 0 | 1 |
| 0 | Crate, living root | 4 | 0 | 2 |
| 0 | Leaves, young leaves, cave moss | 2 | 0 | 1 |
| 0 | Sand (the desert's block; it falls, and the Worm's crack breaks it) | 2 | 0 | 1 |
| 1 | Dungeon brick, stone, dark brick, slate, ashlar, rubble masonry, wet brick, flagstone, packed earth | 10 to 12 | 0.5 | 4 |
| 1 | Living wood, root bark, old bark, bough | 14 | 0.5 | 5 |
| 1 | Cloud, sky wood, sky leaf, bamboo, moss, pale stone, fence wood, mist, star resin, meteor glass, solar glass | 12 | 0.5 | 4 |
| 1 | Ice | 6 | 0 | 2 |
| 2 | Iron ore, copper ore, tin ore, quicksilver ore, lead ore | 18 | 1 | 8 |
| 2 | Deepstone | 25 | 1.5 | 13 |
| 2 | Door frame, brass frame, obsidian frame | 30 | 1.5 | 15 |
| 3 | Obsidian | 40 | 3 | 80 |
| 3 | Pedestal, star stone | 60 | 3 | 120 |
| 3 | Raft wood, dry leaves, pale bough, shade bough, breath leaves (the tree's branch courses) | 60 | 3 | 120 |
| 4 | Diamond (the deep desert castle) | 160 | 3 | 320 |
| none | Bedrock | never | none | never |
| none | Chest, open chest, alembic, kitchen | never | none | never |
| none | Heartwood, sun seal (sky realm) | never | none | never |

Normal mining releases a carryable diamond cube, like obsidian. Its material ID survives the ordinary hand/save round trip. The worm's terrain cuts do not spawn pickups. [#346](https://github.com/yeagob/sotano/issues/346) and [#347](https://github.com/yeagob/sotano/issues/347) track future high-tier potion use; these recipes are not part of this update.

The door frames sit one tier above the walls, so the threshold of a room reads as tougher than its walls. The pedestal's concept is where a practice waits; the star stone's is a fixed point to steer by.

## Open questions

- **Cobweb and rune stone** are not built. They are in [not-built/blocks/NEW-MATERIALS.md](../../not-built/blocks/NEW-MATERIALS.md), with their open questions.
