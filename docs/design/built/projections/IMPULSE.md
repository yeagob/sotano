Up: [Projections](README.md)

# Impulse

Status: built.

## What it is

Acting before thinking. It leaps before it has looked.

## Where it appears

Floors 1 and 2. Code: [impulse.ts](../../../../src/content/enemies/impulse.ts).

## How it moves and attacks

- Within six blocks, it crouches for 0.6 seconds. A ring on the floor marks the spot where you stood when it began to crouch, but this warning does not deal damage. A wall between you prevents the mark. Building one before take-off or making the landing unsafe cancels the jump.
- It then leaps across the room in about 0.82 seconds without steering and lands with a short ring of its own (4 damage) where it comes down.
- After a leap it waits about 2.2 seconds before the next one.
- It breaks the softest blocks around it.

## How the player answers it

Move after it starts to crouch: the first ring is where you stood, not where you are going. Stay out of the landing ring. Good intentions fill its [bar](../encounters/POLARITY.md#the-bar-owner-2026-11-26) toward conversion and bad intentions drain it toward release, by the same damage. It is most vulnerable while it waits between leaps.

## Element affinities

None.

## Numbers

- **Pickups on release:** heart 6%.

## Status

Built. It does not lead your position.
