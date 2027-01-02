# The save record, version 4

Up: [progression](README.md) · Status: built (issue #147). The page, the achievements and the mastery level are kept between runs; generation never reads the save. Code: `src/game/meta.ts` (the record, its reading, merging and writing); `main.ts` reads it once and gives it to `Game` with the browser store; `roots-keeper.ts` writes the page when a run advances; `achievement-keeper.ts` writes an unlock or a count at once. The sandbox and the lab never write.

The record is version 4 under the browser key `the-roots.meta`. A version 1 record (`{ v: 1, staircase: boolean, metAt?: number }`) and version 2 and 3 records are read and migrated (§2). Nothing in the game sets the staircase unlock yet: a new record keeps it `false`.

## 1. Fields

```ts
interface MetaState {
  v: 4;
  staircase: boolean;                 // as version 1
  metAt?: number;                     // as version 1
  pact?: true;                        // the Listener's pact has been made once (ACHIEVEMENTS, Mind Crafter); absent until then
  postit?: true;                      // the dimension's post-it of marks is complete (DIMENSION); kept across runs; absent until then
  fade?: { floor: number; kept: EchoKept };  // the deepest floor the last run reached when it ended by death, and what the death kept (ECHO.md; a kept practice may carry an optional `pool`, #518); absent when met or never recorded
  requests?: number;                  // how many requests the player answered "Yes" (REQUESTS.md, safety rule 6: the only request data kept); absent until the first
  roots: { page: number };            // the current page, an integer ≥ 1
  achievements: Record<string, number>;  // unlocked id → unlock time (ms since the epoch)
  counts: Record<string, number>;     // achievement id → matching events so far (only while locked, only for `times` > 1)
  firsts?: {                          // first-time records of the completion percentage (COMPLETION.md); absent until one is made
    floors: string[]; practices: string[]; bestiary: string[]; recipes: string[];
  };
  brokenGates?: ('left' | 'threshold')[]; // the home's closed doors a bomb has broken (#1456); union across tabs
  alliedRooms?: string[]; // fixed Tree cells, keyed by floor/gx/gz; union across tabs
  bosses?: Record<string, { allied: boolean; at: number }>;  // each boss the player left on their side (true) or turned hostile again (false), with the time of that word (issue #537); absent means every boss is hostile
}
```


- `bosses` is optional and added without a version bump (issue #537): a record without it reads as no boss allied, and nothing already saved is lost. It keeps only the bosses the player has changed. A boss persuaded stays allied in every later run; a boss turned hostile again is recorded as hostile at once. Each boss is kept on its own.
- `firsts.bestiary` holds a projection as its variations, `<projection>:<tier>` and `<projection>:<tier>:ally` (issue #360, [COMPLETION](COMPLETION.md) §2); an older bare projection id reads as its Black hostile variation. No version bump: they are strings like the other ids.
- `firsts` is optional and added without a version bump: a record without it reads as none, and nothing already saved is lost. Its ids are only ever added (a union on merge).
- `firsts.practices` also holds `art-of-nourishment` once Every Way Out (`tree.branches.all`) is unlocked or the Panda is won, and `bookofsecrets` once held (issue #379). No version bump: they are ids like the others.

- The **mastery level** is not stored: it is computed from `achievements` ([MASTERY](MASTERY.md)).
- The **shown page** (browsing) is not stored.
- The settings (`the-roots.settings`) and the language keep their own keys and are not part of this record.
- The photos of the Roots' wall keep their own key too (`the-roots.photos`, [PHOTOS](../levels/roots/PHOTOS.md#4-the-cache)): a cache of up to 24 images that never shares a write with this record.
- The news items the player asked not to see again keep their own key (`the-roots.news`, [NEWS](../feel/NEWS.md)). The reset and the export file leave it alone.

## 2. Reading

| What is stored | What is read |
|---|---|
| Nothing | The default: `{ v: 4, staircase: false, roots: { page: 1 }, achievements: {}, counts: {} }` |
| A version 1 record | Migrated: `staircase` and `metAt` kept, `roots.page` 1, no achievements, no counts. Written back as version 4 at the next save |
| A version 2 record | Read as version 4, then its page moves one on when it is 5 or more: version 3 added a tutorial page at page 5 (`V3_INSERTED_PAGE`, owner 2026-11-29), so the player keeps reading the same words and does not skip the new page. The rule of version 3 follows |
| A version 3 record | Its page moves one on when it is 2 or more: version 4 opened the book with the home's page (`V4_MOVED_PAGE`, issue #1287). A player on page 1 stays there. A run saved before it keeps its own numbering (`rootsHome` in its inputs is missing) and is read one page on |
| A version 4 record | Each field checked on its own: a page that is not an integer ≥ 1 reads as 1; an achievement whose time is not a finite number is dropped; a count that is not an integer ≥ 0 is dropped; unknown fields are dropped |
| A record with no `bosses` (before issue #537) | No boss is allied: the default. Nothing is written until a boss changes. A `bosses` entry whose `allied` is not a boolean or whose `at` is not a finite number is dropped on its own; `bosses` that is not an object reads as none |
| Broken JSON, not an object, `v` missing | The default |
| A version higher than 4 (a newer build wrote it) | The default **in read-only mode**: the game plays, earns nothing persistent and never writes, so an older build cannot destroy a newer record |

Reading and writing never throw: blocked storage, a private window or a full quota read as the default and quietly skip the write, as version 1 does.

## 3. Writing

- When an achievement unlocks (at once), when a count changes, when a run ends with the page advanced, and when a boss is persuaded or turned hostile again (at once, issue #537).
- `main.ts` loads the record once at start and gives the game a store and the record; the game keeps it in memory. Generation reads only what `newRun` is handed (the page and the mastery level at that moment), never the store.
- **A save merges with the store.** Every write re-reads the store at that moment and writes the union of the two records (`mergeMeta`, `saveMeta` in `src/game/meta.ts`), so two tabs of the game never overwrite each other's progress:
  - the unlocked achievements of both, each at the earlier of its two times;
  - the higher page;
  - the higher count of each counter, and a counter of an achievement now unlocked by either tab is dropped;
  - the staircase unlock if either has it, and the earlier time of it;
  - each boss's disposition (`bosses`): the later word about that boss, by its time.
  
  The tab takes the merged record over (`adoptMeta`), so its later unlocks see what the store holds. A stored record of a newer build still makes the write refuse, and a read-only record is never written.
- The sandbox and the lab use an in-memory record that is never written.
- **The debug page is not saved.** `S.roots(n)` (the console) sets an in-memory override of the page the next run starts on (`startPage`, roots-keeper.ts); a value that is not a finite number (no argument, a string) clears it, as `null` does (`debugRootsPage`, tested in `tests/roots-book-game.test.ts`). The record is never changed by it, and a run started on it advances nothing, so no debug page reaches the store.

## 4. Reset

- The bosses' dispositions (`bosses`) are kept by a reset too: they are the world's memory, like the staircase and the Echo's place (issue #537).
- **Forget the Roots**, in the debug console: `S.meta.reset()` (`main.ts` → `Game.forgetRoots`, then `AchievementKeeper.reset`) writes the default record (page 1, no achievements, no counts) and keeps the staircase unlock, which already has its own console command (owner, 2026-11-03). The reset is the one write that is not merged: it replaces the stored progress, as a reset means. In the same tab the record is adopted from the reset (so the next save does not merge the old unlocks or page back), the notices still queued are cleared, and the run under way advances nothing when it ends. Later unlocks and page advances save only what happens after the reset.
- It returns `true` when it reset, and `false` with nothing changed and nothing written in the sandbox and the lab, on a read-only record (a newer build's), and when the store holds a newer build's record. It never writes over a newer build's record.
- A player-facing reset (a "forget my progress" entry with a confirmation) is not built: [open question 9](../../not-built/levels/roots/OPEN-QUESTIONS.md).
- Clearing the browser's site data forgets everything.

## 5. Tests

- `tests/boss-alliances.test.ts` and `tests/boss-alliances-game.test.ts` (issue #537): the `bosses` field (round trip, a version 3 record without it, broken entries, merge of two tabs, reset, a newer record), the keeper, the run snapshot's `rewarded` flag, and a whole Game (a persuasion saved at once and met friendly in a new run, the turn back saved and kept after a reload, the reward once per run, the reconciled Continue, two bosses on their own).

Round trip of every field; the version 1 migration; each broken field read on its own; broken JSON; the read-only newer version (a write is refused); a store that throws on read and on write; the reset keeping the staircase, the tab taking the reset over (the next save does not merge the old progress back, a later unlock saves alone, the queued notices cleared), the sandbox, a read-only record and a newer stored record refusing it (`tests/meta.test.ts`), a run under way at the reset advancing nothing (`tests/roots-book-game.test.ts`); two tabs (an unlock in one, a page in the other, both in the store); the merge rules (earlier unlock time, higher page, higher counts dropped when unlocked, staircase either way); the debug page never reaching the store (`tests/roots-book-game.test.ts`).

Beings truly seen (#1283) use the optional v3 field `seen`, read by the bestiary only. Missing means the record is older: it starts as `firsts.bestiary`, so nothing already discovered is locked again. Tabs join their lists. It never counts towards completion or achievements.

Recipe-book visits (#1223) use the optional v3 field `openedRecipeBooks` (only `recipes` and `nourishment`). Missing means neither visited. First views are unioned across profile imports and tab writes, survive new runs, Rebirth and the Roots debug reset, and do not count towards completion. The run snapshot, generator and unlock conditions are unchanged.

Lucid Dream (#1502): legacy profile flag `awakeningGiftClaimed: true` still parses and merges, but no longer grants a practice. Legacy run-start `lucidUnlocked` is honored for reconstructing old seeded reservations, not for fresh runtime draws; new runs use false. Held and already assigned practices are preserved. Threshold Guardian friendship is run-local (the existing boss flags, actor faction and reward checkpoint), and floor 5 ignores profile room/boss alliance memory. Floors 1–4 still inherit profile friendship. No generation or save-version change.

The Path of Peace (#1434): the run save holds `story.flags.peaceful: true` while the run has never switched to negative intentions. Missing or false means it does not count.

Broken doors at home (#1456): optional profile list `brokenGates`, written at once when a bomb breaks the left-hand or the threshold door of the living room, unioned on import/merge and forgotten by the Roots debug reset. Each door listed starts every guided run broken, so its doorway is open. Missing means both start closed. No version change.

Welcome in the crown (#1382): optional profile flag `crownWelcomed: true`, written when the first welcome of the opening reaches its end, unioned on import/merge and forgotten by the Roots debug reset with the achievements it depends on. Missing means not heard. Having transcended the Ego is not stored apart: it is read from the achievements `ego.only-love-is-real` and `sun.illumination` together (`AchievementKeeper.transcended`), so profiles from before this change count too. A run in the crown keeps `story.flags.fromCrown` until the body first goes underground. No generation or save-version change.
