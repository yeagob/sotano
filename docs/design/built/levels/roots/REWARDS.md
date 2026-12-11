# What the Roots give, by mastery level

Up: [the Roots](README.md) · Status: built (issue #147; the table is `src/content/tables/roots-mastery.ts`). The rules are the owner's: decision 9 of issue #147, and the corrections of 2026-11-12: level 0 gives exactly one key or one bomb; "five times lower" is the chance a crate gives anything; the Roots' two practices never change; an extra guaranteed practice from level 10 and a second from level 25; steps through level 40, the four page achievements being added on the same day; step lines in stars). Owner, 2026-11-12, later the same day: **star hearts are halved** (of little use in the Roots): only the first star heart is ever laid, and the step that would give a second gives a second blood heart; a repeated heart kind has its own line ("One more … heart", §7); the free chests draw three to five from level 70. Mastery itself is in [MASTERY](../../progression/MASTERY.md).

The Roots read one number when a run starts: the mastery level, 0 to 100. Everything below is a pure function of that level and the run's seed. It changes only floor 0's own sources; every other floor, and the surface, keep their numbers.

## 1. What the Roots lay

| Source | At level 0 (`src/world/floor.ts`, `src/content/tables/`) | With mastery |
|---|---|---|
| The Sanctuary chest (`roots-gift`) | Free, under the Boundary. Quick reward: a practice of ★ to ★★; a finished meditation: ★★★ (the ★★★ to ★★★★ band capped at ★★★ on the Roots) | **Unchanged at every level** |
| The way-down pedestal (`roots-door`) | A practice of up to ★★★★ from the treasure pool, reserved at run start (`pedestalSlots`) | **Unchanged at every level** |
| Loose loot | One key **or** one bomb, on a free tile of a lesson room (`floor/0/roots/oneof`, `…/key`, `…/bomb`) | From level 1 the table's counts, more later |
| Crates | The 28 crates of `roots-crates`. A broken crate gives something with the floor's chance, drawn per seed uniformly in **0.10 to 0.30** (`CRATE_DROP` 0.3, `CRATE_DROP_MIN` 0.1, `floorCrateChance`); a key (3), a heart (3) or a bomb (2) by weight. Crates never hold practices | The chance times a factor: level 0 is five times lower |
| Hearts, chests, extra practices | None | Grow with the level |
| The player | Starts every run with one bomb | Unchanged |

"Poorer at level 0" applies only to the loose loot and the crates of the lesson rooms; the two practices of the Roots are the same at every level.

From level 7 the start room also holds the **Instant Camera**, floating over tile (2, 4). It is not a step of the table below and draws nothing from the seed: the game lays it after floor 0 is built, so the table, the call and `GEN_VERSION` are unchanged ([PHOTOS](PHOTOS.md#1-the-practice-and-where-it-lies)).

## 2. The table

Each row is the level at which something changes. Every step is kept at every higher level (monotonic). Levels 1 to 40 each bring one named step (77 achievements exist); level 30 brings two (the Book of Secrets, and crates). From 41 to 100, the crate factor grows a little every level and a few larger steps come on top.

| Level | What the Roots gain | Keys | Bombs | Hearts lying loose | Free chests | Crate factor | Extra practices |
|---|---|---|---|---|---|---|---|
| **0** | Poorest | one key **or** one bomb | | none | 0 | 0.2 | 0 |
| 1 | A key and a bomb both | 1 | 1 | | | | |
| 2 | Crates give more | | | | | 0.3 | |
| 3 | A red heart | | | red | | | |
| 4 | A chest that needs no key | | | | 1 | | |
| 5 | Crates give more | | | | | 0.4 | |
| 6 | A second key | 2 | | | | | |
| 7 | A blue heart | | | + blue | | | |
| 8 | Crates give more | | | | | 0.5 | |
| 9 | A second bomb | | 2 | | | | |
| 10 | **A practice waits on a pedestal** | | | | | | 1 |
| 11 | Crates give more | | | | | 0.6 | |
| 12 | A second free chest | | | | 2 | | |
| 13 | A stone heart | | | + stone | | | |
| 14 | A third key | 3 | | | | | |
| 15 | Crates give more | | | | | 0.7 | |
| 16 | A second red heart | | | + red | | | |
| 17 | A third free chest | | | | 3 | | |
| 18 | Crates give more | | | | | 0.8 | |
| 19 | A third bomb | | 3 | | | | |
| 20 | A blood heart | | | + blood | | | |
| 21 | Crates give more | | | | | 0.9 | |
| 22 | A fourth key | 4 | | | | | |
| 23 | A fourth free chest | | | | 4 | | |
| 24 | Crates give as on every other floor | | | | | 1.0 | |
| 25 | **A second practice waits on a pedestal** | | | | | | 2 |
| 26 | A star heart | | | + star | | | |
| 27 | Crates give more than elsewhere | | | | | 1.1 | |
| 28 | A fourth bomb | | 4 | | | | |
| 29 | A fifth free chest | | | | 5 | | |
| 30 | Crates give more; **the Book of Secrets waits on a pedestal** (it opens the Recipe Book) | | | | | 1.2 | 3 |
| 31 | A fifth key | 5 | | | | | |
| 32 | A second blue heart | | | + blue | | | |
| 33 | Free chests give one thing more | | | | (2 to 4 draws each) | | |
| 34 | Crates give more | | | | | 1.3 | |
| 35 | A sixth free chest | | | | 6 | | |
| 36 | A toxic heart | | | + black | | | |
| 37 | A sixth key | 6 | | | | | |
| 38 | A fifth bomb | | 5 | | | | |
| 39 | A second stone heart | | | + stone | | | |
| 40 | A second blood heart (star hearts are halved: only the first is laid) | | | + blood | | | |
| 41 to 100 | Crates give a little more each level | | | | | +0.02 a level | |
| 50 | **The Roots' call** (issue #295, [CALL](CALL.md)): at every run start the keys, bombs, hearts, practices and free chests' contents fly to the player; the Sanctuary's practice still waits for its sitting | | | | | | |
| 60 | A third red heart | | | + red | | | |
| 70 | Free chests give one thing more again | | | | (3 to 5 draws each) | | |
| 80 | An altar in the start room | | | | | | + the altar (★ to ★★★) |
| 90 | The altar can hold the best | | | | | | altar ★★ to ★★★★ |
| **100** | A second Sanctuary | 6 | 5 | 11 | 6 (3 to 5 draws) | 2.5 | 3 + altar, and a second Sanctuary chest |

### At a glance

| Level | The floor (besides the Sanctuary chest and way-down pedestal, always there) |
|---|---|
| 0 | One key or one bomb; crates give something 2 to 6% of the time |
| 5 | A key, a bomb, a red heart, one free chest; crates 4–12% |
| 10 | Two keys, two bombs, red and blue hearts, one free chest, crates 5–15%, **one extra practice (Fartlek)** |
| 15 | Three keys, two bombs, red, blue and stone hearts, two free chests, crates 7–21%, one extra practice |
| 22 | Four keys, three bombs, five hearts (two red, blue, stone, blood), three free chests, crates 9–27%, one extra practice |
| 25 | As 22 with four free chests, crates 10–30% (as other floors), **two extra practices (Fartlek and Child's Pose)** |
| 30 | As 25 with five free chests, crates 12–36%, **three extra practices (Fartlek, Child's Pose and the Book of Secrets)** |
| 36 | Five keys, four bombs, eight hearts (two red, two blue, stone, blood, star, black), six free chests of two to four draws, crates 13–39%, three extra practices |
| 40 | Six keys, five bombs, ten hearts (two red, two blue, two stone, two blood, one star, one black), six free chests of two to four draws, crates 13–39%, three extra practices |
| 50 | Six keys, five bombs, ten hearts, six free chests, crates 15–45%, three extra practices |
| 100 | Six keys, five bombs, eleven hearts, six free chests of three to five draws, crates 25–75%, three extra practices, an altar up to ★★★★, and two Sanctuaries |

## 3. Crates

- The crate chance on floor 0 is `min(0.75, base × factor)`, where `base` is the per-seed chance of floor 0 (0.10 to 0.30, unchanged) and `factor` is the table's crate factor.
- **Level 0: factor 0.2, five times lower**: a crate gives anything 2 to 6% of the time.
- From level 41: `factor = 1.3 + 0.02 × (level − 40)`, so 1.5 at 50 and 2.5 at 100.
- The cap 0.75 keeps a crate from always giving: at level 100 the chance is 0.25 to 0.75.
- Five percent of eligible crate breaks give a potion or meal in the base reward slot: four percent food (a meal) and one percent a potion (issue #610), drawn by its tier with weights 3 and 1 for tiers 1 and 2; tier 3 never drops from a crate (issue #398). The remaining rate retains the key, heart and bomb weights. If the original mastery-adjusted drop rate is below five percent, the total rate is five percent, with no ordinary base pickups at that rate. Crates never hold practices.
- **Only crates broken inside floor 0's band** read the factor. Crates above the Roots (the surface counts as depth 0 for crates) keep floor 0's base chance without it.
- The crates are the 28 of `roots-crates`. No crate is added. In the easy layout (page 2 on) the same 28 stand stacked aside in `roots-crates-easy` ([EASY-LAYOUT](EASY-LAYOUT.md)); their count and the factor do not change.

## 4. The extra practices, the altar and the second Sanctuary

- **Extra practices (level 10: one; level 25: two; level 30: three).** Each is a practice floating over a pedestal block, in the open, like the way-down pedestal. The pedestal stands on a free tile of a lesson room (never a door approach, the centre or next to a marker), with nothing within three blocks above it (the pedestal rule of the validator), in a room that holds no other pedestal. The room and tile come from the fork `floor/0/roots/practice-spot`. The practice floats in the cell above the block (`rootsPracticeY`, `src/game/roots-draws.ts`), where a floor's own pedestal items float; the block's cell is the spot itself, so a practice placed inside it is never seen (issue #614). The same holds for the altar.

- **The two extra practices are fixed (issue #277).** The first, from level 10, is always **Fartlek** (run, hold Shift); the second, from level 25, is always **Child's Pose** (`balasana`, crouch). Once a player reaches level 10, every run's Roots offer the run on a pedestal; from level 25 they offer the crouch too. The table is `FIXED_PRACTICES` in `src/content/tables/roots-mastery.ts` (`at` is the level, `item` the practice, one row per extra practice in order); `rootsSites` (`src/game/roots-draws.ts`) gives the site its `fixed` item and `drawRootsItems` places it without a pool draw. Both are ★★, inside the band ★ to ★★★. Below the level nothing changes: at 0 to 9 there is no extra practice, at 10 to 24 only the first. A fixed practice still counts as drawn by the Roots (`drawn`), so no other Roots draw (the altar, a free chest, the Sanctuary) offers it again. Unlike a drawn practice, a fixed one may also be the reserved practice of a deeper floor's pedestal; once the player holds it, that pedestal offers another practice (`offerPedestal`), as for any held item. If the player gets a fixed practice from elsewhere first, its Roots pedestal draws another practice as below (`reofferRoots`, fork `floor/0/roots/practice/<i>/again/<n>`). No RNG fork changes: the forks of the other sites are the same, and the fixed site's own fork `floor/0/roots/practice/<i>` is simply not read at run start.
- **The third extra practice is the Book of Secrets (level 30, owner's request).** From mastery level 30 every run's Roots lay the **Book of Secrets** (`bookofsecrets`, ★, mind) on a third pedestal, in a lesson room with no other pedestal, from the same fork `floor/0/roots/practice-spot`. Held, it opens the Recipe Book ([RECIPE-BOOK](../../practices/RECIPE-BOOK.md)). It is the third row of `FIXED_PRACTICES`, with its own notice line (`gain: 'mastery.gain.recipeBook'`). Unlike Fartlek and Child's Pose it is in no random pool: its only pool is `roots` (`isRootsGift`, `src/items/pool.ts`), so no chest, pedestal, presence or echo ever draws it, and adding it moved no seed of floors 1 to 9 nor of floor 0 below level 30. At level 30 and above, the third pedestal takes one more free tile of a lesson room before the chests, keys, bombs and hearts are placed, so their tiles can differ from a build without it at those levels.
- **How a drawn Roots practice is chosen.** The altar, the free chests' practices, the Sanctuary and a redrawn pedestal draw **at run start, after every pedestal of every floor has been reserved** (the altar) or when opened, with a runtime draw from the treasure pool in its band (★ to ★★★ for the Roots' gentle practices). Before issue #277 the extra practices were drawn the same way, from the fork `floor/0/roots/practice/<i>`. A Roots draw never takes a reserved practice, so it can never take a deeper floor's practice. It does **not** mark its practice taken: marking it would change the pool every later chest draws from at level 10 and above, and a later floor must draw the same at every level. A later chest can therefore give the same practice; if the player takes it, the pedestal still showing it draws another practice (`reofferRoots`), so no pedestal offers a practice its player already holds.
- **The altar (level 80).** One more pedestal, on a free tile of the start room (`roots-hall`), drawn the same way (`floor/0/roots/altar`), band ★ to ★★★, and ★★ to ★★★★ from level 90.
- **The second Sanctuary (level 100).** A second free chest with its own Boundary standing over it, on a free tile of the way-down room, behaving exactly as the first (same bands: quick ★ to ★★, finished ★★★).

## 5. Where the rest goes

- Free chests, loose keys, bombs and hearts lie on free tiles of the eight lesson rooms (the same free tiles the build uses for chests and keys elsewhere), at most one free chest per room. They are placed after the extra practices, in this order: chests, keys, bombs, hearts (in the table's order). Each kind draws from its own fork: `floor/0/roots/chest`, `…/key`, `…/bomb`, `…/heart`; level 0's key-or-bomb choice draws once from `floor/0/roots/oneof`.
- A free chest needs no key and holds what free-standing chests hold elsewhere, rolled when opened: one to three draws of the chest table (two to four from level 33, three to five from level 70). A practice that comes out of a Roots chest is drawn in the band ★ to ★★★.

## 6. Rules the table keeps

- **Bounded.** At most 6 keys, 5 bombs, 11 hearts of which one is a star heart, 6 free chests, 3 extra practices, one altar, two Sanctuary chests (far fewer than the free tiles of eight rooms); the crate chance never exceeds 0.75; every band lies in ★ to ★★★★; the level is clamped to 0…100.
- **Monotonic.** For every level L, everything at L + 1 is at least what it is at L.
- **Deterministic.** Floor 0 depends only on the seed and the level.
- **Only the Roots.** Floors 1 to 9, the sky and the surface are identical at every mastery level for a given seed, because every new Roots practice is a runtime draw made after the whole reservation, and every other new decision draws from a new `floor/0/roots/*` fork.
- **`pedestalSlots` stays as it is.** The reservation of every pedestal of every floor is what it was: the way-down pedestal does not scale, so the reservation, and with it every deeper floor's practices for a given seed, is the same at every mastery level. The treasure room's slot is still reserved and unused (the Sanctuary chest draws when it opens); it is left alone so the reservation order does not move.
- **`GEN_VERSION` goes up by one, to 28** (main is 27; the easy layout of the Roots adds no bump, see [EASY-LAYOUT](EASY-LAYOUT.md)), because floor 0 itself changes for a given seed (level 0 lays one key or one bomb instead of both, and the new forks place new things); the levels skill asks for a bump whenever a random decision is added. Floors 1 to 9 replay identically.
- **Generation never reads the save.** `main.ts` loads the record once and hands the level to the game; `newRun` passes it to the carving of floor 0. A level earned during a run takes effect at the next run.

## 7. What each step says

The achievement notice ([ACHIEVEMENTS §4](../../progression/ACHIEVEMENTS.md#4-the-notice)) names the step the new level brings. Stars are written with the game's own `qualityStars` (`src/render/icons.ts`): the same ★★★☆ the item banner and the inventory already show for a practice's tier, passed as the `{stars}` parameter (for a band, its top: `★★★☆`).

| Key | English | Spanish |
|---|---|---|
| `mastery.gain.both` | A key and a bomb both lie in the Roots. | En las raíces te esperan una llave y una bomba. |
| `mastery.gain.key` | One more key lies in the Roots ({n} in all). | Una llave más te espera en las raíces ({n} en total). |
| `mastery.gain.bomb` | One more bomb lies in the Roots ({n} in all). | Una bomba más te espera en las raíces ({n} en total). |
| `mastery.gain.heart.red` | A red heart lies in the Roots. | Un corazón rojo te espera en las raíces. |
| `mastery.gain.heart.blue` | A blue heart lies in the Roots. | Un corazón azul te espera en las raíces. |
| `mastery.gain.heart.stone` | A stone heart lies in the Roots. | Un corazón de piedra te espera en las raíces. |
| `mastery.gain.heart.blood` | A blood heart lies in the Roots. | Un corazón de sangre te espera en las raíces. |
| `mastery.gain.heart.star` | A star heart lies in the Roots. | Un corazón estrella te espera en las raíces. |
| `mastery.gain.heart.black` | A toxic heart lies in the Roots. | Un corazón tóxico te espera en las raíces. |
| `mastery.gain.heartAgain.red` | One more red heart lies in the Roots. | Un corazón rojo más te espera en las raíces. |
| `mastery.gain.heartAgain.blue` | One more blue heart lies in the Roots. | Un corazón azul más te espera en las raíces. |
| `mastery.gain.heartAgain.stone` | One more stone heart lies in the Roots. | Un corazón de piedra más te espera en las raíces. |
| `mastery.gain.heartAgain.blood` | One more blood heart lies in the Roots. | Un corazón de sangre más te espera en las raíces. |
| `mastery.gain.chest` | One more chest that needs no key ({n} in all). | Un cofre más que no pide llave ({n} en total). |
| `mastery.gain.chestDraws` | Chests that need no key give one thing more. | Los cofres sin llave dan una cosa más. |
| `mastery.gain.crates` | Crates give something more often: {lo} to {hi} % of the time. | Las cajas dan algo más a menudo: entre el {lo} y el {hi} % de las veces. |
| `mastery.gain.practice` | A practice waits on a pedestal in the Roots, up to {stars} ({n} in all). | Una práctica te espera en un pedestal de las raíces, hasta {stars} ({n} en total). |
| `mastery.gain.altar` | An altar rises in the first room, with a practice up to {stars}. | Un altar se alza en la primera sala, con una práctica hasta {stars}. |
| `mastery.gain.altarBest` | The altar's practice can reach {stars}. | La práctica del altar puede llegar a {stars}. |
| `mastery.gain.sanctuary` | A second Boundary keeps a chest by the way down. | Un segundo Límite guarda un cofre junto a la bajada. |
| `mastery.gain.call` (level 50) | The Roots call: at every waking, what they lay comes to you. The meditation still waits for you. | Las raíces te llaman: cada vez que despiertas, lo que guardan viene a ti. La meditación sigue esperándote. |
| `mastery.gain.recipeBook` | The Book of Secrets waits on a pedestal in the Roots: it opens the Recipe Book ({n} practices in all). | El libro de los secretos te espera en un pedestal de las raíces: abre el libro de recetas ({n} prácticas en total). |

A fixed practice with its own `gain` key (the Book of Secrets at 30) names itself with that line in place of `mastery.gain.practice`; level 30 therefore shows two lines, the book first and the crate step last.

Percentages go through `fmtNum`. From 41 on, a level with only the crate step shows `mastery.gain.crates`; a level with two changes shows both lines.

A heart of a kind the Roots already lay (red at 3 and 16 and 60, blue at 7 and 32, stone at 13 and 39, blood at 20 and 40) gives the `mastery.gain.heartAgain.<kind>` line; the first heart of a kind gives `mastery.gain.heart.<kind>`. The free chests' draws going up at 70 use `mastery.gain.chestDraws` again: the same line as at 33, since it says the same thing (one more draw).
