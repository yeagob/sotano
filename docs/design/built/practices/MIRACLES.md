# Miracles

Up: [all practices](README.md) · [built design](../../README.md)

A miracle is an effect that is impossible in normal play, rare, and clearly timed. Each miracle has its own issue under the umbrella #121. A miracle is a practice like any other: it is found in the rooms, carries a path and tags, and is listed in the [index](README.md).

## Rules for every miracle (#121)

1. It always gives the player a positive outcome, especially in special cases (the design rule of the practices issue, #110).
2. It has a clear timer or cost, shown on the HUD.
3. It can never trap the player, for example inside a block.
4. Its controls work on keyboard and mouse, gamepad and touch (sotano-controls).
5. Its text is translated into English and Spanish (sotano-i18n).

## The miracles

Both are practices of the Miracles path (`milagros`, the path the owner opened for Dr. Launcher), so the path now holds three practices; its state of being is the owner's to name.

| Miracle | Issue | Quality | Found in | Status |
|---|---|---|---|---|
| [Lucid Dream](#lucid-dream) | #122 | 4 | Roots gift after the first Sun ending | built |
| [Kairos](#kairos) | #123 | 4 | vault rooms, boss rewards | built |

## Lucid Dream

`luciddream` · Miracles path (`milagros`) · tags `milagros`, `miracle`, `movement` · quality 4 · pool unlock · inspired by *Lucid dreaming* (Frederik van Eeden, 1913).

In a lucid dream you know the walls are made of you.

**Obtaining it (#881).** After the first authentic Sun ending, by either route, a fresh run on the current generation has a single Lucid Dream pickup in the Roots' starting hall. Previous legitimate Sun achievements qualify. It is not in random practice pools; older seeded runs retain their originally generated practice placements, and Continue keeps the held or unclaimed state without adding another. Rebirth carrying Lucid Dream does not lay a duplicate.

**Effect (as the player reads it):** "Picking up a bomb, key or heart lets you fly for 5 seconds: no gravity, and you pass through every block, bedrock included (more pickups add time, up to 10). Doors stay solid. You always come out in free space."

### What starts it

- A pickup that is actually collected: a bomb, a key, or a heart of any kind (red, blue, stone, berserker, blood and the others). A refused pickup (a full red heart, no room for a heart layer) starts nothing.
- Each collected pickup during a phase adds 5 s. The time left is capped at 10 s.
- No other action starts a phase.
- The item's hook runs after every hook that can cancel the pickup (priority 200), so a cancelled pickup grants nothing.

### What the phase does

- While the phase lasts the body flies. It has no gravity and no fall. It moves in a straight line along the way the player steers: forward and back and sideways as on the ground, and the look's pitch decides whether forward flight goes up or down. Jump lifts the body and crouch lowers it. These are the jump and crouch controls on every device; Lucid Dream adds a meaning to them and no new action.
- The body passes every block of the world: blocks with finite hp, and blocks with infinite hp (bedrock, heartwood, the sun seal). Doors stay solid. The space outside the world is solid, so the body never leaves the world.
- The pickups are not phased. A pickup (a chest's contents, a thrown part) falls on and rests on the world's own blocks while the body passes through them; a chest opened in a phase drops what it kept onto the floor, as it does at any other time (issue #871).
- The phase is not invulnerability. Enemies, projectiles and other damage hit the body as usual.
- No suffocation or crush damage while phased. Contact wear on blocks (the `crush` stat) pauses while phased, because the body is inside the blocks it passes.
- A soft screen tint (a wash of `path.mind.glow` at the edges) is shown while the phase runs.

### How the phase ends

- When the time runs out, the body falls under normal gravity from wherever it is. The game has no fall damage: a landing makes its sound only.
- A body left inside a block moves to the nearest free standing cell of the world, searched outward from its feet up to 48 cells. A standing spot with solid ground below is preferred. If no free cell lies within that radius, the body is moved the way any teleport moves it.
- The sky does not carry a phase: its statuses are cleared there, as before.

### Feedback

- HUD: a status pill under the counters, the practice's icon and the seconds left (rounded up). In the last second (1 s) the pill is outlined. Type: the persistent status type of sotano-popups (`#phase`).
- Sound: a soft rising swell when a phase starts; one soft tick when the last second begins. The end of a phase has no sound (decided silence).

### Generic core

- `ItemApi.grantStatus(id, seconds, { add?, cap? })` starts or extends a player status timer. A status is counted down in the game's simulation and cleared with a run. The phase is the status `phase`: the game reads it as the flight and as the HUD's state (`Game.phasing`); it keeps no other phase state.
- The flight is the player's flight steering, switched on for the phase (`PlayerUpdateOptions.phased`).
- The game reads the status through `Game.phaseLeft` (the sandbox report prints `phase n s` while it runs).

### Numbers

| Number | Value |
|---|---|
| Phase length per pickup | 5 s |
| Cap on the time left | 10 s |
| Warning | the last 1 s |
| Flight speed | 9 blocks per second |
| Rescue radius from the feet | 48 cells |
| Body for the rescue | half width 0.3, height 1.8 |

### Decisions taken for the owner (open for review)

The issue left these open; the defaults below are built. The owner can change any of them.

1. **Duration and cap.** 5 s per pickup, capped at 10 s (two pickups). A pickup during a phase adds to it; it does not restart it.
2. **Flight.** The body has no gravity while it flies. Its direction follows the look, as the flight of the test bench does. Jump goes up, crouch goes down.
3. **No box.** The body is not kept in the box of a room. The space outside the world is the only edge: the body never leaves the world.
4. **Blocks pass.** Every block passes, bedrock included, and the body is rescued out of any block it ends in.
5. **Doors stay solid** while phased, as before.
6. **The rescue** takes the nearest free standing cell, within 48 cells, not only a cell of a room.
7. **Crush pauses while phased.** A phased body is inside blocks; wearing blocks down by pressing would be a surprise.
8. **Lowest-cost feedback.** A pill and a tint, one sound at the start and one tick in the last second. No toast, no sound at the end.

### Tests and sandbox

- `tests/lucid-dream.test.ts`: the item's validity and translations; the pickup hook (bomb, key, heart start 5 s; a refused pickup does nothing; the cap of 10 s is in the item's arguments); the rescue from 400 seeded random positions inside blocks (the result is a free cell of the world); the rescue picks the nearest free spot (a brute-force check); a body deep in rock is taken to the air within the radius.
- `tests/lucid-dream-flight.test.ts`: the flight has no gravity, rises with jump, sinks with crouch and moves in a straight line along the look; without the phase the walk and its gravity are as before; a phase that ends in the air falls from rest.
- `tests/lucid-dream-chest.test.ts`: in a whole Game, a chest opened in a phase drops its contents, which stay in the air two seconds into the phase and rest on the floor after it ends (a plain chest is the control).
- `tests/lucid-dream-game.test.ts`: in the game's own methods: the solid test of a phased body (blocks and bedrock pass; doors and the space outside the world are solid); a phase starts with 5 s, caps at 10 s and ends when its timer runs out; a body left in a block is moved out, and a free body stays where it is.
- Scenarios in `src/sandbox/scenarios/`: `luciddream-phase` (the body flies east through a column of crates and comes out in free space), `luciddream-bedrock` (the body flies into bedrock and is moved out when the phase ends), `luciddream-stack` (four pickups: the time is capped at 10 s), `luciddream-fall` (a body that rises during the flight falls to the floor without losing health, and a hit during the flight still hurts).

## Kairos

Status: built. Kairos is the right moment, the time that is not counted on the clock. Its practice (Miracles path, `milagros`; quality 4, pools: vault 1, boss 0.5) stops time for a moment when you choose. It is triggered by the `miracle` action (keyboard V, pad D-pad Up, a touch button that appears only while the practice is held).

- **Charge.** Three pips. Starts full on pickup. One pip fills per cleared room (`roomClear`); a boss room fills it at once (`bossOvercome`). The charge is kept in the practice's scratch memory: it survives inventory rebuilds and is not saved with the run. It is shown as three pips on the HUD (a persistent status beside the polarity mark) and as a ring on the touch button.
- **Trigger.** The `miracle` action with the charge full. A press with the charge short says how much is charged (a toast from the practice's messages) and does nothing else.
- **The stop.** Time stops for everything: the player cannot move, the projections, their projectiles, the intentions in flight, the elements (fire, water, lava), the doors, the timers and the potions' clocks do not advance. The player's look still turns. The screen is desaturated and a slow heartbeat sounds. Pausing the game during a stop keeps it; a death, a room change or a screen opened ends it without firing, and the charge stays.
- **Marks.** While stopped, the cast press (mouse, keyboard or touch) marks the point under the crosshair: the projection the ray meets first (the mark sticks to it), else the block (up to 40 blocks), else the far end of the ray. Up to five marks; a sixth is refused with a toast. Each mark is a numbered ring on the world and the HUD reads `marks n/5`.
- **Release.** The `miracle` action again, or six seconds of running game (a pause does not spend them). Five intentions fire at the same moment from the eye, one for each mark, dealt round robin when there are fewer marks (two marks: 1, 2, 1, 2, 1). With no marks all five go to the crosshair point. Each intention is built through the normal `fire` event (the items apply), with pierce +1; an intention marked on a projection homes toward projections (`homingTarget: 'projection'`, homing at least 6 per second). The charge then empties.
- **Walk Slowly.** The half-speed world of [Walk Slowly](body/WALK-SLOWLY.md) never touches the stop: the stop is decided first, and its six seconds are counted in real time, crouched or not (`src/game/time-scale.ts`).
- **Code.** The rules without a renderer are in `src/game/kairos.ts`; the stop is one branch at the top of `Game.simulate`, and the frame cancels it on any screen that is not the game. The practice is `src/content/items/kairos.ts`.

Effect (as shown in the game): "Clear 3 rooms to charge (starts charged). Press it to stop time; mark up to five places; release to fire five intentions at once, one at each mark, piercing."

### Open for the owner

- The stop counts six seconds of running game, not wall-clock time, so a pause does not spend it. The brief said real time; this keeps a pause from firing the marks behind the menu.
- A stop is cancelled, not fired, when the player dies or a room changes. The charge is kept, so the practice is never lost to a bad moment.
- The touch icon is a placeholder drawn for the build; the art gate (sotano-art) has not passed it yet.
- The homing strength of a projection mark (6 per second) is a first value to play with.
