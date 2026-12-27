[The deep desert](README.md) · [Levels (built)](../README.md)

# The great worm

Status: built (issue #354). Code: `src/entities/sand-worm.ts` (its rules), `src/entities/worm-ride.ts` (the back as a floor that moves), `src/render/worm-view.ts` (its look), `Game.wormBefore`, `Game.wormAfter`, `Game.wormIntention` (`src/game/game.ts`). Tests: `tests/sand-worm.test.ts`, `tests/worm-ride.test.ts`.

A worm as wide as a house lives under the sand of the deep desert ([README](README.md)). No intention hurts it. It can be calmed, and it can be killed only by three explosions in its mouth. The player reads the sand, dodges the cobra that rises first (and, later, the cobra or a leap), climbs onto its back as it swims, walks it plate by plate to the head, and calms it with good intentions. A calm worm can be steered. Stepping off it gives Prescience and the achievement *Rider of the Sands*; killing it leaves its corpse lying in the sand and lays the practice *Cut Ties with Toxic Relationships*, the knife of its tooth, on a pedestal by its mouth, with the achievement *Bane of the Deep*. Each reward is unique per run.

It is not a projection: it is no pattern of the mind and has no colour tier. It is the desert's own life, like the creatures of the depths, and as they do it answers only positive intentions.

## How the player meets it

0. **It comes to you.** The worm can rise anywhere at least **150 blocks inside the actual desert biome**, including its warped lateral edges, rather than only in the deep basin (#895). Its first call has a seeded **120 to 180 seconds** of vibration budget; later wild ambushes keep a 30-second budget. Standing still costs no time. Actual walking spends the budget **1.5×** as fast at 4.6 blocks/s, less when slower and up to **2×** at the fastest sustained desert stride (capped movement, sprint and Journey). One real impact spends about **10 seconds** for a normal jump and **up to 30 seconds** for a fast fall; triple-jump presses do not count separately. Leaving the call area resets the buildup. On valid ground the worm rises near the player with a loud tremor and the seeded crack line.
1. **The sand cracks.** As the tremor rolls, the sand begins to crack: twelve dust puffs rise **one after another**, two blocks apart, in a straight line. The warning does not remove a voxel in new-generation worlds or outside the deep basin (legacy runs still break those top cells inside it). The line runs **toward the point where the worm will rise**, and that point lies 24 blocks from the player, so the line points across the sand at the player. A rumble comes with the first crack; the fight shows no toast. The player has 4.5 seconds to read the line and choose where to stand.
2. **The opening: the cobra first, then the cobra or the leap.** The owner's rule (#648): the **first** surfacing of a run always opens with the cobra crush. Every **later** surfacing opens with one of two attacks, chosen by the worm's attack decision from its seeded stream (the same seed, the same choices): the cobra or the leap, half and half. The head bursts out of the sand at the end of the line with a boom, a shake and a spray of sand.
   - **The cobra.** The head **rises like a cobra** (1.6 s) from under the sand to 22 blocks over it, short of the player; the body follows it up out of the same hole. Then it aims, locks and crushes (pattern C below). The body stays arched out of the hole for some seconds after it, until its swim draws it level.
   - **The leap.** The head leaps **toward the player** along the line, arching up to 18 blocks over its path, and comes down 44 blocks ahead (2.6 s). The body follows the head out of the same hole. A body in the head's way is struck once (one heart) and thrown aside (12 across, 7 up). A body **behind** the leap point, on the cracked line, is safe: that is where the rider waits.
3. **It swims, and bites (pattern B).** After the opening the worm swims through the sand with its back three blocks over it, wandering within the desert in gentle arches that rise above and dip below the sand, in **bite mode** for a **bite window** of **25 to 45 seconds** (counted from when it swims, after the opening), drawn for each surfacing from the worm's seeded stream (the same seed, the same windows; each surfacing its own). This is the player's time to climb its back and reach its head. When the window closes, it sinks, rider or not (a tame worm never sinks this way).
4. **It sinks and tunnels (pattern A, the burrow ambush).** It dives into the sand, breaking a track as it goes (the sand falls into the holes and settles lower), and once its whole body is under (#1283; a tail that dipped early used to end the dive with the rest still in sight) stops breaking blocks and is gone: not drawn, not in the world. After the next 30 seconds of vibration budget it rises again near the player, with the same tremor and crack telegraph, and opens with the cobra or the leap.

## Its three patterns (owner, after PR #412)

**A, the burrow ambush.** Sinks, tunnels (a broken track), vanishes; rises again near the player after the 30 s vibration budget, with the tremor and the crack line pointing at where it rises; the first time a run it rises as a cobra and crushes (C); later, the cobra or the leap (the leap's strike is unchanged: one heart and a push of 12 across and 7 up, once a leap); then it swims (B).

**B, the bite.** In the bite window the jaws work: they open wide and **snap shut** on a rhythm, one bite every **1.5 s** at the window's start, quickening to one every **1.0 s** by its end. The upper lip and its teeth come down and the lower lip and its teeth come up until they meet. The **snap is the only moment the mouth hurts**: a player inside the opening (the mouth the teeth guard) when it snaps takes **one full heart** and is flung up and diagonally out toward the nearer flank (#898), about 4–5 blocks in open space. A wall stays solid; the worm stops pushing and cannot re-bite or re-capture the player until they've had a continuous clear interval. Sustained pinning by a plate gives the same escape without costing health. Walking, jumping and Irimi keep their ordinary controls. Falling sand is deferred where it would seal the player's body during that encounter. The player is never swallowed. The bite never hurts the worm (only explosions in its mouth count).

**C, the cobra crush.** The opening of the first surfacing of a run, and of about half the later ones, and only then (owner, #648; it used to come twelve seconds into the swim): the head **rears** out of the sand (1.6 s) like a cobra, rising **22 blocks** over the sand, and **tracks the player** (0.9 s): a **marker** lies on the sand under the target, a yellow ring (`attack.warn.base`, the warning colour) with a dark border (`ink.void`) so it reads on the pale sand and under colour-blindness, **12 blocks across**, pulsing slowly. Then it **locks** (a dot appears at its centre) and the head **strikes**: slow at first, fast at the end, landing **1.4 s** later. The corrected rule (owner): it is not easy to dodge. Standing still, or drifting, it lands on you; only **leaving the 6-block zone at a walk as soon as it locks** gets you out in time (6 / 4.6 = 1.3 s). It takes **three hearts** when it lands and is never lethal (it always leaves the last point of health), throws sand and cuts only what the moving mouth crosses; legacy runs retain the small fixed crater. Then it lowers its head and swims on.

All three are read without text: the tremor, the cracks, the jaws, the ring. No new control: the player only moves, as ever.

**When a roaming plate sweeps you (#687).** You can walk sideways while a hostile worm pushes you. Moving toward a flank as you jump gives the ordinary ground jump a short sideways shove; if you jump straight away from the face, it favours the nearer edge. A jump with no direction, or straight into the plate, gains no shove. This jump helper does not lift you higher or add an air jump; a sustained blocked shove or snapping bite uses the separate escape above. The push slides along the ground without putting you through it; a rock wall is still a wall. It does not change riding, steering or the old generation-50/51 encounter.

## Its body

- **Size.** Sixteen blocks across (owner: 15 to 20), twelve segments nine blocks long: 108 blocks from mouth to tail.
- **A drawn body that burrows.** The worm is a drawn model, not blocks, so the mesher never draws it. But it transforms the desert (owner, review of PR #412): at intervals of half a block, its head breaks a slice of sand across its whole width, up to six cells under the surface at the centre, tapering to the edge of its belly, and the sand on top falls into the hole and settles lower, as Minecraft sand does; any sand standing inside its body above the surface is broken too, so no segment ever stands in a block. The head cuts terrain in its path as it breaches, cruises, strikes or dives, independent of hardness; material above the sand is only cut inside the mouth rim, apart from clearance over the tamed saddle. Nearby cuts give a brief crack and grind with fragments of the eaten material. The falling sand's smaller dust and thud signal the final supported landing, not every step of its fall. While piloting, the centre of its path includes headroom above the saddle so a rider cannot strike the still-solid lintel. Lure its crush against the diamond castle (stand by the gate wall), or steer a tame worm through the wall; its cut leaves reward chests and their narrow, climbable pedestal steps intact, not other walls of the same material. Its path leaves a sunken track, and the basin's surface changes as it wanders. Nothing is picked up. The breaks go through the falling sand's queue, so a step processes up to 48 successful removals or one-cell moves (a move uses two writes) (phones stay fast). It burrows only in the deep desert, where the bedrock lies 100 blocks down: there is nothing to fall into but sand.
- **Its look.** Each segment is a plate of the pale stone of the desert (`limestone.*`: a lighter top, darker flanks and belly), a block shorter than the spacing, and a dark joint (`mat.ashlar.dark`) fills the block between two plates, set in from them on every side: no two faces of the worm share a plane, so nothing flickers (the clipping of the first clip, owner review). While positive intentions calm it, its joints and its head's top take the calm's colour, from cold to gold (below); a tame worm's joints are the player's gold.
- **The head** is a dark copper (`darkcopper.hi` `#37251A` top, `darkcopper.base` `#2C1D14` flanks, `darkcopper.dark` `#21160F` belly; owner, #648: dark enough that each swallowed blast's red reads), apart from the body's stone by hue and value (ΔE ≥ 20 face for face) and clear of the gold of the light and the red of life. **Its whole front is a great square mouth**: a copper lip 1.4 blocks wide framing a dark opening (`ink.void`) set back half a block, and 32 sharp teeth (`bone.paper`, four-sided points), eight on each side of the opening, pointing in toward its centre and leaning out of the face, so they show from the front and from the rider's place on the head. The mouth the explosives enter is unchanged (the front of the head, 1.5 blocks either side of the face, inside a rim of 1).

## Riding it

- **Climbing on.** The back is a platform the whole width of the body. A body that lands on it, or walks on to it where it meets the sand, is attached to the plate under it (#1283): it keeps its place in that plate's own frame, and each frame the plate's whole movement (forward, up, down and its turn) is applied to it before its own walking. The view is never turned by the worm. A fast fall is caught between two frames, so a landing holds at 20 frames a second as at 60, also just after a bite or a shove threw the player up.
- **Plate to plate.** The plates rise and fall in a slow wave that runs along the back (1.5 blocks each way). Walking carries the rider over the joint to the next plate (#1283, replacing the timed jumps): the last blocks of the lower plate lift the feet to the height of the higher one, and stepping down eases them onto the lower one. Only a neighbour more than 5 blocks higher, in the arc of the cobra, is still a wall. No other plate pushes or holds a rider.
- **Jumping on its back.** A body that jumps from a plate keeps its place over it in the air, turn included, and adds the plate's rise to the jump, so it comes down on the worm. Out over a flank or an end it keeps the speed it left with and falls to the sand.
- **A steady back.** While somebody rides it, a swimming worm holds its arches to a fifth of their height (eased over 1.2 s), so its back stays over the sand instead of going under it with the rider. Where a dune is higher than the plate, the rider goes over the sand, a block at a time, and is not put inside it.
- **The head.** The front segment is the head. Standing on it, the rider can calm the worm.
- **Falling off.** A rider who walks or jumps off the side of an untamed worm lands on the sand, with no harm, and can climb on again while it swims. When it dives, the plate lets go as it reaches the level of the sand and does not take the rider again on that dive. A solid wall holds the rider back while the worm goes on underneath.

## Calming it

- **Calm, gathered by force (owner, #648).** Taming is a measure of calm, not a count of hits. It starts at nothing and grows with each positive intention that hits the head, fired by a rider standing on the head, by that intention's **force** (today its damage value; the owner will rename damage to force). A strong intention calms more than a weak one. At a fixed **2000** (the owner's range is 1000 to 4000; never random), the worm is tame. Each counted hit gives a gold spark and a soft chime.
- **Remember Breathing counts, from above (owner, #648).** The beam of Remember Breathing reaches the worm. Each of its ticks calms it by its force, but only where the breath meets the **head from above**: it leaves the rider's mouth above the head's top and goes down into it. A breath that meets the head from the side or from below, or meets any other segment, is spent on the body and does nothing. The rider must stand on the head, as for any intention.
- **No reset, no recovery.** The calm never drains: what it has taken is kept through falls, dives and new surfacings, and in the run save (`warmth`, RUN-SAVE §6.2). Only a slain worm's replacement is a new worm with no calm.
- **The calm shows on the worm itself (owner, #648: no bar).** The joints between its plates, and the top of its head under the rider's feet (where the rider looks while casting down), take the calm's colour, a straight blend from `cold.body` (no calm, the cold of a projection's bar) to `light.gold` (tame, the gold of alliance), by the calm over 2000 (DECISIONS §15.5). They show it only while a positive intention has just hit the head from above: for 4 s after each counted hit, then they go back to their own colours (the dark joints, the copper head), even if the rider stays on the head. An intention counts only from a rider standing on the head, so it is always cast from above the head's top; its contact carries no direction, so a curving shot that enters the head's flank still counts. The beam, which has a path, is checked for coming down into the head. No number is written.
- **Everything else does nothing.** A negative intention anywhere on the worm does nothing at all, and the fight shows no toast for it, only the denied sound. A positive intention on any other segment, or from anywhere but the head, is spent on the body and does nothing. The worm has no health bar: intentions never kill it.
- **Tamed: a clear message.** When the bar fills, a presence card (the kicker *Tamed*, the name *The great worm*) says that it is calm and obeys the rider now, and how: move steers it, a press of jump lifts its head, jump held steps off. A gold flash, a chime and a burst of light over the head come with it. The joints between its plates stay gold for good (the head's top turns gold at that moment, then goes back to its copper), and while the rider steers from the head the boss slot at the top of the screen reads *Worm · it obeys you* (text only, no bar): it is under control.

## Killing it

The owner's corrections (2026-11-28): the worm can be killed, but only by explosions in its mouth, and it takes **at least three**. One bomb or one missile does not kill it. The mouth is the front of the head, a block and a half behind and in front of its front face, inside its rim.

- **What counts.** Any explosion whose centre is in the mouth counts once, whatever it is: a bomb, a missile (Dr. Launcher) or an explosive crate (owner, 2026-11-29: "da igual"). The count is kept for the whole run (across its dives). The **third** kills it. Explosions that miss the mouth do not count.
- **A lit bomb it swallows.** A lit bomb (placed, thrown or kicked) that reaches its mouth is swallowed and counted before it goes off. A blast that goes off in the mouth (the bomb's own fuse, a chain, a missile, a crate) is counted by its blast.
- **Out of the sand.** The worm counts explosions only while it is out of the sand (leaping, rising, rearing, striking, recovering, cruising, diving). A blast in the mouth while it is hidden or telegraphing goes into the sand and counts for nothing.
- **A missile in the air.** A missile that enters the mouth counts there, and it is spent: it does not blow up again on the worm.
- **Nothing else.** An explosive anywhere else on the body does nothing to it; negative intentions still do nothing to the body.
- **Before the third.** A muffled blast, smoke from the mouth and a shake. The fight shows no toast.
- **The blast count, its own display (owner, #648).** Once a wild worm has swallowed a blast, the boss slot at the top of the screen reads *Worm · blasts swallowed 1/3* (text only) while it is out of the sand. It is a count of its own, separate from the calm and its colour: blasts never take calm away, and a worm that has swallowed one or two can still be tamed (a tame worm's mouth no longer counts).
- **The head reddens (owner, #648).** Each swallowed blast adds 100 to the red channel (0 to 255) of the whole copper head, top, flanks and belly, clamped at 255, green and blue kept: the first two blasts redden it (top `#9B251A` then `#FF251A`, flanks `#901D14` then `#F41D14`, belly `#85160F` then `#E9160F`), the third kills it. Separate from the calm colour, which it is added over on the head's top.
- **Its death.** A muffled blast inside it, smoke and fire bursting from the mouth and a shake. The fight shows no toast. A rider is dropped, and there is no dismount.
- **Its corpse.** The huge body does not vanish: it lies in the sand where it died until a replacement approaches, each segment settled at its swimming height with no wave (its back two blocks over the sand). It does not move, strike or rise again. It is still solid: it can be stood on, and intentions and blasts are spent on it with no effect.
- **What the kill gives.** The practice **Cut Ties with Toxic Relationships** (`occamsrazor`), the knife of the worm's tooth, rises on a pedestal on the sand three blocks in front of the dead head's mouth, with a light and a chime; it is taken by touch, as every pedestal practice is. And the achievement **Bane of the Deep** (*Azote de lo profundo*, `desert.worm.slain`; provisional name). The kill does not give Prescience: that is the dismount's (owner, 2026-11-28). The knife is laid once per run, and not at all for a player who already holds it; the achievement comes either way. The practice keeps its effect; it left the boss pools and is now the worm's alone (owner, 2026-11-28; its pool is `secret`, so seeds moved); its icon changed: a knife made from one of the worm's teeth. The water of life of the issue comment is not built: it waits for the owner's definition.
- **Each reward is unique per run.** A worm that gave its dismount no longer counts explosions in its mouth, so it cannot also be slain; a slain worm gives no dismount. Each way has its own achievement.

## Steering it

When it is tamed, the presence card above announces that it obeys, and a toast that the player is steering it. Boarding a wild back is announced separately. The boss slot reads *Worm · it obeys you* while the rider steers (#648). Seated on its head, the rider no longer walks: **move steers** the worm in the direction pressed, relative to the view. A tame worm answers quickly (owner): it turns at 1.5 radians a second, so it reverses its course at full speed in about two seconds and goes anywhere in the desert at full speed (8 blocks a second). A wild worm keeps its slow, heavy turn (0.12 radians a second, 6 blocks a second).

**The rise (owner, #648).** Seated on a tame head, each press of **jump** lifts the head **3 blocks** over its swimming height, up to **9** at most however often it is pressed; it holds a moment (0.35 s), then falls back at 4 blocks a second. The body follows the head as a small wave down its back. Each press has its sound: a grain of sand breaking loose, a low swell that rises a fifth higher at each step, and the sand pouring off the back (`sfx3.wormRise`), with a puff of sand at the head. The press no longer jumps the rider's body, so it never throws the rider off.

**Only inside the desert: its edge is an invisible wall** (owner). The limit is the desert's edge, 150 blocks from the basin's centre: the head is never steered farther than 142 blocks (the edge less the worm's half width), so the whole body stays on the deep sand. Steered outward, a tame worm runs up to the wall at full speed and slides along it; in the last 6 blocks (30 when wild) a heading loses its outward part and leans inward. The fight shows no toast for it, not even when the worm will not leave the deep sand.

## The dismount

- **Stepping off (owner, #648).** Two ways, both work: **hold jump** (0.6 s; a press is the rise, so the head rises a step first), or **crouch** (C, R3, or the body button on touch, which shows while seated on a tame head even without a crouch practice). The rider is set down on the sand beside its head, as from a mount, standing: the crouch spent on stepping off does not leave the body crouched. Walking or falling off a tame worm onto the ground counts the same.
- **What it gives.** On the dismount, never before: the practice **Prescience** (with its card) and the achievement **Rider of the Sands** (owner: the grant happens on the dismount, not on the taming). Both are provisional names.
- **Then it leaves.** The worm dives and does not rise again this run.

## Controls

Riding adds no button: it gives new meanings to existing actions, as a Minecraft mount does ([input](../../../../architecture/input/README.md)).

| Verb | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Climb on, walk the back | land on it; WASD | left stick | stick |
| Jump to the next plate | Space | A | jump button |
| Calm it (from the head) | left click, with good intentions (switch with the polarity control) | RT | cast button |
| Steer (tame, seated on the head) | WASD, the mouse turns the view | left stick, right stick | stick, look pad |
| Lift its head (tame, seated) | press Space | press A | tap the jump button |
| Step off (dismount) | hold Space (0.6 s), or C (crouch) | hold A, or R3 (crouch) | hold the jump button, or the body button (crouch) |

## Numbers

| Thing | Value |
|---|---|
| Body | 16 blocks across, 12 segments of 9: 108 blocks |
| Cracks | 12 blocks, 2 apart, over 85% of 4.5 s; the rising point 24 blocks from the player |
| Opening | the first surfacing of a run: the cobra; each later one: the cobra or the leap, a seeded draw, half and half |
| Leap | 2.6 s, 44 blocks forward, 18 blocks of arch |
| Strike | one heart, once per leap, only to a body not riding it; push 12 across, 7 up |
| Back | 3 blocks over the sand; plates rise and fall 1.5 blocks |
| Speed | 6 blocks a second wild, 8 tame; turns at 0.12 radians a second wild, 1.5 tame |
| Calm | 2000 (fixed; owner: 1000 to 4000), gathered by the force of positive intentions on the head, from the head; Remember Breathing only from above the head; never drained; shown as the joints' colour, cold to gold, 4 s after each counted hit |
| Steering limit | the desert's edge (150 blocks from the centre) is a wall: the head within 142, the body within 150 |
| Appearance | 150 blocks inside the biome; seeded 120–180 s first, then 30 s, accelerated by footsteps and impacts; a loud tremor first |
| Bite window | 25 to 45 s a surfacing, seeded, counted from the swim; then it sinks |
| Bite | one heart on each snap, one snap every 1.5 s slowing to 1.0 s by the window's end; push 9 across, 5 up |
| Cobra crush | the opening of the first surfacing and of about half the later ones, once; rise out of the sand 1.6 s, aim 0.9 s (the marker tracks), strike 1.4 s (locked); 12 blocks across; three hearts, never lethal |
| Death | the third explosion in the mouth, of any kind (bomb, missile, explosive crate), counted across the run while it is out of the sand; the count shows in the boss slot from the first |
| Rise (tame, seated) | each press of jump: +3 blocks, at most 9; holds 0.35 s, falls 4 blocks a second; jump held 0.6 s, or crouch, steps off |
| Corpse | stays until a replacement approaches; its back 2 blocks over the sand |
| The knife's pedestal | 3 blocks in front of the dead head's face, on the sand |

## Open for the owner

1. The names: *Prescience* (the owner's proposal, *Presciencia*) and the achievement *Rider of the Sands* (*Jinete de las arenas*) are provisional.
2. The water of life of the issue comment waits for the owner's definition. The knife is the worm's alone (owner, 2026-11-28).
3. Whether a tame worm should stay in later runs, or follow the player.
4. The look: the worm is drawn from boxes of the desert's stone, without a texture of its own; the art pass is still to come.

## Diamond refuge and return (#737)

A grounded foot on diamond silences attacks but does not interrupt the worm’s already committed route or a mounted ride. After that pass it dives, and it cannot begin another ambush until the player steps onto sand. Jumping, crossing stone and waiting inside the keep do not release the refuge. Its body has no passable seams and its mouth cuts extra headroom above the rider’s lane.

After a kill, a new wild worm approaches after 120–180 seconds of actual walking on eligible desert sand. Standing still, riding the corpse, walking on another material or leaving the game does not count. The knife pedestal is unique. After a tame dismount there is no replacement or new attack; occasional soft sand ripples circle the player's feet.

Taming counts 2000 points of positive force (#648; 1000 before it), not a fixed number of shots. Each valid hit is consumed once and contributes its flight-adjusted intention damage. Existing tame saves remain tame; legacy partial hit counts retain their raw numerical value as power without scaling or granting a free tame. New saves mark `warmthVersion: 1`.
