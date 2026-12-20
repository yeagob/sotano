# Double Lift (Doble Impulso)

Up: [body practices](README.md) · [built design](../../README.md)

Status: built, and the name, text, effect and existing icon were approved in #1107. Stable ID: `double-jump`.

| | |
|---|---|
| Path | Body |
| Quality | 3 of 4 |
| Found in | treasure rooms |
| Code | `src/content/items/double-jump.ts`; the air jumps in `src/entities/player.ts`; the ladder of heights in `src/physics/jump.ts` |

## What it means

The air didn’t seem like something you could push off from until someone did it for the first time. The teaching explores how many familiar things once seemed impossible.

## What it does

- One more air jump: while you are off the ground, a press of jump is the next air jump. The item adds **+1 air jump** (the `airJumps` stat).
- The jump rises twice a ground jump (about 2.5 blocks at base stats), steers in the air the way the first air jump of the Triple Jump does (partial control), and pushes you nowhere forward.
- Landing gives it back.
- Your practices raise every jump with no cap, as for the Triple Jump.
- It counts toward the Root path (it carries the `root` tag; four practices open the path).

Positive outcome: an air jump only adds height. Nothing it does hurts you or takes away a jump you had.

## With the Triple Jump: the order of the air jumps

The air jumps are counted, not named. The k-th air jump of a climb takes step k of the ladder `[1, 2, 8, 16]` (`physics/jump.ts`), whichever item gave it, and the body steers fully once two air jumps have been made (the check is on the count, not on the item). So with both items held (`airJumps` 3, the ground jump plus three in the air):

| Jump | Ladder step | Rise | Steering in the air after it |
|---|---|---|---|
| Ground jump | 1× | one ground jump | ground control |
| First air jump | 2× | about 2.5 blocks | partial (as the Triple Jump's first) |
| Second air jump | 8× | about 10 blocks | full (as the Triple Jump's second) |
| Third air jump | 16× (the fourth rung, as a second Triple Jump copy gives) | about 20 blocks | full |

The Triple Jump's rules hold for its first two air jumps: 2× with partial steering, then 8× with full steering, and no forward push on any of them. The third air jump is the one Double Lift adds on top. Holding Double Lift alone gives one air jump, 2× with partial steering. Holding the Triple Jump alone is unchanged.

Double Lift cannot be collected twice. The air-jump stat caps at three; Double Lift plus Triple Jump, or two copies of Triple Jump, reaches the fourth jump. Wall Jump cannot add another rung, but still refills the ladder on new lateral contact.

## Stats and events

- `airJumps`: add 1. No hooks, no events.

## Synergies and states of being

- **Root path** ([chakras](../chakras/README.md)): four Root practices. Double Lift counts toward it, as the Triple Jump and the Wall Jump do.
