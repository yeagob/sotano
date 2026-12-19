# Red heart

The normal heart: one heart back into the containers.

Part of [kinds of heart](README.md).

## What the player sees and feels

- A classic red heart on the floor. Walking into it heals 100 (one heart) into the containers.
- At full health you cannot pick it up; it stays on the floor until you are hurt. One exception: on the Roots (floor 0) walking into it **pushes** it. It slides away from you about two blocks, slows and stops, like a loose cube; it bounces off walls and falls off ledges like any loose thing. The kick sound plays. A push is refused for a moment after the last one, so a player who stands still in reach does not push it again.
- Pushed through an opened descent, it falls to the floor below and stays there as a red heart, a pickup like any other. A closed descent holds it: it rests on the floor and never falls through. Below the Roots it is an ordinary red heart again: at full health it waits on the floor.
- While you are hurt, walking into it heals one heart, as before. Under Stretch the magnet pulls it to you only while you are hurt, on the Roots and below: at full health it stays where it lies (issue [#555](https://github.com/yeagob/sotano/issues/555)).
- Nothing happens when its health is spent: red health is the containers', and it is always recoverable.

Code: `src/game/game.ts` (`collectHeart`, `collect`, `heartFitsNow`; `pushesLoose`, `pushLoose` (shared with the parts a hand cannot take, [PARTS](../../projections/PARTS.md)), and the magnet in `pullPickups`), `src/entities/pickups.ts` (`Pickups.push`, `PUSH_SPEED`, `PUSH_FRICTION`, `PUSH_WAIT`). Tests: `tests/red-heart-push.test.ts`.
