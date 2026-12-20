# Yielding to the Wall

A Body movement practice (item `wall-slide`, stat `wallSlide`). The body sticks to a wall, can move along it, and stays until it jumps. It is the fixed gift of the giant tree's dry-leaves branch (the crumbling course), in its ball at the end (#891), and one of the six branch practices the achievement Every Way Out asks for. From generation 62 it is also in the treasure rooms' draw (pool `treasure`); older generations never draw it (`generationPoolItems`, `src/content/items/generation-pools.ts`).

- **The cling.** While airborne and falling, leaning toward a solid wall that touches your side sticks you to it. Without input you stay still. The shared move input makes forward/back climb up/down and left/right move sideways at 3 blocks/s; keyboard, gamepad and touch all use the same action. Diagonal movement is normalized.
- **Edges.** The same wall must support the leading edge and the body must have clearance. The player stops at wall ends, holes or obstacles; movement on the unblocked axis remains available. It never rounds corners or climbs automatically over a ledge. A ledge within reach is still caught before the initial cling.
- **Leaving it.** Only a jump leaves a cling. With Double Lift or the [Wall Jump](WALL-JUMP.md) ready, the jump is that air jump, made from the wall. Without them the jump does not jump: you drop straight down, with no steering until you land or catch a ledge, and you do not cling again on the way down.
- **Acting from it.** A cling is a place to fire and act from: shooting and the other actions work as they do anywhere.
- **What ends it.** The wall going (a crumbling or moving block), landing, water, a dash, being carried, flying or floating down from heaven.

Code: `src/physics/wall-slide.ts` (`clingSide`, `wallAt`, `moveAlongWall`), `src/entities/player.ts` (`cling`, `clingDrop`, `clinging`). Tests: `tests/wall-slide.test.ts`, with the real Player: it climbs and traverses, stops at wall ends and obstacles, and can shoot; a jump without an air jump drops straight down; the Wall Jump and Double Lift jump from it; without the practice there is no cling.
