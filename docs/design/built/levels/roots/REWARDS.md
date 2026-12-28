# What the Roots give, by mastery level

Up: [the Roots](README.md) · Status: built (issue #147; the table is `src/content/tables/roots-mastery.ts`). The rules are the owner's: decision 9 of issue #147, and the corrections of 2026-11-12: level 0 gives exactly one key or one bomb; "five times lower" is the chance a crate gives anything; the Roots' two practices never change; an extra guaranteed practice from level 10 and a second from level 25; steps through level 40, the four page achievements being added on the same day; step lines in stars). Owner, 2026-11-12, later the same day: **star hearts are halved** (of little use in the Roots): only the first star heart is ever laid, and the step that would give a second gives a second blood heart; a repeated heart kind has its own line ("One more … heart", §7); the free chests draw three to five from level 70. Owner, issue #902: the loot was far too generous in the middle levels (mastery 36 felt like 67), so the counted loot and the crates now follow one curve, strong for ten levels and then slower and slower up to 100 (§2.1). Mastery itself is in [MASTERY](../../progression/MASTERY.md).

Owner, issue #941: **in a new run at mastery 0–3, floor 0 lays the level-15 reward package.** At mastery 4 the usual rewards return, deliberately lower once the beginner help ends.

The Roots read one number when a run starts: the mastery level, 0 to 100. Everything below is a pure function of that level and the run's seed. It changes only floor 0's own sources; every other floor, and the surface, keep their numbers.

## 1. What the Roots lay

| Source | At baseline level 0 (previous curves) (`src/world/floor.ts`, `src/content/tables/`) | With mastery |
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

The rows below describe the normal curve, which remains in use from level 4 onward. Within that curve, every step is kept at higher levels. Two kinds of step:

- **Unlocks** sit at fixed levels and did not move with issue #902: the three extra practices (10, 25, 30), the free chests' draws (33, 70), the Roots' call (50), the altar (80, 90) and the second Sanctuary (100).
- **Counted loot** (keys, bombs, hearts, free chests) and the **crate factor** follow the curve of §2.1. The crate factor moves at almost every level, so most levels without a named row still make crates a little more generous; a few late levels (82, 88, 92, 96, 99) change nothing on their own, the slowest end of the curve.

| Level | What the Roots gain | Keys | Bombs | Hearts lying loose | Free chests | Crate factor | Extra practices |
|---|---|---|---|---|---|---|---|
| **0** | Poorest | one key **or** one bomb | | none | 0 | 0.2 | 0 |
| 1 | A key and a bomb both | 1 | 1 | | | 0.25 | |
| 2 | A red heart | | | red | | 0.29 | |
| 4 | A chest that needs no key | | | | 1 | 0.38 | |
| 6 | A blue heart | | | + blue | | 0.47 | |
| 10 | A second key, a stone heart, a second free chest; **a practice waits on a pedestal** | 2 | | + stone | 2 | 0.65 | 1 |
| 14 | A second bomb | | 2 | | | 0.76 | |
| 15 | A second red heart | | | + red | | 0.79 | |
| 21 | A blood heart | | | + blood | | 0.94 | |
| 22 | A third key and a third free chest | 3 | | | 3 | 0.96 | |
| 24 | Crates give as on every other floor | | | | | 1.01 | |
| 25 | **A second practice waits on a pedestal** | | | | | 1.03 | 2 |
| 28 | A third bomb and a star heart | | 3 | + star | | 1.1 | |
| 30 | **The Book of Secrets waits on a pedestal** (it opens the Recipe Book) | | | | | 1.14 | 3 |
| 33 | Free chests give one thing more | | | | (2 to 4 draws each) | 1.2 | |
| 36 | A fourth key and a fourth free chest | 4 | | | 4 | 1.26 | |
| 37 | A second blue heart | | | + blue | | 1.28 | |
| 46 | A toxic heart | | | + black | | 1.43 | |
| 48 | A fourth bomb | | 4 | | | 1.47 | |
| 50 | **The Roots' call** (issue #295, [CALL](CALL.md)): at every run start the keys, bombs, hearts, practices and free chests' contents fly to the player; the Sanctuary's practice still waits for its sitting | | | | | 1.5 | |
| 54 | A fifth key and a fifth free chest | 5 | | | 5 | 1.55 | |
| 57 | A second stone heart | | | + stone | | 1.59 | |
| 70 | Free chests give one thing more again | | | | (3 to 5 draws each) | 1.75 | |
| 71 | A second blood heart (star hearts are halved: only the first is laid) | | | + blood | | 1.76 | |
| 78 | A fifth bomb | | 5 | | | 1.83 | |
| 80 | An altar in the start room | | | | | 1.85 | + the altar (★ to ★★★) |
| 81 | A sixth key and a sixth free chest | 6 | | | 6 | 1.86 | |
| 89 | A third red heart | | | + red | | 1.92 | |
| 90 | The altar can hold the best | | | | | 1.93 | altar ★★ to ★★★★ |
| **100** | A second Sanctuary | 6 | 5 | 11 | 6 (3 to 5 draws) | 2.0 | 3 + altar, and a second Sanctuary chest |

### 2.1 The curve (issue #902)

`masteryCurve(level)` (`src/content/tables/roots-mastery.ts`) is the share, 0 to 1, of level 100's loot the Roots lay at a level:

- **Levels 0 to 10: a straight line to 0.25** (`CURVE_EARLY_SHARE`), 0.025 a level: the strongest stretch, a quarter of everything in a tenth of the levels.
- **Levels 10 to 100: a saturating exponential** to 1, `0.25 + 0.75 × (1 − e^(−(L − 10)/60)) / (1 − e^(−90/60))` (`CURVE_TAU` = 60). Every level adds less than the one before: about 0.016 at 11, 0.011 at 36, 0.006 at 67 and 0.004 at 100.

The counted loot at level 100 is 28 things (6 keys, 5 bombs, 11 hearts, 6 free chests, `ROOTS_LOOT_MAX`). The k-th thing of a kind with N at level 100 starts at the first level where N × curve, rounded, reaches k; the first key and the first bomb start at level 1 (level 1's "a key and a bomb both"). The crate factor is `0.2 + 1.8 × curve`, rounded to hundredths: 0.2 at level 0, 2.0 at 100.

Calibration against the old table, where nearly everything was laid by level 40:

| Level | Curve | Loot (of 28) now | Loot before #902 | Crate factor now / before |
|---|---|---|---|---|
| 10 | 0.25 | 8 | 7 | 0.65 / 0.5 |
| 36 | 0.59 | 17 | 23 | 1.26 / 1.3 |
| 37 | 0.60 | 18 | 24 | 1.28 / 1.3 |
| 60 | 0.80 | 23 | 28 | 1.63 / 1.7 |
| 67 | 0.84 | 23 | 28 | 1.72 / 1.84 |
| 70 | 0.86 | 23 | 28 | 1.75 / 1.9 |
| 100 | 1 | 28 | 28 | 2.0 / 2.5 |

Mastery in the high 30s lays about 60 % of the loot and the 60s about 80 %, where before both laid nearly all of it. Level 100 lays the same things as before, with crates at 20 to 60 % instead of 25 to 75 %.

### 2.2 Beginner rewards and saves

With the current curve, a new run at levels 0, 1, 2 or 3 receives the whole level-15 floor reward package: two keys, two bombs, four hearts (two red, blue and stone), two free chests, a crate multiplier of 0.79 and Fartlek on its pedestal. The actual mastery, its display and unrelated rewards such as the Instant Camera at level 7 do not change. At level 4 the table is read at 4 again. No gain notice describes the end of the boost as a reward.

Mastery is still the count of earned achievements, computed and never stored, so a save at mastery 36 or 67 loads at 36 or 67. Every unlock it earned stays at the same level (the practices, the Recipe Book, the call, the chest draws, the altar). What the new curve changes is what floor 0 lays at the **next** run. A run already under way when the build changes keeps the curve it was carved with: the run snapshot's generation inputs carry `rootsCurve` (3 with the beginner package, 2 for the progressive curve without it, and 1 or absent for the pre-#902 curve). Each is read as saved, so floor 0 regenerates exactly as it was carved. No save schema change or `GEN_VERSION` bump is needed.

### At a glance

| Level | The floor (besides the Sanctuary chest and way-down pedestal, always there) |
|---|---|
| 0–3 (new runs) | The level-15 package: two keys, two bombs, four hearts, two free chests and Fartlek; crates 8–24% |
| 5 | A key, a bomb, a red heart, one free chest; crates 4–13% |
| 10 | Two keys, a bomb, red, blue and stone hearts, two free chests, crates 7–20%, **one extra practice (Fartlek)** |
| 20 | Two keys, two bombs, four hearts (two red, blue, stone), two free chests, crates 9–28%, one extra practice |
| 30 | Three keys, three bombs, six hearts (two red, blue, stone, blood, star), three free chests, crates 11–34%, **three extra practices (Fartlek, Child's Pose and the Book of Secrets)** |
| 36 | Four keys, three bombs, six hearts, four free chests of two to four draws, crates 13–38%, three extra practices |
| 37 | As 36 with a second blue heart |
| 50 | Four keys, four bombs, eight hearts (+ blue, black), four free chests, crates 15–45%, three extra practices, the Roots' call |
| 60 | Five keys, four bombs, nine hearts (+ stone), five free chests, crates 16–49% |
| 67 | As 60, crates 17–52% |
| 70 | As 67 with free chests of three to five draws, crates 18–53% |
| 100 | Six keys, five bombs, eleven hearts, six free chests of three to five draws, crates 20–60%, three extra practices, an altar up to ★★★★, and two Sanctuaries |

## 3. Crates

- The crate chance on floor 0 is `min(0.75, base × factor)`, where `base` is the per-seed chance of floor 0 (0.10 to 0.30, unchanged) and `factor` is the table's crate factor.
- **Level 0: factor 0.2, five times lower**: a crate gives anything 2 to 6% of the time.
- With mastery: `factor = 0.2 + 1.8 × masteryCurve(level)` (§2.1), so 0.65 at 10, 1.0 (as every other floor) from 24, 1.5 at 50 and 2.0 at 100.
- The cap 0.75 keeps a crate from always giving; the curve stays under it: at level 100 the chance is 0.20 to 0.60.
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

- **Bounded.** At most 6 keys, 5 bombs, 11 hearts of which one is a star heart, 6 free chests (all of them only at level 100 since issue #902), 3 extra practices, one altar, two Sanctuary chests (far fewer than the free tiles of eight rooms); the crate chance never exceeds 0.75; every band lies in ★ to ★★★★; the level is clamped to 0…100.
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
| `mastery.gain.call` (level 50) | The Roots call: every time you dream again, what they lay comes to you. The meditation still waits for you. | Las raíces te llaman: cada vez que vuelves a soñar, lo que guardan viene a ti. La meditación sigue esperándote. |
| `mastery.gain.recipeBook` | The Book of Secrets waits on a pedestal in the Roots: it opens the Recipe Book ({n} practices in all). | El libro de los secretos te espera en un pedestal de las raíces: abre el libro de recetas ({n} prácticas en total). |

A fixed practice with its own `gain` key (the Book of Secrets at 30) names itself with that line in place of `mastery.gain.practice`; level 30 therefore shows two lines, the book first and the crate step last.

Percentages go through `fmtNum`. A level whose crate factor moves shows `mastery.gain.crates` last; a level with several changes shows one line for each, named steps first; a level whose table does not change (a few late levels, §2) names no line.

A heart of a kind the Roots already lay (red at 2, 15 and 89, blue at 6 and 37, stone at 10 and 57, blood at 21 and 71) gives the `mastery.gain.heartAgain.<kind>` line; the first heart of a kind gives `mastery.gain.heart.<kind>`. The free chests' draws going up at 70 use `mastery.gain.chestDraws` again: the same line as at 33, since it says the same thing (one more draw).
