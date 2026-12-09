# The summit labyrinth (#663)

Up: [level proposals](README.md) · Current landmark: [Outer Void](../../built/levels/OUTER-VOID.md)

**Status:** geometry and treasure placement implemented as an opt-in generator; production selection,
opening/collecting treasure and restoring opened exterior chests belong to the shared outdoor
landmark integration. No change to existing runs is implied by this module.

## What it feels like to climb

The old brass-and-star-stone shrine is still the highest point you seek, but you now walk
*through* the mountain to reach it. At a distance the stepped stone roofs sit on the summit;
nearby, the eastern gate faces the tree. Four open gateways meet the mountain's natural slope
without a key, a dug tunnel or a special movement practice. From inside, walking uphill always
points towards the centre and downhill towards the mountain.

The summit has **49 galleries** in a seven-by-seven plan, **57 × 57 blocks** excluding approaches
(versus the former 19 × 19 shrine), climbing fifteen blocks to the altar. The four exterior corner
towers and projecting gate crowns break up the silhouette. Small corbelled posts, stepped flagstone caps, quiet ashlar frames, paired high lancets and brass keystones accent the existing outline without moving any entrance.
Passages have at least three blocks of width at gallery thresholds; climbing steps rise by at
most one block. Roofs alternate between open courts and pierced stone ceilings: the open sky
and the outline of the central crown are signposts, not painted HUD arrows. In the heart there
is a roofless oculus ringed by four ashlar pillars and an altar of star stone, at the old exact
world coordinate. A summit arrival from above lands in the oculus rather than on a roof.

![In-game view from the east: the summit rises in stone terraces above the gateway.](mountain-temple-663.jpg)

Review capture: Chromium, seed `J9E8 XFGB`, isolated `0.4.3-dev` preview with the new sampler selected before entering the mountain. The normal streamed game renderer, with interface and hands hidden. This is not a production screenshot.

## Mountain materials and loot

Cut ashlar frames the gateways as well as the walls, with local grey stone at the base and
flagstone on the walking line. Compacted earth already present in the mountain mixes into a few low
foundation pockets away from the routes. An occasional timber lintel marks an inner passage;
brass stays on the towers, entry and shrine.

At higher galleries small clusters of summit ice suggest frost on the sheltered underside of a
skylight. The ice replaces existing ceiling masonry, not air, a walking surface, a new water source
or a freezing rule. These accents use existing block materials and the existing atlas.

![In-game view under a mountain temple skylight: a few blue ice blocks on the stone ceiling.](mountain-temple-frost-663.jpg)

| Gallery | Locked chests | Price per chest |
|---|---:|---:|
| Outer gate lodges | 4 | 1 key |
| Middle galleries | 4 | 2 keys |
| Inner treasury galleries | 4 | 3 keys |

All twelve rewards are optional. Treasure stands off the walking line on a supported, dry floor.
Dropping in with no keys never traps the player or hides the summit behind a purchase. The
existing achievement/progression rule is not replaced with a chest requirement.

## The summit offering

**Self-Efficacy** is the fixed practice here for new-format worlds. The route and climb are the
task, not the lock: a limestone pedestal two blocks west of the historic altar presents the
practice without keys or combat. The altar stays centred and its arrival column stays open to
the sky. On hit, the existing practice makes a projection flee for three seconds; its reach bonus
and immunity interval are unchanged. The shared integration owns its one-time collection and
removal from random pools for the new layout. Legacy runs retain the old pool and temple.

## Generation, persistence and acceptance

- One spanning tree plus four cross-passages connects all 49 galleries. Passages vary with the
  existing seeded summit position without advancing any run RNG stream; the same summit produces
  the same stone after streaming or loading. Treasure IDs are stable gallery coordinates.
- The footprint and ten-block stair aprons are bounded; outside the bounds the terrain is untouched.
  Coordinates are sampled, not materialised in a world-sized array. Store the small gallery-link
  table once per landmark; the usual terrain chunk cache still owns the blocks.
- Use only for runs whose recorded outdoor generation supports the new layout. Historical terrain
  must reconstruct with the original 19 × 19 summit and the original saved edits. This generator
  does not alter the save version or write an achievement.
- [Voxel tests](../../../../tests/mountain-temple.test.ts) traverse six seeded terrain builds with a
  two-block body and all chests treated as solid. They reach every gallery, each chest's interaction
  side, the pedestal's two clear cells, the unchanged altar and all four natural approaches without opening a lock. A separate test checks
  deterministic reconstruction and seed variation.
- Before marking fully built: integrate normal key spending, rewards and repeat visits; reload a
  partly looted new run and an unmodified old run; inspect the entrance, courts and silhouette on
  streamed terrain in the game. Mobile frame time is not inferred from node tests.
