[Presences](README.md)

# The Wanderer

Built. A messenger of lessons on the way: it waits in its own room, a loop of floor, on one or two floors of each run, from floor 1 down. It is the only presence of the dungeon that moves (outside, all ten stroll [at home](HOMES.md)): it walks its loop at the player's own walking speed, and a player who follows it for one whole lap is given a gift. Code: `src/content/presences/wanderer.ts` (its identity, its pace and its behaviour), `src/content/presences/wanderer-walk.ts` (the pace, the arrival, the reach, the grace, the room's cells in world space and the lap), `src/enemies/behaviours.ts` (`walkCircuit`, the walk), `src/entities/enemies.ts` (`EnemyCtx.circuit`, the room's loop from the game), `src/content/presences/index.ts` (the floors, the placement, its lines and `WALKERS`), `src/content/rooms.ts` (its room, `WANDERER_TEMPLATE`), `src/world/floor.ts` (`wandererRoomIn`, which carves it), `src/content/tables/heart-gifts.ts` (the gift's table), `src/game/game.ts` (the first meeting, the walk's lap, the reward: `meetWanderer`, `updateWanderers`, `completeWanderer`). Its weights, its count and its lines are **proposed, pending owner ruling** (see [the not-built part](../../not-built/presences/WANDERER.md)).

- **Pattern:** wisdom on the way.
- **Home outside the Roots (proposed):** [its history and its house](HOMES.md#the-wanderer).
- **Health:** one point, which nothing removes (as every presence).
- **Kind:** a messenger. It appears, walks its road with you one lap, gives what it came to give, and goes.

## Where it is

- **One or two floors per run.** `wandererFloorsOf` draws one floor (weight 3) or two (weight 2) from floor 1 to the last floor, from the run's root (`fork('presence', 'wanderer')`). Never the tutorial. The choice never reads the player.
- **The room.** Its own template, `wanderer-circuit` (`WANDERER_TEMPLATE`), never drawn at random. It is 13 × 7 blocks: a two-block ring of floor round a sunken centre, a one-block dip. The ring is the rim the Wanderer walks: a closed loop of 36 cells (`circuit`) along the outer strip, past every door, from its north-west corner clockwise. Every door opens onto the loop, so no door is sealed. The room holds no projections, and nothing is placed on the loop (no chest, key, bomb, station or practice). The room is chosen before the rooms are carved: a one-cell normal room of that floor, from the floor's `wanderer` fork (`wandererRoomIn`), so no other presence takes it. Its look is the level's own floor and brick and the dip: no new block, texture or colour.
- **The floor around the loop stays open.** The inner strip and the dip are walkable, so a player can always walk round the Wanderer or step out of the room; its body never seals a door.

## The walk

- **The loop is the only ground it reads.** `walkCircuit` reads the room's `circuit` in world cells (`EnemyCtx.circuit`, mapped from the template with the room's flips, `circuitCells`). It never invents a cell. It walks to the centre of the next cell in order, one cell at a time, and turns at each cell: once it is within `WANDERER_ARRIVE` (0.25 block) of a cell's centre it takes the next one. It never leaves the cells of its loop.
- **Its pace is the player's walking pace.** `WANDERER_PACE` = `WALK` = **4.6 blocks a second**, the player's walking speed at moveSpeed 1 (`physics/jump.ts`). A player keeps up with it without sprinting or a speed boost. A lap of 36 cells takes about eight seconds. (Built at 1.4 blocks a second until issue #468: a lap then took about 26 seconds of unbroken following.)
- **It starts on the first cell** of its loop (the north-west corner) when the floor is built. It walks from its first meeting on, and it never stops while the lap is open.
- **Its body is a body.** It is solid to the player as every presence is: `pushPresences` moves the player out of its body, and the player never walks through it. The walk never blocks the player for long: it moves on, and the room is open round the loop. The body moves through the game's physics, so it never walks through a block.
- **It is silent.** A walk is a gait, not an event: no footstep, no call. The one sound is the gift's chime at the end of a lap (below), which is the existing reveal cue (`sfx3.reveal`).

## The lap

- **Following.** A player follows when they stay within `FOLLOW_REACH` (**3 blocks**, horizontally) and `FOLLOW_HEIGHT` (2 blocks up or down) of the Wanderer. `WanderLap` (`wanderer-walk.ts`) counts it, once a frame.
- **The count.** The lap starts on the cell the Wanderer walks to the first frame the player is in reach after the first meeting. Every cell it arrives at after that counts one, whether the player is in reach at that moment or only just out of it. The lap is complete when it has walked the whole loop once: 36 arrivals, the index back where the lap began. A lap can begin on any cell of the loop and wraps round the end of the loop like any other.
- **A step behind.** A player who is out of reach keeps the lap for `FOLLOW_GRACE` (**2 seconds**). A corner, a ledge or a pause shorter than that does not restart the count. Being back in reach within the grace keeps going; the cells the Wanderer walked meanwhile still count.
- **Losing it.** Out of reach for longer than the grace ends the lap and the count is lost. When the player comes back, a new lap starts on the cell the Wanderer walks to then, and needs a full lap from there.
- **The reward.** On the frame the lap completes with the player in reach, once: the Wanderer is met (its codex entry and its achievement), the gift is rolled and launched (the table below, from the run's `drops` stream), the Wanderer leaves in the same frame with a gold burst, and its thanks card shows: *Take it and walk on. I will not pass this road again.*

## What the player meets

- **The first meeting.** Within about two blocks, the Wanderer says one line in a card: *Shall we share the road?* (Spanish: *¿Compartimos el camino?*). It says nothing about a gift and asks for nothing: there is no offer, no question, no Take and no Decline, and nothing is taken from the hand. It waits while the invitation is on screen and starts its loop once the card closes; the lap starts then. Before the meeting it waits on the circuit instead of walking unseen.
- **While it walks.** No further card, and nothing is asked again: the Wanderer is not met again while its walk is open. The lap is the whole exchange.
- **A lap lost** has no notice yet: the Wanderer keeps walking, and the player follows again from where it is (see the not-built part).

## The gift (tier 1)

| Outcome | Weight | Meaning |
|---|---|---|
| A practice of quality one | 3 (75%) | The usual gift |
| One special heart, an even draw of the five kinds that predate the black heart | 1 (25%) | The rarer gift |

Both are drawn from the run's `drops` stream when the lap is completed, from `wanderer-gift`, `wanderer-practice` and `wanderer-heart` in `src/content/tables/heart-gifts.ts`. The Listener's 15/75/10 table is not changed.

## Look

A hooded traveller in a blue cloak, with a grey beard, a pack with a rolled blanket on its back and a staff taller than itself (`wanderer-light.ts`). Its copper scarf and blanket are its one accent.

- **Rest.** It leans on the staff, looks up and down the road and taps the staff on the floor every eight seconds.
- **Walk.** Its legs, its free arm and the staff follow its real speed, and its feet stay on the floor.
- **Positive intention.** It raises the staff and smiles. **Negative intention and silence.** It bows its hood, looks down and draws its hand in.
- **Farewell.** It nods with the staff raised, in the dust of the road.

## Not built yet

The walk through a wall, the line tied to the hand, the corridor, and a notice when a lap is lost are in [not-built](../../not-built/presences/WANDERER.md).
