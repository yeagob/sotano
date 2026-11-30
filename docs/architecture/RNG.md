# Seeds and randomness

Status: **built**, after the three-party review in [../reviews/rng.md](../reviews/rng.md). Every run is unique and every run can be replayed from its seed.

## 1. In one paragraph

A run is a 32-bit **root seed**, shared as an 8-character **code** (`ABCD EFGH · v3`; v2 added the boss rooms' pedestals, which changed every reservation; v3 added the element and tall room templates, which changes template picks; v4 the ten floors of [LEVELS.md](LEVELS.md), the tutorial floor's gentle reservations and deep floors without vaults; v5 the chests; v6 the Tree-of-Life floors; v7 the challenge rooms; v8 the rooms reworked so building is the key on every floor; v9 big rooms and the great pit; v10 the giant tree, silence and the ice; v11 rooms bigger than their cell, new ceilings and a building palette per floor; v12 the giant tree rebuilt in stories; v13 the roots become a fixed plan, with loose keys and bombs; v14 the roots always lay one key and one bomb; v20 the laboratory goes to any normal room with a free tile when its first room has none; v21 the alembic takes two tiles side by side; v22 the kitchens; v23 the Listener's reward and departure were introduced with its drop kind in structure, a rule replaced by the runtime heart-offer reward in #141; v25 the lava in the rock between floors 5 to 9; v27 boss rooms always two cells wide, which moves the boss of floors 6 to 9 to a dead end with room east or west and lets the boss room claim those cells first; v28 the Roots carved by mastery: floor 0 reads the mastery level and lays what its table says, with its own `floor/0/roots/*` forks; v29 the Trickster and the Echo take a room on their floors, and the Trickster's floor is drawn from the run's root; v30 the Wanderer takes a room on one or two seeded floors; v31 the Gardener takes a room on one seeded floor from floor 1; v32 the Elder and the Cartographer take a room each on one seeded floor from floor 1; v33 the Child takes a room on one seeded floor from floor 1; v34 the Witness takes a quiet room of the ninth floor and the Boatman a quiet drowned nave of floor 3 or 4, see [built/presences](../design/built/presences/README.md); v35 the Star-reader takes a quiet room of one seeded Tree floor, 1 to 5, see the same page; v36 the giant tree's canopy carves the Leaves, the crown's room, which changes the tree's voxels for every seed but draws no randomness and leaves every floor and the golden hash unchanged, see [built/levels/giant-tree/LEAVES.md](../design/built/levels/giant-tree/LEAVES.md); v37 the rock holds the Gardener's root and moss and each zone's own ore, from the rock's existing hash with no new draw, so plans, rooms and reservations are unchanged and only the blocks differ, see [floors](../design/built/levels/floors/README.md#ores-by-zone); v38 the room layouts of issue #115: 48 templates redrawn with open corners and 62 added, which changes the template picked for most rooms of every seed (the plans, rock themes and reservations are unchanged, so the golden hash is too), see [LAYOUT-RULES](../design/built/levels/rooms/LAYOUT-RULES.md); v39 the star pads carry no teleport and every hop of their route is bridged for the Triple Jump (issue #325), which changes the tree's pads, and so the voxels above the crown, for every seed (the pads' positions are fixed, the same route on every seed, and each pad's size is one seeded draw; the cloud layer is no voxel), while the plans, rock themes and reservations are unchanged and the golden hash is too, see [STARS](../design/built/levels/giant-tree/STARS.md); in the same version the practices iteration adds new practices to the treasure, vault and boss pools, which changes the practices reserved on pedestals and so the golden hash, see [built/practices](../design/built/practices/README.md)). v40 (iteration 0.2.10) changes what a seed builds: the new practices join the pools, Stretch among them ([not-built/practices/STRETCH](../design/not-built/practices/STRETCH.md)), and the tree's core and its branch courses are generated; the golden pins are re-recorded once, for this version (`GEN_VERSION` 40). v41 the Outer Void generates the ground past the initial zone for every seed (trees, lakes and a lava sea under it); the dungeon, its floors and the golden hash are unchanged, see [built/levels/OUTER-VOID.md](../design/built/levels/OUTER-VOID.md). v42 the Outer Void grows four biomes past 1 150 blocks from the tree (sea and its stilt village to the east, desert to the south, the mountain massif and its temple to the west, ice to the north), drawn from the Void's existing noise seed with no new draw on any stream; the initial zone, the plain Void closer than 1 150 blocks, the dungeon and the golden hash are unchanged, see the same page. v43 the lava sea sits at the walking level of floor 9 (its surface at world y 8, seven layers on the bedrock at y 0) and reaches the horizon: the Void's ground is a crust of ten blocks over a cavern of air, the rock under the dungeon's floors is the sea, and a dig below the surface opens the way down (a 3 × 3 shaft in the dungeon). The Void's ground and the rock under the dungeon change for every seed, while the plans, rock themes, reservations, floor 0's band and floors 1 to 9 are unchanged; the golden hash is unchanged, and the world's voxel baselines are re-recorded, see [built/levels/OUTER-VOID.md](../design/built/levels/OUTER-VOID.md#the-lava-sea-and-the-way-down). New runs take their root from the browser's crypto RNG, the only place true randomness enters the game. Everything else derives from the root: the **structure** of the whole run (all four floor plans, rock themes, every pedestal item) is decided when the run starts, from **path-derived forks** (`fork('floor', 2, 'room', 5, 'layout')`) that never depend on what the player does. **Runtime** outcomes (drops, item procs, runtime item draws) use isolated streams. **Cosmetic** randomness (particles, sound, shake, cube spin and launch) goes through one module and never decides an outcome. Every random choice reads a **weighted table**.

