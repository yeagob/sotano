# Elixir of Opportunity

Up: [recipes](README.md) · built ([#1493](https://github.com/yeagob/sotano/issues/1493)). Spanish: Elixir de la oportunidad. Id: `kairos-elixir`. It was the practice Seize the Opportunity (`kairos`); the owner asked for the time stop to be a potion only.

Each sip stops time, and the intentions you place during the stop all leave at once.

- **Path:** will. **Tier:** 3, found in chests and never in crates. **Sips:** 3.
- **Bulb:** one essence of a will pattern and starstone. Vegan: starstone and quicksilver ore.
- **The stop.** Nothing moves except your gaze: projections, intentions in flight, elements, doors and the clocks of other potions all wait. The screen loses its colour and a slow heartbeat sounds. There is no time limit.
- **Marks.** Casting marks the projection under the crosshair, or else the block, up to 40 blocks away. There are up to five numbered marks, and the HUD counts them.
- **Release.** The fifth mark, or the drink control, makes time run again. Each mark receives one piercing intention of twice the normal size and damage; one aimed at a projection follows it. With no marks nothing is fired, and the sip is spent.
- **A stop cut short.** If a screen or a change of room ends the stop, nothing is fired and the sip returns to the bottle. Pausing keeps the stop.
- **Controls.** It has none of its own: it uses drink and cast. While time is stopped, the touch use button shows a clock.

## Older runs

`kairos` stays in `GENERATION_ITEMS`, as Dowsing does, so no reserved pedestal moves and the generation is not raised. It is absent from every playable catalogue. A saved run that held the practice, or had it on the floor, finds a full bottle instead: beside the player, or where the practice lay (`src/save/retired-potions.ts`).

Code: `src/game/kairos.ts` (the rules), `src/game/game.ts` (`stopTime`, `stoppedFrame`, `releaseKairos`). Tests: `tests/kairos.test.ts`, `tests/potion-sips.test.ts`, `tests/kairos-elixir-game.test.ts`, and the `kairos-stop` sandbox scenario.
