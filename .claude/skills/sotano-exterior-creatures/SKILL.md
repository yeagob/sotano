---
name: sotano-exterior-creatures
description: Use when adding or changing outdoor creatures, their territory streaming, polarity, regional practices, persistence, real death drops or local encounter budgets.
---

# Exterior creatures

- Start with [Exterior creatures](../../../docs/design/built/encounters/EXTERIOR-CREATURES.md) and [Polarity](../../../docs/design/built/encounters/POLARITY.md). Habitat identity is an authored home, not a transient actor ID.
- Marine: `src/game/marine-habitats.ts` defines append-only ray home and shark lane numbering. `harbour-ray.ts` / `harbour-shark.ts` own wet body checks, movement and range gates. Preserve prior gen rosters and `harbourSpent` IDs; never carve terrain to fit a spawn. `Game.initMarine` restores allegiance, `Game.intentFaction` routes hits, `entities/enemies.ts` draws the single shared midpoint meter. Wu Wei is a run-wide override.
- Mountain: inspect `src/game/mountain-wildlife.ts`, actual mountain terrain, stable slot outcomes and Faith. Ice guards have a structural defeat pathway; never grant drops for limb damage, sleep/despawn, peaceful conversion or loading a save. Use the existing parts registry and matcher when changing drops, and consult `sotano-pociones`. Sky actors keep their existing immunity.
- Test both sides of every boundary over several real seeds: water volume, dry refuges, proximity/hysteresis, bounded residents, legitimate conversion/release and save/Continue. Run `tests/harbour-{ray,shark}.test.ts`, `tests/bar-conversion.test.ts`, `tests/save-game-roundtrip.test.ts`, the save census, plus the relevant species tests; inspect actual in-game behaviour before release.
