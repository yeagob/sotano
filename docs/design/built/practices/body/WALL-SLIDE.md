# Yielding to the Wall

A Body movement practice (item `wall-slide`, stat `wallSlide`). The owner's review of #891 made it glue: the body sticks to a wall and stays until it jumps. It is the fixed gift of the giant tree's dry-leaves branch (the crumbling course), in its ball at the end (#891), and one of the six branch practices the achievement Every Way Out asks for. From generation 62 it is also in the treasure rooms' draw (pool `treasure`); older generations never draw it (`generationPoolItems`, `src/content/items/generation-pools.ts`).

- **The cling.** While airborne and falling (never while rising), leaning toward a solid wall that touches your side sticks you to it. You stop at once and stay where you are: no sliding, no drifting, and leaning away or letting go of the stick does not unstick you.
- **No climbing.** A cling never moves you up. Only [Ledge Grab](LEDGE-GRAB.md), catching a block's edge, climbs onto a block, and a ledge within reach is caught before a cling.
- **Leaving it.** Only a jump leaves a cling. With the Double Jump or the [Wall Jump](WALL-JUMP.md) ready, the jump is that air jump, made from the wall. Without them the jump does not jump: you drop straight down, with no steering until you land or catch a ledge, and you do not cling again on the way down.
- **Acting from it.** A cling is a place to fire and act from: shooting and the other actions work as they do anywhere.
- **What ends it.** The wall going (a crumbling or moving block), landing, water, a dash, being carried, flying or floating down from heaven.

Code: `src/physics/wall-slide.ts` (`clingSide`, `wallAt`), `src/entities/player.ts` (`cling`, `clingDrop`, `clinging`). Tests: `tests/wall-slide.test.ts`, with the real Player: it sticks and stays whatever is held, never climbs, can shoot; a jump without an air jump drops straight down; the Wall Jump and the Double Jump jump from it; without the practice there is no cling.
