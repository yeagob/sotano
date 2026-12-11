# Berserker heart

The rarest heart: one more heart of 100 health that turns you into a berserker for as long as you hold it.

Part of [kinds of heart](README.md). What is still open for it is in [not-built/player/hearts/BERSERKER.md](../../../not-built/player/hearts/BERSERKER.md).

## What the player sees and feels

- It is very rare (0.5 % to 1.5 % of the hearts that drop) and beats fast on the floor, with its own colour and halo.
- Taking it adds one extra heart of 100 health, even at full health, and starts the berserker mode at once: a roar, a big burst, a shake of the screen and a toast.
- While any berserker heart is held:
  - Force and jump height are multiplied by 1.5 for each berserker heart held; move speed is multiplied by 1.5 whatever the number of hearts (see Numbers).
  - Intentions fly straight for much less time, straight flight × 0.3 for each berserker heart held: the berserker fights up close.
  - Walking breaks loose blocks: a block joined to the world by one or two faces shatters when you walk over it or into it.
  - Any projectile that reaches you is sent back the way it came, now on your side, with a sharp ring.
  - The screen wears a different frame: a coloured border with a slow glow (under 3 Hz), and the berserker heart in the HUD glows.
  - Every sound has an echo.
- It is spent like any extra heart (the most recently picked up first). Each one spent takes one level off the stacked multipliers at once. When the last berserker heart is spent the mode ends, unless a Berserker Draught still holds it: the stats, the frame and the echo go, with a falling roar and a toast.

## The berserker state

The mode is a state of its own, not a property of the heart: it is on while any source holds it. Today there are two, a berserker heart held and a [Berserker Draught](../../laboratory/recipes/BERSERKER-DRAUGHT.md) drunk (120 seconds). The state announces every change (on and off) so other things in the game can answer it later: practices, projections or stations that react to a berserker (owner, 2026-11-03).

## Numbers

- Health: 100 for each heart.
- **Stacking (issue #554).** Each berserker heart held is one berserker level. Every level applies force, jump and straight-flight duration again; move speed is the same at any level. One heart is the single-heart effect, unchanged:

  | Berserker hearts held | Force × | Jump × | Straight flight × | Move speed × |
  |---|---|---|---|---|
  | 1 | 1.5 | 1.5 | 0.3 | 1.5 |
  | 2 | 2.25 | 2.25 | 0.09 | 1.5 |
  | 3 | 3.375 | 3.375 | 0.027 | 1.5 |

  The stat limits apply: jump stops at × 5 and straight flight at × 0.02, so from four hearts on those two stop growing. The per-heart factors are the constants `BERSERK_DAMAGE`, `BERSERK_JUMP`, `BERSERK_RANGE` and `BERSERK_SPEED` in `src/entities/hearts.ts`.
- A Berserker Draught is one level on its own; with berserker hearts held it adds no level (the state lasts while either holds).
- The levels change at once: a heart won or spent re-stacks the stats on the next tick of the heart clock.

Code: `src/entities/hearts.ts` (the numbers, `berserkLevel`, `berserkStats`), `src/game/game.ts` (`setBerserk`, `setBerserkLevel`, `updateHearts` for the sources, the `berserkChange` event, `berserkTread`, `looseBlock`, the projectile `reflects` host), `src/entities/enemies.ts` (projectiles sent back), `src/game/hud.ts` (`setBerserk`), `src/audio/sfx.ts` (`setEcho`).
