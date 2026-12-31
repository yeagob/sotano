# Outer Void landmarks and their creatures

Up: [Outer Void](OUTER-VOID.md) · Technical contract: [Outer landmark code](../../../architecture/OUTER-LANDMARKS.md)

**Generation 52:** The four landmark plans and both encounters are selected together for new runs. Original generation-50/51 layouts, loot pools, worm behaviour and Koala gift stay intact on Continue, import and old versioned seed links.

**Generation 53 ([#678](https://github.com/yeagob/sotano/issues/678)):** the natural sea and inhabited port are west of the tree and the massif and summit temple are east. The port’s boat, wharf, furnished walkways, diving gate, cave and reefs follow the new shoreline; its air award, wave route and north/south encounter IDs do not change. The temple entrance still faces the tree. The 100-block summit and its ice cap follow the temple; the ice temple and desert keep their former aspects. The compass remains true, and the test bench displays directions for the active run. Existing v50–v52 worlds, seeds, profile, photographs and achievements remain readable without moving any old coordinates.

**Generation 54 ([#699](https://github.com/yeagob/sotano/issues/699)):** the three castles each have a working kitchen and laboratory. In the diamond keep they are in upper side galleries, in the Ice Temple in two south chambers, and in the mountain temple in stepped side rooms below the summit. The harbour's potter and boatwright houses take the cookfire and laboratory respectively, leaving the central aisles and existing chests. They are the same equipment as underground: meals and recipes, one shared bulb for both lab faces, and three uses per station per run. Existing saved layouts (G50–53) are not rewritten; new stations appear in G54 only.

| Change | Player experience and acceptance |
|---|---|
| [#661 — Desert castle and worm](https://github.com/yeagob/sotano/issues/661) | Explore a walled diamond castle in the southern sands; breach the portcullis with the worm or by mining. Find locked treasure in and around its towers. The worm's moving mouth cuts, sounds and sheds fragments; falling sand settles as real voxels and can bury the player, but neither deletes the authored treasure nor removes its support directly. |
| [#662 — Ice temple](https://github.com/yeagob/sotano/issues/662) | A northern, doorless labyrinth connected by walkable corridors. The detours lead to chests with visible keyholes and a fixed altar for Thought Stopping. It freezes the projection hit by an intention for two seconds and is not an aura. This is the only source in v52; the Koala still gives Guarding the Centre. No key is spent through a wall. |
| [#663 — Mountain temple](https://github.com/yeagob/sotano/issues/663) | The existing summit remains the route up. The rebuilt temple opens to the sky; chambers, connecting paths and locked chests reward exploration. The summit altar is the only v52 source of Faith. |
| [#665 — Coast, port and sea creature](https://github.com/yeagob/sotano/issues/665) | The port is a village reached from the coast, not a row of separate props. Houses shelter locked chests. The sea creature is an underwater threat of the port habitat, not an enemy in houses, shallow water, or legacy seas. Wu Wei (the original Freediving pickup) is a unique practice at the end of the flood cave beside the boardwalk. The Wave Gate or the west anchor relief and the underwater marks lead to it. On the west side a giant shark patrols the open water and warns before charging one line, independent of both shallow rays. In generations 52–55, a first dive fits normal breath; the pickup fills the new 32-second reserve and improves swimming, sight and fighting underwater. |
| [#666 — Ice guardians](https://github.com/yeagob/sotano/issues/666) | Five to ten seeded giants actively defend both approaches outside the ice temple in fresh runs; older saved rosters stay intact. Draw a guard aside or damage its physical supports to get past. A floor warning locks before an ice-eye sweep; move off its line, or use cover. Their body damage persists on Continue, and the maze interior remains separate from the fight. |

Every chest uses the existing 1–3-key costs, keyhole count, discount interactions and loot presentation. Opening takes place when the player approaches the chest in sight; it cannot happen through a wall. A chest that dispensed its contents will not replenish upon reload, leaving the area, or returning to it. Opening chests and world generation do not change the player's global achievement or photo record. Discovering any of the three named landmark practices from its original pickup earns its dedicated achievement.

Before the new world mode ships: test every route in the real game, open chests at different prices, leave/return and Continue with one opened and one unopened, and verify legacy worlds still look and play as before. Each feature keeps its own changelog entry in the final activation PR.

**Landward approach (#718, Generation 56).** The five-block timber approach starts at the natural shore sampled on the inland side of the village. It rises onto the existing house deck. A small tethered tender sits beside its bollard: decoration rather than a vehicle. The seaward sailboat, Wave Gate, homes and chest anchors are unchanged. At sea the low western sun meets the waterline, with a warm band of afterglow above the harbour. Older saved layouts keep their original approach and sun. Westbound outdoors, the sun first fades in near the zenith 360 blocks from the tree’s axis, then descends from 430 blocks and reaches the waterline 76 blocks before the village.

### Finding distant landmarks (#828)

The exterior stays unmarked until you are within 500 horizontal blocks of a landmark's authored entrance. In that last stretch the real seeded silhouette can emerge through the haze above intervening ground. If a grove or ridge hides it, or it is too far to one side to read, a few low amber glimmers lead from the cardinal approach toward the actual path. These disappear as you approach the existing entrance; there is no HUD arrow, compass override or permanent horizon beacon. The G52 east shore and west mountain stay on their original sides on Continue. No landmarks, terrain, collisions, seeds or saves move.

### Residents (#1283, proposed)

Eight of the ten Presences have their home in these four places, two in each; the Gardener lives in the giant tree and the Wanderer on the road between. See [The homes of the Presences](../presences/HOMES.md) (proposed).

### Sea life and Wu Wei

New harbours (G56+) distribute rays between six paired reefs and giant sharks between five distinct nearshore/offshore patrol lanes. Proximity activates only nearby fish. Older world versions retain their original roster and all old reef home IDs. Wild fish use the same midpoint release/conversion bar as projections; Wu Wei befriends the entire sea. See [Exterior creatures](../encounters/EXTERIOR-CREATURES.md) for ecology and persistence.

**Mountain visibility (#1344).** The summit temple remains legible throughout the handoff from distant silhouette to the real streamed voxel castle. Ready native rows and columns own the picture; the distant shape never paints over them. The summit haze is shared locally, so the real structure does not disappear behind a fully fogged surface in the middle of the approach. This is presentation only: the terrain, blocks, paths, rewards, seeds and save format are unchanged.

### Decorated castles (#1439)

The four landmarks and the [giant tree](giant-tree/BARK.md#ivy-burls-and-growth) wear details that are only drawn. Generation, collisions, routes, saves and seeds do not change, so no way in or up can close.

| Place | What it wears |
|---|---|
| Diamond castle | broken cornices, corner stones, carved arches, rows of verdigris studs, frames round the dark glass, banners high on the walls, sand drifts, tin-coloured crystals and chips |
| Ice temple | snow on ledges and battlements, icicles, ice crystals, snow drifts, cornices |
| Mountain temple | ivy, moss and small flowers, snow on the open edges, slate banners, cornices, corner stones, fallen chips |
| Harbour | bunting under the eaves, ropes along the decks, nets on the posts, ivy on the walls |

- **Themes** are data in `src/content/landmark-trims.ts`: which materials each detail sits on, how often, and its three palette tones.
- **Placement** reads the world position, the run's blocks and one neighbour in each direction, so a chunk always looks the same and needs nothing saved. `src/world/trim-zones.ts` gives the boxes. The homes of the Presences are left bare.
- **Cost**: the details are part of each chunk's own mesh and texture, so they add no draw call. Past 56 blocks only the blocks are drawn. From the same 22 spots (seed 4EAAAZGP), before and after: the heaviest view goes from 568,000 to 675,000 triangles on a computer and from 592,000 to 691,000 at phone size, and the lighter halls and walls, all below 485,000 now, gain between half as many and three times as many. Not measured on a real phone.
- **Rules**: nothing glows, blinks or looks like a key, a door or a step; banners start 22 blocks up in the desert so that none reads as a door.

### Castle interiors (#1444)

The chambers inside the four landmarks are furnished, also only as drawing. Each chamber of the plan draws one character from four, always the same for a seed's castle, so neighbouring chambers differ.

| Place | Characters of its chambers |
|---|---|
| Diamond castle | scroll room, armoury, sun shrine with a floor mosaic, store of amphorae; hanging censers |
| Ice temple | ice organ, frozen library, frost shrine, hall of mirrors |
| Mountain temple | scriptorium, stone-circle chapel, herb room, chamber of small flags; the oculus stays bare |
| Harbour houses | each house shows its trade: nets and oars, tools, crockery, seed jars, with drying fish, garlic or leaves under the ridge |

- **Wall pieces** hang from about one block up, reach out a third of a block at most, and appear only on the walls of a chamber, never on furniture or steps. Floors carry flat rugs, mats and mosaics. Corners may hold pots, candles that are not lit, crates or crystals.
- **Nothing has collision.** Every passage, chest, altar and station stays as it was, and the homes of the Presences stay bare.
- **Cost**: no more draw calls. The pieces are drawn within 26 blocks only. In 12 chambers (seed 4EAAAZGP) the views gain between 1 and 39 % more triangles, and none passes 570,000.

Pieces and chambers are data in `src/content/hall-pieces.ts`; `hallOf` in `src/world/trim-zones.ts` gives each hall its grid.

Code: `src/content/landmark-trims.ts`, `src/world/trims.ts`, `src/world/trim-zones.ts`, `src/content/tile-variants.ts`, `src/render/tile-variants.ts`, `src/render/chunks.ts`.
