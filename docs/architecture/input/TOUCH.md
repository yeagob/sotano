# Touch

Phones and tablets, **always in landscape**. The game detects a touch device (`pointer: coarse` and touch events) and switches to it on any touch. Part of [Input](README.md).

## 1. Layout

| Action | Control |
|---|---|
| move | left thumb: a floating stick that appears where you put it down (left 42 % of the screen) |
| look | drag anywhere on the right; dragging the cast button also aims. At 100 % sensitivity half a turn is a drag of about 314 CSS px (`TOUCH_LOOK_SPEED`, #1414), so it fits in one drag; the view eases over a projection ([aim assist](README.md)) |
| cast (hold) | the bead of light, the largest button, bottom right. Its ring and panel take the loaded intention's colour, at once and on every change (a half turn repaints the set): gold for a good intention, the attack red for a bad one (`fireColourToken`, `PaintCache` in `src/input/touch.ts`; DECISIONS §14.1, amendment 2026-11-28). Its glyph is the PC mark's bead for the same polarity, the gold bead or the charred one (`castGlyph`, the second 2026-11-28 amendment). The red does not reach the bomb |
| launch a missile (with Dr. Launcher) | a quick double tap on the bead of light (within 0.3 s) |
| polarity | **a half turn of the phone (180 degrees)**, like a steering wheel: each turn switches between good and bad intentions (its ring shows which: gold for good, the attack red for bad, a 6 px ring on a 92 % panel so it reads on a phone; issue #105, DECISIONS §14.1, amended 2026-11-28). The ring also shows the loaded intention's power: it thickens from 6 to 12 px and gains a glow of the same colour as damage rises, one step per doubling (issue #111, DECISIONS §7.1.1) |
| dash | the **body button** (§1.1); also a swipe on the left side of the screen, starting right of the stick's zone, at least 60 px within 0.25 s: up is forward, down back (see [DASH](../../design/built/practices/DASH.md)) |
| run (Fartlek) | the left stick pushed past 95 % of its radius; released when it comes back in (see [RUN-AND-CROUCH](../../design/built/practices/RUN-AND-CROUCH.md)) |
| crouch (Child's Pose) | the **body button** (§1.1), a toggle; also a swipe down that starts at the bottom twelfth of the right side, right of the middle (it toggles and takes back the look it turned) |
| choose the active carried item (`pick`, and `previous` / `next` by the same tap) | **a tap on a slot of the hand** (bottom centre, in play): that carried item becomes the active one. In the inventory the tab button opens, a tap on a hand slot or on an item chooses it. A tap that drags does nothing, and it never places a block |
| jump (hold to swim up; with air jumps, again in the air) | the arrow; walking straight into a block also jumps while the auto-jump is on, the default on touch (README §4) |
| place | **a tap on the world**: the block under the finger is where the block in your hand goes. With Tender la mano the hook is the use button in its hook state (§1.1), never a tap |
| throw | the use button (one button for the active hand, owner #376): drawn as the flying block while it throws |
| drink | the use button, while a flask is on top of the hand: drawn as that potion in its liquid colour (#159; one button with throw since the owner's ruling on #376) |
| bomb | the bomb (shows the count), in the bomb's own palette (owner, 2026-11-28): for a good intention the white seed, framed and counted in `bone.paper`; for a bad one the black seed, framed and counted in `ink.void` on a face lifted to stone grey so the black reads (`bombColourToken`, `bombOutlineToken` in `src/input/touch.ts`; DECISIONS §14.1) |
| miracle (Kairos) | the clock ring, shown only while Kairos is held; its ring is the charge |
| photo (with the Instant Camera, issue #355) | the Take this floor's photo button on the pause card and the menu tab; the bead of light is the shutter. No button of its own in play (the seven-button limit) |
| zoom the camera (camera out, issue #499) | a pinch: spread two fingers on the right side to zoom in, bring them together to zoom out. While two fingers pinch, the view does not turn; one finger still turns it |
| erase a photo (the Photos tab of the screen) | tap a photo to enlarge it, then Delete for ever |
| the full-screen photo (issue #529) | a pinch zooms about the fingers, one finger pans, a double tap toggles 1 and 2; the + and - buttons, Share and Download sit under the photo; Back or the X returns to the grid |
| inventory | the tab button, top bar beside the minimap: opens the screen on its menu tab (shows how many practices you hold) |
| recipe book | the Recipes tab on the screen (after the tab button), shown only while the Book of Secrets is held; the ✕ or the tab button closes it. No button of its own in play (the seven-button limit) |
| star map | the Star map tab on the screen (after the tab button); the ✕ or the tab button closes it. No button of its own in play (the seven-button limit) |
| pause | none of its own: the menu is the screen the tab button opens |
| restart | "New run" on the menu tab, "Begin again" on the death screen |
| book | "Download the book" on the pause card or the death screen (at 100%) |
| mute music, mute effects | tap the two switches under the language choice on the menu tab (44 px square). None in play (#217) |
| volume: general, music, effects | on the Sound page, drag a bar, or tap − and + on either side of it (a step is 10%). None in play (#618) |
| confirm | tap a Presence offer or choice button: it is selected when the finger lifts, provided the finger moved no more than 10 px since it went down (a pan that moves further cancels the selection; the click the tap sends does not select again: #523); tap anywhere to dismiss other banners; on a practice card, tap anywhere on or outside it (the release decides, a drag never closes it: #375; the tap that closes it fires nothing else, #552); "Tap to play" on the menu tab |
| back | no separate binding for offers: tap Keep to decline |

References: Minecraft's pocket edition (left joystick, look by dragging on the right, jump at the lower right, tap to place), Noita (fire held while you aim), Isaac (one button per consumable, a glance tells you what you have).

### 1.1 When the buttons are on screen (issue #376)

The owner does not want the screen covered with buttons. The touch controls are **contextual**: they come up when the thumbs need them and leave when they do not. The rules live in one place, `src/input/touch-layout.ts` (`TOUCH_LAYOUT`): every touch button's slot (place, size, tier), the timings and the checks. `bindings.ts` says which actions have a button; the layout says where it goes and when it is seen.

- **At rest (no touch), the minimum set:** only the tab button (the menu) in the top bar, and the fullscreen button while the page is not fullscreen. The stick's ring and every play button are gone.
- **A touch brings the set up:** any touch on the layer (start, drag or lift) shows the stick's ring and the play buttons at once. Coming into play on a phone shows them once, so the player sees where everything is.
- **It leaves after 3 s with no touch** (`TOUCH_IDLE_MS` = 3000), fading out over 0.3 s (`TOUCH_FADE_MS`; no fade with reduced motion). A held touch (the stick, a held cast) keeps the set up.
- **A faded button still answers where it sits.** The first touch on the place of jump jumps and wakes the set: a thumb that knows the layout never needs a first tap to bring it back.
- **The hook (Tender la mano, #1076) takes the use button's place, never a new one.** Placement on touch is the tap on the world, so the place of the right button on a phone is the use button. It shows the **hook** (`touchHook`) while the practice is held, the hand is empty or a block the hook can bite lies along the aim within 14 blocks, no flask is on top of the hand, and the right button's rule would hook (no block in hand in the placement zone, `rightButtonVerb`); it shows the **cut** state (`touchHookCut`) while a rope is out, whatever the hand holds. In either state a press is the hook: press fires, hold reels in, release swings, a tap cuts. Throw and drink come back as soon as the state ends. The rule is `useButtonHooks` (`src/input/context-button.ts`); the press goes to `Input.hookTouch`, apart from the tap on the world.
- **Contextual buttons are there only while they can act:** the use button while the active item is a block (it throws it) or a flask (it drinks it), or while the hook state above applies, the bomb while there is a seed to place, the miracle while Kairos is held. One that appears wakes the set, so a new verb is seen. (They no longer sit dimmed: hidden is clearer than dim on a phone.)
- **Target size:** every button is at least **48 CSS px** (`TOUCH_TARGET_MIN_PX`; Material's 48 dp, above Apple's 44 pt); jump and the bead of light at least **64 px** (`TOUCH_CORE_MIN_PX`), the bead 72 px. Sizes are a share of the screen's short side with that floor (`max(48px, 15vmin)`).
- **Two rows (right thumb):** the bead of light in the bottom-right corner and, to its left, two rows of action buttons: jump, the use button and the bomb below; the body button (§1.2) and the miracle above. The upper screen is left for looking. Nothing in the left 42 % (the stick's zone), nothing on the minimap. `tests/touch-layout.test.ts` checks the sizes, the overlaps, the stick zone and the minimap on five landscape screens (568 × 320, 640 × 360, 844 × 390, 915 × 412, 1024 × 768), and that keyboard, mouse and gamepad never show the layer. `?gallery=touch` draws the layout at phone size, at rest and awake.

Gestures (the dash and crouch swipes, the stick edge for run, the half turn for polarity, the tap to place, the hand slots) are unchanged and need no button on screen.

### 1.2 The body button (issue #377)

One **context button** for the two body verbs a practice gives: the crouch (Child's Pose, Walk Slowly, the Folding Tincture) and the dash (Irimi). It is shown only while one of them is held, or while the player is seated on a tame worm's head, where its crouch steps off (#648, [WORM](../../design/built/levels/worm-desert/WORM.md#the-dismount)), in the right thumb's arc above jump (its `body` slot in `src/input/touch-layout.ts`, §1.1; 14 vmin, never under 48 px). A press does the verb that applies now (`bodyChoice` in `src/input/context-button.ts`, in this order):

| State at the press | The press |
|---|---|
| seated on a tame worm's head (#648) | the crouch, which steps off the worm (the stick steers the worm there, so it never dashes); the rider lands standing |
| crouched | stands you up |
| the dash held, and the stick pushed past 30 % (or no crouch held) | dashes the way the stick points; forward when it rests |
| the crouch held | kneels |

Holding the body button sustains airborne Irimi; if started with the joystick, also hold that direction. Releasing the button or directional stick ends sustained travel. A swipe sustains while the swipe finger remains held toward its original direction. So with both practices the button kneels while you stand still and dashes while you move, as a slide comes out of a run in the phone shooters. Its glyph is the practice the press would use (Child's Pose's icon to kneel or stand, Irimi's to dash), and while crouched it is ringed in gold. Both swipes stay as a second way in (`touch.gesture: 'swipe'`). On keyboard and gamepad nothing changes.

**The touch layout table (#376 owns where the controls sit and when they fade, §1.1).** Which control every play action has on touch:

| Control on screen | Actions | When it is shown |
|---|---|---|
| floating stick (left 42 %) | move; run at its edge | always in play |
| drag on the right | look (also dragging cast) | always (no widget) |
| the bead of light, bottom right, largest | cast; missile by double tap | always |
| the arrow, left of the bead | jump, air jumps | always |
| the bomb, left of the arrow | bomb | while there is a seed to place (§1.1) |
| **the use button**, left of jump: the flying block, or the flask on top, or the hook | throw, or drink with a flask on top (shared); the hook of Tender la mano in its hook state | while the active item is a block or a flask, or while the practice is ready or a rope is out (§1.1) |
| the clock ring | miracle | only while Kairos is held |
| **the body button**, above jump | crouch and dash (shared) | only while a crouch or dash practice is held, or while seated on a tame worm's head (#648) |
| the tab button, top bar | inventory, pause, map, recipes (through the screen) | always |
| the hand slots, bottom centre | pick, previous, next | always |
| a tap on the world | place | no widget |
| a half turn of the phone | polarity | no widget |

**The button count.** With no conditional button the play screen shows five buttons (cast, jump, bomb, the use button, the tab button); the clock ring and the body button appear only in their state. The owner ruled that drink and throw share one use button for the active hand, so with a flask in hand, Kairos and a body practice at once it is seven (cast, jump, use, the clock ring, the body button, bomb, the tab button), within the seven-button rule of `sotano-controls`; the fullscreen button in the top bar is a page control, not a play button. `tests/controls.test.ts` and `tests/touch-layout.test.ts` pin the count.

## 2. The layer

`TouchControls` puts a full-screen layer above the game canvas and below every card. It is shown only on a touch device while playing (or with a banner open), and its buttons wake and fade as §1.1 says (`TouchPresence`, the `awake` class on `#touch`). Each button is placed by the inline style its slot gives (`place`, `slotStyle`), with the safe-area insets. Every touch is tracked by its identifier: a stick touch, a look touch, or a button touch (several at once). Leaving play, losing the window or switching device clears every track, so nothing stays held.

**A tap on the world** is a touch that starts on the stick side or the look side, lasts under 250 ms and does not move more than 12 px. It is recorded in `Input.touchTap` with the `place` action; the game aims the placement ray through that pixel (`Game.tapDirection`). A tap that finds no block in reach is refused with the denied sound. It never throws the block in your hand, so a stray tap cannot lose it.

**A half turn.** The layer listens to `screen.orientation` (and `orientationchange` on iOS). The phone is in one of two landscape sides, 90° or 270°. When the side changes, the `polarity` action fires once. A turn through portrait counts once, and the first reading only sets the side. The screen is locked to landscape, so it turns with the phone and stays readable. The polarity hint (three good intentions in a row that find nothing to mend on one block) comes back each time it is needed underground, and its turn is marked in the attack red; above ground it is not shown on a phone (`src/game/polarity-hint.ts`, `Game.intentHitsBlock`).

## 3. The screen

The tab button opens the pause menu. Continue returns to play, and a tap on the backdrop outside the pause card does the same (#533). New run opens a confirmation, and Options opens the sections for controls, graphics, sound, language, the journal and credits. Tap the globe or speaker for direct access. Practices and the map are tabs above the pause menu. The world stops while the screen is open.

## 4. What leaves the screen

The phone screen keeps only what matters every second: hearts, counters, the polarity ring on the cast button, the minimap (130 px), the hand slots (smaller). The item bar is hidden: the tab button shows the count and opens the screen. Banners sit higher and narrower; toasts higher. A practice card takes the touch on itself: its text scrolls with a vertical drag (`touch-action: pan-y`), and the drag never reaches the game (#375). The menu tab lays the controls out in two columns; the practices take the whole screen with a large ✕.

## 5. Landscape, fullscreen, safe areas

Resuming asks for fullscreen and locks the orientation to landscape where the browser allows it. In portrait a rotate card covers everything and the game pauses. Every edge control respects `env(safe-area-inset-*)` (notches), with `viewport-fit=cover`.

**Return to fullscreen (#161).** When the player leaves fullscreen (the browser or the system gesture), a fullscreen button appears in the top bar, left of the inventory button, on every screen (play, menus, the rotate card). It is outside the touch layer and is not an action in `BINDINGS`: it exists only on a phone (the last input was touch) and only where the browser reports the Fullscreen API usable (`document.fullscreenEnabled`). It is hidden while the page is fullscreen, so it leaves only once fullscreen is confirmed. On iPhone Safari the API is unusable, so the button is not shown there at all. If a request is refused, a short toast (`toast.fullscreenDenied`, or `toast.fullscreenUnsupported` where the API is missing) explains it and the game stays playable. The request logic is `src/input/fullscreen.ts` (DOM-free, `tests/fullscreen.test.ts`); the button is `src/input/fullscreen-button.ts`.

## 6. Glyphs and feedback

The button glyphs are 12 × 12 pixel strings in `src/content/hud-icons.ts` (`touchJump`, `touchThrow`, `touchInventory`). The fire button draws the PC mark's 10 × 10 bead for the loaded intention, `intentPositive` or `intentNegative`, through the same mapping as the PC mark (`intentGlyph` in `hud-icons.ts`, `castGlyph` in `src/input/touch.ts`; owner, 2026-11-28), and rests on `intentPositive` before the first paint. The bomb uses `seed`, or `seedLove` for a good intention, chosen by `bombGlyph` in `src/input/touch.ts`), drawn from palette tokens (`sotano-art`). The use button with a flask on top, and the body button, take an item's own icon instead (the flask; Child's Pose or Irimi). The use button's hook state draws `touchHook` (a hook on its rope) and, with a rope out, `touchHookCut` (the rope cut): both PROVISIONAL until the gallery gate (#1076). Buttons that cannot act are hidden, not dimmed (§1.1), and shrink while pressed. Screen shake vibrates the phone (`navigator.vibrate`).

## 7. Why these controls

The owner's rules for the phone: a control must not change the intention by accident, and must work the first time. The double tap on the cast button was hidden, easy to miss, and a pair of taps next to the fire button could switch the intention in the middle of a fight. A half turn of the phone is deliberate, cannot be caused by a thumb, and reads as what it does (a switch). Tap to place lets the player point at the block instead of aiming with the view and then pressing a button.

The double tap on the bead came back for one practice only (owner, issue #89): with Dr. Launcher, a quick double tap launches a bomb as a missile. It never switches the intention, and without that practice a double tap is two intentions. The first tap still casts at once.

## The Sanctuary (context `meditation`)

The Boundary's meditation app is all buttons: every choice is tapped, and Next part, Add time, Sound, Calm visuals, Voice and Leave are buttons on the bar of a sitting (the ✕ in the corner goes back on the other screens). The play buttons and the stick are hidden while it is open. The bar hides after six seconds without a touch; the first tap only brings it back. Buttons are at least 40 px high, 44 px for the ✕.

The news panel ([NEWS](../../design/built/feel/NEWS.md)) scrolls with a drag; its box and Close are tapped, and a tap outside closes it.
