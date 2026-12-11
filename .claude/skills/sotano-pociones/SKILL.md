---
name: sotano-pociones
description: Design, implement and validate The Roots potions, recipes, the alembic, recipe book, saved effects and active-effect HUD.
---

# Potion skill

Read `src/content/potions.ts`, `src/content/recipes.ts`, `src/game/alembic.ts`, `src/game/potion-effects.ts`, `src/game/recipe-book.ts` and `docs/design/built/laboratory/`. Distinguish built behaviour from designs in `docs/design/not-built/practices/potions/`. Read `sotano-persistence`, `sotano-i18n`, `sotano-docs` and `sotano-art` when applicable.

Timed potions run for gameplay seconds, never rooms or floors. Instant effects have no active HUD icon. Ice extends timed effects by 60 seconds. Keep each drink a unique liquid colour and display active flasks in two columns beneath bombs and keys, clipping downward as remaining time is used. Do not silently cap concurrent effects. Save both remaining and original duration; migrate legacy room/floor counters without resetting a run. Keep labels and seconds in English and Spanish.

The owner intends at least one vegan recipe for each potion in addition to creature-part routes; this is planned, not a claim that all recipes are already implemented. Preserve existing formulas and IDs, test all ingredient orders and exact/family/Echo/fallback precedence. Do not treat the Plain Tonic fallback as coverage. Any plant/mineral route must use obtainable materials and a real functioning effect.

Validate simultaneous effects, time through movement across realms, pause, re-drinking, ice, charge limits and old/new saves through Continue and export/import. Validate HUD on desktop and mobile, and use colour-independent identification as well as colours. Update built design documentation, tests, and an English changelog fragment in the same PR.

Peaceful Roots/Tree beings can offer one body, mind, heart or essence part at maximum growth. Resolve these through the species potion affinity, keeping all projection recipes and vegan routes intact. The optional habitat snapshot preserves growth claims and all tags across Continue; never re-roll on shrink/regrowth.
