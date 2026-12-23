# Slow Down

Up: [practices (not built)](README.md) · [built design](../../built/README.md)

Status: built. The koala’s gift remains at stable ID `guarding-the-centre`; the name in Spanish is *Frenar*. Crown, Body, quality 2, one copy only. Its existing sources of acquisition are unchanged.

- The legacy `freezeSphere` switch enables three visible ice crystals around the player.
- One crystal can launch every 3 seconds, at the closest eligible projection or creature within 4 blocks. It follows that target, travels visibly, stops at walls and freezes only on impact.
- The freeze lasts 3 seconds, then the existing 3-second post-thaw protection applies, in the Sky and underground alike. The player never receives this frost.
- Orbit and in-flight crystals are transient and are reset when the player switches realms, starts another run, or loses the practice.

Code: `src/content/items/guarding-the-centre.ts`, `src/combat/freeze-crystals.ts`, `src/render/freeze-crystal-view.ts`, `src/game/game.ts`. Tests: `tests/freeze-crystals.test.ts`, `tests/sky-freeze-water.test.ts`.
