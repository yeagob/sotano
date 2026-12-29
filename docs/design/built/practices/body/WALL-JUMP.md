# Wall Jump (built)

Up: [body practices](README.md) · [all practices](../README.md) · [built design](../../README.md)

The Wall Jump is a body practice (movement) that gives one more jump in the air, usable only from a wall: press jump while you are off the ground with a solid block touching your side. Issue #294.

Status: built in code, waits for the owner's acceptance. The name "Wall Jump" and its Spanish name ("Salto desde la pared", provisional) are working names; the owner has not named the practice. Its meaning, credit and icon are provisional, and the icon has not passed the art gate (`sotano-art`).

## What the player does

- While you hold the Wall Jump, press jump while you are off the ground and a solid block touches your side (your body is against a wall or a block). The jump happens there and nowhere else in open air.
- Like every air jump, it does not happen with ground within 0.6 blocks below your feet, so a press beside a wall just above the floor waits and becomes a ground jump on landing.
- It rises like the next air jump on the ladder: twice a ground jump as the first air jump, eight times as the second. It pushes you nowhere forward; you keep the speed you had.
- Landing and a new sideways contact with a solid wall restore the full jump ladder without a jump press. Remaining against the wall does not restore it again. With Irimi, that same new airborne lateral contact also restores the air dash and clears its cooldown.
- Copies add wall-only charges. These can fill the first two air rungs after open-air jumps; the third air rung requires three ordinary air jumps. A new wall contact still refills the whole ladder.

The rule behind it: the jump is the one button, and the Wall Jump is a new meaning of that button beside a wall, so the player needs no new control.

## Where it is in play

The item is a common treasure practice (quality 3, the treasure pool with weight 1). Code: `src/content/items/wall-jump.ts` (the item), `src/entities/player.ts` (`airJumpReady`, `touchesWall`: the air-jump rule), `src/core/stats.ts` (the `wallJumps` stat, range 0 to 3).

## Decisions

- **Wall touch.** A solid block counts as touching when it lies within 0.05 blocks of the body's side, at feet height and above.

Tests: `tests/wall-jump.test.ts` (usable on a wall, not in open air, no push forward, not a ground jump, refreshed on landing, stacks with the Triple Jump).
