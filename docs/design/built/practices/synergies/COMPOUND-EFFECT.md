# Spectral Intentions

Up: [synergies](README.md) · [practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Requires | [Patience](../will/KAIZEN.md) + [Mindful Focus](../mind/DEEP-FOCUS.md) |
| Achievement | Don't Let Anything Distract You / Que nada te distraiga |
| Stable IDs | Synergy `compound_effect`; achievement `synergy.compound-effect` |
| Code | `src/content/synergies.ts`, `src/combat/intents.ts`, `src/combat/weapons.ts` |

## Effect as built

Both polarities travel through consecutive destructible blocks and can reach projections behind them.
Negative intentions excavate the blocks they cross. Positive ones mend damaged blocks rather than
excavate them, except for their established sky rule for taking player-placed blocks. They still
use their normal polarity on a projection. The same contact rule applies to the breath beam.

Bedrock, closed doors, protected fixtures and the world boundary stop spectral crossing. A real hit
uses the usual contact events; an out-of-world boundary is not treated as a block. This is a
cast-local tag, not a persisted stat or a finite phase/pierce allowance. The ordinary rules of
unrelated non-spectral casts are unchanged.
