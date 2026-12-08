# Why the sandbox reports are stale

The lab's saved reports (`src/sandbox/reports/`) are the expected behaviour. On `origin/develop` at `cd9c2885` (2026-12-08), `npm run sandbox -- --check` reports **94** scenarios that differ. Ninety of them were already stale in the earlier check; four (the position drifts in group E, except `creature-heart-gift`, which was in the earlier list) are new.

No report was regenerated. This file records why each one differs. It is a snapshot: rerun `--check` and the commits below before acting on it.

Method: the diff of each `--check` run, the last commit that wrote each report (`git log -- src/sandbox/reports/<id>.txt`), and the commits to the code since then. Where a commit was tested directly, the world files were swapped for their earlier version in a temporary checkout and restored afterwards.

## Groups

| Group | Scenarios | Count | Cause (commit, date) | Verdict |
|---|---|---|---|---|
| A. Projection life on the polarity bar | 42 scenarios, e.g. `ahamoment-chain`, `wr-none-affirmation`, `bestiary-smoke` | 42 | `5319c3af`, 2026-11-26. It came after the last re-record (`14bbb46b`, same day). A hostile projection's `hp` is now a place on a bar from 0 to 2 × `maxHp` (`src/enemies/types.ts`), so values above max are expected | Intended, report not regenerated |
| B. Potions and meals drunk at full health | `combo-furoshiki-stacks`, `combo-waymark-stacks`, `stacks-meal`, `stacks-nourishment`, `stacks-potion` | 5 | `47a1b62b`, 2026-11-30: "Every potion and meal can be drunk, even at full health". The saved reports have no `drink` events | Intended, report not regenerated |
| C. Burning wood spreads | `fire-crates` | 1 | `a98cf976`, 2026-12-08. `9d7a1c7c` regenerated only `fire-tummo-crates`, `kindling-flare` and `prometheus-crates` | Intended, report not regenerated |
| D. Bomb grace and fuse | `allfour-crates`, `combo-bombs-fire-chain`, `pressurevalve-crates`, `serendipity-blasts` | 4 | `3acfbd8d` and `de502d3f`, 2026-12-08 (#620) | Intended by #620; the per-line effect is not checked |
| E. Projection moved about a tenth of a block | `bounce-reframing-projection`, `creature-heart-gift`, `doubt-stone`, `fire-hearth`, `lava-shore` | 5 | Unknown. Candidates: `67d303d1`, `77ce4c07` (#472) and `b858dfdf`, `7773dab7` (#471), all 2026-12-08 | Unknown |
| F. Loose cubes and kicks | `beam-ruleofthree`, `bomb-crates`, `catharsis-throw`, `combo-irimi-firewalk`, `doubt-breaks`, `wr-occam-selfreliance` | 6 | Unknown. Candidates: `4451d622` (2026-12-05, issue 479), `0a59e609` and `f6c902ec` (2026-12-08, #615) | Unknown |
| G. Rock under the room | `beam-dowsing`, `irimi-upward`, `wr-kiai-deepfocus`, `wr-occam-taoteching`, and 17 `wr-both-*` | 21 | Unknown. Not `e3ec3435` (tested: output unchanged). Still differs with `floor.ts` and `seed.ts` from before `93107600`, so the cause is earlier. Candidate: `31bec3e2` (#457, 2026-12-01) | Unknown |
| H. Event counts only | `wr-none-meditations`, `wr-none-selfreliance`, and 8 `wr-occam-*` | 10 | Unknown. Candidate: `dedafe7b` (#480, projections in blocks take damage) | Unknown |

Totals: A 42 + B 5 + C 1 + D 4 + E 5 + F 6 + G 21 + H 10 = 94.

## Checks that ruled things out

| Check | Result |
|---|---|
| `e3ec3435` (faster rock fill, lab speed-up) | Output of `beam-dowsing` and `wr-both-affirmation` identical with and without it. Not the cause of group G |
| `93107600` (roots grow into rooms) | Restoring its parent's `floor.ts` and `seed.ts` still differs from the saved reports. Group G predates it |

## Not verified

- Group A: the hp values are the new bar's, by design. The new numbers were not checked line by line against the bar's rules.
- Groups D, E, F, G and H: causes are candidates from the commit log, not bisected.
