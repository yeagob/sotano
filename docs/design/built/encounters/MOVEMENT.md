[Encounters](README.md)

# Movement

Built. How the beings of the depths move about a room. Each kind of movement is a behaviour in `src/enemies/behaviours.ts`, and every projection, creature and boss is one of them, or a combination. Walking is navigated by a flow field over the room; the rest move straight at their target or drift on their own.

## The behaviours (built)

| Behaviour | How it moves | Used for |
|---|---|---|
| Walker (`chase`) | Walks toward the target on the room's flow field, with an optional pause (hesitation) and lunge | Projections that walk, such as Doubt |
| Leaper (`leap`) | Crouches, then arcs through the air to a marked spot, leading the target | Impulse |
| Charger (`charge`) | Aims a line at the target, runs it, stops at a hard block or a wall, stuns, and can bounce back at the target | Reactivity, and the charges of several bosses |
| Ranged (`ranged`) | Keeps a distance and shoots on a cooldown | The Critic |
| Burst (`burst`) | Rushes, swells in steps, and bursts, breaking soft blocks | Panic |
| Emitter (`emitter`) | Stands and acts on a timer; may follow the target at a set distance | Many bosses on floors 6 to 9 and some projections |
| Phaser (`phase`) | Passes slowly through solid blocks toward the target | What If |
| Sleeper (`sleep`) | Waits until its body moves faster than a set speed, then takes on another behaviour | Inertia |
| Phased (`phased`) | Switches to the next behaviour when health falls past each threshold | Every boss |
| Chirp (`chirp`) | Wanders, and sings on a timer when the room is quiet | Chirper |
| Flee (`flee`) | Drifts, and turns away from the player when near | Wonder |
| Wander (`wander`) | Drifts, comes closer when far and steps back when near, at a set hover height | Most creatures |
| Volley (`volley`) | Fires on a timer, otherwise holds still | The Boundary |

