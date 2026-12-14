# Kicking and throwing

A loose cube can be kicked along the ground when your hand is full, or thrown from your hand. A flying cube hurts the projections it hits.

Part of [blocks](README.md).

## What the player sees and feels

- **Kick.** You walk into a loose cube with a full hand: it flies forward, along your run if you are moving. A kicked cube cannot be kicked again for about half a second.
- **Throw.** The top block of your hand flies forward from your eye, with your own motion added and a little lift. A thrown cube cannot be picked up again for six-tenths of a second.
- A cube that hits a projection hurts it, if it is flying fast enough and toward it. The cube bounces back, so one pass hits once.
- A thrown or kicked cube that hits another loose cube hurts it the same way: a kicked cube must fly at four blocks a second or more, as it must to hurt a projection, so a weak kick does nothing. The struck cube loses the damage a projection would take at that speed, and it breaks when its health is gone. A stone cube takes about two hard throws, dirt one. A bomb neither hits nor is hit.
- **A thrown block shoves the projection it hits.** The projection slides back along the impact, about a block and a quarter on the ground at the base throw speed, more with a faster throw, and it stops at any wall: it never goes through one. A kicked cube keeps the old, small knock (about a third of a block). A miss moves nothing.
- The damage depends on the material: dirt barely bruises, a tough block hits hard, and obsidian hits about as hard as two or three intentions. Speed scales it, up to one and a half times at high speed. A heavy flag adds nothing.
- Bombs are not thrown, and a flying bomb does not hit projections; it has its own blast ([BOMBS.md](BOMBS.md)).

## The rule behind it

The kick is a combat mechanic, not just an inconvenience: a kicked block hurts what it hits. The built damage follows the material's hardness and speed; it has no heavy bonus, because the heavy flag is read by nothing (see [MATERIAL-FLAGS.md](MATERIAL-FLAGS.md)).

Code: `src/game/game.ts` (the kick, lines 1692-1728; the throw, lines 1953-1980; a flying cube hitting a projection, `cubeStrikes`, and the thrown block's shove, `throwKnock`, with `THROW_KNOCK`), `src/physics/debris.ts` (`thrown`: the flag of a block in the air from its throw until it lands, is kicked or goes; `kicked`: the same for a kick; `clash`: a flying cube that hits another loose cube; `harm`: the struck cube's health), `src/core/damage.ts` (the damage of a cube by its material and speed, lines 21-25), `src/game/game.ts` (`cubeClash`: the damage and the break of a struck cube). Tests: `tests/throw-knockback.test.ts`, `tests/cube-cube-damage.test.ts`.

## Numbers

- Kick: about four and a half blocks a second, plus one and three-tenths of your own speed, times the kick stat; lift three and two-tenths. Cooldown: about half a second.
- Throw: nine blocks a second, times the throw stat; lift two; cooldown six-tenths of a second.
- Damage of a cube at nine blocks a second: about three and a half points for dirt, about eight and a half for obsidian.
- Cube on cube: the same damage, taken from the struck cube's health (its material's hp: dirt 3, stone 10, obsidian 40). A hit on a cube closes at four blocks a second or more, along the line between their centres.
- Thrown shove: nine blocks a second of extra velocity at the base throw speed, scaled by the cube's speed between half and one and a half times (the projection's walk blend slows it, about a block and a quarter on the ground).

## Open questions

None recorded. A heavier hit for heavy blocks is a proposal, not built: see [not-built/blocks/MATERIAL-PROPERTIES.md](../../not-built/blocks/MATERIAL-PROPERTIES.md).
