---
name: sotano-persistence
description: How The Roots stores anything between sessions or runs - every browser key, the save record and its versions, the run save and the export file (issue #186), what must never be written, and how a change to storage is recorded. Use it EVERY time a feature or implementation reads or writes browser storage (localStorage, sessionStorage, IndexedDB, files), adds a field to a saved record, changes a version, a migration, a reset, the export or import, or the run save, and EVERY time something must survive a reload, a closed tab or a new run. This skill is living: after each change to how persistence works, update it in the same change (section 8).
---

# The Roots persistence skill

Persistence is young: the save record is the first version and the run save and the export file are being designed (issue #186). Every rule below was decided by the owner or is built in code today. Read section 2 (what exists) before you touch storage, and section 7 (what is decided, what is open) before you design anything new.

Related: [sotano-docs](../sotano-docs/SKILL.md) (docs in English, indexed), [sotano-issues](../sotano-issues/SKILL.md) (how an issue is resolved), [sotano-achievements](../sotano-achievements/SKILL.md) (unlocks are writes), [sotano-i18n](../sotano-i18n/SKILL.md) (any new text shown to the player).

## 1. When to read this skill

Read it, and the design docs it names, when a change does any of these:

- writes or reads `localStorage`, `sessionStorage`, IndexedDB, a file or a download;
- adds, renames or removes a field of a saved record, or changes what a record means;
- bumps a version, adds a migration, changes a reset, or touches the merge of two tabs;
- makes something survive a reload, a closed tab, a death or a new run;
- adds the run save, the export or the import (issue #186).

If the change only reads a value the game already holds in memory, this skill does not apply.

## 2. What is stored today (built)

Source of truth for the record: `docs/design/built/progression/SAVE.md`. Code: `src/game/meta.ts`.

| Key or store | Module | Format | What it holds | Who writes it |
|---|---|---|---|---|
| `the-roots.meta` (localStorage) | `src/game/meta.ts` | JSON, `v: 3` (`META_VERSION`) | The save record: the Roots' page, achievements and their unlock times, counts, the staircase unlock, the pact, the Echo's place (`fade`), requests answered, first-time lists (`firsts`), the bosses' dispositions (`bosses`, issue #537) | `saveMeta` on every unlock, count change, run end with the page advanced, the Echo, the pact, a boss persuaded or turned hostile again |
| `the-roots.settings` (localStorage) | `src/game/settings.ts` | JSON `{ v: 1, fov, practiceLight, intentionLight, torchLight, objectLight, adaptiveQuality?, graphicsProfile? }` | Field of view, the adaptive quality switch (on by default) with its highest level (0 Full to 3 Minimum), and the four light switches (the practices', the intentions', the torches' light and the light on objects, all on by default). Each field is read on its own; a broken one reads as its default. The light fields are optional: a record without them reads both on | `saveSettings` (every field at once, from `Game.saveGraphics`) |
| `the-roots.sanctuary` (localStorage) | `src/game/meditation-view.ts` | JSON `{ mute, calm, voice }`, no `v` field | Sanctuary preferences | `savePrefs` |
| `the-roots.photos` (localStorage) | `src/game/polaroid.ts` (`PHOTOS_KEY`) | JSON `{ v: 1, photos[] }` (`PHOTOS_VERSION`), at most `MAX_PHOTOS` = 24 | The polaroid album, each photo a small image | `PhotoAlbum`, through `main.ts` |
| `the-roots.news` (localStorage) | `src/game/news-panel.ts` (`NEWS_KEY`) | JSON `{ v: 1, dismissed: [ids] }`; a broken record reads as none, a newer `v` is never written over | The ids of the news items the player asked not to see again (issue #1188) | `dismissNews`, only when the news panel closes with its box ticked. Never for a version without news, nor in a `?news` preview |
| `the-roots.dream-answers` (localStorage) | `src/game/dream-answers.ts` | JSON `{ v: 1, choice, entries[] }`, at most 80; a newer `v` is never written over | The player's answers to the question at the end of each dream (#1494). Personal: never sent, never exported | `createDreamAnswers`, on an answer, a pick or a skip; deleted by Clear local history |
| language (localStorage, `STORAGE_KEY`) | `src/i18n/dom.ts` | the locale code as a string | The chosen language | `setLocale` |
| `roots.mute.music`, `roots.mute.sfx` (localStorage) | `src/audio/mix.ts` | `'1'` or `'0'` | Each bus's mute | the mixer |
| `roots.volume.general`, `roots.volume.music`, `roots.volume.sfx` (localStorage) | `src/audio/mix.ts` | a decimal string, 0 to 100 in steps of 10 (`VOLUME_STEP`); missing or bad reads as 100 | The three volume levels of the Sound page | `setVolume` (the sliders and their -/+ buttons, `src/game/landing.ts`) |
| IndexedDB `the-roots`, object store `run`, key `current` | `src/save/run-store.ts`, `src/save/run-autosave.ts` | `{ header, bytes }`: the plain `RunHeader` beside the gzipped JSON of the `RunSnapshot` (`RUN_VERSION` 1 with `GEN_VERSION`) | The one saved run in progress (issue #497), with each boss room's `rewarded` flag (issue #537) | `RunAutosave`: at the first calm moment after entering a room or a floor, completing a normal combat room, a boss encounter, or the final challenge wave (after rewards spawn), opening the pause card from play (issue #996: the state going from play to paused, at once when calm; not from prompts, meditation, inventory or other screens, never from the death screen), 60 s of play, or the tab hidden; deleted by a death, the ending and a new run |
| `the-roots.critical-run` (localStorage) | `src/save/run-critical.ts`, `run-autosave.ts` | Existing RunSnapshot JSON, at most 1,500,000 characters | Emergency checkpoint while IndexedDB compression/write is pending; same run only (or empty slot), newer timestamp, compatible version | Milestone boss victories, fixed tree/landmark practice pickups and cloud progress; remove on exact IndexedDB commit or run deletion |
| `sotano.dimension.postit` (localStorage) | `src/dimension/game.js` | JSON | Post-it marks of the dimension page (a separate page, not The Roots) | the dimension page |
| `sotano.dimension.restart` (sessionStorage) | `src/dimension/game.js` | `'1'` | A one-shot restart flag of the dimension page | the dimension page |

New Polaroids are bounded to 88 KiB of JPEG data URL each; a 24-photo album leaves room for other localStorage keys. Existing JPEGs are not recompressed.

The public Sanctuary entry (#1506) waits for the run store to be read and uses the existing replacement question before replacing a stored run. The query flag is one-shot and is removed on entry or decline; the first checkpoint sits beside the existing Roots Sanctuary chest. A finished visit commits the existing opened-chest state and its one reward together, using the critical checkpoint. No new storage or save fields.

Nothing else survives. Ordinary run snapshots are saved at calm moments (RUN-SAVE §4); completed boss victories and milestone practice pickups use the transaction checkpoint in §10. Sky victories and claimed gifts patch the safe dungeon base and resume at the latest won island; the bounded journal protects the completed checkpoint against an immediate reload. Everything between two checkpoints is lost at reload. The export file (`.rootsave`, RUN-SAVE §8) is a download the player keeps; the game stores no list of files.

### 2.1 Rules the code already keeps (do not break them)

1. **Storage never throws.** Blocked storage, a private window or a full quota read as the default and skip the write. Wrap every access in try/catch (`localStore` in `meta.ts`, `dom.ts` as the model).
2. **A newer build's record is read-only.** `v` higher than the build's version reads as the default with `readOnly`: the game plays, earns nothing persistent and never writes. An older build must never destroy a newer record.
3. **Each field is checked on its own.** A bad field reads as its default; the good ones are kept; unknown fields are dropped (`clean` in `meta.ts`).
4. **Writes merge with the store.** `saveMeta` re-reads the store and writes the union (`mergeMeta`): unlocks at the earlier time, the higher page, the higher count, the earlier times. Two tabs never overwrite each other.
5. **Generation never reads the save.** The game hands `newRun` the page and the mastery level at that moment; carving never touches storage. The `localStorage` flag read inside `carve()` was rejected (`docs/reviews/sky.md` row M7).
6. **The sandbox and the lab never write.** They use an in-memory record with `noStore`. A debug page (`S.roots(n)`) is in memory only and never reaches the store.
7. **A reset is the one write that is not merged.** `resetMeta` forgets the Roots (page, achievements, counts) and keeps the staircase unlock and the Echo's place (`SAVE.md` §4).
8. **Migrations move forward, once.** A version 1 or 2 record is migrated on read and written back as the current version at the next save. Version 3 inserted page 5, so a version 2 record on page 5 or later moves one page on (`V3_INSERTED_PAGE`), so the player does not skip the new page.
9. **An unlock is written at once.** A closed tab never loses it (`achievement-keeper.ts`).
10. **The run save never touches the record.** Saving, deleting, continuing or importing a run never writes `the-roots.meta` or the photos; an import merges its meta part by `saveMeta` (never lowered) and replaces only the run (`tests/save-autosave-game.test.ts`).
11. **Continue only for a resumable run.** The store is read once at the start (`RunAutosave.open`): a run of this build that parses whole is offered; a run of an older generation or schema is migrated and offered too (`migrateRun`, its player wakes in the clouds in generation 66 and at the foot of the giant tree from 67 on), and its stored bytes stay until the migrated run is saved; an older run that cannot be read stays protected behind the replace question; a broken run of this build is deleted; a newer build's run is never offered, written over or deleted, and runs of this build are then not saved. Nothing is written or deleted before that read (`discard` does nothing until then), and nothing behind the title (Continue may still replace the run there).
12. **A death, the ending and a new run delete the run save**, through the writer, so the delete is the last write. The sandbox, the lab and a `?sky` start never attach the autosave.
13. **An import asks before it writes, and a refused rebuild never deletes.** When a file's run would replace a run here (saved or under way), nothing (record, photos, run) is written until the player agrees on the replace-save page (`prepareImport`, then `applyImport`, `src/game/save-flow.ts`). A refused Continue or file's run never deletes the stored run: the fallback run is `newRun(…, { keepSaved: true })` (`resumeSaved`; `tests/save-autosave-game.test.ts`). Play asks before a new run whenever a run is stored (`RunAutosave.header` non-null), even one Continue could not rebuild. A file's run over a run under way that is not calm (so cannot be saved first) writes nothing (`applyImport` answers `save.importNotCalm`).
14. **A boss's disposition is saved at once and merged by the later word.** A boss persuaded or turned hostile again is written at once (`AchievementKeeper.recordBoss`). `mergeMeta` keeps, for each boss, the entry with the later time, so a tab never undoes another tab's change. The reset keeps the dispositions (SAVE.md §4). The sandbox and the lab never write them.

A run stores Rapport’s optional per-slot charge alongside held materials. Older saves have none; loose cubes, their origin cells and charge are still discarded at Continue. Room flags also save an optional `revisited: true` only after the writing practice's one clear reroll and repair are spent. Old saves omit it and remain eligible; most rooms omit it on new saves too.

Laboratory welcome gifts reuse the saved room visits and ordinary flask pickups. A room already visited is never backfilled; the first station is determined from visited laboratory rooms before adding the current room. This needs no new save field or version.

## 3. Versioning policy (what the code does now)

- Each saved record carries an integer `v`. A missing or broken `v` reads as the default.
- The current record version is `META_VERSION` (3). Bumping it needs: a migration in `loadMeta`, a row in the reading table of `SAVE.md` §2, and tests for the old version.
- Optional fields are added **without** a bump when an old record reads correctly without them (`firsts`, `pact`, `fade`, `requests`, `bosses` from issue #537, which an old record reads as no boss allied). A bump is for a change an older reader would misread.
- Versions of other keys (settings `v: 1`, photos `v: 1`) follow the same rule: a bad or newer `v` reads as the default, never written over.

## 4. Tests that must stay green

- `tests/meta.test.ts` (the record: round trip, broken JSON, unknown or newer version, migrations 1 to 3, merge of two tabs, reset), `tests/settings.test.ts`, `tests/polaroid.test.ts` (the album), and `tests/roots-book-game.test.ts` (the page on a run).
- `tests/boss-alliances.test.ts` and `tests/boss-alliances-game.test.ts` (issue #537): the `bosses` field, its merge and reset, the keeper, the snapshot's `rewarded` flag, and a whole Game (the persuasion and the friendly meeting, the turn back, the reward once, the reconciled Continue).
- A change to storage adds tests with an in-memory `MetaStore` (`noStore` or a plain object with `read`/`write`), never with the real `localStorage`.
- `npm run typecheck` and `npm test` before every commit (`CLAUDE.md`).

## 5. Things that must never be persisted

- Anything that comes from `Math.random` or the RNG state. Generation is from the seed and the page.
- Practice scratch memory (`ItemApi.memory()`), the shown page of the book, debug overrides.
- The trust meter. The owner removed it on 2026-12-02 (`docs/design/built/presences/REQUESTS.md`). The save's `requests` count is still read and merged for older saves, but nothing writes it now.
- Cracks and flowing elements of the world (WORLD-STORAGE §9.5, owner decision: saves keep only the player's changes).
- Anything a sandbox or lab run produced.

## 6. The current known drift (fix it when you touch the area)

- `docs/design/built/progression/README.md` and `docs/design/built/README.md` still say "save record (version 2)"; the record is version 3. `SAVE.md` §2 says "a version higher than 2" where it means 3.
- `docs/design/not-built/levels/WORLD-STORAGE.md` §9.1 (and §7.3, §7.4, §8 step 6) say a run save is out of scope. The owner's decision of 2026-12-03 puts it in scope; amend it when the run save ships its design.
- `docs/research/TECHNICAL.md` §11 plans IndexedDB for the meta record too. The built record stays in localStorage.
- `src/game/meta.ts` refers to "SAVE.md, Versions" for the migration history, but `SAVE.md` has no such section. Add it (section 3 of this skill is the summary).
- `the-roots.sanctuary` has no `v` field; add one before anything else reads it.

## 7. Decided and open (issue #186, the first version of the full persistence)

**Status (2026-12-05, issue #504):** the triggers, Continue, the export and the import of a run are built (`src/save/run-autosave.ts`, `run-part.ts`, `src/game/save-menu.ts`). Owner's file name: `.rootsave` (#504); `.roots` is still accepted by the picker. Not encrypted (decision below). The recorded Playwright check of RUN-SAVE §13 is still to do.

**Earlier status (2026-12-03, branch feature/186-save-system):** built in code and tested: the file envelope and the import plan (`src/save/file.ts`, `transfer.ts`), the play-write log of the dungeon and its fingerprints (`src/world/world.ts`, `src/save/voxel-log.ts`), the run store in memory and IndexedDB (`src/save/run-store.ts`), and the snapshot, resume and calm rule of the Game (`src/save/run-snapshot*.ts`, `run-calm.ts`, `run-census.ts`), with a whole-Game round trip. Not built: the triggers, the import of a run, the export menu. Section 2 above does not list them as stored until they ship.

**Decided by the owner (2026-12-03, answers to the issue's questions):**

- The scope is the **run in progress** plus **export**: the player can save the game in progress and export it to a file. (This overrides the earlier note in `WORLD-STORAGE.md` §9.1 that saving a run is out of scope; that section must be updated in the same change.)
- The exported file is **not encrypted**. The issue's "light encryption" is dropped: any key in the client is obfuscation, not protection.
- A save from an older `GEN_VERSION` is **migrated**, never discarded (#1283, RUN-SAVE §9.4). Every new field of the snapshot needs an entry in `RUN_FATES` (`src/save/run-fates.ts`): kept or rebuilt. The steps of a new generation are in [sotano-generation](../sotano-generation/SKILL.md).
- Voxels: a save keeps only the player's changes (§9.5 above); the tree is generated whole at the start of the run (§9.3).

**Open (to be decided before the code):**

- Storage engine for the run save: `localStorage` (as the record today, 5 MB quota) or IndexedDB (`docs/research/TECHNICAL.md` §11 plans IndexedDB for the run and the meta). The voxel deltas may exceed the quota.
- The export file's format (JSON, compressed, base64) and its name and size limits.
- The import rules: which version and `GEN_VERSION` are accepted, and what happens to an import that would overwrite the current progress (the merge rules of section 2.1 apply to the meta part; the run part is replaced).
- When the run is saved: on room change (`TECHNICAL.md` §11) or on a timer, and how a death removes it.

Until these are decided, the design goes through `docs/design/not-built/` and the three-party review (`sotano-design`, `sotano-docs`).

## 8. Keeping this skill alive

- Any change that alters a key, a format, a version, a reset, a migration, the merge or what is never saved updates this skill **in the same change**, and `SAVE.md` (or the new design doc) with it.
- Move a decided item from section 7 into section 2 when its code ships. Remove it from section 6 when its drift is fixed.
- Record each change of the persistence rules in the log below, with the date and the issue or PR.

### Log

- 2027-01-01 (#1456): optional `brokenGates` (`left`, `threshold`) in the save record: the home's closed doors a bomb has broken start open in later runs. Union on merge, forgotten by the debug reset. No version change. Tests: `tests/roots-onboarding.test.ts`, `tests/boss-alliances-game.test.ts`.

- 2026-12-29 (#1338): Continue and Load from file check a restored player's full collision box after world restoration. Only an overlapping body moves: first vertically to the nearest safe supported standing space, then a safe floor spawn if the column is sealed. No world edits, inventory loss or version change; if no safe spot is available, the existing refused-rebuild path preserves the stored run.

- 2026-12-27 (#1292): from generation 67 on, an older run wakes at the foot of the giant tree instead of the clouds. `wake` keeps its two values; it is not saved over by an ordinary save until its card has been shown. No key, `RUN_VERSION`, `GEN_VERSION` or `META_VERSION` change. Tests: `tests/save-old-runs-tree.test.ts`.
- 2026-12-26 (#1283): optional `extra.homeMeetings` `{ met, done, garden?, blocks?, page?, entered?, ways? }` in the run save: the Presences met and done at home, what is half given there, the castles entered and the places revealed by a guide. Absent in older saves, which read as none. The Echo at home reads the run's own `inputs.echoKept` and takes the given practice out of the record's `fade.kept.pool`; `fade.kept.item` is not touched. No `META_VERSION` or `RUN_VERSION` change. Tests: `tests/presence-residents-game.test.ts`, `tests/home-meetings.test.ts`.
- 2026-12-22 (#1188): new key `the-roots.news`, `{ v: 1, dismissed: [ids] }`: the news items dismissed for good. Not part of the save record, the reset or the export file. No `META_VERSION`, `RUN_VERSION` or `GEN_VERSION` change. Tests: `tests/news.test.ts`.

- 2026-12-21 (#996): opening the pause card from play saves the run at once when the moment is calm, and at the first calm moment after it otherwise (`Game.pauseSave`); the trigger is the frame's state going from play to paused only, so prompts, meditation, inventory and other screens do not save, and neither does the death screen. The calm rule is unchanged. No key, format, version or migration changes. Tests: `tests/save-autosave-game.test.ts` (the pause describe).
- 2026-12-26 (#1283, proposed): a run of an older generation wakes in the clouds instead of being refused. Optional `wake` (`card`, then `quiet`) in the snapshot and optional `story.lists.gone` and `story.lists.departed`; no key, `RUN_VERSION` or `META_VERSION` change. An older file run is `replace`, not `runDiscarded`. This replaces the saved-run part of the #944 entry below; seed links are unchanged. Tests: `tests/save-old-runs.test.ts`, `tests/save-old-runs-game.test.ts`.
- 2026-12-21 (#944, pre-1.0 generation cleanup): only the build's own `GEN_VERSION` (64) is replayable (`canReplayGeneration`); the replay table of older generations (50 to 63) is gone. An older stored run is answered `unsupported` (no Continue, kept behind the replace question until a New game), an older file run is `runDiscarded` while its progress merges, and a seed link's `v` is ignored (`sharedGeneration` returns `GEN_VERSION`). No key, format, `RUN_VERSION` or `META_VERSION` changes. Documented in RUN-SAVE §9.2.
- 2026-12-11 (#379, generation 58): `GEN_VERSION` is 58 (`TOP_ALEMBIC_GENERATION`, `src/core/seed.ts`), the owner's approved bump for the top alembic of the stars. A saved run of generation 57 is not replayable: it is classified `discard` (`classifyStored`) and deleted when read, as rule 11 says for any other generator, and its code opens as a new code. No key, format, `RUN_VERSION` or `META_VERSION` changes: a generation bump alone does this. Open: WORLD-STORAGE §9.6 says the save version is bumped on a generator change; this bump does not bump it (the owner's decision is needed on whether a bump is required).
- 2026-12-11 (#873, generation 59): central temple geometry follows the top alembic at generation 58. Generations 50–56 and 58 remain explicitly replayable where audited; generation 57 is not replayable after the top-alembic change. Generation 59 records the fifth-floor temple and floor-six landing. Tree allegiance stays in optional v3 meta (`alliedRooms` and boss dispositions); run snapshots retain each Tree boss's updraft latch and spent lift landing. No save format version changes.
- 2026-12-11 (#379, the vegan book and the Book of Secrets): `firsts.practices` gains `art-of-nourishment` when Every Way Out (`tree.branches.all`) is unlocked or the Panda is won (`Game.achieved`, `Game.guardianWon`, the write goes through `recordFirst` like any first time), and `bookofsecrets` on its first gain (as before). An older save that already holds Every Way Out opens the vegan book on read (`Game.recipeAccess`), with nothing written. No key, format, version or migration changes; `META_VERSION` and `RUN_VERSION` stay. Tests: `tests/tree-unlocks.test.ts`.
- 2026-12-11 (#342, stacking by default): no key, format, version or migration changes. The run save keeps its `pools.taken` as before, but a restore now puts every held stackable practice back in the pools (`ItemPools.reconcileHeld`), so a save written before the change reads with the new rule. A single practice is still marked taken when gained (`ItemPools.gained`). The save record and the run snapshot are unchanged, and `RUN_VERSION` and `META_VERSION` stay. Tests: `tests/stacking-default.test.ts`.
- 2026-12-11 (#640, presences leave after their exchange): no field added, no bump. A resumed run places the Gardener again (`begin` runs `spawnGardener`, it has no room so the save does not hold it). `restoreGardener` reads the saved `projections.byId.gardenGiven` record: all three materials given means the Gardener has left and is released again; a partial record keeps its place with the materials it holds. The record is no longer cleared when the Gardener leaves. The Child, the Mender and the Cartographer are room presences: a released one is not in the saved beings, so it is not restored.
- 2026-12-09 (#666, all-voxel durability): Ice wardens add optional `bodyDamage` pairs for unique, still-present non-leg cube IDs. Damage is positive and below the same variant threshold that applies to leg cubes. `legDamage` stays separate and old missing cubes and leg cracks remain valid; earlier readers may ignore the new body cracks, but they still retain missing cells and leg wounds. No run or generation version change.
- 2026-12-09 (#666): `extra.iceGuards` is optional and limited to the seeded 7–21 ice-temple sentries (old populated v52 previews retain their three original guards). The optional `iceSquadCount` freezes roster size and `iceBeamBlocks` tracks at most eight existing terrain voxels, never regenerates them. A charged sweep is not saved. Optional variant ranks select an append-only cube catalogue from the run seed and slot; a missing rank keeps the old canonical body. New sentries can fit a smaller valid stance, but loading never resizes an established specimen. Optional sparse `legDamage` pairs record positive excavation below the selected variant's hardness for unique, still-present leg cube IDs. Restoring a warden never heals a cracked leg cube or rebuilds broken legs or writes its footsteps a second time; legacy worlds do not acquire a squad. Standing guards verify support and full-height clearance after terrain restoration; blocked guards may find a nearby free stance and otherwise preserve their saved damage while pending.
- 2026-12-09 (#661): diamond and settled sand use ordinary material IDs in the terrain edit journal and hand. A restored v52 desert run wakes sand over saved removed supports in bounded batches (eight terrain entries per step); the menu backdrop does not simulate it. No snapshot format change.

- 2026-12-08: the mixer gains three volume levels (issue #618): `roots.volume.general`, `roots.volume.music` and `roots.volume.sfx`, each a string from 0 to 100 in steps of 10. Kept beside the mute keys in `src/audio/mix.ts`, not in `the-roots.settings`, so the graphics record and its writes are unchanged. A missing or bad value reads as 100 and each level is read on its own; a store that throws keeps the level for the page only. Tests: `tests/volume-mix.test.ts`, `tests/music-gain-chakra.test.ts`.
- 2026-12-08: the run snapshot no longer carries the Lucid Dream's `phase` field (its room box). The phase is the status timer `phase` in `statuses`, which the snapshot already keeps, so a resumed run flies on from the same timer. No `RUN_VERSION` bump: the new build ignores an old save's `phase` field. Known cost: a build from before #613 reads a save without `phase` as broken and deletes it (run-snapshot-parse `nullable`), so a rollback of this build loses the run in progress. Issue #613.
- 2026-12-06: the save record gains an optional `bosses` field (issue #537): each boss the player left on their side (`allied: true`) or turned hostile again (`allied: false`), with the time of that word. Only changed bosses are kept; a boss without an entry is hostile. No bump: a version 3 record without it reads as no boss allied, and nothing already saved is lost. `mergeMeta` keeps the later word per boss; `resetMeta` keeps them; `adoptMeta` copies them. The run snapshot's boss rooms gain an optional `rewarded` flag (a save without it reads as defeated; `RUN_VERSION` stays 1). Tests: `tests/boss-alliances.test.ts`, `tests/boss-alliances-game.test.ts`.
- 2026-12-06: the graphics record (`the-roots.settings`) gains four optional booleans, `practiceLight` and `intentionLight` (the dynamic lights of DECISIONS §15.1), `torchLight` and `objectLight` (the room light and the light on objects, docs/art/LIGHTING.md §3). No bump: a record without them reads each on, as the field of view's old record did, and each boolean is read on its own. Writes always carry all three fields, so a field of view change never drops a light switch. Tests: `tests/settings.test.ts`.
- 2026-12-06: completed combat rooms clear their logical seal before autosaving, and normal clears, boss victories and final challenge waves explicitly request a calm checkpoint after rewards spawn (issue #497). The 60-second trigger and save format are unchanged.

- 2026-12-06: the Echo's kept practice (`the-roots.meta` `fade.kept`, and the run snapshot's `echoKept`) gains an optional `pool`: every keepable practice the death carried (issue #518). Optional, no bump: an older record reads as before, and a pool-less or empty-pool record gives its `item`. `RUN_VERSION` stays 1 for the same reason as the entry below; the parser of the snapshot accepts the field, so a run save with it resumes. Tests: `tests/presences-messengers.test.ts`, `tests/meta.test.ts`.
- 2026-12-05: the run snapshot's blood field is the blood heart's provisional container, `{ t }` (seconds charged), replacing the old healing `{ left, t }` (issue #498). The parser reads only `t`, so an old `{ left, t }` would load as a charge with the old seconds. `RUN_VERSION` stays 1 on purpose, as RUN-SAVE §9 decides: the game writes no run save yet, so no older save can exist in the wild, and this is accepted for that reason. Later shape changes bump the version by hand.
- 2026-12-05: issue #504 second review: Play asks before a new run whenever a run is stored, also after a refused Continue (before, Play skipped the question there and the new run replaced the stored run); a file's run over a run under way that is not calm writes nothing; an agreed import while the menu is busy stays pending. Rule 13 extended.

- 2026-12-05: issue #504 review fixes: an import whose run replaces one here asks first and writes nothing before the answer; a refused Continue or file's run never deletes the stored run (`newRun` `keepSaved`); `RunAutosave.discard` does nothing before `open` has read the store. Rule 13 added, rule 11 extended.
- 2026-12-05: issues #497 and #504: the run save ships. Autosave through `RunAutosave` at the calm moment after a room, a floor, the menu or 60 s of play; deleted by death, the ending and a new run; Continue only for a resumable run; Save to file and Load from file in the menu's Save and load page (download and the system's file picker, no list of saves). The file's run part is `{ runVersion, genVersion, snapshot }`. Rules 10 to 12 added.
- 2026-12-03: generation reads the generated world (owner decision, RUN-SAVE §7): play writes beside the staircase, lava or leaves never change generation (`tests/save-generation-reads.test.ts`).
- 2026-12-03: import and run store fixes (issue #186): a saved run newer than this build is never replaced by an import (`localRunNewer`); the Echo's place comes from the file only when the file's run is kept; `RunWriter.remove()` deletes after the write in flight, and a write that fails after a cancel does not restore the cancelled run; one `RunHeader` (run-store.ts).
- 2026-12-03: the run save is built in code on feature/186-save-system (slices 1, 3, 4, 5a): file codec, world log and fingerprints, run store, snapshot and resume with the whole-Game round trip. Still open: slice 5b (triggers, import of a run), the berserk and guilt sources, the export menu (UI).
- 2026-12-03: skill created. Current state: save record v3 (`the-roots.meta`), settings v1, sanctuary prefs, photos v1, language, audio mute. Run save and export in design (issue #186). Owner decisions as in section 7.

## Potion time (timed HUD)

Active potion entries carry optional `seconds` and `totalSeconds`; the old `rooms` field remains readable. A legacy room effect converts each remaining room to 60 seconds; a legacy floor effect gets 240 seconds. Pause and offline time spend none. Import and Continue retain seconds and the original duration without changing the generation version.

- #737: keep the worm’s diamond refuge and remaining sand-walking seconds in the optional calm-worm snapshot fields. Old dead worms start a seeded full interval without consuming the attack RNG; a rewarded guardian never starts a replacement timer.

- #648 (2026-12-11): the worm's calm (shown as its joints' colour, no bar) is the calm-worm snapshot's existing `warmth` (the force of positive intentions on its head), now out of a fixed total of 2000 (1000 before). No new field and no migration: the calm is never reset or decayed, an untamed save keeps its raw `warmth` (a legacy value under 2000 stays untamed), and a saved `tamed: true` stays tame. The colour's timer (`calmAt`), the head's rise (`lift`) and the opening chosen for a surfacing (`opening`, drawn at the telegraph, never in a calm state) are not saved. The swallowed blasts (`mouthBlasts`) are still not in the snapshot, as before #648: a reload starts their count again (open: whether to keep them).

- 2026-12-10: each run's boss room has optional `allyThisRun`, absent in old saves, recording authentic conversion/reaffirmation for that floor. Reversion clears it; global dispositions and achievements never infer it.

- 2026-12-23 (#1223): optional v3 `openedRecipeBooks` is the union of actual first visits to Recipes/Nourishment. Profile-only, independent of discovery and completion; retained by reset and export/import. No run save, generation or version changes.

- 2026-12-29 (#1351): the run snapshot's optional player field `affirmationCooldownMs` keeps 1–1000 milliseconds of remaining simulation-time cooldown. Ordinary saves and Ego checkpoints write the live remainder; an absent field is ready. Continue and import restore the interval without counting offline time. No run, meta or generation version bump.

- #1373: optional profile flag `awakeningGiftClaimed: true` is monotonic across save merging, import and Roots reset. Only an eligible genuine new run entering play claims it, not a title backdrop or resumed run. The ordinary inventory snapshot and critical checkpoint carry the actual one-time practice; no version or generator bump.
- #1382: optional profile flag `crownWelcomed: true`, monotonic across merges and import, forgotten by the Roots reset. Whether the Ego is transcended is derived from two achievements and never stored. The run keeps `story.flags.fromCrown`. No version or generator bump.
