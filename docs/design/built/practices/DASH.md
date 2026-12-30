# Irimi (the dash)

Up: [built practices](README.md)

Irimi is the entering step of aikido: step into the movement instead of away from it. Its practice gives the Roots a dash: a quick step, four and a half blocks, in the direction you choose, untouchable while it lasts. Whatever it passes through feels it: each projection it touches takes damage, and the blocks in its way break. It is a **body** practice (path tags `body`, `movement`), quality 4 (issue #261; it was 3), found in treasure rooms. It can only be held once (#1346).

- **Code:** `src/content/items/irimi.ts` (the practice), the `dash` stat (`src/core/stats.ts`), `Player.startDash` and `dashStep` (`src/entities/player.ts`), the geometry, the cells it breaks and the touch along its path (`src/entities/dash.ts`: `dashDisplacement`, `dashCells`, `dashTouches`), the strike, the breaking and the trail (`Game.dashStrike`, `Game.dashBreak`, `Game.dashTrail` in `src/game/game.ts`), the gestures (`src/input/gestures.ts`, `src/input/input.ts`, `src/input/touch.ts`), the action `dash` in `src/input/bindings.ts`.
- **Tests:** `tests/dash.test.ts`, `tests/irimi-dash.test.ts`, `tests/irimi-feel.test.ts` (streaks, aura, camera push), `tests/controls.test.ts`. **Sandbox:** `src/sandbox/scenarios/irimi-*.json`.

## 1. What the player does

| Gesture | Device |
|---|---|
| Double-tap a movement key (W A S D or the arrows) within 0.25 s | Keyboard and mouse |
| Double-flick the left stick: push past 0.8, return under 0.3, push the same way within 0.25 s | Gamepad (no button) |
| The body button (issue #377): it dashes the way the stick points, forward when the stick rests; with a crouch practice too, it dashes only while the stick is pushed past 30 % (still, it kneels) | Touch (landscape) |
| Swipe on the left side of the screen, starting right of the stick's zone, at least 60 px within 0.25 s; up is forward, down back | Touch (landscape), kept beside the button |

The direction is the camera's: forward, back, left or right. Double-tap or flick, then hold the second direction to sustain airborne travel. On touch, hold the body button (and the initiating joystick direction, if used) or leave the swipe finger held in its direction. Releasing it or changing direction ends sustained travel on that frame; diagonal input still holds if it includes the original dominant direction. The finite 0.18 s initial impulse remains even on a short tap, but releasing during it prevents sustained flight. A fresh dash requires another gesture and ordinary stock or wall recharge (issue #1358).

## 2. The numbers (decided)

| Rule | Value |
|---|---|
| Distance | 4.5 blocks. A dry airborne dash keeps the normal 25 blocks/s horizontal speed while the initiating direction remains held, until release, direction change or landing, irrespective of jumps. Forward counts as horizontal within 15° of level. An aimed vertical dash keeps its finite initial rise/descent, then travels at the normal horizontal speed in its aimed heading (unless an axis was blocked); gentle descent from heaven retains its gentle gravity. |
| Copies | One only: Irimi cannot stack or be duplicated by potions; held Irimi is excluded from further pool draws, including the exhausted-pool fallback. An existing run with multiple saved copies restores one Irimi through the normal unique-practice rule. Single-copy speed and cooldown stay unchanged. |
| Duration | 0.18 s (25 blocks/s) for the strike/mining/invulnerability; sustained dry airborne travel lasts while the initiating direction is held or until landing, whichever comes first. |
| Cooldown | 0.8 s from the start of a dash |
| Air | one dash before landing; landing refreshes it. With Wall Jump, every new lateral contact in the air resets the air dash and cooldown, without repeated resets while touching the same wall. |
| Forward and the pitch | forward follows the camera pitch. Looking up dashes up, looking down dashes down; the vertical part is capped at 3.5 blocks. Back, left and right stay horizontal |
| After a dash | A dry airborne horizontal dash preserves ordinary gravity and vertical speed regardless of jumps. Aimed, ground and wet initial dashes reset vertical speed as before. After the initial combat window, dry airborne travel uses the normal walk collision and jump physics, at the normal Irimi travel velocity even after a steeply aimed impulse. A blocked axis stops; releasing or changing the initiating direction, landing, wall support, water, flight, hold or a newly attached rope ends the applicable travel. |
| Collision | the dash moves through the voxel collision: it slides along walls, never clips into a block, and stops at a ceiling it cannot break |
| Blocks in the way | every block the body would enter during the dash takes 27 block damage (`DASH_MINING`) through the block pipeline (`blockDamage`, `blockBreak`), but only if that breaks it outright: dirt, stone, brick, wood, ore and deepstone break; obsidian, door frames, pedestals and the unbreakable blocks are left untouched and stop the dash on that axis, and nothing behind them breaks. The path is read every quarter block. The dash never breaks a block below the level of the feet it started from, so a dash looking down does not dig into the floor |
| Contact damage | each hostile projection the body touches during the dash (its box, plus a quarter block of reach, read along the whole path of each frame) takes 7 damage points (`DASH_DAMAGE`, kind `melee`, source `irimi`) through `actorDamage`, with a knockback away from the path. Each projection is hit once per dash. Allies (projections turned to your side) and presences are never hit |
| Water or lava | the dash covers half the distance (2.25 blocks) when the feet are in a fluid or the head is under water |
| Invulnerability | for the 0.18 s of the dash (its invulnerability frames): a hit cannot land and contact damage is ignored. A longer invulnerability is never shortened |
| Without the stat | the gesture does nothing: no cue, no cooldown, no cost |

## 3. Positive outcome

A dash cannot be a punishment: it costs nothing but its cooldown and the one air dash. It is untouchable while it lasts, so it can always save you from a hit that is already on its way, and stepping into a projection hurts it, not you.

## 4. Feedback

A whoosh (`sfx3.dash`), a burst of the practice's glow at the feet, a trail that follows the body while the initial dash or dry airborne travel continues (light motes of the body path, `path.body.base` at the feet, `path.body.glow` at the waist and `path.body.dark` at the head, laid along the path travelled in each frame, up to four points a frame, with no gravity), pale chips (`cold.body`) where a projection is struck, and the break chips of each block it breaks. The cooldown has no HUD of its own: no fitting element exists, and no new HUD was added.

Issue #306 added three more, in `src/game/dash-feel.ts` (the rules) and `Game.dashAura`, `Game.dashSpeedStreaks`, `Game.kickFov` (the drawing); the look is ruled in [DECISIONS §14.17](../../../art/DECISIONS.md):

| Effect | When | What |
|---|---|---|
| **Speed streaks** | Only a forward dash or sustained forward airborne travel, while its axis moves | 3 thin lines of air (`cold.white`, 0.025 blocks thick, 0.7 to 1.1 long) a frame, born 2 to 5 blocks ahead of the eye and 0.8 to 1.6 blocks off the line of the dash (never within 9 degrees of the reticle), lying along the dash and drifting back at 6 blocks/s for 0.3 s, so the body runs past them. Back, left and right draw none |
| **Power aura** | Every dash, every direction, throughout held, sustained dry airborne travel until release or landing | 10 motes of the practice's light (`path.body.glow` and `path.body.base`, 0.07) a frame on a level ring round the body, one in each tenth of the circle, between 10 % and 80 % of the body's height (always under the eye). The ring's radius, 0.95 blocks, is the body's half width, the dash's reach and a typical projection's half width: a projection whose middle is inside the ring is struck. The motes are pushed outwards (1.4 blocks/s) and stay where they are born for 0.3 s, so the ring trails to the sides and behind as the body runs |
| **Camera push** | Every dash | The field of view widens by 8 degrees on a forward dash and 4 on the others, rising (ease-out) through the 0.18 s of the dash to its peak as it ends, holding that peak throughout sustained airborne motion, then settling back over 0.16 s (ease-in-out) after landing or ordinary stopping; a manual release restores base FOV immediately; a grounded dash still takes 0.34 s in all, no shake or roll. A pause, a death or a screen that stops the world mid-dash puts the view back at once (`Player.endDashFeel`), and it stays back if play resumes before the dash ends; the dash's way and invulnerability are held, not changed. The streaks and aura already laid freeze with the world, as every particle does, and no new ones are laid |

**Reduced motion.** The game has no motion setting of its own yet, so it reads the system's `prefers-reduced-motion` (`prefersReducedMotion` in `src/game/settings.ts`): with it, the camera push is off and a forward dash lays 1 streak a frame instead of 3. The aura and the trail stay: they are in the world, not on the view.

**Sound.** The three add no sound of their own (a decided silence): the dash's whoosh already carries the start, the strike and the breaking keep theirs, and a second layer on a 0.18 s move would only crowd it.

## 5. Controls and words

The gesture is a new meaning of the movement, not a button: the table row `dash` has `keyboard: { doubleTap: 'move' }`, `gamepad: { doubleFlick: 'left' }`, `touch: { control: 'button', shared: 'body', gesture: 'swipe' }`: on a phone a hidden swipe was the only way in, so issue #377 gave it the body button it shares with the crouch ([TOUCH.md §1.1](../../../architecture/input/TOUCH.md)). Nothing reserved is taken. The pause card shows the row always, with the words "(with Irimi)". The prompts name the gesture of the device in use (`controls.dash.key`, `.pad`, `.touch`).

## 6. Open for the owner

Decisions taken on the owner's behalf (review these):

1. **Touch band.** The swipe may start only in the left half of the screen and right of the stick zone (42 % to 50 % of the width). The stick takes any touch in the left 42 %, so a swipe there would move the stick. A look drag that starts in the band keeps its look until it is recognised as a swipe, then the look it made is taken back, so a swipe never turns the view.
2. **Downward dash.** Looking down and dashing forward goes down (capped at 3.5 blocks), not just level. The brief did not say; it follows the pitch as the upward case does.
3. **Dash into a gap.** During the 0.18 s there is no gravity, so a dash off a ledge floats for its length.
4. **Double tap and walking.** A double tap of a key in the menus does nothing (the dash is read only in play).
5. **The GEN_VERSION bump.** Adding a treasure practice changes the practices drawn in every seed: `GEN_VERSION` goes to 38, the golden seed and the Roots baseline are re-recorded (`tests/rng.test.ts`, `tests/roots-easy.test.ts`). The Roots' layout (band and world) is unchanged.
6. **No recipe.** The crafting table's recipes (`src/content/recipes.ts`) cover potions only; practices have no recipe yet, so this practice has none (rule 14 waits on that work).
7. **The icon** is a first draft by the implementer, not yet through the art gate (`sotano-art` §0 asks for a dedicated art agent). The same holds for the trail of issue #261: it uses only path and cold tokens, and has not been captured in `?gallery` or seen in a browser.
8. **Positive-intention rule.** Not applicable: no intention is involved.
9. **Tier 4 numbers (issue #261).** The contact damage (7, two base intentions), the block damage (27, just enough for deepstone, not for door frames or obsidian), the rule that the dash never digs below its start and the rule that it leaves untouched what it cannot break outright were chosen by the implementer: the issue asked that everything touched takes damage and that blocks in the way break, without numbers. Door frames, obsidian and pedestals are spared so a dash cannot open a room's walls or take a pedestal.
10. **Quality 4 and the gifts.** At quality 4 Irimi leaves the quality-3 tables of the Trickster's trade and the Mender's gift, and the gift pedestals of the Roots (the `roots-gift` rooms, capped at quality 3) no longer reserve it. That changes which practices the same seeds reserve on floor 0, so the floor 0 pins (`tests/rng.test.ts`, `tests/roots-easy.test.ts`) are re-recorded once by the orchestrator (`sotano-items` rule 19).
11. **The feel of issue #306 (designer, Opus 5.5, 2026-12-05).** The streak shape, the aura's radius and look, and the camera push (8 and 4 degrees, 0.34 s, off with reduced motion) were chosen by the designer: the issue asked for them without numbers. The push replaces the old 4 degrees at the middle of the dash, which peaked mid-dash and ended with it (0.18 s). Not yet seen by the owner at phone size.
