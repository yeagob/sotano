# Starting in the crown

Up: [the giant tree](README.md) · Issue [#1382](https://github.com/yeagob/sotano/issues/1382)

Built (owner, 2026-12-30). Finishing the game through the Ego, down past floor 9, changes where it starts: from then on every new run wakes in the crown of the giant tree, not in the Roots. The Roots themselves do not change.

- **Who.** A profile that has resolved the Ego (`ego.only-love-is-real`) and has awakened in the Sun (`sun.illumination`). The other ending alone does not count. The save does not name the ending, so this pair also recognises players who did it before this change. One rare case counts too early: opening the dialogue with the Ego, leaving that run there, and having awakened by the sky in another.
- **When.** Every new run: New Game, a restart, a death and the Rebirth Draught. Continue keeps its place, and an older run that is migrated still wakes at the foot of the tree. Never in the sandbox or a debug run.
- **Where.** On the canopy's floor, on firm open ground facing the trunk's axis (`crownWakeView`, `src/world/crown-wake.ts`). It takes the same place of the tree on every seed, unless the ground there is taken.
- **The way down.** The stairs of the tree, and the heart well to the Roots, which the Shadow has already opened.
- **Achievements.** Waking there is not a climb: Reaching the crown and the surface are awarded only once the body has been underground in that run. The stories walked through do count as visited places.
- **The world.** The same for the same seed. No draw moves and no generation is raised; the canopy and its two neighbouring stories only grow at the start instead of on approach.
- **The menu** shows the crown, with the light of the awakened above, and [its own question](../../story/DREAM-INTRO.md#once-the-ego-is-transcended-owner-2026-12-30-1382).

Tests: `tests/crown-welcome.test.ts` and `tests/save-autosave-game.test.ts`.
