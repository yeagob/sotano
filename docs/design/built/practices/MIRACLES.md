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
| [Lucid Dream](#lucid-dream) | #122 | 3 | Guaranteed reward for befriending the Threshold Guardian | built |
| [Kairos](#kairos) | #123 | 4 | vault rooms, boss rewards | built |

## Lucid Dream

`luciddream` · Miracles path (`milagros`) · tags `milagros`, `miracle`, `movement` · quality 3 · fixed floor-five boss friendship reward · inspired by *Lucid dreaming* (Frederik van Eeden, 1913).

Walls are made of dreams. And dreams are made of you.

**Obtaining it (#1502).** The fixed Threshold Guardian on floor 5 always starts hostile in a new run. Its first positive conversion guarantees Lucid Dream on the usual reward pedestal. Destroying it instead yields a different tier-3 or tier-4 practice. The reward is granted once per boss encounter per run, so a relapse or reload cannot create an extra pickup. New runs never draw Lucid Dream from ordinary pools and the awakening ending no longer unlocks or grants it. Older runs retain held copies and their saved pedestal assignments.

### What starts it

- Only a successful key pickup activates the phase. Bombs, hearts and key pickups that do not increase the key count do nothing.
- The first key gives 3 seconds, plus 2 seconds per extra copy. Before the phase expires, each linked key adds 2 more seconds than the previous one, with no cap.
- The halo brightens with every successful key and fades in proportion to the time remaining. Expiry resets the chain.

### What the phase does

- While the phase lasts the body flies. It has no gravity and no fall. It moves in a straight line along the way the player steers: forward and back and sideways as on the ground, and the look's pitch decides whether forward flight goes up or down. Jump lifts the body and crouch lowers it. These are the jump and crouch controls on every device; Lucid Dream adds a meaning to them and no new action.
- The body passes every block of the world: blocks with finite hp, and blocks with infinite hp (bedrock, heartwood, the sun seal). Doors stay solid. The space outside the world is solid, so the body never leaves the world.
- The pickups are not phased. A pickup (a chest's contents, a thrown part) falls on and rests on the world's own blocks while the body passes through them; a chest opened in a phase drops what it kept onto the floor, as it does at any other time (issue #871).
- The phase is not invulnerability. Enemies, projectiles and other damage hit the body as usual.
- No suffocation or crush damage while phased. Contact wear on blocks (the `crush` stat) pauses while phased, because the body is inside the blocks it passes.
- A soft screen tint (a wash of `path.mind.glow` at the edges) is shown while the phase runs.

### How the phase ends

- When the time runs out, the body falls under normal gravity from wherever it is. The game has no fall damage: a landing makes its sound only.
- A body left inside a block moves to the nearest free standing cell of the world, searched outward from its feet up to 48 cells. A standing spot with solid ground below is preferred. A cell under water or lava, or one that drops into either, is never chosen while a dry one lies within the radius (#1484). If no free cell lies within that radius, the body is moved the way any teleport moves it.
- A body that touches lava or has its head under water when the time runs out is moved to the same nearest dry spot, even if no block holds it (#1484). If there is none within the radius, it stays where it is.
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
6. **The rescue** takes the nearest free standing cell outside water and lava, within 48 cells, not only a cell of a room.
7. **Crush pauses while phased.** A phased body is inside blocks; wearing blocks down by pressing would be a surprise.
8. **Lowest-cost feedback.** A pill and a tint, one sound at the start and one tick in the last second. No toast, no sound at the end.

### Tests and sandbox

- `tests/lucid-dream.test.ts`: the item's validity and translations; the pickup hook (bomb, key, heart start 5 s; a refused pickup does nothing; the cap of 10 s is in the item's arguments); the rescue from 400 seeded random positions inside blocks (the result is a free cell of the world); the rescue picks the nearest free spot (a brute-force check); a body deep in rock is taken to the air within the radius; cells under liquid, or that drop into it, are skipped, also under the rooms of a real floor 9.
- `tests/lucid-dream-flight.test.ts`: the flight has no gravity, rises with jump, sinks with crouch and moves in a straight line along the look; without the phase the walk and its gravity are as before; a phase that ends in the air falls from rest.
- `tests/lucid-dream-chest.test.ts`: in a whole Game, a chest opened in a phase drops its contents, which stay in the air two seconds into the phase and rest on the floor after it ends (a plain chest is the control).
- `tests/lucid-dream-game.test.ts`: in the game's own methods: the solid test of a phased body (blocks and bedrock pass; doors and the space outside the world are solid); a phase starts with 5 s, caps at 10 s and ends when its timer runs out; a body left in a block is moved out, a free body stays where it is, and a body beside or inside a buried pool of lava or water goes to the dry floor above.
- Scenarios in `src/sandbox/scenarios/`: `luciddream-phase` (the body flies east through a column of crates and comes out in free space), `luciddream-bedrock` (the body flies into bedrock and is moved out when the phase ends), `luciddream-stack` (linked pickups exercise the growing timer), `luciddream-fall` (a body that rises during the flight falls to the floor without losing health, and a hit during the flight still hurts).

## Kairos

Status: built. Seize the Opportunity (Spanish: Aprovechar la oportunidad) is the displayed name; Kairos remains the stable ID. Its practice (Miracles path, `milagros`; quality 4, pools: vault 1, boss 0.5) stops time for a moment when you choose. It is triggered by the `miracle` action (keyboard V, pad D-pad Up, a touch button that appears only while the practice is held).

- **Charge.** Three pips. Starts full on pickup. One pip fills per cleared room (`roomClear`); a boss room fills it at once (`bossOvercome`). The charge is kept in the practice's scratch memory: it survives inventory rebuilds and is not saved with the run. It is shown as three pips on the HUD (a persistent status beside the polarity mark) and as a ring on the touch button.
- **Trigger.** The `miracle` action with the charge full. A press with the charge short says how much is charged (a toast from the practice's messages) and does nothing else.
- **The stop.** Time stops for everything: the player cannot move, the projections, their projectiles, the intentions in flight, the elements (fire, water, lava), the doors, the timers and the potions' clocks do not advance. The player's look still turns. The screen is desaturated and a slow heartbeat sounds. Pausing the game during a stop keeps it; a death, a room change or a screen opened ends it without firing, and the charge stays.
- **Marks.** While stopped, the cast press (mouse, keyboard or touch) marks the point under the crosshair: the projection the ray meets first (the mark sticks to it), else the block (up to 40 blocks), else the far end of the ray. The fifth mark releases the intentions. Each mark is a numbered ring on the world and the HUD reads `marks n/5`.
- **Release.** There is no timer. The fifth mark or another press of the `miracle` action automatically resumes time. Each mark gets one piercing intention at twice the normal size and damage, using the normal fire modifiers but not duplicating through volley or formation. With no marks, nothing fires; exiting still spends the charge as before. Projection marks retain their homing.
- **Walk Slowly.** The half-speed world of [Walk Slowly](body/WALK-SLOWLY.md) never touches the stop: the stop is decided first, crouched or not.
- **Code.** The rules without a renderer are in `src/game/kairos.ts`; the stop is one branch at the top of `Game.simulate`, and the frame cancels it on any screen that is not the game. The practice is `src/content/items/kairos.ts`.

### Notes

- A stop is cancelled, not fired, when the player dies or a room changes. The charge is kept, so the practice is never lost to a bad moment.
- The touch icon is a placeholder drawn for the build; the art gate (sotano-art) has not passed it yet.
- The homing strength of a projection mark (6 per second) is a first value to play with.