## 2. Seeds

- **Code**: 8 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no I, O, 0, 1). The 40 bits hold the 32-bit root and an **8-bit checksum** (Isaac-style), so every code maps to exactly one run and a typo is rejected instead of silently starting a different run (`src/core/seed.ts`: `encodeSeed`, `decodeSeed`, `formatSeed`, `randomRoot`).
- **Replay**: `?seed=ABCD-EFGH` (spaces, dashes and case are ignored). An invalid code shows a toast and starts a fresh run. A plain number is accepted as a root (tests).
- **Version**: `GEN_VERSION` is shown next to the code (`· v1`) and put in share links (`&v=1`). It is bumped by hand at releases when generation changes; a link from another version shows a warning. It is not mixed into the root.
- **Where it shows**: the pause card, the inventory header, the death screen. Clicking it copies a share link.
- **New run (R)**: always a fresh crypto seed.

## 3. The three classes of randomness

| Class | What | Source | Rules |
|---|---|---|---|
| **Structure** | Floor plans, rock themes and noise, room templates, mirroring, moods, decor slots, rosters, the floor key, pedestal items | `rng.fork(...path)`, at run start or carve time | Never reads player state, stats or luck. Integer and RNG arithmetic only (no engine-dependent maths). |
| **Runtime** | Room-clear rewards, enemy drops, item procs, runtime item draws (chests, effects) | Per-room forks (`…'clear'`), per-item-copy forks, `rng.stream('drops' \| 'loot' \| 'ai')` | Isolated from structure; may use luck. No replay promise (the game runs on variable frame time and real-time input). |
| **Cosmetic** | Particles, sound jitter, camera shake, cube spin, debris launch direction, spawn particles, the music's choices (segment, start point, fades, silences, whether a fight or boss plays: `src/audio/music.ts` injects `fx.random` into the music planner) | `fx` (`src/core/fx.ts`) | Must never decide an outcome. **Only `core/fx.ts` may call `Math.random`**; `src/world` and `src/content` may not import `fx` (both checked by tests). The sandbox seeds it (`seedFx`) so a scripted scenario replays exactly; a normal run never does. |

## 4. Paths (the only ones in use)