Bosses also use a gait in each phase: a stalk (walks at the player), a keep (holds a distance), a hover (floats at a height), or still (does not walk). See [Fight flow](../bosses/FIGHT-FLOW.md#5-moves).

## Walkers and the flow field

A walker moves on a flow field for its room: a map of which cells lead toward the target. It steps one block up or down between two cells (two for a Yellow projection, three for a Red one: see [colour tiers](../projections/TIERS.md)), stands on terraces of up to four blocks, drops into pits of up to two, and avoids or crosses water and lava, depending on the element's rule for that kind. The field is rebuilt when the target changes cell, or when the world or the elements change.

## Allies and the player

Built (issue #327). Allies move with the player and keep out of its way. Hostile projections move as before. Code: `src/enemies/escort.ts`, applied by the dungeon's set of beings in `src/entities/enemies.ts`.

**Who is an ally here.** The projections on your side, converted by positive intentions or mended by the Mender, and the friendly creatures that love shots have grown or begun to evolve (they give way and keep their spacing, but do not follow or come through doors). Sky allies and the future drones of the practices Amistad and Maestros are not covered (owner, #327).

**The rule.** An ally keeps its behaviour (it still chases, shoots and fights its target), and gives way to you on top of it:

- **It follows you.** With nothing hostile in its room, a projection on your side walks back to you when it is more than 4 blocks away, steps back when it is closer than 2, and holds still in between. A grown creature keeps its own drift, which already comes near and backs off.
- **It keeps clear of your body.** It never walks into your box, and steps away when the gap between your box and its box is under half a block.
- **It walks round you.** On its way to a target, the cells you stand on and next to cost it eight steps more each, so it goes round you when there is room. In a passage only one block wide with you in it, it waits.
- **It leaves doorways and corridors.** Standing in a one-block doorway or corridor while you walk toward it from within 4 blocks, it walks out to the nearest wider cell, never through you.
- **It steps out of your line.** Inside 10 blocks of your aim, or 3 blocks of the path you are walking, it sidesteps across the line, keeping the part of its walk that goes along it, so it can still reach a target at the end of your shot.

- **It keeps its spacing.** Allies steer apart when their centres are closer than 1.2 blocks, so a group that follows you spreads round you instead of piling up. A little overlap is allowed (owner, export v1).
- **It comes through doors with you.** When you cross into another room of the same floor, every ally that follows you within 8 blocks of you is set down at once inside that door, in the new room: 1.5 blocks in, in rows 1.2 blocks apart, on the floor, clear of you, of each other and of the elements. An ally further off walks to the door and comes through when it gets within a block of it, or after 8 seconds at the latest; by then it comes in even if it has to overlap other allies for a moment. Grown creatures belong to their room and stay there.
- **Ten follow you at most** (owner, 2027-01-01, #1465). The first three allies you make on a floor always follow you. The other seven places go to the strongest allies of the floor: full health times the damage of the colour tier, ties to the one made first. An ally without a place stands in its room facing you, and still fights a hostile projection there. When you befriend a stronger one with the ten places taken, the weakest of the seven stays where it is. When a follower is lost, the strongest ally left behind comes to you through the last door you crossed. A lost first ally is replaced by strength too. Bosses take no place. The order is saved with the run (`joined`). Code: `src/enemies/retinue.ts`, `Enemies.gatherRetinue`.
- **It climbs, and does not fall.** Every walking ally steps up a rise of one block. A climber kind steps up two, and its route may go up and down two-block steps (see Climbers). A yellow or red ally climbs as its tier gives (two and three blocks), and takes the larger of the two. An ally on the ground never goes over a ledge deeper than the step its route uses: a knock or a shove slides it along the edge instead. Hostile projections climb as their tier gives (#338: one block for black, two for yellow, three for red); the climber kinds and the ledge guard are for allies only, so a knock can still drop a hostile.
- **It pushes, a little (to be tried).** An ally that walks into another ally passes 0.3 of that walk on to it. One that walks into you moves you 0.15 of its walk, and only while you are on the ground, the ground stays under you and no part of your box goes over an element. Both shares are one number each (`ALLY_PUSH`, `PLAYER_PUSH` in `src/enemies/escort.ts`); set to 0, pushing is off.
- **It never changes floor** (owner, 2026-11-26). Allies do not come down with you and are not carried through the toll. Once the floor's boss is overcome, by any means, or the floor is opened, the allies of that floor stand where they are and turn to face you while you stay in their room. When you leave it they still come through the door with you, and stand facing you again in the new room (owner, 2026-12-31, #1448). The floor's boss stays in its own room. This holds on every floor: on floors 6 to 9 only the boss turns hostile when you leave. With a hostile projection in its room an ally still fights it (#1443), and stands again once none is left. When you reach a new floor, every ally of the floor you left fades out in a few ember motes. Code: `Game.floorSettled`, `Game.dismissAllies`.
- **Creatures of another floor are frozen** (owner, 2027-01-01, #1481). Only the floor you are on counts, read from the height of your body, so the rock by the ceiling of the floor below is already that floor. Every creature in a room of another floor, hostile or ally, keeps its place, health and side: it does not move, fight, burn or take a hit, and gives no notice. The waves and omens of an unfinished fight wait too. All of it goes on when you return to that floor. A creature that fell to your floor stays awake. Code: `Game.awayFromPlayer`, `Enemies.suspend`.

Before the rework, beings and the player did not collide, so "pushing" meant overlapping; now an ally may shove you a little, as above, and overlapping is not in itself interference (owner, export v1).

### Climbers

Marked as data on the projection (`climber` in its definition). Proposed, for the owner to confirm:

| Kind | Why it climbs |
|---|---|
| Impulse | It already leaps before it thinks; two blocks is one more hop |
| Scarcity | It scrambles over anything to reach what it wants |
| Shortcut | It always finds the easier way, over the top |

Only an ally uses the climb. A hostile Impulse, Scarcity or Shortcut walks the one-block field as before.

### What it was before (the investigation)

Recorded with a headless room of 13 by 7 blocks, a converted Doubt as the ally, a scripted player walking at 3 blocks a second, ticks at 60 a second (`tests/allies-escort.test.ts`, which runs each case with and without the rule).

| Case | Before | With the rule |
|---|---|---|
| You walk through the spot where an idle ally stands | It stood still; your boxes overlapped for 25 ticks | Never overlapped; it settled 3.9 blocks from you |
| A grown creature (twice its size) in your way | Overlapped 35 ticks | 4 ticks |
| Its target stands behind you | It walked straight through you: 44 ticks of overlap, target reached in 335 ticks | Went round you: no overlap, reached in 393 ticks |
| It stands idle in a one-block corridor five long, you walk in | Stood its ground: 81 ticks in your way, 25 ticks of overlap | Walked out ahead of you, no overlap; 126 ticks in the corridor (it walks at 1.7 blocks a second) |
| It stands in a one-block doorway, you walk through | 80 ticks in your way, 25 of overlap | Out in 38 ticks, no overlap |
| You stand and aim at it, three blocks off | Stayed in your line for the whole 5 seconds | Out of the line in 26 ticks |
| No hostile in the room, it is 9 blocks away | Stood where it was | Came to 3.9 blocks |
| It is in a pit one block deep, you across the room | Stood in the pit | Climbed out and came, in 84 ticks |
| It is in a pit two blocks deep with sheer walls | Stood in the pit | Still trapped: a walker climbs one block at a time (see open questions) |

### The thresholds (verifiable)

Checked tick by tick at 60 ticks a second in `tests/allies-escort.test.ts`:

| Criterion | Threshold | Why this number |
|---|---|---|
| An ally's box overlaps yours | At most 12 ticks in a row (0.2 s) | A brush when you outrun an ally that cannot get away; the old behaviour overlapped 25 to 44 ticks |
| An ally stands in a one-block doorway you walk toward from within 4 blocks | At most 60 ticks (1 s) | Time to notice you and take one step out |
| The same in a corridor five blocks long | At most 150 ticks | The second above plus the time a Doubt needs to walk out of the middle (2.5 blocks at 1.7 blocks a second) |
| An ally stands in the line of your shots | At most 45 ticks (0.75 s) | Under one second of a held fire |
| An ally with a reachable target reaches it, with you standing in the way | At most 600 ticks (10 s) | An 8-block route round you takes about 6.5 s with a Doubt's pauses |
| With nothing hostile in the room, after 300 ticks (5 s) | Between 1.5 and 4.5 blocks from you | The follow band (2 to 4 blocks) with half a block of settling |
| A hostile projection's path | The same, tick for tick, with and without the rule | The owner's rule: hostiles do not change |
| An ally inside your box (more than 0.2 blocks deep, in plan) | At most 30 ticks in a row (0.5 s) | A little overlap is allowed; standing in you is not |
| A shove of yours | Never takes the ground from under your centre, never puts your box over an element, never while you are in the air | The owner's rule: never off a ledge or into an element |
| After a door crossing, an ally that was within 8 blocks | In the new room within 30 ticks (0.5 s); in the test it is the same tick | It comes with you |
| After a door crossing, an ally further off | In the new room within 8 s and one more | Time to walk to the door, then it is moved in anyway |
| A rise in the way of a following ally | One block: stepped; two blocks: stepped by a climber, never by another kind | The owner's rule: at least one, some two |
| Following allies, after 8 s | Centres at least 0.5 blocks apart (a Doubt is 0.64 wide) | Spacing with a little overlap |
| Allies following you in every room of three seeded floors (seed 0x327, 600 ticks each) | No ally ever lands more than its step below where it stood | They do not fall easily |
| A knock toward a sheer ledge | An ally stays on top; a hostile knocked the same way falls | The guard is for allies only |
| On a settled floor, with nothing hostile in the room | An ally keeps its place (under 0.05 blocks in 5 s) and faces you | The owner's floor rule |
| Reaching a new floor | No ally of another floor is left | The owner's floor rule |

### Decided (owner, #327)

1. In scope: converted projections, mended allies and grown allies. Out: sky allies and the future drones.
2. Interference is all of: blocking your path, pushing (overlapping) your body, standing in a corridor or one-block doorway you move through, and standing in the line of your own shots.
3. With no hostile in the room, allies follow you at a set distance and keep out of your way.
4. Hostile projections are not changed; their navigation tests stay green.
5. No seed or room was reported where an ally collides with you; the investigation above stands in for it.
6. Export v1 (2026-11-25): a little overlap is allowed; interference is blocking your path, standing in doors and pushing you off, not overlap itself. Better following across rooms (built: through doors), a climb of one block for every ally and two for some kinds (built: Climbers), not falling easily (built), spacing between allies (built), pushing to be tried (built behind two numbers).
7. Allies never change floor (2026-11-26): built as above.

## Passing through blocks

A being can be a ghost, which passes through solid blocks slowly and ignores walls for its own path. The Phaser (What If) uses this. A ghost is not a voxel tunnel: it does not carve its path.

## Behaviours defined in a projection's own file

Some projections carry a behaviour of their own, written in their file rather than in the shared list:

| Behaviour | What it does | Used by |
|---|---|---|
| Loop | Walks a fixed route of four points around the room's centre, and turns to attack the player when crossed | Autopilot; Rumination, which walks the same route on the floor (the design's tunnel through rock is not built) |
| Surge | Walks like a walker and sends a wave across the room | Undertow |
| Under | Stays still, and erupts when the player comes within three blocks | Sulk |
| Shut | Hides in a block, peeks to throw, and hides again | Avoidance |

## Floating

A being that floats keeps a set height above the floor it rose from. Creatures and bosses use this: the Downpour's three heights are a boss phase, and the Drifter floats two blocks up.

## Not built

- Swimmers: a being that lives only in liquid and surfaces to attack. The Undertow is designed as a swimmer; in the build it walks.
- Mounted: fixed to a wall, ceiling or block. No such behaviour exists in the build.
- The voxel burrower: a being that moves through rock along a fixed loop. Rumination walks a loop on the floor instead, and the ghost stands in for the rock path.
- The patrol behaviour exists in the code and nothing uses it. The loop of Autopilot does the same job inside its own file.

See [not-built encounters: movement](../../not-built/encounters/movement/README.md).

## Open questions

- **Walk through the room.** Walkers follow the flow field, which knows no doors. Check that a walker never waits forever at a door it cannot pass.
- **Ghosts.** A ghost ignores walls on its way. Is that the right rule for the burrower's loop, or does the design's rock path matter?
- **Patrol.** The patrol behaviour is unused. Keep it for the burrower loop, or remove it?
- ~~**Allies between rooms.**~~ Decided (export v1) and built: they come through doors with you, inside one floor.
- ~~**Deep pits.**~~ Decided and built for allies: a climber ally climbs out of a pit two deep; any other walker, ally or hostile, still cannot.
- **Which kinds climb two blocks.** Impulse, Scarcity and Shortcut are proposed (Climbers); the owner may change the list.
- **The distances in play.** Follow 2 to 4 blocks, spacing 1.2, teleport radius 8, walk to the door 8 s, set down 1.5 blocks inside. Chosen by tests, not yet tried in the browser.
- **Pushing.** Whether allies keep pushing each other (0.3) and you (0.15) after the owner tries it.
- **Who comes through.** Grown creatures stay in their room; mended and converted projections come. Is that right? (Open question 1 of #327.)
- **A seed where an ally got in your way** (open question 3 of #327) is still welcome.
- **Two doors in a row.** The door the allies come through is kept in one slot: an ally still walking to the first door when you cross a second one is set down inside the newest door. A known skip, not a bug; to be revisited only if it shows in play.
