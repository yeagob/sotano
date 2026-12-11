# Why the sandbox reports were stale

The lab's saved reports (`src/sandbox/reports/`) are the expected behaviour. On `origin/develop` at `cd9c2885` (2026-12-08), `npm run sandbox -- --check` reported **94** scenarios that differ. On `f57e888c` (2026-12-11) it reported **89**: four of group E were re-recorded in `5d92880b` (below). Issue #645 bisected the open groups (E to H), split the cosmetic randomness into three streams (owner decision, below) and re-recorded every report that differs: `--check` passes again.

This file records why each one differed.

Method (#645): each commit was extracted with `git archive` into a scratch folder that shares `node_modules`, and the lab was run there on the named scenarios against develop's saved reports. A binary search over develop's first-parent history found the first merge that differs, then the same search inside that merge's branch found the commit. The reports of `14bbb46b` (the last re-record) live on the iteration 0.2.10 branch, so develop's search starts at its merge, `e4691c46`.

## Groups

| Group | Scenarios | Count | Cause (commit, date) | Verdict |
|---|---|---|---|---|
| A. Projection life on the polarity bar | 41 scenarios, e.g. `ahamoment-chain`, `wr-none-affirmation`, `bestiary-smoke` | 41 | `5319c3af`, 2026-11-26. A hostile projection's `hp` is now a place on a bar from 0 to 2 × `maxHp` (`src/enemies/types.ts`), so values above max are expected | Intended. **Regenerated** (#645) |
| B. Potions and meals drunk at full health | `combo-furoshiki-stacks`, `combo-waymark-stacks`, `stacks-meal`, `stacks-nourishment`, `stacks-potion` | 5 | `47a1b62b`, 2026-11-30: "Every potion and meal can be drunk, even at full health". The saved reports have no `drink` events | Intended. **Regenerated** (#645) |
| C. Burning wood spreads | `fire-crates` | 1 | `a98cf976`, 2026-12-08. `9d7a1c7c` regenerated only `fire-tummo-crates`, `kindling-flare` and `prometheus-crates` | Intended. **Regenerated** (#645) |
| D. Bomb grace and fuse | `allfour-crates`, `combo-bombs-fire-chain`, `pressurevalve-crates`, `serendipity-blasts` | 4 | `3acfbd8d` and `de502d3f`, 2026-12-08 (#620) | Intended by #620. **Regenerated** (#645); the per-line effect is not checked |
| E. Projection or creature moved a little | `creature-heart-gift` (and, until `5d92880b`, `bounce-reframing-projection`, `doubt-stone`, `fire-hearth`, `lava-shore`) | 1 (5) | `creature-heart-gift`: `857e7290`, 2026-11-29 (#424, the sound pass: music and sounds draw from the seeded cosmetic stream `fx`, and the mossling's `wander` takes its turns from the same stream). The other four: `b858dfdf` (#471, the room-first frame order), re-recorded in `5d92880b` | Intended (a cosmetic draw moved). **Regenerated** (#645) |
| F. Loose cubes and kicks | `beam-ruleofthree`, `bomb-crates`, `catharsis-throw`, `combo-irimi-firewalk`, `doubt-breaks`, `wr-occam-selfreliance` | 6 | Loose cubes launch and hop with `fx` draws (`src/physics/debris.ts`), so any new sound draw changes their paths. `beam-ruleofthree`, `doubt-breaks`: `0b34f318` (#217 game feel: every cue's gain spread is an `fx` draw). `bomb-crates`, `combo-irimi-firewalk`: `857e7290` (#424, sound pass). `catharsis-throw`: `dcd7baf5` (#407, the thrown block is destroyed by its blast), then `96746b31` (#713, Symbolic Act blasts scale up and break the brick wall). `wr-occam-selfreliance`: `5319c3af` (group A), then the cube draws | Intended. **Regenerated** (#645) |
| G. Rock under the room | `beam-dowsing`, `irimi-upward`, `wr-kiai-deepfocus`, `wr-occam-taoteching`, and 17 `wr-both-*` | 21 | `31bec3e2`, 2026-12-01 (#457, the root pyramid): the world widened to 15 × 15 cells, so the sandbox room sits at other world coordinates and the rock hash behind its walls gives other blocks (the commit itself notes it). Then `93107600` (#579, roots grow into the rooms) adds `rootbark`. Earlier, `wr-occam-taoteching` changed at `5319c3af` (group A) and `wr-kiai-deepfocus` at `0b34f318` (#217, cube draws) | Intended. **Regenerated** (#645) |
| H. Event counts only | `wr-none-meditations`, `wr-none-selfreliance`, `wr-occam-affirmation`, `-bounceback`, `-boundaries`, `-dualprocess`, `-kaizen`, `-meditations`, `-rapport`, `-resonance` | 10 | `5319c3af`, 2026-11-26 (the polarity bar, group A's cause; owner ruling of that day): a Doubt takes more hits on the bar, so more intentions hit it and fewer reach the wall. All 19 `wr-occam-*` and both `wr-none-*` above are equal at its parent `a9c04e7b` and differ at it | Intended. **Regenerated** (#645) |

Totals at `f57e888c`: A 41 + B 5 + C 1 + D 4 + E 1 + F 6 + G 21 + H 10 = 89.

## Checks

| Check | Result |
|---|---|
| `e3ec3435` (faster rock fill, lab speed-up) | Output of `beam-dowsing` and `wr-both-affirmation` identical with and without it. Not the cause of group G |
| `93107600` (roots grow into rooms) | Not the first cause of group G: 19 of its 21 are equal at `98fea2db` and differ at `31bec3e2` |
| `dedafe7b` (#480, projections in blocks take damage) | Not the cause of group H: H differs from `5319c3af`, twelve days earlier |
| `4451d622`, `0a59e609`, `f6c902ec` (group F's earlier candidates) | Not the first cause: each F scenario first differs at a November commit (above). Whether they also touched a report later was checked only for `beam-ruleofthree` and `doubt-breaks` (next row) |
| HEAD against `0b34f318` | `beam-ruleofthree` and `doubt-breaks` give the same report: no later change |

## Owner decision: three cosmetic streams (#645)

Sound draws used to share one cosmetic stream (`fx`) with loose cubes, particles and the creatures' wander, so a change to a sound moved cubes and creatures in the lab (groups E and F). The owner ruled (2026-12-11):

1. **Sound has its own stream**, `soundFx`: every draw in `src/audio/sfx.ts`, `music.ts` and `meditation.ts`. The sound can change freely without moving gameplay or a seeded run.
2. **Creature wandering has its own stream**, `wanderFx`: the `wander` and `flee` behaviours (`src/enemies/behaviours.ts`). Neither the sound nor particles steer a creature.
3. `fx` keeps everything else that is cosmetic (particles, shake, cube spin and launch, tells). It is still seeded with the root itself, so its sequence is the old one minus the sound and wander draws.

`seedFx` seeds all three (`src/core/fx.ts`); `tests/fx-streams.test.ts` checks that a draw on one never moves another. RNG.md §3 lists what each stream feeds.

Moved by the split, and regenerated with the rest: `creature-heart-gift` (the mossling's wander) and `combo-irimi-firewalk` (loose cubes). No other report moved. `tests/sfx-render.test.ts` compared splash sizes on whatever draws the seed gave; it now reseeds before each size, so the sizes are compared on the same draws.

## Re-record (#645)

After the split, `npm run sandbox -- --all` rewrote 54 reports: A 41 (with `thoughtstopping-freeze`, below), B 5, C 1, D 4, E 1 (`creature-heart-gift`, moved again by the split), F 1 (`combo-irimi-firewalk`, same). The 38 reports of E to H re-recorded before the split were not moved by it except those two. With the earlier 38, every one of the 89 is re-recorded.

## Open

- Groups A and D: the new lines were not checked one by one against the bar's rules and #620.
- `thoughtstopping-freeze`: in the first `--check` at `f57e888c` it matched its old report (the Doubt at 22.3/24 after one hit), and in every later run, at `f57e888c` too, it gives 27.5/24 (a positive intention filling the bar by its whole 3.5, group A's rule). Its report is re-recorded at 27.5. The one run at 22.3 was not explained: it may be a lab result that depends on timing under load. If the report flips again, look there first.
