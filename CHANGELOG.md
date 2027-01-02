# Changelog

What changed in each version of THE ROOTS, for players and testers. Every pull request that merges into `develop` adds one fragment to [docs/changelog.d/](docs/changelog.d/README.md) and never edits this file; a release merges the fragments into the version's section (`npm run changelog:release -- <version>`) and publishes it with the tag. The process is in [docs/process/GITFLOW.md](docs/process/GITFLOW.md#changelog).

Changes to the tutorial and to the book are listed without their content, so nothing is spoiled: a line says only that the tutorial or the book was changed or extended.

## Table of Contents

- [Unreleased](#unreleased)
- [0.7.8 · 2027-01-02](#078--2027-01-02)
- [0.7.7 · 2027-01-02](#077--2027-01-02)
- [0.7.6.f1 · 2027-01-01](#076f1--2027-01-01)
- [0.7.6 · 2026-12-31](#076--2026-12-31)
- [0.7.5 · 2026-12-31](#075--2026-12-31)
- [0.7.4 · 2026-12-30](#074--2026-12-30)
- [0.7.3 · 2026-12-30](#073--2026-12-30)
- [0.7.2 · 2026-12-30](#072--2026-12-30)
- [0.7.1 · 2026-12-29](#071--2026-12-29)
- [0.7.0 · 2026-12-28](#070--2026-12-28)
- [0.6.1 · 2026-12-27](#061--2026-12-27)
- [0.6.0.f3 · 2026-12-25](#060f3--2026-12-25)
- [0.6.0.f2 · 2026-12-25](#060f2--2026-12-25)
- [0.6.0.f1 · 2026-12-25](#060f1--2026-12-25)
- [0.6.0 · 2026-12-23](#060--2026-12-23)
- [0.5.5-beta · 2026-12-18](#055-beta--2026-12-18)
- [0.5.4-beta.f1 · 2026-12-16](#054-betaf1--2026-12-16)
- [0.5.4-beta · 2026-12-15](#054-beta--2026-12-15)
- [0.5.3-beta.f2 · 2026-12-15](#053-betaf2--2026-12-15)
- [0.5.3-beta.f1 · 2026-12-14](#053-betaf1--2026-12-14)
- [0.5.3-beta · 2026-12-14](#053-beta--2026-12-14)
- [0.5.2-beta · 2026-12-12](#052-beta--2026-12-12)
- [0.5.1-beta.f4 · 2026-12-12](#051-betaf4--2026-12-12)
- [0.5.1-beta.f3 · 2026-12-12](#051-betaf3--2026-12-12)
- [0.5.1-beta.f2 · 2026-12-12](#051-betaf2--2026-12-12)
- [0.5.1-beta.f1 · 2026-12-12](#051-betaf1--2026-12-12)
- [0.5.1-beta.1 · 2026-12-12](#051-beta1--2026-12-12)
- [0.5.0-beta.1.f1 · 2026-12-12](#050-beta1f1--2026-12-12)
- [0.5.0-beta.1 · 2026-12-12](#050-beta1--2026-12-12)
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

Pending changes live as fragments in [docs/changelog.d/](docs/changelog.d/), one file per issue. A release merges them into a version section below (`npm run changelog:release -- <version>`).

## 0.7.8 · 2027-01-02

### #1506 — Share a direct link to Sanctuary

- Open the existing Sanctuary immediately in a valid new game, skipping the dream, through `?meditation=1`; choose the usual meditation or quick reward, then resume normal gameplay.
- Existing runs are protected by the same replacement confirmation. The opened chest and its reward are checkpointed together; secret meditation unlocks and ordinary gameplay are unchanged.

#### Deployment notes

No deployment action required. The link accepts the existing language parameter; no generation or save format change.

### #1500 — Make friendship and positive intentions part of the public description

- Documented Undertale as a strong inspiration and the design goal of gaining greater strength through friendship and positive intentions, with consistent English and Spanish press and search descriptions.

#### Deployment notes

No deployment action required.

## 0.7.7 · 2027-01-02

### #1484 — Lucid Dream no longer leaves you in lava or under water

- **Safe end of the flight (src/game/phase.ts)**: when Lucid Dream ends inside a block, in lava or under water, it takes you to the nearest free spot that is neither under water nor under lava.

Issue: https://github.com/yeagob/sotano/issues/1484

#### Deployment notes

No deployment action required.

### #1483 — The second copy of Receiving Insight shows

- **Receiving Insight (src/render/insight.ts)**: with two copies, every ray is thicker, lasts longer and forks into smaller rays. A bomb with nobody near lights six rays instead of four. Damage and healing do not change.

Issue: https://github.com/yeagob/sotano/issues/1483

#### Deployment notes

No deployment action required.

### #1482 — Practices say what each copy gives

- **Practice detail (src/game/practice-card.ts, src/game/hud.ts)**: with two or more copies of a practice, the inventory shows what it does on its own and a new paragraph for each extra copy with what that copy adds.
- **Pickup card (src/game/practice-card.ts)**: taking another copy shows what that copy adds.
- **Chain of Favors (src/content/items/habitstack.ts)**: its text now gives the 3×3 square of the first copy; the second copy's paragraph gives the 5×5.

Issue: https://github.com/yeagob/sotano/issues/1482

#### Deployment notes

No deployment action required.

### #1481 — Creatures of other floors wait for you

- **Other floors (src/entities/enemies.ts, src/game/game.ts)**: only the creatures of the floor you are on move, fight and take damage. Those of any other floor stay frozen, with their waves, until you come back, even when you are close to the ceiling of the floor below.
- **Notices (src/game/game.ts)**: an ally on another floor no longer turns hostile, and no notice comes from there.

Issue: https://github.com/yeagob/sotano/issues/1481

#### Deployment notes

No deployment action required.

### #1480 — The Shadow is a true clone of the player

- **Every statistic copied (src/clone/)**: on floor 9, the Shadow takes the player's health, statistics, practices, synergies, weapon, bombs and the blocks in hand, and runs them through the same code as the player.
- **The same defences**: it has the player's invulnerability after a hit, dash and shields, and its health is now equal to the player's instead of double.
- **Cubes and objects**: it picks up, throws and kicks cubes, kicks lit bombs back, and takes hearts, bombs and keys from the floor.
- **A new mind (src/clone/brain.ts)**: it aims with lead and a human error, dodges shots by stepping aside, jumping, ducking or dashing, looks for hearts when it is hurt, avoids lava, drops and bombs, and finds its way around cover.
- **Unchanged**: its summons, the ending of standing still beside it, and the Shadow on the player's side.

#### Deployment notes

No deployment action required. Saves and world generation do not change.

### #1479 — One clear window for every toll

- **Scroll bar (src/game/scroll-bar.ts)**: the toll shows a wide gold scroll bar when the list or the text does not fit, on desktop and on phones. It can be dragged.
- **Toll of things (src/game/hud.ts, src/game/interface.css)**: giving blocks, parts, keys, bombs or hearts uses the same window as giving practices. The message, what you have chosen and both buttons are always in view.

Issue: https://github.com/yeagob/sotano/issues/1479

#### Deployment notes

No deployment action required.

### #1475 — A cleared room opens all its doors

- **Doors (src/game/game.ts)**: in a room with nothing left to fight, every door opens, even the one shared with a room whose fight is unfinished. That fight shuts its doors again when you go back in. Locked doors still need their key.
- **Strays (src/game/game.ts)**: a projection left in the room next door comes back to its own room when you are shut in there, so a room never stays shut with nobody in it.

Issue: https://github.com/yeagob/sotano/issues/1475

#### Deployment notes

No deployment action required.

### #1471 — Receiving Insight stacks at most twice

- **Receiving Insight (src/content/items/boltfromtheblue.ts)**: you can hold at most two copies. With two, it stops appearing until you lose one.
- A run in progress with more than two copies keeps two when it continues.

Issue: https://github.com/yeagob/sotano/issues/1471

#### Deployment notes

No deployment action required.

### #1470 — The toll says what each practice does

- **Practice toll (src/game/hud.ts, src/game/interface.css)**: when the way down asks for practices, a paragraph shows what the last selected practice does, so you can read it before giving it away.

Issue: https://github.com/yeagob/sotano/issues/1470

#### Deployment notes

No deployment action required.

### #1469 — The lava of an allied boss's room turns into water

- **Calm pools (src/world/calm-lava.ts)**: when the room of an allied boss becomes a home, each lava pool in it turns into water as the home reaches it. It stays water.

- **No blink while it unfolds (src/render/ally-home.ts)**: the wall torches now go out sooner as the home spreads, so the room no longer darkens for a moment.

Issue: https://github.com/yeagob/sotano/issues/1469

#### Deployment notes

No generation or save-format change. No deployment action required.

### #1466 — The Speed stat shows a sneaker

- **Speed icon (src/game/stat-glyphs.ts)**: the Speed stat now shows a sneaker wherever its icon appears.
- The book was changed.

Issue: https://github.com/yeagob/sotano/issues/1466

#### Deployment notes

No deployment action required.

### #1465 — Ten allies follow you at most

- **Allies (src/enemies/retinue.ts, src/entities/enemies.ts)**: at most ten allies follow you. The first three you make on a floor always do; the other places go to the strongest ones of that floor, by health and tier damage. The rest stay in their rooms, and the strongest of them comes back to you when you lose a follower.
- **Wide allies (src/entities/enemies.ts)**: one as wide as the Tribunal no longer stays out because the others fill the entrance of a small room. It comes in after 8 seconds at the latest.

Issue: https://github.com/yeagob/sotano/issues/1465

#### Deployment notes

No generation or save-version change. Saved runs gain an optional order for each ally; older runs keep loading and take the order of their saved list. No deployment action required.

### #1460 — Jump closes the information panels

- **Input (src/game/game.ts)**: the wall panel reader and the information cards also close with jump: Space on the keyboard, A on the gamepad. That press does not make the player jump.

#### Deployment notes

No deployment action required.

### #1459 — Presences answer again to a positive intention

- **The Boundary (src/game/game.ts)**: after "not now", a positive intention opens its meditation again, with no need to leave and come back.
- **Every Presence (src/game/game.ts)**: a positive intention restarts the interaction, also with the Presences in their homes.

Issue: https://github.com/yeagob/sotano/issues/1459

#### Deployment notes

No deployment action required.

### #1457 — See how many times you have completed each meditation

- **Progress of each meditation (src/game/meditation-view.ts)**: in the Sanctuary, each meditation's light grows with every time you complete it, and a ring of three arcs fills, one arc per time, up to three.

Issue: https://github.com/yeagob/sotano/issues/1457

#### Deployment notes

No deployment action required.

## 0.7.6.f1 · 2027-01-01

### #1456 — A broken door at home stays open

- **The closed doors of the first room (src/game/game.ts)**: when a bomb breaks one of them, it appears open in every later run.

Issue: https://github.com/yeagob/sotano/issues/1456

#### Deployment notes

No deployment action required. The save record gains the optional list `brokenGates`, without a version change. World generation does not change. Doors broken before this version were not recorded: they must be broken once more.

**Rollback:** promote the 0.7.6 deployment in Vercel. It ignores the list and both doors start closed again.

## 0.7.6 · 2026-12-31

### #1449 — More broken stairs and more jumps in the trunk

- **Giant tree (src/world/tree.ts)**: the four flights of the trunk are more broken, with runs of single-block footholds to hop. They can still be climbed with no practice, without breaking or placing a block.

Issue: https://github.com/yeagob/sotano/issues/1449

#### Deployment notes

No generation raise. New runs save `treeLayout.parkourStairs`; runs in progress keep their stairs. An older build ignores the new flag.

### #1448 — Allies always follow you through doors

- **Allies (src/entities/enemies.ts)**: once a floor's boss is overcome or on your side, its allies still come through doors with you. In a calm room they stand and face you. The boss stays in its own room.
- **Floors 6 to 9 (src/game/game.ts)**: allies no longer turn hostile when you leave their room; they follow you there too. The boss still does.

Issue: https://github.com/yeagob/sotano/issues/1448

#### Deployment notes

No generation or save-format change. No deployment action required.

### #1447 — Every place in every room can be reached on foot

- **Rooms (src/content/floors, src/content/rooms.ts)**: on floors 1 to 9 you can get everywhere without breaking or placing a block, also onto the walls and to the projections behind them. About 370 rooms gained steps, blocks that stick out of the walls as stairs, or open arches where plugs of dirt shut the way.
- **Floors (src/world/floor.ts)**: roots, chests, laboratories and kitchens no longer block the only way to a place. Rooms no longer have to ask you to build, so any room can come out on any branch.

Issue: https://github.com/yeagob/sotano/issues/1447

#### Deployment notes

World generation goes from 71 to 72. Runs in progress are kept: they wake at the foot of the giant tree with their practices, allies and progress, and the world is rebuilt. No save format change.

### #1444 — Furnished castle interiors

- **Castles (src/content/hall-pieces.ts, src/world/trims.ts)**: the chambers of the diamond castle, the ice temple, the mountain temple and the harbour houses have rugs, wall cloths, shelves, niches, shields and pots, with a different character from one chamber to the next.
- **Drawing (src/render/chunks.ts)**: the furnishings add no draw calls and are only drawn close to the player.

Issue: https://github.com/yeagob/sotano/issues/1444

#### Deployment notes

None. The world, the saves and the generation do not change.

### #1443 — Allies keep fighting at your side

- **Allies (src/entities/enemies.ts)**: once a floor's boss was overcome or on your side, every ally of that floor stood still even with hostile projections in the room. They now fight them, with the same look and movements, and stand facing you again when none is left.

Issue: https://github.com/yeagob/sotano/issues/1443

#### Deployment notes

No generation or save-format change. No deployment action required.

### #1441 — A peaceful way up the trunk

- **Giant tree (src/world/tree.ts)**: the trunk can be climbed without breaking or placing a block. Each missing step keeps a one-block foothold, and the earth in the fourth flight leaves its outer edge open.

Issue: https://github.com/yeagob/sotano/issues/1441

#### Deployment notes

No generation raise. New runs save `treeLayout.peacefulStairs`; runs in progress keep their stairs. An older build ignores the new flag.

### #1439 — Decorated giant tree and castles

- **Giant tree (src/world/trims.ts, src/content/landmark-trims.ts)**: flowering ivy winds up the trunk, and the bark has ribs, knots, fungus, hanging roots and patches of other tones.
- **Castles**: the diamond castle, the ice temple, the mountain temple and the harbour have cornices, corner stones, arches and details of their own, such as banners, icicles, snow, ivy, bunting and nets.
- **Drawing (src/render/chunks.ts)**: the details add no draw calls and are only drawn near the player.

Issue: https://github.com/yeagob/sotano/issues/1439

#### Deployment notes

None. The world, the saves and the generation do not change.

### #1437 — Always a way to the boss without breaking a block

- **Floors (src/world/floor.ts)**: on floors 1 to 9 there is always a way from the start to the boss that can be walked without breaking or placing a block. It never needs the vault's key. Rooms that ask you to break stay on the other branches.

Issue: https://github.com/yeagob/sotano/issues/1437

#### Deployment notes

World generation goes from 70 to 71. Runs in progress are kept: they wake at the foot of the giant tree with their practices, allies and progress, and the world is rebuilt. No save format change.

### #1434 — The Path of Peace

- **A new achievement (src/content/achievements.ts)**: The Path of Peace, for reaching any ending without ever switching to negative intentions. It takes the place of A Little Longer.
- **Runs already started (src/game/game.ts)**: they do not count for it, because they do not know whether you switched before. Any new run does.

Issue: https://github.com/yeagob/sotano/issues/1434

#### Deployment notes

Players who had A Little Longer keep it in their history, and their mastery drops one level until they earn the new achievement. No generation or save-format change. No deployment action required.

### #1433 — Richer rooms with worn blocks, plants and arches

- **Blocks (src/content/tile-variants.ts, src/world/mesher.ts)**: walls and floors below the house mix stones of another tone, worn stones and moss, ash or frost at their edges.
- **Doors (src/render/tile-variants.ts)**: the plain door frame takes the colour of each floor.
- **Details (src/render/ambience-props.ts)**: grass, mushrooms, vines and rubble suit each part of a floor. Only the details of near rooms are drawn.
- **Architecture (src/render/carvings.ts)**: chosen rooms have door arches, corner posts and carved pillars.

Issue: https://github.com/yeagob/sotano/issues/1433

#### Deployment notes

None. The world, the saves and the generation do not change.

### #1418 — Floor 7 grows to 70 rooms of its own

- **Floor 7 (src/content/floors/f7.ts)**: 31 more rooms, 70 in all. Among them a river that runs over a door, a hill cut in two by lava, two glass ships stuck in a burning lake, a giant lying across the room, a serpent whose back is a stair, and a pit and a pyramid with the same shape.
- **Fewer rooms seen twice**: about 4 in 10 fighting rooms of the floor were also in the run before, down from 6.
- **After the room review**: `inner-court` has a corner that may hold something, `black-heart` and `candle-rows` have blocks to dig by the side doors, the rune of `ember-rune` can be read from the door, and `broken-bridges` has a new plan.

Issue: https://github.com/yeagob/sotano/issues/1418

#### Deployment notes

Part of the world generation raise of #1418. No deployment action required.

### #1418 — The eighth floor has 82 rooms of its own

- **Thirty-five more rooms (src/content/floors/f8.ts)**: a field of burning pillars, an empty throne, a round well, a ship aground, a buried temple, a glacier in steps, a hall of busts, a table you walk under, stairs that only go one way and more.
- **Fewer repeats between runs (src/content/floors/f8.ts)**: fewer than half of the rooms of a run were also in the run before.
- **Sixteen earlier rooms improved (src/content/floors/f8.ts)**: the last fire has a shelter of ice, the jaws have upper teeth, four rooms gain a nook, and there is earth to build with wherever a door asks for it.

Issue: https://github.com/yeagob/sotano/issues/1418

#### Deployment notes

No deployment action of its own. It ships with generation 70 (#1418).

### #1418 — Floor 9 has ninety-four rooms of its own

- **Floor 9 (src/content/floors/f9.ts)**: thirty-eight more rooms, among them a mammoth held in the lake, a hand that comes up through it, a stopped clock, a throne between two canals of lava and a fall of black glass with a room behind it. A run shows fewer than half of the floor's rooms.
- **Clearer rooms**: eighteen rooms of the floor were redrawn after a review of every one, so that each shows what it is, gives something to do and leaves blocks at hand where they are needed. Four more got stone beside the doors that had none.

Issue: https://github.com/yeagob/sotano/issues/1418

#### Deployment notes

It changes what floor 9 builds for a seed, inside generation 70 (#1418). No other deployment action required.

### #1418 — Ten more rooms for floors 1 and 2

- **Floor 1 (src/content/floors/f1.ts)**: ten more rooms, thirty-four in all, among them a toy castle, a lamp that fell through the floor and still burns, a store buried in earth and a stair with its cupboard boarded up.
- **Floor 2 (src/content/floors/f2.ts)**: ten more rooms, thirty-four in all, among them the gears of a clock, a fallen statue that works as a bridge, a theatre in the attic and a crater burnt by lightning.
- **Rooms made better**: eight rooms of these floors have more to do, among them a hearth still lit inside the chimney, a crack you can go down and a safe behind the ticket counter.

Issue: https://github.com/yeagob/sotano/issues/1418

#### Deployment notes

No deployment action required beyond generation 70 (#1418).

### #1418 — Every room is played automatically

- **Automatic player (tests/rooms-played.test.ts)**: crosses every room and version, checks that nothing traps the player, that nooks can be reached and that liquids hold still, and rejects near copies. `npm run rooms -- 7` runs it on one floor; `--live` adds the real game with projections and `--shots` two pictures of each room.

Issue: https://github.com/yeagob/sotano/issues/1418

#### Deployment notes

No deployment action required.

### #1418 — Five hundred rooms for the floors below the house

- **Rooms (src/content/floors)**: floors 1 to 9 now draw from 500 rooms of their own, more the deeper they are.

Issue: https://github.com/yeagob/sotano/issues/1418

#### Deployment notes

World generation goes from 69 to 70. Runs in progress are kept: they wake at the foot of the giant tree with their practices, allies and progress, and the world is rebuilt. No save format change.

### #1415 — Every seed can start

- **The Wanderer's camp (src/world/presence-homes.ts)**: in a few very rare seeds the camp landed on the port village and the run could not start. The camp now takes the next level spot beside its road. All other seeds keep the same world.

Issue: https://github.com/yeagob/sotano/issues/1415

#### Deployment notes

No generation or save-format change. No deployment action required.

### #1414 — Faster look on mobile, look sensitivity and aim assist

- **The view turns faster on mobile (src/input/bindings.ts)**: half a turn takes one drag instead of two.
- **A look sensitivity slider (index.html)**: in Options, Controls, from 50 % to 200 %, for mouse, gamepad and touch.
- **Aim assist on mobile and gamepad (src/combat/aim-assist.ts)**: the view slows over a projection, and a shot that would just miss leaves toward it. The mouse has none.

Issue: https://github.com/yeagob/sotano/issues/1414

#### Deployment notes

No deployment action required. The sensitivity is an optional field of the settings kept on the device; older settings keep working.

### #1405 — The home of the last room stands before it falls apart

- **The last home (src/game/game.ts)**: with all nine bosses on your side, the Shadow's home now unfolds and stands for six seconds, then folds, and only then the room falls apart toward floor 10. Before, the room fell apart at once and the home was never seen.

Issue: https://github.com/yeagob/sotano/issues/1405

#### Deployment notes

No generation or save-format change. No deployment action required.

### #1397 — Floor 9 has its own rooms: the frozen lake

- **Floor 9 (src/content/floors/f9.ts)**: the floor goes from one room of its own to 56, among them a frozen waterfall, a boat held in the ice, a wave stopped in the air, a tower that stands out of the lake and a mill wheel. A run shows about half of them, so two runs do not look the same. The floor keeps only the shared layouts that suit it.
- **Versions**: four rooms can appear in a second state, such as an igloo with its dome fallen in.
- **Heights and nooks**: rooms go from two blocks below the floor to seven above it, and about one in three has a far, high or sunken spot that may hold something.

Issue: https://github.com/yeagob/sotano/issues/1397

#### Deployment notes

It changes what floor 9 builds for a seed, inside generation 69 (#1383), which it does not raise. No other deployment action required.

### #1396 — Floors 3 and 4 have rooms of their own

- **Floor 3, the flooded cloister (src/content/floors/f3.ts)**: thirty-eight rooms with water below, level with and above the floor: baths in cascade, a pool with a dry well, tanks you can break open, columns over deep water, a channel overhead and a bridge above the doors. Three rooms have a second version.
- **Floor 4, the counting house (src/content/floors/f4.ts)**: forty rooms at a giant's scale: a balance over a pit, an abacus, a table you can walk under or climb, a strongroom entered from above, slabs that hang at six heights, a press screw to climb and a mine face. Three rooms have a second version.
- **Shared rooms**: each of these floors keeps only a few of the layouts it shared with the others.

Issue: https://github.com/yeagob/sotano/issues/1396

#### Deployment notes

Part of generation 69 (#1383). No other action required.

### #1395 — The eighth floor has 47 rooms of its own

- **Thirty-one more rooms (src/content/floors/f8.ts)**: a fallen mask with lava in its eyes, three stones across a river of lava, a maze of ice, a black lake with a tower, a tower with its stair wound round it, a pyramid, a dug burrow and more. A run of this floor now almost never shows the same room twice.
- **Second versions (src/content/floors/f8.ts)**: eleven rooms have another version, with lava where there was a ditch, stones on the other side or another hollow pillar.
- **Fewer shared rooms (src/content/floors/f8.ts)**: only six shared rooms are left on the floor, three of them challenges.

Issue: https://github.com/yeagob/sotano/issues/1395

#### Deployment notes

No deployment action of its own. It ships with generation 69 (#1383).

### #1395 — The eighth floor has its own rooms

- **Fifteen new rooms (src/content/floors/f8.ts)**: the ten steps down now has sixteen rooms that no other floor has: a great mask with burning eyes, a frozen fall with a hollow behind it, an ice slide that ends at lava, a bridge above a bridge, a stair of ten steps and more.
- **Fewer shared rooms (src/content/floors/f8.ts)**: the floor keeps only twelve of the rooms it shared with other floors.
- **Ice pillars (src/content/floors/f8.ts)**: pillars in the cold rooms of this floor are made of ice.

Issue: https://github.com/yeagob/sotano/issues/1395

#### Deployment notes

No deployment action of its own. It ships with generation 69 (#1383).

### #1394 — The cellar under the house and the broken tower

- **Floor 1 (src/content/floors/f1.ts)**: twenty-four new rooms, among them a coal chute, a waiting hall whose floor fell in, a dry well, a bricked-up door at the top of a stair a root that works as a bridge, a flooded pantry, an old platform and the hall clock fallen through the floor.
- **Floor 2 (src/content/floors/f2.ts)**: twenty-four new rooms, among them a hanging bell over a drop, a bell that fell through, a stair that ends in the air, flying arches a loft with half its floor gone, a carillon over a pit, a drawbridge and a water tank in the roof.
- **Second versions**: eight of these rooms have another version, such as the same cistern full or dry.
- **Heights and nooks**: more climbing, more ways down, and far corners marked with a pale stone that may hold something.

Issue: https://github.com/yeagob/sotano/issues/1394

#### Deployment notes

No deployment action required beyond generation 69 (#1383).

### #1393 — Floor 7 has more than twice as many rooms of its own

- **Floor 7 (src/content/floors/f7.ts)**: 23 more rooms, 39 in all. Among them a stair of glass that floats over lava, raised canals, terraces with pools, a kiln you can look into, a broken ridge across a lake of fire and a wall bent between water and lava.
- **Two versions**: nine of them have a second one, such as the moat full of water or the river gone dry.
- **No repeats**: over 24 seeds, no fighting room of the floor came out twice in the same run.

Issue: https://github.com/yeagob/sotano/issues/1393

#### Deployment notes

Part of world generation 69 (#1383), which is raised once for the whole release. No deployment action required.

### #1393 — Floor 7, where two rivers meet, has its own rooms

- **Floor 7 (src/content/floors/f7.ts)**: fifteen new rooms join the first one: a dam of water above a river of lava, a canal that runs over a lake of fire, a ferry landing, a heated bath floor, a glass wood to climb, stone steps in the lava and more. Most have more than one way across.
- **Corners that may hold something**: fourteen of the sixteen rooms have a marked spot that is far, high or sunken.
- **The scorched bank is easier to read**: its steps and walls are now amber glass instead of black stone.
- **Fewer shared rooms**: the floor keeps only five of the layouts it shared with other floors, apart from its start, treasure and boss rooms.

Issue: https://github.com/yeagob/sotano/issues/1393

#### Deployment notes

Part of world generation 69 (#1383), which is raised once for the whole release. No deployment action required.

### #1392 — More rooms in the sunken garden and the burning city

- **Floor 5 (src/content/floors/f5.ts)**: twenty-two more rooms, fifty in all: a giant watering can still pouring, a hedge spiral and a hedge maze you can walk over, a hand out of the bog, tulips of fire, a web of paths over the embers, a warren under the lawn and one last island of grass.
- **Floor 6 (src/content/floors/f6.ts)**: twenty-six more rooms, fifty-eight in all: a cannon aimed at the door, a stone dragon that pours lava, a cage over the fire, a broken dome, a chimney to climb, a bridge with houses, a street of steps, a catapult never fired and the last bedroom.

Issue: https://github.com/yeagob/sotano/issues/1392

#### Deployment notes

No deployment action required beyond the shared generation 70 of #1418.

### #1392 — Ten rooms of floors 5 and 6, better drawn

- **Floor 5 (src/content/floors/f5.ts)**: the scarecrow stands between two fires and can be climbed; the fire beds have gaps to hop through and one end that does not burn; the dry canals, the garden wall and the water gate always give enough blocks to cross, and the last lawn enough to reach its tree.
- **Floor 6 (src/content/floors/f6.ts)**: the barracks have bunks two high and a fire; the empty keep has a broken outer wall to climb and two braziers in its yard; the portcullis hides the guard's bench; the dolls' house has a gable and a lit hearth.

Issue: https://github.com/yeagob/sotano/issues/1392

#### Deployment notes

No deployment action required beyond the shared generation 70 of #1418.

### #1392 — New rooms in the sunken garden and the burning city

- **Floor 5 (src/content/floors/f5.ts)**: twenty-eight rooms of its own, with pillars that climb out of black pools, an arbour to walk on, dry canals, a fountain that still holds water, terraces that go under, giant pots, an aqueduct, toadstools to climb, a sundial and the first cracks of lava. Four of them can also be found flooded. In the bog, steps and platforms are now mossy and stand out from the walls.
- **Floor 6 (src/content/floors/f6.ts)**: thirty-two rooms of its own, with roofs to cross, gates and rampart walks, ditches of fire, a drawbridge that is gone, a foundry, a keep with nobody inside, a tunnel under a wall, a market, beacons and a model of the city with streets of lava. Three of them have a second version. Walls and stairs stand out better from the brick.
- **Less repetition**: each floor now has more rooms of its own than one run can use.
- **Nooks**: most of these rooms have a high, sunken or hidden corner that may hold something.

Issue: https://github.com/yeagob/sotano/issues/1392

#### Deployment notes

No deployment action required beyond the shared generation 69 of #1383.

### #1391 — Auto-jump, and blocks placed right beside you

- **Walking straight into a block jumps on its own (src/entities/player.ts)**: a switch in Options, Controls, on by default on mobile and off by default on desktop.
- **A block can be placed underfoot or against a wall you are pressed to (src/game/placement.ts)**: you end up on top of it, or are pushed back when there is no room above.

Issue: https://github.com/yeagob/sotano/issues/1391

#### Deployment notes

No deployment action required. The switch is an optional field of the settings kept on the device; older settings keep working.

### #1383 — Every floor below the house has its own character

- **Floors 1 to 9 (src/content/floors)**: each floor now has three ambiences with their own stone, colours and details, found as joined zones. Floor 0 is unchanged.
- **Rooms (src/content/rooms.ts, src/world/floor.ts)**: rooms wait their turn, so nearly all come out before one repeats on the same floor, a room may have several versions, rooms can be higher and pits deeper, and there are three new rooms with water beside lava, steps that sink to an altar, and embers under ice.
- **Nooks (src/content/tables/nooks.ts)**: far, high or sunken corners marked with a pale stone may hold a key, a bomb, a heart, a chest or ore, or nothing.
- **Pickups (src/entities/pickups.ts)**: a heart or a key on the floor is drawn in a few calls instead of one per cube. It looks the same.

Issue: https://github.com/yeagob/sotano/issues/1383

#### Deployment notes

World generation goes from 68 to 69. Runs in progress are kept: they wake at the foot of the giant tree with their practices, allies and progress, and the world is rebuilt. No save format change.

### #1382 — A new beginning after the Ego

- **Start (src/world/crown-wake.ts)**: after finishing the game through the Ego, every new run starts in the crown of the giant tree.
- **Opening (src/game/crown-welcome.ts)**: Morpheus gives a new welcome there, with something more to say the first time.

Issue: https://github.com/yeagob/sotano/issues/1382

#### Deployment notes

No deployment action required. No generation or save-version change; profiles that already finished through the Ego are recognised.

### #1381 — An allied boss's room becomes a home

- **A home for each boss (src/render/ally-home.ts)**: when a boss turns to your side, its room becomes a home that spreads from the boss, with a hearth and furniture of its own. It happens again each time you enter while the boss is on your side.

Issue: https://github.com/yeagob/sotano/issues/1381

#### Deployment notes

Visual only. No generation or save-format change. No deployment action required.

### #1341 — Adaptive quality for everyone

- **Adaptive quality (src/render/quality-policy.ts)**: when play slows down, the game lowers one thing at a time, keeps it only if it helps, and gives it back once play is smooth. It is on by default on desktop and touch, and a device that already runs well sees no change.
- **Fewer decorations when it helps (src/render/adornments.ts)**: room plants, rubble and stonework, the giant tree's details and the castles' furnishings are now part of what can be reduced.
- **Options, Graphics (src/game/hud.ts)**: a switch for adaptive quality and four quality levels, in English and Spanish.

Issue: https://github.com/yeagob/sotano/issues/1341

#### Deployment notes

- No environment, save-format or world-generation change. The graphics record `the-roots.settings` may gain the optional fields `adaptiveQuality` and `graphicsProfile`, which older builds ignore.
- **How to verify**: Options, Graphics shows Adaptive quality set to On.
- **Rollback**: a player can turn it off in Options, or open the game with `?quality=off`. For everyone, set `qualityOn` to `false` in `src/render/quality-flags.ts` and redeploy.

### #1290 — The blood heart no longer sounds like the bomb

- **Blood heart pickup (src/audio/cues.ts)** rises on B♭4 and F5 instead of C5 and G5, which were the bomb pickup's own two notes. The bomb pickup is unchanged.

#### Deployment notes

No deployment action required.

## 0.7.5 · 2026-12-31

### #1380 — A clearer first journey

- The opening can be skipped only after the bedroom door closes (src/game/dream-intro.ts).
- The tutorial was changed.
- The way down's first offering and the home’s guided route are restored (src/game/game.ts).

Issue: https://github.com/yeagob/sotano/issues/1380

#### Deployment notes

No deployment action required. The new guidance applies only to newly started runs; older saved runs retain their open threshold. No generation change.

## 0.7.4 · 2026-12-30

### #1378 — Beings of Imagination stay alive while crystallising

- **Living Prisma (src/render/transcendence.ts)**: all thirteen beings keep their original motion and expressions while evolving or reverting, with progressive white stars in the shared cosmetic pool. Their fourth-hit golden transcendence stays the same.

Issue: https://github.com/yeagob/sotano/issues/1378

#### Deployment notes

Visual only. No generation or save-format change. No deployment action required.

### #1376 — Shared cosmetic particle budget

- Prisma and soft creature particles share a reusable, adjustable drawing budget while impact and heart feedback keep their existing capacity.

#### Deployment notes

- No world-generation, gameplay or save changes.
- The adaptive-controller connection remains gated by the separate quality trial and physical-device approval.

### #1375 — Projections and bosses crystallise with positive intentions

- **Prisma (src/content/prisma, src/render/prisma-conversion.ts)**: 40 projections and 14 bosses gradually gain crystalline facets, joyful eyes and sparks in proportion to conversion; damage reverses the appearance. The original animation and fight remain intact.
- **Ascent (src/render/companion-view.ts)**: befriended projections and bosses appear in their joyful full Prisma forms, without changing the procession or the deities.

Issue: https://github.com/yeagob/sotano/issues/1375

#### Deployment notes

Visual only. No world-generation or save-format change. Physical device performance and owner visual approval required before merge.

### #1373 — Celebrate the awakening

- **Ending (src/game/illumination-finale.ts)**: the first earned achievement and its unlocked practice are revealed before returning to the menu.
- **New run (src/game/game.ts)**: the unlocked practice arrives as a one-time starting gift; existing unlocked profiles can claim it too.

Issue: https://github.com/yeagob/sotano/issues/1373

#### Deployment notes

No deployment action required. No generation or save-schema version changes; existing profiles remain readable.

### #1367 — A working kitchen in the Roots home

- **Kitchen and meal (src/world/floor.ts)**: the home has a working cooking range and one prepared meal, without reducing mastery rewards.

Issue: https://github.com/yeagob/sotano/issues/1367

#### Deployment notes

Candidate generation 68 changes the generated home. Coordinate one generation with the room redesign and review branch reservations. Before release, announce that older runs wake at the tree foot with supported belongings retained and the world rebuilt.

### #1341 — Test adaptive graphics and manual profiles

- **Graphics in QA (src/game/hud.ts)** lets testers choose Auto or a fixed profile in English and Spanish. Auto checks whether a change helps during play and restores the previous setting when it fails.
- **Rendering in QA (src/render/quality-flags.ts)** can batch chest shells and upload just the active parts of instance buffers. Regular play keeps its existing rendering path.

Issue: https://github.com/yeagob/sotano/issues/1341

#### Deployment notes

No deployment action required. QA only via `?test&quality=qa`. No save or world format changes.

## 0.7.3 · 2026-12-30

### #1370 — Boss victories and legendary rewards are saved promptly

- **Victories and legendary rewards (src/game/game.ts)**: completed bosses and guardians, the gifts of deities, castles, and the great tree's branches, hall and crown now request a critical checkpoint. A claimed reward does not return on Continue.
- **Immediate refresh (src/save/run-autosave.ts)**: critical checkpoints keep a bounded recovery copy during asynchronous storage writes, without replacing incomplete combat state. The sky's completed deity checkpoints can restore at a safe landing.

Issue: https://github.com/yeagob/sotano/issues/1370

#### Deployment notes

No world-generation change. Compatible saves remain readable. The bounded recovery journal is removed after a verified durable write, run replacement or death. If storage is unavailable or full, save attempts are retried; do not report success until confirmed.

### #1369 — Understand spirit on reaching the sky

- **Sky arrival (src/i18n/locales/sky/core.en.ts)**: the bilingual notice explains the return home, loss of unprotected practices and recharge in the Roots, with additional reading time.

Issue: https://github.com/yeagob/sotano/issues/1369

#### Deployment notes

No deployment action required. Existing saves and generation remain compatible.

### #1368 — A potion awaits in the first laboratory

- **Laboratory gifts (src/game/laboratory-gift.ts)**: the first underground laboratory offers a prepared potion; later stations have a 10% chance. Gifts do not spend a brew or reappear on return.

Issue: https://github.com/yeagob/sotano/issues/1368

#### Deployment notes

No deployment action required. Existing saves and generation remain compatible.

## 0.7.2 · 2026-12-30

### #1362 — Reachable brewed potions

- **Alembic output (src/game/alembic-output.ts)**: freshly brewed flasks hop out beside the station onto clear ground, ready to collect without climbing on the alembic. A blocked output keeps ingredients and brewing uses.

Issue: https://github.com/yeagob/sotano/issues/1362

#### Deployment notes

No deployment action required.

### #1360 — Clearer alembic feedback

- **Ingredient capacity (src/i18n/locales/en.ts)**: the current ingredient count explicitly labels the maximum rather than appearing to require three ingredients.
- The tutorial was changed.

Issue: https://github.com/yeagob/sotano/issues/1360

#### Deployment notes

No deployment action required.

### #1359 — Spirit returns only at the Roots

- **Refill only at home (src/game/game.ts)**: the crown, surface and other places no longer authorize spirit recovery; a genuine depleted arrival inside the Roots restores the reserve with a brief luminous ring, motes and a restoration message.
- **Zero spirit (src/sky/laws/spirit.ts)**: a depleted saved run entering the sky still returns to the Roots once, not repeatedly. Forced returns now guarantee the loss of half the eligible practices, preserving the existing total penalty and protected gifts, and clearly report the actual loss only upon arrival.

Issue: https://github.com/yeagob/sotano/issues/1359

#### Deployment notes

No deployment action required. Existing saves and generation remain compatible.

### #1358 — Control airborne Irimi

- **Irimi (src/entities/player.ts)**: hold the initiating direction to keep the fast airborne travel; release it or change direction to return to normal movement before landing, on keyboard, gamepad and mobile.

Issue: https://github.com/yeagob/sotano/issues/1358

#### Deployment notes

No deployment action required.

### #1357 — Deity alliance scales with positive intention force

- The panda, koala, elephant, lion and horse alliance targets are 3600, 7200, 14400, 28800 and 57600. A warm positive intention adds its effective force instead of a fixed contact; force 15 preserves the former baseline and force 30 doubles progress. Negative shields, guards, minion conversion thresholds and beam repeat suppression remain unchanged.
- Positive explosions add 300 alliance force per deity; Gentled horse doubles progress once and allied helpers add 15 per help with equivalent total caps. The alliance bar shows the new units in English and Spanish. Saved completed alliances remain complete.

#### Deployment notes

No deployment or save migration required. Partial alliance was not persisted; existing completed alliances retain their victories.

### #1356 — Walkable Elephant sanctuary exit

- After befriending the Elephant, a clear inner staircase connects the mesa to the existing cloud ascent.
- The new exit also appears when continuing a run in which the Elephant was already befriended.

#### Deployment notes

Post-victory layout only. No generation bump, save migration or reward change.

### #1355 — Face-to-face guardian victories

- **One conversation (src/game/game.ts)**: a defeated guardian faces the player, speaks without a duplicate victory toast and departs before control returns. Achievement notices remain earned and appear at a calm moment.
- **Clear guardian poses (src/sky/creatures/victory-pose.ts)**: the guardian checks its model's size against the actual island blocks before speaking and settling.

Issue: https://github.com/yeagob/sotano/issues/1355

#### Deployment notes

No deployment action required.

### #1352 — Transmit Your Energy: controlled charge and impact

- **Four charge hits, then a normal action (src/game/game.ts)**: the fifth negative intention breaks the cube; the fifth positive intention discharges and places it when there is room.
- **Fast deliberate impacts only (src/physics/rapport-charge.ts)**: fully charged cubes no longer explode from a small fall, gentle kick or glancing contact.

Issue: https://github.com/yeagob/sotano/issues/1352

#### Deployment notes

No deployment action required. No world generation change. Old maximum carried charges are safely promoted to stage four. New saves distinguish the previous maximum from the new third stage; a save carrying a stage-four block cannot be resumed by 0.7.1 if rolled back.

### #1351 — Limit Affirmation's copying rate

- **Affirmation (src/game/game.ts)**: a successful copy now waits one second of gameplay before another; blocked attempts spend no cooldown and all weapons share the limit. The effect text is shorter.

Issue: https://github.com/yeagob/sotano/issues/1351

#### Deployment notes

No deployment action required. Existing saves without the optional cooldown field resume ready; no generation or save-version change.

### #1350 — Opening crates peacefully

- **Crates (src/game/game.ts)**: positive intentions now open crates at the same hit threshold as negative intentions, lifting the wooden lid, spitting any reward upward and preserving the original wood texture until the crate vanishes. The chance of a reward is unchanged.

Issue: https://github.com/yeagob/sotano/issues/1350

#### Deployment notes

No deployment action required.

### #1346 — Irimi is a single practice

- **Irimi (src/content/items/irimi.ts)**: can only be held once, without changing its normal dash or the Wall Jump recharge. Existing runs with several copies keep one Irimi.

Issue: https://github.com/yeagob/sotano/issues/1346

#### Deployment notes

No deployment action required. Old saves load through the existing unique-practice restore rule; no save format or world generation change.

### #1345 — Crates break apart

- **Crates (src/game/game.ts)**: a broken crate splinters into short-lived wooden fragments instead of dropping a collectible cube. Its chance of giving a reward is unchanged.

Issue: https://github.com/yeagob/sotano/issues/1345

#### Deployment notes

No deployment action required.

### #1344 — Clearer mountain castle at a distance

- Removes the conflicting distant and nearby geometry at the mountain castle and its slope.
- Keeps the castle readable as its real blocks stream into view, with smoother mid-distance textures.

#### Deployment notes

Rendering-only change. No world generation, collision or save migration changes.

## 0.7.1 · 2026-12-29

### #1338 — Free a player from blocks when loading

- **Continue and Load from file (src/game/load-position.ts)**: if the saved player is trapped in solid blocks, loading places them in the first safe space above, without removing any blocks or losing their progress.

Issue: https://github.com/yeagob/sotano/issues/1338

#### Deployment notes

No deployment action required. No save format or world generation change.

### #1335 — Safe sandworm dismounts

- **Sandworm dismount (src/entities/sand-worm.ts)**: the rider steps off onto clear solid ground, not inside walls or from a height with no safe landing. If all exits are blocked, the rider stays mounted and can steer to a clear place.

Issue: https://github.com/yeagob/sotano/issues/1335

#### Deployment notes

No deployment action required.

### #1334 — Sustained airborne Irimi

- **Irimi (src/entities/player.ts)**: the fast airborne travel and its camera feedback remain active until landing, including when aiming steeply or descending gently.
- **Wall Jump (src/entities/player.ts)**: a new airborne wall contact restores Irimi, including its cooldown.

Issue: https://github.com/yeagob/sotano/issues/1334

#### Deployment notes

No deployment action required.

### #1330 — Taking a Step Back and Resonance can be seen

- **Taking a Step Back grows in plain sight (src/combat/intents.ts)**: an intention grows from half to three times its size along its flight, and its burst on a hit is as big as the force it gained. The force itself does not change.
- **Resonance has its own look (src/combat/resonance-view.ts)**: intentions that fly together ring, share a thread of light, grow and leave a violet trail.
- **Resonance feeds every intention in flight (src/content/items/resonance.ts)**: each one adds 1.5% of the current force to all the others until they hit, instead of 1% to the one being fired. Copies add up.

Issue: https://github.com/yeagob/sotano/issues/1330

#### Deployment notes

No deployment action required.

### #1329 — Transmit Your Energy: a pulsing maximum charge that explodes when it crashes

- **Shooting a charged block no longer makes it explode (src/game/game.ts)**: the third hit takes it to its maximum charge, where it pulses in size, on the floor and in your hand. More hits change nothing.
- **A block at maximum charge explodes when it crashes at speed (src/physics/rapport-charge.ts)**: against a wall, the floor, a projection or another loose block, with the polarity it was charged with.
- **The rays of a charged block in flight can be seen (src/game/game.ts)**: they are the rays of Receiving Insight, red or white by polarity. At maximum charge they reach 6 blocks and deal triple damage.

Issue: https://github.com/yeagob/sotano/issues/1329

#### Deployment notes

No deployment action required. Older saves load unchanged. A run saved while holding a block at maximum charge cannot be continued in 0.7.0 if the release is rolled back.

### #1328 — Cloud blocks give their cube

- **Blocks broken in the cloud zone leave a loose cube again (src/sky/laws/ownership.ts)**: with intentions, bombs or head blows, you can pick it up and place it. The cloud still grows back once the cube is out of the hole.

Issue: https://github.com/yeagob/sotano/issues/1328

#### Deployment notes

No deployment action required.

### #1287 — Fix flickering wall drawings

- **Wall drawings (src/render/home-props.ts)**: the paper now hangs in front of the plaster without flickering.

Issue: https://github.com/yeagob/sotano/issues/1287

#### Deployment notes

No deployment action required.

## 0.7.0 · 2026-12-28

### #1320 — Manifest digs less, and shows percentages

- **Manifest gives +100% digging (src/content/items/manthinketh.ts)**: it was +300%. Strength +50%, shot speed +50% and 25% less projectile drop stay the same.
- **Its four changes read as percentages (src/game/practice-card.ts)**: in its description and in the inventory, in English and Spanish. The pickup card still shows the previous and the new value of each stat.

Issue: https://github.com/yeagob/sotano/issues/1320

#### Deployment notes

No deployment action required. The seed, the generation and existing saves do not change. Runs that already hold Manifest get the new digging value when they continue.

### #1318 — The deities beside the Sun wear their own colours

- **The deities that rise with you to the Sun use their new models, colours and movements, a little brighter, instead of a white glow** (`src/render/companion-view.ts`).

Issue: https://github.com/yeagob/sotano/issues/1318

#### Deployment notes

No deployment action required.

### #1317 — The last cave fights back

- **Projections hunt you (src/ego/projection-hunt.ts)**: in the cave below the Shadow they notice you from 32 blocks, come for you and cut your way.
- **More kinds, and some shoot (src/ego/native-projections.ts)**: fourteen kinds instead of eight. Inner Critic, The Tribunal and Diogenes shoot where you are running to, and Panic bursts.
- **The Ego has 10,000 points of life (src/ego/separation-encounter.ts)**: it heals 20 a second, twice as much each time its life halves, and cannot be finished off.
- **Negative bombs in the Ego zone (src/game/game.ts)**: they can be placed in the tunnel and the arena; positive ones cannot.

Issue: https://github.com/yeagob/sotano/issues/1317

#### Deployment notes

No deployment action required. Runs saved inside the cave continue with the same places, health and releases; the kind of projection in each place can change.

### #1315 — The beings of imagination transcend

- **Positive intentions no longer make the thirteen beings of imagination bigger: three of them turn a being into its crystalline Prisma form, and the third can give its gift, once** (`src/entities/growth.ts`, `src/render/transcendence.ts`).
- **A fourth positive intention lets the being go: it dissolves into light and rises** (`src/entities/enemies.ts`).
- **Negative intentions take the being a step back and show its hurt face; three of them still release it.**

Issue: https://github.com/yeagob/sotano/issues/1315

#### Deployment notes

No deployment action required. The save format does not change: a being fully grown in an earlier run loads in its evolved form, with its gift already spent.

### #1312 — Compare Sanctuary rewards at a glance

- **Sanctuary (src/game/meditation-view.ts)**: Two lights for meditation and one for the quick reward show which choice offers a stronger practice.

Issue: https://github.com/yeagob/sotano/issues/1312

#### Deployment notes

No deployment action required.

### #1311 — Roots rewards keep their starting strength

- **Roots mastery (src/content/tables/roots-mastery.ts)**: the starting rewards remain until real mastery exceeds 15, then grow with the usual progression.
- **World generation 67**: older runs wake at the foot of the giant tree with supported belongings and progress; their world is rebuilt.

#### Deployment notes

The world generator moves to version 67. Existing runs migrate on Continue or import, and the original stays untouched until the new run is saved.

### #1307 — Safe unexpected bomb copies

- **Be Open to the Unexpected (src/content/items/serendipity.ts)**: duplicated bombs now appear as ordinary pickups instead of lit bombs.

Issue: https://github.com/yeagob/sotano/issues/1307

#### Deployment notes

No deployment action required.

### #1305 — Luck favours your build

- **Chests follow your build (src/items/build-luck.ts)**: when you are growing a build of bombs, meals, potions, destruction, force or fire rate, room chests and Sanctuary chests have a 10% chance to give a practice of that family, with the same stars. Each point of luck adds 5 points, up to 50%.

Issue: https://github.com/yeagob/sotano/issues/1305

#### Deployment notes

No deployment action required. The seed, the generation and existing saves do not change.

### #1299 — Lighter, clearer play on mobile

- **Even light on mobile (src/render/room-light.ts)**: on touch devices, rooms and pits below ground have one low, comfortable ambient light in place of deep shade and torch light. PC keeps its light.
- **Mobile graphics options (src/game/hud.ts)**: the light switches that have no effect on mobile are hidden there.

Issue: https://github.com/yeagob/sotano/issues/1299

#### Deployment notes

No deployment action required.

### #1292 — Older runs wake at the foot of the giant tree

- **Where an older run wakes (src/game/game.ts, src/world/tree-wake.ts)**: with the new world generation, a run of an earlier version wakes on the grass at the foot of the giant tree, facing its door, with its belongings and progress, and with the way down to the Roots open.
- **Achievements (src/game/game.ts)**: that arrival gives only the one for reaching the surface. Those of the crown and the clouds have to be earned, and the ones already earned stay.

Issue: https://github.com/yeagob/sotano/issues/1292

#### Deployment notes

No deployment action required.

### #1291 — Tier 4 practices are welcomed

- **A light, a gesture and a sound of their own the first time you see a Tier 4 practice (src/game/tier-four.ts)**: golden roots for the body and the will, a breath of light for the mind, a leap with open hands for the emotions and the miracles. Once for each practice, also after Continue, and gentler with reduced motion.
- **Taking a Tier 4 practice has its own sound (src/audio/sfx.ts)**: the end of the original sample «nebulosa».

Issue: https://github.com/yeagob/sotano/issues/1291

#### Deployment notes

No deployment action required.

### #1290 — New sounds for practices, achievements and objects

- **Practices sound by tier (src/audio/sfx.ts, src/game/game.ts)**: a different recording for Tiers 1, 2 and 3, and a singing bowl together with «nebulosa» for Tier 4.
- **Achievements sound like the place where they are earned**: one melody on the surface, another in the roots.
- **Taking an object** has a new wooden sound.

#### Deployment notes

No deployment action required.

### #1290 — The ascent with an allied boss has its own sound

- **Rising to the floor above in an allied boss's current (src/audio/sfx.ts, src/game/game.ts)** plays the original recording «expansion», and its hit lands on the arrival. Stepping out of the current early fades it out.

#### Deployment notes

No deployment action required.

### #1289 — Lava surrounds the last cave

- **Two blocks, then lava (src/world/ego-cave.ts)**: the floor, the ceiling and the four walls of the cave below the Shadow are two diggable blocks thick, with lava behind them instead of bedrock.
- **Breaches let the lava in (src/ego/lava-flow.ts)**: it falls from the ceiling and the walls and rises through holes in the floor. A block placed in the breach stops it.
- **Lava in the cave behaves as elsewhere (src/game/game.ts)**: you swim in it, and it burns you, projections and loose cubes.

Issue: https://github.com/yeagob/sotano/issues/1289

#### Deployment notes

No deployment action required. Runs saved inside the cave continue, with lava where the old third layer was dug.

### #1288 — Requiem CADE, the original song

- **The Ego cave has its song (src/audio/music.ts)**: Requiem CADE, by Santiago and Anxo, starts on entering the cave and loops until the encounter is resolved.
- **The climb to the Sun follows the song (src/audio/song-chain.ts)**: each checkpoint opens a block; arriving in time links the next one on the beat, arriving late lets it fade until the next checkpoint. The meditation voices speak over it.

Issue: https://github.com/yeagob/sotano/issues/1288

#### Deployment notes

- No configuration needed: the 18 song blocks ship in `public/audio/requiem/`.
- Verify: enter the Ego cave and hear the song from its first beat.

### #1287 — The dream's home

- **Floor 0 has a new look (src/render/home-dressing.ts)**: the rooms of the Roots are now a lived-in home.
- **The tutorial was changed.** A first run learns the basics inside the rooms.
- **Three chalk arrows stay (src/render/chalk-lessons.ts)**: later runs keep the first room's yellow arrows toward the first meditation.
- **Saves (src/game/meta.ts)**: the save record goes to version 4. Older saves and runs under way keep their place.

Issue: https://github.com/yeagob/sotano/issues/1287

#### Deployment notes

No deployment action required.

### #1286 — The words of the dream

- **New words (src/i18n/locales)**: the death screen says what made you stop dreaming; updated texts in one encounter and at the end of the game, in English and Spanish.
- **The light clears after the ending (src/game/game.ts)**: in the isolated Ego test, the screen no longer stays bright while a new run plays behind it.
- **After the ending (src/game/morning.ts)**: a short new scene follows the last words, and the game returns to the menu instead of starting a run by itself. Any key skips it.
- **The menu remembers (src/render/menu-light.ts)**: it changes for ever once the game has been completed, also for saves that had already done it.

Issue: https://github.com/yeagob/sotano/issues/1286

#### Deployment notes

No deployment action required.

### #1285 — The dream's opening cinematic

- **Falling asleep (src/game/dream-intro.ts)**: a first-person opening plays each time the page loads, just before the menu. A mother says good night, the eyes close, and the dream begins on the song's hit. If the browser blocks sound, a Start button opens the eyes, with a speaker under it that turns the sound on and off.
- **The guided walk (src/game/vigil-lap.ts)**: the night light wakes as Morpheus, shows the home, with little decoration, and the way down, and explains that a finished meditation gives a reward twice as powerful as the quick one. It also says that breaking the crates gives rewards. The guide leaves down the hole, and the walk ends in the menu, which asks where to continue the dream.
- **The way down on phones (src/render/room-light.ts)**: its hole is dark again in the even light of mobile.
- **The screen stays lit (src/game/screen-awake.ts)**: a phone no longer dims during the opening.
- **Skip at once (src/input/input.ts)**: any key, mouse button, controller button or touch ends it, and that press does nothing else.
- **Voices and subtitles (src/audio/dream-audio.ts)**: in English and Spanish. The voices follow the effects volume, and the song, a cut of "Requiem CADE", follows the music's. With reduced motion the view holds still.

Issue: https://github.com/yeagob/sotano/issues/1285

#### Deployment notes

No deployment action required.

### #1258 — Every heart plays the approved pickup sound

- **One heart sound for all seven kinds (src/audio/sfx.ts, src/game/game.ts)**: red, blue, black, stone, blood, star and berserker hearts open with the approved pickup cue, each on its own notes; the special ones add their own signature right after it. Bombs and keys keep their sounds.

#### Deployment notes

No deployment action required.

## 0.6.1 · 2026-12-27

### #1283 — Intentions sound like soft bells

- **Two new bells (src/audio/assets)**: a positive intention rings clear and bright, a negative one lower and rounder.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — A bestiary inside the game

- **The bestiary (src/game/bestiary-page.ts)**: The menu has a new page, on the title and in the pause, with every being you have met in any run: its picture, its name, what it does, where it lives and how it responds. Projections show the forms you have seen, and every being you have not met keeps a locked place with a question mark. It works with keyboard, mouse, gamepad and touch, in English and Spanish.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required. The save, the completion percentage and the achievements do not change.

### #1283 — The Boundary is a door

- **The Boundary (src/content/presences/boundary-light.ts)**: A living doorway: a limestone frame and step with two blue leaves that stand ajar over a warm light. They open for a positive intention, shut for a negative one or silence, are barred while it is awake, and show a cold seam of light before each cube. As it leaves, it goes through its own doorway.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — The Cartographer has a compass for a head and shows you its map

- **The Cartographer has its own figure (src/content/presences/cartographer-light.ts)**: a large brass compass for a head and a map held open in both hands, with a coast, a route and one blank. The needle points at you and then swings away, a positive intention sends it round the dial, and a negative one rolls the map shut.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — The Presences have homes outside the Roots

- **Homes and histories (src/content/presences/homes.ts, src/i18n/locales/)**: each of the ten Presences has a home and its own story, in the giant tree, in the four castles or on the road between them.
- **Meeting them at home**: once per run, each one offers its exchange again with a small variation, and then tells you something about itself. They stay at home and cannot be harmed. Their places in the dungeon and the forest do not change.
- **Someone who knows the way**: in each castle, one Presence shows you another place to go with a named arrow on the map. The Cartographer of the Roots does too, when it charts your floor.
- **Presences met (the pause menu)**: a Presence you have met at home also shows where it lives.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — The Child has its own body

- **The Child (src/content/presences/child-light.ts)**: A small toy creature of loose cubes under a crooked paper crown, beside three blocks that do not line up: permission to make something badly. It has its own rest, its own answer to positive and negative intentions, and its own farewell.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — Older runs wake in the clouds

- **Your run is still yours (src/save/run-migrate.ts)**: a run saved by an earlier version now opens with Continue. You wake in the sky, above the rebuilt world, with your practices, hearts, hand, allies, pacts and story. Step off the clouds and the giant tree catches you.
- **What changes below**: the land, rooms, chests and doors are built again, with the blocks you placed and what you left on the ground gone. Bosses already befriended or overcome keep their way down open.
- **Save files too (src/save/transfer.ts)**: a file with an older run opens the same way.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required. A run is written in the new form only after it has been rebuilt without error. After a rollback, a build of an earlier generation treats the run as one from a newer build and leaves it untouched.

### #1283 — The sky's guardians, sculpted again

- **The Panda, redesigned (src/sky/creatures/deities/panda-model.ts)**: the same sleepy giant, now sitting with a round belly, padded paws and living eyes. It smiles for a moment when a positive intention reaches it, stays calm behind its shield, and strikes a different pose before each attack. Its size, its hit area and its fight are unchanged. Approved by the owner on 27 December 2026.
- **The Koala, redesigned (src/sky/creatures/deities/koala-model.ts)**: fluffy ears, a big soft nose and a branch of its own to sit on. As your positive intentions reach it, it lets go of the trunk, one arm and then the other. It also smiles and warns with its whole body. Approved by the owner on 27 December 2026.
- **The Elephant, redesigned (src/sky/creatures/deities/elephant-model.ts)**: round ears that beat, and a jointed trunk that tells you what comes next: curled for water, swung to the side for a swat, holding a stone, reaching out for you. Approved by the owner on 27 December 2026.
- **The Lion, redesigned (src/sky/creatures/deities/lion-model.ts)**: a layered sunburst mane, big soft paws and a face that yawns, stares and smiles with a raised paw; every attack starts from its own pose, and the roar opens its mouth wide. Approved by the owner on 27 December 2026.
- **The Horse, redesigned (src/sky/creatures/deities/horse-model.ts)**: a neck of its own, a blaze, a mane that frames the head and faceted hooves; it rears, rolls, whinnies, scrapes the ground or snakes its neck before each attack. Approved by the owner on 27 December 2026.
- **The guardian you meet first is no longer grey (src/sky/render/creature-view.ts)**: it could be drawn with the dark of the rooms below. It now keeps its colours in the sky.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — The sky's guardians let you see the fight

- **A shield against negative intentions (src/sky/render/ward-view.ts)**: a negative intention, stroke or blast now stops at a shield of pale plates in front of the guardian, and you can see that it never arrives.
- **A warm answer to positive ones (src/sky/render/gold-bloom.ts)**: a soft gold bloom opens where your intention lands, and the guardian smiles for a moment. Its body no longer flashes in one flat colour.
- **Attacks you can see coming (src/sky/creatures/signs.ts)**: each attack is warned with the whole body and, when it has a place, with motes where it will land or travel. No warning is shorter than before.
- **Guardians face you (src/sky/creatures/front.ts)**: before an attack they try to come in front of you, at a readable distance. If they cannot, they attack from where they are. Hits to win and what each attack does are unchanged.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — The Echo does everything three times

- **The Echo has its own figure (src/content/presences/echo-light.ts)**: a small figure that holds what a death kept, with two dimmer copies behind it that repeat each movement late and leave one after the other.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — The Elder reads from the page of its own beard

- **The Elder has its own figure (src/content/presences/elder-light.ts)**: a bent reader whose beard is a written page. It lifts its head when a positive intention reaches it and rolls the page up after a negative one.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — The Gardener has its own body

- **The Gardener (src/content/presences/gardener-light.ts)**: A kneeling figure of roots under a canopy of leaves, holding one sprout in its hands: care and patience. It has its own rest, its own answer to positive and negative intentions, and its own farewell.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — The homes of the ten Presences

- **Homes (src/world/presence-homes.ts)**: each Presence has a small place of its own outside the Roots: a nursery in the giant tree, a camp by one of the roads, and corners of the port, the mountain temple, the ice temple and the desert castle.
- **A fire to cook on (src/game/game.ts)**: the Wanderer's campfire works as a kitchen, with three cooks per run, whether the Wanderer is there or not.
- **New worlds (src/core/seed.ts)**: the world generator is now version 66. Runs in progress wake in the clouds above the new world, with what is yours kept and the land built again.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

The world generator moves to version 66.

### #1283 — The Listener's head is a heart of two ears

- **The Listener has its own figure (src/content/presences/listener-light.ts)**: a robed figure of bone whose head is a heart formed by two joined ears. Its heart beats once when a positive intention reaches it, its ears fold inwards after a negative one, and the robe sinks into its base as it leaves.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — The Mender has its own body

- **The Mender (src/content/presences/mender-light.ts)**: An upright healer with a long white beard and an ivory robe mended by one gold seam. It mends a vessel at rest, its seam warms with a positive intention, the vessel opens with a negative one, and it bows as it leaves.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — The first descent is open

- **The Roots' hole (src/content/levels.ts)**: the way down from the Roots is open from the start of every run and asks nothing. Floor 1 is the first to ask a toll.
- **A gift for older runs (src/save/run-migrate.ts)**: a run that wakes in the clouds after an update has the descent from the ground to the Roots open, for that run only.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required. The world generation does not change.

### #1283 — The Trickster carries its shortcut in its belly

- **The Trickster has its own figure (src/content/presences/trickster-light.ts)**: a lopsided figure with a half mask, a coin and a door in its belly. It opens the door for a positive intention and laughs as it leaves through it.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — The bestiary shows only what you have really seen

- **Seen for real (src/game/true-sight.ts)**: a being unlocks in the bestiary when it comes into your view, not when its floor wakes. What you had already discovered stays unlocked. The percentage and the achievements do not change.
- **Card buttons do not shoot (src/game/hud.ts)**: pressing Continue listening with the Elder, or any button of a Presence's card, no longer fires your intention.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required. The save gains one optional field, `seen`; an older build ignores it.

### #1283 — The Wanderer has its own body

- **The Wanderer (src/content/presences/wanderer-light.ts)**: A hooded traveller with a grey beard, a pack and a staff taller than itself: wisdom on the way. It has its own rest, its own answer to positive and negative intentions, and its own farewell.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1283 — A better ride on the great worm, and music that lasts

- **Riding holds (src/entities/worm-ride.ts, src/entities/sand-worm.ts)**: you are now attached to the plate you stand on, and it takes you with it as it advances, rises, falls and turns. You no longer slip through the back or get pushed off by the other plates, also at a low frame rate.
- **Walk from plate to plate**: you can walk from the tail to the head without jumping. Jumping still works, and you come down on the worm.
- **A steadier back**: while you ride it, the worm no longer takes its back under the sand between dives. When it dives, it sets you down on the sand.
- **The music lasts as long as the worm (src/audio/outer-epic.ts, src/audio/music.ts)**: it plays from the moment the worm bursts out until it has sunk, also far from its head, while you ride it and once it is tame, without the quiet passage or the ending of the song. The ice wardens and the port dive share this change.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required.

### #1281 — Softer light on Beings of Imagination during play

- The beings keep more of their colour and shading under overlapping lights, even when fully grown. They still cast the same warm light on nearby surfaces.

#### Deployment notes

No deployment action required.

### #1281 — Readable colours on Beings of Imagination

- **Creature lighting (src/render/being-facet-light.ts)**: the thirteen peaceful 01L beings keep their colours and facet detail without dimming the light they cast on the dungeon.

Issue: https://github.com/yeagob/sotano/issues/1281

#### Deployment notes

No deployment action required.

### #1279 — Joyful Beings of Imagination

- **Creature expressions (src/render/face.ts)**: positive intentions now make beings visibly happy, while negative intentions alone trigger hurt expressions.
- **Creature joy (src/audio/sfx.ts)**: a gentle joyful sound marks reaching maximum size, even if no gift drops.

- **Three impacts (src/entities/enemies.ts)**: every Being of Imagination survives two damaging impacts from the player, then shrinks smoothly and disappears on the third.

Issue: https://github.com/yeagob/sotano/issues/1279

#### Deployment notes

No deployment action required.

### #1276 — Balance Spiral Growth and Little Dance

- **Practice balance (src/content/items/spiralgrowth.ts)**: Spiral Growth and Little Dance now increase casting cadence by 50% each.
- **Little Dance (src/content/items/bilateral.ts)**: a clearer name for the alternating-hands practice.
- **Helix of Life (src/content/synergies.ts)**: retains both practices’ cadence bonuses, with no penalty.
- The book was changed.

Issue: https://github.com/yeagob/sotano/issues/1276

#### Deployment notes

No deployment action required.

### #1270 — Playtest comfort: hint, touch buttons, hand queue and presences

- **Good-intention hint (src/game/polarity-hint.ts)**: after showing twice in a room, each next showing takes twice as many shots.
- **Touch buttons (src/input/touch-layout.ts)**: the action buttons sit in two rows left of the fire button; the throw button shows only with a block active (or a flask, to drink).
- **Carried items (src/entities/player.ts)**: choosing another item sends the previous one to the other hand; items are used in the order of your choices.
- **Presences (src/game/game.ts)**: below ground they ask only while you are in their room, and do not ask again until you leave and return or reach them with a positive intention.

Issue: https://github.com/yeagob/sotano/issues/1270

#### Deployment notes

No deployment action required.

### #1259 — All 67 projections, bosses and beings get a new light voxel look

- **Distraction (src/content/enemies/distraction.ts)**: A stepped violet wake and inset eyes keep both sides of the mask clear as the flyer turns and swells.
- **Resistance (src/content/bosses/resistance.ts)**: A blue-green double door with a diamond lock, inset eyes and solid feet.
- **Cellar cricket (src/content/creatures/chirper.ts)**: Folded wings, jumping legs, dark eye sockets and bright antenna tips.
- **Mossling, Rootling and Wonder (src/content/creatures/)**: A sleeper in a moss cap, a curious forked root and a moth made from a written page.
- **Autopilot, Avoidance and Craving (src/content/enemies/)**: A copper automaton with a wind-up key, a stone shell that holds its own lid and a broken cup that always asks for one more.
- **Inertia, Insatiable and Downpour (src/content/bosses/)**: A boulder that has grown a wood, a brimming cup with an open maw and a storm cloud that weeps from one eye.
- **Leafling, Star mite and Bubbler (src/content/creatures/)**: A leaf rider under half an autumn leaf, a mite with a night sky on its back and a round fish that blows a bubble.
- **Overwhelm, Threshold Guardian and Grudge (src/content/bosses/)**: A wave about to break with a paper boat, a stone gate that raises one hand and a clay beast that still carries its wounds.
- **Doubt, Impulse and Panic (src/content/enemies/)**: A figure caught in its own question mark, a coiled spring with a lightning crest and a cracked head held by its own hands.
- **Inner Critic, Hoarder and Delver (src/content/)**: New light voxel models from the parallel lanes.
- **Ferryback, Drifter and Inkmite (src/content/creatures/)**: A calm water animal with a dock on its back, a kite nobody holds and an ink drop that eats old notes.
- **Old Rule, Verdict and Furnace (src/content/bosses/)**: A slate stone with a huge school ruler, a faceless judge under a paper wig and a worn-out copper stove with a cold fire.
- **Procrastination, Excuse and Lesser Excuse (src/content/enemies/)**: Boxes inside boxes; each split frees the two parcels it already carried.
- **Cinderwalker and Huddler (src/content/creatures/)**: A charred armadillo with living green light between its plates and a penguin chick that offers half its scarf.
- **Impostor, Many Faces and Shadow (src/content/bosses/)**: An empty brass frame held up from behind, a turning rack of six masks and your own outline in negative.
- **Margin, Perfectionism and Resentment (src/content/enemies/)**: An endless paper roll with one suspicious eye, a stiff figure on its own plinth with one crooked plate and a squat creature that keeps every nail.
- **Alarm, Comparison and Gloom (src/content/enemies/)**: A brass bell that runs with its own mallet, a figure on crooked boxes looking up at a better copy of itself in a mirror and a sad cloud that hides the sun.
- **Dogma, Reactivity and Shoulds (src/content/enemies/)**: A stone hand with one raised finger, a dark red ram guarding a sprout and a clamped metronome stuck on one side.
- **Overload, Noise and Diogenes (src/content/enemies/)**: A bath that keeps overflowing, a wasp radio with sound bars for wings and a pair of eyes packed into their own jar.
- **Rumination, Scarcity and Second-Guessing (src/content/enemies/)**: A worm closed in a loop, a hoarding rat with a nearly empty bowl and a figure split in two under a signpost that points both ways.
- **Sulk, Dread and Not Yet (src/content/enemies/)**: A toad sunk in its own mud with a plaster on its side, a hooded figure under the sword it fears and a walking tower that already carries its next brick.
- **Paralysis, Tribunal and Burnout (src/content/enemies/)**: A figure tied to its own anchor, three vultures sharing one gown and a bent candle burning at both ends.
- **Hall of Mirrors, Pretence and Shortcut (src/content/enemies/)**: Three folding fairground mirrors, a party guest behind a smile on a stick and a little door that leads to a brick wall.
- **Startle and Cynicism (src/content/enemies/)**: A dark cat frozen mid-fright and a melted candle wearing its own snuffer as a hat.
- **What If, Numbness and Isolation (src/content/enemies/)**: Three new 01L character models from the final parallel wave.
- **Motion and motes (src/render/rig.ts)**: 01L models can move their own parts and shed a few motes of their own, within a limit per being and per room. 39 creature IDs have model-specific gestures in this update: all fourteen bosses, ten peaceful beings and fifteen projections (including the three Procrastination forms). All fourteen bosses have theirs and so do Distraction, Autopilot, Avoidance, Craving, Doubt, Critic, Impulse, Panic, Procrastination, Perfectionism, Cynicism, Startle and Shortcut, and ten peaceful beings.
- **Faces (src/render/face.ts)**: Beings and projections blink, look about and change their expression when they attack, take harm, are close to defeat or are about to become friends.
- **Eye halo (src/render/eye-glow.ts)**: On the redesigned models the socket no longer cuts the halo when the eye turns sideways.

Issue: https://github.com/yeagob/sotano/issues/1259

#### Deployment notes

No deployment action required.

## 0.6.0.f3 · 2026-12-25

### #1268 — Helix of Life adds to your build, and your shots no longer hide the view

- **Helix of Life (`src/game/game.ts`, `src/combat/intents.ts`)**: the synergy now only adds. Your ordinary shots keep their aim, impact, damage and every practice's effect, and the two strands fly with them.
- **Shots near the camera (`src/combat/near-fade.ts`)**: intentions, the strands of Helix of Life and the beam start at 20% opacity next to the camera and reach full opacity at the fourth block of distance.

Issue: https://github.com/yeagob/sotano/issues/1268

#### Deployment notes

No deployment action required.

## 0.6.0.f2 · 2026-12-25

### #1269 — A new run always builds its walls

- **New runs load their scenery again (src/render/chunks.ts)**: starting another run no longer downloads part of the game again, so walls, floors and ceilings appear even when a phone's connection drops after the first run. If that part cannot load at all, the scenery is still built, more slowly.

Issue: https://github.com/yeagob/sotano/issues/1269

#### Deployment notes

No deployment action required.

## 0.6.0.f1 · 2026-12-25

### #1264 — Chain of Favors no longer excavates in depth

- **Bounded impact (src/content/items/habitstack.ts)**: one copy affects a 3×3 square and the second a 5×5 square, both including the original block; no depth or recursive chain. Total Expansion respects the impact plane when breaking blocks.
- The book was changed.

#### Deployment notes

No deployment action required.

## 0.6.0 · 2026-12-23

### #1253 - Transmit Your Energy with charged cubes

- **Charged cubes (src/game/game.ts)**: positive hits now charge loose blocks with pale mint sparks. Throw or kick one to send positive arcs, or hit it three times with the same polarity for the corresponding bomb effect.
- **Carrying blocks (src/save/run-snapshot.ts)**: a held charge keeps its polarity through changing intentions and continuing a saved run.
- **Practice guide (src/content/items/rapport.ts)**: the renamed tier-three practice has a new teaching; existing runs keep their original tier-two reward generation.

Issue: https://github.com/yeagob/sotano/issues/1253

#### Deployment notes

No deployment action required.

### #1248 — A world with an edge

- **Exterior:** new runs end at four straight borders, 1000 blocks beyond each outer landmark (the western harbour is the sea reference). The sea spills over the west edge into the existing lava below. Descending to Hell still awards Persephone. Earlier G65 runs keep their original terrain.

#### Deployment notes

No generation bump; the new optional run input keeps earlier saves replayable.

### #1246 - Sustained airborne Irimi

- **Irimi**: A dry air dash keeps its normal speed and trail until landing, no longer multiplying its speed by the jump count. Ground and water dash rules are unchanged; the short initial combat window does not last for the whole flight.

#### Deployment notes

No deployment action required.

### #1244 — Shorter Irimi description

- Simplified Irimi's in-game description in Spanish and English, without changing how it works.

#### Deployment notes

No deployment action required.

### #1243 - Clearer grapple feedback and release

- **Lend a Hand (src/physics/grapple.ts, src/game/game.ts)**: Missed hooks fly to their full range and return visually; a tap releases the attached rope before handling an item, and involuntary breaks have a distinct sound.

Issue: https://github.com/yeagob/sotano/issues/1243

#### Deployment notes

No deployment action required.

### #1240 — Clearer food and potion practice descriptions

- Descriptions of the practices that gain a 14% initial bonus and 7% more per meal or potion now use the familiar percentage notation in both languages. Stats, stacking and limits are unchanged.

#### Deployment notes

No deployment action required.

### #1239 - Acceptance heals and is unique

- **Acceptance**: Protects against your own bomb damage, fills the new heart container and heals up to two additional hearts. One copy can be acquired; Continue retains earlier earned copies without repeating the pickup healing.

#### Deployment notes

No deployment action required.

### #1235 — Hear when you pick up a bomb or healing heart

- **Bomb pickup (src/audio/sfx.ts)**: the familiar former red-heart two-note sound now confirms bomb collection, as requested after listening to the comparison.

- **Red heart pickup (src/game/game.ts)**: a warm glass chime with a short echo confirms health restored. Other healing keeps its existing cue.

Issue: https://github.com/yeagob/sotano/issues/1235

#### Deployment notes

No deployment action required.

### #1234 - Defy Gravity is a tree reward

- **Branch practices**: Defy Gravity is only found at its existing fixed branch in new runs. Previous G65 runs retain their original loot; Double Jump remains available in normal loot.

#### Deployment notes

No deployment action required.

### #1232 — Clearer chakra powers

- Opening a chakra and viewing it in Practices now explain the same practical effect, with the exact stat bonuses and ally behavior in both languages. The opening card also explains that the power persists in future runs.

#### Deployment notes

No deployment action required.

### #1231 - Whole red hearts at tolls

- **Toll payments**: Each selected red heart costs one full red heart, even if its tile is partially filled. The preview shows the true cost and an unaffordable payment spends nothing. Containers and bonus hearts are unaffected unless explicitly offered.

#### Deployment notes

No deployment action required.

### #1229 - Follow your gaze while moving on a wall

- **Defy Gravity (src/physics/wall-slide.ts)**: Move along the wall in the direction you look, or look up and down to climb and descend.

Issue: https://github.com/yeagob/sotano/issues/1229

#### Deployment notes

No deployment action required.

### #1225 - Self-Compassion restores health

- Self-Compassion fills its new heart container and heals one existing heart, up to the normal limit.

#### Deployment notes

- No special deployment steps.

### #1224 — Clearer Acceptance description

- Clarified Acceptance's in-game description in Spanish and English, without changing its mechanics.

#### Deployment notes

No deployment action required.

### #1223 — Notice a newly available recipe book

- Each new recipe book highlights its tab until you open it once on your profile; reduced motion uses a static highlight (src/game/hud.ts).
- Both book practices name the corresponding tab in the Practices menu (src/content/items/bookofsecrets.ts).

Issue: https://github.com/yeagob/sotano/issues/1223

#### Deployment notes

No deployment action required.

### #1218 - Two practices found only in the tree

- **Branch practices**: Find a Handhold and Wall Jump are exclusive, single-copy rewards at their existing branches in new runs. Previous G65 saves retain their original loot and copies.

#### Deployment notes

No deployment action required.

### #1217 - A potion was retired

- **Retired Stride Tonic (src/content/potions.ts)**: the tonic is no longer available from any source.
- The book was changed.

Issue: https://github.com/yeagob/sotano/issues/1217

#### Deployment notes

- Continuing an otherwise compatible save removes any carried, dropped or active copies of the retired potion. No generation or save layout version change.

### #1216 — Read a carried potion before drinking it

- The Practices screen shows the highlighted potion’s effect under its name, with the keyboard, gamepad or touch control to consume it (src/game/hud.ts).

Issue: https://github.com/yeagob/sotano/issues/1216

#### Deployment notes

No deployment action required.

### #1215 — Clearer Rapport description

- Shortened Rapport's in-game description in Spanish and English, without changing its mechanics.

#### Deployment notes

No deployment action required.

### #1212 - Symbolic blocks only explode when thrown

- Kicked blocks and blocks moved by other forces no longer trigger Symbolic Act explosions.

#### Deployment notes

- No special deployment steps.

### #1210 — Friendship and Wall Jump polish

- Refined the Tao Te King icon with its approved clean yin-yang outline.
- Refined Friendship's approved icon and its flying companion's sprite.
- Clarified Wall Jump's short phrase and in-game description in Spanish and English, without changing how it works.

#### Deployment notes

No deployment action required.

### #1208 - Pull up onto a ledge when it comes into view

- **Find a Handhold (src/entities/player.ts, src/physics/ledge.ts)**: Holding toward a reachable edge lets you climb as soon as your eyes reach it, including on an air jump. Crouching at the lip can fit a low opening; a normal jump can reach a clear three-block column.

Issue: https://github.com/yeagob/sotano/issues/1208

#### Deployment notes

No deployment action required.

### #1206 - Make the Roots descent visible

- **Roots descent**: the way down is visible before the practice pedestal on entering its room and has a centred three-by-three opening; existing runs keep their original layout.

#### Deployment notes

No deployment action required.

### #1204 — Ignore accidental close shortcuts when the browser allows it

- During focused play, prevent a delivered Ctrl+W from closing the tab when the browser allows it. Browser-reserved shortcuts may still close it (src/input/input.ts).

Issue: https://github.com/yeagob/sotano/issues/1204

#### Deployment notes

No deployment action required.

### #1202 — Fourteen reviewed practices and refreshed icons

- **Practices:** revised fourteen practice designs, their teaching, effects and stacking; refreshed the approved native 48×48 icons.
- **Balance:** updated practice rewards and their tier distribution, including damage prevention, lava traversal and other reviewed mechanics.
- **Visual consistency:** new humanoid icons use the approved in-game visual references; affected guide cards were refreshed without altering unrelated cards; Manifest’s cube now fits in the icon, and Walk at Your Own Pace names the correct Shift keyboard control.

#### Deployment notes

Generation 65 replaces the unreleased generation 64 because the updated practice tiers change the seeded reward lottery. The generated voxel layout is unchanged. Earlier active runs cannot be continued under the new generator; profile progress is preserved using the existing save migration. Keep the current production version available until the owner authorizes deployment after their run. No other deployment action required.

### #1199 — Hearts show what you recover

- Healing fills and pulses only the affected hearts. Special hearts have distinct entrances and a star heart shows its remaining protection without taking a health slot (src/game/heart-strip.ts).

Issue: https://github.com/yeagob/sotano/issues/1199

#### Deployment notes

No deployment action required.

### #1195 — Meal and potion practice progression

- Standardized consumption growth for eight practices.

#### Deployment notes

No deployment action required.

### #1188 — A news panel for release announcements

- **News panel (src/game/news-panel.ts, src/content/news/index.ts)**: a release can now open with its news over the menu: a banner, a title, a date and a text that scrolls, in English and Spanish. Close it with its buttons, a click or tap outside, Escape or B on a gamepad.
- **Don't show this again (src/game/news-panel.ts)**: tick the box and that news does not come back. The next news does.
- The news of 0.6.0 is written and stays off until it is approved.

Issue: https://github.com/yeagob/sotano/issues/1188

#### Deployment notes

- **Nothing shows by default.** `NEWS_FOR` in `src/content/news/index.ts` is empty. To announce 0.6.0, add `'0.6.0': '0.6.0-practices-update'` on the release branch, after the owner approves the preview (the `sotano-news` skill).
- **The key must be the released number.** `package.json` says `0.5.6-dev` on `develop`; the news shows only when the release branch sets it to `0.6.0` (a label such as `-beta` is fine).
- **Verify:** open the deployed game in a private window; the panel opens over the menu. **Rollback:** empty `NEWS_FOR` and deploy.
- One new browser key, `the-roots.news`. No migration.

### #1175 — Redesigned practice icons

Issue: https://github.com/yeagob/sotano/issues/1175

- Practices now use newly drawn 48 × 48 pixel icons at their existing visual size.
- The book was changed.

#### Deployment notes

No deployment action required.

### #1172 — Spectral Intentions and Hearth

- Patience and Mindful Focus activate Spectral Intentions, which pass through destructible blocks and retain their polarity when they reach projections.
- Hearth prevents fire damage, not lava damage. Touching fire raises intention strength by 75% and casting rate by 25%.

Issue: https://github.com/yeagob/sotano/issues/1172

#### Deployment notes

No deployment action required.

### #1170 — Meditar cada día y Kali

- Daily Meditation now grants ×2.5 force and one inventory slot. A second copy brings force to ×5 and reveals the current floor plan as Kali, without revealing secret or reward markers. Two copies maximum.
- The Somatic Release combination is retired; existing achievement history is preserved and Kali replaces it in the active catalogue.

Issue: #1170

#### Deployment notes

No deployment action required.

### #1169 — Intentions share size improvements

- **Remember Breathing and Helix of Life**: size improvements now scale their visible strands and contact widths, including the finite trails of Helix of Life. Force and excavation continue to use their existing separate damage rules.

#### Deployment notes

No deployment action required.

### #1169 — Helix of Life

- **Helix of Life (`src/combat/intents.ts`)**: combining Bilateral Stimulation and Spiral Growth now launches two opposite, converging strands with finite visible trails that affect projections on contact. The shared tick gate prevents double-counting crossings. The existing pair cadence is retained; the earlier extra force multiplier is removed. The achievement retains its ID under its new name.

#### Deployment notes

No deployment action required.

### #1168 — Manifest projectile drop

- Manifest reduces projectile drop by 25 % instead of half. The bilingual card no longer promises double range.

#### Deployment notes

No configuration or save format changes.

### #1166 — Sueño lúcido

- First Sun arrival unlocks Lucid Dream for normal tier-3 treasure in future runs. Remove the guaranteed Roots gift.
- Successfully collected keys start and extend the phase. Update its halo, artwork and cards in both languages.

#### Deployment notes

No deployment action required.

### #1164 — Channel Creativity and Use Your Head

- Reviewed both practice cards in Spanish and English, including new icons.
- Use Your Head keeps double-height jumps and now chips away at resistant ceilings with successive impacts.

#### Deployment notes

No deployment action required.

### #1158 — Spider Sense

- Combining wall climbing with the grappling hook now warns of unseen projectiles that are about to hit. The world briefly slows so you can tap left or right to dodge. A safe sidestep can clear a one-block obstacle. The combination also awards Spider Sense, without clearing prior achievement history.

#### Deployment notes

No deployment action required.

### #1157 — Serpiente Kundalini

- Updated both practice cards. The unique reward improves scalable stats by 10%, keeps its three flat bonuses, and no longer adds an aura.

#### Deployment notes

No settings or save migration required.

### #1156 — Wall and ledge traversal

- Wall climbing alone stays on the wall and stops at both ends. Walking into a flat wall does not start a climb, and contact damage still works.
- With both wall climbing and ledge grabbing, keep moving up to mantle onto a clear ledge, or keep moving down to release safely at the bottom of the wall.

#### Deployment notes

No configuration, saved data or stable ID changes.

### #1155 — Optional item pickup previews

- Options includes a persistent switch to skip the pickup hand animation and practice card, without skipping the item. Existing players keep previews on by default.

#### Deployment notes

No deployment action required.

### #1152 — Making Friends

- Rename Kinship and refresh its bilingual practice card. Only one copy is allowed.
- Heal a quarter heart for each projection you personally convert for the first time, capped at one heart per room. Revisits and Continue do not refill the cap.
- Allied projections fire harmless positive shots and can turn hostile projections to your side.

#### Deployment notes

No configuration or save-format change. Keeps the Kinship practice ID; clarifies the handshake without changing the two figures or their palette.

### #1151 — Remember Breathing and Controlled Fury

- Refresh both bilingual practice cards. Remember Breathing remains a secret reward and now explicitly allows only one copy.
- Controlled Fury releases a player-centered bomb-like effect for each full heart of actual damage. The current polarity decides its effect on beings, with no terrain damage, ignition, repair or chain reaction.

#### Deployment notes

No configuration or save-format change. Stable practice IDs are unchanged. The approved Fury heart with four zigzag rays replaces the former flare icon.

### #1149 — Irimi, Journey and Seize the Opportunity

- Update the bilingual practice cards. Journey and Seize the Opportunity now allow just one copy.
- Seize the Opportunity stops time without a timer. Release at the fifth mark or with the Miracle button; each mark receives one double-size, double-damage piercing intention.

#### Deployment notes

No configuration changes. Practice IDs are unchanged.

### #1147 — Patience stores a burst

- Patience now charges during two seconds without firing and releases a volley of up to seven concentrated intentions. A small bar below the reticle indicates charge.

#### Deployment notes

No deployment action required.

### #1145 — Extend the book

- The book was extended.

#### Deployment notes

No migration required; established book anchors are unchanged.

### #1143 — Recognize parts by family

- Ordinary parts now share a name and a distinct icon within their family, including when you hold them. Named special parts retain their own appearance.
- The recipe book spells out the family needed, and the hand tooltip shows the source for recipes that need it.

#### Deployment notes

Existing saves, ingredient requirements and drop chances are unchanged.

### #1141 — Explain AI assistance and open-source principles

- Document the use of Anthropic and OpenAI models and the creator’s reasons for releasing The Roots as open source.

#### Deployment notes

No deployment action required.

### #1138 — Add a bilingual press kit

- Reworked the repository README and added spoiler-free English and Spanish press materials.

#### Deployment notes

No deployment action required.

### #1136 — Keep unlocked chakra powers

- Once a chakra opens, its power stays with you in later runs, even if you no longer hold its practices. Previously opened chakras count too.

- Earn a new achievement by riding an allied boss’s air current all the way back to the previous floor. The old single-run chakra badge stays in earned history.
- The book was changed.

Issue: https://github.com/yeagob/sotano/issues/1136

#### Deployment notes

No deployment action required. The existing chakra achievements are the source; there is no save migration.

### #1135 — Three reviewed practices

- **Eating and hydration (src/content/items/harahachibu.ts, src/content/items/herbalism.ts):** Updated both bilingual cards and icons. Meals grow the jump bonus; potions grow the force bonus. Each practice is unique.
- **Keepsakes (src/content/items/instantcamera.ts):** New name and lesson, with the same camera and special reward.
- **Practice guide (public/book/practices):** Refreshed the bilingual practice cards.

Issue: https://github.com/yeagob/sotano/issues/1135

#### Deployment notes

No deployment action required. Legacy duplicate copies of these now-unique practices collapse through normal inventory restore; the two consumable practices keep their highest saved tier.

### #1133 — Refine the reviewed practices

- Updated bilingual practice descriptions and teachings.
- Refined how meals improve fire rate and how extra inventory slots are awarded.
- The book was changed.

#### Deployment notes

- Existing saves preserve practice IDs; old duplicate copies of newly non-stackable practices are consolidated by the inventory.

### #1129 - Book layout update

- The book was revised.

#### Deployment notes

No deployment action required.

### #1129 — The book editor

- The book was changed.

#### Deployment notes

No deployment action required.

### #1126 — The book

- The book was changed.

#### Deployment notes

No deployment action required.

### #1122 — New landmarks in the Roots’ book

- Earn an achievement by advancing to the last page of each section: Tutorial, Achievements, and Practices.
- Complete Mula Bandha, Sufi Circle, and Breath of Fire three times each to earn Kundalini Yoga.
- The four replaced achievements remain in the player's earned history. The live catalogue remains at 100.

#### Deployment notes

No deployment action required. Previously earned achievements are not relabelled; the three secret meditations only count where their completions were explicitly recorded.

### #1120 — Practice catalogue on the Roots walls

- The practice catalogue now follows the achievement guide and comes before the book.
- Every active practice has a panel with its full pause card in English or Spanish, including the teaching, effect and changes to stats.
- The book editor can preview both languages; saved book pages and literary milestones keep their original numbers.

#### Deployment notes

No deployment action required.

### #1118 — Let It Flow

- Let It Flow keeps its movement boost and now increases jump height instead of fire rate. It can only be collected once.

#### Deployment notes

No deployment action required.

### #1116 — Stay Calm

- Stay Calm has a new name, phrase, teaching and icon, and can only be collected once. Fire healing and lava damage work as before.

#### Deployment notes

No deployment action required.

### #1115 — Walk at Your Own Pace

- Walk at Your Own Pace has a new name, phrase and teaching. Running gets faster with each copy, up to four.
- Once you hold four copies, pools and potions won’t offer more. Normal walking is unchanged.

#### Deployment notes

No deployment action required.

### #1113 — Five practice reviews

- Drinking Alcohol cuts straight flight to 70%.
- Preserving Knowledge has a new name and teaching; its effect is unchanged.
- Contemplating Polarity gives both intentions 60% Force and mining, and is limited to one copy.
- Step Outside Your Comfort Zone adds 20 block wear per second per copy without the old cap.
- Look into Someone’s Eyes guides intentions toward the nearest eligible projection without a search-distance limit. It does not extend their flight or beam length and is limited to one copy.

#### Deployment notes

No deployment action required.

### #1111 — Compulsive Shopping

- The English Compulsive Shopping practice now matches the Spanish name, short line and teaching. Its effect and icon are unchanged.

#### Deployment notes

No deployment action required.

### #1108 — Close practice cards with jump

- Practice pickup cards can be dismissed with the jump key (Space by default), while Enter no longer closes them.

#### Deployment notes

No deployment action required.

### #1107 — Double Lift

- Double Lift has a new name, line and teaching. You can only collect it once.
- A fourth jump remains possible with Double Lift and Triple Jump together, or with two Triple Jumps. Wall Jump still refreshes the ladder on new contact, but does not add a fifth jump.

#### Deployment notes

No deployment action required.

### #1105 — Lend a Hand: shorter rope and easier release

- **Grappling rope (src/render/grapple-rope.ts)**: when fully reeled in close to the anchor, only a tiny strand remains by the hook. At a distance, the rope still shows its full length. Cutting still hides both immediately.

- **Release (src/entities/player.ts)**: jump off the rope to launch without spending an air jump. A successful dash also releases the rope; an unavailable dash leaves it attached.
- **Tender la mano**: saltar desde la cuerda no gasta un salto aéreo. Un dash que se ejecuta también te suelta; si no está disponible, sigues agarrado.

Issue: https://github.com/yeagob/sotano/issues/1105

#### Deployment notes

No deployment action required.

### #1101 — Mindful Focus, Join Forces and Macerate

- Mindful Focus now increases excavation and Force, with half the previous bonus on each extra copy.
- Join Forces has a new name and teaching; the rebound effect and icon are unchanged.
- Distillation is now Macerate and has a new short line and teaching. It can only be collected once. Jump height starts at +7% and grows by 7 percentage points per potion, up to +49%.

#### Deployment notes

No deployment action required.

### #1100 — Attitude: a stronger landing wave that grows with each copy

- **Attitude (src/content/items/discharge.ts, src/game/game.ts)**: formerly Discharge, this practice creates one landing wave that pushes projections more strongly close to its center and less toward its edge. Each additional copy increases the first radius by 25% and the first maximum push by 50%, without increasing damage or floor wear. Its visible wording and icon reflect the new name.

#### Deployment notes

No deployment action required.

### #1099 — Gather Around the Fire

- **Practice:** negative bomb blasts leave temporary fire in a supported two-block annulus around their crater. Flammable blocks in the blast radius can still catch as before. The nearby eight-second fire shield remains; the old +4 direct pulse is removed. Positive blasts do not ignite, but heal the player and wounded friendly actors two blocks farther without enlarging other blast effects. The practice is non-stackable.
- **Book and pickup:** approved Spanish text and a faithful English translation replace the old controlled-burn wording.
- **Boundary:** streamed outer terrain does not currently store fire element cells; the ring is limited to the stored voxel volume.

#### Deployment notes

No deployment action required.

### #1096 — Remember Breathing follows intention synergies

- **Beam combinations**: Bilateral releases two beams and multiple-shot practices up to three; straight flight lengthens their duration, while charge follows fire rate.
- **Intention effects**: Guidance, contact effects and rebounds apply to beam paths, including reflected ticks. Positive beams heal and negative beams deal force.
- **Recuerda respirar**: Bilateral libera dos rayos y los efectos de disparo múltiple hasta tres; el vuelo recto alarga su duración y la cadencia reduce la carga. Los rayos heredan guiado, contactos y rebotes.

#### Deployment notes

No deployment action required.

### #1090 — The photo is taken once the break effects have settled; the shutter sound stays at the press

- **The shutter photo (src/game/game.ts, src/game/photo-wait.ts)**: the press keeps the camera's pose and plays the shutter, the flash and the toast at once; the photo is taken once the block-break effects alive at the press have ended, with a cap of 1.0 s, so the hole stays and the effects are gone. The automatic camera of a toll hole waits the same way, and it still comes up if the player falls through the hole before the effects settle.

#### Deployment notes

No deployment action required.

### #1087 — A positive intention opens a closed chest

- **Chests hit by intentions (src/game/game.ts)**: a positive intention that hits a closed chest opens it as touching does: the same keys, the same toast when they are short, the same contents, once. Distance does not matter; a wall in the way stops the shot. A guarded chest is not opened by a hit, and a Sanctuary chest opens its meditation. A negative intention does nothing to a chest, so it no longer makes a sound on one.

Issue: https://github.com/yeagob/sotano/issues/1087

#### Deployment notes

No deployment action required.

### #1086 — Share a panel from the Roots

- **Fullscreen panel reader (src/game/hud.ts)**: share any displayed wall panel in its original language, with the game's artwork and address. Browsers without image sharing save a PNG.

Issue: https://github.com/yeagob/sotano/issues/1086

#### Deployment notes

No deployment action required.

### #1086 — Shootable lights: projectors open their tutorial, torches brighten or dim

- **Tutorial projectors (src/render/tablets.ts, src/game/game.ts)**: shooting a projector's lamp, or its zone, with any intention opens its tutorial full screen, once, as the same view as reading it. On the face of a panel only a positive intention opens it; a negative one only darkens the panel.
- **Torches and wall lamps (src/render/light-steps.ts, src/render/room-dressing.ts)**: a positive intention makes a torch or wall lamp a step brighter, a negative one a step dimmer, clamped at a quarter and twice its base light.

#### Deployment notes

No deployment action required.

### #1083 — Bomb and key pickups make their corner counter grow, shake and spark

- **Pickup feedback on the corner counters (src/game/counter-pulse.ts, src/game/hud.ts, index.html)**: when the bomb or key count rises, its counter grows to 1.5x, shakes once and settles, with up to 8 small sparks in its colour. Using a bomb, spending a key, a new run or a save load play nothing. Under the system's reduced-motion setting only the grow plays. Provisional art until the gallery gate.

#### Deployment notes

No deployment action required.

### #1082 — A positive intention starts the interaction of the presence it reaches

- **A positive intention starts a presence's interaction (src/game/game.ts, approachByIntention, updatePresences)**: when a positive intention or a bomb's light reaches within 2.2 blocks of a presence, that presence reacts as if you had walked into its zone: the same card, offer, sitting or walk. You no longer have to stand next to it. The nearest one is chosen, and one intention starts at most one interaction.
- **The Boundary opens its Sanctuary from an intention (src/game/game.ts, openGuardSanctuary)**: a positive intention that reaches a guarded vault's Boundary opens the meditation, once while it is open.
- **Negative intentions are unchanged**: they still silence a presence within two blocks, and the lift of silence is unchanged.
- **Trigger path (src/combat/intents.ts)**: an intention in flight now passes itself to the touch hook, so the game can tell one intention flight from another.

Issue: https://github.com/yeagob/sotano/issues/1082

#### Deployment notes

No deployment action required.

### #1079 — Test mode shows an always-on FPS counter

- **The FPS counter stays on screen in test mode (src/debug/fps-counter.ts, src/main.ts)**: with `?test` in the URL, a small box under the status line shows the frame rate and the worst frame of the last second in milliseconds, on every screen. It updates about twice a second. Without `?test` nothing is created.
- **The panel's FPS line is removed (src/debug/test-panel.ts)**: the counter on screen replaces it, so there is one counter.

Issue: https://github.com/yeagob/sotano/issues/1079

#### Deployment notes

No deployment action required.

### #1078 — A distorted mirror for Comparing Yourself

- **Comparing Yourself icon (src/content/items/comparison-burden.ts)**: A person and their reflection in a warped mirror.

#### Deployment notes

No deployment action required.

### #1077 — Three secret meditations in the Sanctuary

- **Three secret sittings (src/content/presences/meditations.ts, src/render/meditation-scenes.ts, src/content/palette/meditation.ts)**: Mula bandha (breathe in, then hold 20 to 30 seconds gently lifting the pelvic floor), Sufi circle (seated chest circles, forward on the in-breath and back on the out-breath, 20 seconds each way) and Breath of fire (20 to 30 seconds of quick breaths through the nose, the out-breath strong). Each has its own colours, scene, music and words in English and Spanish, and a short line to stop if you feel dizzy or unwell. Their scenes are provisional until the art gallery gate.
- **How they open (src/game/game.ts)**: they appear in the meditation library once the save holds all six meditation achievements, or the hour of meditation; until then nothing names them. They have no achievement of their own.
- **Where they sit (src/game/meditation-view.ts, index.html)**: one above the six meditations and one at each side; on narrow screens they stack above the six. The arrows and the stick move to the card that lies that way.
- **Timed sittings**: each keeps its own length. Add time is not offered for them, and Next part shortens the sitting instead of lengthening the hold.

Issue: https://github.com/yeagob/sotano/issues/1077

#### Deployment notes

No deployment action required. The voice clips of the three sittings are not generated yet; their guidance is shown, not spoken.

### #1076 — Tender la mano (Lend a Hand): a grappling hook on the right button

- **New practice, Tender la mano / Lend a Hand (src/content/items/lend-a-hand.ts)**: a Body practice that turns the right button into a grappling hook when it is not placing a block. Press to throw a hook up to 14 blocks along your aim, hold to reel in, let go to swing, tap to cut the rope. A block in hand with something in reach still places, as before.
- **The rope (src/physics/grapple.ts, src/entities/player.ts)**: the body swings as a pendulum and is reeled in at a steady speed; the rope snaps when a block comes between your hand and the anchor, and ends when the anchor block is broken, on death, a respawn or a floor change. The cling and the wall jump still work with it.
- **Every device (src/input/context-button.ts, src/input/touch.ts)**: right click, LT on a gamepad, and on a phone the use button, which shows the hook while it can bite and the cut while a rope is out. No new button on screen.
- **Giant tree (src/world/branches.ts)**: the ball at the end of the sideways branch now holds Tender la mano instead of Fartlek. Fartlek stays in the treasure rooms' draw, unchanged.
- **Provisional art (src/render/grapple-rope.ts, src/content/hud-icons.ts)**: the rope, the hook, the icon and the touch glyphs wait for the art review.

#### Deployment notes

No deployment action required. No generation change: the practice is handed out by id only, so no seed moves.

### #1061 — Reduce redundant outdoor streaming work

- Avoid rebuilding the outdoor chunk list for edits that do not extend its vertical range.

#### Deployment notes

No deployment action required.

### #1054 — Irimi carries your jump farther

- A horizontal Irimi dash goes farther depending on which jump you used, without increasing its height. Extra copies add distance and shorten the cooldown.

#### Deployment notes

No deployment action required.

### #1051 — Wu Wei water leap

- With Wu Wei, jump out of water to rise about ten blocks above the surface, provided there is room overhead.

#### Deployment notes

No deployment action required.

### #1049 — Hide the map underwater in the exterior

- Diving outside the starting region no longer shows an unrelated floor plan. The map returns when you surface.

#### Deployment notes

No deployment action required.

### #1044 — Hear the full horizon journey

- The surface travel theme starts on the way out, shortly before the tree's mountain ring usually comes into view. Heading home no longer cuts it short.
- The exterior Prescience panel appears at the same distance from the tree and goes away on return, regardless of whether the song is playing.

#### Deployment notes

No deployment action required.

### #1043 — Wall contact restores jumps

- Touching a wall with Wall Jump restores all jumps once per contact. Wall Jump adds to, rather than replaces, open-air jumps from Double and Triple Jump.

#### Deployment notes

No deployment action required.

### #1000 — A clean yin-yang on floor 5

- **The seal of the central temple (src/game/game.ts, src/render/debris-view.ts)**: the crack the boss's fall leaves on the yin-yang is hidden, because its drawing already marks the descent. The cracks from the player's own hits on the seal still show. The descent and the damage work as before.

Issue: https://github.com/yeagob/sotano/issues/1000

#### Deployment notes

No deployment action required.

### #997 — Dowsing is paused until its redesign

Issue: https://github.com/yeagob/sotano/issues/997

- **Dowsing**: it no longer appears in gameplay. No treasure, pedestal, gift, potion or choice gives it, and it is not offered as a practice.
- **Saved games**: a run that holds Dowsing still loads. The Dowsing stays in the inventory but does nothing: it steers no intention, adds no stat, and counts toward no chakra.
- **Eye Contact**: it guides alone while Dowsing is paused, and no longer says that Dowsing is set aside.

#### Deployment notes

No deployment action required.

### #996 — Opening the pause card saves the run

- **Pause save (src/game/game.ts, src/save/run-autosave.ts)**: opening the pause card from play (the state going from play to paused) saves the run at once when the moment is calm, and at the first calm moment after it otherwise. Entering pause from a prompt, meditation, inventory or another screen does not save. The card always opens; a failing save never blocks it. The death screen does not save, and nothing is saved when no run is active.

Issue: https://github.com/yeagob/sotano/issues/996

#### Deployment notes

No deployment action required.

### #995 — 15-heart cap and clearer tutorial guidance

- **Heart capacity (`src/entities/hearts.ts`, `src/core/stats.ts`)**: containers and extra heart layers share a limit of 15 total slots; an in-progress blood-heart charge still reserves one.
- **Tutorial**: The tutorial was clarified in both languages.

#### Deployment notes

No deployment action required.

### #994 - Friendship stays out of your way

- **Friendship follows nearer the upper-left corner (src/game/companion-flight.ts, src/render/flying-companion.ts)**: the companion keeps its size and half the halo, lets you look and turn freely, and returns from a clear screen edge when it loses you. Its echo and the Teachers companion are unchanged.

Issue: https://github.com/yeagob/sotano/issues/994

#### Deployment notes

No deployment action required.

### #994 — The Friendship and Teachers companion flies beside you

- **The companion flies in the world (src/game/companion-flight.ts, src/render/flying-companion.ts)**: the Friendship or Teachers companion is no longer a picture pinned to the screen. It flies beside you on the left of the view, drifts a little, keeps pace as you walk and turn, and finds another clear place, or follows your trail, round corners, through narrow doors and under low ceilings, without entering walls.
- **The echo leaves from the companion (src/game/companion.ts)**: each echo now starts where the companion is and flies toward where you aim. Its cadence, strength, speed and distance are unchanged.

Issue: https://github.com/yeagob/sotano/issues/994

#### Deployment notes

No deployment action required.

### #993 — Perfectionism's dash varies in length

- **What changed (src/enemies/vault.ts)**: Perfectionism's dash now covers a distance drawn for each dash between 6 and 12 blocks, instead of always stopping just past its target. The telegraph line shows the distance chosen before the dash starts, so every dash, short or long, is announced.
- **What changed (src/enemies/vault.ts)**: the distance comes from the run's seeded enemy stream, so a seed replays the same dashes.

Issue: https://github.com/yeagob/sotano/issues/993

#### Deployment notes

No deployment action required.

### #992 — Recognise projection parts by shape

- **Projection parts (src/content/part-icons.ts)** use a stepped body, a forked mind and a broad heart across projections. Named shells, threads and eyes keep their familiar icons.

Issue: https://github.com/yeagob/sotano/issues/992

#### Deployment notes

No deployment action required.

### #974 — Optional practice credits

- Practice source credits are optional; the catalogue validator and practice editor allow an empty credit while keeping optional attribution available.

- Reconciled revised practice texts in English and Spanish, and made Systemic Constellation non-stackable.

#### Deployment notes

No deployment action required.

### #952 — Total Expansion

Issue: https://github.com/yeagob/sotano/issues/952

- **Flooding is now Total Expansion (src/content/synergies.ts, src/i18n/locales/en.ts, src/i18n/locales/es.ts)**: the synergy keeps its id and its achievement. Its description says that breaking or healing a block reaches the same-material blocks that share a face with it, without chaining.
- **Healing spreads with Total Expansion (src/content/synergies.ts, src/game/game.ts)**: a heal mends the damaged same-material blocks that share a face with the healed one. Breaking works as before. Without the synergy, healing is unchanged.
- **New event and item verb (src/game/events.ts, src/items/types.ts)**: `blockRepair` fires when a damaged block is mended, and items can mend a block through `repairBlock`.

#### Deployment notes

No deployment action required.

### #950 — What each copy of a practice adds

- **Copy preview in the inventory (src/game/practice-card.ts, src/game/hud.ts, src/items/inventory.ts)**: from two held copies of a practice on, its card in the pause menu names the count in the title (Art Therapy ×2) and shows each stat's steps from the held copies down to none, and the statistics panel shows each stat with one copy fewer and now. With one copy nothing extra shows, and what a copy not held yet would do is never shown. The values come from the real stat layers (copy tables, falloff, caps and the synergies a copy opens), and nothing in the run changes.
- **No copy figures in the explanations (src/content/items/, src/i18n/locales/es.ts)**: the sixteen practices whose effect text mentioned copies or stacking no longer do, in English and Spanish. The rest of each text is unchanged.
- **Book (src/content/book/)**: the title of every plate panel may have 25 characters (it was 24), so the Spanish page names Caminar a tu propio ritmo in full.

Issue: https://github.com/yeagob/sotano/issues/950

#### Deployment notes

No deployment action required.

### #949 — Move along walls while clinging

- While clinging, use the normal movement controls to move up, down or sideways. Wall edges, gaps and obstacles stop movement; jumping still releases the wall.

#### Deployment notes

No deployment action required.

### #947 — Stolen Fire warms at most one heart per floor

- Stolen Fire's warmth (a positive fire seed) heals a quarter heart, at most four times per floor, so one heart in all. The allowance comes back on a new floor and when the place changes (a teleport into another zone, a biome change). Warmth at full health spends nothing.

#### Deployment notes

No settings or save migration required.

### #944 — Only the current world generator is kept before 1.0

- **Older generations are no longer replayed (src/core/seed.ts)**: `canReplayGeneration` accepts only the build's own `GEN_VERSION` (64), and a seed link's `v` no longer selects an older generator.
- **Pre-1.0 generation forks removed (src/world, src/game, src/render, src/save)**: the east-coast map and the old harbour, the old landmark stations, the single-tile alembic and kitchen of generation 50, the old Lucid Dream and wall-practice draws, the gated extra stations, central temple, wood protection, tree laboratories, cloud sanctuaries, outdoor atmosphere and the v52 reward migrations now always take the current path. The world of a current seed is unchanged.
- **Break: a run saved by an older generation cannot be continued.** It is not offered as Continue; its bytes stay behind the replace question until the player starts a New game. Progress, achievements, mastery and photos are untouched.
- **Break: a `.rootsave` file whose run is older loads only its progress.** Its run part is discarded (the existing "run discarded" line); the file itself is untouched.
- **Break: an old seed link (`?seed=…&v=52`) opens the same seed with the current generator**, so it builds today's world for that seed, not the one it was shared from.
- **Documented in RUN-SAVE §9.2 and RNG.md.**

#### Deployment notes

No deployment action required. Players with an older run in progress lose that run (not their progress) on the first load of this build.

### #903 — A companion always offers its heart after four closed rooms

Issue: https://github.com/yeagob/sotano/issues/903

- **Heart offer (src/game/ally-gifts.ts, src/game/game.ts)**: a friendly companion that has accompanied you through four closed rooms now always offers its heart when a Listener is approached with no heart in hand. The 20% chance is removed.
- Only the first eligible companion in slot order gives the heart, once per demand; the other companions do not offer for it.

#### Deployment notes

No deployment action required.

### #872 — The minimap is drawn sharper

- **Minimap (src/game/hud.ts, src/game/minimap.ts)**: the map is drawn at a whole multiple of its size on screen, so it no longer looks pixelated and blurry at any map size or on high-density screens. Its layout, colours and size are unchanged.

Issue: https://github.com/yeagob/sotano/issues/872

#### Deployment notes

No deployment action required.

### #839 — Lighter title screen with a saved run

- **Continue title (src/main.ts, src/game/save-menu.ts)**: with a saved run, the title keeps its own lit opening room behind Continue instead of rebuilding the saved world in a hidden second renderer. The title uses less memory and starts drawing sooner; Continue still restores the run exactly where it was saved, and a run that cannot be rebuilt stays stored.

Issue: https://github.com/yeagob/sotano/issues/839

#### Deployment notes

No deployment action required.

### #801 — A lighter load

- **Compulsive shopping (src/content/items/consumerism.ts)**: carrying capacity is reduced by one in addition to the existing placement and throwing penalties.
- **Reduced carrying capacity (src/game/game.ts)**: excess carried objects are dropped newest first when any effect reduces the available space.

#### Deployment notes

No deployment action required.

### #801 — Dollar eyes for Consumerism

- Comprar compulsivamente now has a face with dollar signs for eyes and a straight green mouth.

#### Deployment notes

No deployment action required.

### #800 — The book was changed

- The book was changed.

#### Deployment notes

No deployment action required.

### #709 — Potion recipe polarity

- **Alembic**: mixtures with parts of beings brew with negative intentions; plant/mineral-only mixtures use positive intentions. The wrong polarity preserves ingredients and displays a hint. The recipe book and tutorial explain both routes.

#### Deployment notes

No deployment action required.

### #674 — Frost coat checked: only the frozen being turns white

- **A test that two beings of one kind never share the coat (tests/frost-tint.test.ts)**: two projections built from the same model have no material in common, and freezing one leaves the other's colours, glow and vertex colours exactly as they were. Nothing changes in play.

Issue: https://github.com/yeagob/sotano/issues/674

#### Deployment notes

No deployment action required.

### #595 — Remember Breathing in the secret room

- After the dimension's post-it is complete, finding the secret room places Remember Breathing in front of its portal, to pick up there. It is placed once per run, never while a copy lies in the world or is held, and never duplicated.
- Before the post-it is complete, the secret room behaves as before and gives nothing.
- The mastery achievement for Remember Breathing counts when the practice is picked up.

#### Deployment notes

The saved record gains one optional flag (the post-it is complete, kept across runs). Older saves without it are read as not complete. No stable ID changes.

### #488 — Pacing of the deep circles (generation 64)

- **Quiet rooms on floors 8 and 9 (src/world/floor.ts, src/content/levels.ts)**: no walk from the start meets more than three fights in a row; the next normal room holds no projections and always a chest. Every other quiet room is a crossing, a room you build your way through with no fight in it.
- **A Listener on every random floor (src/content/presences/index.ts)**: floors 6 to 9 each keep one Listener, as the Tree floors do, so Presences are easier to meet in the depths.
- **Generation 64 (src/core/seed.ts)**: `GEN_VERSION` moves from 63 to 64 (`QUIET_DEEP_GENERATION`), so the pacing is on for every new run. This bump changes floors 6 to 9 for every seed; floors 0 to 5 are unchanged. The seed pins are re-recorded for generation 64.
- **Old runs**: runs saved at generation 63 are unsupported. They are not offered for Continue and stay behind the replace question until the player starts a new game; a generation 63 seed link opens the run at generation 64.

Issue: https://github.com/yeagob/sotano/issues/488

#### Deployment notes

`GEN_VERSION` is 64. Players with a run saved at generation 63 lose Continue for that run (the save is kept until they accept replacing it). The atlas source stamp is re-baked because `src/core/seed.ts` is one of its hashed sources; the atlas image is unchanged.

### #361 — The main menu's Floors category is now Places

- The progress category that counted floors is called Places (Lugares in Spanish). Its contents and percentage are unchanged, and so is the achievement that comes with it.
- The bestiary achievement, Ninguna bestia sin nombre / No Beast Left Unnamed, now unlocks when the Bestiary percentage reaches 100%. That percentage also counts creatures, presences, the Boundary, guardians and herds, not only projections. Players who already earned it keep it.

#### Deployment notes

No deployment action required.

### #228 — Listening to the Heart

- **Practice (src/content/items/menders-thread.ts):** the Mender's promised Thread now fills its new heart container, heals another heart and extends invulnerability after damage. Additional copies may be made only with the Twinning Draught after obtaining the original.

#### Deployment notes

No deployment action required.

## 0.5.5-beta · 2026-12-18

### #1068 — Keep the full tree silhouette on approach

- **Tree landmark (src/render/tree-landmark.ts)**: The broad distant crown remains visible until the last 100 blocks. The actual bark takes over across the final approach without a translucent outline.
- **Edits (src/game/game.ts)**: Player placements and excavations take priority while the editable tree is in streaming range.

Issue: https://github.com/yeagob/sotano/issues/1068

#### Deployment notes

No deployment action required. The distant display does not change saves, terrain, or tree growth.

### #1066 — A continuous giant tree and a varied climb

- **Tree trunk (src/world/tree.ts)**: New runs show a continuous trunk with gradual bark changes and roots that reach the clearing.
- **Spiral stairs (src/world/tree.ts)**: The first four flights offer distinct challenges of increasing difficulty, including the swim-up water column.

Issue: https://github.com/yeagob/sotano/issues/1066

#### Deployment notes

No deployment action required. Existing runs keep their original tree geometry and stairs.

### #1062 — Affirmation crate copies no longer create loot

- Copied crates keep their appearance and can still be carried and placed, but never generate rewards when broken.
- Natural crates keep their original reward behaviour. Existing saves are not migrated because their earlier crate copies did not record their origin.

#### Deployment notes

No deployment action required.

### #1060 — Lighter chest rendering at the Diamond Castle

- **Diamond Castle chests (src/render/chest-model.ts)**: Draw fewer pieces at once, with the same appearance, opening animation and rewards.

Issue: https://github.com/yeagob/sotano/issues/1060

#### Deployment notes

No deployment action required.

### #1057 — Potion descriptions and stat icons

- **Potion feedback**: Show the localized effect description together with its stat icons and values.

#### Deployment notes

No deployment action required.

### #1056 — Repeat the active inventory item label

- Press an occupied inventory slot's number key to see the item name again, even if it is your only item and is already selected.

#### Deployment notes

No deployment action required.

### #1048 — Search and inspect full potion recipes

- Both recipe books search complete potion effects and ingredient details; open a potion or ingredient to read its details in a larger card.

Issue: https://github.com/yeagob/sotano/issues/1048

#### Deployment notes

No deployment action required.

### #1037 — More time to read practice pickup cards

- Practice explanations stay on screen twice as long. A click or tap still dismisses immediately, and movement only dismisses after three distinct presses.

#### Deployment notes

No deployment action required.

### #1034 — Recipe Book — Distinct ingredient family names

- Ingredient families and bestiary headings use distinct names from the body parts they describe. Potion paths, recipes and discovery rules are unchanged.

#### Deployment notes

No deployment action required.

### #1017 — Connect the Dots stacks its splits

- **Connect the Dots**: each additional copy adds another generation of split intentions and one block of carrying capacity. The current projectile limit remains in effect.
- **Connect the Dots icon**: three blocks linked inside a circle, approved by Santiago.
- **The Roots Recipe Book**: this practice is non-stackable.
- **Box Breathing**: revised practice text.

#### Deployment notes

No deployment action required.

### #1014 — Symbolic Act's thrown blocks follow bomb effects

- **Symbolic Act**: thrown blocks use the corresponding positive or negative bomb effect without spending a bomb. Each copy adds 10% to the block blast's force and radius and improves throwing strength.
- Harder thrown blocks retain stronger blasts, and the same improvement applies to Somatic Release's kicked blocks.

#### Deployment notes

No deployment action required.

### #1013 — Restore the original Symbolic Act icon

- **Symbolic Act (src/content/items/catharsis.ts)** once again shows a purple block surrounded by sparks.

Issue: https://github.com/yeagob/sotano/issues/1013

#### Deployment notes

No deployment action required.

### #1013 — A new puzzle cube for Symbolic Act

- **Practice art and wording (src/content/items/catharsis.ts, src/i18n/locales/)**: four rays around a puzzle cube evoke the burst on impact. The pickup and pause lines now match, with new examples in the teaching.

Issue: https://github.com/yeagob/sotano/issues/1013

#### Deployment notes

No deployment action required.

### #1010 — Share your food with allies

- **Sharing food (src/content/items/breakingbread.ts)**: meals strengthen allied projections too, and the force notice appears only when strength rises.

#### Deployment notes

No deployment action required.

### #1007 — Projection status on impact

- **Projection bars (src/entities/enemies.ts)**: a projection's bar appears briefly when hit or reached by a positive intention, including allied projections and bosses. Allied health is shown on the friendly half of the bar; a fresh projection starts without a bar.
- **Friendly healing (src/game/game.ts)**: positive intentions continue to heal a damaged ally after combat, capped at its maximum health.

#### Deployment notes

No deployment action required.

### #1005 — Choose stacked practices at the way down

- **What changed (src/game/hud.ts)**: Each copy of a repeated practice is a separately numbered offering at the descent toll.
- **What changed (src/game/game.ts)**: The exact selected copies are taken, and an already-open way down cannot charge again.

Issue: https://github.com/yeagob/sotano/issues/1005

#### Deployment notes

No deployment action required.

### #1003 — Bounce Back shows both the recovery and the ricochet

- **Practice icon (src/content/items/bounceback.ts)**: a figure rises from one knee as a blue shot rebounds along the raised arm.

Issue: https://github.com/yeagob/sotano/issues/1003

#### Deployment notes

No deployment action required.

### #1003 — Bounce Back intentions lose force as they rebound

- **Bounce Back (src/content/items/bounceback.ts)**: each rebound retains 75% of the intention's speed and force; each additional copy adds one more rebound. The practice text was revised.

#### Deployment notes

No deployment action required.

### #1001 — Find the sources of potion ingredients

- **Recipe Book (src/game/recipe-book.ts)**: See which part each recipe needs and which beings can provide it. Search for a potion to narrow the illustrated field guide to matching discoveries.

Issue: https://github.com/yeagob/sotano/issues/1001

#### Deployment notes

No deployment action required.

### #950 — Practice statistics comparison

- **Practice statistics**: selecting a practice compares current effective values with and without all of its copies, and shows the difference in the Statistics panel.
- **Tutorial**: the State heading is now Statistics in both languages; the written guidance and screenshots use the new heading.

#### Deployment notes

No deployment action required.

### #826 — Distant landmarks

- The great tree and four outer landmarks now blend into the landscape as they recede. The mountain temple keeps its supporting slope in distant views.

Issue: https://github.com/yeagob/sotano/issues/826

#### Deployment notes

No deployment action required.

## 0.5.4-beta.f1 · 2026-12-16

### #997 — Temporarily disable Dowsing

- Dowsing no longer appears in gameplay or affects existing runs while it is being redesigned.

#### Deployment notes

No deployment action required.

## 0.5.4-beta · 2026-12-15

### #984 — A new icon for Take Perspective

- **Take Perspective (src/content/items/ahamoment.ts)**: three voxel figures recede into the distance as the intention jumps between them. The practice itself is unchanged.

Issue: https://github.com/yeagob/sotano/issues/984

#### Deployment notes

No deployment action required.

### #981 — A robot for Art Therapy

- **Art Therapy (src/content/items/arttherapy.ts)**: the icon now shows a colourful block robot and the missing piece beside its feet. It moves to the Sacral chakra (Hara); its body is Emotional only. Healing rules are unchanged.

Issue: https://github.com/yeagob/sotano/issues/981

#### Deployment notes

No deployment action required.

### #979 — Unique practices and Bilateral cadence

- Affirmation, Inclinarte and The Art of Nourishment are non-stackable. Affirmation still copies blocks made by earlier intentions. Practice grants, pools and duplication follow the same uniqueness rule. Their existing icons and unlocks are unchanged.
- Bilateral Stimulation now explains its existing cadence scaling and alternation without changing how it works.

#### Deployment notes

No deployment action required.

### #978 — Receiving Insight

- **Receiving Insight (src/content/items/boltfromtheblue.ts)**: the Crown practice now sends a red or white ray to up to four projections. Additional copies add two targets and two force per ray. White rays heal wounded allies or build trust with hostile projections. With no targets, four harmless rays light the room.

Issue: https://github.com/yeagob/sotano/issues/978

#### Deployment notes

No deployment action required.

### #974 — Learning grows with practice

- Learning now shows a spoon stirring a pot. Each extra copy adds 30 seconds to timed brews and restores another quarter heart per brew or meal.

#### Deployment notes

No deployment action required.

### #974 — Practice text review

- Learning, The Art of Nourishment, Art Therapy and Bow Your Head share one short line between pickup and pause. Their bilingual text has been revised without changing effects. Bow Your Head now specifies that the reduced damage is projection contact damage.

#### Deployment notes

No deployment action required.

### #970 — Bilateral Stimulation: the small dance

- Bilateral Stimulation now belongs to the Sacral chakra and the physical body. The pickup and pause share a new line about shifting your weight from side to side, and the teaching expands on the exercise. Its cadence, alternating hands and icon are unchanged.

#### Deployment notes

No deployment action required.

### #970 — Edit practice classifications

- The practice editor can change a practice's chakra and its bodies, independently. Both changes are shown before publishing.

#### Deployment notes

No deployment action required.

### #965 — Find potion recipes in either book

- **Recipe Book and Art of Nourishment**: search potion recipes by name in either book.

#### Deployment notes

No deployment action required.

### #963 — Projection silhouettes

- **Projection redesign (src/content/enemies/index.ts)**: the regular projections have new silhouettes that express their patterns, without changing how they behave.

Issue: https://github.com/yeagob/sotano/issues/963

#### Deployment notes

No deployment action required.

### #948 — Affirmation copies the block actually hit

- **Affirmation** uses the exact voxel hit at edges and corners instead of occasionally selecting its neighbour. Its existing rules for free space, materials and one copy per intention are unchanged.

#### Deployment notes

No deployment action required.

### #535 — Fifteen retuned projection encounters and safer ground routes

- **Movement and terrain** (src/enemies/vault.ts): Burnout and Reactivity vault hazards, Perfectionism cuts a dash lane, Isolation raises ice again and Diogenes visibly collects blocks.
- **Timing and pressure** (src/content/enemies): three staggered Tribunal bolts, two Margin lobs, field healing from Never Enough, a distinct Noise cue and a four-block moving pull from Craving.
- **Five more patterns** (src/enemies/variations.ts): Despondency rains down marked drops, Rumination orbits, Autopilot keeps moving, Resentment grows faster and Scarcity consumes a stolen prize every three seconds.
- **Lava ledges** (src/entities/enemies.ts, #955): ground projections stop before an exposed lava drop without blocking a safe leap or a bridge.

Issue: https://github.com/yeagob/sotano/issues/535

#### Deployment notes

No deployment action required.

### #535 — Forty projections, forty ways to react

- **Projection encounters** (src/content/enemies): all 40 standard forms now have tell, movement, response, and recovery tuned to their identity. Duda feints and charges, Impulso lands where it marked, La salida fácil crosses the ceiling, and the deepest rooms introduce reflected lanes, isolated hollows, and repeated or staggered attacks.
- **Counterplay and performance** (src/enemies): existing collisions, cover, combat states and effects are reused. The new warning shapes reuse the existing instanced warning mesh, with no new shaders or assets. Queued room attacks stay in their room and can be interrupted or shielded by cover according to their shape. Allies, bosses and room rosters keep their own rules.

Issue: https://github.com/yeagob/sotano/issues/535

#### Deployment notes

No deployment action required.

### #340 — Companions and optional challenges

- **Friendship and Teachers**: turn a projection or a boss into an ally to meet a companion that echoes your ordinary intentions. Teachers upgrades the same companion.
- **Eight optional burdens**: before descending, open Practices in the Roots to choose one clearly marked challenge for this run. None appear in random rewards or count towards chakras.

#### Deployment notes

No deployment action required.

## 0.5.3-beta.f2 · 2026-12-15

### #957 — Keep newly generated dungeon floors from setting wooden blocks alight

- Wooden blocks touching a face of a generated fire or lava source are now ordinary stone in new runs. Fire still spreads as before during play.
- Existing runs keep their original generation so Continue does not lose progress.

#### Deployment notes

No deployment action required.

## 0.5.3-beta.f1 · 2026-12-14

### Fixed

- Opening Practices at the moment a chakra unlocks no longer stalls the game. The chakra animation waits for the menu to close, and the game retries its checkpoint after the animation.

## 0.5.3-beta · 2026-12-14

### #941 - A more generous start in the Roots

- **Starting rewards (src/content/tables/roots-mastery.ts)**: new runs at mastery 0–3 get the level-15 rewards in the Roots. The normal curve resumes at level 4, and runs already under way keep their original rewards.

Issue: https://github.com/yeagob/sotano/issues/941

#### Deployment notes

No deployment action required.

### #939 - A new ending for Platinum

- **Platinum (src/game/platinum-afterlight.ts)**: the extra page after Unity now unfolds in time with an original melody.

#### Deployment notes

No deployment action required.

### #924 - The tutorial was changed

- The tutorial was changed.

#### Deployment notes

No deployment action required.

### #923 — Intentions find their voice

- **Intention sounds:** Positive and negative shots now use the approved brighter sounds, while keeping the original synthesized sounds as a fallback if the recordings cannot load.

#### Deployment notes

No deployment action required.

### #918 — A new achievement reward

- **Achievement sound:** the approved three-second «Luz entre las hojas» melody now celebrates every achievement. The existing sound remains a fallback if the recording cannot load; practice pickups now use the approved Brote echo, with their original cue as fallback.

#### Deployment notes

No deployment action required.

### #902 — The Roots' mastery rewards grow at a steadier pace

- **Roots rewards curve (src/content/tables/roots-mastery.ts)**: the keys, bombs, hearts, free chests and crate luck the Roots lay now grow quickly over the first ten mastery levels, then more and more slowly up to level 100. Mastery in the high 30s lays about 60 % of the full reward and the 60s about 80 %, where before both laid nearly all of it. Level 100 lays the same things as before, with crates giving something 20 to 60 % of the time instead of 25 to 75 %.
- **Unlocks unchanged**: the extra practices (levels 10, 25 and 30), the Recipe Book, the richer free chests (33 and 70), the Roots' call (50), the altar (80 and 90) and the second Sanctuary (100) stay at their levels.
- **Saves (src/save/run-snapshot.ts)**: the mastery level is unchanged for every save. A run already under way keeps the rewards its Roots laid; the new curve applies from the next run.

Issue: https://github.com/yeagob/sotano/issues/902

#### Deployment notes

No deployment action required. No save-format version bump: run snapshots gain an optional `rootsCurve` field; a snapshot without it resumes on the old curve.

### #900 — A short way up from the Roots into the Tree

- **The ascent after the Shadow (src/world/staircase.ts)**: The way up now opens from a ring room of the Roots into the hollow heart of the floor, climbs a two-turn spiral straight under the giant tree and comes out at the centre of its roots hall, instead of the long tunnels to the world's corner and the walkway back across the surface.
- **The roots hall (src/world/tree.ts)**: When the way up is open, the well's mouth replaces the small mound at the centre of the hall.
- **The Surface Draught (src/i18n/locales/en.ts)**: Its description no longer says the staircase comes out where it lands; it still lands in the same place.

Issue: https://github.com/yeagob/sotano/issues/900

#### Deployment notes

No deployment action required. A run saved before this change resumes with the staircase it was carved with; every new run carves the new way up.

### #899 — The photo camera recharges on a change of biome

- **Photo recharge (src/game/game.ts, src/game/polaroid.ts)**: a change of zone (the desert, the ice, the mountain, the sea's port, the open land, the sky, a dimension, a teleport or a realm change) gives the floor's photo back, so one more photo may be taken there. Staying in one zone recharges nothing.
- **Camera text (src/i18n/locales/en.ts, src/i18n/locales/es.ts, src/content/items/instantcamera.ts)**: the Instant Camera's effect and the photo control's hint say so.

Issue: https://github.com/yeagob/sotano/issues/899

#### Deployment notes

No deployment action required.

### #894 — Footsteps respond to the ground

- **What changed (src/audio/footsteps.ts)**: Quiet footsteps now change with the surface underfoot, from stone, sand and leaves to wood, ice, clouds and glass.

Issue: https://github.com/yeagob/sotano/issues/894

#### Deployment notes

No deployment action required.

### #893 — The map follows the area you are in at every height

- **Map by area, not height (src/game/game.ts)**: A high jump or a climb in the forest no longer switches the map to the giant tree; the tree's maps show only when you are inside the tree's story.

Issue: https://github.com/yeagob/sotano/issues/893

#### Deployment notes

No deployment action required.

### #892 — Irimi's dash breaks the open world

- **Dash into the open world:** Irimi's dash now breaks the blocks of the open world the way it breaks blocks in rooms, so dashing into a tree in a forest breaks it. Blocks in rooms work as before. (src/game/game.ts)
- **Dash in the Ego cave:** during its approach, Irimi's dash now breaks the cave blocks it runs into, as it does in rooms. (src/game/game.ts)

Issue: https://github.com/yeagob/sotano/issues/892

#### Deployment notes

No deployment action required.

### #891 — The giant tree's branches are longer and spread all around the trunk

- **Eight branches (src/world/branches.ts, src/world/tree.ts)**: the branch story now has eight limbs about 45 degrees apart, instead of six on two sides. Six carry the same courses, mechanics and practices as before; the two at 45 and 225 degrees are bare limbs with nothing on them.
- **Longer branches (src/world/branches.ts)**: each limb reaches as far out as the world allows along its direction, two blocks short of its edge: about three times its old length east and west, two and a half times on the diagonals and one and a half times north and south. The ends of two branches are now far apart, so no jump from one branch skips another's course.
- **Courses the length of their branch (src/world/branches.ts, src/world/tree.ts)**: each course now starts just outside the trunk and runs to its ball at the tip as one challenge. Its mechanic repeats in rounds with a still rest between them, then its hardest pieces up to the perch, so there is no bare stretch of branch before the challenge. The crumble keeps its delays.
- **Only the platforming (src/world/tree.ts, src/game/round-map.ts)**: there is no longer a line of bough under each course, nor a platform under its ball. A branch with a course is only its platforming, from a short stub at the trunk to the ball, so a fall is a fall to the ground and the reward cannot be reached by walking along the branch. The branch story's map no longer draws a line for these branches, only their balls.
- **One object per branch (src/game/branch-gifts.ts, src/world/branches.ts, src/world/tree.ts)**: each of the six courses holds one body practice, in its ball at the end: Fartlek, Double Jump, Yielding to the Wall, Wall Jump, Irimi and Ledge Grab. Flow and Child's Pose are no longer branch practices, and Every Way Out now asks for these six. Nothing lies on the start ledges any more, and the beams' branch no longer has loose cubes floating over it.
- **A practice you already hold is swapped (src/game/branch-gifts.ts, src/game/game.ts, src/items/pool.ts)**: if you already hold the practice a branch's ball holds, the ball holds instead a random movement practice you do not have: Fartlek, Flow, Irimi, Child's Pose, Lion's Mane, Double Jump, Wall Jump, Yielding to the Wall or Ledge Grab (never the Triple Jump). If you hold every one, the ball is empty.
- **Two more practices in the treasure rooms (src/content/items/ledge-grab.ts, src/content/items/wall-slide.ts, src/core/seed.ts)**: Ledge Grab and Yielding to the Wall can now be found in treasure rooms. This changes which practices new runs lay on their pedestals, so the seed generation goes from 61 to 62.
- **The tutorial was changed.**
- **Yielding to the Wall is a cling (src/physics/wall-slide.ts, src/entities/player.ts)**: this practice changes for every player, not only on the branches. Falling against a wall while leaning into it now sticks you there until you jump, instead of slowing your slide. You can shoot from the wall, and a cling never climbs: only Ledge Grab climbs onto a block. A jump leaves the cling. With Double Jump or Wall Jump it is that jump; without them you drop straight down.
- **Courses on the diagonals (src/world/branches.ts, src/world/course.ts)**: the crumble and pulse courses lie on diagonal branches, laid on the diagonal grid with the same gaps and timings; a sliding piece can slide along any branch.
- **Round map (src/game/round-map.ts)**: the branch story's map shows the eight limbs, the six balls and reaches the farthest tip.
- **Test bench (src/debug/test-panel.ts)**: with `?test`, a new button, "Giant tree · branch floor", takes you to the centre of the hall where the branches start.

Issue: https://github.com/yeagob/sotano/issues/891

#### Deployment notes

New runs use seed generation 62 (`GEN_VERSION`): the same seed code lays some different practices on its pedestals than it did under generation 61. Older seed links do not guarantee the same world layout in this beta. In particular, if a run was saved on one of the original tree branches, the block beneath that position may have moved. Start a new run if the old route is no longer traversable.

### #871 — Chests opened in a lucid dream drop their contents

- **Chests in a lucid dream (src/game/game.ts)**: a chest opened while Lucid Dream is active now drops what it kept onto the floor. Its contents used to fall through the world and vanish.

Issue: https://github.com/yeagob/sotano/issues/871

#### Deployment notes

No deployment action required.

### #867 — Monster parts can be pushed

- **Parts on the floor:** walking into a part you have no room for in your hand pushes it away from you, as a red heart at full health is pushed on the Roots. A part you can carry is picked up as before (`src/game/game.ts`, `pushesLoose`).
- **Pushed parts:** a pushed part slides, stops on the floor, and falls through an open way down to the floor below. It keeps what it is and can be used like any part you pick up (`src/entities/pickups.ts`).

Issue: https://github.com/yeagob/sotano/issues/867

#### Deployment notes

No deployment action required.

### #865 — Practice cards close with any key or button

- **Practice card (src/input/input.ts, src/game/game.ts)**: a practice card now closes with any key on the keyboard or any button on a gamepad, as well as with a click or a tap. A key pressed while the card is open closes it on its release; the move keys (W A S D and the arrows) included, and Enter still confirms on its press. While the card is open its move keys still move the player and scroll its text. The key or button that closes the card does nothing else in the game.

Issue: https://github.com/yeagob/sotano/issues/865

#### Deployment notes

No deployment action required.

### #860 — No black specks under the ceiling roots

- **What changed (src/render/room-dressing.ts)**: The small roots on the ceilings of the starting hall and the Sanctuary room are shaded like the ceiling they hang from, so they no longer show as black specks when you walk beneath them.

Issue: https://github.com/yeagob/sotano/issues/860

#### Deployment notes

No deployment action required.

### #853 — More kitchens and alembics

- **What changed (src/world/floor.ts)**: From generation 61, the current one, each floor from 1 to 8 has a 20 % chance of one extra kitchen or alembic, placed after the guaranteed ones. It can be a second one on a floor that already has its type, or the first one of the other type. The guaranteed kitchen on floor 1 and alembic on floor 2 stay where they are.

Issue: https://github.com/yeagob/sotano/issues/853

#### Deployment notes

The extra roll is gated at generation 61 (`EXTRA_STATIONS_GENERATION`, `src/core/seed.ts`), and `GEN_VERSION` is 61, so new runs and new seed codes get the extra stations. Generation 60 is still replayed and keeps its world (shared links with `v60` open as before). Generations 60 and older build no extra station. Nothing to do.

### #848 — Cubes hit cubes

- **What changed (src/physics/debris.ts, src/game/game.ts)**: A thrown block, or a kicked block that flies fast enough, now hurts another loose block it hits, by the same amount it would hurt a projection at that speed. A struck block loses health and breaks when none is left; a plain kick or a slow one does nothing.

Issue: https://github.com/yeagob/sotano/issues/848

#### Deployment notes

No deployment action required.

### #844 — A click outside the menu closes it on every screen

- **Practices and the other screen tabs (src/game/hud.ts, src/game/menu-pointer.ts)**: a click or tap on the backdrop outside the open screen's card now closes it, as Back does. This covers the Practices tab, the star map, the recipes and the photos. Before, only the menu's own pages closed this way, so a click outside the Practices card left the screen open.
- **Clicks inside the menu**: a click inside the card keeps the screen open, as before.

#### Deployment notes

No deployment action required.

## 0.5.2-beta · 2026-12-12

### #913 - Book update

- The book was changed.

#### Deployment notes

No deployment action required.

### #911 — Tutorial update

- **Tutorial (`src/content/book/`)**: the tutorial was changed.

Issue: https://github.com/yeagob/sotano/issues/911

#### Deployment notes

No deployment action required.

### #907 — Share button on the title menu

- **Share button beside the community links (index.html, src/game/interface.css)**: a Share button with a share icon sits next to YouTube and X / Twitter on the title menu. It shares the game's address. Its labels are in English and Spanish.
- **System share sheet (src/game/site-share.ts)**: where the device or browser offers a share sheet, it opens with the game's title, text and link. Cancelling it does nothing.
- **Copied link (src/game/game.ts)**: where there is no share sheet, the link is copied and a toast says "Link copied".
- **Shown link (src/game/game.ts)**: if the link cannot be copied either, the toast shows the link itself.

Issue: https://github.com/yeagob/sotano/issues/907

#### Deployment notes

No deployment action required.

## 0.5.1-beta.f4 · 2026-12-12

### #906 — Mobile is brighter, and a brightness bar on the Graphics page

- **Phones start brighter (src/render/brightness.ts, src/game/settings.ts)**: on a touch device the rooms start 15 % brighter; a desktop starts as before. The phone's start holds until the player moves the bar.
- **Brightness bar (index.html, src/game/hud.ts)**: on the menu's Graphics page, from −50 % (darker) to +50 % (brighter), in steps of 5. The arrow keys, the d-pad, the − and + buttons or a drag all move it.
- **Torches and practice lights give less light as a room gets brighter (src/render/room-light.ts, src/render/dynamic-lights.ts)**: above +40 % the torches, fires, practice and intention lights switch off, and the room keeps its ambient light.
- **Saved with the other graphics options (src/game/settings.ts)**: the choice is kept in the browser. A saved value always wins over the phone's start, and an older save keeps working.

Issue: https://github.com/yeagob/sotano/issues/906

#### Deployment notes

No deployment action required.

## 0.5.1-beta.f3 · 2026-12-12

### #898 — Escape the desert worm’s jaws

- **Worm encounter (src/entities/sand-worm.ts)**: The wild worm rises and dips as it swims. Its bite throws you up and away from the jaw that caught you, with room to recover before it can bite again.
- **Sand (src/world/sand-fall.ts)**: Sand no longer falls into the space you occupy while the hostile worm is pinning you. Walls remain solid and normal escape controls remain available.

Issue: https://github.com/yeagob/sotano/issues/898

#### Deployment notes

No deployment action required.

## 0.5.1-beta.f2 · 2026-12-12

### #895 — Call the worm from across the desert

- **Desert encounters (src/entities/sand-worm.ts)**: The worm can hear you beyond the desert's outer margins, not only in the deep basin. Footsteps and landing impacts bring it closer, but waiting on the spot does not.
- **Exploration (src/game/game.ts)**: Ride and tame it throughout the desert to earn Prescience without first finding the desert castle.

Issue: https://github.com/yeagob/sotano/issues/895

#### Deployment notes

No deployment action required.

## 0.5.1-beta.f1 · 2026-12-12

### #888 — Detect Spanish on first launch

- **Browser language (src/i18n/startup.ts)**: The game and its loading screen automatically use Spanish in Spanish browsers. English is the fallback, and saved choices are unchanged.

Issue: https://github.com/yeagob/sotano/issues/888

#### Deployment notes

No deployment action required.

## 0.5.1-beta.1 · 2026-12-12

### #884 — A guide to the 100 achievements

- **Roots wall panels (src/game/roots-keeper.ts)**: add a bilingual, five-spread guide between the tutorial and book, using the in-game achievement notices.
- **Compatibility (src/game/roots-book.ts)**: keep the original saved book-page identities and migrate a current run's wall cursor without rewriting its book progress.
- **Image budget (src/render/tablets.ts)**: load shared WebP sheets on demand and cap their decoded cache.

#### Deployment notes

No deployment action required.

### #882 — An extra page at the Sun

- **Epilogue (src/game/illumination-finale.ts)**: adds a bilingual, hand-drawn coda for the Platinum route; ordinary journeys keep their original ending.

Issue: https://github.com/yeagob/sotano/issues/882

#### Deployment notes

No deployment action required. The caller must pass the newly earned Platinum flag to enter the extra page.

### #881 — Chakra discoveries and Kundalini

- **Chakras (src/game/hud.ts)**: discoveries stay marked in the inventory between runs. Bonuses still depend on the practices held now.
- **Kundalini Serpent (src/items/inventory.ts)**: contributes one practice to each chakra.
- **Achievements (src/game/game.ts)**: record when all seven chakra bonuses are active together in one run.

#### Deployment notes

No deployment action required.

### #881 — The Platinum Sun gate

- **Sun arrival (src/game/game.ts)**: check for all 99 active prerequisite achievements before the shared ending, excluding historical records and debug runs.

#### Deployment notes

No deployment action required.

### #881 — A lasting gift from the Sun

- **Lucid Dream (src/content/items/luciddream.ts)**: reaching the Sun for the first time makes this practice a permanent Roots starting gift instead of a random drop. Existing Sun completions qualify and old runs keep their original practice placements.

#### Deployment notes

No deployment action required.

### #881 — A little longer

- **Sanctuary (src/game/meditation-app.ts)**: choosing another meditation after completing a sitting, instead of taking the reward, awards a new achievement.

#### Deployment notes

No deployment action required.

### #881 — Discover the secret chamber and remember breathing

- **Secret chamber (src/game/game.ts)**: track actually entering the chamber, even without the Cartographer's map clue.
- **Remember Breathing (src/game/game.ts)**: track the first real acquisition from the completed dimension challenge on return, never a generic practice grant.

#### Deployment notes

No deployment action required.

### #881 — Surface, Hell, and Yin and Yang milestones

- **Surface and Hell (src/game/game.ts)**: recognize first surface arrival by any route and count entering the exterior Hell region whether its lava has changed, the player survives, or the player dies.
- **Yin and Yang (src/game/game.ts)**: complete Tree floor five after allying the previous four bosses in the same run.

#### Deployment notes

No deployment action required.

### #881 — The Platinum achievement board

- **Achievements (src/content/achievements.ts)**: 100 active milestones, with a special ending for reaching the Sun after all 99 others.
- **Progress and practice references (src/game/achievements-view.ts)**: locked and earned achievements share stable numbered slots, and practice details show their catalogue numbers and IDs.
- **Historical badges (src/game/achievements.ts)**: preserve earned records for retired achievements separately from current mastery.

#### Deployment notes

No deployment action required.

## 0.5.0-beta.1.f1 · 2026-12-12

### #878 — Sky guardian order and stair rewards

- **Sky ascent (src/sky/floors/cloud-sanctuaries.ts)**: Panda is first and Koala is second on a new ascent.
- **Guardian rewards (src/sky/sky-realm.ts)**: Each guardian's practice appears on the landing halfway up the newly opened staircase.

Issue: https://github.com/yeagob/sotano/issues/878

#### Deployment notes

No deployment action required. Existing Koala-first checkpoints keep their order and collected gifts.

## 0.5.0-beta.1 · 2026-12-12

### #873 — Reconcile the Tree floors around a yin-yang temple

- **Tree floors (src/game/game.ts)**: keep converted bosses and fully befriended encounter rooms friendly on return; award a floor reconciliation achievement and a separate achievement for befriending all five Tree bosses.
- **Central temple (src/world/central-temple.ts)**: add the enlarged fifth-floor court and the circular yin-yang seal that opens into floor six.
- **Updraft (src/game/game.ts)**: let a converted Tree boss open a reversible current from its floor entrance shaft to the floor above.

#### Deployment notes

No deployment action required.

### #869 — The Reflecting Draught refuses in the sandbox and during a transition

- **Reflecting Draught (src/game/game.ts, src/i18n/locales/en.ts, src/i18n/locales/es.ts)**: it is refused, and its flask kept, in the sandbox and during a realm transition, as the Twinning Draught is. Each has its own copy in English and Spanish.

Issue: https://github.com/yeagob/sotano/issues/869

#### Deployment notes

No deployment action required. Saves are not changed.

### #868 — Wait for the Wanderer's invitation

The Wanderer waits before the first meeting and while its invitation is open. The followed lap starts after the card closes, so the player has a fair chance to stay beside it and receive its gift.

#### Deployment notes

No deployment action required.

### #863 — Clarify intention Force and Straight Flight terminology

- **Player-facing stats (locales and item text)**: intention damage is presented as **Force / Fuerza**; shot range before gravity is presented as **Straight flight / Vuelo recto**. Values, physics, and internal stat IDs are unchanged.
- **Design documentation and tests**: document the distinction between intention force and damage dealt, and that straight-flight time combines with shot speed to determine distance before gravity.

#### Deployment notes

No deployment action required.

### #857 — The Discernment Elixir works during a fight

- **Discernment Elixir (src/game/game.ts, src/i18n/locales/en.ts, src/i18n/locales/es.ts)**: drinking it during a fight opens the chooser, as it does anywhere else. The refusal "Not while a fight holds this room" is removed; the sandbox and realm transition refusals stay.

Issue: https://github.com/yeagob/sotano/issues/857

#### Deployment notes

No deployment action required. Saves are not changed.

### #854 — Sintonía / Rapport charges loose cubes

- **Negative intentions (src/game/game.ts)**: the first two hits charge an ordinary loose cube, and the third makes it detonate like a bomb where bombs work.
- **Kick, throw and hold (src/render/hands.ts)**: held charges keep their sparks. Moving charged cubes damage nearby hostile projections within 2 or 4 blocks, depending on charge.

#### Deployment notes

No deployment action required.

### #850 — Keep the Discernment Elixir’s fight restriction

- The Discernment Elixir still waits until the fight is over. Travel potions still let you leave a fight.

Issue: https://github.com/yeagob/sotano/issues/850

#### Deployment notes

No configuration or save changes.

### #849 — Fire stays local around living roots

- Open flames can still burn exposed blocks, but green wood and living leaves ignite less readily. Fire spreads much less readily along their exposed surfaces and no longer spreads internally through solid timber.
- Burnt living wood leaves a short ember that cannot relight neighbouring living wood. Crates and direct lava contact keep their usual behaviour.

Issue: https://github.com/yeagob/sotano/issues/849

#### Deployment notes

No configuration or save migration. Previously destroyed blocks are not regenerated.

### #845 — Travel potions work during a fight; the Ego copy; the lion's mane wink is removed

- **Travel potions (src/game/game.ts, src/content/travel.ts)**: the Homeward, Surface and Skyward Draughts no longer refuse during a fight. A sealed room, a challenge or a boss fight does not hold the player: the potion takes them out. The refusal for the Ego ending stays, with its own copy: "Not while the Ego ending holds you." (English and Spanish).
- **Lion's Mane (src/content/items/lionsmane.ts, src/i18n/locales/es.ts)**: the wink message on a head-broken block is removed, with its toast and its hook.

Issue: https://github.com/yeagob/sotano/issues/845

#### Deployment notes

No deployment action required. Saves are not changed. A save taken during a fight can now travel out of it at once.

### #842 — Modifier names on practice details

- Each modifier in the pause menu’s practice details shows the stat’s name next to its icon and value, in English or Spanish.

Issue: https://github.com/yeagob/sotano/issues/842

#### Deployment notes

No configuration or save changes.

### #837 — A real loading screen

- The opening screen shows the game emblem, a short line from the book, and progress that reflects finished startup work.
- A fresh visit starts in English. A saved language choice or URL override is respected.
- The block textures are prepared ahead of time; the browser can still draw them if that file is unavailable.
- Loading a saved run has an indeterminate bar; a failed startup offers a retry instead of leaving the loading screen stuck.

Issue: https://github.com/yeagob/sotano/issues/837

#### Deployment notes

No configuration change. Package the new atlas with the game. A CrazyGames submission is a separate step requiring the device checks in the testing guide.

### #832 — Acceptance practice wording

- **Acceptance (src/content/items/acceptance.ts)**: the shorter title and new line appear on pickup and in the pause menu. The effect and longer teaching are unchanged.

Issue: https://github.com/yeagob/sotano/issues/832

#### Deployment notes

No deployment action required.

### #829 — Prescience guides you on the surface

- **Exterior bearings (src/game/prescience-compass.ts)**: Prescience helps you find the three castles, the harbour and the way back to the giant tree, with a separate arrow for the destination in your current biome.

Issue: https://github.com/yeagob/sotano/issues/829

#### Deployment notes

No deployment action required.

### #828 — Discover the far lands

- At a few hundred blocks out, the four outer landmarks leave a first hint: a hazy roofline or a few lights along the ground when hills hide your way.

Issue: https://github.com/yeagob/sotano/issues/828

#### Deployment notes

No configuration, save migration or deployment action required. Builds on the exterior view in #827.

### #826 — The tree reaches the horizon

- The giant tree stays visible from its roots to its canopy across the exterior. Approaching it brings more of the real blocks into view.

Issue: https://github.com/yeagob/sotano/issues/826

#### Deployment notes

No deployment action required.

### #824 — Community channels on the title screen

- **Community links (index.html)**: find the official YouTube channel and X/Twitter profile below the main menu actions.

Issue: https://github.com/yeagob/sotano/issues/824

#### Deployment notes

No deployment action required.

### #821 — Tutorial update

- The tutorial was changed.

Issue: https://github.com/yeagob/sotano/issues/821

#### Deployment notes

No deployment action required.

### #819 — Heal allied projections without growing them

- **Allied projections (src/entities/growth.ts)**: positive intentions heal injured allies and dungeon bosses without making them bigger. Neutral creatures still grow. Continue restores oversized projections from earlier saves to their original size.

Issue: https://github.com/yeagob/sotano/issues/819

#### Deployment notes

No deployment action required.

### #817 — Simulate a late-game loadout

- **Test bench (src/debug/test-panel.ts)**: Roll 35 random practices and a supply of bombs, keys and extra hearts in one click.

Issue: https://github.com/yeagob/sotano/issues/817

#### Deployment notes

No deployment action required.

### #811 — The horizon's song
- Travelling away from the tree in a cardinal direction can begin an uncut journey song; returning fades it out.
- The full stereo track is a lazy-loaded 1,064,276-byte file, separate from the 4 MB segmented music pool; it is not fetched at boot.

Issue: https://github.com/yeagob/sotano/issues/811

#### Deployment notes

No configuration required. The journey track is fetched only when the cue begins.

### #791 — See your progress with the sky guardians

- A positive bomb or missile that reaches a deity now advances its alliance meter 20 times as much as a normal hit.
- The active deity shows its alliance progress. A blocked positive hit no longer incorrectly tells you to use positive intentions.

#### Deployment notes

No configuration changes.

### #788 — The Ego has more to say

- The Ego rises between attacks to taunt you and hint at why damage alone isn't enough.

#### Deployment notes

No configuration changes.

### #787 - R Key achievement

- **New achievement "R Key" / "Tecla R" (src/content/achievements.ts)**: brewing the Rebirth Draught in an alembic, by either of its two recipes, unlocks it once. It is one mastery level, like every achievement, and shows in the corner notice and the Achievements section.
- **Words (src/i18n/locales/en.ts, es.ts)**: the name and the description, in English and Spanish.

Issue: https://github.com/yeagob/sotano/issues/787

#### Deployment notes

No deployment action required. The achievement count grows from 85 to 86: saves made before this change keep every unlock they have, and the new achievement starts locked for them.

### #785 — Skyward Draught: a cloud potion up to the sky

- **Skyward Draught (src/content/potions.ts, src/content/recipes.ts)**: a new potion, *Brebaje de las nubes* in Spanish. Drinking it asks first, then takes the player to the first floor of the sky, its arrival deck. It is spent on use, with no limit per run, and works from any floor and any place on the surface. Brewed from two cloud cubes, or from a golden eagle's mind and a cloud cube.
- **Travel (src/game/game.ts, src/content/travel.ts)**: the Skyward Draught is refused, and its flask kept, in the sandbox, during a realm transition, while a fight holds a room, during the Ego ending, and when the player already stands on the arrival deck. The Homeward Draught is refused in the Ego ending for the same reason.
- **Book (src/i18n/locales/en.ts, src/i18n/locales/es.ts)**: the name, effect, question, answers, controls and refusals in English and Spanish.

Issue: https://github.com/yeagob/sotano/issues/785

#### Deployment notes

No deployment action required.

### #784 — Surface Draught

- **New potion (src/content/potions.ts, src/content/recipes.ts)**: the Surface Draught, brewed from grass and dirt, or from a heart of the mountain goat and grass. It is found in chests and crates like the other drinks.
- **Going up (src/game/game.ts, src/content/travel.ts)**: drinking it asks first on an offer card ("Go up to the surface?"); "Not yet" keeps the flask. A yes takes the player to the grass above the Roots, where the staircase comes out, from any floor or from the sky, and the run goes on with its practices, hand, hearts, keys and active potions.
- **No limit per run**: the flask is spent on each use, and it can be drunk again. It is refused and kept when a fight holds the room, during a transition, in the sandbox, and on the surface already.

Issue: https://github.com/yeagob/sotano/issues/784

#### Deployment notes

No deployment action required.

### #783 — The Ego's battle and passage into light

The Ego's presence, movements and attacks now have their own sound, and the world dissolves into light after the final dialogue. The floor-nine collapse, arrivals at the cave, achievement sound and practice pickup remain unchanged.

#### Deployment notes

No deployment action required.

### #783 — A second way to the Sun

A single run that befriends every boss of the Roots and then the Shadow can open a tenth floor. Deep in a new cave, the Ego cries out and charges. Stand your ground with positive intentions loaded to begin a reflection on your journey. Stopping the charge with positive intention earns “Only Love Is Real” as the reflection begins. The final jump to the Sun is still yours.

#### Deployment notes

No configuration is required. The in-game reflection is generated locally. The isolated Floor 10 test shortcut is available in development and Preview only.

### #778 — Clearer potion recipes

The Roots Recipe Book illustrates ingredients and labels potion stats and durations. It reveals routes using parts of beings, while plant and mineral routes remain available to discover separately.

#### Deployment notes

No deployment action required.

### #775 — Gifts of imagination

- Beings in the Roots and the Tree can offer a gift or an ingredient when they grow to their full size.
- Habitat memories now survive a saved run.

Issue: https://github.com/yeagob/sotano/issues/775

#### Deployment notes

No deployment action required.

### #774 — Beings of Imagination

- **What changed (src/i18n/locales, docs/design/built/creatures/README.md)**: the tree's peaceful beings are called Beings of Imagination / Seres de la imaginación in the guilt card and design naming guide. The book is being reviewed separately.
- **Why**: distinguish these beings from the exterior wildlife and the projections.
- **How verified**: the English and Spanish guilt strings and unchanged identifiers were reviewed.

#### Deployment notes

No deployment action required.

### #770 — Tutorial changes

- The tutorial was changed.

Issue: https://github.com/yeagob/sotano/issues/770

#### Deployment notes

No deployment action required.

### #770 — Tutorial changes

- The tutorial was changed.

Issue: https://github.com/yeagob/sotano/issues/770

#### Deployment notes

No deployment action required.

### #769 — Mossling rest is visible

- **What changed (src/game/game.ts, src/entities/enemies.ts)**: resting by a Mossling now gives a readable breathing response and heals a half heart gradually, once per creature.
- **Why**: the first creature's act of care should be visible, and not be spent at full health.
- **How verified**: `tests/mossling-rest-game.test.ts` covers timing, interruption, budget and legacy completion; browser verification remains required.

#### Deployment notes

No deployment action required.

### #764 — Journey through the clouds

- **Journey (src/sky/cloud-travel.ts)**: Gliding on solid Sky clouds with Journey now grants its own achievement.

#### Deployment notes

No deployment action required.

### #763 — Cloud sanctuaries above the tree

- Reach Koala at the first cloud island and reveal the next guardian and a wide cloud staircase with each victory. Five guardians still lead to the same Sun.
- The Elephant starts on dry terraces. The second phase floods the basin for an underwater encounter; leaving the arena drains it.

Issues: https://github.com/yeagob/sotano/issues/763 and https://github.com/yeagob/sotano/issues/754

#### Deployment notes

New seeds use generation 57. Existing runs and versioned links from generations 50–56 retain their original worlds.

### #759 — A clearer, adjustable map

- **Map size (index.html)**: the desktop map starts larger, with a size setting.
- **Close-up (src/game/star-map.ts)**: zoom the floor map and see what you left in explored rooms.

Issue: https://github.com/yeagob/sotano/issues/759

#### Deployment notes

No deployment action required.

### #758 — Ice giant footsteps

- **Ice giant chase**: wardens walk 30% more slowly, chip unedited natural ice in a bounded trailing footprint and produce a local step tremor with spatial audio and ice fragments.
- **Access and persistence**: the castle, player-edited blocks and supporting soles remain protected; reduced-motion users do not get camera shake. No saved data format or attack timings change.

Issue: https://github.com/yeagob/sotano/issues/758

#### Deployment notes

No deployment action required.

### #757 — Mountain eagles return for another pass

- **Mountain encounters (src/game/mountain-wildlife.ts)**: more eagles and goats inhabit the ascent and the ridges; old homes and their outcomes are preserved.
- **Wing gust (src/game/mountain-wildlife.ts)**: eagles follow a moving target with a delay, then climb high before returning. Read the direction of their wind to tell a push from a pull.

Issue: https://github.com/yeagob/sotano/issues/757

#### Deployment notes

No deployment action required.

### #756 — See the worm's progress and control

- **Desert worm**: Its visible meter reports positive intention power and swallowed explosions, and clear messages distinguish riding, taming and steering.

Issue: https://github.com/yeagob/sotano/issues/756

#### Deployment notes

No deployment action required; saves and combat rules are unchanged.

### #755 — Wu Wei restores air faster

- **What changed (src/game/game.ts)**: Wu Wei restores your air twice as fast when you can breathe again.

Issue: https://github.com/yeagob/sotano/issues/755

#### Deployment notes

No deployment action required.

### #753 — Clearer inventory sections

- **Inventory (src/game/hud.ts)**: Statistics start expanded; the chakra tree opens when the first chakra is unlocked. Both can still be collapsed by the player.

Issue: https://github.com/yeagob/sotano/issues/753

#### Deployment notes

No deployment action required.

### #751 — Read and escape deep projection effects

- **Deep rooms (src/content/enemies)**: Sulk guards a larger area, Apathy leaves a slower marked pulse, Burnout leaves a short exhaust zone and Paralysis has a wider inner tether that holds once for 0.9 seconds instead of slowing. Early floors and attack damage are unchanged.
- **Deep volleys (src/content/enemies)**: Diogenes signals a pair of arcing throws and The Easy Way Out sends a jumpable ring far enough to reach a pursuer.
- **Status HUD (src/game/hud.ts)**: compact, unboxed bilingual icons and labels show slow, freeze, silence and hold until each ends; long stacks of flasks remain in two columns beside the badges on small landscape screens, clear of the stick.

Issue: https://github.com/yeagob/sotano/issues/751

#### Deployment notes

No deployment action required.

### #748 — Clearer projection ingredients

- **Ingredients**: Body, Mind and Heart now identify their source projection more clearly. Existing shells, threads and Essence keep their names.
- **Projections**: Reviewed projection names are clearer in both languages; the roster and behaviours are unchanged.

Issue: https://github.com/yeagob/sotano/issues/748

#### Deployment notes

No deployment action required; IDs, recipes and saves are unchanged.

### #746 — Visible stat names in the inventory

- **Stats panel**: every row keeps its icon, localized name and value visible. Compact potion and practice notices remain icon-first. Refined the Damage, Distance, Size, Mining, Speed and Invulnerability icons, and clarified the Shot Drop and Invulnerability labels in both languages.

Issue: https://github.com/yeagob/sotano/issues/746

#### Deployment notes

No deployment action required.

### #737 — Desert worm, diamond refuge and the guardian below

- Joined the worm's body at its seams and increased clearance above the rider when tunnelling. Grounded diamond grants refuge after a pass. A slain worm returns after two to three minutes of walking on sand; a tamed guardian stays below.

#### Deployment notes

No deployment action required.

### #736 — Ice wardens keep pursuing across their own tracks

- Castle defenders keep stable footing and can skirt corners, sidestep other bodies and clear natural ice across their pursuit range (src/entities/ice-giants.ts, src/game/game.ts).

Issue: https://github.com/yeagob/sotano/issues/736

#### Deployment notes

No deployment action required.

### #735 - Exterior creature ingredients

- **Parts**: ice giants, goats, eagles, rays and sharks can leave body, mind or heart ingredients on genuine defeat, using the existing alchemy system.
- **Save safety**: stable reward claims survive Continue without rerolling the existing creature loot.

Issue: https://github.com/yeagob/sotano/issues/735

#### Deployment notes

No deployment action required.

### #733 - Read stat changes by shape

- **Player feedback**: potions, practices and the inventory use distinct stat symbols alongside their values. Select an inventory stat to discover its localized name.

Issue: https://github.com/yeagob/sotano/issues/733

#### Deployment notes

No deployment action required.

### #732 — Readable mountain charges and eagle dives

- **Mountain encounters (src/game/mountain-wildlife.ts)**: eagles gently steer early in their dive then commit. Goats make room before threatening a charge instead of starting one at point-blank range.

Issue: https://github.com/yeagob/sotano/issues/732

#### Deployment notes

No deployment action required.

### #731 — A living harbour

- Explore more reefs and shark patrols around the harbour. Wild rays and sharks now show the familiar two-sided intention meter and can be befriended individually without progressing nearby dungeon encounters.

#### Deployment notes

No deployment action required. The extra habitats apply to G56 and later; existing maps, cave depths and oxygen do not change.

### #730 — Face chest locks towards the approach

Chest locks now prefer a clear approach and face the nearest room door or exterior entrance where possible. Tight hinges still use the short opening animation. Chest placement, rewards, seeds and saved state are unchanged.

#### Deployment notes

No deployment action required.

### #721 — Better rewards in locked chests

Locked chests offer a bounded additional chance of a practice or a blood heart. The existing extra potion odds remain higher when no practice drops.

#### Deployment notes

No deployment action required.

### #720 — Readable landmark approaches and castle passages

Both maps follow the actual outer biome before a castle or harbour is entered. The enlarged map distinguishes open paths from blocked or unsupported cells and follows the current Tree or Sky level instead of showing the crown everywhere.

#### Deployment notes

No deployment action required. No generator, save format or RNG changes.

### #720 — Local minimaps for exterior landmarks

The village and castles show moving corner and full-screen maps of the surrounding walk-height terrain rather than the dungeon grid.

#### Deployment notes

No deployment action required.

### #718 — Walk into the west harbour at sundown

- New coastal layouts have a timber walk from shore to the village and a small tied-up boat. The western sun appears overhead well before the harbour and sets halfway behind the waterline as you approach.

#### Deployment notes

No deployment action required.

### #717 - Faith and mountain wildlife

- **Mountain life**: mountain wildlife can appear on the lower slopes and in legacy surface worlds without altering their terrain.
- **Faith**: the former Self-Efficacy practice keeps its ID and makes surviving mountain goats and eagles allies, including after Continue and streaming.

Issue: https://github.com/yeagob/sotano/issues/717

#### Deployment notes

No deployment action required.

### #716 — Deeper harbour dive

- The new harbour in generation 56 adds the landward boardwalk and a deeper Wu Wei cave. The practice sits twice as deep and the first dive goes past the limit of your breath.

#### Deployment notes

Generation 56 is used by new runs. Runs and explicit seeds from generations 50–55 retain their terrain and can be continued or imported. The two Tree laboratories and four pairs of exterior stations carry forward.

### #716 — Sea wildlife and Wu Wei

- More harbour rays and a second giant shark now stream around the coast. Their health bars are visible while wild, and finding Wu Wei turns the sea life friendly for the rest of the run.

#### Deployment notes

No deployment action required.

### #715 — Practice card and favicon

- **Practice card (src/game/hud.ts)**: tap to close or wait 3–5 seconds; scrolling stops the timer and the closing tap cannot fire.
- **Favicon (public/favicon.png)**: the Umbral cover emblem appears in the browser tab.

Issue: https://github.com/yeagob/sotano/issues/715

#### Deployment notes

No deployment action required.

### #714 — Ice wardens see over low ridges

- **Ice wardens** (`src/entities/ice-giants.ts`): guards now spot and pursue the player over small rises from their elevated heads. High walls still provide cover.

Issue: https://github.com/yeagob/sotano/issues/714

#### Deployment notes

No deployment action required.

### #713 — Safer landings and harder-hitting thrown blocks

- **Discharge (src/game/game.ts)**: the first landing only cracks an intact floor block; further landings can break it.
- **Symbolic Act (src/content/items/catharsis.ts)**: harder thrown blocks make stronger, wider blasts.

Issue: https://github.com/yeagob/sotano/issues/713

#### Deployment notes

No deployment action required.

### #709 — Plant and mineral potion recipes

- **Plant and mineral brewing (src/content/recipes.ts)**: every drinkable potion has an alternative recipe using blocks without creature parts, shown in the Recipe Book.
- **Echo (src/content/recipes.ts)**: its plant and mineral recipe carries a deterministically selected eligible practice.

Issue: https://github.com/yeagob/sotano/issues/709

#### Deployment notes

No deployment action required. Existing combinations of these blocks that made Plain Tonic now make the listed potions; old creature recipes are unchanged.

### #708 — Timed potions and active-effect flasks

- **Potions count time, not rooms (src/game/potion-effects.ts)**: temporary effects keep working across regions and show their remaining time as coloured flasks under bombs and keys.
- **Preserve active effects on Continue (src/save/run-snapshot.ts)**: new saves retain exact remaining time and older saves convert existing effects without resetting the run.

Issue: https://github.com/yeagob/sotano/issues/708

#### Deployment notes

No deployment action required. Legacy potion effects are converted when a run is resumed; the save and generation versions are unchanged.

### #703 - Journey on solid clouds

- **Glide across Cielo (src/sky/cloud-travel.ts)**: Journey now doubles grounded travel on permanent solid clouds below Totality, leaving a silver trail. Exposed low cloud steps and their crests behave like natural sand dunes.
- **No new terrain or shortcuts (src/game/game.ts)**: mist, cage blocks, built walls and the final ascent do not grant glide. The existing deck and all guardian passages stay as they were.

Issue: https://github.com/yeagob/sotano/issues/703

#### Deployment notes

No configuration, save migration or generation change.

### #699 - Working kitchens and laboratories in the outer landmarks

- **Diamond Castle, Ice Temple and Mountain Temple**: each now has a native cookfire and a working two-block laboratory. Their own ingredients and remaining uses survive Continue.
- **West harbour**: the potter's and boatwright's houses hold the two stations without moving the existing chests.

Issue: https://github.com/yeagob/sotano/issues/699

#### Deployment notes

New runs use world generation 54. Existing generation 50–53 runs and versioned seed links keep their original layout and progress; no save migration or player action is required.

### #697 - Mountain goats and golden eagles

- Mountain goats and golden eagles inhabit the mountain approach. Goats telegraph a stronger running headbutt. Eagles hover nearby to channel a 2.5-second gust without damage, or signal a straight, dodgeable dive and climb away after the pass.
- Both are optional encounters: use positive intentions to befriend them or negative intentions to release them. The climb and existing saved terrain stay unchanged.

#### Deployment notes

No deployment action or save migration required. Existing builds and saves retain their terrain and checkpoint columns.

### #693 - Journey and the desert dunes

- **Ride the dunes (src/physics/sand-travel.ts)**: Journey lets a traveler glide at twice their ordinary speed on dry desert sand, step up untouched low slopes and take a small hop at a natural dune crest; player-built sand can be glided over, never climbed automatically.
- **A reward inside the diamond castle (src/world/desert-castle.ts)**: discover Journey as its own pickup and earn a new achievement when you collect it. The locked chests and both worm rewards are unchanged.

Issue: https://github.com/yeagob/sotano/issues/693

#### Deployment notes

No configuration or migration required. Existing v52/v53 runs keep their world and can return for the reward; older maps do not gain a castle.

### #690 - A new epilogue for Unity

- After the real leap into the Sun, the four farewell lines are drawn on the light itself, with an original bell/celesta score that grows through the ascent and resolves at the invitation to share the light.
- The ending is readable with reduced motion and can be acknowledged by keyboard, mouse, touch or gamepad. The five guardians, leap, achievement and return to the Roots keep their existing rules.

#### Deployment notes

No deployment or save migration is required. The score is synthesised locally and uses the existing music volume and mute.

### #687 - Escape the desert worm's shove

- **Move while being pushed (src/entities/sand-worm.ts)**: When the roaming worm sweeps you along, jump towards a flank to get clear. The push respects the ground and walls; attacks remain dangerous.

Issue: https://github.com/yeagob/sotano/issues/687

#### Deployment notes

No deployment action required.

### #684 - Reduce stalls when loading the outer terrain

- **Outer terrain streaming (src/render/chunks.ts)**: the far lands stream their mesh work in shorter slices when arriving or continuing, without changing the map, detail or view distance.

Issue: https://github.com/yeagob/sotano/issues/684

#### Deployment notes

No deployment action required.

### #682 - A clearer dive marker at the west harbour

- An anchor carved onto the west harbour's existing canopy marks the dive square (src/render/port-fittings.ts).
- Pale inlays mark the submerged mouth. Its route, terrain, and saved positions are unchanged (src/render/port-fittings.ts).

Issue: https://github.com/yeagob/sotano/issues/682

#### Deployment notes

No deployment action required. This art is only selected by generation 53; generation 52 and earlier retain their existing layouts.

### #680 - Restore warm lighting in title backdrops

- **New Game and Continue: the real scene keeps its torch light** (`src/game/game.ts`, `src/render/room-dressing.ts`). The opening room and the saved-run view now use the same local light as play from the first rendered frame, without stepping the world, changing the camera, or touching the save.

Issue: https://github.com/yeagob/sotano/issues/680

#### Deployment notes

No configuration, save migration or player action required.

### #678 - Explore the western sea and the eastern mountain

- New worlds place the sea and furnished harbour west of the tree and the mountain temple east. The harbour's dock, moorings, dive cave and ray patrols now face the new coastline; the temple's approach still faces the tree.
- The north ice and south desert stay where they were. Dev Inspect labels point to the declared directions of the current run.

Issue: https://github.com/yeagob/sotano/issues/678

#### Deployment notes

No configuration changes or reset. New games use generation 53; v50–52 worlds keep their original terrain, location, practices, profile and unmodified saves. Versioned links and exported slots keep their generation.

### #677 - Four skies along the roads beyond the Tree

- A clear high sun builds over the desert, aurora curtains cross the ice sky, mountain ridges rise above a cloud deck, and the coast catches a low sunset in the water. Light and sky blend across the approaches.
- The Tree's climb and the Sky realm remain separate. Mountain wind is a sight and sound, not a force. Earlier generation layouts keep their original weather.

#### Deployment notes

No deployment or save migration is required. The blended atmosphere is selected only at generation 53 and later.

### #675 — Living flames on the Sun of the Sky

- **Living solar flames (src/sky/render/sun.ts)**: the upper Sky reveals curved flames and rolling arcs as you climb; the first light, final jump and ending are unchanged.

Issue: https://github.com/yeagob/sotano/issues/675

#### Deployment notes

No deployment action required.

### #675 - Let the Sky sun grow into view

- **Solar approach (src/sky/render/sun.ts)**: the final Sun first appears as a distant point and grows gradually, instead of appearing at once. Its entrance and nearby appearance are unchanged.

#### Deployment notes

No deployment action required.

### #674 — Frozen enemies and creatures turn frost white

- **A frozen being is frost white (src/render/frost-tint.ts)**: while any projection, boss or creature is frozen, its body takes a frost-white coat with a faint cold glow; its eyes, sockets and marks keep their colours, so its shape and detail still read. The coat leaves the moment it thaws, stays steady if the freeze is renewed, and a hit still flashes over it. Only the frozen being changes.
- **Sky creatures too (src/sky/render/creature-view.ts)**: a frozen deity or minion of the sky shows the same coat.

Issue: https://github.com/yeagob/sotano/issues/674

#### Deployment notes

No deployment action required.

### #666 — Ice guards chase through spires and announce distinct strikes

- **Fight the ice wardens (src/entities/ice-giants.ts)**: wardens chase farther from their posts and stop where they lose you. They break untouched ice spires in their way but leave the castle and rebuilt ice obstacles intact. Their legs take half as much excavation, and a deep enough pit can topple an intact giant.
- **Read the next attack (src/render/ice-giants-view.ts)**: look for a foot above a solid circle or a maul winding back above a broken ring. Each has a different warning sound. The eye sweep declares one line and never retargets; contact freezes you and rims the screen with frost.

Issue: https://github.com/yeagob/sotano/issues/666

#### Deployment notes

No deployment action required. Existing runs, terrain generations, warden identities and lost blocks are preserved. Previously saved leg wounds above the new load limit become a fully cracked but intact support cube.

### #666 - Smaller squads at the northern ice castle

- **Ice wardens (src/entities/ice-giants.ts)**: a new run has five to ten guardians, with sentries covering both gates. Continuing an older run keeps all of its existing guardians and their injuries.

Issue: https://github.com/yeagob/sotano/issues/666

#### Deployment notes

No deployment action required. No run or terrain generation reset; saved rosters and their identities remain unchanged.

### #666 - Every ice-warden cube is equally tough

- **Uniform ice hardness (src/entities/ice-giants.ts)**: Heads, bodies and equipment now take as many clean hits as the legs of the same warden. Cracks survive Continue. Only losing the legs' support or footing can topple a giant.

Issue: https://github.com/yeagob/sotano/issues/666

#### Deployment notes

No deployment action required.

### #666 - Structural ice giants guard the northern castle

- **Ice-temple encounters (src/entities/ice-giants.ts)**: seven to twenty-one towering voxel guards patrol the castle approaches; two can physically block the gates. They crack and raise ice on footsteps, telegraph stomps and ice-maul strikes, and take turns charging a marked ground-sweeping eye beam. A late sprint or sidestep dodges the fast sweep; a miss can leave one ice voxel without blocking either entry. The seed gives them different silhouettes and very long, bent torsos. They can stand from nearly fourteen to over twenty-seven blocks tall when the terrain fits. Their spiked pauldrons, chipped crowns and breakable mauls share the actual voxel hit geometry. Break the load-bearing leg cubes to topple them; the three sizes now take 10, 20 or 50 base negative hits per leg cube, with visible cracking. Other body cubes retain their old resistance. There is no health bar or knockback.
- **Continue (src/save/run-snapshot.ts)**: the roster and chosen sizes, partial leg wear, missing cubes, toppled guards and surviving sweep ice persist on eligible worlds; runs without the ice landmark are unaffected.

Issue: https://github.com/yeagob/sotano/issues/666

#### Deployment notes

No deployment action required. The encounter activates only when the generator supplies the ice-temple landmark (#662).

### #665 - A giant shark in the west harbour

- Watch a giant shark circle in the open water past the quay. Slip by behind it or dodge the warned charge on your way to the flooded cave.
- Both of the existing rays remain, and the cave, its reward and saved terrain are unchanged.

Issue: https://github.com/yeagob/sotano/issues/665

#### Deployment notes

No deployment or save migration action required. The shark visits the existing v53 west harbour, uses no saved fields and never changes the map.

### #665 - Clean up the harbour ray silhouette

- The reef ray's two glowing eyes no longer flicker into its head. Its two-step tail fits its swimming clearance so it does not poke through the reef while it turns or warns. Patrol, warning timing, damage and saved encounters are unchanged.

#### Deployment notes

No deployment action required.

### #665 - Wu Wei at the harbour

- Freediving is now Wu Wei. It keeps fourfold air and clearer water, while greatly improving swimming and adding moderate damage against submerged foes.
- The existing reef rays are unchanged. You can avoid them and collect the practice without defeating them.

Issue: https://github.com/yeagob/sotano/issues/665

#### Deployment notes

No deployment or save migration action required. Existing Freediving ownership and the landmark achievement are retained.

### #665: A working harbour, locked house chests and life beneath the pier

- The eastern boardwalk leads to eight furnished homes with berths, work corners and one locked chest each (`src/world/port-village.ts`).
- Dive under the Wave Gate to find Freediving (Apnea) in a flooded cave. Collecting it fills the new four-times-larger breath reserve at once. It also clears the view underwater without changing the view above the surface.
- Swim beyond the dock to encounter a territorial ray. It signals before charging, and cannot follow you out of the sea (`src/game/harbour-ray.ts`).

Issue: https://github.com/yeagob/sotano/issues/665

#### Deployment notes

No configuration changes. Enable only with the new exterior-world generation and common locked-chest registration. Existing runs must reconstruct their original village, not adopt this layout or gain its new chests.

### #663 - A summit labyrinth for the western mountain

- A staged outdoor landmark expands the stone shrine into 49 climbing galleries with four open approaches, a star-stone altar and twelve spaces reserved for one-, two- and three-key chests.
- Adds the summit pedestal anchor for the fixed Self-Efficacy reward. The temple keeps the capped towers and high lancets, with softer local-stone frames, occasional timber lintels, compacted-earth footings and traces of frost below skylights.

Issue: https://github.com/yeagob/sotano/issues/663

#### Deployment notes

No deployment action required for this generator alone. It is not selected by existing worlds. Enable it only through the versioned outdoor-world and persistent keyed-chest integration; retain the old shrine when reconstructing older runs.

### #662 - A doorless labyrinth in the northern ice

- **Northern ice temple (src/world/ice-temple.ts)**: a seeded 55-by-55 ice maze with towering keeps, stone and obsidian framing, diamond accents on its highest spires, open portals at both ends and ten treasure alcoves for chests that take one, two or three keys. A separate altar holds Thought Stopping in v52, the practice that freezes projections struck by an intention. Guarding the Centre, the automatic freezing sphere, stays with the Koala.

Issue: https://github.com/yeagob/sotano/issues/662

#### Deployment notes

Ship with the shared exterior-landmark registry, keyed chest persistence and historical-generation routing; the standalone geometry does not change older worlds.

### #661 - Find the diamond castle in the worm desert

A roofed diamond maze with four spires, a 48-block crown, nine locked gallery caches and three locked, terraced caches outside. The fortress stands above three diamond terraces, each three blocks high. Breach the sealed entrance at dune level and climb the internal stairs; keys are for the treasure, not for the gate. Mine diamond with normal tools (four times obsidian's health), lure a breach into a wall, or steer a tame worm through it. Unsupported sand falls in voxel ticks and remains terrain. Settling sand and the worm's cuts get distinct sound and dust. A player buried at eye level takes periodic solid-block damage until they get clear.

Issue: https://github.com/yeagob/sotano/issues/661

#### Deployment notes

No storage-format migration. Coordinate the shared exterior registration and generation selector before releasing.

### #658 - Affirmation works with positive breath

- **Affirmation (src/combat/weapons.ts)**: a positive breath now places up to one block copy, even with multiple strands.

Issue: https://github.com/yeagob/sotano/issues/658

#### Deployment notes

No deployment action required.

### #649 - Slide down walls with a Body practice

- **Wall slide (src/physics/wall-slide.ts)**: take up an optional practice on the tree branches that slows a fall when you lean into a wall, without granting a wall jump.

Issue: https://github.com/yeagob/sotano/issues/649

#### Deployment notes

No deployment action required.

### #648 — Tame the great worm by calming it, and meet it as a rising cobra

- Taming the desert worm is now a measure of calm instead of a count of hits. Each positive intention on its head, fired from its head, calms it by its force; it is tame at 2000, and the calm never drains, also across saves.
- Remember Breathing now calms the worm too, when its beam meets the head from above.
- There is no calm bar: the worm shows its calm itself. For a few seconds after each good intention lands on its head from above, the joints between its plates shift from cold blue to gold; once tame, they stay gold.
- When the worm is tamed, a card tells you clearly that it obeys you and how to ride it; while you steer, the top of the screen reads "Worm · it obeys you".
- Blasts the worm swallows have their own count at the top of the screen ("Worm · blasts swallowed 1/3"). Each one reddens its head; three still kill it, and a worm that has swallowed one or two can still be tamed.
- On a tame worm, pressing jump lifts its head a little more each time, up to a limit, and it sinks back. To step off, hold jump or crouch (C, R3, or the body button on touch, which appears while you ride).
- The first time the worm surfaces in a run it always rises as a cobra and crushes; later surfacings open with either the cobra or its old leap.

#### Deployment notes

No configuration changes.

### #641 — Remember Breathing no longer breaks loose cubes when positive

- **Positive beam (src/combat/weapons.ts, src/game/game.ts)**: a loose cube on the path of a positive Remember Breathing beam is no longer destroyed. It is placed back into its cell when it touches a solid block, and otherwise pushed along the beam, as a positive intention does.
- **Occam's Razor and One Clear Cut (src/combat/weapons.ts)**: with a positive intention, a loose cube in their cut is mended back into its cell or pushed, once per swing, and is no longer sliced or destroyed. A negative cut still destroys them.
- **Bombs in the way (src/game/game.ts)**: a positive beam or cut pushes a bomb in its way and no longer sets it off.
- **Negative beam (src/combat/weapons.ts)**: unchanged; a negative beam still destroys the loose cubes on its path.

Issue: https://github.com/yeagob/sotano/issues/641

#### Deployment notes

No deployment action required.

### #640 — Presences leave after their exchange

- **The Child (src/content/presences/index.ts, src/game/game.ts)**: it leaves in the frame its gift appears; a refused gift keeps it.
- **The Mender (src/content/presences/index.ts)**: it leaves once the Give is done.
- **The Gardener (src/game/game.ts)**: it stays on a partial give, and leaves once all three materials are given. A Continue after that does not bring it back.
- **The Cartographer (src/game/game.ts)**: it leaves on its chart when no secret is open on its floor; with a secret still open it stays until both are done.
- **The Elder** is unchanged: it keeps its place.

Issue: https://github.com/yeagob/sotano/issues/640

#### Deployment notes

No deployment action required.

### #470 — The Elder's listening

- **Listen in messages (src/game/hud.ts, src/content/presences/elder-story.ts)**: the Elder reads a page of the book as 3 to 7 messages. Each message is revealed letter by letter.
- **Choose to stop (src/game/game.ts)**: two buttons, Stop listening (always there) and Continue listening (enabled 5 seconds after each message starts). Stopping ends the talk with nothing given.
- **The reward waits for the last message**: it is given once the last message is heard, not when it first appears.
- **Controls (index.html, docs/architecture/input/README.md)**: Enter, the pad A or a tap continues once enabled; Escape, the pad B or the button stops.

Issue: https://github.com/yeagob/sotano/issues/470

#### Deployment notes

No deployment action required. A run that stopped the Elder mid-page resumes at the same message index on the new reading; the save format is unchanged.

### #430 — Homeward Draught

- **New potion (src/content/potions.ts, src/content/recipes.ts)**: the Homeward Draught, brewed from living root and root bark, or from a heart of an emotion pattern and living root. It is found in chests and crates like the other drinks.
- **Going home (src/game/game.ts)**: drinking it asks first on an offer card ("Go back to the Roots?"); "Not yet" keeps the flask. A yes takes the player to the Roots, floor 0, from any floor, the surface, the tree, the sky or Totality, and the run goes on with its practices, hand, hearts, keys and active potions.
- **No limit per run**: the flask is spent on each use, and it can be drunk again. It is refused and kept when a fight holds the room, during a transition, in the sandbox, and in the Roots already.
- **Travel (src/content/travel.ts)**: the seam that moves the player to a named place, for the potions that follow it.

Issue: https://github.com/yeagob/sotano/issues/430

#### Deployment notes

No deployment action required.

### #398 — The Starlight Draught, and potion tiers

- **A new potion, the Starlight Draught (src/content/potions.ts)**: drunk, it starts the star state for 30 seconds, as the star heart does. A second draught starts the 30 seconds again. It does not heal. Its vegan recipe is meteor glass with diamond; its beings recipe is a golden eagle heart with meteor glass.
- **Every potion has a tier (src/content/potions.ts, src/content/tables/chests.ts, src/content/tables/crates.ts)**: chests find common potions most often and rare ones least; crates never give the rare ones.

Issue: https://github.com/yeagob/sotano/issues/398

#### Deployment notes

Saves keep their flasks: no save-format change and no migration. Chests and crates may now give the Starlight Draught and the other potions, by their tier weights. No deployment action required.

### #379 — The Art of Nourishment

- **Learn another way to brew (src/content/items/art-of-nourishment.ts)**: discover a practice that opens a recipe book for brewing with plants and minerals.

Issue: https://github.com/yeagob/sotano/issues/379

#### Deployment notes

No deployment action required.

### #379 — Two laboratories in the giant tree

- **Tree laboratories (src/world/tree.ts)**: New journeys can brew without a limit in the first trunk hall and the Leaves room at the top of the tree. Other laboratories keep their existing limits.

Issue: https://github.com/yeagob/sotano/issues/379

#### Deployment notes

New runs use generation 55. Existing generations 50–54 remain replayable and retain their original world layouts and station limits; the new laboratories appear in new runs only. No manual migration is required.

### #379 — The vegan book opens for good, an alembic on top of the tree, the Book of Secrets stays open

- **The Art of Nourishment (src/content/items/art-of-nourishment.ts)**: earning Every Way Out or winning the Panda keeps the vegan recipe book open in every later run. It can still be found in the treasure chests as before.
- **Alembic on top of the tree (src/world/tree.ts)**: a third alembic, with no brew limit, stands on the top pad of the star route, the last pad of the climb. No kitchen is placed in the tree.
- **The Book of Secrets (src/content/items/bookofsecrets.ts)**: once you have held it, the Recipe Book stays open in every later run, without the book in hand.
- **Generation 58 (src/core/seed.ts)**: new runs use generation 58, because the top alembic changes the stars. A code of generation 57 opens as a new code.

Issue: https://github.com/yeagob/sotano/issues/379

#### Deployment notes

No deployment action required. Saves are not migrated: a profile gains the discovered practice when it earns the unlock, and an older save that already holds Every Way Out opens the vegan book on read. The generation is now 58 (`GEN_VERSION`, `src/core/seed.ts`): a code or versioned link of generation 57 is no longer replayed and opens as a new code, and a saved run of generation 57 is deleted when the game reads it. The save record and the run format keep their versions. The tree's top alembic changes the stars of runs in generations 55 to 58 for a run that has not yet grown that story. An unfinished run saved in generation 57 is kept, not offered: the game cannot validate it now, so it waits behind the replace question, as every other unreadable save does. The cloud sanctuaries (their gifts, their checkpoints and the sky route) keep working in generation 58.

### #363 - Discover three exterior practices and finish the Roots' book

- Earn a separate achievement from the fixed practice in each of the ice temple, the port and the mountain temple. Entering a zone is not enough.
- Apnea refills your air when you collect it at its landmark source, after its new breath capacity takes effect.
- The book keeps the tutorial, Turning Back and Nice (Naaiiss in Spanish); finishing the actual last page replaces milestones 54 and 100. If you already reached it in an older build, revisit all the Roots rooms while showing that page and then finish the run.

Issue: https://github.com/yeagob/sotano/issues/363

#### Deployment notes

No configuration or saved-run format changes. Previously earned milestones on pages 54 and 100 remain as dated retired achievements and keep their mastery levels without counting toward current completion.

### #361 — Four achievements for the main menu's categories, and one for each deity of the sky

- **Nine Floors Beneath the Sun / Nueve pisos bajo el sol**: unlocked at 100% of Floors. Floors now also count the four Outer Void zones (the first time you stand in each) and the Sun (the ending of illumination), so the Floors percentage on the menu includes them; it has 27 floors instead of 22.
- **No Boss Left Uncanonized / No queda jefe por canonizar**: unlocked at 100% of Bosses (every boss destroyed or turned to your side at least once).
- **Knowledge Never Weighs Down the Kamino / El saber no ocupa Kamino**: unlocked at 100% of Practices.
- **The Hearth's Compostela / La Compostela del fogón**: unlocked at 100% of Recipes.
- The Bestiary has no new achievement: its 100% is already Know Thyself (bestiary.full).
- Five new achievements, one per deity of the sky, unlocked the first time you win it (turn it to your side): **Wide Awake / Bien despierto** (the giant panda), **Holding On Lightly / Sostener sin aferrarse** (the koala), **The Weight Set Down / El peso en el suelo** (the elephant), **Pride at Rest / El orgullo descansa** (the lion), **The Wind Drops / Amaina el viento** (the horse).
- The Bosses part of the percentage now counts 19: the 14 floor bosses and the 5 deities.
- Two achievements are removed: **Down to the Roots / Hasta la raíz** (dying on the Roots' floor) and **Brick by Brick / Ladrillo a ladrillo** (1000 blocks placed). Mind Crafter stays. A save that earned them keeps them, but they no longer count toward mastery.
- The achievements catalogue goes from 88 to 95 (four categories, five deities, two removed). Achievements already earned are kept.
- The names are proposals and may change.

Issue: https://github.com/yeagob/sotano/issues/361

#### Deployment notes

No deployment action required.

### #359 — The sky's guardians speak when they are won

- **What changed (src/sky/creatures/deities/words.ts)**: when the player wins one of the five sky deities, it speaks a short monologue of four lines on a card, once, in English and Spanish. Each one carries a plain ecological message: the panda for the forests, the koala for the air that trees make, the elephant for water, the lion for the soil, and the horse for the air everyone shares. The deity's toast and its gift still arrive as before.

Issue: https://github.com/yeagob/sotano/issues/359

#### Deployment notes

No deployment action required.

### #358 - The Recipe Book draws an icon for every ingredient

- **Ingredients (src/game/recipe-book.ts)**: every part, material and offering named in the Recipe Book is drawn with its icon, not only written: the meals' parts, the presences' parts, the Trickster's red heart container, the echo's paths, the Plain Tonic's parts and each kind of a family's path up to its deepest part.
- **Categories (src/game/recipe-book.ts)**: a category ingredient (a family, the Plain Tonic, a presence that takes any part) is drawn with the representative icons of its kinds; the words of the book stay the same.
- **Art of Nourishment (src/game/recipe-book.ts)**: every material of the plant and mineral routes is drawn with its icon, and the book is tested for it.

Issue: https://github.com/yeagob/sotano/issues/358

#### Deployment notes

No deployment action required.

### #354 - Deathmaker

- The desert worm kill achievement is displayed as Deathmaker (Hacedor de muerte in Spanish). Its unlock condition and already-earned progress are unchanged.

#### Deployment notes

No deployment action required.

### #347 — The Elixir of Choice: take any practice of the treasure, up to three stars

- **Elixir of Choice (src/content/potions.ts, src/game/game.ts)**: a new rare elixir. Drunk, it asks which practice to take from the treasure; the chosen practice goes into the hand and the flask is used up. Practices with a rarity are never listed, nor are practices above three stars or practices that do not stack and are already held. Closing the card keeps the flask.
- **Recipes (src/content/recipes.ts)**: the vegan recipe is a diamond, a cloud and an obsidian, in the Art of Nourishment book. The beings recipe is one flesh, one mind and one heart, each from a different creature of three places: the Backlog, a harbour ray or shark, and a mountain goat. It is in the Recipe Book.
- **Practice chooser (src/items/pool.ts)**: the card that lists practices for the Discernment Elixir also lists the treasure for this elixir.
- **Text (src/i18n/locales/en.ts, src/i18n/locales/es.ts)**: the name, the effect, the question and the refusals, in English and Spanish.

Issue: https://github.com/yeagob/sotano/issues/347

#### Deployment notes

No deployment action required. Saves are not changed: the elixir is a new potion id, and old saves do not hold it. Chest and crate draws now include the elixir (a rare draw), so a seed's containers may hold a different drink from before.

### #346 — The Discernment Elixir

- **A new potion, the Discernment Elixir (src/content/potions.ts)**: drunk, it asks first. Its card lists every practice you hold that can be let go, one line each, the most recent first. Choose one and it is replaced by another practice drawn from the treasure, never the same one; if you held several copies, they become one copy of the new practice. Closing the card keeps the flask. With no practice that can go, in a sandbox, during a transition, or in a fight that seals a room, the flask is kept. Its vegan recipe is diamond with quicksilver ore and star stone; its beings recipe is an essence of a mind pattern, a heart of a will pattern and diamond. Chests can give it, as they give every potion.
- **The held-practice chooser (src/game/hud.ts, src/game/game.ts)**: the Presence choice card can list any number of answers in one scrolling column, with the practice's name on each line. The Twinning and Reflecting elixirs will reuse it.

Issue: https://github.com/yeagob/sotano/issues/346

#### Deployment notes

No deployment action required. Saves keep their practices and flasks as they are: no save-format change and no migration.

### #345 — The Reconsidering Tincture

- **A new potion, the Reconsidering Tincture (src/content/potions.ts)**: drunk, it asks first. Its card names the practice you gained last that can be let go, and "Let go" replaces it with a new practice from the treasure, never the same one. "Not yet" keeps the flask. With no practice that can go, the flask is kept. Its vegan recipe is dirt with quicksilver ore; its beings recipe is a mind of rumination with quicksilver ore. Chests and crates can give it, as they give every potion.
- **The offer card can name a practice (src/game/hud.ts)**: the question on a card may name the practice it is about.

Issue: https://github.com/yeagob/sotano/issues/345

#### Deployment notes

No deployment action required. Saves keep their practices and flasks as they are: no save-format change and no migration.

### #344 — The Shedding Draught

- **A new potion, the Shedding Draught (src/content/potions.ts)**: drunk, it asks first. Its card asks whether every practice you hold that can be let go is replaced, and "Let go" replaces each of them, one copy at a time, with a new practice from the treasure, never one of those let go in that drink. "Not yet" keeps the flask. The practices that cannot be let go stay, and you hold as many practices as before. With no practice that can go, the flask is kept. Its vegan recipe is old bark with quicksilver ore and young leaves; its beings recipe is a heart and a mind of a body pattern with quicksilver ore. Chests can give it, as they give every potion.
- **The held-practice reroll core gains a per-copy loop (src/items/pool.ts)**: the Reconsidering Tincture's reroll now also serves the Shedding Draught, one copy at a time.

Issue: https://github.com/yeagob/sotano/issues/344

#### Deployment notes

No deployment action required. Saves keep their practices and flasks as they are: no save-format change and no migration.

### #343 — Fresh Eyes Tincture

- **A new potion (src/content/potions.ts, src/content/recipes.ts)**: the Fresh Eyes Tincture, a mind tincture of the laboratory. Drinking it draws again every practice lying in the room you stand in, on a pedestal or on the floor, from that room's pool. Practices in your hand, in other rooms and in unopened chests stay as they are. Drinking one outside a room, or in a room with no practice to draw again, keeps the flask.
- **Two recipes (src/content/recipes.ts)**: living root and quicksilver ore (the plant and mineral book); a mind of the Distraction lineage and quicksilver ore (the Recipe Book).
- **Texts (src/i18n/locales/en.ts, src/i18n/locales/es.ts)**: the name, the effect and the refusals, in English and Spanish.

Issue: https://github.com/yeagob/sotano/issues/343

#### Deployment notes

No deployment action required.

### #342 - Practices stack, and every stat has a cap

- Practices now stack: a practice you pick up again adds its effect once more, and it stays in the pools after you take it, so you can find it again.
- Two copies of a practice that multiplies a stat add their steps: two copies of fire rate ×2 give ×3 (they gave ×4 before). A practice that lowers a stat still compounds, so two copies of ×0.7 give ×0.49.
- Every stat has a limit now: luck stays between −10 and 30, and reach between 1 and 24 blocks. A final value is limited too.

Issue: https://github.com/yeagob/sotano/issues/342

#### Deployment notes

No deployment action required. The change is automatic: saves keep their practices (a plain list of practices loads as before), and a run saved before this change gets its held stackable practices back into the pools when it is restored. Practices added later stack from their first copy unless they are marked as not stackable.

### #327 — Gifts from allied projections

- Projections that stay by your side through several sealed fights can toss you ingredients for an exchange or at a crafting station (`src/game/ally-gifts.ts`).

Related: https://github.com/yeagob/sotano/issues/327

#### Deployment notes

No deployment action required. Existing runs resume; ally gift history is optional.

### #326 - Ledge Grab

A new body practice on the tree's branches catches near-miss jumps and falls. Move toward the edge to climb, or away to drop.

#### Deployment notes

No deployment action required.

### #320 - Debug commands switch achievements off for the current run

What you already earned stays earned. Continue keeps the restriction, and a new run starts with achievements enabled.

#### Deployment notes

No deployment action required.

### #313 - Clearer Spiral Growth interactions

- **Spiral Growth (src/content/items/spiralgrowth.ts)**: the description now explains that intention effects carry over to its strands.

Issue: https://github.com/yeagob/sotano/issues/313

#### Deployment notes

No deployment action required.

### #311 — The duplication draughts

- **Two new potions, the Twinning Draught and the Reflecting Draught (src/content/potions.ts)**: each is drunk at once and gives one more copy of a practice for the rest of the run. Stackable practices only: a practice that does not stack, a rare one and one that no pool draws are never copied.
- **The Twinning Draught** asks first. Its card lists every practice you hold that can be copied, the last one you took first and selected; choose one and you gain a copy of it. Closing the card keeps the flask. With nothing that can be copied, in a sandbox, or during a transition, the flask is kept.
- **The Reflecting Draught** copies a practice lying in the room you stand in: a pedestal or a floor practice, the one you look at or else the nearest. The original stays where it lies. Outside a room, or with no copyable practice in the room, the flask is kept.
- **Recipes (src/content/recipes.ts)**: the Twinning Draught is meteor glass, tin ore and quicksilver ore, or an essence of the Comparison lineage with meteor glass and tin ore. The Reflecting Draught is solar glass, tin ore and quicksilver ore, or an essence of the Comparison lineage with solar glass and quicksilver ore. Both are rare: chests can give them, crates never do.

Issue: https://github.com/yeagob/sotano/issues/311

#### Deployment notes

No deployment action required. Saves keep their practices and flasks as they are: no save-format change and no migration.

### #292 - A whole laboratory and a kitchen made for cooking

- **Laboratory (src/world/floor.ts)**: the glass bulb and condenser stand side by side again. Either half uses the same ingredients and three brews.
- **Kitchen (src/render/kitchen-model.ts)**: the odd-floor kitchen has its own open stewpot, ladle and wood-fired range. Meals and recipes are unchanged.

Issue: https://github.com/yeagob/sotano/issues/292

#### Deployment notes

New runs use generation 51; existing generation-50 runs continue, import and resave with their original single-cell stations. Their ingredients, charges, player changes and unvisited floors stay in v50. Versioned v50 seed links still reproduce v50. An unsupported older slot is retained until its replacement is confirmed; achievements, mastery, settings and Polaroids are unaffected. No migration or configuration changes. Downgrading a v51 run to the v50 game is not supported.

### #218 - Stars and berserkers break loose blocks

- **Star hearts** (src/game/game.ts): while active, shatter loosely attached blocks touched from the side or above.
- **Berserker hearts** (src/game/game.ts): also break blocks attached by two faces.

Issue: https://github.com/yeagob/sotano/issues/218

#### Deployment notes

No deployment action required.

### #217 - Three new pieces in exploration and fights

- **Music (src/content/music/zones.ts)**: exploration can now play Between the Roots; ordinary encounters can play What Faces You; boss fights can play The Weight of the Threshold. Existing songs and encounter chances remain.
- **Source archive (assets-source/music/)**: the four complete masters are archived separately without increasing the initial download or fetching music before play.

Issue: https://github.com/yeagob/sotano/issues/217

#### Deployment notes

No configuration, secrets or save migration required.

### #217 - Boss music for Outer Void encounters

- The existing boss theme now plays for the hostile desert worm while engaging it, the Ice Giants while they attack or pursue you, and a real dive in the port. Walking through the area, wading, riding the worm and briefly breaking the surface do not restart the music.

#### Deployment notes

No deployment or save migration is required. The three situations share the existing music volume and mute settings.

### #213 - Read projected panels more clearly

- **The tutorial was changed (src/render/tablets.ts)**: positive intentions open a wall panel for reading; negative intentions make it less transparent.

Issue: https://github.com/yeagob/sotano/issues/213

#### Deployment notes

No deployment action required.

### #185 - Friendly actors respond to intentions

- **Friendly intentions (src/entities/growth.ts)**: warm intentions reach and grow creatures and converted allies up to three times their original size, with a matching hitbox and clear feedback.
- **Creature harm (src/game/game.ts)**: player-caused harm can release a friendly creature; a converted projection turns hostile before it can be released.
- **Sky allies (src/sky/creatures/system.ts)**: converted guardians and minions grow with their hitboxes; hits flash visibly and safely push supported minions, without dealing damage or moving fixed guardians.

Issue: https://github.com/yeagob/sotano/issues/185

#### Deployment notes

No deployment action required.

### #183 — Star hearts and the touch practice give one effect

- **Star hearts** (src/game/game.ts, `touchBlocks`): while the touch practice Exposure is held, the practice alone decides which blocks you touch are worn down, so a loose block no longer shatters at once because of the star. Without Exposure, the star still shatters loose blocks you touch, as before.
- **Tests** (tests/star-loose-blocks.test.ts): the block under the feet is never touched; a jump into a loose block breaks it only while the star lasts; the star and Exposure together give one effect per block.

Issue: https://github.com/yeagob/sotano/issues/183

#### Deployment notes

No deployment action required.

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
