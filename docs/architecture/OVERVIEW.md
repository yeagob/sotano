# Architecture overview (as of M1.5)

How the code that exists today is organised. For the target architecture and the reasoning behind it, see [../research/TECHNICAL.md](../research/TECHNICAL.md); for the game itself, [design: DESIGN](../design/built/story/PILLARS.md). Topics with their own page: [ITEMS.md](ITEMS.md) (items, synergies, safety layers), [ROOMS.md](ROOMS.md) (floor plans, templates, doors), [ENTITIES.md](ENTITIES.md) (health, bombs, enemies, pickups, stacked floors), [ELEMENTS.md](ELEMENTS.md) (planned: fire, water, lava, chests, furnaces).

## Module map

```
main.ts ──► Game (game/game.ts) ── owns everything, runs one frame at a time
             │
             ├─ core/        engine-agnostic rules: event bus, RNG, stats, damage
             ├─ items/       item machinery: types, Inventory, ItemPools, validate (safety layer 1)
             ├─ enemies/     enemy types, behaviour factories, per-room flow field
             ├─ content/     data: materials, room templates, items (one file each), synergies,
             │               enemies (one file each), atlas layout
             ├─ world/       voxel storage + element layer, floor plan, stacked dungeon (carve, holes),
             │               element simulation, meshing worker (blocks and elements)
             ├─ physics/     voxel raycast, box-vs-grid collision, loose cubes and bombs
             ├─ combat/      intentions (the player's projectiles), intention polarity, weapons, blasts, the touch router (SKY.md §5.7)
             ├─ entities/    player, doors, pickups, enemies (system)
             ├─ input/       actions bound to keyboard + mouse, gamepad and touch (input/README.md)
             ├─ render/      atlas, item icons, chunk meshes, hands, loose cubes, cracks, particles
             ├─ audio/       synthesised sound effects
             ├─ sandbox/    the creative room and the lab: scenarios, their carving, reports, `S.sb`
             ├─ i18n/        localization: t(), number formats, catalogs (en source, es), content
             │               texts by id, language detection and the static HTML
             └─ game/        event catalogue, HUD (inventory window, banners, counters), game loop
```

`core/`, `items/`, `enemies/` (except nothing), `content/`, `world/`, `physics/` and `i18n/` (except `i18n/dom.ts`) never import three.js or touch the DOM, so the rules are testable in Node and the mesher runs in a worker.

## Runs and floors

