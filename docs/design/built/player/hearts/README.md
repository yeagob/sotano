# Kinds of heart

Seven kinds of heart the player can pick up (issue #31; black added in #154). Red hearts fill the containers; blue, black, stone and berserker hearts sit on top of the containers as extra hearts and are lost for good once spent; a blood heart opens a provisional container that a thirty-second charge without a hit makes permanent, and a star heart acts the moment it is taken. Each kind has its own document.

Part of [the player](../README.md). Health itself (points, quarters, invulnerability) is in [HEALTH.md](../HEALTH.md).

| Document | Contents |
|---|---|
| [RED.md](RED.md) | The normal heart: one heart back into the containers |
| [BLUE.md](BLUE.md) | One more heart, lost for good when spent |
| [BLACK.md](BLACK.md) | One more heart, lost for good when spent, rarer than blue (issue #154); while held, a toxic aura hurts projections within two blocks (issue #178) |
| [STONE.md](STONE.md) | One more heart that halves every hit while it takes the blows |
| [BLOOD.md](BLOOD.md) | A provisional container that fills over thirty seconds without a hit, then becomes one more heart container; any hit removes it |
| [STAR.md](STAR.md) | One heart back and thirty seconds untouchable |
| [BERSERKER.md](BERSERKER.md) | The rarest: stronger, faster and higher while it is held, with short intentions, a frame and an echo |

## What every kind shares

- **The unit.** The design counts a heart as 100 health and a quarter as 25. The game counts a heart as 8 points (a quarter is 2), so 100 design health is one heart, and every number below is in design health.
- **Order of loss.** Extra hearts (blue, stone, berserker) are drawn after the containers, in the order they were picked up. A hit always takes the most recently picked up extra heart first, then the one before it, and only then the red health in the containers.
- **Room for hearts.** Containers and extra hearts together are at most 15; a blood charge in progress counts as one. A heart that has no room stays on the floor.
- **Where they come from.** Every heart the game drops (projections, cleared rooms, crates, the Listener) is one kind or another. Each rare kind has a chance range; each floor of each run draws its exact chance inside that range from the seed, and each drop rolls its kind from those chances. Red is what is left.

| Kind | Chance range per heart drop |
|---|---|
| Blue | 8 % to 14 % |
| Stone | 3 % to 6 % |
| Blood | 4 % to 8 % |
| Star | 2 % to 4 % |
| Berserker | 0.5 % to 1.5 % |
| Black | 1 % to 2 % |
| Red | the rest (about 65 % to 82 %) |

- **The look.** Gold on brown tones with light around each rare heart (a soft halo on the pickup), following the art guide. The art ruling is in [DECISIONS.md](../../../../art/DECISIONS.md).
- **Feedback.** Every kind opens with the shared heart pickup sound, followed by its own signature where it has one (#1258), a burst in its colour and a toast that says what it does; losing an extra heart bursts and toasts too.

Code: `src/entities/hearts.ts` (the rules and numbers), `src/content/tables/hearts.ts` (the chance ranges and the roll), `src/content/heart-art.ts` (the look), `src/game/game.ts` (`collectHeart`, `updateHearts`, the damage pipeline), `src/game/hud.ts` (the drawn hearts, the star glow and the berserker frame), `src/audio/sfx.ts` (`sfxHeart`, `starTheme`, `setEcho`).

### HUD feedback

Only the container gaining health pulses and smoothly reveals its new red quarters. An empty container gained raises its own outline; existing layers keep their place and do not replay. Each extra heart settles with its own weight: blue lifts, stone lands, black blooms slowly and berserker strikes quickly. Picking up a blood heart raises the charging outline; completing it reveals a permanent container, not bonus health. The star has a separate temporary glyph after all real slots: its fill shows the remaining game-time share of the 30 seconds, including refresh, pause and expiry. It never uses health capacity. Loading, damage, overhealing and ordinary hit immunity do not trigger acquisition feedback. Reduced motion keeps a brief color cue without movement.
