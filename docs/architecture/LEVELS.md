# Levels: architecture of the thirteen floors

Status: **L1–L6 built (2026-10-27)**, first versions; see §9 for what is still open. Review: [../reviews/levels.md](../reviews/levels.md). Design and owner decisions: [design: LEVELS](../design/built/levels/README.md).

## 1. Goal

Turn the four-floor dungeon into the owner's world, in milestones that each ship on their own:

| Milestone | What | Depends on |
|---|---|---|
| **L1** | Thirteen-level frame: one data table of levels; ten underground floors (0–9) stacked in one world; the surface above floor 0; floor 0 peaceful (no projections), where the run starts; per-level rock, fog and element themes; templates tagged with the floors they belong to | — |
| **L2** | Tree-of-Life plans for floors 1–5: ten emanation rooms at the Tree's positions joined by the 22 paths as corridors; seeded variation (open, locked, hidden paths) | L1 |
| **L3** | Multi-cell rooms (2×1, 1×2, 2×2) and larger templates growing with depth; floor 5's great pit | L2 |
| **L4** | Random floors 6–9 as circles six to nine (themes; the ninth frozen: ice); silence below 9 and its loop to heaven | L1 |
| **L5** | The giant tree above the surface: trunk (vertical map), branches (3D map), leaves (star map, teleport doors, cosmos views) | L1 |
| **L6** | The roots' peaceful creatures (art gate) | L1 |

This review covers L1 in detail and the shape of L2–L5 only as far as L1 must leave room for them.

## 2. L1 in detail

### 2.1 One table of levels (`src/content/levels.ts`)

```ts
export interface LevelDef {
  floor: number;                 // the owner's number: 0 roots … 9 the frozen bottom (tree floors later: -1 trunk, -2 branches, -3 leaves)
  key: string;                   // 'roots', 'tree1' … 'circle9'
  kind: 'roots' | 'tree' | 'random' | 'trunk' | 'branches' | 'leaves';
  circle?: number;               // Dante's circle (1–9)
  rock: 'f1' | 'f2' | 'f3' | 'f4'; // which floor rock ramp and fog (art ledger §9) until each level gets its own
  peaceful?: boolean;            // no projections (floor 0)
  plan: { minRooms: number; maxRooms: number; size: number; bossBlock?: boolean };
  /** Rock mix in its band: the share of deepstone and obsidian, dirt pockets, ore. */
  strata: { deep: number; obsidian: number; pockets: number; ore: number };
}
```

Everything that today reads "floor k of 4" reads the table instead: plans, rock fill, fog, enemy budgets, decor and mood tables (`minFloor` keeps working with 0–9), the HUD label.

### 2.2 Vertical layout (`world/floor.ts`)

- Floors 0–9 stacked `BAND` = 16 apart, floor 9 at the bottom: `floorY(k) = BOTTOM + (LAST - k) × BAND`, `LAST` = 9. Under floor 9: a sealed band reserved for **silence** (L4), then bedrock. Above floor 0: dirt, the grass surface (`SURFACE_Y` = `floorY(0) + 15`) and the open sky (`SKY_LIMIT` 100, reserved for the tree in L5).
- `bandOf(y)`: the floor whose band contains `y` (0–9), or **−1** above floor 0's band (the surface and sky; the tree's levels will split it in L5). Everything that used `Math.max(1, bandOf(...))` uses `Math.max(0, …)`.
- World height ≈ 8 + 10 × 16 + 100 ≈ 270 (≈ 2.5 M voxels × 2 bytes ≈ 5 MB). The rock column is filled once per run, as today.
- Room ids `(floor + 1) × ROOM_ID_STRIDE + index` so they stay positive when tree floors (−1…−3) arrive.
- `MAX_ROOM_H` / `MAX_PIT` and the rock-between-bands test hold for every pair of the ten bands.
- Roots, moss and the zones' ores in the rock (`LevelDef.garden`, `LevelDef.ore`, `ZONES` in `content/levels.ts`; `fillRock` and `zoned` in `world/floor.ts`): a living root (strands two blocks tall) and cave moss take a share of the rock of every floor from the rock's existing hash at their own grain, and a floor's ore veins and every ore block its rooms place are the ore of its zone. No new draw, no room or band change; the blocks differ for the same seed, so GEN_VERSION 37. Design: [floors](../design/built/levels/floors/README.md#ores-by-zone).
- Lava in the rock between floors 5 to 9 (`LevelDef.lava`, `carveLavaBelow`): one row of patches five blocks under each floor and two rows of pockets, every cell sealed by rock or lava and two blocks clear of the hole. Its own fork `fork('floor', k, 'lava')` (GEN_VERSION 25); the design is in [LAVA-BELOW](../design/built/levels/floors/LAVA-BELOW.md).

### 2.3 Runs