- `Game.newSandbox(scenario)` — the same start (`begin()`), but one sealed room from a scenario instead of floor 1, fixed steps and seeded cosmetics ([SANDBOX.md](SANDBOX.md)).
- `Game.newRun(seed?)` — a seed code (or a fresh crypto seed), `RunRandom`, the whole run planned (`planDungeon`) and every pedestal reserved, new `ItemPools`, a fresh dungeon world (rock column filled once), floor 1 carved and activated, floor 2 carved, counters reset (1 bomb, 3 hearts), empty inventory.
- `carve(k)` — carves floor *k* one floor ahead of the player (per-floor RNG; pedestal items drawn now). `activate(k)` — adds its doors, pedestals and keys ("the next floor loads"), on entering the boss room above or digging into its band.
- `trackPlace()` — derives `depth` from the player's height; going deeper than `maxDepth` activates that floor, carves the next one, clears deferred chain reactions and emits `floorEnter`. Entering a boss room schedules its hole to open.
- See [ENTITIES.md §1](ENTITIES.md#1-stacked-floors-worldfloorts).
- **The save and the Roots' walls** (#147 D1). `main.ts` reads the save record once (`loadMeta(browserStore)`) and passes it with the browser store to `new Game(canvas, seed, { meta, store })`; without it the game plays on a record in memory that is never written. `begin()` ends the previous run first (`endRoots`: the page advances at most once, is saved at once and emits `pageReached`), then makes the run's `RootsKeeper` (`game/roots-keeper.ts`, none in the sandbox). The keeper reads the page once, sets the layout (`easyRoots` from page 2 on, passed to `carve(0)`), and drives the walls through `WallSink`: `hangRoots` mounts the eleven rooms, the page stone and the mastery stone (the run's level in Roman numerals in the way-down room, `render/mastery-stone.ts`) and shows the shown page, `updateRoots` runs every frame and carves a room's panels only where `RootsBook` turns them (out of sight and outside the camera frustum). Rooms are named by `rootsRoomKey(gx, gz)`, never by `RoomInfo.template`.
- **Achievements and the Roots' mastery** (#147 D2). `begin()` reads the mastery level once (`achievements.mastery(meta)`, or the console's `S.mastery` in memory; the sandbox is level 0) and carves floor 0 with it. Each run's bus gets listeners for the five catalogue events (`bossOvercome`, `meditationComplete`, `brew`, `cook`, `pageReached`) that call `AchievementKeeper.track` (`game/achievement-keeper.ts`): an unlock or a count change is saved at once, and every unlock queues one notice. `frame()` shows the next notice on the Presence card with its kicker, only when the player is calm (`showAchievement`), and the toll waits while a card is queued or open. The queue is kept across runs, so a page achievement earned at a run's end shows in the next run. The Roots' practices are drawn at run start after the reservation (`game/roots-draws.ts`); the free chests draw from `ChestSpec.draws`; hearts, crates and the star chance read their band (`heartChancesOnBand`, `crateChanceInBand`). The sandbox and the lab track nothing (`keeper.live` is false).

## Frame order (`Game.frame` → `simulate`)

The simulation runs only while the mouse is captured, the inventory is closed and the player is alive (`S.game.simulateUnlocked = true` overrides the mouse rule for automated tests).

1. `Player.update` — look, walk, jump (`jump` event), land (`land` with `cause`), collision against voxels and closed doors.
2. `touchBlocks` — pressing against the blocks around you (feet, waist, head; never below) every 0.25 s emits `touchBlock` and wears them down by `crush` damage per second (armor counts).
3. `fire` — `IntentSpec` from stats, `fire` event, spawn (not while holding up a new item).
4. `tryPlace` / `throwTop` / `placeBomb` — right click, Q, E (`blockPlace`, `throw`, `drop`, `bombPlace`).
5. `Doors.update` — slide doors; sealed doors stay shut; `requestDoor` handles locks (`doorOpen`).
6. `DebrisSystem.update` — loose-cube physics, depenetration, bomb fuses (→ `explode`), tagged impacts (→ `debrisImpact`).
   Then `ElementSim.update` (10 Hz: flows, reactions → `materialReact`, fires catching → `ignite`), loose cubes in elements, and the player in elements (wade, swim, breath, burns; `elementEnter` / `elementLeave`).
7. `touchDebris` — `touchCube`: pick up, kick (`kick`), bombs are always kicked. Then `cubeStrikes`: a flying cube hurts the projection it hits, by its hardness and speed (`core/damage.ts` `cubeDamage`). A flying cube that hits another loose cube is queued by the debris physics (`DebrisSystem.clash`) and applied at the end of `debris.update` (`cubeClash`, #848).
8. `touchPickups` — keys, bombs, hearts (`pickupCollect`), pedestal items (`Inventory.gain` → banner, flash, hold-up).
9. `Intents.update` — move intentions; hit hostile projections (`actorDamage`), push cubes, damage voxels (pierce up to `pierceTier`; `phase` passes through blocks of any tier, damaging each). A positive intention never damages a block: it mends damaged ones.
10. Projections in elements (senses: speed, paced hits, `enter` reactions), then `Enemies.update` — behaviours (each chases its target: the nearest hostile actor of its room), flow-field steering, leash, contact between hostile actors of its room (`contact`, rate-limited), projectiles.
    Then queued explosions run (`BlastQueue`, 8 per frame) before deferred chain reactions.
11. `bus.flush()` — deferred chain reactions (64 per frame).
12. `trackPlace` — floors, rooms (`roomEnter`), boss-room hole.
13. `updateCombat` — seal rooms, materialise projections from the centre (`enemySpawn`), clear rooms (`roomClear`).
14. Visuals: pickups, particles, loose cubes, cracks, hands; then chunk remeshing and visibility, camera (bob + shake), fog, render world, clear depth, render hands, HUD.

## Core systems

### Event bus (`core/events.ts`, `game/events.ts`)

- `bus.on(type, { priority, source, id, fn })`; lower priority first: 0–99 modify, 100–199 cancel, 200+ side effects (no cancelling).
- `bus.emit(type, payload)` returns the payload as a context (mutable, `cancel()`).
- Safety: a throwing hook is logged and skipped; a hook slower than 4 ms is reported once; nested emits past depth 8 run without hooks; the deferred queue is capped at 5000.
- `bus.defer(fn, source)`, `bus.off(null, source)` (also purges pending calls), `bus.clearDeferred()`, `bus.dump()`, `bus.trace`.
- The full catalogue of events and what each one lets items change: [ITEMS.md §3](ITEMS.md#3-everything-is-a-stat-or-an-event).

### Stats (`core/stats.ts`)

`StatSheet` caches `computeStats(mods)`: base + adds, × multipliers, clamp to `STAT_LIMITS`, final overrides; a non-finite result falls back to the base value and is logged. `STAT_INFO` formats each stat for the HUD; `diffStats` feeds the pickup banner.

### Items (`items/`, `content/items/`, `content/synergies.ts`)

See [ITEMS.md](ITEMS.md). `Inventory.gain/lose/restore` → `rebuild()` reinstalls items (`item:<uid>`) and active synergies (`syn:<id>`); `ItemApi` is the facade items act through; `ItemPools` draws per run without repeats; `validate.ts` checks the catalogue at startup and in tests.

### Damage and health

`blockDamage(amount, material) = max(amount − armor, 10%)` (block damage is its own number: an intent's `mining`, an explosion's `damage`; see [ACTORS.md](ACTORS.md)); `Game.damageBlock` → `blockDamage` event → HP in `world.damaged` → `breakBlock` (`blockBreak`, with `source`) → loose cube, `blockLoot`. Actors ([ACTORS.md](ACTORS.md)): one `damageActor` (`actorDamage` in points; the player loses half-hearts, invulnerability, `death`), `heal`, `contact` (rate-limited), factions. `explode()` queues a blast (`BlastQueue`: 8 per frame, chains capped at 12 links, each with a `Cause`) that covers blocks, actors, cubes and chained bombs. Past the bus depth cap an event is cancelled (fail closed).

### Seeds and randomness (`core/seed.ts`, `core/rng.ts`, `core/tables.ts`, `core/fx.ts`)

See [RNG.md](RNG.md). A 32-bit root shared as an 8-character code; structure from path-derived forks decided at run start (`planDungeon`, pedestal reservation) and at carve time (per-room forks); runtime streams for drops and procs; weighted tables for every choice; cosmetic randomness only through `fx`.

## World (`world/`)

- `VoxelWorld` — `Uint8Array` of materials, an element layer `elem` (water, lava, fire; [ELEMENTS.md](ELEMENTS.md) §9), sparse `damaged` HP, dirty 16³ chunks (blocks and elements apart), `version` and `elemVersion` counters, and `terrain`: the read-only ground outside the array (the surface and its mountains).
- `elements.ts` — the element simulation (active cells, 10 Hz, budgeted; [ELEMENTS.md](ELEMENTS.md) §10).
- `elem-mesher.ts` — water and lava surfaces sloped from their levels, fire quads; runs in the meshing worker.
- `floorplan.ts` — Isaac-style plans from any start cell, with a fallback. See [ROOMS.md](ROOMS.md).
- `floor.ts` — the stacked dungeon: `createDungeonWorld`, `carveFloor`, `openHole`, `floorY`, `bandOf`, `roomOrigin`, `cellOf`.
- `mountains.ts` — `Mountains`: the surface round the tree and its ring of mountains, a formula of the seed with exceptions, materialised per chunk into the sky's `ChunkCache` and read for every cell outside the dungeon array ([LEVELS.md](LEVELS.md) §13).
- `mesher.ts` / `mesher.worker.ts` — visible faces, per-vertex AO and face shade baked into vertex colours, in a worker. The worker is downloaded once and passes from one run's `ChunkRenderer` to the next, which skips the replies still owed to the previous one, so a new run needs no network. If the worker fails to load or crashes, the renderer meshes on the page, 12 ms per layer and frame ([#1269](https://github.com/yeagob/sotano/issues/1269)).

## Physics (`physics/`)

- `raycast.ts` — Amanatides–Woo DDA (intentions, placement).
- `voxel-collide.ts` — axis-by-axis box movement in substeps (player, enemies).
- `debris.ts` — loose cubes without a physics engine (Joel-gift approach): typed arrays in a 2000-slot ring (1000 on touch devices), per-column hash so piles stack, **depenetration** (a cube overlapping anything solid is pushed to the nearest free spot), a **separation pass** (cubes that moved are pushed apart from overlapping neighbours along the axis of least overlap, stacked when the overlap is vertical, never into walls, and re-checked until clear), visual-only tumbling, **bomb fuses** (pinned slots), tagged impacts, and **stuck cubes** (#42): a cube spinning fast in place for a full second gets an upward push; after the third push, a cube still spinning fast in place is removed. **Coming to rest beside other cubes** (#103): two cubes overlap only past a 1 mm contact slop, so cubes left exactly at the separation distance (a float32 hair under it) are touching, not overlapping, and are not woken every frame; a falling cube is supported by any resting cube the separation pass would stack it on (the same 0.98-edge footprint, searched in every column under the cube, not only the column of its centre), so a cube on the edge of another lands instead of hovering; and settling keeps the cube's own heading instead of drawing a random yaw, so a cube that is woken and settles again in a jam does not turn. ≈4 ms per frame for 2000 moving cubes.

## Entities (`entities/`)

- `actors.ts` — `Actor`, `ActorRegistry` (one id space per run), `HALF_HEART`, `ContactGate`, factions and `hostile()`.
- `player.ts` — the player actor: the 0.6 × 1.8 box, hand stack (`carry`), keys, bombs, `hp` in damage points (a heart is 8, drawn in quarters), invulnerability.
- `doors.ts` — Doom-style sliding slabs per floor; locks; **sealing** for combat; `unlock`.
- `pickups.ts` — keys, bombs, hearts (fall and settle) and pedestal items (icon sprite + glow).
- `enemies.ts` — the projection system: materialise, behave, steer by flow field, leash, contact, projectiles, dissolve. Definitions in `content/enemies/`, behaviours in `enemies/behaviours.ts`.

## Rendering (`render/`)

- `atlas.ts` paints block and door textures. `umbral-materials.ts` finishes the atlas deterministically while preserving each pattern. The world, held blocks, loose cubes and inventory use the finished textures.
- `icons.ts` — item icons from their 12×12 pixel art, with outline and highlight; sprite textures; the glow sprite; quality stars.
- `chunks.ts` — worker meshing, versioned replies, visible-range culling by height. A broken block's own chunk and its rim neighbours are meshed on the main thread in the break frame (`remeshNow`, the edge list of `VoxelWorld.keysAround`), so the block is gone at once; every other change still goes to the worker, because a block the player did not break can wait a few frames.
- `room-dressing.ts` and `dressing-plan.ts` dress each carved room: one to four wall fire lamps (the room light's sources), soot above them and moss in the corners of damp rooms (no dirt on the joins). The plan is pure and hashed from the room's own tiles (no run stream, no blocks written), and the renderer is built in `Game.addFloor` and updated each frame below ground (#502).
- The doorway arch glow (formerly `arch-light.ts`) was removed on 2026-12-06 at the owner's request, because the new room lighting replaced it. Doorway frames use the ordinary atlas lookup again.
- `debris-view.ts` — all loose cubes in **one** instanced mesh (per-instance atlas tile in the shader); crack overlays.
- `hands.ts` — cube arms in their own scene; top block in the left hand, the next one in the right; **hold-up** animation for new items, and for the parts, flasks and meals taken up or crafted (`holdUp`, called from `touchPickups`, `give`, `cookAt` and `hitLab`).
- `flying-companion.ts` — the Friendship or Teachers companion in the world: its icon and halo at the place `game/companion-flight.ts` gives it each frame (`Game.flyEscort`, after the hands); the echo leaves from there (issue #994).
- `particles.ts` — cube particles for splashes, chips, spawns, explosions.
- `dynamic-lights.ts` — the practices' and the intentions' light: a pool of eight light slots (uniforms `dynamicLightPos` and `dynamicLightCol`) that the chunk and door materials read in their shader, chosen per frame from the candidates by `selectLights` (energy over distance). `Game.updateDynamicLights` feeds it; `DynamicLights.attach` chains onto a material like the room light (`room-light.ts`) does (DECISIONS §15.1). `player-light.ts` is the player's own near light (issue #619): one more candidate, faint and warm, below ground where the room light is on and no fire reaches the spot (`RoomLight.firelight`); LIGHTING.md §5.

## HUD (`game/hud.ts`, `index.html`)

Isaac corner (hearts, bombs, keys, item icons), hand slots, minimap (with an arrow in your room: where you stand, and where you look; on the surface a window that follows you, with N/S/E/W letters round it: `followView` in `minimap.ts`; above the ground a round map of each story of the giant tree and each floor of the sky, `src/game/round-map.ts`) and floor, debug readout, the **pickup banner** (icon, quality, description, plain effect, inspiration, every stat change, new synergies; it stays until you click, and that click doesn't fire) with a coloured screen flash, damage vignette and screen shake, toasts, the **inventory window** (Tab: practices with icons and details, synergies and states of being with progress, all stats; pauses and releases the mouse), the pause card (with the **language selector** and the **build version**) and the **death screen**.

**Build version.** `vite.config.ts` defines `APP_VERSION` as `v<package.json version> · <YYMMDDHHmm>` (UTC build time), so every build and deploy shows a new number at the foot of the landing and the pause card. Declared in `src/version.d.ts`, shown in `main.ts`, checked by `tests/version.test.ts`.

**Graphics settings.** The pause card's first column holds a Graphics section (`#graphics` in `index.html`) whose settings are the field of view, the **Brightness** bar (issue #906: −50 to +50 in steps of 5, starting at 0, or at +15 on a touch device until the player moves it; saved as the optional `brightness` field of `the-roots.settings`, with no version bump; `defaultBrightness` and `brightnessOf` in `src/game/settings.ts`, the curve in `src/render/brightness.ts`, LIGHTING §3), and two light switches, **Practice light** and **Intention light** (`practiceLight`, `intentionLight` in the same record; `Game.toggleLight`, `Game.saveGraphics`, both on by default and read as on when a record lacks them). Practice light also gates the friends' light (allies, presences, peaceful creatures: `src/render/friendly-light.ts`). The field of view: the world camera's vertical angle, 70° to 100° in steps of 5, default 75 (the ledger's range, DECISIONS §10.4). `src/game/settings.ts` owns the range (`clampFov`, `stepFov`), applies it to a camera (`applyFov`: sets `fov` and rebuilds the projection) and keeps it in the browser under `the-roots.settings` (`loadSettings`, `saveSettings`, through the same never-throwing `localStore` as the meta record in `game/meta.ts`). `Game.setFov` applies, shows and saves it, with a short tick (`sfx3.fov`); the bar's `input` event reaches it through `Hud.onFov`, the − and + buttons through `Game.act('fov-down' | 'fov-up')`, and the arrows or the d-pad through `navigate` while the menu shows. Only the world camera changes: the hands keep their own camera at 60°, the crosshair and the HUD are screen-space, collisions use the player's box, and a tap's placement ray is unprojected through the current camera. At 100° on a 21:9 screen the near plane's corner stays 0.16 blocks from the eye, inside the player's 0.18-block headroom and 0.3-block half width, so a wider view never opens a wall or a ceiling (`tests/settings.test.ts`).

**Landing footer.** Beside the build version sit two small pixel icons, both opening in a new tab: a **bug** (`#overlay .bug`), which opens a new issue from the bug report template on GitHub, so players can report what they find; and the **coffee** (`#overlay .coffee`), the support link. Their pixel art is drawn at start from `HudIcon` rows (`src/game/landing.ts`), and their labels come from `intro.bug` and `intro.coffee`.

**News panel.** `news-panel.ts` opens a release's announcement over the menu when `NEWS_FOR` (`src/content/news/index.ts`) names the build's version; `main.ts` asks once, after the title's first frame. The text is Markdown drawn by `news-markdown.ts` ([NEWS.md](../design/built/feel/NEWS.md)).

Every player-facing word goes through `i18n/` ([LOCALIZATION.md](LOCALIZATION.md)): `hud.toast(key, params)` takes a message key, item texts come from `itemText(def)` and friends, numbers from `fmtNum`. Changing language calls `Hud.relocalize()`, which redraws every surface on screen from its last inputs. The debug readout stays English on purpose.

## Debug console

The debug readout is off by default; **F3** toggles it. **`?gallery`** opens the art review page instead of the game (`src/debug/gallery.ts`): `?gallery=materials|items|enemies|pickups|chests|hud|palette`, `&filter=grey|deutan|protan|tritan|silhouette`, `&angle=35`, `&id=critic` (docs/art/ART-GUIDE.md §13, §15). **`?sandbox[=scenario]`** opens the creative room, with its own console `S.sb`; `&lab` runs the scenario's script and prints its report ([SANDBOX.md](SANDBOX.md)). **`?test`** adds the test bench, a panel with god mode, a jump to any floor or the sky deck, every practice and a floor-by-floor guide (`src/debug/test-bench.ts`, `src/debug/test-panel.ts`, `Game.debugFloor`; [TEST-BENCH](../testing/TEST-BENCH.md)).


`window.S` in the browser console:

| Call | What it does |
|---|---|
| `S.give('taoteching')` / `S.lose(id)` | Gain / lose an item (`S.items` lists them) |
| `S.stats()`, `S.synergies()`, `S.hooks()`, `S.trace()` | Inspect stats, active synergies, every hook per event, which hooks touched an event |
| `S.hold('crate', 'obsidian')` | Set the blocks in your hand |
| `S.keys(n)`, `S.bombs(n)`, `S.heal(n)`, `S.hurt(n)` | Counters and health (through the normal events) |
| `S.heart(kind)` | Drops a heart of that kind (`red`, `blue`, `stone`, `blood`, `star`, `berserker`) in front of the player |
| `S.god()` / `S.god(false)` | Invulnerable |
| `S.floor()` | Open this floor's hole and drop into the next |
| `S.enemies()`, `S.room()` | Live projections; the current room |
| `S.charm()` | The nearest projection becomes an ally |
| `S.seed()`, `S.restart('ABCD-EFGH')` | This run's seed; replay one (no argument: fresh) |
| `S.tp(x, y, z)`, `S.debug(false)` | Teleport, hide the readout |
| `S.lang('es')` | Switch language (not remembered) |
| `S.game` | The whole `Game` |

URL parameter `?seed=123` picks the seed; `?lang=es` picks the language.

### Development logs (`src/debug/devlog.ts`)

Development builds and the `develop` branch print one console line per event a developer edits layouts and content by, prefixed `[devlog]` and always in English (not in `i18n/`, which is for players): `item picked up: <id>`, `room entered: <template> (room, type, first visit or revisit)`, `monster spawned: <monster>`, `monster died: <monster> at (x, y, z), caused by <damage kind> from <source>`, `item dropped: <heart, key or bomb> from <monster, block or room reward>`, `alembic (x, y, z): feed <hand item> -> <result>` and `intention <polarity> -> <result>`, `kitchen (x, y, z): cook <hand item> -> <result>`, `chest (x, y, z): opened for N key(s), contents <items>`.

**The gate** is `devlogEnabled(dev, branch)`: on when `import.meta.env.DEV` is true or the branch is `develop`; off in release builds and on `main`. The branch is the build-time constant `DEVLOG_BRANCH`, set in `vite.config.ts` from Vercel's `VERCEL_GIT_COMMIT_REF` (then GitHub's `GITHUB_REF_NAME`), and empty, so off, when neither is set. Vercel's `develop` preview prints the lines; the production build of `main` does not. With the gate off, `attachDevlog` installs no hooks at all.

The bus hooks (priority 250, after every payload change, so a line shows the final drops) cover `itemGained`, `roomEnter`, `enemySpawn`, `actorDamage` (it remembers what last hurt a monster), `actorDeath`, `blockLoot` and `roomClear`. The alembic, kitchen and chest lines are written where the game acts, since the bus has no event for their results. Each run makes a new bus, and the hooks attach to it again.

## Tests (`tests/`)

Vitest, Node, no rendering (102 tests):

- `core.test.ts` — event bus, RNG, stats, block damage.
- `world.test.ts` — templates, mesher, DDA, collision, plans (one start/treasure/boss; from all 49 start cells), stacked dungeon (doorways, global room ids, bands), the hole landing in the next start room.
- `suffocation.test.ts` — a projection entombed in blocks loses 2 points a second and dies, a freed one stops taking ticks, a ghost, a creature and a boss take none, armour does not reduce a tick, and the cause is named in both languages (#480). `suffocation-game.test.ts` runs the tick through a whole Game's `actorDamage` (cancellable by items) and its death path.
- `sealed-room.test.ts` — no room stays sealed with nothing to fight (#301): a shut Avoidance peeks again, a body caught in blocks is freed (never through a wall), a cell a body stands in takes no block, and the watchdog's 2 s beat releases a room's projections only when none of them can be reached (buried, fallen; never a ghost, one still forming, an ally or the dead).
- `debris.test.ts` — falling, resting, stacking, ring reuse, despawn, tagged impacts, cubes spawned at one spot repelling each other (and never into walls), a stuck cube that gets three pushes and is then removed (#42), cubes beside other cubes that always come to rest (#103: two cubes that just touch, a cube on the edge of another, two cubes jammed in a sealed cell), 2000 cubes.
- `items.test.ts` — catalogue integrity, inventory invariants (no residue, synergies, suppression, tag counts, `onGain` once, throwing hooks, serialize/restore), pools, the **contract** (every event emitted, every stat read).
- `rng.test.ts` — seed codes, fork purity, determinism (same seed, same ten floors), a golden seed hash per `GEN_VERSION`, practices lasting ten floors, isolation (runtime randomness never changes structure), pre-rolled rewards, variety over 200 seeds, tables, and the randomness discipline (only `core/fx.ts` calls `Math.random`).
- `sandbox.test.ts` — every sandbox scenario validates and carves the same room twice; a scenario's rows land where it says, sealed by its shell. The scripted runs themselves are `npm run sandbox -- --check` (headless Chromium, [SANDBOX.md](SANDBOX.md) §4).
- `devlog.test.ts` — the gate (on in development and on `develop`, off in release and on `main`), no hooks when off, one line per logged event.
- `helpers.ts` — builds a whole run's structure like `Game.newRun`, for tests.
- `i18n.test.ts` — every locale has every message with the same placeholders; every item, synergy, enemy and material translated, no stale ids; translated effect lines keep English's numbers; no empty strings or markup; fallback, plurals, number formats, language detection; every damage source names a cause; the language never changes a run.
- `controls.test.ts` — every action mapped on keyboard and mouse, gamepad and touch with its Minecraft, Noita and Isaac references; no shared input in one context; a world tap and a half turn are live in play; a `none` touch control is reached through another; touch glyphs exist; every control row and prompt has its words per device.
- `synergy-matrix.test.ts` — **safety layer 3**: every item alone and every pair (378 combinations) under every event: no errors, finite stats in limits, chain reactions settle; the catalogue validates; NaN modifiers are neutralised.
