# Total Expansion

Up: [synergies](README.md) · [practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Requires | [Exposure](../emotion/EXPOSURE.md) + [Habit Stacking](../will/HABIT-STACKING.md) |
| Code | `src/content/synergies.ts` (id `flooding`, kept since the rename), which suppresses one hook of Habit Stacking |

## Effect as built

When you break a block with a directional impact, the effect shatters the same-material face neighbours in that impact plane. Healing still reaches all same-material face neighbours. Diagonals, other materials and a second layer are not reached, and nothing chains.

- **Break**: every same-material face neighbour in the impact plane shatters; directionless breaks cannot launch a destructive spread. Habit Stacking's neighbour rule is switched off while the synergy is held.
- **Heal** (`blockRepair`): every damaged same-material face neighbour is mended fully. Without the synergy, a heal mends only the block it touches.
- The neighbours' own effects carry the source `chain`, so they reach neither hook again.

## Design text

Earlier, the design text said that blocks shattered by contact break their neighbours (first draft, section 5). Issue #952 extended the effect to all breaks and heals; #1264 bounds destructive spread to the actual impact plane for safety, leaving healing intact.

## Open questions

None.
