Up: [Projections](README.md)

# Avoidance

Status: partial. This document holds the built part only. The rest of the card is in [GAPS](../../not-built/projections/GAPS.md).

## What it is

The pattern of looking away from what hurts: "Not now." It stays out of sight and comes out only now and then, and it never comes out without warning.

## Where it appears

Floors 1 and 2. Code: [avoidance.ts](../../../../src/content/enemies/avoidance.ts).

## How it moves and attacks

Its cycle, from the moment you come within seven blocks of it:

1. **Omen, 1 second.** It is still out of sight and not hittable. A few pale motes gather round its spot (about twelve), and a low hum rises. You can see it is coming before it shows.
2. **Emergence, 0.55 seconds.** It breaks out with a small hop and steps about a block and a half sideways, across the line from you. It is visible and hittable from the first frame.
3. **Aim, 0.3 seconds.** It stands and its eyes flare. This is the read before the shot.
4. **Peek, 1.2 seconds.** It throws a shot at you (0.85 seconds after it came out, never at once), and it stays visible for 1.2 seconds more.
5. **Shut, 3 seconds.** It goes out of sight again and is not hittable, then the cycle starts over.

It does not touch.

## How the player answers it

It can be hit only while it is out: from the moment it breaks out until it shuts. That is about two seconds per cycle, and the shot comes about 0.85 seconds after it appears. Good intentions fill its [bar](../encounters/POLARITY.md#the-bar-owner-2026-11-26) toward conversion and bad intentions drain it toward release, by the same damage. Watch for the motes, then hit it while it steps out.

## Element affinities

None.

## Numbers

- **Reach:** it starts its omen within seven blocks of you.
- **Cycle:** shut 3 s, omen 1 s, emergence 0.55 s, aim 0.3 s, peek 1.2 s (the shot is at the end of the aim).
- **Step out:** a hop of about half a block, and a step of about 1.2 blocks sideways.
- **Pickups on release:** heart 7%, key 4%.

## Status

Partial. The built part is the omen, the emergence, the shot and the shutting. Spawning inside a block and breaking its block are in [GAPS](../../not-built/projections/GAPS.md).