- The run starts on **floor 0** (the roots), in its start room. Floor 0 has no projections (`peaceful`): its normal rooms are quiet; its last room (today's boss slot) is the way down: it opens its shaft into floor 1 as boss rooms do now.
- `carve(k)` stays one floor ahead; `activate(k)` unchanged; `maxDepth` counts from 0.
- Enemy budget `2 + floor` is capped (e.g. `min(2 + floor, 8)`) until L4 rebalances deep floors.
- `GEN_VERSION` → 4 (every seed's world changes).

### 2.3b Floor 0, the tutorial: a fixed level (owner, 2026-10-28)

- The roots always have the **same plan**: `TUTORIAL_LAYOUT` in `world/floorplan.ts` (a 7 × 7 grid), built by `tutorialPlan()`, which draws nothing. Three open doors leave the start `S`: the treasure room `T` (its pedestal offers a practice of tier 1–3), the way down `B` (a dead end, its pedestal offers a practice of tier 1–4, drawn at random from the treasure pool), and the first room. The eight rooms `a`–`h` form a ring that goes round and comes back to `T`, so you can walk the whole level or skip it straight to `B`.
- Each letter is a fixed template in `TUTORIAL_CELLS` (`content/rooms.ts`), with a flip only where the room's exercise needs one: the dig room's wall stands between you and its north door (`flipZ`). Doors are open everywhere and the floor has no chests.
- Rooms in ring order from the start: move (`S`), step (`a`), intent (`b`), polarity (`c`, `roots-mend`), pit (`d`), bridge (`e`), bomb (`f`), kick (`g`), water (`h`), practices (`T`), the way down (`B`). Each room's panels hang on its walls (the Roots' book, [book](../design/built/levels/floors/ROOTS.md); `src/content/book/`). The rooms are named by their teaching template id (`rootsRoomKey`), in both layouts: from page 2 six cells carve their easy template ([EASY-LAYOUT](../design/built/levels/roots/EASY-LAYOUT.md)).
- **The laboratory** (`LABORATORY_FLOORS` in `world/floor.ts`, floors 2, 4, 6 and 8): one alembic block (`MAT.alembic`) on a free tile of one normal room, its room is drawn from the floor's own `laboratory` fork before carving. If that room has no free tile, the alembic goes after carving to a free tile of any normal room, away from keys, bombs and the spawn. Its state lives in `Game.labs`, keyed by the block's world index (`game/alembic.ts`). It was added in GEN_VERSION 19, which changed the world of those four floors. From generation 61 (issue #853) floors 1 to 8 may also hold one extra alembic or kitchen, rolled last from `fork('floor', k, 'extra')` at a 20 % chance: see [laboratory](../design/built/laboratory/README.md#extra-stations).
- **The Roots by mastery** (GEN_VERSION 28, [REWARDS](../design/built/levels/roots/REWARDS.md) §2–§5): `carveFloor` takes a `mastery` option (default 0, passed by the game at run start; generation never reads the save) and floor 0 lays what `rootsRewards(mastery)` says on free tiles of its lesson rooms, never in the start, the treasure room or the way down: extra practice pedestals (`FloorResult.practices`, one room each, the block set, the practice drawn at run start), the altar (`FloorResult.altar`, the start room, from level 80), the second Sanctuary chest (a `meditation` chest in the way-down room, from level 100), free chests that need no key (`ChestSpec.draws`, one room each), loose keys (`FloorResult.keys`), bombs (`FloorResult.bombs`) and loose hearts with their kinds (`FloorResult.hearts`). At level 0 a single key or bomb lies, chosen by `floor/0/roots/oneof` (before GEN_VERSION 28 a key and a bomb always lay, `floor/0/loot`). Each kind draws from its own `floor/0/roots/*` fork ([RNG.md](RNG.md) §4).
- `pedestalSlots` reads the cell's `maxQuality`: 3 for `T`, 4 for `B`. Tutorial pedestals never sit in chests.

### 2.3c The way down: the toll (owner, 2026-10-28)

- `content/levels.ts`: `tollOf(floor)` returns `{ count, practices }`. Floors 0–4 cost `floor + 1` things, taken from the hand (blocks), keys, bombs and hearts. From floor 5 (`PRACTICE_TOLL_FROM`) the way down costs `floor − 4` practices (1 on floor 5 … 4 on floor 8). Floor 9, which opens into silence, is free, and so is the hole of any floor without a toll.
- **The gate**: the boss room's hole stays shut on a toll floor, cracked as before, except that on the central temple's seal only the boss-hole mark is hidden (`HoleMarks` in `src/render/debris-view.ts`, kept per world in `holeMarksOf` in `src/game/game.ts`): its drawing marks the descent, and the player's own cracks on the seal show (#1000). When its timer runs out and the player stands over it, `Hud.openToll(game, k)` opens the toll window, once per approach (`BossState.asked`; stepping off and on asks again).
- **The window** (`#toll` in `index.html`, `game/hud.ts`): tiles for each hand block, key, bomb, heart (`ceil(hp / 8)`) and, from floor 5, each practice. The tile ids are `hand:i`, `key:i`, `bomb:i`, `heart:i`, `item:i`. You pick exactly `count`; **Go down** stays off until you do; **Stay** closes it. It runs in context `toll` (`input/bindings.ts`), where confirm, navigate and back are live, and it pauses the simulation.
- **Payment** (`Game.payToll(k, ids)`): it refuses anything that is not exactly the toll (wrong count, duplicate, out of range, a kind the toll does not take). Then it removes the blocks from the hand (by index), the keys and bombs (by count), the practices (`Inventory.lose`), and damages the player for each heart (8 points, one `toll` damage through `damageActor`, so items see it; a death shows "the price of the way down"). If the player survives, `openHole` opens the shaft and they fall.
- **Input**: mouse and touch activate a tile by click; keyboard and pad confirm the selection. A click on an unlocked pointer while `engaged` no longer relocks it (`Input` `mousedown`), so the window keeps its cursor.
- The console shortcut `nextFloor()` still opens the hole without a toll (a development tool).

### 2.4 Where rooms may appear

`RoomTemplate.floors?: [min, max]` limits a template to a range of floors (default: all underground floors). Element rooms: water from floor 1, lava from floor 3, the cistern and caldera deeper. Floor 0 gets its own small set (roots, soil, quiet hollows).

### 2.5 Rock and fog by depth

Rock bands follow `strata` (dirt and roots near the top, stone, deepstone, obsidian at the bottom). Fog and rock ramps reuse the four art ramps (F1 earth for 0–2, F2 water 3–4, F3 air 5–6, F4 fire 7–9) **as a placeholder**: the art ledger maps four floors to four elements; ten floors need an art ruling (sotano-art), flagged for the owner.

## 3. Risks we know of

- Tests and helpers assume 4 floors (`FLOORS`, `floorY(1)`, room id 1xx). They move to the table.
- Meshing at run start: `markAllDirty` doubles the chunk count; the restart fade waits for meshes (`RESTART_HOLD_MAX` 2 s).
- Seeds: every existing seed code changes (GEN_VERSION 4).
- Depth semantics for items: `floorEnter.depth` and anything that reads depth now starts at 0.

## 4. L1 as built (after the review)

- `src/content/levels.ts`: `LEVELS` (floors 0–9), `level(floor)`, `FIRST_FLOOR`, `LAST_FLOOR`; per level `kind`, `circle`, `rock`, `fog`, `tutorial`, `maxQuality`, `vaults` (floors 6–9 keep none: the third dead end stays a quiet room), `plan`, `strata`.
- `world/floor.ts`: `floorY(k)` from `LAST_FLOOR`; `bandOf` → 0–9 or `SURFACE` (−1); `depthOf` (the surface is depth 0); `levelIndex(floor) = floor + 4` and `roomGid` for room, door and pedestal ids (positive even for tree floors −3…−1); `planDungeon` indexes plans and themes by floor; `pedestalSlots` carries `maxQuality`; `fillRock` reads `strata` (same two noise forks); only the surface is meshed at start, floors when carved.
- Tutorial floor 0: no roster, no locked or boss doors, no boss pedestal flag, a fixed plan (§2.3b). The Roots' book on its walls: a panel per slot, the page the save holds, the teaching or the easy layout by the page (`src/game/roots-keeper.ts`; no banner, no overlay).
- `RoomTemplate.floors`: hazards (fire, lava, deep water) can't be on floor 0 (validator); lava from floor 3.
- Fog per level (`LEVEL_FOG`), blended to the sky near the surface. `GEN_VERSION` 4; golden test on seed 0xBEEF.

Not built in L1 (with their milestone): a real `exit` room type and entry/exit cells per floor (L2); plan edges and corridors (L2), multi-cell rooms and grid sizes from the table (L3); per-level enemy budgets and threshold re-tuning (L4; the budget is `min(2 + floor, 8)` for now); silence and heaven (L4); a world height from per-level bands and the tree (L5); the roots' creatures and the lesson tablets' look (L6, art gate); a phone performance check of the larger world.

## 5. L2 proposal (2026-10-27): Tree-of-Life floors and rooms you build your way through

Replaced on 31 Dec 2026 (#1447): no room may need building any more ([ROOMS](ROOMS.md)). What follows is kept as history.

Owner, 2026-10-27: *"Go ahead with the tree, and redesign a large part of the levels: at least half must require building with blocks to get through, because something is isolated, because there are great pits, or because there are walls you can't pass unless you destroy and place blocks. Building must be key to many layouts, starting from floor 0, with ever more original puzzles and themed mechanics tied to each layout."*

### 5.1 The Tree on the grid

Floors 1–5 use a fixed Tree layout on the 7×7 grid instead of the Isaac planner (`kind: 'tree'`). Ten **emanation** rooms sit at the Tree's positions on three pillars; the **paths** between them are corridor cells (`RoomType 'path'`, their own templates). Two rooms connect when their cells touch (the Tree has loops: so do these plans).

```
. . . K . . .      K crown (exit: the way down)      C wisdom    B understanding
. B + + + C .      M mercy (chesed)   G severity     T beauty (the heart: treasure)
. + . + . + .      N victory          O splendour    Y foundation (vault)
. G + T + M .      L kingdom (entry: you land here)
. + . + . + .      + a path
. O + Y + N .
. . + L + . .      (the kingdom opens onto two paths, so the vault never stands between you and the floor)
```

- **Entry and exit.** You land in the kingdom (L, the start) and leave through the crown (K, the exit: today's boss room and its shaft). The soul climbs the Tree on every floor while the run descends. To land under the crown above, **every other Tree floor is mirrored north–south** (as above, so below): the crown of floor k sits over the kingdom of floor k+1.
- **Roles from the layout**, not from dead ends: L start, K exit, T treasure, Y vault (locked) where the floor keeps one, the other emanations normal rooms with projections, paths `path`. Names are English meanings, never sacred names (lore respect rule).
- **Floor 0** must end above floor 1's kingdom: its planner grows **from the exit cell** and makes the farthest dead end the start (the same Isaac rules, reversed roles).
- RNG: `fork('plan', k, kind)`; the Tree layout itself draws nothing; templates, moods and rosters as before. `GEN_VERSION` 5.

### 5.2 Rooms you build your way through

- New cells: `X` an obsidian wall up to two blocks under the ceiling (you climb over it), `=` a 2-deep dry pit (you need a block to climb out). With `W`, `L` and `_`, rooms can split into parts that walking alone can't join.
- **`reachable(t)`** (rooms.ts): a 2.5-D walk over the template (standing heights from stacks, pits, terraces and layer tops; step up 1, drop any, jump gaps of up to 2 at the same height or lower; fire and lava block; water is swum). A room **needs building** when some door approach or the centre can't reach another. Tests: at least half of the normal and path templates need building; every template that needs building has breakable supply (soft blocks) on every part, and everything is solvable with blocks (no unbreakable walls: bedrock never appears in templates).
- Templates carry their `floors` (and, on floor 0, the teaching and easy twins of the Roots: `rootsRoomKey` names a cell by its teaching twin). Puzzles grow with depth and follow the circles' images (structure and images, never people):

| Floors | Building idea |
|---|---|
| 0 roots | one block to climb a step; a 2-deep dip to climb out of; a dirt wall to break through; a short gap to bridge |
| 1 limbo | wide dry trenches between grey ledges: bridges |
| 2 winds | thin bridges across deep water; galleries you reach by stairs you build |
| 3 rain | mud-coloured soil and shallow water; walls of crates to burn or break; lava begins |
| 4 weights | heavy obsidian walls splitting the room: climb over them with what you break |
| 5 marsh | deep water and lava side by side: break the obsidian between them and the water builds the bridge |
| 6 tombs | rows of eternal flames and fire pits: build stepping stones over them |
| 7 rivers | a lava river across the room: bridge it |
| 8 ditches | ten-ditch rooms: many narrow trenches, bridges of single blocks |
| 9 ice | (ice is not built yet: deep cold water, sealed walls) |

## 6. L2 as built (after the review, [../reviews/levels-l2.md](../reviews/levels-l2.md))

- `floorplan.ts`: `TREE_LAYOUT` (the kingdom opens onto two paths of its own, so the vault never stands between you and the floor), `treePlan(mirrored, vault)`, `TREE_ENTRY` / `TREE_EXIT`, `treeCell`; `generatePlan(…, fromExit)` grows floor 0 from its way down, right over floor 1's kingdom, and recomputes distances from the start. Tree floors 1–5 alternate north–south. `RoomType` gains `path`; the minimap draws paths as narrow bands. `GEN_VERSION` 6.
- `rooms.ts`: cells `X` (obsidian to two under the ceiling, carved per tile under vaults) and `=` (a 2-deep dry pit); `walkParts` / `needsBuilding` (steps of 1, any drop, jumps over one-tile gaps only, all three tiles of each door approach, the centre, `K`, `P`, `H` and the pedestal's best side); validator: `P` and `H` at the centre, start rooms never need building, the centre reaches a door on foot, a room that needs building carries soft blocks to build with, hazards off floor 0.
- Templates: the roots' tutorial set (`roots-*`, one room each, placed by `TUTORIAL_LAYOUT` and `TUTORIAL_CELLS`, §2.3b), Tree paths (`path-*`, `nave`), and rooms themed on the circles (limbo, gale, downpour, weights, marsh, tombs, river, ditches, cocytus, islet, bulwarks). Old plain rooms live on floors 1–4 only; building rooms weigh 3. Test: on every floor at least half the fighting rooms need building, by weight (measured: 0.94 on floor 0, 0.55–0.70 below).
- Later: walk checks per carved room over its real doors (L3), a phone performance pass (Tree floors carve 23 rooms), the floor-5 great pit and multi-cell rooms (L3).

## 7. L3 proposal (2026-10-27): rooms that span several cells, the great pit, checks per carved room

### 7.1 Merged rooms

- The plan stays cell-based (one `PlanRoom` per grid cell, its links per side). A new structure decision **merges** groups of touching cells into one room: 2×1, 1×2 or 2×2 cells (interiors 28×7, 13×16, 28×16). Floors decide how much they merge (`LevelDef.merge`: none on the roots, growing on deeper Tree floors, most on the random floors), from `fork('plan', k, 'merge')`, drawn after the challenge room. Only `normal` and `path` cells merge, and only with cells of the same type, so start, exit, treasure, vault and challenge rooms stay 1×1 (the shaft and the pedestals keep their rules).
- `FloorResult.rooms` holds one `RoomInfo` per merged room, with `w`, `d` (interior blocks) and `cells`; `FloorResult.roomOfCell[planId]` maps every cell to its room. `roomAt`, the minimap and door carving go through it. No door is carved between cells of one room: their shared walls are carved away.
- Everything sized by `ROOM_W`/`ROOM_D` reads the room's `w`/`d`: combat bounds, the spawn centre, the clear reward, the enemies' leash, the flow field, mirroring (`cellAt`), the validator and the walk check.
- Templates gain `size: [cellsX, cellsZ]` (default `[1, 1]`); their door approaches are those of every outer cell side (`doorApproaches(size)`).

### 7.2 The great pit (floor 5)

Generation 59 reserves a 3×3 footprint for floor 5's crown, with its home cell in the centre and one entrance on the outer south wall. The west and east rooms of the Tree remain separate. The central eleven-block seal opens according to `holeContains`; its last two rows taper to the seven-block depth of floor 6's start room. The old crown and shaft remain in the replay path for earlier generations.

### 7.3 Checks per carved room

`walkParts` runs on the carved room with the doors it really has: a test over many seeds checks that every carved room's real doors are joined either on foot or by building (never by nothing), and that at least half of each floor's fighting rooms that have two or more doors need building.

### 7.4 After the review ([../reviews/levels-l3.md](../reviews/levels-l3.md)): footprints, not merges, in three steps

The review dropped "merge separate plan cells": a big room is **one plan room with a footprint** (`size: [cellsX, cellsZ]`, its id is its anchor cell, `cells`, and `roomOfCell` for grid lookups). Indices, forks and pedestal slots stay as they are. No footprints on Tree floors (the Tree's shape is its meaning).

| Step | What | Status |
|---|---|---|
| **L3c** | The walk check as carved: `flipped(t, flipX, flipZ)` and `needsBuildingIn(t, flipX, flipZ, sides)` (memoized) restrict the check to the doors a room really has. Test: over 24 seeds, on every floor, at least half the fighting rooms with two or more doors need building (aggregate per floor, so no single seed can flake). To meet it on the random floors, the trench, wall, lava-bridge and ember corridors also serve as normal rooms there, `tombs` gained tomb walls you climb (a single row of flame can be jumped), a new `gates` room shuts three sides away, and the gentlest element rooms (amphitheatre, font, water bridge) live on floors 1–5. `GEN_VERSION` 8. | **Built** |
| **L3a** | The great pit: floor 5's crown as a 2×1 footprint (the crown cell and its empty east neighbour; owner left it to us: 2×1), a 4×4 shaft centred on the crown cell, so it lands in floor 6's start room, whose templates keep a clear 4×4 centre; `openHole` with a size; `pickTemplate` filters by size; the minimap draws a footprint's bounding box. Template `abyss`. | **Historical generation, retained for replay** |
| **L3b** | Footprints on the random floors (6–9): after planning, a normal room may grow into an empty cell east (2×1) or south (1×2) (`LevelDef.grow`, 0.35 on floor 6 to 0.5 on floor 9, `fork('plan', k, 'grow')`); its doors stay on its first cell, so links, chaining and the shaft are untouched; its roster budget and cap grow with its cells; the flow field and the leash use the room's size; challenge rooms stay 1×1. Templates `antechamber` (2×1) and `giants-well` (1×2), never mirrored. Chests and key homes still use the first cell only (the chests code); a phone performance pass is still owed. | **Built** |

The original crown used 2×1 (a hall 28 × 7 with a 4 × 4 pit). `GEN_VERSION` 9.

## 8. L4–L6 proposal (2026-10-27)

### L4: the circles, the ice, silence and heaven

- **Themes per circle** in `LevelDef`: an image name (`level.<key>` texts: limbo, the winds, the rain, the weights, the marsh, the walls, the rivers, the ditches, the ice), shown with the floor number on the HUD and the new-floor notice; an `enemyBudget` per level instead of `min(2 + floor, 8)`.
- **Ice** (material 17, tier 1, fragile): on the frozen floor (9), every water source a template carves is ice instead, and standing on ice you slide (less grip). Its ramp reuses the water tokens (never the projections' cold).
- **Silence**: floor 9's way down opens into a sealed chamber in the band under it (y 1–6, above the bedrock): dark, no sound (the master volume fades out), nothing to fight. **Stand still in it** for three seconds and you are carried up to **heaven**: the top of the sky, above the tree's crown, falling slowly onto the leaves. Reaching the top of the sky from below (climbing the tree past the stars) brings you down into silence. The loop is cyclic, as the owner asked; what ends a run stays open.

### L5: the giant tree

A structure built once per run in the sky band above the surface, from `fork('tree')`: a **trunk** (radius 5, wood, hollow, with a spiral stair of wood inside and openings at its foot), **branches** (6–8 thick beams radiating from its upper third, each ending in a platform), and **leaves** (a canopy of leaf blobs) with **stars** above it: small platforms of star stone floating in constellation patterns, each with a pad to climb to the next (the Triple Jump, issue #325), and a sky that darkens to night as you rise (the cosmos). HUD labels by height: the trunk, the branches, the leaves, heaven. All of it within `SKY_LIMIT` (the tree tops out under the sky's ceiling).

### L6: the creatures of the roots

Peaceful creatures on floor 0 (faction `neutral`, never sealing doors, never fighting): a first one, **Wonder** (a small moth-like creature of pale paper that keeps away from you; it stands for the curiosity that leads you down), two to four per tutorial floor, through the enemy system with a `flee` behaviour. You can hurt and kill it with a negative intention (owner, 2026-10-27); a positive one mends it. Its art passes the sotano-art gate (no warm glow: light is the player's).

## 9. L4–L6 as built (after the review, [../reviews/levels-l4-l6.md](../reviews/levels-l4-l6.md))

- **Circles (L4):** each level has an image name (`level.<key>`, EN + ES: the roots, limbo, the winds, the rain, the weights, the marsh, the walls, the rivers, the ditches, the ice) shown with its number on the HUD (`floorLabel`), and an `enemyBudget` (`min(2 + ⌈0.8·floor⌉, 9)`, ×cells for big rooms).
- **Ice (L4):** material 17 (`slippery`, tier 1, the water's own tokens). On the frozen floor (9) the surface layer of every pool a template digs is ice, with water still under it; standing on ice you keep sliding (grip × 0.12).
- **Silence (L4):** floor 9's way down opens into a sealed chamber on the bedrock under its exit room (air y 1–4, `FloorResult.silence`). In it the world's volume fades to nothing; **stand still three seconds** and you are carried up to heaven, above the tree, falling slowly (`Player.float`, gravity × 0.15, the first landing never hurts). Once silence is known, reaching the top of the sky takes you back down into it. Every jump goes through `teleport`, which finds room to stand (never inside blocks) and refreshes the HUD and the floor bookkeeping without counting as depth.
- **The tree (L5):** `world/tree.ts` `buildTree` from `fork('tree')` after the rock: a hollow trunk of living wood (radius 5, 50 high, doors at its foot, a spiral stair inside, an opening at its crown), 6–8 branches from its upper third that open the trunk where they leave it and end in platforms, leaf blobs over every branch and over the crown, and three constellations of star-stone platforms above the canopy, joined by a route the Triple Jump climbs (issue #325: the pads carry no teleport). About 10k–20k cubes, meshed only when you first come near the surface. Going up, the HUD names the trunk, the branches, the leaves and heaven, and the sky turns to night with a dome of faint stars (never warm light).
- **Creatures of the roots (L6):** `content/creatures` (outside the projections' art rules: they are not projections): **Wonder**, a small paper moth that runs from you when you come within 4 blocks (`flee` behaviour). Two to four on floor 0 from `fork('floor', 0, 'creatures')`, ambient (never in a roster), faction `neutral`: they never attack and never change side, never seal or block a room. Intentions meet them: a negative one hurts them (lethal at 0), a positive one heals them when hurt, and a healthy one passes through (`meetsIntention`).
- `GEN_VERSION` 10.

Still open: what ends a run; the climb from the roots to the surface (today you dig or build up); creatures for the tree and more for the roots; the circles' own mechanics beyond their rooms (winds that push, rain that soaks); a phone performance pass over the whole world; captures in the art guide for ice, the tree and Wonder.

## 10. L7 proposal (2026-10-27): rooms bigger than their cell, new ceilings, deep holes, a building palette per floor

Owner: *"The layouts are boring and repetitive. Bigger rooms, even if they keep their place on the map; vaulted ceilings of different shapes; platforming; deeper holes. The first five floors all look the same: more difference in the materials the rooms are built from. Above all, new layouts, and spaces that are bigger but count as one room on the map: the map only says how many rooms there are and how they connect."*

### 10.1 The map is a graph, the space is not

- The plan (`FloorPlan`) keeps one grid cell per room and its links: that is **the map** (the minimap, distances, special rooms, the Tree's shape). Nothing about a room's size reaches it: the minimap draws every room as one cell (the great pit's crown included).
- A room's **space** may spread from its home cell into empty grid cells around it: any rectangle of cells that holds the home cell, every other cell empty in the plan and not claimed by another room. The extra cells hold no doors (an empty cell has no link), so links, door positions and the shaft never move.
- Claims are decided **when the floor is carved**, from the room's own `layout` fork (template, then flips that fit): rooms with a preset footprint first (the crown of the great pit), then every other room by id. `FloorResult.space` maps every grid cell to the room that owns it; `roomAt` reads it. *(Changed by the review: see §11.)*
- The old plan-time growth (`LevelDef.grow`, `fork('plan', k, 'grow')`, `growFootprint` writing the grid) goes: a level's `bigRooms` multiplies the weight of the templates bigger than one cell instead. Tree floors may grow too: the Tree's shape is its map, and the map does not change (this replaces review L3's "no footprints on Tree floors").

### 10.2 Templates of any shape

- `size: [cellsX, cellsZ]` (1–3 each; *1–2 after the review*) and `home: [cx, cz]` (default `[0, 0]`, the cell that is the room on the map). Rows are `roomDims(size)` blocks (13, 28, 43 × 7, 16, 25).
- A new character, space ` `, is **not room**: the rock stays. With it a template draws irregular halls (an L, a cross, a round cavern, a long gallery that only uses half of the next cell).
- The shell hugs the open tiles (two blocks of wall around every open tile); rock beyond it is left as the strata made it.
- Door approaches, the centre where projections materialise, `P` and `H` are the home cell's. `RoomInfo` gains `hx, hz` (the home cell's interior corner); the clear reward, the spawn fallback, the panels and the fallback key use it.
- Big templates may be mirrored: the home cell flips with the rows.

### 10.3 Ceilings

New shapes for the height above five: `pointed-x` / `pointed-z` (a pointed, gothic barrel), `cross` (a groin vault: two barrels crossing), `stepped` (a ziggurat of terraces upside down) and `cave` (an uneven rock roof from a fixed hash of the tile: no randomness drawn). The height cap (8) and every vertical rule stay.

### 10.4 Deep holes and platforming, inside the band

The three layers of rock between floors stay. Holes get deeper by **raising the ground**, not by digging further: a plateau of terraces (3 or 4 high) with `=` pits in it gives holes five or six blocks deep, and single pillars over a pit field (jumps of one tile) make platforming. The walk check already understands steps, drops and jumps.

### 10.5 A building palette per floor

*(The table below was the proposal; the art agent's final palette and ramps are in the art ledger, [../art/DECISIONS.md](../art/DECISIONS.md) §6.6.)*

Every room was built from one dungeon brick in the colour of floor 1. Each level now names its **palette**: the material of its walls, its floor, and its trim (the `#`, `b` and `1`–`4` built pieces). New materials, appended after id 20 (saves and seeds keep their ids), with brick's toughness (tier 1, hp 12) so digging feels the same and only the look and the meaning change:

| Floor | Walls | Floor | Trim |
|---|---|---|---|
| 0 roots | loam (packed earth) | loam | living wood (roots) |
| 1 limbo | dungeon brick | flagstone | stone |
| 2 the winds | rubble masonry | flagstone | brick |
| 3 the rain | wet brick (blue rock) | slate | wet brick |
| 4 the weights | ashlar (great blocks) | slate | deepstone |
| 5 the marsh | slate | slate | ashlar |
| 6–9 | dark masonry | slate, obsidian at the bottom | as the walls |

The lining of deep pools, the obsidian of a vault's shell (`hardenShell`) and the "reinforced" mood follow the palette.

### 10.6 RNG

Template choice already draws from `floor/k/room/i/layout`; flips are now drawn only among the flips that fit, so every room's draws change: `GEN_VERSION` 11.

## 11. L7 as built (after the review, [../reviews/levels-l7.md](../reviews/levels-l7.md))

- **The map is a graph.** `plan.grid` keeps one cell per room; the minimap draws every room as one cell (the great pit's crown too). `growFootprint` only presets a footprint (`PlanRoom.size`); it never writes the grid. `LevelDef.grow` and `fork('plan', k, 'grow')` are gone; `LevelDef.bigRooms` (1 on the roots, 1.5 on floor 1 rising to 4 at the bottom) multiplies the weight of templates bigger than one cell.
- **Space is shared out first** (`allotSpace`, `fork('floor', k, 'space')`): a preset footprint takes its cells; every empty cell beside a room goes to one of them; every empty cell beside a cell given away goes to that room too. A room's template is picked only among those whose space fits its allotment (after flips), and its flips only among those that fit, so a room depends on the plan, the floor's `space` fork and its own `layout` fork, never on another room (review point 4). What a room really takes is `FloorResult.space`; `roomAt` reads it.
- **Templates** take `size` (1–2 cells each way, so at most 28 × 16 blocks) and `home` (the cell that is the room on the map). Door approaches are the home cell's, only on the sides where the home is the edge of the space; the centre, `P` and `H` are the home cell's centre (`homeAt`, `centreOf`, `flipped` flips the home too). The character space (` `, `ROCK`) is not room: the shell (Chebyshev distance 2 around open tiles) hugs the outline and the strata beyond stay. Rock never fills the home cell; layers never put a block over rock. Big templates may be mirrored. A vault keeps to one cell (its shell turns to obsidian box by box).
- **RoomInfo** gains `hx, hz` (the home cell's interior corner: doors, the clear reward, the spawn fallback, panels, creatures, the fallback key and hole) and `open` (the room's tiles; `inRoomSpace`): the doors seal when you stand in the room's open space, not in its box, so a tunnel through an irregular room's rock never seals it. The leash pulls projections to the home centre.
- **Ceilings:** `pointed-x`, `pointed-z`, `cross`, `stepped`, `cave` (`ceilingAt` in `rooms.ts`, `ceilingRise` in `floor.ts` is the same function). The cave roof is a fixed hash of the tile and always full height over the middle.
- **Deep holes and platforming** stay inside the band: plateaus of trim three high (`3`) with `=` pits make holes five deep; single pillars one tile apart are jumped. The validator now checks two blocks of headroom over every stack under the vault or dome at that tile. There is no fall damage today, so a five-block drop is safe.
- **The flow field** uses a bucket queue (Dial's Dijkstra): a 28 × 16 room is 448 tiles.
- **A building palette per floor** (`LevelDef.palette`: wall, floor, trim): the shell's walls and ceiling, the floor under the interior, `#` and a plug's upper wall from `wall`, `b` and `1`–`4` from `trim`; the lining of deep pools is the floor; a vault's shell turns from wall and floor into obsidian. Seven materials (ids 21–27), as tough as brick. Colours and the table per floor: the art ledger ([../art/DECISIONS.md](../art/DECISIONS.md)). In game, floors 1–4: [../art/img/built/l7-rooms-floors-1-4.png](../art/img/built/l7-rooms-floors-1-4.png).
- **Rooms** (templates): `long-gallery`, `cloister`, `bastions`, `wind-hall`, `stepped-well`, `drowned-nave`, `strongroom`, `styx-cavern`, `crown-hall`, `chasm`, `dis-hall`, `caldera-hall` ([design: LEVELS](../design/built/levels/README.md) §4).
- Tests: rooms spread only into empty cells and never into each other, the map keeps one cell per room, every open tile has air, big rooms appear on every hostile floor (Tree floors included), the new ceilings rise in the middle; deep pools are lined with their level's floor. `GEN_VERSION` 11.

Later (from the review): the chamber of silence still takes the boss room's box (since #131 floor 9's boss room is two cells wide, so the chamber is too); `ceilingRise` over the bounding box of an irregular room; templates three cells long (the flow field is ready for them); `hardenShell` on irregular vaults.

## 12. The tree in stories, and loading by level (2026-10-27, owner)

The owner asked for the tree **at least three times bigger**, built as **stories you climb**: every story is a hall the size of a whole floor, a **spiral stair** rises from each story's floor into the next, and the tree's foot spreads over the whole surface. And: the tree must not be loaded all the time; only the current level and its neighbours are.

**The tree (`world/tree.ts`, `GiantTree`).** `SKY_LIMIT` is 260 (the world is 428 high). Seven stories (`TREE_STORIES`), heights above the grass:

| Story | Zone (HUD) | Height | Trunk radius | The hall |
|---|---|---|---|---|
| `roots` | trunk | 0–21 | 34 | Buttress roots from the trunk to the edges of the world, four great doorways at its foot, root ridges radiating from a mound of earth, six root columns |
| `rings` | trunk | 22–43 | 30 | The tree's years as low concentric walls (one and two high) with a few gaps, the pith as a central column |
| `galleries` | trunk | 44–65 | 26 | A balcony round the wall reached by two ramps along it, hanging leaves under the ceiling |
| `hollows` | trunk | 66–87 | 23 | A forest of wooden columns with bridges between them half way up |
| `branches` | branches | 88–111 | 20 | Eight limbs about 45 degrees apart (`branchPlans`, `src/world/branches.ts`, fixed, no seed; issue #891) leave from the hall's floor through tunnels, each as long as the world's box allows; six are main branches, each to a platform under a ball of leaves with a hollow centre for its practice; above each limb a platform course with its own mechanic, its moving pieces run by `CourseRunner` (`src/world/course.ts`) from the game's clock (BRANCHES.md, #329) |
| `canopy` | leaves | 112–145 | — | A floor of woven wood under a dome of leaves 108 × 72 with windows onto the sky, limbs climbing inside |
| `stars` | heaven | 146–260 | — | The crown's platform where the last stair arrives, with a star pad, and three constellations above; the pads form a route the Triple Jump climbs, to the last one, under a cloud layer that leads up |

Every trunk story has a two-block floor slab, a wall three blocks thick and knot windows at eye height. Each story's stair (`stairAt(i)`) turns 137° from the one below and stands inside its hall, so every hall is crossed: a core of wood, a step a block higher every two blocks of tread, three blocks of air over every step; the opening in the next floor is the air over the last steps (a fall into it is a few blocks). A story's stair is drawn by both stories it touches, each clipped to its own heights, so stories grow in any order. **Gaps (issue #317):** the stair of each trunk story leaves out steps 13 to 17, 18, 19 and 20 (roots to hollows, `STAIR_GAPS`, `stairGap(i)`); `stairCells(i)` lists every tread cell with its step, the missing ones included (the blocks to lay back). The gaps draw nothing from the seed. **Limbs (issue #329, 2026-11-26; issue #891, 2026-12-14):** eight fixed limbs about 45 degrees apart, six with a course and two bare, leave the hall's floor (`branchPlans`, `src/world/branches.ts`), each as long as the world's box allows (the box is not changed; the branch story alone may build outside the tree's ground box, two blocks inside the world's); their layouts and jump distances are the same in every seed, and the seed draws only the beams' loose cubes. `GiantTree` builds the limbs, the start ledges, the still pieces and the balls, and `CourseRunner` (`src/world/course.ts`) runs the moving, giving-way, alternating and pulsing pieces from the game's clock (BRANCHES.md). No projections live in the tree yet. Tested: same seed same tree in any order, ranges contiguous, the foot nearly as wide as a floor, and a walk from the grass to the crown through every story once the gaps are mended; `tests/tree-climb.test.ts` holds the gaps (no jump passes, one block per step mends) and the limbs (seven, each with its ball, every course). The gaps and the limbs change what every seed grows in the tree but not the floors: the golden seed hash (plans, themes, practices) is unchanged; the `GEN_VERSION` bump is left to the iteration's orchestrator. The stairs are a broken climb (`STAIR_GAPS`, `STAIR_WORKS`: broken treads, leaps, plugs of dirt, the galleries' waterfall of falling water written into `elem` and woken by the game once the story grows; TRUNK.md, #328).

**Loading by level (`Game.stream`, `ChunkRenderer.setLoadedRange`).** The world has a single axis of levels: floors 0–9 below (silence counts with 9), and the tree's stories as −1 (the roots, which also holds the dirt and the grass) to −7 (the stars). Each frame the game finds the player's level `s`; when it changes, the tree's stories in `s − 1 … s + 1` grow if they never have, and the chunk renderer keeps meshes only for the chunk rows covering those three levels: meshes outside are disposed, rows coming in are queued for meshing, and replies for rows that left are dropped. Scope (owner): only the tree and the block and element meshes; voxels, doors, pickups and projections are untouched (the world is still one array; what is grown or dug stays). Seen from the grass, the tree shows its first two stories; the rest appears as you climb. `GEN_VERSION` 12.

**The Leaves, the crown's room (owner decision D14 of #149, 2026-11-19).** The canopy carves one room last, from a template in the floors' grammar (`LEAVES_ROOM`, `src/content/crown.ts`, checked by `validateTemplate`, never in `ROOM_TEMPLATES`), in the crown's palette (leaves, bough, starstone for `o`). `leavesRoomAt(cx, cz, base)` in `world/tree.ts` places it east of the canopy's stair (`stairCentre(5)`), on the step whose tread runs east (`stepsAt`, the stair's own step formula), the highest step that keeps the room in the canopy's band (`leavesBandOk`: shell over the canopy's slab, `LEAVES_CLEAR` = 3 rows under the stars); today step 14, interior 128–135 above the grass. It draws no randomness: its place is the tree's shape, so the room is known before it grows; it still changes the tree's voxels for every seed, so `GEN_VERSION` is 36 (the floors and the golden hash are unchanged). `world/crown.ts` exports `LEAVES` and `CROWN_PLACE` (the centre tile, feet height, and the interior box), the one constant other code reads for the top of the tree (D4: the Light). Tests: `tests/crown.test.ts`.

## 13. The surface and its mountains (issue #10)

Owner, issue #10 (first pass, 2026-11-06): the ground round the tree was very small and the world felt closed in. The first pass built a ring of mountains round a plain of 76 blocks, baked into a heightmap. Second pass (2026-11-09), decided by the owner's delegate: the surface about four times wider on each side; the mountains at most as tall as the tree, with walls of climbable steps or ledges so the player can reach the other areas later; the mountains not breakable for now (superseded on 2026-11-28, see below). The storage follows [WORLD-STORAGE](../design/not-built/levels/WORLD-STORAGE.md) (a formula with exceptions, on the sky's engine, decisions 7–9).

**Which tree, and which square.** The dungeon world's giant tree (`GiantTree`, centred at `sx >> 1, sz >> 1`). The dungeon array is the floors' footprint, 239 × 149 blocks since the root pyramid (§15); the tree keeps to its old ground, the 119 × 77 blocks over the roots (`GROUND` in `src/world/grid.ts`), and draws its bark and leaf patterns from coordinates relative to it. Everything outside the array on the surface is `VoxelWorld.terrain`.

**What is built (`src/world/mountains.ts`, `Mountains`).** The ground outside the array is a formula of the run's seed (`fork('mountains')`). Heights above the grass, distances from the tree's axis:

| Radius | What stands there |
|---|---|
| 0–304 (`PLAIN_R` = 76 × `SURFACE_SCALE`) | The plain: flat grass. The whole dungeon square lies inside it (its far corner is 70 from the axis) |
| 304–488 (`CREST_R`) | The inner wall: the profile `crest × t^1.25` over `INNER_W` = 184 blocks (never steeper than one block a block), cut into terraces of `TERRACE` = 4 blocks with a 0/+1 jitter in 2 × 2 patches: flat ledges and four- or five-block cliffs |
| 488 | The crest: about half the tree's height (three sines with seeded phases), each ridge's summit column exactly the tree's height (`PEAK` = 146, the top of the canopy); `crest()` is clamped to `PEAK` |
| 488–584 (`FOOT_R`) | The outer wall, `(1 − t)^1.5` over 96 blocks, terraced the same way |
| 584–600 (`EDGE_R`) | The far plain (flat grass); past it there is no ground |

- **Passes:** three (`PASSES`), about 120° apart with a seeded jitter, flat corridors twelve blocks wide (`PASS_HALF` 6) whose sides rise over 40 blocks of arc.
- **Stairs:** `round(2π·CREST_R / STAIR_ARC)` evenly spaced slots round the ring (`STAIR_ARC` = 48 blocks of crest), offset by a seeded angle; a slot is kept when it is clear of every pass's ramps at the plain's edge (about 55 stairs). A stair is the strip within 1.5 blocks of its line (three blocks wide) from the plain to the crest, with height `floor(crest(stair) × t^1.25)`: it depends only on the radius, and the profile never rises faster than a block a block, so it climbs one block a step to the crest. Its top is dirt (worn earth). A ground jump rises 1.26 blocks (`physics/jump.ts`).
- **Materials:** existing blocks only. Gentle ground (no neighbour more than one block apart) up to 56 blocks is grass, dirt under it; cliffs and higher ground are bare stone; stairs are dirt. The ground goes six blocks under the grass (`DEPTH`), a skirt nobody sees from inside the ring.

**Formula, caches and exceptions.** Nothing is stored per column or per cell of the surface:

- `heightOf(x, z)` is the pure formula: passes, ridges, crest phases, the jitter seed, the stairs' offset and the three summit columns, 612 bytes of parameters for seed `0xBEEF` (`stats().formula`).
- A chunk column's heights (18 × 18, with a one-column border) and its 16 × 16 top blocks are computed when it is first needed and kept in an LRU of `COLUMN_CAP` = 1 024 columns (under 1 KB each).
- A 16³ chunk is materialised into the sky engine's `ChunkCache` (`src/sky/world/cache.ts`, capped at `TERRAIN_CHUNKS` = 512 chunks, 2 MB) from its column, then its exceptions are applied; a chunk above the ground or under the skirt is the shared empty chunk and costs nothing. Evicting a chunk loses nothing.
- Exceptions (`except`) follow WORLD-STORAGE §5.1–§5.2: per chunk, local index → material and kind (`Broken`, `Replaced`, `Placed`, from `src/sky/types.ts`), about 4 bytes a cell; a cell set back to its formula keeps none unless it was placed. The game writes them through `breakable()`: every block of the surface's soil breaks (owner, 2026-11-28), down to the bottom layer `DEPTH` under the grass. Below that the cells are air, so a hole there lets the player fall; nothing stops the fall.
- Measured (`tests/mountains.test.ts`, seed `0xBEEF`, every chunk column of the surface walked): formula 612 bytes, 0 exceptions, caches 3.02 MB at their caps; with the dungeon's array (7.84 MB) the voxels hold about 10.9 MB, under the 16 MB ceiling. The stored formula and exceptions are the same for a surface walked 1×, 2× and 4× as wide.

**How the world reads it.** `get()` (and so `solid()`, collision, raycasts and the debris) answers for any cell outside the array from `terrain.block()`; `paddedChunk` fills its border from it, so the array's rim chunks never show their sides. `set()` outside the array goes through `breakable()` (the surface's soil and the Void's soil above the lava take writes, the air under the soil does not), and `Game.damageBlock` / `breakBlock` check the same rule. `hp()` outside the array returns the material's hp, never an index into the array.

**Meshing: streamed round the viewer.** The surface is far too wide to mesh whole. `VoxelSpace.outerChunksNear(x, z, r)` lists the terrain's chunks within `r` blocks whose cells or border cross the ground's top, nearest first. `ChunkRenderer.streamOuter(x, z)` (called every frame from `Game.frame` below the sky, cheap unless the viewer enters a new chunk column) queues the ones within `OUTER_VIEW` = 176 blocks and drops the meshes left behind; an outer chunk is loaded only while it is in that set. `setVisibleRange(y0, y1, outer)` still draws them at any height above `y0` at the surface or in the sky, and never underground. Listing the chunks round the tree costs about 16 ms the first time (405 chunks), about 75 ms in the ring (756 chunks, more rows), in Node; after that only the new columns are computed.

**RNG.** `fork('mountains')`: pass angles (three draws), then per ridge a summit fraction, then three crest phases, then the jitter seed, then the stairs' offset. `GEN_VERSION` 28 (every seed's surface changed; the plans and the golden hash did not). There is no run save yet; when there is, a save from another `GEN_VERSION` is discarded (WORLD-STORAGE decision 6).

**Tests** (`tests/mountains.test.ts`): the plain is four times wider, flat and holds the dungeon square; the surface is the same for the same seed, cell for cell, and differs for another; the ring stands at the crest's radius outside the passes; nothing is taller than the tree and every summit is as tall; every pass is flat to the far plain; every stair climbs from the plain to its crest one block a step, and is earth; a stair is never more than 48 blocks of crest away outside the passes; from the plain the summits' height is reached by jumping; the walls are mostly ledges, with one-block steps and four-block cliffs; the stored formula and exceptions do not grow with the surface walked; the voxels stay under 16 MB; an exception costs about 4 bytes and vanishes when the cell goes back to the formula; an evicted chunk comes back the same; the world answers with the terrain outside its array; the chunks to mesh are streamed nearest first and none is queued at creation.

**Not verified, and open.** The art gate (the read in colour, greyscale, at distance and in fog, the ledges and stairs, and their meaning) needs the owner's review. From the tree the ring is past the fog (114 blocks at the surface) and the camera's far plane (200): a far silhouette is open. Open: what lies past the passes; whether the plain gets features; what the fall through a hole in the plain lands on (no floor is built under the surface; the world reads air below `y = 0`, and a fall limit for the player is not verified); moving the dungeon box itself to the formula (WORLD-STORAGE §8 steps 1, 3–5).

## 14. The Outer Void (issue #330)

Past the initial zone (`EDGE_R`, 600 blocks from the tree's axis) the surface is endless and procedural: the design is [built/levels/OUTER-VOID.md](../design/built/levels/OUTER-VOID.md). It extends §13, the same formula with exceptions, so nothing is stored per cell and memory does not grow with the distance walked.

- **`src/world/void.ts`** (pure, no state): the relief (`groundRelief` unrounded and `groundHeight`, value noise over four octaves, ramped from the far plain's edge over `RELIEF_RAMP`), the roots (`rootRoll`, `rootOf`: a tree or a bush on a flat column above the grass), a tree's trunk and canopy (`trunkOf`, `canopyAt`), the soil's top block (`topMaterial`) and the constants of the water, the lava sea (its surface at the walking level of floor 9: `LAVA_TOP` −160 is the top cell, seven layers to `LAVA_FLOOR` −166, the bedrock at −167), the crust (`TRAP_DEPTH` 10, its thickness over the cavern). `void.ts` cannot import `floor.ts` (floor → mountains → void), so `tests/lava-trap.test.ts` pins the sea's surface to `floorY(LAST_FLOOR)`.
- **`src/world/mountains.ts`**: each chunk column keeps its heights, its top blocks and a void flag. `cell()` gives one cell from its column alone, packed as block | element << 8: soil, the lava sea (air with a lava source), the water (air with a water source), bedrock. `paintTrees` adds the trees and bushes of the roots within `TREE_REACH` (2) of a chunk, and `base()` reads the same rule for one cell, so a tree crossing a seam is the same on both sides. Trees are only rooted beyond `EDGE_R + TREE_REACH`, so the initial zone is unchanged.
- **Digging** goes through the sparse exceptions of §5.2: `breakable()` is true for the whole surface's soil (`y − surface ≥ −DEPTH`, owner 2026-11-28), and in the Void above the lava (`y − surface > LAVA_TOP`), never for the lava or the bedrock under it; `except()` clears a changed cell's element. Damage on the Void's soil is keyed by `damageKey()`: the voxel index inside the array, a negative key outside, so it never shares a key with a cell of the array; `damageBlock` accepts those cells through `breakable()`. `trapped()` identifies the Void cavern below the crust, excluding the deep desert.
- **`src/world/biomes.ts`** (the four biomes, GEN_VERSION 42): a `Biomes` built from the terrain's noise seed (`hash3`, no draw on any stream) holds the seeded peaks, the temple and the village. `kind()` picks the biome of a column: the plain Void closer than `BIOME_R` (1 150) or when the radial blend (`radial()`, a smoothstep over `BIOME_BLEND`, 100) is under one half, else the sector of the warped angle (east sea, south desert, west mountains, north ice; `BIOME_WARP` 0.35 rad of value noise). `height()` returns the Void's raw relief unchanged inside `BIOME_R`; past it, the raw relief blended toward the sectors' heights (weights that sum to one across each border), then `max` with the massif (`massif()`: cones of slope `MOUNTAIN_SLOPE` 0.6 round the peaks with a bounded roughness, capped by a cone rising from `BIOME_R` so nothing of it reaches inside), then `min` with the village's carve. Every piece changes by less than one block per block, so the rounded heights never step more than one block between neighbours. `top()` gives the top block of a column by its biome. `structures` lists the village and the temple: a bounding box and `at(x, d, z, ground)`, a cell rule that returns a block or −1 for none.
- **`src/world/mountains.ts`** calls it: `heightOf()` past `EDGE_R` (clamped to `RELIEF_LOW`..`PEAK_HIGH`), the column's `voids` byte is 1 + the biome (so the frozen lakes are known per cell), `soil()` keeps sand three blocks deep and stone under ice, and `cell()` freezes the top `ICE_CRUST` (2) cells of a northern lake. Structures go through the same rule as trees: `chunk()` paints them after the trees and clears the element of every cell they fill, and `base()` reads `structureAt()` first, so a structure crossing a chunk border is the same on both sides; trees are never rooted within `TREE_REACH` of a structure, only on grass, and ice spires (`SPIRE_CHANCE`) take the trees' roots on the northern ice.
- **Chunk memory.** `chunk()` builds into a scratch buffer and stores the shared `EMPTY` chunk when nothing came out (no block, no element), so an all-air chunk allocates nothing; `except()` drops a cached `EMPTY` instead of writing into it. A column keeps `vlo`/`vhi`, the band that can be seen (its lowest ground less one, its highest ground, tree crowns, structures and the water), and A column also keeps `ulo`, the crust's underside. `chunksNear(x, z, radius, deep)` lists the band from `vlo` and, when `deep` (the viewer is in the cavern), from `ulo` plus the sea's chunk of each column; the cavern's faces are meshed only for a viewer under the crust. Under any column with exceptions round it, the chunks down to the lowest edit are listed as before. `editVersion` (read by `VoxelWorld.outerVersion()`) makes `streamOuter` list again after a dig. At the temple the 96-block view lists under the 512 cached chunks.
- **`src/world/world.ts`**: `set()` outside the array writes through `terrain.except` and marks the chunk dirty; `elemAt()` and `paddedChunk(elem)` read the terrain's elements outside the array, so water and lava are meshed there. Outside the array no element ever flows (`setElemByte` stays inside the array), so the Void's lakes and lava stay where they are.
- **`src/render/chunks.ts`**: `streamOuter(x, z, view, deep)` takes the view radius and the cavern flag (the key of the list includes it): `OUTER_VIEW` (176) on the plain, `VOID_VIEW` (96) in the Void, where the fog closes at 90 (`VOID_FAR`). The radius keeps the chunks within the 512 cached ones. It queues both layers of a new chunk (blocks and elements; before v42 the elements were never queued, so the Void's lakes were not drawn) and lists again when the terrain's `outerVersion()` changes. `setVisibleRange` takes the lowest row of the terrain to draw: in the Void, everything down to the lava (so the valleys stay drawn from a summit, and the ground round a pit from inside it).
- **`src/game/game.ts`**: `breakBlock` accepts `world.breakable()`; `digFall()` runs from `breakBlock`: a dig of the block under the feet, in the body's column, at `TRAP_DEPTH` − 1 or deeper below the local ground, opens the way down. Only the Outer Void cavern triggers this: the crust’s last block gives onto the cavern. A break inside the stored dungeon never cuts a shaft through its floors (#469). A qualifying dig sets `falling` and arms `burningDue` for six seconds. It never ends the run itself. `src/world/floor.ts` `fillSea()` writes the dungeon's sea (heights 1 to 7: the rock becomes air with a lava source) before any floor is carved, and `carveFloor` for floor 9 clears the element of each block it carves over it. Lava in the Void hurts like any lava (`playerElements`, the normal harm and invulnerability pacing). When the body first touches lava while `burningDue` runs, `playerElements` raises the trap's five neutral projections at the body's own position (`spawnBurning`, ±2 blocks, the body's height) and emits a `catch` element effect; if the body never reaches lava the window ends with nothing spawned. A lethal hit in the Void is the ordinary one `damageActor` runs (the `death` event, then `finishDeath`), so a revive or a shield saves the player from it as it does anywhere else. The fog blends the warm haze (`fog.warm`) in at `voidMix()`, unless the eye is inside an element, and the tree's night (which falls above 88 blocks over the grass) is held off in the Void, so a summit stays in daylight. In open air (the cavern above the sea) the fog's far distance is `FALL_FAR` (170) and the render range reaches the sea (`render`, `frame`). The fall is a descent for the depth bookkeeping (owner decision, 2026-11-28): `trackPlace` runs `enterFloor(k)` for every floor from the deepest reached down to the body's band, so each floor the fall passes is activated, carved below, and counted once (`floorEnter`, the first visit, the HUD name). While `falling` (set by `digFall`, cleared by the `land` hook or at the sea's surface, floor 9's walking level: a swimmer sinks too slowly to land) it enters no boss room and runs no boss-room step, so no toll opens and no fight starts.

Memory, at the caps: 512 terrain chunks (4 KB of blocks each, and 4 KB more for those that hold water or lava; an all-air chunk is the shared empty one), 1 024 columns (about 1.2 KB each with the void flags), and 4 bytes per changed cell (the Void's cavern stores nothing, and the dungeon's sea is written once per run and wakes nothing). `Mountains.stats()` reports the caches, and `tests/outer-void.test.ts` pins the caps.

Tests (`tests/breakable.test.ts`, every block type breaks in the dungeon, on the surface and in the Void, and the unbreakable list is exactly the designed one; `tests/outer-void.test.ts`): determinism and bounds far out; the seam at `EDGE_R` (flat, no step over 1 block); no step over 1 block between neighbours; cell by cell agreement of the chunks with the formula across the seams; trees, bushes, water and lava present; the lava sealed under soil and bedrock; digging only in the Void; `set()` as an exception; the trap at 10 blocks and dungeon floor separation; water up to the grass level; capped caches after a long walk. `tests/outer-biomes.test.ts`: determinism; each cardinal direction is its biome; nothing of the biomes closer than `BIOME_R`; ice in the north (frozen lakes) and none in the south; dunes of sand over stone; the village's decks, posts, roofs, dock and floating boat in deep water; slopes of at most one block across the massif and a summit of 100; stone, ice cap and foothill trees; the ashlar temple and its one-block stairs; chunks against the formula in every biome and structure; the lava sealed under every biome; the shared empty chunk, the caps after walking each biome, and the mountain view within the cache. The browser check of the trap (dig ten blocks, fall, die in the lava, projections burning) was run with the dev server outside the repo.

Not done: the three-party review (engineer, architect, mediator) required for key architecture decisions by CLAUDE.md, the art gate of sotano-art, and placing blocks in the Void.

### 14.1 The deep desert and its worm (issue #354)

The design is [built/levels/worm-desert](../design/built/levels/worm-desert/README.md).

- **`src/world/worm-desert.ts`** (pure): the basin's centre (`WORM_DESERT_DIST` 1 600 blocks due south of the tree's axis), its radius (`WORM_DESERT_R` 150), the worm's steering radius (`WORM_STEER_R`, the edge less the worm's half width: 142; the edge is a wall, `SandWorm.swim` holds the head on it and `confine` bends headings in the last `tameEdgeBand` 6 or `edgeBand` 30 blocks; a tame worm turns at `tameTurn` 1.5 rad/s), the depth (`DEEP_SAND` 100) and the swell that the dunes blend into over the rim (`basinHeight`, `basinBlend`). A formula of the axis: no draw, no fork, the same in every run.
- **`src/world/mountains.ts`**: `heightOf()` blends the biome's height toward the swell inside the rim; each column keeps a `deep` flag, and a deep column's `lo` reaches the bedrock; `cell()` gives sand from the top down to the bedrock at `-DEEP_SAND`, with no lava sea; `breakable()` reaches down to the bedrock there (`deepAt()`), and `trapped()` is false there, so the lava trap never opens in the basin.
- **`src/world/sand-fall.ts`**: `SandFall`, a queue of sand cells to drop. `VoxelWorld.onChange` (chained after the element scheduler's in `Game.elementSim`) calls `changed()` for every changed cell; `step()` moves at most `SAND_FALL_BUDGET` (48) blocks one cell down per simulation step, never into a cell the player's body is in (`Game.bodyIn`). Each move is two `set()` calls through the terrain's exceptions, so a collapse is a few dirty chunks a frame.
- **`src/entities/sand-worm.ts`**: `SandWorm`, the worm's rules with no Game and no THREE. Its body is a follow-the-leader trail (points one block apart behind the head) with twelve segments laid on it each step; it writes no block while it moves (performance, the owner's rule), only the twelve cells of its crack line, one at a time through `WormHost.crack`. `carry()` (before the player's movement) and `support()` (after it) hold a body on the plates: the highest plate whose footprint holds the feet within a step lands it; a plate higher than a step stops it (out by the shorter way, end or flank); a seated rider stays where it sat. `intention()` answers an intention at a point; `explosive()` answers an explosion at a point (`mouthAt()`: each explosion in the mouth counts once in `mouthBlasts`, kept for the run, whatever it is, a bomb, a missile or a crate; the third (`WORM.mouthBlasts`) kills it, and the state `dead` lasts the run; the game counts an explosion only while the worm is out of the sand); `confine()` keeps every heading inside `WORM_STEER_R`.
- **`src/render/worm-view.ts`**: one box per segment, a ring plate, the head's mouth and teeth; `MeshBasicMaterial` in palette tokens, no texture.
- **`src/game/game.ts`**: `newWorm` (one per run when the terrain exists, never in the sandbox; its draws come from `fork('worm')`), `wormBefore` (steering, the worm's step, the leap's blow, the carry), `wormAfter` (the support, the dismount: `wormDismount`, then `give('prescience')`), `wormIntention` (the intentions' `touched` hook: a hook that returns true ends the intention, `src/combat/intents.ts`), the loose bombs scanned in `wormBefore` and the missiles in `updateMissiles` (`explosive`, then `wormSwallowed` or `wormKilled`, which emits `wormKilled` and lays the knife's pedestal at `SandWorm.pedestalSpot()`; what each way gives is `wormReward` in `src/game/worm-rewards.ts`). A dead worm's segments are kept where it fell (`solid`, the corpse).

Tests: `tests/worm-desert.test.ts` (south only, at a fixed distance, three seeds; sand to the bedrock with no lava and no trap; the rim without a step; falling sand in a column, within its budget, around a body and through the real terrain), `tests/sand-worm.test.ts` (the crack line toward the leap point, the leap and the swim, the carry, the plate walls, the positive-only rule and no death, the taming threshold, steering inside the desert, the dismount once and only after taming, the leap's blow, the controls on every device).

## 15. The root pyramid (issue #457)

Design: [built/levels/floors/PYRAMID](../design/built/levels/floors/PYRAMID.md); what is open: [not-built/levels/PYRAMID-OPEN](../design/not-built/levels/PYRAMID-OPEN.md).

- **Sizes as data.** `LevelDef.plan.size` is each floor's square of cells: 7 for floors 0 to 5, 9, 11, 13 and 15 for floors 6 to 9. `src/world/grid.ts` derives the world's grid (`GRID`, the largest size, 15), the roots' grid (`ROOTS_GRID`, 7), a floor's origin (`originOf(size)`, centred) and the ground box of the surface (`GROUND`, the old 119 × 77 array). `WORLD_SIZE` is `boxOf(GRID)`: 239 × 428 × 149 (15.2 M voxels, 29.1 MB with the element layer; it was 3.9 M and 7.5 MB).
- **Plans keep their own coordinates.** A `FloorPlan` is `w × h` cells with `ox`, `oz`, its place in the world's grid; `planDungeon` sets them. Floors 0 to 5 keep their 7 × 7 plans, unchanged, at `ox = oz = 4`. `roomOrigin(plan, gx, gz)` and `cellOf(plan, x, z)` convert between a plan's cells and world blocks; the minimap's `gridPoint` and `tunnelRect` take the plan too.
- **The hub generator.** `generatePlan(…, { hub: true })` runs `tryHub` (ROOMS.md §1). The start of floor k + 1 is floor k's boss cell, converted between the two plans' origins, so every shaft stays at the same world column.
- **The surface did not move.** The world's centre is still the tree's axis and still sits over the same cell of the roots (four cells of 15 × 9 blocks further from the array's corner than before). `GiantTree` clamps its roots and pads to `GROUND` round its axis instead of the array's edges, and its bark, leaves, galleries and canopy floor hash coordinates relative to that box; `Mountains.terrace` hashes relative to the same box. Compared block by block for seeds `0xBEEF`, 7 and 123456 against GEN_VERSION 45: every block from the grass up inside the ground box is the same, and the surface's heights are the same within 600 blocks of the trunk. The crown's star map is drawn in the ground box's coordinates (`Game.starMap`), so it looks as before.
- **What moved.** Everything in world coordinates under the ground moved by 60 blocks in x and 36 in z; the staircase's well stays in the world's north-west corner, so it comes out further from the trunk; the outer zones past 600 blocks keep their directions and distances, but their fine relief is hashed from world coordinates and differs in detail for a seed.
- **Cost.** `fillRock` hoists each row's thresholds out of the inner loop (byte for byte the same rock): `createDungeonWorld` takes about 0.33 to 0.39 s for the wider world (0.25 s for the old one before the change, same machine). Carving a floor stays under 40 ms: floor 6 about 10 ms, 7 about 12, 8 about 16, 9 about 23 on average (27 at most), five seeds; floors 0 to 5 are unchanged (4 to 8 ms).
- **Tests.** `tests/pyramid.test.ts`: the footprints grow and contain the one above, the roots and the Tree are the same plans, every shaft lines up and lands in the start room, the counts rise, the start is a hub in the middle of its network, the boss is far and ends a branch, every special room ends its own branch, floor 9 keeps the Shadow's block, the world stays under 16 M voxels.


## Central temple and room allegiances (built, issue #873)

The transition belongs to the crown of the fifth Tree floor. Keep the entrance to floor 6 aligned with that crown when enlarging the arena. Use the same footprint to draw the seal, test whether the player stands on it and carve the open shaft. Only the boss-hole mark on the seal is hidden; the player's own cracks on it show (#1000). A player can fight on the sealed floor and choose when to pay the existing toll.

Room allegiance needs a stable address in a Tree plan. A projection's current room can change when it follows the player, so credit its original encounter. A completed encounter and an allied encounter have distinct meanings. Save a room's allegiance only once all its waves have resolved on the player's side. The ordinary room-clear workflow also accepts projections destroyed or released by the watchdog. A returning allied roster must preserve the encounter's composition and the existing reward bookkeeping.

On floors 1 through 5, meeting or converting an allied boss enables the air current at the entrance from the previous floor. The current ends above the lip, where walking sideways reaches solid ground and staying over the opening allows the player to fall. Crossing a floor in reverse must update the player's location while preserving the deepest-floor checkpoint. Dark-floor encounters start hostile on a fresh visit regardless of a previous alliance.

The change is limited to the five Tree floors and their fifth-floor descent. It introduces no additional floor; the later Shadow route remains the game's existing design. Generation 59 preserves the audited top-tree alembic layout at generation 58 and keeps older map versions on their replay rules. See the [architecture review](../reviews/central-temple.md).
