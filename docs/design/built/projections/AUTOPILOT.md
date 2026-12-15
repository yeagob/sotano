Up: [Projections](README.md)

# Autopilot

Status: built.

## What it is

Living by routine. It walks the same route through the room and does not look up, until you cross the route.

## Where it appears

Floors 1 and 2. Code: [autopilot.ts](../../../../src/content/enemies/autopilot.ts).

## How it moves and attacks

Patrols a rectangle even without a target and rolls through the wind-up. Dashes along the marked lane, then turns immediately instead of waiting. Blocked corners are skipped.

The moving warning lasts 0.62 seconds; contact hurts during the charge.

## How the player answers it

Step off the leg before it charges, or put a block on the route. Good intentions fill its [bar](../encounters/POLARITY.md#the-bar-owner-2026-11-26) toward conversion and bad intentions drain it toward release, by the same damage. It is easy to hit while it walks, because it does not chase you.

## Element affinities

None.

## Numbers

- **Pickups on release:** heart 8%, bomb 6%.
- **Forms:** none in the code.

## Status

Built.
