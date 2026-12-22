# Total Expansion

Up: [synergies](README.md) · [practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Requires | [Exposure](../emotion/EXPOSURE.md) + [Habit Stacking](../will/HABIT-STACKING.md) |
| Code | `src/content/synergies.ts` (id `flooding`, kept since the rename), which suppresses one hook of Habit Stacking |

## Effect as built

When you break or heal a block, the effect reaches the blocks of the same material that share a face with it. Diagonals, other materials and a second layer are not reached, and nothing chains.

- **Break**: every same-material face neighbour shatters, whatever broke the origin (an intention, contact, a shot, a bomb). Habit Stacking's neighbour rule is switched off while the synergy is held.
- **Heal** (`blockRepair`): every damaged same-material face neighbour is mended fully. Without the synergy, a heal mends only the block it touches.
- The neighbours' own effects carry the source `chain`, so they reach neither hook again.

## Design text

Earlier, the design text said that blocks shattered by contact break their neighbours (first draft, section 5). Issue #952 settled it: the built rule stands, every break from any source counts, and the same rule now applies to heals.

## Open questions

None.
