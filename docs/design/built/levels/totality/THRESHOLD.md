# The entrance to the Sun

Up: [Totality](README.md) · the place where the climb reaches the Sun in this build.

Past the last checkpoint the Sun stands in the air ahead, at the same seeded position and size as before. From issue #1390 (owner, 2026-12-31), reaching the last checkpoint by landing on its top, including an edge touched by the body, immediately starts the normal Sun entrance. The descending feet's swept contact with the actual checkpoint footprint also catches a fast leap between frames; approaching from below, flying above the checkpoint, or reaching the Sun directly cannot activate it. The five guardians must be won. Without them the realm still refuses the entrance and returns the player to the deck under the existing card. The normal ride no longer requires a jump toward the Sun. On the separate Ego epilogue path the existing final forward leap and retry landing without deity victories remain unchanged. The 107 hops and world generation stay as they are.

The entrance is not saved: the accepted flag lives in the running realm only. Refreshing before the ending returns to the existing cloud checkpoint; the route remains available and the finale’s profile rewards remain deduplicated. The platforms, the Earth and the Sun's view are in code; the realm runs the entrance each frame.

Code: `src/sky/totality/threshold.ts` (the landing's entrance, the Ego leap and the hum), the Sun's volume in `src/sky/totality/chain.ts` (`SUN_RADIUS`, `SUN_GAP`), the realm's verb `enterUnity` (accept and record, or refuse) in `src/sky/sky-realm.ts`, the rise in `src/sky/totality/ascension.ts`, the refusal `expel` in `src/game/game.ts` (`expelFromSun`, the fade and the card), the card's text in `src/i18n/locales/`, the hum in `src/audio/sky/totality.ts`.
