Up: [Projections](README.md)

# Scarcity

Status: partial. This document holds the built part only. The rest of the card is in [GAPS](../../not-built/projections/GAPS.md).

## What it is

The pattern of hoarding: "There will not be enough." It runs for what is on the floor and keeps it.

## Where it appears

Floors 3 and 4. Code: [scarcity.ts](../../../../src/content/enemies/scarcity.ts).

## How it moves and attacks

Gathers loose keys, bombs, hearts, parts and flasks, then flees. Consumes the oldest prize every three seconds. Release or convert it to recover what remains.

The thief collects every eligible prize within 1.2 blocks and continues to the next. The queue is visible up to four prizes. The timer belongs to the hoard, not to the hit clock. Practice pedestals, protected rewards and homing gifts are not loose loot. Unconsumed items keep their original type and payload. On resuming a saved run they return loose.

## How the player answers it

Interrupt it before the next prize disappears. Good intentions fill its [bar](../encounters/POLARITY.md#the-bar-owner-2026-11-26) toward conversion and bad intentions drain it toward release, by the same damage. On release it returns surviving prizes, with a random bonus from the surviving keys, bombs and hearts only.

## Element affinities

None.

## Numbers

- **Pickups on release:** key 60%, bomb 40%, heart 30%, and everything it carried.

## Status

Partial. The built part is the stealing, the running and the release. Its pocket in a wall, where it hides what it took, is in [GAPS](../../not-built/projections/GAPS.md).
