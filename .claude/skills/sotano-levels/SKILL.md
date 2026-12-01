---
name: sotano-levels
description: How to add or change The Roots floors, levels and room layouts - room templates (src/content/rooms.ts), floor plans and generators (src/world/floor.ts, floorplan.ts), height (vaults, domes, layers, terraces, pits), element rooms (water, lava, fire) and the world's vertical structure (the thirteen floors, Tree-of-Life floors, random floors, the giant tree above). Use it EVERY time a room, a floor type, a floor's depth or theme, or the world's vertical layout changes. Also use sotano-art (anything visible), sotano-feature (quality bar), sotano-docs and sotano-lore (meaning of places).
---

# The Roots levels skill

A level is a **place with a meaning and a verb**. Read [docs/design/built/levels/README.md](../../../docs/design/built/levels/README.md) (the world's shape, floor types, the room bar) and [docs/architecture/ROOMS.md](../../../docs/architecture/ROOMS.md) (the template format and the generator) before you start. Elements: [docs/architecture/ELEMENTS.md](../../../docs/architecture/ELEMENTS.md) §9–§10.

## 1. Know where you are in the world

Every room belongs to a floor, and every floor has a **depth, a type and a theme**. Answer these before drawing a single row:

| Question | Where the answer lives |
|---|---|
| Which floor(s) can this room appear on, and what does that depth mean (which layer of the unconscious, which emanation, which part of the tree)? | LEVELS.md §1, [COSMOLOGY](../../../docs/lore/COSMOLOGY.md), `sotano-lore` |
| What type of floor is it: Tree-of-Life (emanation rooms + paths), random (Isaac plan), trunk (vertical), branches (3D), leaves (star map)? | LEVELS.md §2 |
| What does the floor's rock and element theme say (F1 earth, F2 water, F3 air, F4 fire in the art ledger)? | [DECISIONS.md](../../../docs/art/DECISIONS.md) §9 |
| Which room type (start, normal, treasure, vault, boss) and what must it hold (P, T, H, K)? | ROOMS.md §3 |

Deeper floors get **bigger, more themed, more complex** rooms (owner rule): more height, more layers, more element interplay, larger footprints when multi-cell rooms land. Never put a floor-9 idea on floor 0.

## 2. Think like the masters (from sotano-feature)

Write one line each before you build:
- **Isaac:** what does the room say in one glance, with no text? Where is the risk and the reward? How does it change the fight with each projection?
- **Minecraft:** is it built from the world's grammar (whole blocks, tiers, gravity, fluids that flow by rule)? Can the player reshape it with blocks?
- **Noita:** what happens when an element meets another, a crate, a bomb, a projection? Which chain can the player discover (flood the lava, kick crates into the fire, lure Panic into water)?

## 3. The vertical rules (never break these)

Floors are stacked **16 blocks apart** in one world. A room must never touch the floor above or below, nor the surface:

- Interior height `height` ≤ **8** (`MAX_ROOM_H`); the ceiling's two brick layers sit on top of it.
- Pools and dips dig at most **2** blocks into the floor (`MAX_PIT`); deep pools get a brick lining.
- That leaves **3 rock layers** between bands. `tests/levels.test.ts` carves every element template across every band pair and fails if any of that rock is air. If you change `BAND`, `MAX_ROOM_H`, `MAX_PIT` or add floors, that test must still pass, and the shaft between floors (boss `H` → start `P`) must stay clear.
- Vaults and domes (`ceiling`) only shape height above 5; they never add more than `height` allows.
- Layers sit at `y` 1…`height − 3` (two blocks of headroom over anything you can stand on).

## 4. The room rules (the validator enforces them; know why)

| Rule | Why |
|---|---|
| Three tiles in front of every door stay walkable, on the floor and in every layer under door height (3) | Any room may get a door on any side |
| Normal rooms keep the centre tile (6,3) open up to door height | Projections materialise there, visibly (owner rule) |
| The pedestal is reachable and nothing hangs within 3 blocks above it | The practice floats over it |
| The 2×2 shaft at `H`/`P` is clear in every flip and every layer | The way down opens there and lands there |
| No water next to lava, no flame next to something that burns (`c`, `C`, `?`) | Nothing reacts the moment the room is carved: the player starts the chain |
| Layer blocks stand on a block or span between blocks; a flame on a layer needs a terrace exactly that high under it (a brazier on a pillar) | No floating single blocks; flames need fuel |
| Elements never sit on door approaches, the centre or the shaft | Doors, spawns and the way down are never hazards |

Run `npm test`: `validateTemplate` lists every broken rule with the tile.

## 4b. Open corners (owner, 2026-11-19, issue #115)

Projections rise on any open floor tile away from the doors and the player: in a 13 × 7 room, that is mostly the corners. `spawnPockets` (`tests/layouts.test.ts`) holds every normal, path, challenge and boss template below the Roots to three rules ([LAYOUT-RULES](../../../docs/design/built/levels/rooms/LAYOUT-RULES.md)):

| Rule | What it means when you draw |
|---|---|
| **No notch** | No open tile closed on three sides with a block among them. A block one tile off a corner, a block in a one-wide strip, a ring of blocks round a tile: all notches. Walls alone (a corridor's end) are fine |
| **Clear corners** | The 3 × 2 tiles at each corner of the space hold no loose block (`r R c C d i o`) and no decor slot (`? ~ !`). Fill a corner whole (terraces, water, lava, a pit, a dip) or leave it open. Building material goes on the ledges by the doors, on the cross, or in front of a plug, never in a corner |
| **Corners in sight** | Nothing two blocks high (`R C # X 2–4`) in the triangle between the centre and a corner it can walk to and back. Tall things go on the row through the centre or flush against the north and south walls beside the doors |

Before you add a room: draw it, run the audit (`spawnPockets(t)` lists every broken tile), then weigh it (building rooms 3, open arenas 1) so each floor keeps half its fighting rooms needing building (`tests/world.test.ts` by weight, `tests/levels.test.ts` as carved). Simple arenas belong on the first five or six floors. New layouts go in `src/content/room-layouts.ts`. Changing any template changes every seed's floors: bump `GEN_VERSION`, re-record `tests/roots-easy.test.ts`'s world and floors 1–9 hashes, and the golden seed's version.

## 5. The characters

Ground grid (13 × 7, first row north): `.` floor · `P` `T` `K` `H` markers · `r R` stone 1/2 · `c C` crate 1/2 · `o` obsidian · `d` dirt · `i` ore · `b` brick · `1`–`4` brick terraces · `#` brick to the ceiling · `X` obsidian to two under the ceiling · `?` `~` `!` decor slots · `w W` water 1/2 deep · `l L` lava 1/2 deep · `f` eternal flame · `_` a 1-deep dip · `=` a 2-deep pit · `D` `E` a door-shaped dirt plug (3 wide, 3 high) set in a `#` / `X` wall · ` ` (space) not room: the rock stays.
Layers: `.` `r` `c` `o` `d` `i` `b` `f`.
Fields: `height`, `ceiling` (`flat`, `vault-x`, `vault-z`, `dome`, `pointed-x`, `pointed-z`, `cross`, `stepped`, `cave`), `layers: [{ y, rows }]`, `floors: [first, last]`, `size` (1–2 cells each way: [2, 1] = 28 × 7, [1, 2] = 13 × 16, [2, 2] = 28 × 16) and `home` (the cell that is the room on the map: its doors, centre, `P`, `H`), `weight`, `mirror` (big templates may mirror; vaults keep to one cell). Types: `start`, `normal`, `treasure`, `vault`, `boss`, `path` (the Tree's corridors).

## 5b. Building is the key (owner, 2026-10-27)

At least half of the fighting rooms on every floor must **need building** (`needsBuilding`, tested by weight per floor): isolated parts, trenches too wide to jump (three tiles or more), walls too tall to climb (two blocks or more, `X`), lava rivers to bridge. From floor 0 (where the lessons teach it step by step) to the bottom, puzzles get more original and follow the floor's theme. Know the grid: the north and south doors sit in columns 5–7, the east and west doors in rows 2–4; cut between them (trenches between columns, walls between rows) and leave the centre joined to at least one door. Every building room carries its own soft blocks. Ask: what is the clever build here (a bridge, a stair, a dam of blocks against lava, breaking the obsidian so water makes the bridge, luring Panic to a wall)?

## 6. Elements as protagonists

- **Every element is a verb**: water is waded, swum, used to quench lava and calm Panic; lava burns, consumes cubes, is bridged or quenched into obsidian; fire burns crates (and their loot, never), dies when its block breaks or when water touches it.
- **Read the room through each projection** (`EnemyDef.elements`): who avoids, who crosses slowly, who reacts on entering, and later who **dwells** (Overwhelm in water, Burnout in fire). A good element room changes how each fight plays.
- **Contain fluids on purpose**: template sources are stable until the player breaks a wall; then flows are bounded (water 7, lava 3, falling columns keep their level). A wall between water and lava is an invitation.
- **Light**: lava and fire glow and warm the blocks next to them; water never glows. Warm light that isn't the player's hurts (art pillar 2).

## 7. Make it

1. Pick the floor(s), type and theme; write the room's idea and its verb in one line each (LEVELS.md §4 table).
2. Draw the ground rows, then layers; add `height`/`ceiling`.
3. `npm test` until the validator is quiet. Add a line to `tests/levels.test.ts` if the room introduces a new kind of feature.
4. Play it: `S.game.newRun(seed)` until a floor holds it (`S.game.floors.get(k).rooms.map(r => r.template)`), teleport with `S.game.player.spawnAt(...)`, check fights with each projection, break walls, flood things.
5. Art gate (`sotano-art`): captures of the room in colour and greyscale; any new block, texture or particle passes the ledger.
6. Document it (`sotano-docs`): LEVELS.md §4 table, ROOMS.md if the format changed. If the room has player-facing text, `sotano-i18n`.

## 8. Floors and generators (when the structure changes)

New floor types (Tree-of-Life plans, multi-cell rooms, the trunk, branches and leaves) are key architecture: run the three-party review (`sotano-docs` §4) first. Keep the RNG rules: structure is decided at run start from seed paths (RNG.md), never from player state; a new random decision gets its own fork, drawn after existing ones, and bumps `GEN_VERSION`.

## 9. Feedback log (append, newest last)

- **2026-10-26, owner:** rooms where fluids and textures are the protagonists; fire, water and lava rooms; bigger rooms, open areas, vaulted ceilings, several levels; never touch the floor above or below. → §3–§6.
- **2026-10-27, owner:** breaking a flame's block puts it out; spreading lava must slope like a ramp, not step with a gap. → elements rules in §6, sloped fluid meshing.
- **2026-10-27, owner:** thirteen floors: 0–5 Tree-of-Life maps with ten emanations, ever bigger, themed and complex; 5–9 random; a giant tree of thousands of cubes above with trunk (vertical map), branches (3D map) and leaves (star map with teleport doors and cosmos views); down into the layers of the unconscious to the bottom of Dante's inferno and then silence; up to heaven. → LEVELS.md §1–§2 (open questions there).
- **2026-10-27, owner (decisions):** floor 5 is the last Tree floor and ends in a great pit; floors 1–9 are Dante's circles in order (9 frozen); floor 0 is the earth and roots with non-aggressive creatures; no house on the surface, you climb from the roots however you can; silence connects cyclically with heaven; the run's end is still open. → LEVELS.md §1.
- **2026-10-27, owner:** rooms behind locked doors are wrapped in obsidian (hard, breakable); chests (unbreakable blocks, free or costing 1–3 keys) stand in many normal rooms and shut away most treasure/vault practices. → `freeSpots` and `hardenShell` in `src/world/floor.ts`; never put a chest in a door approach, the centre, or beside `P T K H`; extra keys lie on the same tiles. GEN_VERSION 5.
- **2026-10-27, owner:** floor 0 is the friendly tutorial: everything pretty, every door open, lessons through its rooms, practices of quality 1–3 only. → `tutorial` levels, lessons per template.
- **2026-10-27, owner:** go ahead with the Tree, and redesign most levels: at least half must need building with blocks (isolated parts, great pits, walls you pass only by breaking and placing), from floor 0, with ever more original themed puzzles. → §5b, L2 (Tree floors, paths, roots tutorial, circle rooms), the walk check and its test.
- **2026-10-27, owner:** the tutorial is written on the walls (tablets), never an overlay; challenge rooms (three waves per visit, repeatable, harder each time) on any hostile floor; doors open when there are no projections and on clearing; bombs destroy doors. → `src/render/tablets.ts`, `RoomType 'challenge'`, ROOMS.md §2.
- **2026-10-27, owner:** continue without asking; trust the engineer's judgement. → L3 built: the 2×1 great pit on floor 5, footprints on floors 6–9, checks per carved room.
- **2026-10-27, owner:** continue with L4, L5 and L6. → circles named on the HUD, ice on the ninth, silence and heaven looping, the giant tree (trunk, branches, leaves, stars with pads), Wonder in the roots. Creatures of the place live in `content/creatures` (not projections, faction `neutral`).
- **2026-10-27, owner:** a wall that seals a whole room must show where a door would be, with a door-shaped plug of the softest material (dirt); some walls hide a door on their far side. → `D` / `E` in `rooms.ts` (`CELL_PLUG`), set in every full `#` / `X` wall.
- **2026-10-27, owner:** the tree at least three times bigger, built as stories you climb: each story a hall the size of a whole floor, a spiral stair from each story into the next, the foot spreading over the whole surface, no projections yet; only the current level and its neighbours loaded, kept simple (only the tree and the meshes) so nothing else breaks. → `world/tree.ts` (`GiantTree`, `TREE_STORIES`), `Game.stream`, architecture LEVELS.md §12.
- **2026-10-27, owner:** the layouts were boring and repetitive; bigger rooms that keep their place on the map (the map only shows how many rooms and how they join), vaults of different shapes, platforming, deeper holes, and floors that look built from different things. → L7: rooms spread into empty cells they are allotted (`allotSpace`), any outline with ` `, five new ceilings, plateaus of `3` over `=` (holes five deep inside the band), `LevelDef.palette` per floor; eleven new rooms, most of them on floors 1–5. Lesson: the map is a graph and the space is not; never let a room's size reach the map.
- **2026-10-28, owner:** the first level is a fixed tutorial, the same every run: three open doors from the start (a treasure room that explains the practices, the way down, and a ring of lessons that comes back to the treasure room), with a key and a bomb sometimes lying loose, by chance. Lesson: a fixed plan is a character grid (`TUTORIAL_LAYOUT`) plus one template per letter, and each lesson's door sides must match its template (a dig wall stands between you and the door it hides: `flipZ`); parity matters on a grid, a ring has an even number of rooms. → `tutorialPlan`, `TUTORIAL_CELLS`, LEVELS §2.3b.
- **2026-10-28, owner:** the way down from floors 5–8 asks one to four practices, and the roots always lay a key and a bomb as random rewards (not by chance). Lesson: an economy number changes in one table (`tollOf`), and a guaranteed reward is a loot draw with no chance roll; the test pins it. → LEVELS §2.3b–c, GEN_VERSION 14.
- **2026-11-03, owner:** from the fifth floor, digging down through the rock should get riskier: lava in the rock between floors, at random, never on the way down, growing with depth, and the great toll at the end. → `LevelDef.lava` (floors 5–8: a sheet of patches and pockets), `carveLavaBelow` in `src/world/floor.ts`, LAVA-BELOW.md, GEN_VERSION 25. Lesson: lava in rock is an air cell with a lava source, so every lava cell must have rock or lava on all six sides and stay two blocks off the hole; the bedrock edge is never replaced, and a neighbour outside the world reads as air (`w.get`), which a sealing test must not trust.
- **2026-11-12, owner: the Roots have two layouts.** While the current page is 1 the rooms hold their exercises; from page 2 on every run is carved in the easy layout: the same eleven rooms, the same plan and doors, six rooms with their work already done and no block to place or break. → a fixed plan may have more than one layout, chosen by a carve option (`easyRoots`) that the game reads from the save at run start, never during the run. A seed code alone no longer fixes floor 0; it needs the mastery level and the layout too.
- **Build lesson (2026-11-13): a room's identity is its plan cell, never its template id.** Easy templates swap the template of a cell; the book, the keeper and the renderer name a room by `rootsRoomKey(gx, gz)`, which is the teaching template id of its cell in both layouts.
- **Build lesson (2026-11-13): "no building needed" must be proved by walking, not by a flood.** A one-way flood joins a pit to the part above it even when the pit has no way out. The easy templates are tested by a reachability from every tile to every door, and by the walker that crosses the easy Roots on foot.
- **2026-11-19, owner (#149, D14): the Leaves are a room.** The owner refused "the Leaves are not a room". → `LEAVES_ROOM` (`src/content/crown.ts`), carved by the tree in its canopy beside the last stair (`leavesRoomAt`, `src/world/tree.ts`), with `CROWN_PLACE` (`src/world/crown.ts`) as the one constant for the top of the tree. Lesson: a room outside a floor still speaks the floors' grammar (one template, one validator) and keeps a band: for a tree story, the story's rows, the shell over its slab and three clear rows under the story above. A room placed by the tree's shape draws no randomness and is known before it grows, but it changes the generated world for the same seed, so it still bumps `GEN_VERSION` (36): any change to what a seed builds bumps it, random or not (review of #245).
- **2026-11-19, owner (#228, D13): the presences' materials are blocks.** → a living root and cave moss in the rock of every floor, and an ore per zone (`ZONES`, `oreOf` in `src/content/levels.ts`; `fillRock`, `zoned` in `src/world/floor.ts`). Lesson: a new block in the rock comes from the rock's existing hash at its own grain, and a zone's ore replaces `MAT.ore` wherever a room places one, so no room, band or draw changes; the world's blocks still differ for the same seed, so it bumps `GEN_VERSION` (37).
- **2026-11-19, owner (issue #115): redesign the layouts; cubes in the corners hide projections that spawn there and make moving awkward; the newer layouts are better; add many more, varied and fun.** → §4b: three open-corner rules (`spawnPockets`, `tests/layouts.test.ts`), 48 templates fixed, 62 added (`src/content/room-layouts.ts`), the fighting layouts of every band doubled (the target is the engineer's proposal; the owner sets it), GEN_VERSION 38. Lesson: where projections spawn decides where the room must be clear; read the spawn rule (`pickSpawnCell`) before drawing, and treat a corner as either open floor or one whole feature.
- **2026-11-25, owner (#317, #328, the seven branches): the trunk stairs get big gaps you rebuild, one per trunk story; the tree's interior route and goals are built on the same stories; exactly seven branches, longer, wider and thicker, each to its ball, with obstacles that vary.** → `STAIR_GAPS` (steps 13 on, five to eight steps, one block laid per step), `BRANCH_COUNT`, `BRANCH_COURSE` (`src/world/tree.ts`), `tests/tree-climb.test.ts`, TRUNK.md, BRANCHES.md, not-built TREE-CORE.md. Lessons: (1) prove "no jump passes" with a generous jumper (any stand within 3.5 across and one up, anything lower), so the test cannot be fooled by a ledge the real walker misses; place the gap above the highest thing a story lets you stand on. (2) A variation the owner will test is a named set behind one switch, with a default that shows them all in one run. (3) In a world wider than deep, long limbs must bend toward the long axis, and decide the side by their place in the ring, not by where a stair nudged them, or two limbs merge.
- **2026-11-26, owner (#328, #317, #329): the core is the whole trunk climb, a broken parkour stair (jumps, digging, placing, one waterfall swum up); six main branches replace the seven limbs, each a platform course with its own mechanic and a mobility practice in its ball.** → `STAIR_WORKS`, `LEAP`, `PLUG`, the waterfall (`src/world/tree.ts`), `branchPlans` (`src/world/branches.ts`), `CourseRunner` (`src/world/course.ts`), `tests/helpers/parkour.ts`, `tests/tree-climb.test.ts`. Lessons: (1) a hole cut from a spiral stair by angle is rasterised into whole cells, so the real gap on the walking line can be a block longer than the angle says: prove every jump with the real Player, never with the formula. (2) A course that moves is pure data plus a runner that writes whole blocks from the game's clock, carries a body that stands on it and never puts a block inside a body; the same runner then drives the headless test. (3) Fixed layouts for anything the owner may find frustrating; the seed may only decorate, out of jump reach. (4) A fall must land somewhere that leads back to the start (the limb under each course), or the only punishment is no longer the fall.
- **2026-11-26, owner (the Shadow's room): much bigger, the boss much farther, cover of many materials all over.** → `mirror-hall` (2×2, 28 × 16 × 8, floor 9 only), `bossBlock` in floor 9's plan and `allotSpace`, `bossStart: 'far'`, `tests/shadow-arena.test.ts`. Lessons: (1) a room bigger than two cells needs the plan to keep the space free, not only the allotment: require it where the boss is chosen (`blockBeside`) and claim it before anyone else; (2) every top a player can stand on needs a one-block step beside it, or the route test finds a stranded tile (a lone `C` or `R` is a pocket); (3) keep tall cover off the lines from each door to the far start and off each corner's wedge, and check it with a small grid script before running the validator.
- **2026-12-01, owner (#457, the root pyramid): the underground grows wider with each floor going down; only the random floors 6 to 9 grow, round a start hub whose branches end at the important places, the boss far from the start.** → `LevelDef.plan.size`, `src/world/grid.ts`, `tryHub` (`src/world/floorplan.ts`), `FloorPlan.ox`/`oz`, `tests/pyramid.test.ts`, PYRAMID.md, GEN_VERSION 46. Lessons: (1) a floor's place in the world is data on its plan (`ox`, `oz`), never a constant the converters assume; pass the plan to `roomOrigin` and `cellOf`. (2) Odd squares share a centre cell, so nested footprints stay centred and the world's centre stays the tree's axis. (3) Growing the array moves world coordinates: anything above ground that hashes or clamps on them must use coordinates relative to its own ground (`GROUND`), or it changes for the same seed. (4) A hub needs its branches to grow: reseed the smallest branch that can still grow, and keep the boss off the edge so the floor below has room for its own hub. (5) Straight, root-like branches look better from above but make more two-door corridor rooms with opposite doors, which break the half-building rule on floor 6; a plan's shape changes which door pairs its rooms get, so run `tests/levels.test.ts` after any change to growth.
