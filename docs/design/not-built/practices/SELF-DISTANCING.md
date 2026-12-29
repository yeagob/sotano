# Self-Distancing

Up: [practices (not built)](README.md) · [built design](../../built/README.md)

Status: built in code, waits for the owner's acceptance.

The panda's gift on defeat (#357), replacing Still Sitting. Mind (throat first), quality 3 (Tier III, the minimum; #472), pool `sky` only (handed out by the won panda, never drawn). Inspired by self-distancing in emotion-regulation research: looking at a problem from further away. The name is the designer's (owner's brief: "the practice of distance").

- The `flightDamage` stat (0 or 1) marks each intention. When one hits a projection, its force is multiplied by a factor based on how far it has flown, and by its size.
- The force factor is ×0.5 at distance 0, ×1 at half the maximum flight distance, ×2 at the maximum flight distance, linear in between, and stays ×2 beyond it.
- The maximum flight distance is the straight flight of the intention: its speed × its straight seconds (16 × 0.5 = 8 blocks at base; the `shotSpeed` and `range` stats change it).
- Size: the intention's radius over the base radius (0.12), that is the `size` stat; size 2 gives ×2.
- Final force = base × distance factor × size. Mining (blocks) and the sky creatures, which count hits, not damage, are unchanged.
- Positive outcome: every intention that flies more than half its reach hurts more, up to twice as much; a large intention hurts more at any distance.
- Visual growth (#472): while the practice is held, each intention is drawn at ×0.5 of its normal size at launch, growing in a straight line to ×1.75 at half its straight flight and ×3 at its end, and staying ×3 beyond it (×2 until 2026-12-29, when the owner could not see it and chose ×3) (the visual scale is its own line, not the force curve). The shell, core and trail follow it; the halo grows with its square root, so it does not hide the target. The burst of a hit grows with the force the distance gave (×0.5 to ×4 particles). The collision radius and the damage formula do not read the drawn size. The drawn shell of a grown intention is capped at 0.84 blocks (`GROWN_RADIUS_MAX`, twice the 0.42 bead cap that normal intentions keep), so a very large shot stops growing there.
- Tier: quality 3 (Tier III), the minimum. A death keeps only practices of quality one or two (Echo), so this one is never kept; the Trickster, the Mender and the Elder's page can give it as a quality-three practice, as they give the other sky gifts of that tier.

Code: `src/content/items/self-distancing.ts`, `src/combat/intents.ts` (`distanceFactor`, `flightDamage`, `visualScale`), `src/core/stats.ts` (`flightDamage`). Tests: `tests/self-distancing.test.ts`. Recipe: none yet (#112).

Decided by the owner (#472): the visual size cap is raised for grown intentions to 0.84 blocks, so a large shot reaches its full ×2 at the end of its flight. The owner set the growth curve to a straight line from ×0.5 at launch to ×2 at the end of the maximum straight flight; the damage curve (×1 at half) is unchanged. The owner has accepted the Tier III change and the gift-pool change, including the panda's gift at tier 3. The owner accepted the look on 2026-12-29 (#1330): drawn up to ×3, force up to ×2. The status line at the top still waits for the owner.
