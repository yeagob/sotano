# Changelog

What changed in each version of THE ROOTS, for players and testers. Every pull request that merges into `develop` adds one fragment to [docs/changelog.d/](docs/changelog.d/README.md) and never edits this file; a release merges the fragments into the version's section (`npm run changelog:release -- <version>`) and publishes it with the tag. The process is in [docs/process/GITFLOW.md](docs/process/GITFLOW.md#changelog).

Changes to the tutorial and to the book are listed without their content, so nothing is spoiled: a line says only that the tutorial or the book was changed or extended.

## Table of Contents

- [Unreleased](#unreleased)
- [0.4.2 · 2026-12-08](#042--2026-12-08)
- [0.4.1 · 2026-12-07](#041--2026-12-07)
- [0.4.0 · 2026-12-06](#040--2026-12-06)
- [0.3.5.f5 · 2026-12-06](#035f5--2026-12-06)
- [0.3.5.f4 · 2026-12-06](#035f4--2026-12-06)
- [0.3.5.f3 · 2026-12-06](#035f3--2026-12-06)
- [0.3.5.f2 · 2026-12-05](#035f2--2026-12-05)
- [0.3.5.f1 · 2026-12-05](#035f1--2026-12-05)
- [0.3.5 · 2026-12-05](#035--2026-12-05)
- [0.3.4.f2 · 2026-12-04](#034f2--2026-12-04)
- [0.3.4.f1 · 2026-12-04](#034f1--2026-12-04)
- [0.3.4 · 2026-12-04](#034--2026-12-04)
- [0.3.3 · 2026-12-02](#033--2026-12-02)
- [0.3.2-alpha.f2 · 2026-12-02](#032-alphaf2--2026-12-02)
- [0.3.2-alpha.f1 · 2026-11-30](#032-alphaf1--2026-11-30)
- [0.3.2-alpha · 2026-11-30](#032-alpha--2026-11-30)
- [0.3.1-alpha.f3 · 2026-11-29](#031-alphaf3--2026-11-29)
- [0.3.1-alpha.f2 · 2026-11-29](#031-alphaf2--2026-11-29)
- [0.3.1-alpha.f1 · 2026-11-29](#031-alphaf1--2026-11-29)
- [0.3.1-alpha · 2026-11-29](#031-alpha--2026-11-29)
- [0.3.0-alpha.f1 · 2026-11-27](#030-alphaf1--2026-11-27)
- [0.3.0-alpha · 2026-11-27](#030-alpha--2026-11-27)
- [0.2.9-alpha.f5 · 2026-11-25](#029-alphaf5--2026-11-25)
- [0.2.9-alpha.f4 · 2026-11-24](#029-alphaf4--2026-11-24)
- [0.2.9-alpha.f3 · 2026-11-24](#029-alphaf3--2026-11-24)
- [0.2.9-alpha.f2 · 2026-11-23](#029-alphaf2--2026-11-23)
- [0.2.9-alpha.f1 · 2026-11-23](#029-alphaf1--2026-11-23)
- [0.2.9-alpha · 2026-11-23](#029-alpha--2026-11-23)
- [0.2.8-alpha.f3 · 2026-11-22](#028-alphaf3--2026-11-22)
- [0.2.8-alpha.f2 · 2026-11-21](#028-alphaf2--2026-11-21)
- [0.2.8-alpha.f1 · 2026-11-21](#028-alphaf1--2026-11-21)
- [0.2.8-alpha · 2026-11-21](#028-alpha--2026-11-21)
- [0.2.7-alpha.f1 · 2026-11-20](#027-alphaf1--2026-11-20)
- [0.2.7-alpha · 2026-11-20](#027-alpha--2026-11-20)
- [0.2.6-alpha · 2026-11-19](#026-alpha--2026-11-19)
- [0.2.5.f1 · 2026-11-15](#025f1--2026-11-15)
- [0.2.5 · 2026-11-15](#025--2026-11-15)
- [0.2.4.f1 · 2026-11-14](#024f1--2026-11-14)
- [0.2.4 · 2026-11-13](#024--2026-11-13)
- [0.2.3.f1 · 2026-11-11](#023f1--2026-11-11)
- [0.2.3 · 2026-11-10](#023--2026-11-10)
- [0.2.2.f2 · 2026-11-10](#022f2--2026-11-10)
- [0.2.2.f1 · 2026-11-10](#022f1--2026-11-10)
- [0.2.2 · 2026-11-10](#022--2026-11-10)
- [0.2.1 · 2026-11-08](#021--2026-11-08)
- [0.2.0 · 2026-11-07](#020--2026-11-07)
- [0.1.2 · 2026-10-31](#012--2026-10-31)
- [0.1.1 · 2026-10-31](#011--2026-10-31)

## Unreleased

### #735 — Exterior creature ingredients

- Ice giants and exterior wildlife can leave body, mind and heart ingredients on genuine defeat; their potion affinities reuse the existing alchemy system.
- Stable reward claims survive Continue without rerolling old creature loot.


Pending changes live as fragments in [docs/changelog.d/](docs/changelog.d/), one file per issue. A release merges them into a version section below (`npm run changelog:release -- <version>`).

## 0.4.2 · 2026-12-08

### #623 — The world generation checks run faster

- **What changed (tests/laboratory.test.ts, src/world/floor.ts)**: the laboratory checks run each seed once and finish within their time limit. The world generated for every seed is unchanged.

Issue: https://github.com/yeagob/sotano/issues/623

#### Deployment notes

No deployment action required.

### #621 — A torch goes out with the block it hangs on

- **A torch and its light go with the block under them (src/render/room-dressing.ts, src/render/room-light.ts)**: when the wall block a torch is fixed to is destroyed, the torch's flame and bracket leave the room and its light stops at once. The same holds for the Roots' sconces and the Sanctuary's pendant.

Issue: https://github.com/yeagob/sotano/issues/621

#### Deployment notes

No deployment action required.

### #620 — Bombs have a placement grace and a longer fuse

- **What changed (src/game/bomb.ts, src/physics/debris.ts, src/game/game.ts)**: a bomb you drop cannot be kicked for the first 0.8 seconds, and your shots do not push it for the first half second.
- **What changed (src/game/bomb.ts)**: the bomb fuse is 2.3 seconds, half a second longer than before (1.8 seconds). A projection's bomb (the Shadow's) has the same fuse and grace.

Issue: https://github.com/yeagob/sotano/issues/620

#### Deployment notes

No deployment action required.

### #619 — The player carries a faint light in the dark

- **The player's near light (src/render/player-light.ts)**: in the dark below ground, the blocks and objects within about one block of the player are lit by a faint warm light, and nothing farther. A lit spot (a fire reaches it) gets none. It follows Torch light: off with the rooms' torch light, it is off too.
- **Light numbers (src/game/game.ts, updateDynamicLights)**: one more candidate of the shared dynamic lights, 2.5 blocks of reach, 0.3 energy, `light.hot`.

#### Deployment notes

No deployment action required.

### #618 — Volume levels on the Sound page, and stereo ambient music

- **Added (index.html, src/game/landing.ts, src/audio/mix.ts)**: the Sound page has three volume bars beside the mute switches: General, Music and Effects, each from 0% to 100% in steps of 10%. Arrow keys, a drag, or the − and + buttons change them. The general level scales the music, the effects and the Sanctuary's sound.
- **Changed (public/audio/music/weightless-dawn-*.mp3, scripts/music/segment.mjs)**: the ambient song is stereo like the combat and boss songs. Its loudness is unchanged.
- **Open**: the sudden volume jump reported in this issue is not fixed yet. It stays open until more information arrives.

Issue: https://github.com/yeagob/sotano/issues/618

#### Deployment notes

No deployment action required.

### #617 — A sound can no longer keep looping after overlapping sounds

- **What changed (src/audio/meditation.ts)**: a Sanctuary sitting stops every drone, pad, LFO and noise bed it started, even when its group is already gone, so a sitting that ends or is replaced never leaves a loop behind.
- **What changed (src/dimension/game.js)**: the dimension's charge hum stops when the window loses focus, the page is hidden or it unloads, instead of waiting for the next animation frame.
- **Tests (tests/sound-loops.test.ts)**: every source the effects build, overlapping, retriggered, slowed, muted or in a sitting, is checked to have a stop time.

#### Deployment notes

No deployment action required.

### #616 — A room potion lasts until a room whose doors shut

- **Walking through open rooms keeps a room potion** (the Tincture, Cordial and Elixir of the rooms, the Echo, the Berserker Draught): a room with no projections never uses one up, and neither does a fight whose doorways were all blown open by bombs (`src/game/game.ts`, `src/entities/doors.ts`).
- **Dropping into the next floor keeps a room potion too**: on the Roots, falling or digging below the Roots' band used to end every potion in hand; now only the floor potions end, and a room potion waits for its rooms (`src/game/potion-effects.ts`).
- **A room potion counts each fight whose doors shut**, as before: it ends after its rooms are cleared, and the notice still names it.

Issue: https://github.com/yeagob/sotano/issues/616

#### Deployment notes

No deployment action required.

### #615 — Placing a block no longer buries a pickup

- **What changed (src/entities/pickups.ts, src/game/game.ts)**: a block placed on a cell that holds a key, a bomb, a heart, a part or a practice on its pedestal now moves that pickup out first, to the nearest open cell of the world, at any distance, that has ground under it, or on top of the new block when the level has none free. A loose cube mended into such a cell, and an Affirmation copy, do the same. Only when no free cell exists at all is the placement refused, so no pickup is left inside a block.

#### Deployment notes

No deployment action required.

### #614 — The practices on floor 0's pedestals show above them

- **What changed (src/game/game.ts, src/game/roots-draws.ts)**: the practices the Roots lay on floor 0 (the extra practices from level 10, and the altar from level 80) now float above their pedestals, as the other pedestals' items do. Before, they hung inside the pedestal block and could not be seen, so the granted practice looked like an empty altar. The practice can be taken as before.

Issue: https://github.com/yeagob/sotano/issues/614

#### Deployment notes

No deployment action required.

### #613 — Lucid Dream flies for 5 seconds through every block

- **Lucid Dream (src/content/items/luciddream.ts, src/game/phase.ts, src/game/game.ts)**: a bomb, a key or a heart now starts 5 seconds of flight (was 3 s of walking). While it lasts there is no gravity: the body moves where you look, jump lifts it and crouch lowers it. It passes every block, bedrock included. Doors stay solid, and enemies and projectiles still hurt. More pickups add 5 s each, up to 10 s (was 3 s, up to 6 s). When the phase ends inside a block, the body moves to the nearest free cell.
- **Lucid Dream text (English and Spanish)**: the practice's effect and description now say flight and the new numbers.

#### Deployment notes

No deployment action required. A run in progress saved before this change resumes with its phase timer; a build from before this change reads a run saved with this build as broken and deletes it, so rolling back this build loses the run in progress.

### #612 — Wood burns for a while and can spread

- **Burning wood stays in place for four seconds**: crates, living wood and leaves no longer vanish the moment fire or lava touches them. They burn for eight burn ticks, half a second apart, then go and leave a flame that burns down. Breaking a burning block puts its fire out.
- **Lava burns wood faster, but still over time**: next to lava a burn tick comes every 0.2 seconds, so the same block lasts about 1.6 seconds.
- **Fire spreads from wood by chance**: each burn tick lights a flammable neighbour with a chance of about 5 % at the start, rising to about 14 % near the end, doubling with many fires active, and never more than one in two.

#### Deployment notes

No deployment action required. No save or seed changes: burning state lives only in the running session.

### #610 — Containers rebalanced: crates favour food, chests favour potions

- **Crates give more food than potions (src/content/tables/crates.ts)**: when a crate gives a potion or a meal, it is four times as likely to be food. The total chance of a potion or meal from a crate, and the chance of a key, heart or bomb, do not change.
- **Chests give more potions than food (src/content/tables/chests.ts, src/game/chest-draws.ts)**: a free-standing chest that holds a potion or meal is mostly a potion, and food stays rare. Its total chance does not change.

Issue: https://github.com/yeagob/sotano/issues/610

#### Deployment notes

No deployment action required.

### #601 — The start room's walls use the projected look

- **The photo wall and the start room's carved wall are projected like the tutorial panels (src/render/panel-holo.ts, src/render/photo-board.ts, src/render/chakra-wall.ts)**: one sheet builder now makes the tutorial panels, the photo wall and the carved wall, so they share one look. Their content and their interactions are unchanged.

#### Deployment notes

No deployment action required.

### #600 — The way down keeps its scroll when a tile is chosen

- **What changed (src/game/hud.ts, src/game/toll.ts)**: choosing or unchoosing a tile in the way-down window no longer jumps the window back to the top. The window is redrawn on every choice, so its scroll offsets (the card, and on a phone the offering layout and its lists) are now read before the redraw and put back after it. A window opened again starts at the top.
- **Tests (tests/toll.test.ts)**: the offset is kept over repeated choices lower in the list, on the phone's parts, and a window that was never drawn remembers nothing.

#### Deployment notes

No deployment action required.

### #480 — Projections caught inside blocks suffocate

- **A projection stuck in blocks loses health (src/entities/enemies.ts)**: when no open spot is near enough to step out to, a projection takes 2 points of health every second it stays inside the blocks, until it dies or gets free. Ghosts, creatures and bosses are not affected; armour does not reduce the damage.
- **A new cause of death, in English and Spanish (src/i18n/locales/)**: "suffocation in the stone" / "asfixia en la piedra".

Issue: https://github.com/yeagob/sotano/issues/480

#### Deployment notes

No deployment action required.

### #472 — Self-Distancing is a Tier III practice, and its intentions grow in flight

- **Self-Distancing is quality 3 (Tier III), the minimum (src/content/items/self-distancing.ts)**: it is no longer kept by a death (only quality one and two are), and the Trickster, the Mender and the Elder's page can give it as a quality-three practice.
- **Intentions grow as they fly while Self-Distancing is held (src/combat/intents.ts, `visualScale`)**: drawn at half their normal size at launch, growing in a straight line to twice their normal size at the end of their straight flight. The shell, core, halo and trail follow the size. The damage and the collision radius are unchanged.

#### Deployment notes

No deployment action required.

### #471 — Projections stay in their own room

- **Projections keep to their room (src/entities/enemies.ts)**: a projection goes after the player only while the player is in its room. Once you leave that room, it stops following you and idles. A projection also lets go of you when you are far past its room (beyond the room's diagonal plus 2 blocks).
- **Marks and shots stay in their room (src/enemies/attacks.ts, src/entities/enemies.ts)**: The Margin's slowing marks and the shots in the air, and the other attacks a projection leaves behind, no longer follow you into another room. They are gone as soon as you leave the room they belong to, and they do not slow or hurt you there.
- **Touch stays in the room (src/entities/enemies.ts)**: a projection touches only the player of its own room.
- **Saved runs (src/game/game.ts)**: the room the projections read for the player is set every frame, so a run loaded into a room is tracked from its first frame.
- **No lag on room entry (src/game/game.ts)**: the player's room is read before the projections act, so a projection starts its chase on the same frame you enter its room, not one frame later.

Issue: https://github.com/yeagob/sotano/issues/471

#### Deployment notes

No deployment action required.

### #468 — The Wanderer's road is walked with it

- **The first meeting is a line (src/content/presences/index.ts, src/game/game.ts)**: the Wanderer no longer offers a trade on first meeting. It says one line, and starts walking its road at once.
- **Its pace is the player's walking pace (src/content/presences/wanderer-walk.ts)**: 4.6 blocks a second, up from 1.4, so it can be followed without sprinting.
- **A lap counts from any point of the loop (src/content/presences/wanderer-walk.ts)**: a step behind for up to two seconds keeps the lap, and one lap followed gives one gift, once.
- **Its texts (src/i18n/locales/en.ts, src/i18n/locales/es.ts)**: the first line, and the achievement's description, now match the walk.

#### Deployment notes

No deployment action required.

## 0.4.1 · 2026-12-07

### #579 — The tree's roots reach floor 5 and break into the rooms

- **Changed (src/world/floor.ts)**: The giant tree's roots are many more and reach floor 5: dense on floors 1 to 3, fewer on floors 4 and 5. On floors 1 to 5 they now grow through normal rooms as obstacles you walk round or dig through, never blocking a doorway, the centre, what lies on the floor or more than half a room, and never cutting off part of a room.

#### Deployment notes

Generation version 50 invalidates in-progress runs created by older generator versions. Permanent progress is retained.

## 0.4.0 · 2026-12-06

### #579 — Giant roots meet the dungeon

- **World generation (src/world/floor.ts)**: Real intersections of giant tree roots are exposed in walls, ceilings and floors where roots pass through rooms.

#### Deployment notes

The world generator changed from version 46 in 0.3.5.f5 to version 49. In-progress runs from older generations cannot be resumed; start a new run after updating. Permanent progression, including achievements and mastery, and Polaroid photos are retained.

### #579 � The tree grows roots underground

- **Changed (src/world/floor.ts)**: Wooden roots spread into the earth beneath the giant tree, thinning as they descend.

Issue: https://github.com/yeagob/sotano/issues/579

#### Deployment notes

Generation version 47 discards in-progress runs from earlier generation versions; permanent progress remains. Older seed links show the version warning and generate the new terrain.

### #575 — Avoidance stays out longer after it reappears

- **Changed (src/content/enemies/avoidance.ts)**: After Avoidance breaks out, it stays visible and hittable for a random time between its old window (about 2 seconds) and five times that (about 10 seconds). In that time it hops, steps, aims and shoots again in each cycle, with the same warning and attack cues.
- **Changed (src/entities/enemies.ts, src/enemies/types.ts, src/game/game.ts)**: Enemy behaviours can draw a random number from the run's enemy stream, the only randomness they may use, so the window is the same for the same seed.

Issue: https://github.com/yeagob/sotano/issues/575

#### Deployment notes

No deployment action required.

### #573 — Sharper Polaroid photos

- **Polaroid (src/render/photo-capture.ts)**: New shots are rendered at 640 × 640 instead of 320 × 320, with more detail when enlarged. Existing photos are unchanged.

#### Deployment notes

No deployment action required.

### #568 — Clear loose dressing in the Roots

- **Tutorial (src/world/floor.ts)**: The tutorial layout was tidied up.

#### Deployment notes

No deployment action required.

### #565 — Keep full-screen Polaroid photos square

- **Polaroid viewer (index.html)**: A maximized photo stays fully visible even in a short, wide browser window. The paper frame scales with the photo and the actions wrap on small screens.

#### Deployment notes

No deployment action required.

### #563 — Chunking lets you carry one more block

- **Chunking carries one more block (src/content/items/chunking.ts)**: the bonus adds to the blocks you already carry, so it stacks with Furoshiki, Second Brain and Letters from a Stoic. Holding all four reaches the limit of 9 blocks.
- **Effect text in English and Spanish (src/i18n/locales/es.ts)**: the Chunking effect now says it carries one more block.

Issue: https://github.com/yeagob/sotano/issues/563

#### Deployment notes

No deployment action required.

### #560 — Clarify the New Game button

- **Title screen (src/i18n/locales/)**: The button that starts a fresh game is now labeled New Game in English and Partida nueva in Spanish, distinct from Continue.

#### Deployment notes

No deployment action required.

### #556 — Fixed: the wind-hall stair is on your side of the wall

- **Fixed (src/content/rooms.ts)**: In the wind-hall room, the stair of terraces stands on the side of the obsidian wall you come from. Dig through the plugs, climb it onto the wall and drop down beyond it, where the creatures are; the stair no longer lies on the far side, out of reach.

Issue: https://github.com/yeagob/sotano/issues/556

#### Deployment notes

No deployment action required.

### #555 — Stretch pulls red hearts only while you are hurt

- **Fixed (src/game/game.ts)**: Under Stretch, a red heart below the Roots is no longer dragged to you at full health; it stays where it lies until you are hurt, as on the Roots (#555).
- **Fixed (src/game/game.ts)**: Under Stretch, a blue, black, stone, berserker or blood heart is pulled only when there is room for it in your containers (and no blood charge is running), so a heart you cannot take stays where it lies (#555).
- **Changed (src/content/items/stretch.ts, src/i18n/locales/es.ts)**: Stretch's effect line says that a red heart is pulled only while you are hurt (#555).

Audit (#555): keys and bombs are always taken, so they are still pulled; star hearts always fit, so they are still pulled; practices and parts are never pulled. Nothing else changed.

Issue: https://github.com/yeagob/sotano/issues/555

#### Deployment notes

No deployment action required.

### #554 — Berserker hearts stack

- **Changed (src/entities/hearts.ts, src/game/game.ts)**: Each berserker heart held adds its berserker effect again: damage and jump ×1.5 and intention range ×0.3 per heart, so two hearts give damage and jump ×2.25 and range ×0.09, and three give ×3.375 and ×0.027. One heart is unchanged (#554).
- **Changed (src/game/game.ts)**: Move speed stays ×1.5 whatever the number of berserker hearts. A Berserker Draught alone still counts as one level, and it adds no level while hearts are held (#554).
- **Changed (src/core/stats.ts)**: The lowest intention range is 0.02 instead of 0.2, so stacked berserker hearts can shorten it further. Jump still stops at ×5 and range at ×0.02 from four hearts on (#554).

Issue: https://github.com/yeagob/sotano/issues/554

#### Deployment notes

No deployment action required.

### #552 — The practice explanation closes on the first click

- **The practice card closes on the first click (src/game/hud.ts, src/input/gestures.ts)**: with the mouse locked, a click that moved a little no longer counts as a drag, so one click on "Tap to continue" closes the card.
- **The click that closes the card does nothing else (src/game/game.ts)**: it no longer also fires a shot, places a block or jumps in the play that follows.

Issue: https://github.com/yeagob/sotano/issues/552

#### Deployment notes

No deployment action required.

### #551 — Closing the meditation library no longer starts a sitting

- **Fixed (src/game/meditation-view.ts)**: The ✕ of the Sanctuary's meditation library goes back to the Sanctuary Home without starting the selected meditation; a press on a control now answers only that control, and choosing a meditation still starts it (#551).

Issue: https://github.com/yeagob/sotano/issues/551

#### Deployment notes

No deployment action required.

### #550 — Meals and potions no longer stay on screen while selected

- **Active item (src/game/hud.ts)**: When a hearty meal, a light meal or a potion becomes the active item, the brief popup that announces the active item shows its name only, and fades by itself even while it stays selected. The persistent label above the hand is gone.

Issue: https://github.com/yeagob/sotano/issues/550

#### Deployment notes

No deployment action required.

### #537 — Bosses won by persuasion stay allied

- **Added (src/game/game.ts, src/game/meta.ts)**: a boss persuaded with positive intentions stays on your side in every later run. On its floor it is met friendly: no fight, no seal and no reward, and its way down opens as after a fight.
- **Changed (src/game/game.ts)**: attacking an allied boss until it turns hostile saves that at once. It stays a fight on later visits, even if you leave or the game is reloaded. Defeating it in combat grants the floor's reward, once per run.
- **Changed (src/game/game.ts)**: the boss bar shows only during a fight, not for a boss already on your side.
- **Changed (src/game/meta.ts)**: forgetting the Roots keeps which bosses are allied.

Issue: https://github.com/yeagob/sotano/issues/537

#### Deployment notes

No deployment action required. The save record gains an optional field; older saves read as no boss allied, and no version is bumped.

### #534 — Thrown blocks knock projections back

- **Changed (src/game/game.ts, src/physics/debris.ts)**: a block you throw that hits a projection shoves it back along the impact, about a block and a quarter on the ground, and it stops at walls. Kicked blocks, other attacks and misses are unchanged.

Issue: https://github.com/yeagob/sotano/issues/534

#### Deployment notes

No deployment action required.

### #533 — Resume play when tapping or clicking outside the pause menu

- **Pause card (src/game/menu-pointer.ts, src/game/hud.ts)**: A tap on a phone, or a click on a computer, on the pause card's backdrop outside the card resumes the run, as Continue does. A tap inside the card does nothing there.

Issue: https://github.com/yeagob/sotano/issues/533

#### Deployment notes

No deployment action required.

### #532 — Discharge is a jump attack

- **Landing shockwave (src/content/items/discharge.ts, src/game/game.ts)**: a landing from a long fall sends a ring of light out of your feet that expands over about a third of a second. It is 4.25 blocks wide (about twice the old area), hits every projection inside for 8 points (twice the old damage) and shoves each one hard, once per landing.
- **Camera and vibration**: the landing shakes the view lightly and vibrates on devices that support it. With reduced motion the ring is drawn whole and does not expand, and the view does not shake; the vibration stays.
- **Landing mark (src/content/items/discharge.ts, src/core/damage.ts)**: each long landing leaves a crack on the ground under your feet and wears it by 10% of your excavation strength. One landing does not break a normal block; repeated landings on the same spot do. Dirt can break in about nine landings.
- **Texts (src/i18n/locales/es.ts)**: the Spanish description of Discharge gives the new numbers.

Issue: https://github.com/yeagob/sotano/issues/532

#### Deployment notes

No deployment action required.

### #529 — Added: Full-screen photo viewer

- **Added (src/game/photo-viewer.ts, src/game/photos-view.ts, src/game/download.ts, src/game/photo-share.ts)**: A photo on the wall opens the photos tab with the nearest photo selected; a photo opens full-screen with zoom, pan, Download and Share (#529).

Issue: https://github.com/yeagob/sotano/issues/529

#### Deployment notes

No deployment action required.

### #526 - Balance potions and meals in chests and crates

- **Chest rewards (src/game/chest-draws.ts)**: Free-standing chests now have a 10% chance to give a potion or a meal; more expensive locks raise those odds if the chest gives no practice.
- **Crate rewards (src/content/tables/crates.ts)**: Eligible crate breaks have a 5% chance to give a potion or a meal as their base reward, replacing other drops where possible.

Issue: https://github.com/yeagob/sotano/issues/526

#### Deployment notes

No deployment action required. The generation version and save format are unchanged.

### #526 — Added: potions and meals in chests

- **Added (src/content/tables/chests.ts)**: Chests can now rarely hold a potion or a meal, on any floor (#526).

Issue: https://github.com/yeagob/sotano/issues/526

#### Deployment notes

No deployment action required.

### #524 — Fixed: practice stat feedback shows on drink and door

- **Fixed (src/game/practice-notices.ts, src/game/hud.ts)**: A practice that adds a stat when you drink or open a door now shows it: the potion or lock line no longer hides it (#524).

Issue: https://github.com/yeagob/sotano/issues/524

#### Deployment notes

No deployment action required.

### #523 — Fixed: Practice options are selected on the press

- **Fixed (src/game/menu-pointer.ts, src/game/hud.ts)**: Presence offer and choice options are selected when a mouse or pen is pressed, not when it is released; a touch selects on lift unless it pans (#523).

Issue: https://github.com/yeagob/sotano/issues/523

#### Deployment notes

No deployment action required.

### #522 — Changed: a longer covered walk into the giant tree

- **Changed (src/world/walkway.ts)**: The tunnel from the staircase now leads into the giant tree's centre by a longer covered walk (#522).

Issue: https://github.com/yeagob/sotano/issues/522

#### Deployment notes

No deployment action required.

### #521 — Fixed: Click outside a main-menu pop-up closes it

- **Fixed (src/game/hud.ts, src/game/menu-pointer.ts)**: A click outside a main-menu pop-up (Save and load, Options, Achievements and the rest) closes it, as its Back button does (#521).

Issue: https://github.com/yeagob/sotano/issues/521

#### Deployment notes

No deployment action required.

### #520 — Fixed: a faster HUD with many practices held

- **Fixed (src/render/icons.ts, src/items/inventory.ts)**: Picking up or changing floor with many practices held is faster: the HUD item strip no longer re-encodes every icon, and the item rebuild removes its effects in one pass (#520).

Issue: https://github.com/yeagob/sotano/issues/520

#### Deployment notes

No deployment action required.

### #519 — Make the Continue summary easier to read

- **Title screen (src/game/interface.css)**: The saved-run summary is right aligned and bold, using the same typography as the version stamp.

#### Deployment notes

No deployment action required.

### #519 — Keep the saved backdrop visible while title assets load

- **Saved-run backdrop (src/game/resume-backdrop.ts)**: The title no longer waits for unrelated images before drawing a saved view. Its unlocked, unsealed passages are shown open without changing the saved run.

#### Deployment notes

No deployment action required.

### #519 — See your saved run on the title screen

- **Saved-run backdrop (src/game/resume-backdrop.ts)**: When Continue is available, the title shows a still view of where your saved run resumes.

#### Deployment notes

No deployment action required.

### #519 — Simplify the saved-run summary

- **Title screen (src/game/save-menu.ts)**: Continue shows the floor, actual play time in whole minutes and save date in one compact line. It no longer lists keys or bombs.

#### Deployment notes

No deployment action required.

### #519 — Changed: a preview of the saved run under Continue

- **Changed (src/game/save-menu.ts, index.html, src/game/interface.css)**: The title shows a preview of the saved run under Continue (its floor, time, keys and bombs), and Continue appears only for an unfinished run of this version (#519).

Issue: https://github.com/yeagob/sotano/issues/519

#### Deployment notes

No deployment action required.

### #518 — Changed: The Echo prefers a practice you do not hold

- **Changed (src/content/presences/echo.ts, src/game/meta.ts)**: The Echo gives back a practice you do not already hold, when one of the practices kept from your last run is free (#518).

Issue: https://github.com/yeagob/sotano/issues/518

#### Deployment notes

No deployment action required.

### #502 — Roots room details

- **Added (src/render/room-dressing.ts)**: Small exposed roots and sediment in the start and treasure rooms.

#### Deployment notes

No deployment action required.

### #502 — Added: torch light in every room and wall fire lamps

- **Added (src/render/room-light.ts)**: Every floor below the surface is dark and lit by its torches, with a mood per floor; fires burn low while a room holds projections and rise when it is cleared; a new graphics option, Torch light, switches it off (#502).
- **Added (src/render/room-light.ts)**: Projections, the chest, pickups, loose cubes and the hands take the rooms' darkness and torch light, without shadows; a new graphics option, Light on objects, switches it off (#502).
- **Added (src/render/eye-glow.ts, src/render/friendly-light.ts)**: Projections' eyes glow faintly so they can be found in the dark, and allies, presences and creatures give a slight warm light (#502).
- **Changed (src/render/panel-holo.ts)**: The tutorial holograms flicker softly now and then, with a faint grain and line (#502).
- **Added (src/render/room-dressing.ts, src/render/dressing-plan.ts)**: Every room has one to four wall fire lamps, moss in damp corners and soot over each lamp; no dirt strips on the joins (#502).
- **Added (src/render/dynamic-lights.ts)**: Practices and intentions light the blocks around them; two new graphics options switch each off (#502).
- **Changed (src/render/panel-holo.ts)**: The tutorial panels are warm holograms projected onto the wall from a root's seed of light (#502).
- **Changed (src/render/room-light.ts)**: Room light stays continuous across corners and on floor cubes (#502).
- **Fixed (src/render/chest-model.ts)**: The bands on a chest's lid and the clasp of a practice chest no longer flicker where they meet the wood and the trim (#502).
- **Changed (src/combat/intents.ts, src/game/game.ts)**: Negative intentions, negative missiles and dark bombs give no light; a white bomb glows and its love explosion is a burst of light (#502).
- **Fixed (src/render/room-light.ts)**: A lit room far away no longer jumps in brightness as you walk toward it, the light eases between floors, and water and doors sit in the rooms' shade (#502).
- **Fixed (src/render/room-dressing.ts)**: The soot above a wall lamp no longer flickers at the top of the fixture (#502).
- **Fixed (src/render/debris-view.ts, src/game/game.ts)**: The cracks of a breaking block take the room's light and the light of practices and intentions, instead of glowing in the dark (#502).
- **Fixed (src/render/debris-view.ts)**: The cracks of a block behind a wall panel's hologram are drawn behind the hologram, not over it (#502).
- **Removed (src/game/game.ts)**: The warm glow on doorway arches (#502).

Issue: https://github.com/yeagob/sotano/issues/502

#### Deployment notes

No deployment action required.

## 0.3.5.f5 · 2026-12-06

### Fixed
- Boss fights only start once the player enters the arena. Digging or falling through the rock above it no longer wakes the boss (#597).

## 0.3.5.f4 · 2026-12-06

### Fixed
- Fixed a Cartographer dialogue loop. Its two required offerings are accepted in either order or together, and the dialogue no longer traps the player (#570).

## 0.3.5.f3 · 2026-12-06

### Fixed
- Completing a room no longer blocks future autosaves. The run saves as soon as it is safe after clearing a room, finishing its final challenge wave, or defeating a boss, and the 60-second autosave still runs (#497).

## 0.3.5.f2 · 2026-12-05

### Fixed
- Restored visible cracks on partially damaged blocks, including the terrain outside the dungeon (#530).

## 0.3.5.f1 · 2026-12-05

### Fixed
- A quick tap of R can no longer end your run. Hold it for two seconds to restart; release early to cancel (#525).

## 0.3.5 · 2026-12-05

### Changed
- Updated the official cover art and link-sharing previews.
- Refined block, door and chest textures and added a soft light around dungeon arches (#501).
- The blood heart is charged: it adds a heart container that fills over thirty seconds without a hit, then stays as one more heart; any hit takes it back (#498).
- At full health, walking into a red heart on the Roots pushes it away from you instead of leaving it still; it can fall through an opened descent and stays on the floor below (#473).
- When your spirit runs out in the sky you go back to the Roots, floor 0. A guardian's practices are never lost, neither in the fall nor to a capture (#387).
- The Instant Camera zooms: the mouse wheel, + and -, the d-pad's up and down, and a pinch of two fingers frame the photo closer, and the photo is the square the viewfinder shows (#499).
- The prints on the photo wall are about 50% larger, and a positive intention that hits one opens that photo enlarged, without deleting it; leaving it returns to play (#500).
- A positive intention no longer breaks a loose cube: it pushes it, or places it back into its cell when a block touches that cell (#479).
- Irimi's dash feels faster: speed streaks on a forward dash, an aura of light round the body in every direction, and a short widening of the view that is off with reduced motion (#306).
- The menu has an Achievements section: your count out of 100, each achievement earned with when you earned it and what you did, and a question mark for each one still hidden (#503).
- The run saves itself at safe moments, and the title offers Continue only when a saved run can be resumed; the menu's new Save and load page saves the game to a `.rootsave` file and loads one back (#504, #497).


## 0.3.4.f2 · 2026-12-04

### Fixed
- Fixed a late-run passage that could remain blocked after a victory (#489).

## 0.3.4.f1 · 2026-12-04

### Fixed
- The title menu no longer obscures the room, and the passage is open before you play (#494).

## 0.3.4 · 2026-12-04

### Changed
- The title opens with Play and Options, the pause menu groups settings and run details, and the descent shows what you leave behind. The screens share the Practices slate and a new polarity-aware bomb glyph (#484, #304).
- Opening a chakra for the first time shows it on the map of the Roots (#362).

## 0.3.3 · 2026-12-02

### Changed
- The underground floors were extended: from floor 6 down, each floor is wider than the one above and holds it inside, a pyramid of roots under the tree. The deeper floors have two to four times the rooms, the start room is the hub in the middle, and each branch leads to an important place, the boss room at the far end of one of them. A seed now builds a different underground than it did before (#457).
- Promotion proposal for the root pyramid: [docs/promo/underground-pyramid/PROPOSAL.md](docs/promo/underground-pyramid/PROPOSAL.md) (#457).
- A fall into the depths at zero spirit takes half of what you carry, rounded up; spirit refills only on the roots, and a won deity no longer refills it.
- The giant tree's branches are narrower: the solid bough under each course is one block wide, wider only where it meets the stair.

## 0.3.2-alpha.f2 · 2026-12-02

### Fixed
- Breaking a block in the dungeon no longer opens a fatal shaft through the floors to the lava sea (#469).

## 0.3.2-alpha.f1 · 2026-11-30

### Fixed
- Broken blocks crack and leave their loose cube again: a presence that waits outside every room stopped the frame, so nothing was drawn after it.

## 0.3.2-alpha · 2026-11-30

### Added
- A new building room on floors 3 and 4, the windbreak: brick walls and a chasm, every pair of doors needs a build (#451).
- The staircase to the surface opens in every later run once the Shadow is overcome; it climbs from the roots to the surface (#450).
- A sound skill (`.claude/skills/sotano-sound`): every feature and every sound is checked against the player's events, and a feature is asked whether it needs a music moment (#217).

### Changed
- The sounds have more weight: falling into water makes a bigger splash the higher you fall, leaving the water has its own sound, and hits, breaks, blasts, hurts, fire, drowning and breaches have a sharper onset, more body and a tail, vary a little each time and no longer pile up when they repeat fast (#217).
- The shot sounds different for a good and a bad intention and a little different every time, and picking up a practice, a bomb or a key has its own fuller sound (#217).
- The worm fight shows no pop-up text.
- Every potion and meal can be drunk, even at full health: items that gain from drinking or eating now work (#309).
- Rule of Three describes only its own effect: its text no longer mentions Spiral Growth (#312).
- Solve et Coagula converts up to 24 connected cells at a time, in each direction, instead of 256; a bigger pool is converted by the next intentions (#370).
- The Sanctuary's spoken guidance is on by default. Turning it off is remembered, as before.

### Fixed
- Starting a new run while the berserker state is on no longer plays its end sound or shows its toast (#97).
- A thrown block that bursts with Symbolic Act is destroyed by its blast, no longer left as a loose block to throw again (#407).
- The mastery stone of the Roots is no longer shown at mastery level 0, where it read as a stray `N`; it appears from level 1.
- Any explosion in the deep desert worm's mouth counts toward killing it: a bomb, a missile or an explosive crate.

### Changed
- Digging deep now drops into the hell: a lava sea under the ground at the depth of the ninth floor, reached by a long fall that counts each floor it passes. Water and lava that fall with you keep falling.

## 0.3.1-alpha.f3 · 2026-11-29

### Fixed
- Paying a heart to go down takes the health of that heart and never a heart container: your maximum hearts stay the same.
- The completion percentage is the average of the seven parts shown on the pause card and the death screen, so it matches the numbers beside it.

## 0.3.1-alpha.f2 · 2026-11-29

### Fixed
- The Avoidance projection announces itself before it comes out, with a few motes and a hum while it is still hidden. It hops out, steps aside and only then shoots, so you have time to hit it.

## 0.3.1-alpha.f1 · 2026-11-29

### Added
- Sometimes, when an extract of music ends, the next one starts at once, with no silence between them.

### Fixed
- The music stops when the game pauses, when the window loses focus and when the phone locks, and goes on from the same point when you are back.

## 0.3.1-alpha · 2026-11-29

- Music and effects mute switches on the main menu, the owner's three songs cut into small segments and played by zone (random starts, silences, fights, bosses, a pause in meditation), and a sound pass: every boss has its own voice, every projection a motif, floors an entry sting (#217).
- The secret room opens onto a world of its own; complete what you find there and you come back breathing differently.
- The game loads with a turning ring instead of a line of text.

- The Cartographer keeps a secret: bring it what it asks for, and a hidden place on its floor appears on your map (#414).
- Remember Breathing is a breath of power now: it leaves your mouth, never a hand, with a new look (a bright core, a solid body and a soft halo that bends as you turn). Its numbers and every practice that changes it are as before.
- The page loads lighter: the cover, the social card and the book's images were compressed (about 4.5 MB of images down to 2.5 MB).

- The game can start when the browser denies pointer lock, with mouse movement available inside the window.

- Cut Ties with Toxic Relationships is found only as the worm's knife: it left the boss pools, so seeds change (#354).

- What lives in the south is no longer waiting in one place: it comes to you, heard before it is seen, and it fights back in three ways (#354).

### Added
- The giant tree and the far biomes are alive: dozens of friendly creatures in every story of the tree, each kind in its own home, and flocks in the forests, the mountains, the ice and the desert. They gather in circles (some round one of them), drift in swarms, go in pairs, play, and walk in files; step into a circle and it breaks until you leave. Kill every creature of the tree and guilt will follow you for the rest of the run.
- Something waits far to the south of the tree, past the dunes, for whoever walks that far: a new place, a unique practice and an achievement (#354).

### Changed
- The tutorial was changed.
- What waits in the south answers its rider faster, goes as far as its land reaches, and a jump on its back no longer leaves you behind (#354).

### Fixed
- The test bench's secret zone buttons stand you on the ground instead of under it.
## 0.3.0-alpha.f1 · 2026-11-27

### Fixed
- The meditations' spoken guidance plays again in the sitting after you leave the Sanctuary.

## 0.3.0-alpha · 2026-11-27

### Added
- The way-down room of the Roots carries your mastery level cut in stone, in Roman numerals, in sight of where you wake (#397).
- You now wake facing the way-down room, where that stone is (#397).
- The Outer Void: past the initial zone the land goes on, endless, with trees, lakes and a sea of lava under the ground that takes whoever digs ten blocks down (#330).
- Four biomes far out in the Outer Void: an open sea with a stilt village, a harbour and a boat to the east, a desert of dunes to the south, a mountain massif crowned by a temple to the west, and a frozen land to the north.
- Every hostile sky guardian and minion that touches you drains your spirit (4 at a time, at most once every 1.5 s).
- A new body practice, the Double Jump: one more jump in the air (#293).
- A new body practice, the Wall Jump: one more jump in the air, taken from a wall beside you (#294).
- A new practice, Walk Slowly: while you crouch on the ground, the world slows down (#340).
- The giant tree's trunk is a climb of its own: broken stretches of the stairs to jump, dig, swim or build across (#317, #328).
- Six branches leave the giant tree, each a course of moving or vanishing platforms that leads to a practice (#329).
- Projections and bosses can rise in a colour tier, Yellow or Red, stronger than the Black; an ally is drawn in inverted colours (#338).
- A new ending, at the top of the sky (#351).
- A global difficulty that grows with the Roots' mastery level (#352).
- New achievements: hold the six branch practices in one run, reach the new ending, overcome the Shadow at the highest difficulty (#353), and complete the bestiary (#360).
- The Shadow summons your friends against you, and friendly fire reaches every ally (#372).
- Wind above the crown pushes you while you are in the air (#373).
- A touch button for the body: crouch and dash share it (#377).
- On the way up, the sky and the sound run the six meditations in 40-second blocks (#380).
- A voice generator for the meditations (#381).
- Stretch, a body practice: keys, bombs and hearts on the floor within 3 blocks fly to you.
- A gift from each sky deity when it is defeated: Self-Distancing (panda), Guarding the Centre (koala), Like Water (elephant), the Shield (lion) and the Triple Jump (horse) (#357).
- Self-Distancing: intentions hurt projections ×0.5 to ×2 by how far they flew, times their size (#357).
- Guarding the Centre: every 3 s a sphere grows to 4 blocks in 1.5 s and freezes what it reaches for 3 s (#357).
- Like Water: a positive intention that hits a block leaves water there for 3 s (#357).
- The Shield: while you are in the air nothing reaches you, from the lion only (#357).
- Every being in water in the sky, and in the water of Like Water, moves at half speed (#357).

### Changed
- The shield takes the wind in the air, and the wind now blows over the Totality, the climb to the Sun, not over the tree's stars route (#373).
- The sky deities have more life: the panda 240 (10 times its former 24), then each deity double the one before, up to the horse at 3840 (#357).
- Every freeze is one family: after a freeze ends, nothing can freeze that being again for 3 s; the lion's roar and Thought Stopping included (#357).
- A challenge room's three waves run once: after the third is cleared the room stays open and does not start again.
- Every boss's health now depends on its floor and on the run's seed, so the same boss can be tougher or weaker from one run to the next (#315).
- Allies follow you through doors, climb steps, keep out of your way and stay on their floor (#327).
- The Shadow is your mirror: it has your health, uses the practices and bombs you hold, and its pace comes from the run (#339).
- The bestiary counts every variation of each projection: its three colour tiers, hostile and as an ally (#360).
- The achievements and the mastery level each one gives are listed in one register (#363).
- Pointer and menu clicks: a click in a menu always reaches its control (#356).
- Escape that leaves fullscreen no longer closes the menu (#374).
- The practice card scrolls, and closes only on a tap, never a drag (#375).
- Contextual touch controls: the buttons show when they can act and fade when not touched; one use button acts on what the hand holds (#376).
- The controls list shows only the rows of what you hold (#349).
- The Meditations practice is now Daily Meditation, with a new line about meditating every day.
- While the star heart's untouchable time lasts, a projection that touches you takes your damage, every half second.
- Self-Efficacy scares a projection once per rest: after it runs away it cannot be scared again for 5 to 10 seconds, so it turns and attacks again, bosses included.
- A finished meditation at the Roots' Sanctuary gives a tier 3 practice, never a tier 1: the chest no longer keeps a fixed practice from the tutorial.

## 0.2.9-alpha.f5 · 2026-11-25

### Changed
- The star pads above the crown no longer carry you from one to the next: you climb the route with the Triple Jump. A second Triple Jump gives a fourth jump, rising twice as high as the third, and that is the most you can hold. A cloud layer above the top of the route opens the sky when you rise through it (#325).

### Fixed
- Post-Traumatic Growth: you walk on lava for 2 seconds per copy, up to 6 seconds; then the lava burns you as usual (#341).

## 0.2.9-alpha.f4 · 2026-11-24

### Fixed
- The Leaves, the room at the top of the tree, now hold the Triple Jump: the way from the crown to the star pads and the sky is no longer closed (#316).

## 0.2.9-alpha.f3 · 2026-11-24

### Fixed
- Bosses no longer stand still while you shoot them or freeze with nothing to do: every boss now gets out of your line of fire when hit while standing still, and always moves on to its next attack (#314).

## 0.2.9-alpha.f2 · 2026-11-23

### Fixed
- The minimap's player arrow has a white border and can be seen on the dark map (#305).
- Outside a room, in the rock or a tunnel, the minimap's arrow is gold instead of black, and it is no longer cut off at the edge of the map (#305).
- The tunnels you dig more than 2 blocks tall show on the minimap as a clear light trail, also in the rock around the rooms, and the trail grows as you dig (#305).

## 0.2.9-alpha.f1 · 2026-11-23

### Added
- The minimap draws the tunnels you dig: every hole more than 2 blocks tall shows as a faint trail on its floor's map, and the trail grows as you dig (#302).

### Fixed
- A room no longer stays sealed with nothing left to fight (#301): Avoidance comes out of hiding again, a projection caught inside blocks steps free, a block can no longer be placed on a projection, and a sealed room checks itself every 2 seconds and lets go of any projection nobody can reach.
- The minimap always shows you, also between rooms, in the rock and in a tunnel (#302).
- The minimap no longer forgets the rooms you explored on a floor after a hole dug into the floor below, or after walking into a room through a dug wall (#302).

## 0.2.9-alpha · 2026-11-23

### Added
- Nineteen achievements: Beyond the Self (the state Transcendent), six for the synergies turned on for the first time, and twelve for meeting each presence (finish your first exchange with it).
- The Book of Secrets: a practice on the Roots' pedestals from mastery level 30. It opens the Recipe Book on J, in play and on the menu's Recipes tab: every potion, every meal, and what each presence takes, all read from the game's data.
- The Roots call from mastery level 50: at the start of every run, the keys, bombs, hearts, practices and chest contents on the basement floor fly to you and are taken. The Sanctuary's meditation is never pulled (#295).
- Achievements for the states of being reached for the first time (four), and for the blocks and the projections: Brick by Brick (1000 blocks placed), Many Come Home (100 projections turned to your side), and Clearing the Way (100 projections destroyed).
- Cooking a potion or a meal holds it up in both hands for a moment, with its name, as a monster's drop does (#290). Each cookable meal has its own food: a chicken drumstick for the small meal, a bowl of broth for the hearty one (#291).

### Changed
- The polarity is easier to read: the mark beside the counters is a framed bead of light (gold with a white core for a good intention, ash with an ember core for a bad one). The bomb counter takes the colour of the loaded intention, and a good intention's bomb is the white seed. On a phone, the fire button and the bomb button take that colour too.
- On the keyboard, the book download moved from B to H.
- The alembic holds a brewed flask up only when you take it out, not when it is brewed (#290).

## 0.2.8-alpha.f3 · 2026-11-22

### Fixed
- An error during play no longer freezes the game on a black screen with no menu, as after picking up the berserker heart on a phone (#287).
- A projection killed by an area attack no longer breaks the game loop: this froze the game on a black screen with no menu (#287).

## 0.2.8-alpha.f2 · 2026-11-21

### Fixed
- A broken block disappears at once on a phone, and its pieces show with it (#285).

## 0.2.8-alpha.f1 · 2026-11-21

### Fixed
- The death screen scrolls on a phone, so its button can be reached (#281).
- The completion rows show each part's real percentage.

## 0.2.8-alpha · 2026-11-21

### Added
- In a sitting, Add time lengthens it in steps of 30 seconds, 1 minute, 5 minutes and then 10 minutes, up to one hour. The part you are in keeps its end (#160).
- A new achievement, An Hour of Stillness: finish meditations for one hour in total, across runs (#160).
- Potions are types with variants: a bulb no recipe matches brews the Tincture, Cordial or Elixir of its path, flesh alone heals more the more flesh, and parts of mixed paths brew an Echo that carries a practice's effect for two sealed rooms; the Plain Tonic is left for a bulb of blocks alone (#259).
- The Folding Tincture: an easy potion (a body pattern's mind and dirt) that lets you crouch with C, R3 or a swipe down for 3 sealed rooms, as Child's Pose does (#262).
- The Stride Tonic: an easy potion (a body pattern's mind) that lets you run 45% faster with Shift, L3 or the stick at its edge for 3 sealed rooms, as Fartlek does (#263).

### Changed
- On the keyboard, C switches the crouch on and off, and Control holds it while you press it (#277).
- Taking damage knocks you back, away from its source when there is one, with a red glow on the edge the damage came from and a damage sound (#268).
- The hearts of a white bomb's blast are drawn as small red hearts that rise and turn to face you, not as red sparks (#264).
- Irimi is a tier 4 practice: the dash leaves a trail of light, hurts each projection it passes through, breaks the blocks in its way and keeps you untouchable while it lasts (#261).
- From mastery level 10 the Roots always offer Fartlek (run) on their first extra practice pedestal, and from level 25 Child's Pose (crouch) on the second, instead of a random practice (#277).

### Fixed
- A healing potion or meal is not drunk at full health, and the game says why (#260).
- Solve et Coagula converts water and lava again: the intention's position is read as the cell it is in (#256).
- A white bomb (good intentions) heals you, one heart, when you stand in its range, and its blast shows heart particles (#264).
- Kairos names the control to press to stop time and to release, on each device (#265).
- A boss turns to your side only after good intentions deal as much damage as it takes to destroy it.
- The toxic heart shows its aura as motes around you and a pulse of its two-block zone each tick; its message is shorter, and messages stay on screen as long as their length needs.
- Remember Breathing: the beam curves toward its target, so Triangulation shows three beams and the self-shot bends back to you (#257).
- Spiral Growth no longer fills the screen with Remember Breathing: its strands are thin and layered over the beam (#258).

## 0.2.7-alpha.f1 · 2026-11-20

### Fixed
- The progress panel shows only the percentage of each part, without the words after it.

## 0.2.7-alpha · 2026-11-20

### Added
- Solve et Coagula: a miracle. A positive intention that touches lava turns the connected lava (up to 256 cells) into water; a negative one turns connected water into lava, never the water you stand in.- Post-Traumatic Growth: lava never hurts you. You walk on its surface and wade through it at full speed; your intentions still go out in it.- The Transcendent state of being: with three Miracles practices, your positive intentions take the blocks around them, and hit harder for each one they take.
- Three practices for the hand, the allies and the tables: Furoshiki (two more things in your hand, the extra slots drawn dimmer), Kinship (a projection turned to your side heals a quarter heart, once per room visit) and Apprenticeship (every brew and cook heals a quarter heart; brews come out iced), in English and Spanish (#52).
- The Rebirth Draught, a new potion: drinking it asks first, then starts the run again from the first floor and keeps every practice you hold, in English and Spanish (#52).
- The flask or meal in your hand is named above the hand, with what it does; Tab shows its name, effect and duration at the top of the inventory (#52).
- Kairos: a practice that stops time. Clear rooms to charge it (it starts charged); when it is full, the miracle button (V, the D-pad up, or the clock ring on a phone) stops the world, and you mark up to five places. Release to fire five piercing intentions at once, one at each mark (#123).
- Waymark: a practice that is an extra life. A cairn on the path marks where you stand and the start of each new floor; when you would die, you return there with full hearts and everything you carry, and it is used up when it saves you (one copy, one extra life), in English and Spanish.
- Lucid Dream: a miracle. Picking up a bomb, a key or a heart lets you walk through blocks for a few seconds (more pickups add time, up to a cap), and you always come out in free space. Unbreakable blocks stay solid, in English and Spanish.
- Nine practices of the drink family, which grow with every potion or meal you drink, up to six (Nourishment, up to eight), each with its own stacks in the inventory (#110).
- New blocks: living root, cave moss, copper ore, tin ore, quicksilver ore and lead ore, in English and Spanish (#228).
- The Covenant's Light can now be given in play, after hearing a Listener's Lesson, with a gold burst and a toast (#228).
- The Mender's Thread: a promised practice (+1 heart container, a little more invulnerability after each hit) that The Mender drops once a run beside its gift; picking it up keeps the Covenant's Thread, and no toll or capture can take it (#228).
- The Mender brings back the last projection you released on its floor as an ally with a gold glow and slow gold motes (#228, #232).
- "Have you done it?": when The Gardener's or The Boatman's waiting time ends with you nearby, it asks, with Yes and Not now; Yes always gives something, and Not now costs nothing (#228, #235).
- The Leaves: a new room of the giant tree, with a ring of star stone under an open eye in its dome (#149).
- Dowsing and Eye Contact: two practices that steer intentions, one toward blocks and one toward projections. The one you gained last guides; the other is set aside, with a toast (#68).
- Three fire practices: Inner Fire (negative intentions burn, and fire hurts you half as much), Firewalking (fire never hurts you, and standing in it heals a little), and Stolen Fire (one intention in five is a fire seed that bursts). Holding three fire practices gives Hearth, which warms you when a fire bursts. In English and Spanish (#110).
- The star map: a new tab of the menu (M, View, or the Star map tab) that draws the floor you are on as a constellation of the rooms you know, with the places the presences told you of. In English and Spanish (#149).
- Two practices of the bounce, in English and Spanish: Dialectic (a rebound splits the intention in two, each at half damage, at most twice per shot) and Reframing (after a rebound the intention turns toward a projection within 8 blocks and deals 25% more). They stack with Bounce Back (#110).
- Four bomb practices, in English and Spanish: Pressure Valve (bomb radius and damage, two bombs), Controlled Burn (your blasts light the dry blocks around them, and their fire spares you close by), Bolt from the Blue (lightning from your blasts to the nearest projections) and Serendipity (luck, and a chance that a blast leaves a key, a bomb or a heart) (#110).
- New practice: Irimi, a body practice that dashes 4.5 blocks in the direction you double-tap, flick or swipe. Untouchable while it lasts, one dash in the air, cooldown 0.8 s; looking up while you dash rises (#157).
- New practices: Fartlek (hold Shift, L3 or the stick's edge to run 45% faster) and Child's Pose (hold C, R3 or swipe down on the right to crouch: fit through 1-block gaps, never fall off edges, take half contact damage; crouched you move at 45% speed) (#52).
- 62 new room layouts: arenas with low rings and benches, galleries and towers to fight from, piers and broken bridges over dry docks, canals, flooded cloisters, canal locks you open by breaking a plug, lava lakes and forges, a pool that turns lava to stone when you break its wall, crypts and catacombs in the deep circles, four new challenge rooms, two starts, three treasure rooms, two vaults and two bosses' halls. Every band of floors has at least twice as many layouts as before (#115).

### Changed
- Remember Breathing's beam is a shot first: the practices that change your shot change the beam. Dual Process and Triangulation fan it into two or three beams, Rule of Three and Spiral Growth give it strands of light, Eye Contact and Dowsing steer its rays, and Bilateral Stimulation fires one beam from each hand in turn. The Chorus and Choir synergies are removed, since the shot now reaches the beam.
- Seed codes move to v38: the same code lays out its rooms with the new and redrawn layouts (#115), and the new practices join the treasure, vault and boss draws, so its pedestals hold other practices (#110, #122, #123, #157, #52).
- Affirmation no longer aims: a positive intention that hits a block places a copy of that block beside it, in empty space inside the room (#68).
- The Gardener now asks for a living root and a tuft of cave moss, one card each, instead of a flesh part (#228).
- The Cartographer charts both the vault and the boss for the right ore, on its card and on the star map; without it, its single mark is unchanged (#228).
- The Mender now asks for two parts of different kinds on one card that names both; nothing is taken unless you say Give and both are still in your hand (#228, #233).
- The Listener's Lesson no longer gives the Covenant's Light itself: a heard Lesson opens the way to it (#149, #228).
- The Child no longer adds a Lesson in words after its gift (#149).
- The Questioning Tincture takes any ore, not only iron ore (#228).
- Seed codes move to v37: the same code grows the giant tree with the Leaves and lays the new blocks in the rock; the rooms are unchanged (#149, #228).
- 48 room layouts redrawn so their corners stay clear: no more cubes in or beside the corners where projections rise unseen or where you snag while chasing them; pillars stand on the room's cross instead (#115).

## 0.2.6-alpha · 2026-11-19

### Added
- The Boatman takes its block only when it can ferry you; in a room with no far shore it says so and you keep the block. A presence's choice card ignores a confirm in its first moment, so a double press cannot pick an answer by accident (#149).
- The Child now adds one Lesson in words to its card after its gift (#149).
- The inventory shows the Covenant pieces you hold, each with its name, the presence that gave it, a gold seam and the word promised. Nothing shows before the first piece (#149).
- The Listener's Lesson: after its gift, The Listener asks which path weighs on you, with Not now always offered, and answers in words. Its last Lesson, on floor 5, gives the Covenant's Light, so the Covenant can now be completed in play (#149).
- The Covenant, in part: The Mender, The Elder and The Witness each give one piece of it (the Thread, the Page and the Seal), kept for the run. The Light comes from The Listener's last Lesson. Once all four are held, every presence remembers you in its card (#149).
- The Child asks you to draw something small on its build card, and The Elder asks you to be still on its choice card, each with an alternative that needs no hands (#149).
- The codex: the menu lists the presences you met in this run, with what each asks and what it gives, in English and Spanish (#149).
- The idle window: after you give The Gardener or The Boatman what they asked for, it stays in its room for a seeded 30 to 60 seconds, then leaves. The length is fixed by the run's seed (#149).
- Requests from the depths: The Gardener asks you to breathe slowly, and The Boatman asks you to stand and move before the crossing. The card names the request and an always-offered alternative; Give or Keep decides, and keeping costs nothing (#149).
- The Mender, a dweller that comes to the first vault you open on floor 3, 4 or 5 (once the vault's guardian has left). It asks for one part you carry, on a Give or Keep card; Give gives a practice of quality three, or a special heart, and it stays (#149).
- The Star-reader, a dweller in a quiet room of one floor of the Tree (floors 1 to 5). It asks for a yes to its light, on a Take or Decline card: a practice of quality one or two, or a special heart. Decline keeps everything, and it stays (#149).
- The Witness, a messenger that waits in a quiet room of the ninth floor. It offers one gift: a practice of quality two, or a special heart. Take gives it and it leaves; decline keeps everything (#149).
- The Boatman, a dweller by the drowned nave of floor 3 or 4. For one block you leave on the shore, it ferries you across the deep water to the island, where its gift lies: a practice of quality two, or a special heart. It stays (#149).
- The Child, a dweller that waits on one floor of each run from floor 1, in a quiet room. It asks you to place three blocks while it watches; Take starts the build and Decline costs nothing. When three blocks are placed it gives one gift: a practice of quality one, or a special heart. It stays (#149).
- The Trickster, a messenger that waits on one floor of each run from floor 3 down, in a quiet dead end. It offers a trade: one heart for a practice of quality three. Nothing is taken unless you confirm; declining costs nothing (#149).
- The Echo: when a run ends in death, the Echo waits on the deepest floor that run reached, in the next run that reaches it, once. It asks for one part you carry and gives back a key or a bomb. Declining costs nothing (#149).
- The Wanderer, a messenger that waits on one or two floors of each run from floor 1, in a quiet room. It offers a gift: a practice of quality one, or a special heart. Nothing is taken unless you take it; declining costs nothing and it walks on (#149).
- The Elder, a dweller that waits on one floor of each run from floor 1, in a quiet room. It asks which of four paths still holds, on a choice card; it gives a practice of that path and stays. Not now costs nothing (#149).
- The Cartographer, a dweller that waits on one floor of each run from floor 1, in a quiet room. It asks whether to mark the vault or the boss, and says in words where it lies from here. It stays. Not now costs nothing (#149).
- The choice card: a presence's question with up to four answers, chosen with the arrows or the d-pad, a tap, or confirm (#149).
- The Gardener, a dweller that waits on one floor of each run from floor 1, in a quiet room. It asks for one flesh part you carry and gives nothing back; it stays where it is. Declining costs nothing (#149).
- A completion percentage: the share of the game you have done at least once (floors, bosses, achievements, practices, the bestiary, recipes and the hidden book), with each part's share. It is kept between runs, never goes down, and shows on the pause card and the death screen (#180).
- At 100% completion a final achievement unlocks, and the book can be downloaded from the pause card and the death screen (#180).
- The toxic heart now carries a toxic aura: while you hold one, every hostile projection within two blocks of you takes damage once a second, with rising soot around your feet and a soft hiss when it touches. It never breaks blocks and never hurts allies, creatures or presences, and it ends when the heart is spent (#178).
- In the Sanctuary, a finished meditation shows three choices: Receive, Sit again (the same meditation, a new length) and Choose another meditation. Sitting again does not give a second reward (#160).
- In a sitting, Add 20 seconds lengthens it, up to three times. The part you are in keeps its end (#160).
- Optional spoken guidance in the Sanctuary, in English and Spanish: the guidance lines are read aloud and never overlap. Breath cues are not spoken. Turn it on with the Voice switch (V, LB or the Voice button); it is off at first (#203).

### Changed
- The Sanctuary's reward is one per visit. Once a sitting is finished, leaving never gives the quick reward and never takes the earned one back. Leaving early still gives the quick reward when nothing is finished yet (#160).
- The practices tab, the pause card and the way-down window share the pixel art look of the achievement notice. Each practice now opens in three blocks: a teaching that carries it into everyday life, what it does in the game, and the stats it changes; every practice has its teaching in English and Spanish (#202, #223, #224).
- The lore was extended with new references and a tradition (#194, #201, #204).

### Fixed
- Symbolic Act no longer explodes blocks that were kicked: a block that falls on you while your hands are full, or a thrown block you kick later, loses its charge and does not burst (#198).

## 0.2.5.f1 · 2026-11-15

### Fixed
- The book page now advances before the player reaches the main room, so no text is missed when completing a lap (#212).
- Book page text panels now appear in the correct reading order when walking toward the Sanctuary (#214).

## 0.2.5 · 2026-11-15

### Changed
- The tutorial direction was reversed: walking forward now leads toward the Sanctuary, matching player intuition.
- The book was extended with 62 new pages covering more chapters from the author's book.
- Browsing forward through the book is no longer capped: players can walk the ring continuously to read all pages without dying or restarting.
- New teaching items added: Box Breathing, Gratitude, Grounding, Self-Compassion and Visualization.

## 0.2.4.f1 · 2026-11-14

### Added
- Six achievements: Into the Crown (enter the great tree's canopy), Down to the Roots (die on the Roots' floor), Root to Crown (dig up from the Roots to the great tree), Mind Crafter (place 1000 blocks after your first pact with the Listener), Turning Back (turn the tutorial book back a page) and The Unbreakable Floor (touch bedrock on any side) (#179).

### Changed
- The achievement notice is a small corner panel in pixel art. It leaves by itself after 5 seconds (7 for a long description) and no longer shows what the Roots gain; the description still says what the achievement does (#191).
- The tutorial was changed.
- The book was extended.

## 0.2.4 · 2026-11-13

### Added
- On a phone, a fullscreen button sits in the top bar whenever the game is not fullscreen, so you can return to fullscreen after leaving it; if the browser cannot or will not go fullscreen, a short notice says so (#161).
- A black heart: one more heart after the containers, even at full health, lost for good once spent, rarer than the blue heart (#154).
- A successful brew at the alembic names the potion it made in its notice, in English and Spanish, with the drink key (#158).
- The Roots' walls carry a book: six tutorial pages, then the first pages of a hidden book. A full lap of the ring, forward or in reverse, leafs through the pages you have reached; a run that walks every room and ends advances the page by one, and a page stone in the start room shows its number (#147).
- From the second page on, the Roots are carved in an easy layout: the same eleven rooms with their work already done, crossed on foot with no block to place or break (#147).
- Achievements: forty deeds are kept between runs, each boss destroyed and each boss turned to your side, six meditations sat to the end, the first potion brewed, the first meal cooked and four pages of the book. Each one adds a level of the Roots' mastery and a notice shows it (#147).
- The Roots grow richer as their mastery rises: more loose keys, bombs and hearts, free chests and two extra practices, an altar from level 80, and a second Boundary at 100. At level 0 the Roots start poorer; the Sanctuary chest and the way-down pedestal stay the same (#147).

### Changed
- The Roots' stone tablets are replaced by the book's panels, carved in English and Spanish (#147).
- The save keeps the Roots' page and the achievements (record version 2; a version 1 save is read and kept) (#147).
- At a descent toll each heart is its own choice: base hearts with the health they hold, and bonus hearts by type. The window shows what the choice costs before you pay, and a payment never turns into damage to base health (#155).
- A blood heart taken at full health opens one more heart container and fills it at once, instead of doing nothing; below full health it still heals over time (#146).
- Starting reach is 4 blocks, 20% less than before; Self-Efficacy, Second Brain, Grounding and Kaizen each add 1 block of reach (#162).
- The mobile drink button appears only while a flask is on top of your hand, drawn as that potion in its liquid colour in the right-thumb column above throw, and is hidden the moment the flask is drunk or put away (#159).
- Every reward is ejected away from the player instead of landing toward them, and an emptied chest disappears once it has given its reward, whether or not you collect it (#156).
- A grown friendly creature that is not an enemy shrinks one step under a warm negative shot, never below its birth size, and its one-time 7.5% growth gift applies on any floor (#102).
- Intentions show their power: more damage and more effects make them bigger, with a wider, brighter halo and a longer trail, one clear step per doubling of damage, and the phone fire button's ring thickens and glows to match (#111).

### Fixed
- The boss health bar hides when you die, reset with R or respawn, and shows again only when the boss fight resumes (#163).

## 0.2.3.f1 · 2026-11-11

### Fixed
- The Listener now searches carried items from the interaction item down, asks before taking the first monster heart, and leaves it and all other objects untouched if the offer is declined (#150).

## 0.2.3 · 2026-11-10

### Added
- The Boundary opens the Sanctuary above the Roots tutorial treasure chest as well as in vaults. Take a quick reward at once (a tier 1 or 2 practice), or sit through one of six guided meditations for a seeded duration of 20 to 40 seconds to earn a better practice (tier 3 or 4). Leaving early gives the quick reward and never a penalty; sound and calm visuals are switches inside the app (#35, #140).
- The Listener always gives a reward when offered a monster heart: a 15% chance of a health-raising practice, a 75% chance of special hearts (usually one, rarely two different kinds), or a 10% chance of two red hearts. A friendly Roots creature that reaches maximum size has its own one-time 15% chance to give a special heart (#141).

### Fixed
- A meditation no longer runs out while the game is in a hidden tab: time spent away is not counted, so a sitting always takes the time it says (#35).

## 0.2.2.f2 · 2026-11-10

### Fixed
- Sanctuary sittings now last a random 20–40 seconds, and each part shows one randomly chosen guidance phrase for up to six seconds before quiet time.

## 0.2.2.f1 · 2026-11-10

### Fixed
- Meditation sittings in the Sanctuary last 20, 30 or 40 seconds instead of minutes (#35).
- A meditation no longer runs out while the game is in a hidden tab: time spent away is not counted, so a sitting always takes the time it says (#35).

## 0.2.2 · 2026-11-10

### Added
- The Boundary opens the Sanctuary: a meditation app inside the game, with its own look, music and sounds. Take a quick reward at once (a tier 1 or 2 practice), or sit through a guided meditation of 20, 30 or 40 minutes for the better one (tier 3 or 4). Six meditations: Grounding, Gratitude, Visualization, Box Breathing, Self-Compassion and Listening to the River. Leaving early gives the quick reward and never a penalty; sound and calm visuals are switches inside the app. It replaces the Boundary's real-world missions (#35).
- The giant tree has its own leaf, branch and bark textures, and its bark changes with height so no two parts of the trunk look the same (#130).

### Changed
- Every boss on floor 0 and below now fights in a large room, and floors 6 to 9 have a new two-cell boss room, the caldera hall (#133).

## 0.2.1 · 2026-11-08

### Added
- A Graphics section on the menu, with the field of view from 70° to 100° (default 75°). It changes the view at once, is kept between sessions, and is set with the arrow keys or the mouse, the d-pad, or a drag or tap on a phone (#109).

### Fixed
- Loose cubes no longer spin endlessly in place next to another cube. A cube that lands touching another, on the edge of one, or packed tight among others in a small space now comes to rest and stays still, keeping the way it faces (#103).
- On a phone the polarity hint comes back each time three good intentions find nothing to mend on one block underground, with its turn in red. It used to show only once per run (#101).

## 0.2.0 · 2026-11-07

### Added
- Six kinds of heart: red, blue (one more heart, lost for good), stone (halves every hit while it takes them), blood (heals 3 per second, up to two hearts, until a hit), star (a heart back and 30 seconds untouchable, with its own theme) and the very rare berserker (stronger, faster and higher, short intentions, loose blocks break underfoot, shots bounce back, a frame and an echo while you hold it). The Berserker Draught (two will hearts and obsidian in the alembic) gives the same state for two rooms. Every heart that drops rolls its kind from chances each floor draws from the seed (#31).
- Dr. Launcher, a quality 3 practice of the new Miracles path, found in treasure rooms: a quick double tap of the fire control (double click, double RT, or a double tap on the bead of light) launches a bomb as a missile that flies straight and explodes on the first thing it meets. Negative intentions make it a bomb blast; positive ones a love explosion that mends blocks, heals allies, warms projections and grows creatures. Seeds changed: a new practice in the pools (v24, #59).
- A kitchen on floors 1, 3, 5 and 7 cooks a part into a meal (three cooks per run; flesh gives half a heart, other parts a heart), eaten with the drink key. A hint names the drink key when a potion or meal is made or picked up. The alembic is now one tile on the even floors; seeds changed (v22).
- Breaking a crate can drop a key, a heart or a small bomb (#6).
- A laboratory alembic on floors 2, 4, 6 and 8 brews from up to three things in your hand (a positive intention, three brews per run). The brew leaves a flask to drink with G, X or the flask button: eight potions, from instant tonics to timed draughts. The Listener speaks only once it is given a heart of a released pattern, and the Gardener once it is given a flesh (#20).
- A monster part in your hand can be given as the toll to go down on floors 0 to 4 (#8).
- Lava in the rock between floors 5 to 9: a few pockets from floor 5, more from 6, a sheet on floor 8 that covers the whole floor. It sits off the way down, and digging into it sets it flowing; the toll stays the safe way. Seeds changed (v25).
- The sky realm: climbing to the top of the giant tree carries you to a second world above it, where nothing takes your health. Its tree holds five halls, one per deity (panda, koala, elephant, lion and horse); each deity has its own attacks and hindrances, is won with many positive intentions, and opens its floor's way up. Above the crown rises Totality, with its updraft, the Earth and the Sun, and the horse's gift, the Triple Jump.
- Minions in the sky: each deity's floor spawns its herd (little pandas, koalas, young elephants, the pride and the herd). They move as their animal does and hinder without hurting; enough positive hits turn one into an ally that holds a platform, clears a wild one, carries you a short way or helps you win the deity.
- A ring of procedural mountains round the giant tree: a wide plain, rugged walls with three passes, peaks as tall as the tree and a trail of steps up each ridge, so the grass no longer ends in a square hanging in the sky. Seeds changed (v26, #10).
- A test bench for testers: open the game with `?test` for a panel that jumps to any floor or to the sky, refills spirit and shows a frames-per-second counter, with every button running a real game path.

- The Boundary keeps the vault's centre practice: walk up to it and it asks one real-world mission (write a sentence, a message or a letter, draw, or breathe for 30 seconds). Yes after 30 seconds or more gives a tier 3 or 4 practice; a quicker Yes, or No, gives tier 1 or 2. Either answer releases the Boundary (#35).

### Fixed
- Resonance had no visible effect. Now each other intention in flight in the room adds 1% damage to the intention you fire.
- Distraction and Noise now fly at eye height and attack: they stop, swell and flare their eyes, dart through where you stood and rest, so their touch can finally land; allied ones keep you company and dart at your foes (#21).
- Flying creatures (Wonder, Chirper and the other hoverers) stay up instead of sinking to the floor, climb steps, stay under the ceiling and turn off walls instead of pressing on them (#21).
- The part leaves your hand with a visible handover when you give it to the Listener (#43).
- The Boundary asks its mission when you walk up to it, not only at the chest (#40).
- Presences have a body you cannot walk through, and they answer what you bring: they name it and say whether it is what they wait for. A laboratory is placed on every laboratory floor, even when the first room chosen has no room for it.
- Open chest lids no longer clip through the chest body or its padlock (#4).
- Locked doors open when you touch them, not from across the room (#5).
- Enemy attacks that deal damage warn in yellow and hit red: the warning is yellow until the blow lands, then the live marks and shots are red. Particles, decoration and attacks that cannot hurt stay pale blue-white, so a blow no longer looks like dust (#47).
- Craving (Ansia) no longer flickers where its socket meets its top, its breathing no longer jumps every few seconds, and its wind no longer clicks as it starts (#46).
- Remember Breathing's beam and One Clear Cut now reach the laboratory's alembic, so three fed items brew as they do with a shot (#44).
- Mouse look ignores the first move after the pointer locks, and caps a single very large move, so a jump there no longer turns the view (#19).
- The game no longer freezes on the main menu in Firefox when you press Start: its sound positioning uses the calls Firefox supports.
- Placing a block into a doorway or at the world's edge is refused with a sound, instead of throwing the block back at you.
- Placing a block next to a wall, ledge or corner no longer throws it: if you stand a little in its cell you are nudged out and it goes down; if you stand deeper in, it waits in your hand until you step clear.
- A loose cube that spins fast in place for a second gets an upward push; if it still spins in place after the third push, it vanishes (#42).
- Art Therapy heals a quarter heart instead of a full one, once per room and in four rooms per floor at most (#57).
- Art Therapy spends its room and its floor count only when it actually heals: a structure built at full health does not use them up, and the Spanish description no longer says it heals a whole heart (#78).

### Changed
- The Listener never heals. Once it is given a heart, it drops one to three pickups (hearts, bombs or keys, weighted: a heart 40%, a bomb 35%, a key 25%; one, two or three at 50%, 35% or 15%) and leaves at once; a run can meet a Listener on each of the five Tree floors (#65, #77). Seeds changed (v23).
- Every hostile projection (the voices you fight) has twice its health, so a fight with the same intentions takes about twice as long. Bosses and creatures are unchanged (#45).

## 0.1.2 · 2026-10-31

### Fixed
- The Listener gives its reward when you bring it a heart: a quarter heart when you are hurt, and at full health a heart that waits on the floor beside it. The part leaves your hand with a visible handover (#43).

## 0.1.1 · 2026-10-31

### Added
- A kitchen on floors 1, 3, 5 and 7 cooks a part into a meal (three cooks per run; flesh gives half a heart, other parts a heart), eaten with the drink key. A hint names the drink key when a potion or meal is made or picked up. The alembic is now one tile on the even floors; seeds changed (v22).
- Breaking a crate has a 30% chance to drop a key, a heart or a small bomb (#6).
- A laboratory alembic on floors 2, 4, 6 and 8 brews from up to three things in your hand (a positive intention, three brews per run). The brew leaves a flask to drink with G, X or the flask button: eight potions, from instant tonics to timed draughts. The Listener speaks only once it is given a heart of a released pattern, and the Gardener once it is given a flesh (#20).
- A monster part in your hand can be given as the toll to go down on floors 0 to 4 (#8).

- The Boundary keeps the vault's centre practice: walk up to it and it asks one real-world mission (write a sentence, a message or a letter, draw, or breathe for 30 seconds). Yes after 30 seconds or more gives a tier 3 or 4 practice; a quicker Yes, or No, gives tier 1 or 2. Either answer releases the Boundary (#35).

### Fixed
- The Boundary asks its mission when you walk up to it, not only at the chest (#40).
- Presences have a body you cannot walk through, and they answer what you bring: they name it and say whether it is what they wait for. A laboratory is placed on every laboratory floor, even when the first room chosen has no room for it.
- Open chest lids no longer clip through the chest body or its padlock (#4).
- Locked doors open when you touch them, not from across the room (#5).

### Changed
- The laboratory's alembic is two tiles side by side, drawn as a laboratory apparatus; laboratory seeds changed (#20).
- The blade practice is named **Cut Ties with Toxic Relationships**; its description covers substances, food and technology too (#7).
- Friendly creatures grow when a warm love shot reaches them: each shot adds a quarter of their size, up to three times their size, and the hitbox and the way they can pass grow with them (#51).
- You start with two hands: you carry two blocks instead of one. Second Brain adds one more block to what you carry, and Letters from a Stoic adds three more (#50).
- A crate's chance to drop a key, heart or small bomb is set per floor, between 10% and 30% (it was 30% on every floor), drawn once from the seed: the same seed gives each floor the same chance (#48)
