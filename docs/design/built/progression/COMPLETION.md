# The completion percentage

Up: [progression](README.md) · Status: built (issue #180; the owner's second round: all three routes count, the totals cover the whole content, the final achievement and the book download). Rules still **pending owner ruling** are marked as such in §7.

One number for the whole game: the share of the game the player has done at least once. It is kept between runs, it never goes down, and it is made of first times.

## 1. What is built

- A pure function, `completion(save, content)` in `src/game/completion.ts`, computes the percentage (0 to 100: the average of the seven parts' percentages, floored, so 100 only when every part is complete) and each part's done count and total, from the save record and the content ids. Nothing is stored as a number.
- The totals come from the content: a new floor, boss, achievement, practice, creature, potion or book page changes the totals with no code change (`contentIds()`).
- The display is one render function (`completionHtml` in `src/game/hud.ts`), shown on the pause card and on the death screen: the percentage, then each part with its own percentage (its done count over its total, floored, `partPercent`). The counts are not shown: a row's number is the real share of its part. At 100% it also shows the book's download button (§8).
- Platinum counts as an active achievement, but is awarded at the Sun after the other 99, not by the percentage (§8).
- Each of the four categories floors, bosses, practices and recipes unlocks its own achievement when its part reaches exactly 100% (issue #361, §8).

## 2. The parts, weights and totals

The seven parts count the same: each one's percentage is its done count over its total (floored, `partPercent`), and the percentage is the average of those seven numbers, floored (§7 decision 11). The totals are what the content holds today.

| Part | Counts as done | Total today | Read from |
|---|---|---|---|
| Places | the floor was entered for the first time, on any of five routes | 28: the descent 10, Ego cave 1, the giant tree 7, the sky 5, the Outer Void's zones 4, the Sun 1 | `LEVELS` (`0` to `9`), the Ego cave visit (`10`), `TREE_STORIES` (`tree.<story>`), `DEITIES` (`sky.<animal>`), `OUTER_LANDMARK_KEYS` (`outer.<landmark>`), `illumination` (`sun`) |
| Bosses | a floor boss was destroyed or turned to your side (either achievement unlocked); a deity of the sky was won (`sky.<animal>.won`, issue #361) | 19: the 14 floor bosses and the 5 deities | `ACHIEVEMENT_BOSSES`, `ACHIEVEMENT_DEITIES` |
| Achievements | the achievement is unlocked | 94 | `ACHIEVEMENTS`, without `completion.full` (§8) |
| Practices | the practice was held at least once | 46 | `ITEMS` |
| Bestiary | the creature, presence or sky creature was met; a projection only when every one of its six variations was seen (issue #360) | 76 (the 40 projections need 240 variations) | see below |
| Recipes | the potion or meal was made at least once | 27 | `POTION_IDS` (twenty-five potions, the Echo counted once whatever practice it carries, and two meals) |
| The hidden book | the page was reached | 82 pages | the Roots' book; reached = the Roots' current page |

**The floors** are the five routes of the world (§7 decision 2; the last two added by issue #361):
- the **Outer Void's zones**: the four landmarks of the surface (`port`, `desert`, `mountain`, `ice`, `OUTER_LANDMARK_KEYS`), each counted the first time the body stands in its zone as the outer map names it (`exteriorMapZone`, the same reading the star map uses). Id `outer.<landmark>`;
- **the Sun**: the ending of illumination, counted the first time the run reaches it (`illumination`, id `sun`). It needs the five guardians (ILLUMINATION.md).

Floor 10 is counted only after landing in the Ego cave or restoring a valid cave checkpoint. Starting the collapse alone does not count. A saved Only Love Is Real achievement from an older release also proves entry, since the player had to reach the Ego.

Achievements already awarded by an earlier release are not revoked when a floor category gains entries; the current exploration percentage still requires every listed location.

The first three:
- the **descent**: the ten underground floors, 0 (the Roots) to 9 (the frozen circle). Silence, below the ninth, is not a floor;
- the **giant tree**: its seven stories (`tree.roots`, `tree.rings`, `tree.galleries`, `tree.hollows`, `tree.branches`, `tree.canopy`, `tree.stars`), each counted when the body first enters it (the `treeStory` event);
- the **sky**: its five guardian floors (`sky.panda`, `sky.koala`, `sky.elephant`, `sky.lion`, `sky.horse`), each counted when the player first stands on it. The sky's deck and Totality are not counted: Totality's threshold is not built (SKY.md).

**The bestiary** holds every projection and creature the player can meet:
- the 40 projections of `ENEMIES` (the procrastination's two later forms included) and the 13 creatures of `CREATURES`. The bosses are not here: they are the bosses part;
- the ten Presences: the Gardener, the Listener, the Trickster, the Echo, the Wanderer, the Elder, the Cartographer, the Child, the Mender (issue #149) and the Boundary (`boundary`, the Sanctuary's presence). Each counts when it is placed in a room; the Mender, which is not placed with the floor, counts when it comes to an opened vault. Every one is reachable over runs (the Echo after a death, the Mender after a vault on its floor). The Witness, the Boatman and the Star-reader were removed by the owner on 2026-12-02. Decided at the merge of #222 into #149, pending owner ruling: the presences count like the other beings met, as the design's row says;
- the sky's guardians (`guardian-<animal>`, the deity of each guardian floor) and its herds (`herd-<animal>`, the minions of each floor), counted with their floor.

**A projection counts only when all of its variations are seen** (issue #360, owner direction for 0.2.10). Its variations are its three colour tiers ([TIERS](../projections/TIERS.md): Black, Yellow, Red), each seen **hostile** and seen **as an ally** (the inverted view): six per projection, 240 for the 40 projections. Each variation is one id in `firsts.bestiary`, `<projection>:<tier>` and `<projection>:<tier>:ally` (`variationId`, `variationsOf` in `src/game/completion.ts`), kept once like every first time. The bestiary's done count is the creatures, presences and sky beings met plus the projections with all six variations seen; its total is unchanged (76). Bosses keep their own part and their own id; creatures, presences and the Shadow never take a tier, so they have no variations.

**When a variation counts as seen** (`Game.seeVariation`, the same moment for the bestiary and its achievement):
- **hostile**: when the projection materialises in its room (`Game.spawnEnemy`, after its omen, the spawn not cancelled by a hook), in the tier it rolled; a split's halves are seen as they appear;
- **allied**: when it turns to the player's side (`Game.convert`), or when the Mender brings a released one back as an ally in the tier it was released in (`Game.mendReleased`). A relapse and a second conversion add nothing.

An omen alone, a projection still announcing itself, is not a sighting. The sandbox and the lab record nothing (the keeper is not live there).

**Older saves.** Before the tiers every projection was Black, and the game kept it under its bare id when it spawned. A bare projection id reads as its Black hostile variation; the game no longer writes a bare projection id, so the reading stays true.

The player reads this record in the menu's [bestiary](../bestiary/IN-GAME.md), which only shows it.

**Completing the bestiary is an achievement**: "Know Thyself" (`bestiary.full`, [ACHIEVEMENTS](ACHIEVEMENTS.md) §1), unlocked once when the bestiary part of the percentage reaches 100 (`completionPart` with `part` `bestiary`): every creature, presence, guardian and herd, and every variation of every projection. It follows the same rule as the percentage's bestiary part, so the achievement and the menu agree (issue #361).

Not counted, on purpose:
- **the item `boundaries`** (`src/content/items/boundaries.ts`): a practice file that is not in `ITEMS` and has no Spanish text, so no player can hold it. It joins the practices when the owner registers it and it is translated.
- **the parts** (monster parts, the sky's hindrances, the potion and meal kinds beyond the recipes): they are not practices, projections or creatures.

A part with no content counts as complete.

## 3. What is stored

Four first-time lists in the save record, optional (see [SAVE](SAVE.md) §1): `firsts.floors`, `firsts.practices`, `firsts.bestiary`, `firsts.recipes`. Each holds ids, each kept once. Bosses, achievements and the book need no list: they are read from the achievements and the Roots' page that the save already holds.

- The floor ids are `0` to `9` (the descent), `tree.<story>` and `sky.<animal>`; the bestiary ids are the content's ids plus `guardian-<animal>` and `herd-<animal>`, and for a projection its variations (`<projection>:<tier>`, `<projection>:<tier>:ally`, §2).
- A list is only added to. On a merge of two tabs it is a union.
- A save from before this feature has no lists. It reads as none: its achievements, bosses and pages count at once, its floors, practices, creatures and recipes start counting from the next time they happen.
- The debug reset (`S.meta.reset`) forgets the lists with the rest of the Roots' progress.
- The sandbox and the lab record nothing (the keeper is not live there).

## 4. When it is shown

- The pause card shows it on every open, and it is redrawn when a first time or an achievement changes it.
- The death screen shows it above the seed.
- Nothing else shows it yet (the title screen and the Roots' main room are open questions, §7).

## 5. Rules that must hold

- **Monotone.** Each part only gains: first times are only added, achievements are never removed, the page never goes back. A step can only keep or raise the percentage. (A removed content id would lower it: ids the content no longer has are not counted.)
- **100 only when complete.** The percentage is floored, so 99.x reads 99.
- **Honest content.** A part counts the content's ids only, so an id stored by an old build and absent now is not counted.
- **Reachable.** Every counted id must be reachable by a real run, or 100% could never be read. §2 says what is left out and why.
- **The achievements part counts all active IDs.** Retired records are historical; Platinum counts like any other active badge.

## 6. Tests

`tests/completion.test.ts`: the empty save, a partial state with each part worked out by hand (37% as the average of its seven parts), 100% when complete (and 98 with the book one page short of its last page, the average of six full parts and a part at 90%), the bosses by either ending, the book past its last page, a part with no content, the totals growing with content, the monotone steps, the shipped content reading 0% (28 tracked locations across the routes, 76 bestiary ids, Platinum counted among active achievements), the migration of an older record without the lists, the union on merge, the keeper recording each first time once and nothing in the sandbox, the book download hidden below 100% and shown at 100%, and the book's page self-contained. The variations (#360): six per projection and none for bosses, creatures or presences, a sighting kept under its variation, a projection counted only with all six, the percentage following the count, a bare id read as Black hostile, a variation kept once, the projections complete only at the last variation, and the sandbox recording nothing. `tests/achievements-game.test.ts` verifies that Made Omh is historical, that the bestiary part at 100% awards `bestiary.full` once, and that one missing creature keeps it locked while every variation is seen.

## 7. Decisions, pending owner ruling

1. **Floors count as "entered", not "cleared".** The game has no floor-clear event; `floorEnter` (descent), `treeStory` (tree) and the sky's floor are the first events that say a floor was reached. A clear event would be a new emit site. Pending owner ruling. (The original proposal said "cleared".)
2. **The routes.** Round two of the owner's review: all three routes count (the descent, the tree, the sky), so 22 floors. The sky's deck and Totality do not count (Totality is not built). Pending owner ruling on Totality once it is built.
3. **Bestiary counts projections (each with all its variations, issue #360), creatures, the Presences and the sky's guardians and herds.** The owner asked for every creature the player meets; the practice Boundaries was removed (owner, 2026-11-30), so it no longer exists to be counted. The owner ruled the Presences inside (2026-11-19): every Presence counts, as the bestiary row says.
4. **Bosses and achievements overlap.** Each boss has two achievements, so a boss's two achievements count toward both parts. Kept as proposed. Pending owner ruling.
5. **Recipes include meals.** Cooking a meal counts as a recipe, as brewing a potion does.
6. **Completion is a progress measure.** It does not award Platinum; its 100% still enables the book download.
7. **Random floors count once per kind.** Not applicable yet: the random floors of the descent (6 to 9) are counted by their number, once each.
8. **Where else it shows** (the title screen, the Roots' room): not shown there. Pending owner ruling.
9. **The Roots' page as book progress.** The book's reached count is the Roots' current page, which is the page the next run starts on. Pending owner ruling.
10. **The tutorial pages count as book pages for the percentage** (they are in the file: 6 of its 82 pages). The download holds only the 14 book pages (§8).
11. **The percentage is the average of the seven parts shown, equal weights** (owner ruling, hotfix 0.3.1-alpha.f3, 2026-11-29). It replaces the weights of issue #180 (25, 20, 20, 15, 10, 5, 5): the owner saw a total of 34% beside parts at 6% and 1% that no average of the shown numbers could reach. The average is over the floored part percentages the player reads, then floored.
12. **Floors include the Outer Void's zones and the Sun (issue #361).** The owner's brief asked that the Floors achievement match the menu and count "all secret zones" and the Sun. The four landmarks are the zones the code calls secret (`OUTER_LANDMARK_KEYS`); the Sun is the illumination ending. Pending owner ruling: (a) whether "zones" means these four landmarks; (b) whether "entered" (standing in the zone, as built) is the right moment, or the first chest or practice found there; (c) the descent has ten floors (0 to 9, the Roots included) where the issue says nine.
13. **The bestiary is a category achievement (issues #361, #360).** Its percentage counts projections (with their variations), creatures, presences, the Boundary and sky guardians and herds; `bestiary.full` unlocks when that whole part reaches 100, the same rule as the other categories.

## 8. The final achievement and the book download

- **Platinum (`sun.platinum`)**: enter the Sun in a real run after earning the other 99 active achievements. It counts in the percentage; the old Made Omh award is historical.
- **The category achievements (issues #361, #360)**: `completion.floors`, `completion.bosses`, `completion.practices`, `completion.recipes` and `bestiary.full`, one catalogue entry each on `on: 'completionPart'` with `where: { part }`. `completedCategories` (pure, `completion.ts`) lists the categories at exactly 100% whose achievement is locked; `Game.showCompletion` emits `completionPart` for each, once. The bestiary is one of them: its category achievement is `bestiary.full` (#360), on `where` `part` `bestiary`. The hidden book and the achievements part have none. Names: [ACHIEVEMENTS](../../progression/ACHIEVEMENTS.md) §1 (proposals, pending the owner's confirmation).
- **The book download (`src/game/book-download.ts`)**: one self-contained HTML file, text only, in the player's language (English or Spanish), written in the browser from the book files the game already ships. No network call, no script, no image (the captures are not text). It holds the book's own pages (kind `book`, from the title page on): the tutorial prologue is not in it. The file is named `the-roots-book-<lang>.html`.
- **Where it appears**: only at 100%, as a button in the completion block of the pause card and of the death screen (`bookButtonHtml`, `data-act="book-download"`). Below 100% nothing is drawn. It is a button of the card, clicked or tapped (`data-act`), and it has a key on every device: **B** on the keyboard, **X** on a pad, and the card's own button on touch (the `book` action, `src/input/bindings.ts`, live in the paused and dead contexts only). The controls test checks the binding on all three devices; the pad and the keyboard key were not run on a real controller or in the browser.
- **Format chosen**: a single HTML file (not a PDF, not a .docx), because it needs no library, opens in any browser, and the book is text. Images are not in the file.
