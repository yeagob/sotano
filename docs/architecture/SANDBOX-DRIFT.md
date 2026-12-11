# Why the sandbox reports are stale

The lab's saved reports (`src/sandbox/reports/`) are the expected behaviour. On `origin/develop` at `cd9c2885` (2026-12-08), `npm run sandbox -- --check` reported **94** scenarios that differ. On `f57e888c` (2026-12-11) it reported **89**: four of group E were re-recorded in `5d92880b` (below). Issue #645 bisected the open groups (E to H) and re-recorded their reports; groups A to D are unchanged and still differ.

This file records why each one differs. It is a snapshot: rerun `--check` before acting on it.

Method (#645): each commit was extracted with `git archive` into a scratch folder that shares `node_modules`, and the lab was run there on the named scenarios against develop's saved reports. A binary search over develop's first-parent history found the first merge that differs, then the same search inside that merge's branch found the commit. The reports of `14bbb46b` (the last re-record) live on the iteration 0.2.10 branch, so develop's search starts at its merge, `e4691c46`.

## Groups

| Group | Scenarios | Count | Cause (commit, date) | Verdict |
|---|---|---|---|---|
| A. Projection life on the polarity bar | 41 scenarios, e.g. `ahamoment-chain`, `wr-none-affirmation`, `bestiary-smoke` | 41 | `5319c3af`, 2026-11-26. A hostile projection's `hp` is now a place on a bar from 0 to 2 × `maxHp` (`src/enemies/types.ts`), so values above max are expected | Intended, report not regenerated |
| B. Potions and meals drunk at full health | `combo-furoshiki-stacks`, `combo-waymark-stacks`, `stacks-meal`, `stacks-nourishment`, `stacks-potion` | 5 | `47a1b62b`, 2026-11-30: "Every potion and meal can be drunk, even at full health". The saved reports have no `drink` events | Intended, report not regenerated |
| C. Burning wood spreads | `fire-crates` | 1 | `a98cf976`, 2026-12-08. `9d7a1c7c` regenerated only `fire-tummo-crates`, `kindling-flare` and `prometheus-crates` | Intended, report not regenerated |
| D. Bomb grace and fuse | `allfour-crates`, `combo-bombs-fire-chain`, `pressurevalve-crates`, `serendipity-blasts` | 4 | `3acfbd8d` and `de502d3f`, 2026-12-08 (#620) | Intended by #620; the per-line effect is not checked |
| E. Projection or creature moved a little | `creature-heart-gift` (and, until `5d92880b`, `bounce-reframing-projection`, `doubt-stone`, `fire-hearth`, `lava-shore`) | 1 (5) | `creature-heart-gift`: `857e7290`, 2026-11-29 (#424, the sound pass: music and sounds draw from the seeded cosmetic stream `fx`, and the mossling's `wander` takes its turns from the same stream). The other four: `b858dfdf` (#471, the room-first frame order), re-recorded in `5d92880b` | Intended (a cosmetic draw moved). **Regenerated** (#645) |
| F. Loose cubes and kicks | `beam-ruleofthree`, `bomb-crates`, `catharsis-throw`, `combo-irimi-firewalk`, `doubt-breaks`, `wr-occam-selfreliance` | 6 | Loose cubes launch and hop with `fx` draws (`src/physics/debris.ts`), so any new sound draw changes their paths. `beam-ruleofthree`, `doubt-breaks`: `0b34f318` (#217 game feel: every cue's gain spread is an `fx` draw). `bomb-crates`, `combo-irimi-firewalk`: `857e7290` (#424, sound pass). `catharsis-throw`: `dcd7baf5` (#407, the thrown block is destroyed by its blast), then `96746b31` (#713, Symbolic Act blasts scale up and break the brick wall). `wr-occam-selfreliance`: `5319c3af` (group A), then the cube draws | Intended. **Regenerated** (#645) |
| G. Rock under the room | `beam-dowsing`, `irimi-upward`, `wr-kiai-deepfocus`, `wr-occam-taoteching`, and 17 `wr-both-*` | 21 | `31bec3e2`, 2026-12-01 (#457, the root pyramid): the world widened to 15 × 15 cells, so the sandbox room sits at other world coordinates and the rock hash behind its walls gives other blocks (the commit itself notes it). Then `93107600` (#579, roots grow into the rooms) adds `rootbark`. Earlier, `wr-occam-taoteching` changed at `5319c3af` (group A) and `wr-kiai-deepfocus` at `0b34f318` (#217, cube draws) | Intended. **Regenerated** (#645) |
| H. Event counts only | `wr-none-meditations`, `wr-none-selfreliance`, `wr-occam-affirmation`, `-bounceback`, `-boundaries`, `-dualprocess`, `-kaizen`, `-meditations`, `-rapport`, `-resonance` | 10 | `5319c3af`, 2026-11-26 (the polarity bar, group A's cause; owner ruling of that day): a Doubt takes more hits on the bar, so more intentions hit it and fewer reach the wall. All 19 `wr-occam-*` and both `wr-none-*` above are equal at its parent `a9c04e7b` and differ at it | Intended. **Regenerated** (#645) |

Totals at `f57e888c`: A 41 + B 5 + C 1 + D 4 + E 1 + F 6 + G 21 + H 10 = 89. After #645: 51 (A to D).

## Checks

| Check | Result |
|---|---|
| `e3ec3435` (faster rock fill, lab speed-up) | Output of `beam-dowsing` and `wr-both-affirmation` identical with and without it. Not the cause of group G |
| `93107600` (roots grow into rooms) | Not the first cause of group G: 19 of its 21 are equal at `98fea2db` and differ at `31bec3e2` |
| `dedafe7b` (#480, projections in blocks take damage) | Not the cause of group H: H differs from `5319c3af`, twelve days earlier |
| `4451d622`, `0a59e609`, `f6c902ec` (group F's earlier candidates) | Not the first cause: each F scenario first differs at a November commit (above). Whether they also touched a report later was checked only for `beam-ruleofthree` and `doubt-breaks` (next row) |
| HEAD against `0b34f318` | `beam-ruleofthree` and `doubt-breaks` give the same report: no later change |

## Open

- Groups A to D: verdicts as above, reports not regenerated. Group A's hp values were not checked line by line against the bar's rules, nor group D's lines against #620.
- The lab's loose cubes and the creatures' wander share the cosmetic stream with sound, so a change to a sound can change a report. A separate stream for sound would keep reports stable; it is not done (a decision for the owner).