| Path | Class | Decides |
|---|---|---|
| `fork('plan', k)` | Structure | Floor k's plan (from the start cell under floor k−1's boss room) |
| `fork('floor', k, 'theme')` | Structure | Floor k's rock theme |
| `fork('rock', 0)`, `fork('rock', 1)` | Structure | The two rock noise layers (seeds for `hash3`) |
| `fork('reserve')` | Structure | Every pedestal's item, in (floor, room) order, at run start |
| `fork('floor', k, 'room', i, 'layout')` | Structure | Room i: template (among those whose space fits its allotment) → flips (one draw among the flips that fit) → mood → decor slots, row by row, in that order. On floor 0 the template is the plan cell's, never drawn: the easy layout (`easyRoots`, page 2 on) takes the cell's easy template with the same draws in the same order, so floor 0 depends on the seed, the mastery level and the layout, and no new fork exists |
| `fork('floor', k, 'room', i, 'roster')` | Structure | Room i's projections. Above difficulty 1 (#352, the mastery level read at run start and passed to the carving) the same fork goes on after the usual roster: one draw for the fraction of the count, one for the surge, one for its size on a hit, then the added projections (`moreEnemies`, `src/enemies/difficulty.ts`). The usual roster is unchanged; at difficulty 1 nothing more is drawn. No new fork |
| `fork('floor', k, 'presence')` | Structure | Which normal room of a Tree floor holds the Listener (GEN_VERSION 15); the Gardener is the start room of floor 0 |
| `fork('presence', 'elder')` and `fork('presence', 'cartographer')` | Structure | The one floor (from floor 1) on which each waits this run (`dwellerFloorOf`, GEN_VERSION 32); each room is drawn on the messenger fork, after the Gardener's. The Elder's lesson is drawn from the drops stream when its path is chosen (`rollElderLesson`) |
| `fork('presence', 'star-reader')` | Structure | The one Tree floor (1 to 5) on which the Star-reader waits this run (`starReaderFloorOf`, GEN_VERSION 35); its room is drawn on the messenger fork, after the Witness's. Its gift is drawn from the drops stream when accepted (`rollStarReaderGift`) |
| `fork('presence', 'mender')` | Structure | The one vault floor (3 to 5) on which the Mender comes this run (`menderFloorOf`); it draws nothing in the structure: the Mender comes at runtime, to the first vault opened on that floor (`menderComesTo`). Its gift is drawn from the drops stream (`rollMenderGift`) |
| `fork('presence', 'boatman')` | Structure | The floor (3 or 4) on which the Boatman waits this run (`boatmanFloorOf`, GEN_VERSION 34); it waits only in a drowned nave of that floor, on the messenger fork after the Child's |
| `fork('presence', 'child')` | Structure | The one floor (from floor 1) on which the Child waits this run (`dwellerFloorOf`, GEN_VERSION 33); its room is drawn on the messenger fork, after the Cartographer's. Its gift is drawn from the drops stream when the build is done (`rollChildGift`) |
| `fork('presence', 'gardener')` | Structure | The one floor (from floor 1) on which the Gardener waits this run (`gardenerFloorOf`, GEN_VERSION 31); its room is drawn on the messenger fork, after the Wanderer's |
| `fork('presence', 'wanderer')` | Structure | The one or two floors (weights 3 and 2, from floor 1) on which the Wanderer waits this run (`wandererFloorsOf`, GEN_VERSION 30); its room is then drawn on the floor's messenger fork, after the Echo's |
| `fork('floor', k, 'key')` | Structure | Where floor k's key lies |
| `fork('floor', k, 'lava')` | Structure | The lava in the rock under floor k (floors 5 to 8): the sheet's patches, then the pockets' centres (GEN_VERSION 25) |
| `fork('floor', k, 'crate')` | Structure | Floor k's crate drop chance, uniform in [10%, 30%] (`floorCrateChance`, issue #48): read by each crate roll on that floor, never drawn on a stream, so it moves nothing else. Inside floor 0's band each crate roll multiplies it by the Roots' factor, capped at 0.75 (`crateChanceInBand`, REWARDS §3) |
| `fork('floor', k, 'room', i, 'chest')` | Structure | Whether room i's practice is shut in a chest, its key cost, a free chest's tile and cost (GEN_VERSION 5) |
| `fork('floor', k, 'chestkeys')` | Structure | Where the extra keys for floor k's chests lie |
| `fork('floor', 0, 'roots', 'oneof')` | Structure | Level 0 only: whether the roots lay a key or a bomb, one draw (`rootsRewards`, REWARDS §2; GEN_VERSION 28) |
| `fork('floor', 0, 'roots', 'practice-spot')` | Structure | The room and tile of each extra practice pedestal on the roots, one room each (REWARDS §4; GEN_VERSION 28) |
| `fork('floor', 0, 'roots', 'altar-spot')` | Structure | The tile of the altar in the start room (level 80+; GEN_VERSION 28) |
| `fork('floor', 0, 'roots', 'practice', i)` and `fork('floor', 0, 'roots', 'altar')` | Structure (drawn at run start) | The practice of extra pedestal i (when it is not fixed, see below), and of the altar: `ItemPools.drawRoots` from the treasure pool in the Roots' band (★ to ★★★; the altar's band from the table). Drawn in `game/roots-draws.ts` after every reservation, so a reserved practice is never taken. A Roots draw does not mark its item taken (the pool a later floor draws from is the same at every level), and the Roots never draw one of their own items twice. Changes nothing outside floor 0. Since issue #277 an extra pedestal whose level has a row in `FIXED_PRACTICES` (`content/tables/roots-mastery.ts`: Fartlek from 10, Child's Pose from 25) is not drawn: it holds that practice and its fork is not read at run start; the fixed practice still counts as drawn |
| `fork('floor', 0, 'roots', 'sanctuary-spot')` | Structure | The tile of the second Sanctuary chest in the way-down room (level 100; GEN_VERSION 28) |
| `fork('floor', 0, 'roots', 'chest')` | Structure | The room and tile of each free chest that needs no key, one room each (GEN_VERSION 28) |
| `fork('floor', 0, 'roots', 'key')`, `…'bomb'`, `…'heart'` | Structure | The tile of each loose key, bomb and heart on the roots, in its lesson rooms; a heart's kind is the table's, not drawn (GEN_VERSION 28; replaces `fork('floor', 0, 'loot')`, GEN_VERSION 14) |
| `fork('plan', k, kind)` | Structure | Floor k's plan for its kind (random planners); Tree floors draw nothing |
| `fork('tree', story)` | Structure | One story of the giant tree (`GiantTree.grow`, lazily, when the player comes near): its knot windows, rings, ramps, columns, branches (only the beams' branch's six loose decorative cubes: the six courses are fixed, issue #329), limbs and stars. One fork per story, so the tree grows the same in any order |
| `fork('worm')` | Runtime (drawn at run start, structure untouched) | The deep desert's worm (`Game.newWorm`, `SandWorm`): the direction of each leap and the points it wanders to. Its own fork, so it moves no other stream; the basin itself is a formula of the tree's axis and draws nothing |
| `fork('mountains')` | Structure | The surface and its mountains (`Mountains`, [LEVELS.md §13](LEVELS.md#13-the-surface-and-its-mountains-issue-10)): the passes' angles, each ridge's summit, the crest's phases, the seed of the ledges' jitter, then the offset of the stairs (`GEN_VERSION` 28) |
| `fork('sandbox', 'layout')` | Structure | The sandbox room's decor slots ([SANDBOX.md](SANDBOX.md)) |
| `fork('floor', 0, 'creatures')` | Structure | Where the roots' peaceful creatures start |
| (pools) | Structure | Remember Breathing left the boss pool (owner, 2026-11-28): the dimension gives it by id (`pools: { secret: 1 }`). The boss rooms reserve other practices, so the golden pin and the floors 1 to 9 pins were re-recorded; `GEN_VERSION` stays 42, as for the worm's knife (#354) |
| `fork('floor', k, 'secret-room')` | Structure | The empty cell of the Cartographer's floor that holds the secret room (`pickSecretCell`, `src/world/secret-room.ts`, issue #414): one pick among the cells of the plan that no room uses. Drawn after everything else on the floor and read by nothing else, and the room is carved inside that cell only, so every other block of every floor is unchanged; `GEN_VERSION` was not bumped (owner, 2026-11-28) and the world pin of `tests/roots-easy.test.ts` was re-recorded |
| `fork('tree', story, 'life')` | Structure | One `u32`: the seed of a grown story's flocks (`planStory`); every flock's count, seed, place and stops are `hash3` of it, so the order the player meets them changes nothing |
| `fork('habitats')` | Structure | One `u32` at run start: the seed of the outer biomes' flocks (`biomeFlock`): each 44-block cell's roll, kind, seed and place are `hash3` of (seed, cell). Flocks move by `hash3` of their own seed, never `fx` |
| `fork('floor', k, 'space')` | Structure | Which room may spread into each empty cell of floor k (`allotSpace`), drawn before any room's layout |
| `fork('boss', 'life', id)` | Structure (read at spawn) | Boss `id`'s life factor, uniform in [0.7, 1.5) (`bossLifeFactor`, issue #315): its life is `bossHp(floor) × 1.3 × factor`. Each spawn makes a fresh fork, so it moves no stream; the structure and the golden hash are unchanged, so `GEN_VERSION` is not bumped |
| `fork('plan', k, 'challenge')` | Structure | Whether floor k keeps a challenge room (`CHALLENGE_ROOM`) and which |
| `fork('floor', k, 'room', i, 'wave', visit, wave)` | Runtime | A challenge room's wave (`pickWave`); above difficulty 1 the same fork adds projections after the wave, as for a roster |
| `fork('floor', k, 'room', i, 'challenge', visit, wave)` | Runtime | The reward for clearing that wave |
| `stream('guard')` | Runtime | Each Sanctuary sitting's duration and one randomly selected guidance line per part |
| `fork('elements')` | Runtime | One seed for the element simulation: each fire-spread roll is `hash3(seed, cell, tick, side)`, stateless, so one fire never changes another's luck. Template elements (pools, flames) are fixed by the template and draw nothing |
| `fork('floor', k, 'room', i, 'clear')` | Runtime | Room i's clear reward: one uniform `u`, then luck reweights the table against it |
| `fork('floor', k, 'room', i, 'rooted', seq)` | Runtime | Whether a projection spawns rooted (`rootedChance`, first bestiary draft §4.3): `seq` as for parts; a rooted one rolls its parts once more on `fork(…, 'part', seq, 'rooted')` |
| `fork('floor', k, 'room', i, 'tier', seq)` | Runtime | A projection's colour tier (`spawnTier`, `tierChances`, [TIERS](../design/built/projections/TIERS.md)): one uniform `u`, Red below its chance, Yellow in the next band. `seq` as for parts. Projections and bosses roll; creatures and the Shadow draw nothing. The run's difficulty (#352) widens the bands, never moves `u`, so a higher level never lowers a spawn's tier |
| `fork('floor', k, 'room', i, 'summon', seq)` | Runtime | Where a summon of the Shadow opens its omen (`nearCell`, issue #372): one seeded cell 1.5 to 4 blocks from it. `seq` is the room's spawn count, as for every omen, so the summon then rolls its own `rooted`, `tier` and `part` forks. Which friend comes and when are not random: the tally's order in turn, and `wobble` on the Shadow's id for the gap |
| `fork('floor', k, 'room', i, 'part', seq)` | Runtime | The parts a released projection leaves (`rollParts`): `seq` is the room's spawn count when its omen opened, so each projection has its own roll and `stream('drops')` is untouched |
| `fork('item', id, copy)` | Runtime | One held copy of an item: `api.rng()` inside its hooks (kept across inventory rebuilds) |
| `stream('drops')` | Runtime | Enemy and crate drops (`rollCrate`) outside floor 0 (a floor-0 crate takes `fork('floor', 0, 'roots', 'crate', x, y, z)`); The Listener's guaranteed heart-offer reward, rolled when accepted (15% max-health practice, 75% special hearts, 10% double red hearts); the gifts of the Mender, the Star-reader and the other messengers and dwellers, each from its own weighted table |
| `stream('gifts')` | Runtime | A friendly creature's one-time 7.5% special-heart roll (any floor since #102) when it first reaches three times its birth size; independent of Listener reward rolls |
| `stream('guard')` | Runtime | The Sanctuary's sitting duration and one sampled guidance line per part; independent of its loot reward. A Sanctuary on floor 0 takes `fork('floor', 0, 'roots', 'guard', x, y, z)` instead |
| `fork('floor', k, 'hearts')` | Structure | Floor k's chance of each rare kind of heart, uniform in its range (`floorHeartChances`, issue #31): blue, stone, blood, star, berserker, in that order. Read by each heart roll, never drawn on a stream. The surface uses floor 0's chances, not halved. On floor 0 the star's chance is halved before the roll (`heartChancesOnBand`, owner 2026-11-12; the red takes the difference) |
| `stream('hearts')` | Runtime | The kind of each heart pickup as it is added (`rollHeart` on the `heart` table built from the floor's chances), so the kind never moves `stream('drops')`. A heart added on floor 0 takes `fork('floor', 0, 'roots', 'heart', n)` instead (`n` counts the floor-0 hearts rolled this run) |
| `stream('loot')` | Runtime | Runtime item draws (never reserved items), including the quick or meditated reward from Sanctuary chests on floors 1 to 9. Floor 0's Roots chests and Sanctuary draw from their own forks (below) |
| `fork('floor', 0, 'roots', 'open', x, y, z)` | Runtime | A free chest of the Roots, when opened: its number of draws, each draw's kind and its practice (`rollChestContents`, REWARDS §5). One fork per chest, which opens once |
| `fork('floor', 0, 'roots', 'gift', x, y, z)` | Runtime | The practice a Sanctuary chest of floor 0 gives (the Roots' gift and the second Sanctuary), drawn in the reward's band. One fork per chest |
| `fork('floor', 0, 'roots', 'guard', x, y, z)` | Runtime | The sitting durations and guidance lines of a Sanctuary on floor 0: one stream per chest, continued across a "not now" |
| `fork('floor', 0, 'roots', 'crate', x, y, z)` | Runtime | A crate broken on floor 0: its drop (`rollCrate`) at the Roots' chance. One fork per cell |
| `fork('floor', 0, 'roots', 'heart', n)` | Runtime | The kind of the n-th heart added on floor 0 this run (`n` counts from 0) |
| `fork('floor', 0, 'roots', 'practice', i, 'again', n)` and `fork('floor', 0, 'roots', 'altar', 'again', n)` | Runtime | A Roots pedestal's new practice, when the player takes the practice it showed from elsewhere (`n` counts the takings of that pedestal) |
| `stream('ai')` | Runtime | Enemy decisions: the rest a projection takes after a Self-Efficacy scare, 5 to 10 seconds, drawn when it is scared (`frightenProjection`, `src/core/fear.ts`) |
| `fork('wind', n)` | Runtime | The wind above the crown in its n-th 3-second period (`Wind`, `src/game/wind.ts`, issue #373; [ENTITIES.md](ENTITIES.md) "Forces in the air"): period 0 draws one uniform angle (`next()`), each later period one turn from the angle before, uniform in [60°, 300°] (`range`). `n` is `floor(t / 3)` of the wind's own clock, which starts at 0 each run, so the same seed gives the same winds at the same run times. One fresh fork per period: it moves no stream, draws nothing at run start and leaves the structure and its golden hash unchanged (`GEN_VERSION` is not bumped). Reading an earlier period again re-derives the same angles from the same forks |

`fork()` returns a **fresh** RNG: same path, same numbers, whatever happened before. Call it **once per decision site** and draw from it in order; calling it twice for the same path is a bug (the second "roll" repeats the first). Paths are hashed part by part with the root as the hash seed (`hashPath`): no string building, no concatenation collisions, no correlation between nearby roots; non-integer number parts throw. Per-voxel values use `hash3` with a seed from a fork (no allocation).

## 5. Weighted tables (`src/core/tables.ts`, `src/content/tables/`)

```ts
export const ROOM_CLEAR = table<PickupKind | null>('room-clear', 'runtime', [
  { value: 'heart', weight: 3, luck: 0.25 },
  { value: 'bomb', weight: 2, luck: 0.25 },
  { value: 'key', weight: 2, luck: 0.25 },
  { value: null, weight: 7 },
]);
ROOM_CLEAR.roll(rng, { floor, luck });   // or pickU(u, ctx) against a pre-drawn uniform
```

- Entries: `value`, `weight`, optional `minFloor` / `maxFloor`, and `luck` (runtime tables only: weight × (1 + luck × factor)). Structure tables ignore luck.
- Tables today: `ROOM_CLEAR` (runtime), `ROSTER` and `QUIET_ROOM` (enemy rosters by floor), `ROOM_MOOD` and `DECOR_SLOTS` (rooms), `ROCK_THEME` (floors), `CHEST_CONTENTS` (stub for the elements plan), and the Listener/creature reward tables in `heart-gifts.ts`. All are listed in `src/content/tables/index.ts` and validated by tests.
- Items change runtime outcomes through the existing events (`roomClear.drops`, `enemyDeath.drops`, `blockLoot.drops`). They never change structure: if an item ever needs to, it will act when the room or pedestal is revealed, not at carve time.

## 6. What varies per run

| Domain | Variety |
|---|---|
| Floors | Four plans (8–11 rooms each), special rooms on dead ends, a vault when there's a third dead end |
| Rock | Per-run noise; each floor rolls a theme: plain, earthy (more dirt pockets), veined (more ore), hardened (more deepstone) |
| Rooms | 19 templates (6 new with decor slots), mirrored on X/Z, a **mood** per normal room (sparse, normal, cluttered, reinforced) that biases its **decor slots** (`?` crate, `~` dirt/stone/ore, `!` ore/obsidian); reinforced rooms harden their obstacles (never the shared walls) |
| Projections | Rosters from weighted tables per floor (budget 2 + floor; some rooms are quiet) |
| Practices | Every pedestal reserved per run from weighted pools; vaults favour quality-4 practices |
| Rewards | Room-clear rewards pre-rolled per room; enemy drops |

## 7. Item pools

At run start every treasure, vault and boss room of every floor gets its practice **reserved** (boss rooms from the `boss` pool; their practice only appears once the boss is overcome) (in floor and room order, from `fork('reserve')`). Runtime draws (`drawRuntime`, on `stream('loot')`) only take items that are neither reserved nor taken, so nothing the player does can change a pedestal. If the player already holds a reserved practice when its floor activates, that pedestal gets a runtime draw instead. An exhausted pool falls back to the treasure pool, then any unused item, then any item: a pedestal is never empty. `GEN_VERSION` 15 added fifteen practices, so the same seeds reserve different ones; `GEN_VERSION` 24 added Dr. Launcher to the treasure pool, with the same effect. `GEN_VERSION` 38 added Waymark to the vault and boss pools, so the same seeds reserve different vault and boss practices; the floor 0 pins are unchanged. Irimi moved from quality 3 to 4 (issue #261), which takes it out of the Roots' gift pedestals (capped at quality 3), so the same seeds reserve different practices on floor 0.

## 8. Guarantees (tests, `tests/rng.test.ts`)

1. Seed codes round-trip every root; spaces, dashes and case are normalised; >95% of single-character typos are rejected.
2. `fork` is a pure function of (root, path); paths don't collide by concatenation; non-integer parts throw.
3. The same seed builds the same ten floors (voxels, rooms, moods, rosters, pedestals); a golden test pins seed 0xBEEF's structure hash to the current `GEN_VERSION`.
4. Runtime randomness (runtime draws, removals, every stream, item forks) never changes the structure.
5. A room's layout doesn't depend on rosters or items.
6. Room-clear rewards don't depend on clearing order.
7. 200 seeds give 200 different runs, every template and mood is used, and no practice takes more than 15% of the pedestals.
8. Every table has finite positive weights; rolls follow the weights; luck only affects runtime tables.
9. Only `core/fx.ts` calls `Math.random`; structure code never imports `fx`.

## 9. Later

- Golden hashes of fixed seeds once content freezes (the first public build), not before.
- A daily seed; marking runs started from a typed seed once meta-progression exists.
- Enemy decisions on `stream('ai')` when behaviours gain randomness.

## 10. Offline tools

The Sanctuary's voice clips (`scripts/meditation-voice/gemini.py`, `public/audio/meditation/`) are made once, offline, with Gemini's speech model (before issue #381, with Chatterbox in `generate.py`, seeded). Gemini's speech output is not seeded. This is build tooling, not game randomness: no game path draws from it, and the game plays the committed clips.
