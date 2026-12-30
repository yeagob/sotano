# The run save, and the save file (export and import)

**Ice-temple encounters (#666):** optional `extra.iceGuards` stores each warden's fixed spawn index, pose, missing cells and sparse wounds: the existing `legDamage` plus optional `bodyDamage` for intact non-leg cells. Older saves still keep any broken cells and leg wounds. Terrain footprints restore through ordinary terrain edits, never by replaying the animation. Earlier generations omit the field. [Identity and stability details](../../built/levels/ICE-WARDENS.md).

Up: [not-built progression](README.md) · Status (2026-12-05, issues #497 and #504): slice 5 is built except the recorded Playwright check: the autosave and its deletes (`src/save/run-autosave.ts`, hooks in `Game`), Continue, and the menu's Save and load page with the export and the import of a run (`src/save/run-part.ts`, `src/game/save-menu.ts`); §17 says what the build does where it differs from the text below. This document moves to built/ after that check. Earlier status: partly built (issue #186, branch feature/186-save-system): the file codec and the import plan (slice 1), the world's play-write log, fingerprints and RNG state (slice 3), the run store in memory and IndexedDB (slice 5a), the snapshot, resume and the calm rule (slice 4), and a whole-Game round trip test. Not built: the triggers that save and delete the run, the import of a run with its question (slice 5b), the export and import menu (UI, a separate design agent), and the berserk and guilt sources, which are rebuilt from their flags. This stays in not-built until slice 5b ships. The defaults of §16 are the ones the build uses. Built neighbour: the save record, version 3 ([SAVE](../../built/progression/SAVE.md)). Voxel storage: [WORLD-STORAGE](../levels/WORLD-STORAGE.md). Living rules: the `sotano-persistence` skill.

The first full persistence of The Roots: the run in progress is saved so that a closed tab or a reload resumes it, and the player can export everything they keep (the save record, the photos and the run) to one file and import it on another browser or device.

## 1. What the player notices

- They close the tab in the middle of a run, on floor 3. When they come back the menu offers **Continue**: the run comes back at the door of the last room they walked into, with their practices, hearts, keys, bombs, hand, the blocks they broke and placed, the chests they opened and the projections they released.
- Death ends the run and its save. A finished run ends its save too. There is never a save to "go back to" after a death.
- In the menu, a **Saved game** section says when the run was last saved and offers **Export save** and **Import save**. Export downloads one file. Import reads one file: the progress in it is added to the progress already here (never lowered), and the run in it, if any, replaces the saved run after a question.
- Nothing else changes. Autosave makes no sound and shows no toast.

## 2. Owner decisions (binding, 2026-12-03)

1. **Scope**: save the run in progress, export it to a file and import it (issue #186 asks for both).
2. **No encryption.** The file is plain; compression and base64 are allowed; no XOR, no key in the client. The issue's "light encryption" is dropped.
3. **Another generator** (replaced on 2026-12-26, #1283): a new `GEN_VERSION` never costs a player their run. A run saved by an older generation opens in the new world and its player wakes in the clouds in generation 66, and at the foot of the giant tree from 67 on (#1292) (§9.4, **proposed**). The first decision was to discard it ([WORLD-STORAGE](../levels/WORLD-STORAGE.md) decision 6).
4. **What the world keeps**: only the player's changes, never cracks or flowing elements (WORLD-STORAGE decision 5). The tree is whole from the run's start (decision 3).
5. **The meta part**: the save record v3 is built; the export carries it, and on import the meta part merges by the rules of [SAVE](../../built/progression/SAVE.md) §3; the run part is replaced.

**Conflict this resolves.** [WORLD-STORAGE](../levels/WORLD-STORAGE.md) decision 1 (§9.1) says "Run save in scope now? no", and its §7.3, §7.4 and §8 step 6 are marked "out of scope now". Decision 1 above supersedes it. WORLD-STORAGE must get an amendment line pointing here in the same change that builds slice 3 (§14); this proposal did not edit it, because that document is outside its folder.

## 3. What a run holds today

Read from the code (`src/game/game.ts` and the modules it owns). `Game` has about two hundred fields. Each falls in one of three classes:

| Class | Meaning | Examples |
|---|---|---|
| **Regenerated** | Rebuilt from the seed and the generation inputs (§6.1), in the same order, so it is not saved | the dungeon plan, item pools and pedestal reservations, every carved floor (`carveFloor`), the boss of each floor and `bossUsed`, the giant tree's stories, habitats' seed, the mountains' formula, rosters and waves of rooms not yet entered, the Roots' drawn practices and sites |
| **Saved** | Changed by play and not derivable | see §6 |
| **Dropped** | Transient, or a view of other state; rebuilt empty or recomputed | every Three.js object (meshes, views, scene groups, `ChunkRenderer`, particles, crack view), debris cubes, intentions in flight, missiles, bomb blasts and their causes, enemy projectiles, `spits` (closures), flow fields, the bus and its listeners (rebuilt by `inventory.rebuild` and `listenAchievements`), WeakMaps and WeakSets, the fps counters, sound voices, cosmetic randomness (`seedFx`), cracks (`damaged`), the element array (`elem`) |

What is **not serializable** today, and what the design does about it:

- **Closures**: `spits` (delayed actions), `returning`, the heart-kind roller on `pickups`, installed item effects. A save is only taken when no delayed action is pending (the calm rule, §4); the rest is rebuilt by the code that made it.
- **RNG streams**: `RunRandom` keeps up to seven runtime streams (`drops`, `loot`, `ai`, `guard`, `hearts`, `gifts`, `echo`), each an sfc32 `Rng` with four private 32-bit words. Forks are pure functions of the path and need nothing. The streams need two small accessors (state out, state in): 16 bytes a stream. Without them a resumed run would replay the drops from the run's start, which a player could learn and exploit.
- **Three.js objects**: never saved; everything visible is rebuilt from the saved state.
- **Practice memory** (`ItemApi.memory()`): plain numbers per practice, serializable. `docs/architecture/ITEMS.md` says "never saved"; that rule was written for between runs. See open question 5.
- **Desert edits (#661):** diamond mining and falling sand use ordinary terrain exceptions; diamond in the hand uses the material ID. After Continue, previously removed supports are inspected eight journal entries at a time to restart interrupted sand columns, never during the menu backdrop. There is no separate falling-item record or snapshot version change.
- **The voxels**: the dungeon is still the flat array `VoxelWorld` (7.8 MB, `src/world/world.ts`); WORLD-STORAGE's per-chunk exception store exists only for the ground outside it (`Mountains.edits`, `src/world/mountains.ts`), already in the 4-bytes-a-cell sparse form with the kinds of `src/sky/types.ts` (`Broken`, `Replaced`, `Placed`, `Story`). §7 says how the array's changes are captured.
- **The trust meter** named in the `sotano-persistence` skill no longer exists: the owner removed it on 2026-12-02 ([REQUESTS](../../built/presences/REQUESTS.md)). Nothing to save.
- **The sky and the dimension** are realms rebuilt on entry and released on leaving (`sotano-realms`); their changes do not survive leaving them today, so the run save does not keep them (§4).

## 4. The save point: a calm moment

A save is a snapshot of a **calm moment**, so that nothing in flight has to be saved. The run is calm when all of these hold:

- the run is live: not the sandbox or the lab, not started with a debug override (`S.roots`, `S.mastery`), the save record is not read-only;
- the player is alive, in the dungeon realm (not the sky, the dimension or the Sanctuary), on the ground, not in an element and not falling;
- no room is sealed or fighting; no wave, challenge or boss is under way;
- no bomb, intention, missile, projectile or delayed action (`spits`) is live;
- no blocking window is open except the menu (no banner, offer, choice, toll, death screen), no rite or ceremony is running, time runs at its normal scale.

The resumed run starts **where the snapshot was taken**, facing the same way. Because the snapshot is calm, the resume needs no combat state: awake projections in a cleared room keep their place, life, tier and faction, and start their behaviour fresh.

## 5. Storage engine

**Recommendation: IndexedDB for the run; the save record stays in `localStorage`.**

Estimated size of one run save (JSON, before compression):

| Part | Typical run (floor 4 to 6) | Heavy run (digger, builder) |
|---|---|---|
| Header and generation inputs | under 1 KB | under 1 KB |
| Room states of carved floors, chests, labs, kitchens, flags | 8 to 12 KB | 15 KB |
| Projections alive on activated floors (about 120 B each) | 6 to 24 KB | 40 KB |
| Pickups lying in the world (about 60 B each) | 3 to 18 KB | 30 KB |
| Player, practices, statuses, practice memory, RNG streams | 2 to 4 KB | 5 KB |
| Voxel changes at about 4 B a cell (WORLD-STORAGE §5.2) | 10 000 to 30 000 cells: 40 to 120 KB | 250 000 cells: 1 MB |
| **Total** | **60 to 180 KB**, about 20 to 60 KB gzipped | **about 1.1 MB**, about 400 KB gzipped |

`localStorage` could hold a typical run, but it is the wrong place:

- it stores strings only, so binary voxel data needs base64 (+33 %);
- it is synchronous: writing 0.5 to 1.5 MB at a room's door stalls a phone's frame;
- its quota (about 5 MB an origin) is shared with the save record and the photos (up to 24 images, about 0.6 MB): a heavy run filling the quota would make the next **achievement write** fail. Isolating the run in another engine protects the record.

IndexedDB stores bytes directly, is asynchronous, has a far larger quota and writes one value in one transaction (a half-written save cannot exist). It is the plan of [TECHNICAL](../../../research/TECHNICAL.md) §11. Its cost is an asynchronous interface, hidden behind a small store (§13) with an in-memory fake for the tests. If IndexedDB cannot be opened (blocked storage, an old private window), the run is simply not saved, once told by a toast, and nothing throws (rule 1 of the persistence skill).

The save record stays in `localStorage`: it is small, written synchronously at the moment of an unlock (a closed tab never loses it), merged across tabs, and built and tested. TECHNICAL §11 planned IndexedDB for it too; there is no strong reason to move it, so that line of TECHNICAL is superseded for the meta part.

Layout: database `the-roots`, object store `run`, one key `current`. Its value: a small plain header (run version, `GEN_VERSION`, run id, saved time, floor, seed label, play time) beside the compressed run bytes, so the menu can show **Continue** without decompressing.

## 6. The run snapshot

### 6.1 Generation inputs (what `newRun` was handed)

A run is generated from the seed **and** from values read from the save record at the run's start. The record changes during the run (an unlock raises the mastery level; meeting the Echo forgets its floor), so these are stored in the snapshot and the resume regenerates from them, never from the record:

- the seed (32-bit root) and its code;
- the run's mastery level and the global difficulty it set;
- the branch mobility lottery (`branchMobilityOnly`, absent in earlier G65 playtest saves): new runs reserve Ledge Grab and Wall Jump for their fixed branches only, whereas earlier runs keep their original lottery and copy rules;
- Defy Gravity's branch-only lottery (`wallSlideBranchOnly`): absent or false preserves its treasure eligibility independently of `branchMobilityOnly`; new runs set both true;
- the finite exterior (`finiteExterior`): new runs end at the landmark-defined rectangle; absent or false preserves the preceding G65 terrain including players already outside the new bounds;
- the curve of the Roots' mastery table the run was carved with (`rootsCurve`, issue #902; absent in a snapshot written before it, which resumes on the old curve: [REWARDS §2.2](../../built/levels/roots/REWARDS.md#22-saves));
- the Roots' page the run started on (it decides floor 0's easy layout) and whether the run will advance it at its end;
- the Echo's floor and what it kept, as read at the start;
- whether the staircase was carved (the staircase unlock at the start), and which ascent it carves (`ascent`: `heart` for every run started since issue #900; a save without it resumes with the corner staircase, the world it was saved in, see [ASCENT](../../built/levels/roots/ASCENT.md)).

### 6.2 What is saved

| Group | Content |
|---|---|
| Header | run version, `GEN_VERSION`, run id (random, made at the run's start), saved time, play time, a fingerprint per carved floor (§9.3) |
| World | the floors carved, in carving order; the tree stories grown (until the whole tree exists at the start, decision 3, which is not built: `stream()` still grows stories on approach); the dungeon array's changes (§7); the mountains' exceptions as they are stored (chunk, local index, material and kind) |
| Rooms | per room of each carved floor: visited, cleared, challenge entries and done; per floor: activated, the boss room defeated and open; the tunnels log; the deepest floor reached |
| Things in the world | each chest's opened or refused flag (in creation order); each alembic's and kitchen's state; doors unlocked; pickups lying in the world (kind, position, room, practice id or heart kind); the Waymark checkpoint |
| Projections | each living projection on an activated floor: its definition, tier, faction, room, position, life, scale, tags; the id counters (`spawnSeq`, `projectionSeq`, `projectionTier`, `summoner`) and the ally tally |
| Player | position, yaw, pitch, life, heart layers, star time, blood, breath, keys, bombs, the hand and its active slot (including optional per-slot Rapport charge and its version: an old full charge ±3 is promoted to ±4; a tagged version-2 stage three remains ±3), polarity, weapon, berserk, statuses and potion effects with the seconds left, stat sources that come from play (toll, guilt, blood, trickster) |
| Practices | the inventory as `Inventory.serialize()` already writes it (ids and stacks, in order); practice memory (open question 5) |
| Story of the run | the codex, the covenant, the Elder's reading and progress, presences' replies, the Gardener's gifts, the Mender, releases, star marks and secret pieces, the photo floors spent, the build count, the Roots' sites taken, the worm and serpent flags, the dimension's completion, spirit and captures, and the other run-scoped flags |
| Random | the state of each runtime stream that was used |

**The census test.** A test lists every own field of a `Game` and fails when a field is in none of the three classes of §3. A new field then cannot be forgotten: whoever adds it must say whether it is saved, regenerated or dropped.

### 6.3 What is never saved

What the persistence skill §5 lists (anything from `Math.random`, the shown page of the book, debug overrides, cracks, flowing elements, anything a sandbox or lab made), plus everything in the **Dropped** class of §3. Achievements, counts, the page and the Echo's place are never in the run part: they live in the save record and are written at once, as today.

## 7. The voxels

**Today (flat array).** The dungeon box has no exception store. The proposal adds a **play-write log** to `VoxelWorld`: the set of array indices written by play (breaking, placing, bombs, element reactions that change a block, game events such as a hole opened or a boss shaft). Writes made by generation (carving a floor, growing a tree story, the staircase) are not logged, and they remove any logged index they overwrite, so a later carve wins as it did in the live run. At save time the log is written as sorted indices with the current material of each cell: delta-coded indices and one byte of material, about 2 to 5 bytes a cell before compression. Cells outside the array keep using `Mountains.edits` as they are.

**Resume.** Regenerate: begin the run from the generation inputs, carve the saved floors in the saved order, grow the saved tree stories, compare each floor's fingerprint (§9.3), then write the logged cells and the mountains' exceptions, then wake the element simulation over the changed cells so template water and lava settle again (decision 5).

After restoring world edits and the player's state, Continue and Load from file keep a valid position exactly. If solid voxels or a closed door overlap the player's body, they lift the player vertically to the first safe standing space of full height above, retaining the horizontal position and every saved reward and edit. If the column offers no safe standing space within the world, try the saved floor's ordinary spawn and then the Roots' spawn without erasing any blocks; if neither can safely hold the player, refuse the rebuild and retain the saved run. (#1338)

**Generation reads the generated world (owner decision, accepted 2026-12-03).** The decisions of generation (the staircase's air test, tree growth, the carving of the floors) read the generated world through `genGet` and `generatedAt`, never the data array. So a block the player places in generated air beside the staircase, lava or a leaf, or a block the player breaks, does not change what generation makes. The log still keeps the player's changes: a broken block comes back as air after a resume, a placed block comes back as placed. Pinned by `tests/save-generation-reads.test.ts`, which must fail if `genGet` reads the data array.

**After the formula world.** When WORLD-STORAGE is built for the dungeon, the log becomes its per-chunk exception store and the save writes WORLD-STORAGE §5.4's block exceptions instead. The run version is bumped then (§9.2); no migration.

## 8. The file

One line: **`ROOTSAVE` magic, a 16-bit file version, then a gzip stream of one UTF-8 JSON document `{ meta, photos?, run? }`; extension `.roots`; at most 8 MB on disk and 32 MB inflated.**

| Field | Decision |
|---|---|
| Magic | The 8 ASCII bytes `ROOTSAVE` at offset 0 |
| File version | Unsigned 16-bit, little-endian, at offset 8. `FILE_VERSION = 1`. It is outside the compressed part, so a future version may change the compression |
| Body | Offset 10 to the end: gzip (`CompressionStream('gzip')`), raw binary, no base64 (the file is a download, not text to paste) |
| JSON | `{ meta, photos?, run? }`. `meta`: the save record exactly as `the-roots.meta` holds it, with its own `v`. `photos`: the album as `the-roots.photos` holds it, with its own `v`. `run`: the run part: its header (run version, `GEN_VERSION`) and the snapshot, the voxel log as a base64 string inside the JSON |
| Name | `the-roots-save-YYYY-MM-DD.roots`, MIME `application/octet-stream` |
| Settings, language, mute, Sanctuary preferences | Not exported: they belong to the device |
| Limits | The file is refused before it is read when over 8 MB; inflation stops and refuses past 32 MB (a compressed bomb); one photo over 200 KB is dropped |

**A bad file never crashes.** Reading is a pure function that returns either the parts or one reason, and each reason is a toast:

| Check, in order | Reason |
|---|---|
| Size over the cap | `tooLarge` |
| Fewer than 10 bytes, or the magic differs | `notASave` |
| File version higher than `FILE_VERSION` | `newer` |
| Inflation fails or passes the cap, the bytes are not UTF-8, the JSON does not parse, the top is not an object, `meta` is missing | `corrupt` |
| `meta.v` higher than `META_VERSION` | `newer` (the whole import is refused, as a newer record is never merged: SAVE §2) |
| `run` with a higher run version or `GEN_VERSION` | the run part is set aside (`runNewer`); the meta part is still imported |
| `run` with a lower schema or an older generator that can still be read | it is rebuilt for this build (§9.4) and offered as any run: a question first when it would replace one (`replace`) |
| `run` that cannot be read | the run part is dropped (`runDiscarded` for an invalid header, or the "could not be read" answer when the run is opened); the meta part is still imported |

The meta part is read by the same per-field cleaning as `loadMeta` (older versions 1 and 2 migrated, bad fields at their default); photos are checked one by one. A run part is all or nothing: a run with one bad field cannot be resumed safely.

## 9. Versioning

### 9.1 Separate numbers

| Number | Covers | Today |
|---|---|---|
| `FILE_VERSION` | the file's envelope (magic, header, compression, the part names) | 1 |
| `META_VERSION` | the save record, in `localStorage` and in the file | 3 (unchanged) |
| `PHOTOS_VERSION` | the album | 1 (unchanged) |
| `RUN_VERSION` | the run snapshot's layout | 1 |
| `GEN_VERSION` | the generator, stored beside `RUN_VERSION` | see `src/core/seed.ts`; an older one is migrated (§9.4) |

They stay separate: the record is long-lived and migrates forward; a run lives for an hour and is never migrated.

### 9.2 Reading a run part (the store or a file)

| Stored run | Result |
|---|---|
| Same `RUN_VERSION` and same `GEN_VERSION`, every field valid, fingerprints match | Resumable |
| Lower schema or any older `GEN_VERSION` | **Continue**, with no warning. The run is rebuilt for this build and its player wakes at the foot of the giant tree (§9.4). The stored bytes stay as they were until the rebuilt run is saved. If it cannot be read, no Continue, and the bytes stay behind the replacement prompt of New game. |
| Higher `RUN_VERSION` or higher `GEN_VERSION` (a newer build wrote it; an older build was opened) | **Read-only**: not offered, not deleted, never written over. Runs played in this build are not saved; a toast says so once. An older build never destroys a newer save (the rule of SAVE §2) |

Decision 3's "the save version is bumped" is met by storing `GEN_VERSION` in the run part: a generator bump is a run-save bump.

**Older runs and old seed links before 1.0 (issues #944 and #1283).** Until 1.0 the game keeps one generator, the current `GEN_VERSION`; no code path rebuilds an older world (`canReplayGeneration` in `src/core/seed.ts` accepts only the build's own generation). What a player sees with something older:

- **A run saved by an older generation (the IndexedDB slot).** Continue is offered and the player wakes in the clouds, above the current world (§9.4).
- **A `.rootsave` file whose run is older.** Its progress and photos are merged as for any file (never lowered), and its run follows the same path as a stored one, with the usual question when it would replace a run. The file on disk is untouched.
- **A seed link with an older `v` (`?seed=ABCD-EFGH&v=52`).** The `v` is ignored (`sharedGeneration`): the same seed opens with the current generator, so it builds the current world for that seed, not the world the link was shared from.

A generator change that alters the world for a current seed still bumps `GEN_VERSION` by hand; the steps are in the [generation skill](../../../../.claude/skills/sotano-generation/SKILL.md). `RUN_VERSION` itself is bumped by hand when the snapshot's layout changes (a field an older reader would misread).

### 9.3 The fingerprint: a safety net for a forgotten bump

`GEN_VERSION` is bumped by hand "when generation changes enough that old codes produce different runs". A run save is stricter than a seed code: the voxel log only means something over a bit-exact regeneration. So each floor, right after it is carved, gets a fingerprint (a 32-bit hash of its band of the array, under a millisecond); the snapshot stores them; the resume compares each regenerated floor's fingerprint before applying the log, and a mismatch refuses to apply the voxel log; no fingerprint check is ever skipped. A golden test keeps fingerprints of fixed seeds with the `GEN_VERSION` they were made under and fails when they change without a bump, so a generator change cannot ship unnoticed.

Incidental Roots dressing retired for clear sightlines (#568) is removed outside the generator's layout. Its old materials still count in fingerprints, and the cleanup is not a recorded play edit. Old or new player placements are replayed over that clean default.

**A shape change without a bump: the blood field (#498).** The snapshot's `blood` changed from `{ left, t }` (the old healing charge, #146) to `{ t }` (the provisional container's seconds charged), and `RUN_VERSION` stays 1. This is decided, not an oversight: the game writes no run save yet, so no older save can exist in the wild. An old `{ left, t }` would load as a charge with its old seconds, because the parser reads only `t`; that is accepted for that reason. Any later change of this kind bumps `RUN_VERSION` by hand as above.

### 9.4 Older runs wake in the clouds (issue #1283, proposed)

Status: **proposed**, built on its branch and pending the owner's review.

![The player wakes on the first cloud with the welcome card](cloud-wake.webp)

A saved run from any older generation opens in the current world. It is the same run (same id, seed and play time). Its player wakes on the current cloud sanctuary, or on the first one when no guardian is won yet, and reads one short Presence card (`wake.*`). From then on it is an ordinary run.

**From generation 67 on (issue #1292, owner, 2026-12-27), the player wakes at the foot of the giant tree.** The clouds of generation 66 were an exceptional gift. What is kept, rebuilt and protected does not change; only the landing and the card do:

- `Game.wakeAtTree` grows the foot of the tree, asks `treeWakeView` (`src/world/tree-wake.ts`) for firm, open grass in front of a door of the trunk, and faces the player towards it. The way to the door is clear, with no water, lava or fire. With no such place, the rebuild fails and the old run stays protected.
- The card has its own words (`wake.tree.*`). It is shown again after a reload until it is read, and the player wakes at the tree again until the first normal save, which can be taken there.
- The descent to the Roots, inside the trunk, is open in that run.
- The arrival counts as reaching the surface, and gives that achievement if the player did not have it. It gives nothing of the crown or the clouds, nor the crown's piece of the Covenant. Everything already earned stays.
- `wakesAtTree` (`src/world/tree-wake.ts`) decides by the generation of the build, which is 67 since #1311. `tests/save-old-runs-tree.test.ts` checks the tree with the real generation; `tests/save-old-runs-game.test.ts` keeps the clouds of generation 66, set only inside that test.

**How it works**

1. `migrateRun` (`src/save/run-migrate.ts`, pure) starts from a blank run of this build and copies field by field what `RUN_FATES` (`src/save/run-fates.ts`) marks as kept. Every value passes the same checks as a normal save. A value that fails, or an id that no longer exists, drops only that piece. It needs only a header, a player, the practices and a seed; without them it answers null and the old run stays protected.
2. The result carries `wake: 'card'`. `Game.resume` sees it, builds the world of the seed with the rules of a new run (`NEW_RUN_RULES`), opens the ways already won, removes what the run already took and places the player in the sky.
3. The rebuilt run is saved only after it has been built without error. Until then the original bytes are not touched; a failed write leaves them as they were.
4. The sky does not take ordinary snapshots, so the slot keeps the underlying run with its `wake`. Closing the game in the clouds and pressing Continue wakes the player there again; once the card is read, `wake` is `quiet` and it is not shown again. Guardian victories and claimed gifts are durable checkpoints (see §10). The first normal save below has no `wake`.
5. The guardian of the sanctuary and its followers stay still until the player moves two blocks away or touches the guardian. Each sanctuary has its own waking place and direction (`cloudWakeView`), chosen for the view: its landmark and guardian ahead, open sky, the edge of the cloud, and no wall within five blocks in front or beside.
6. **The way down** is the sky's own: step off the cloud, fall, and the gate sets the player down on the crown of the giant tree without damage. The descent from the ground to the Roots is open in that run as a gift, even if the save has not unlocked it (`inputs.staircase`; the save's own unlock does not change).

**What is kept and what is rebuilt**

| Kept | Rebuilt or lost |
|---|---|
| Run id, seed, play time, difficulty, mastery, Roots page | Terrain and every block broken or placed |
| Practices, their memory, and the pools of what was already offered | Rooms, doors, chests, stations, challenges |
| Hearts, layers, blood, hand, keys, bombs, potions in effect, polarity | Position, statuses, breath |
| Deepest floor, and each boss already befriended or overcome, with its way down open | A boss fight in progress |
| Allies tally and gifts already given | Bodies in the world, allies beside the player included |
| Pacts, Covenant, codex, story flags and lists, meetings at home | Marks tied to one place (`REBUILT_NAMES`) |
| Clouds won and their gifts | A guardian's trial in progress |
| Rewards of the exterior already opened | Things left lying on the ground. A practice there goes back to the pools; the Mender's Thread goes to the player |
| Random streams | The Ego's cave checkpoint. The ninth floor's boss room opens it again |

Dead or empty hearts read as full hearts, because a dead run has no save and such a value is damage in the file.

**Nothing twice.** A practice already taken is not laid again, a boss already rewarded lays nothing, a guardian's gift is not repeated, an opened exterior chest stays open, and a Presence that had taken its leave does not come back (`story.lists.gone`, with `story.lists.departed` recorded from now on).

**Known limits.** A boss reward left on the ground is lost. In a run from before `departed` existed, a Presence counts as gone when the codex has it and no body of it was saved; with the Wanderer, who has two places, both count. The normal chests of the dungeon are full again. Landing on the crown counts as reaching the surface, and gives its achievement and, after the Listener's lesson, the crown's piece of the Covenant.

**What can be read.** Runs exist since generation 46. The fixtures in `tests/fixtures/old-runs/` are real saves recorded with the code of generations 46, 48, 49, 50, 52, 53, 54 and 56 to 65; real files of 50 and 51 are also in `tests/fixtures/`. Generations 47 and 55 were steps inside a branch and have no recorded save. Before 46 there was no run save.

**At the next generation** nothing here needs new code unless a field changes its meaning: record a save of the outgoing generation (`npm run record:run`) and review `RUN_FATES`, where the type check asks for an entry for every new field.

## 10. When the run is saved, and when the save ends

| Moment | What happens |
|---|---|
| Entering a room (`roomEnter`), entering a floor (`floorEnter`) | Snapshot if calm |
| Completing a normal combat room or the final wave of a challenge room | Request after the room opens and its rewards are created; take the snapshot at the next calm moment |
| Overcoming a boss (including persuasion), claiming its practice, a fixed exterior landmark practice, or an authored tree branch, hall or crown gift | Take a milestone checkpoint at the end of the completed simulation step, or retry until durable state is safe; a mere presentation banner, airborne pose, spent or airborne intentions and enemy shots do not delay it |
| Entering the sky, winning a guardian, or claiming its gift | Preserve a safe dungeon base when entering; the win and its claimed gift patch that base, along with recorded capture losses, and Continue restores the earned prefix on the latest won island's stair landing |
| Every 60 s of play while calm (the surface, the tree, the Void have few doors) | Snapshot |
| Opening the pause card from play, the moment the state goes from play to paused (issue #996; not from prompts, meditation, inventory or other screens, never from the death screen) | Snapshot at once if calm, else at the first calm moment after it; the card opens either way |
| The tab hidden (`visibilitychange`) or closed (`pagehide`) | The pending write is flushed; best effort, the last saved snapshot stands if it does not finish |
| Writes | Coalesced: at most one write in flight; a newer snapshot replaces a pending one |
| Death (`playerDied`) | The run save is deleted before the death screen shows |
| A finished run (the ending, illumination) | Deleted when the run ends |
| New run, Rebirth Draught | The old save is deleted when the new run begins; the new run saves at its first calm moment |
| Never | From generation (carving, `begin`, `newRun` before play), from the sandbox or the lab, from a debug-override run, from a read-only record, or from an incomplete transaction |

Two tabs: the run slot is single and the last writer wins (each tab plays its own run). The save record keeps merging as today.

## 11. Export and import rules

**Milestone transaction and reload.** Ordinary snapshots still obey the calm gate; milestone snapshots also require no active sealed fight, challenge, unresolved boss, active bombs, missiles, blasts, deferred event hooks, delayed reward actions, actionable offer/toll, or rite. They may discard transient flight of intentions and enemy shots and skip presentation banners: a boss's defeated/rewarded state and its uncollected ground reward or collected practice/pool state are captured together. The sky exception keeps the underlying dungeon snapshot, never the active sky voxel edits or in-progress combat. The `story.flags.cloudResume` marker sends Continue to the latest won guardian's safe landing using its rebuilt geometry, restores wins and unclaimed gifts, and avoids replaying any victory dialogue. A new ordinary dungeon save removes that marker.

The compressed IndexedDB slot remains canonical. A critical snapshot is additionally written synchronously to a bounded 1,500,000-character localStorage journal (`the-roots.critical-run`) before compression. The journal is accepted on opening only if it is newer than the existing same-run checkpoint (or the slot is empty), parsed, and compatible; newer-build snapshots are protected. The journal is removed only after the exact compressed checkpoint is confirmed in the slot, or when the run is deliberately ended. Failed, blocked or over-limit browser storage can still prevent an instantaneous save; neither a misleading confirmation nor an unbounded retry is added. Normal autosave and export keep their existing storage behavior.

**Export** writes the save record as the store holds it now, the photos, and the last saved run if one exists (the menu's opening has just taken a snapshot if the moment was calm). It never forces a save of a moment that is not calm. It works in a read-only build too (it only reads).

**Import**:

| Part | Rule |
|---|---|
| Meta | Merged with the store by `mergeMeta` (SAVE §3): the union of achievements at the earlier time, the higher page, the higher counts, the staircase if either has it. Import can only add progress, never lower it. One exception to the tab rule: the Echo's place is the file's if the file holds a run, otherwise the local one is kept. The merged record is written and taken over by the tab (`adoptMeta`); the run already under way keeps the generation inputs it started with |
| Photos | The union by photo id, the newest kept up to 24 |
| Run | Replaces the saved run. If a run save exists here, or a run is under way past floor 0, a question asks first ("The run in this file replaces your saved run"). Accepting loads it at once. A saved run here that is newer than this build is never replaced: the file's run is not applied (its header is not used) and the meta still imports; the Echo's place stays the local one |
| Refused whole | A newer file version or a newer `meta.v`; a read-only record here; the sandbox and the lab (the entries are hidden there) |

A reset (`resetMeta`) stays the only write that replaces the record without a merge; import is never a reset.

## 12. Where it lives in the interface

Every window is an existing type of the `sotano-popups` skill; **no new type is needed**.

| Need | Type reused |
|---|---|
| **Continue**, **Export save**, **Import save**, the line "Saved on floor 3, 2 minutes ago" | The **Menu and inventory screen** (`#overlay`), menu tab: Continue joins the actions beside New run; a "Saved game" section like the Graphics section holds the two buttons and an **Inline hint** for the time |
| "Save exported", "Save imported", "This file is not a save of The Roots", "This save was made by a newer version", "The run in this file could not be kept", "Runs are not saved in this window" | **Toast** |
| "The run in this file replaces your saved run" (accept, decline); "New run? Your saved run will be lost" when a save exists | **Presence offer** with its `answers` keys, as the Rebirth Draught's confirm does |
| Rebuilding the run on Continue or after an import | **Loading** (the spinner, the only loading screen) and the **Fade** |

- **Controls** (`sotano-controls`): the new buttons are menu buttons, reached by keyboard, mouse, gamepad and touch like the others. The file picker is the system's own dialog; a gamepad-only player may need the system's pointer for it (say so in the controls doc).
- **Words** (`sotano-i18n`): about 15 new keys, English and Spanish, under `menu.*`, `save.*` and `toast.save.*`.
- **Sound** (`sotano-sound`): the buttons use the menu's existing sounds; autosave is a decided silence; no music moment.

## 13. Code layout and tests

New folder `src/save/`, pure, no DOM, no three.js, testable in Node (vitest):

| Module | Does | Tests |
|---|---|---|
| `file.ts` | encode and decode the envelope (§8): magic, version, size caps, the reasons | round trip; wrong magic; under 10 bytes; truncated gzip; garbage gzip; inflation past the cap; newer file version; JSON that is not an object; missing `meta` |
| `meta-part.ts` | the meta part through the record's own cleaning (a pure parse split out of `loadMeta`), the photos part, the import merge (§11) | version 1 and 2 migrated; newer `meta.v` refused; union never lowers; Echo place rule; read-only refused; photos union capped at 24 |
| `run-snapshot.ts` | the snapshot type, its validator, the version and `GEN_VERSION` rules (§9.2) | round trip; each bad field drops the whole run; lower and higher versions; fingerprint mismatch |
| `voxel-log.ts` | delta-coded indices and materials; the mountains' exceptions | round trip; a cell set back to its generated value keeps no entry unless placed; size bound (at most 5 bytes a cell before compression) |
| `run-store.ts` | the store interface (read header, read, write, delete; asynchronous, never throws), an IndexedDB store and an in-memory store | the in-memory store in every game test; a throwing store reads as empty and skips writes |

Game-side (outside `src/save/`): `Game.snapshot()` and `Game.resume()`, the calm check, the triggers, the census test (§6.2), and a world round trip in the headless `Game` the tests already build: play a scripted run (practices, broken and placed blocks, floor 2, a chest, a released projection), snapshot, resume in a fresh `Game`, and the second snapshot equals the first and the arrays are byte-equal. One Playwright check (save, reload, Continue) recorded under `sotano-recordings`.

## 14. Slices

Each slice is one pull request an implementation agent can take, with its tests; `npm run typecheck && npm test` green in each.

1. **The file codec** (`src/save/file.ts`, `meta-part.ts`; the pure parse split out of `loadMeta`). Done when: every test of §13 for these two modules passes; nothing in `src/save/` imports the DOM; no player-visible change.
2. **Export and import of the record and the photos** (no run yet): the menu's Saved game section, download, file picker, merge, toasts, words in both languages, the controls doc, the persistence skill and SAVE.md updated (the export moves to built). Done when: a file exported on one profile imports on another and the progress is the union; a bad file only shows a toast.
3. **The world's changes**: the play-write log, the mountains' exceptions out and in, the floor fingerprints and their golden test, the RNG stream accessors; WORLD-STORAGE amended (§2). Done when: for three fixed seeds with random edits, regeneration plus the log gives byte-equal arrays, and generation writes are never logged.
4. **Snapshot and resume of the run** (`run-snapshot.ts`, `Game.snapshot`, `Game.resume`, the calm check, the census test). Done when: the scripted-run round trip of §13 passes, a snapshot is refused when not calm, in the sandbox and in a debug run.
5. **The run store and the triggers**: IndexedDB store, autosave moments, deletion on death, end and new run, Continue, the run in the export and the import with its question, the read-only newer run. Done when: with the in-memory store, death deletes, writes coalesce, a newer stored run is never written over; the recorded Playwright check passes; this document moves to `built/progression/`.

## 15. Drift found in the docs (fix in the slice that touches the place)

- [SAVE](../../built/progression/SAVE.md) §2's last row says "a version higher than 2"; the record is version 3. The built progression README and the built README still say "save record (version 2)". `src/game/meta.ts` cites "SAVE.md, Versions", a section that does not exist. (Slice 2.)
- The persistence skill §5 and §7 name the trust meter, removed on 2026-12-02. (Slice 2.)
- WORLD-STORAGE decision 1 and §7.3, §7.4, §8 step 6 say the run save is out of scope (§2 above). Its §5.4 assumes the formula world, which the dungeon does not have yet (§7 above). Its decision 3 (the whole tree from the start) is not built. (Slice 3.)
- TECHNICAL §11 plans IndexedDB for the meta part as well; this design keeps the record in `localStorage` (§5).

## 16. Questions, and the defaults the build uses

On 2026-12-03 the owner asked for the save system to be completed and documented, without the menu (the UI is being redesigned, and its design agent will link the buttons later). The recommended default of each question below is what the build uses. The owner may change any of them.

1. **Engine**: IndexedDB for the run, the record staying in `localStorage`? Recommended: yes (§5).
2. **Where the resumed run starts**: at the last calm moment (a room's door, or the last calm minute outdoors), with the room's fight not saved? Recommended: yes (§4).
3. **Save-scumming**: the save lives until death and is overwritten at each calm moment; importing an older file of one's own is allowed. Recommended: allow it (a single-player game; the file is the player's). The alternative, Isaac's "the save is consumed when continued", makes a crash lose the run.
4. **The sky, the dimension and the Sanctuary**: no save inside them; the last dungeon save stands and a new one is taken on return. Recommended: yes, until those realms keep their changes.
5. **Practice memory** (`memory()`): saved in the run, with ITEMS.md's "never saved" read as "never between runs"? Recommended: yes; otherwise a reload resets a practice's counters.
6. **Photos in the file**: exported and merged by id (up to 24)? Recommended: yes; they are what the player keeps of their runs.
7. **Continue at start**: when a save exists, the landing's main button becomes Continue and New run asks before deleting the save? Recommended: yes.
8. **File extension**: `.roots`? Recommended: yes; the alternative `.json.gz` is easier to inspect but invites editing.

## 17. As built (issues #497 and #504, 2026-12-05)

Where the build differs from, or settles, the text above:

- **Boss rooms (issue #537)**: each boss room in the snapshot keeps a `rewarded` flag, the floor's reward given in this run. It is optional: a save without it reads as defeated, so `RUN_VERSION` stays 1 (§9). The disposition itself is not in the run: it lives in the save record (SAVE.md §1, `bosses`), and a restored run that disagrees with it is reconciled (`Game.reconcileBosses`).
- **The file**: named `the-roots-save-YYYY-MM-DD.rootsave` (the owner's name in #186 and #504; §16 question 8 had proposed `.roots`, which the picker still accepts). Not encrypted (decision 2). The run part is `{ runVersion, genVersion, snapshot }`, the two numbers first so the import plan judges it without reading the snapshot.
- **Save and load flow**: a download and the system's file picker. There is no list of saves in the browser: the browser keeps one run slot (IndexedDB) and the file is the player's copy. The menu has a **Save and load** button on its home (title and pause); its page holds **Save to file**, **Load from file**, a line with the saved run's floor and time, a line that says what a load does, and a status line.
- **The question before an import** (§11): when the file's run would replace a run here (one is saved, or one is under way), the menu's replace-save page asks after the file is read, with Keep my run and Load the file's run (the same page as Play's question, its words swapped; a menu page, not a new pop-up type). Nothing is written before the answer: the plan is made first (`prepareImport`), and the progress, the photos and the run are written only once the player agrees (`applyImport`, `src/game/save-flow.ts`). Declining, or leaving the page, changes nothing. With no run here, the file's run starts at once.
- **Feedback** is the page's status line (an Inline hint), not toasts: toasts are hidden while the menu shows. Autosave stays silent.
- **The resume preview** (#519): under Continue the title shows a compact line with the saved floor, active time played rounded to whole minutes and local save date and time, from the stored snapshot, hidden with Continue. The title backdrop is the ordinary live title room (#839): the earlier frozen view, rebuilt by a second Game and WebGL renderer in a hidden frame, was removed for memory, so the saved world is built once, when Continue is pressed. A static thumbnail was not added: it would have to be captured at save time, adding work to every autosave, or rendered at the title, which is the cost removed. The map is shown in play.
- **Continue** is the title's first button only while `RunAutosave.open` found a run of this build that parses whole. Play opens a short question ("A new run replaces it": Keep my saved run, Start a new run) whenever a run is stored, also when Continue is hidden because the stored run could not be rebuilt: a declined Play never deletes it. In the pause menu the existing Continue resumes play, as before.
- **When it saves**: entering a room or a floor, and opening the pause card from play (issue #996; entering pause from a prompt, meditation, inventory or another screen does not), ask for a save. Completing a normal combat room or a challenge room also asks, after its doors open and its rewards spawn, never between challenge waves. The ordinary snapshot is taken at the first calm moment from then (the calm check runs at most four times a second). Boss encounters and milestone practices instead use the completed-transaction checkpoint in §10; cloud victories preserve an earned-island resume point. Collected rewards are saved on the player; uncollected rewards remain pickups. Sixty seconds of play ask too. The tab hidden or closed saves a calm moment and flushes. Nothing is written behind the title, before the store was read, or over a newer build's run.
- **Deleted**: by a death (before the death screen), by the ending of illumination, and by every new run (the menu, R, a death's restart, the Rebirth Draught). A delete asked before `RunAutosave.open` has read the store does nothing: a run not yet read is never deleted, and the new run replaces it when it first saves.
- **A refused rebuild never deletes the stored run** (`resumeSaved`, `src/game/save-flow.ts`). Refused before the world is regenerated (a version, an id this build does not know), nothing changes. Refused after it (a fingerprint, the voxel log, the terrain), a new run stands in with `newRun(…, { keepSaved: true })`, which does not delete; when a file's run is refused over a run under way, that run is saved first at a calm moment and rebuilt from the store. When the run under way is not calm at that moment, it cannot be saved, so nothing of the file is written (`applyImport`) and the status line says so (`save.importNotCalm`): the run and the stored run stay as they were. A refused Continue keeps the stored run until a new run saves over it, or until the player agrees to Play's question.
- **An agreed import while the menu is busy** (an export or a rebuild in flight) stays pending on the replace-save page: the press does nothing, and pressing again once the menu is free loads the file.
- **Tests**: `tests/save-run-autosave.test.ts` (the slot, versions, checkpoints, the delete, a delete before the store is read, the run part), `tests/save-autosave-game.test.ts` (a whole Game: checkpoint, Continue in a fresh Game, death, new run, an incompatible run, an import that asks first, a refused rebuild that keeps the stored run, a file over a run that is not calm; the save record keeps its achievements, mastery and page). The menu's wiring (`initSaveMenu`, with element stand-ins) is in `tests/save-run-autosave.test.ts`: Play after a refused Continue asks first, and an agreed import while busy is kept.

- **Affirmation cooldown (#1351):** optional `player.affirmationCooldownMs` keeps the remaining 1–1000 ms, including Ego checkpoints. Older snapshots omit it and resume ready. No offline or paused time counts, no generation or save-version change.

The generation-68 home kitchen candidate changes only the floor-zero generated station and two regular food pickups. No snapshot schema changes: `things.kitchens` already records the cook allowance, `things.pickups` records uncollected meals, and restoring an existing run removes regenerated pickups absent from the snapshot. A generation-67 run remains exactly compatible with 0.7.2; once a later generation is approved and released, the usual tree-foot migration rebuilds the terrain while preserving supported belongings and progress. The two freshly prepared meals belong to the rebuilt home. Coordinate the kitchen with the next room-redesign generation, rather than forcing a separate migration.
