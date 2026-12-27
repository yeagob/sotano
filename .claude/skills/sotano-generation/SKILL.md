---
name: sotano-generation
description: What to do every time The Roots raises its world generation version (GEN_VERSION in src/core/seed.ts). Use it EVERY time a change makes the same seed build a different world - terrain, floors, rooms, landmarks, tree, sky, homes, chest or pedestal reservations, practice pools and their weights - every time someone asks whether a change needs a new generation, and every time a release carries one. Covers when to raise it, how to reserve the number, the gate, the seeds, and the owner's rule that older runs are never lost - they wake at the foot of the giant tree, in the new world. Also use sotano-persistence, sotano-levels, sotano-docs and changelog.
---

# The Roots generation skill

**The owner's rule (2026-12-26, #1283):** a new generation never costs a player their run. Every saved run from an earlier generation opens in the new world. Its player wakes on the grass at the foot of the giant tree, with everything that can be kept. The world is rebuilt. That is their run from then on. It is a wink to those who live through the development, and we do the same at every raise.

**Where they wake (2026-12-27, #1292):** generation 66 woke its players in the clouds, once, as an exceptional gift. From generation 67 on (`TREE_WAKE_GENERATION` in `src/world/tree-wake.ts`) they wake at the foot of the tree. The arrival never gives the achievements of the crown or the clouds. Reaching the surface gives its own, and everything already earned stays.

This replaces the part of #944 that refused older saved runs. The rest of #944 stands: the game keeps one generator, and every seed link opens with the current one.

## 1. Does the change need a new generation?

| The change | Raise it? |
|---|---|
| The same seed builds different voxels, rooms, landmarks, doors or anchors | Yes |
| The same seed reserves different practices, chests or pedestals, including a new practice in a pool or a new weight | Yes, once per release |
| A new draw is taken from an existing random stream | Avoid it: use a new `fork`. If you cannot, yes |
| A model, texture, light, sound, text, behaviour or number that no saved world position depends on | No |
| A new field in the run save that an older save reads well without | No. See [persistence](../sotano-persistence/SKILL.md) |
| The layout of the run save changes so that an older reader would misread it | Raise `RUN_VERSION`, not `GEN_VERSION`. Older runs still go through section 4 |

Gather the changes of one release under one raise. When unsure, compare the same seeds before and after.

## 2. Reserve the number

1. Fetch, then look for the next number in `src/core/seed.ts` on `develop` and on every open branch.
2. Say in the issue which number the branch takes. If two branches need one, the first to merge keeps it, and the other rebases onto the next number or joins it.
3. A branch ported from elsewhere never brings its own number.

## 3. Raise it

1. In `src/core/seed.ts`, add a named constant for the generation (`HOMES_GENERATION = 66` is the model), point `GEN_VERSION` to it, and add a `uses…(version)` function when code must ask whether a world has the new thing.
2. Take new randomness from new forks, so what did not change stays the same for the same seed.
3. Record a real save with the old generation **before** you raise the number: `npm run record:run`. Section 4 needs it.
4. Update the pins in `tests/rng.test.ts` and the tests that name the number. If a golden digest changes and your change does not explain it, stop: something else moved.
5. Add the generation to `docs/architecture/RNG.md`: what changes, which forks it uses, and what stays the same.

## 4. Older runs wake at the foot of the tree

The migration already exists and does not name any generation: `migrateRun` in `src/save/run-migrate.ts`. Normally a raise needs a new fixture and a review of the table, not new code. The rules and their limits are in [RUN-SAVE §9.4](../../../docs/design/not-built/progression/RUN-SAVE.md). At every raise:

1. **Add the fixture.** Run `npm run record:run` on the generation you leave behind and commit the two files it writes in `tests/fixtures/old-runs/` (`g<number>-fresh` and `g<number>-deep`, no personal data). If the number is already raised, extract the older commit with its `node_modules` and give its folder: `npm run record:run -- <folder>`. The migration tests read the whole folder, so there is nothing to register. Keep all older fixtures. If the run save gained something worth testing, add it to the rich run in `tests/record-run.spec.ts` first.
2. **Review the table**, `RUN_FATES` and `REBUILT_NAMES` in `src/save/run-fates.ts`. For each piece of the snapshot, decide whether it still means the same in the new world. The type check fails until every new field has an entry; new names inside `story` and `projections.byId` are kept unless you add them to `REBUILT_NAMES`.
   - **Kept:** what belongs to the player: practices, hearts, hand, keys, bombs, potions, allies, befriended bosses, pacts, codex, story and progress.
   - **Rebuilt:** what belongs to the place: terrain, player's blocks, rooms, doors, chests, things on the ground and beings, with every position and id tied to them.
3. **New save fields.** If this release adds a field to the snapshot, an older run must read well without it. A kept field is checked by the snapshot's own parser; give it a cleaner in `run-migrate.ts` (`CLEAN`) only when one bad element should not drop the whole field. A new generation rule of a run goes in `NEW_RUN_RULES` (`src/world/new-run-rules.ts`), which new and migrated runs share.
4. **Retired content.** An id that no longer exists drops only that piece, never the run.
5. **Nothing twice.** A rebuilt world must not hand out again a unique practice, a Covenant piece, a boss reward or a once-per-run gift that the run already has.
6. **Safety.** The original bytes stay untouched until the new run is built and saved. If anything fails, the old run stays protected, and it is never deleted. A run from a newer build stays read-only.
7. **The welcome.** The player wakes on open grass in front of a door of the trunk, facing the tree, and reads one short card (`wake.tree.*`), once. `treeWakeView` (`src/world/tree-wake.ts`) looks for firm ground with a clear way to the door; if a new world leaves none, the rebuild fails and the old run stays protected, so check it at every raise that touches the surface or the tree. Reuse it. Change the words only if the owner asks.
8. **The way down.** The descent from the ground to the Roots is open in every migrated run, as a gift for that run only, even when the save has not unlocked it (owner, 27 Dec 2026). `migrateRun` sets `inputs.staircase`; never write `meta.staircase`. Check that they can walk into the tree and go down, and that Continue works both at the tree and below.

An imported file with an older run follows the same path. Runs that a past build already deleted cannot come back: never promise them.

## 5. Check it

- `npm run typecheck`, then `tests/rng.test.ts`, `tests/deep-pacing.test.ts`, the save tests (`tests/save-*.test.ts`), the migration tests, and the tests of what you changed. Then the full suite. The migration tests are `tests/save-old-runs.test.ts` (each fixture, unknown ids, broken bytes, failed write, files) and `tests/save-old-runs-game.test.ts` (whole game under generation 66: the clouds, the way down, nothing twice) and `tests/save-old-runs-tree.test.ts` (whole game under generation 67, set only inside the test: the tree, the way down, the achievements). At the first raise to 67 the cloud tests stop applying: keep their checks of what is kept, and move them to the tree.
- The same seed before and after: only what you meant to change is different.
- In the real browser, with the dev server running: `ROOTS_URL=<its address> node scripts/cloud-wake-check.mjs tests/fixtures/old-runs/g<number>-deep.rootsave`. Add `GEN=67` to try a generation before raising it. It presses Continue, reads the card, reloads, goes down, reloads and continues, on desktop and phone. Look at its captures.
- A failed write and a corrupt save leave the old bytes as they were.

## 6. Tell people

- The changelog fragment names the new generation and says that runs in progress wake at the foot of the giant tree, with what is kept and what is rebuilt.
- Tell the owner before the release that it carries a new generation. The owner decides when it goes out.
- If the release has a [news item](../sotano-news/SKILL.md), propose a line about it.

## 7. Checklist

- [ ] The change needs it, and the number is reserved in the issue.
- [ ] A real save of the previous generation is committed as a fixture, taken before the raise.
- [ ] Constant, `GEN_VERSION`, gate function and new forks.
- [ ] Pins updated, with no unexplained digest.
- [ ] The kept and rebuilt table reviewed, new fields and retired ids included.
- [ ] Nothing unique can be collected twice.
- [ ] Tree, card, way down and Continue seen in the browser.
- [ ] RNG.md, RUN-SAVE.md and the changelog updated.
- [ ] The owner knows that the release carries a new generation.
