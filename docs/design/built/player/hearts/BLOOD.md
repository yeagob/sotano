# Blood heart

A crimson heart that beats slowly on the floor. Taking it gives a provisional heart container that charges: thirty seconds without a hit and it becomes one more heart container. Any hit while it charges takes the whole container and its fill (issue #498; it replaced the slow healing of #146). The name is a working title.

Part of [kinds of heart](README.md).

## What the player sees and feels

- The pickup beats slowly on the floor.
- Taken, it adds one empty heart container after the others in the HUD row. Its fill rises from the bottom over thirty seconds. It holds no health yet, and the red hearts do not change.
- Any hit that lands takes the whole provisional container and its fill at once, with a toast. A small hit counts. A blow that does no damage does not: a player who cannot be hurt right now (invulnerability, the star heart, a shield), or a hit an item cancels, keeps the charge.
- When the fill reaches the top, the container becomes a normal extra heart container for the run. The maximum rises by one heart; it heals nothing, and the red hearts do not change. A toast says so. A hit after that leaves the container in place.
- A second blood heart waits on the floor while one charges. Otherwise it is taken like any heart when there is room for it.

## Numbers

- Charge: thirty seconds of charge without a hit (`BLOOD_CHARGE_SECONDS`). The charge advances with the game's clock and stops while the player is dead.
- Health gained when it completes: none. Completing only raises the maximum by one heart.
- Room: while it charges, the provisional container takes one of the twelve heart slots shared with the other hearts. At twelve, a blood heart stays on the floor.
- The heart containers it adds last for the run and are cleared on a new run (`BLOOD_SLOT_SOURCE`).

Code: `src/entities/hearts.ts` (`tickBloodCharge`, `bloodFill`, `heartFits`, `hasHeartRoom`), `src/game/game.ts` (`collectHeart`, `updateHearts`, `completeBloodCharge`, the damage pipeline in `damageActor`), `src/game/hud.ts` (the provisional container's fill, set each frame).
