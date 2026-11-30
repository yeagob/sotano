[Presences](README.md)

# The Wanderer

Built. A messenger of lessons on the way: it waits in its own room, a loop of floor, on one or two floors of each run, from floor 1 down. It is the only presence that moves: it walks its loop at a steady pace, and a player who follows it for one whole lap is given a gift. Code: `src/content/presences/wanderer.ts` (its identity, its pace and its behaviour), `src/content/presences/wanderer-walk.ts` (the pace, the arrival, the reach, the room's cells in world space and the lap), `src/enemies/behaviours.ts` (`walkCircuit`, the walk), `src/entities/enemies.ts` (`EnemyCtx.circuit`, the room's loop from the game), `src/content/presences/index.ts` (the floors, the placement, its lines, the offer and `WALKERS`), `src/content/rooms.ts` (its room, `WANDERER_TEMPLATE`), `src/world/floor.ts` (`wandererRoomIn`, which carves it), `src/content/tables/heart-gifts.ts` (the gift's table), `src/game/game.ts` (the offer, the Take, the walk's lap, the reward: `acceptWanderer`, `updateWanderers`, `completeWanderer`). Its weights, its count and its lines are **proposed, pending owner ruling** (see [the not-built part](../../not-built/presences/WANDERER.md)).

- **Pattern:** wisdom on the way.
- **Health:** one point, which nothing removes (as every presence).
- **Kind:** a messenger. It appears, walks its road with you one lap, gives what it came to give, and goes.

## Where it is

- **One or two floors per run.** `wandererFloorsOf` draws one floor (weight 3) or two (weight 2) from floor 1 to the last floor, from the run's root (`fork('presence', 'wanderer')`). Never the tutorial. The choice never reads the player.
- **The room.** Its own template, `wanderer-circuit` (`WANDERER_TEMPLATE`), never drawn at random. It is 13 × 7 blocks: a two-block ring of floor round a sunken centre, a one-block dip. The ring is the rim the Wanderer walks: a closed loop of 36 cells (`circuit`) along the outer strip, past every door, from its north-west corner clockwise. Every door opens onto the loop, so no door is sealed. The room holds no projections, and nothing is placed on the loop (no chest, key, bomb, station or practice). The room is chosen before the rooms are carved: a one-cell normal room of that floor, from the floor's `wanderer` fork (`wandererRoomIn`), so no other presence takes it. Its look is the level's own floor and brick and the dip: no new block, texture or colour.
- **The floor around the loop stays open.** The inner strip and the dip are walkable, so a player can always walk round the Wanderer or step out of the room; its body never seals a door.

## The walk

- **The loop is the only ground it reads.** `walkCircuit` reads the room's `circuit` in world cells (`EnemyCtx.circuit`, mapped from the template with the room's flips, `circuitCells`). It never invents a cell. It walks to the centre of the next cell in order, one cell at a time, and turns at each cell: once it is within `WANDERER_ARRIVE` (0.25 block) of a cell's centre it takes the next one. It never leaves the cells of its loop.
- **Its pace is steady.** `WANDERER_PACE` = **1.4 blocks a second**, the body's own speed (its wish is a unit vector). A lap of 36 cells takes about 26 seconds, a stroll a player can keep up with.
- **It starts on the first cell** of its loop (the north-west corner) when the floor is built, and it never stops while the offer is taken.
- **Its body is a body.** It is solid to the player as every presence is: `pushPresences` moves the player out of its body, and the player never walks through it. The walk never blocks the player for long: it moves on, and the room is open round the loop. The body moves through the game's physics, so it never walks through a block.
- **It is silent.** A walk is a gait, not an event: no footstep, no call. The one sound is the gift's chime at the end of a lap (below), which is the existing reveal cue (`sfx3.reveal`).

## The lap

- **Following.** A player follows when they stay within `FOLLOW_REACH` (**3 blocks**, horizontally) and `FOLLOW_HEIGHT` (2 blocks up or down) of the Wanderer. `WanderLap` (`wanderer-walk.ts`) counts it.
- **The count.** The lap starts on the cell the Wanderer walks to the first frame the player is in reach after the Take. Every cell it arrives at after that counts one. The lap is complete when it has walked the whole loop once: 36 arrivals, the index back where the lap began.
- **Losing it.** Leaving the reach (3 blocks, or 2 blocks of height) resets the count to zero. When the player comes back, a new lap starts on the cell the Wanderer walks to then, and needs a full lap from there.
- **The reward.** On the frame the lap completes, once: the Wanderer is met (its codex entry and its achievement), the gift is rolled and launched (the table below, from the run's `drops` stream), the Wanderer leaves in the same frame with a gold burst, and its thanks card shows: *Take it and walk on. I will not pass this road again.*

## What the player meets

- **The offer.** Within about two blocks, its consent card shows its line as the question: *Every road is walked one step at a time. Take the gift I hold out for the next one?* It asks for no part, so the hand is never searched. The card's buttons say Take and Decline.
- **Take.** Nothing leaves the hand and no gift comes yet. The Wanderer starts walking its loop, and the card says that it walks and asks for one lap: *Now I walk my road, and I do not stop.* / *Follow me one full lap, and the gift is yours.* It is not offered again while it walks: the Take is the exchange, and the gift comes at the end of the lap.
- **Decline.** Nothing is taken. It walks on: *Then walk on. I will be on another road.* It leaves in the same frame, as the Trickster does on a refusal.
- **A lap lost** has no notice yet: the Wanderer keeps walking, and the player follows again from where it is (see the not-built part).

## The gift (tier 1)

| Outcome | Weight | Meaning |
|---|---|---|
| A practice of quality one | 3 (75%) | The usual gift |
| One special heart, an even draw of the five kinds that predate the black heart | 1 (25%) | The rarer gift |

Both are drawn from the run's `drops` stream when the lap is completed, from `wanderer-gift`, `wanderer-practice` and `wanderer-heart` in `src/content/tables/heart-gifts.ts`. The Listener's 15/75/10 table is not changed.

## Not built yet

The walk through a wall, the line tied to the hand, the corridor, and a notice when a lap is lost are in [not-built](../../not-built/presences/WANDERER.md). The Wanderer uses the Listener's body until it has its own art (the art agent's follow-up).
