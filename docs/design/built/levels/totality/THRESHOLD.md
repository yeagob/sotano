# The entrance to the Sun

Up: [Totality](README.md) · the place where the climb reaches the Sun in this build.

Past the last checkpoint the Sun stands in the air ahead, centred at the checkpoint's height. Its volume is a sphere 30 blocks across, and its near surface lies four blocks past the checkpoint's far edge, so the last jump of the climb reaches it. When the player's body enters that sphere on a jump begun on the last checkpoint, the realm decides. With all five guardians won, the entrance is accepted and the Sun is entered: standing on the last checkpoint makes it rise into the Sun and the run ends in light ([ILLUMINATION.md](ILLUMINATION.md), issue #351); the ride also takes the entrance. Without them, the Sun refuses: the screen fades to black, and the player is set down on the deck, the base of the sky, under a card that reads "Only the company and the approval of the gods of nature can take you toward totality." (owner, 2026-11-30). A refused jump disarms the entrance, so the player may try again once the guardians are won. A low hum comes from the Sun while the player is within ten blocks of its surface. Walking off the last checkpoint, or a jump from any other platform, does not enter the Sun. Unity (issue #95) is still pending and does nothing yet. Nothing is sealed: the wall of light that closed the climb is gone.

Decided by the owner on 2026-11-05, replacing the closed threshold of 2026-11-03: the last jump enters the Sun. Decided on 2026-11-30: the Sun needs the five guardians to accept the jump; without them the player is sent back to the base of the sky. The 107 hops stay as they are.

The entrance is not saved: the accepted flag lives in the running realm only. The platforms, the Earth and the Sun's view are in code; the realm runs the entrance each frame.

Code: `src/sky/totality/threshold.ts` (the jump's entrance and the hum), the Sun's volume in `src/sky/totality/chain.ts` (`SUN_RADIUS`, `SUN_GAP`), the realm's verb `enterUnity` (accept or refuse) in `src/sky/sky-realm.ts`, the refusal `expel` in `src/game/game.ts` (`expelFromSun`, the fade and the card), the card's text in `src/i18n/locales/`, the hum in `src/audio/sky/totality.ts`.
