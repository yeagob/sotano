# Keyboard and mouse

The desktop scheme. Part of [Input](README.md).

## 1. Layout

| Action | Input |
|---|---|
| move | WASD or the arrows |
| look | mouse (pointer lock) |
| jump (hold to swim up; with air jumps, again in the air) | Space |
| cast (hold) | left click |
| launch a missile (with Dr. Launcher) | a quick double click of the left button (within 0.3 s; counts only while the pointer is locked) |
| place | right click (throws the block if there is nowhere to place it; with Tender la mano, the grappling hook when not placing: README §3.1) |
| miracle (Kairos, when charged: stops time; press again to release the marks) | V |
| photo (with the Instant Camera, issue #355) | P in play opens the square viewfinder, once per floor, and again each time the player changes zone (issue #899); P again puts the camera away; left click is the shutter. After a toll paid below the Roots the viewfinder opens by itself |
| zoom the camera (camera out, issue #499) | the mouse wheel (up zooms in, down zooms out), or = and - (the numpad's + and - too): one step is a quarter, from 1 to 4 times. While the camera is out the wheel zooms and does not switch the carried item |
| erase a photo (the Photos tab of the screen) | Delete or Backspace on the selected photo, or a right click on it: it is gone for ever. Enter or a click enlarges it |
| the full-screen photo (issue #529) | the wheel zooms about the cursor and a drag pans; + and - step 0.5 (the numpad too); the arrows pan; Enter toggles 1 and 2; S shares; D downloads; Esc returns to the grid. A click on the backdrop does nothing |
| throw | Q |
| drink | G |
| bomb | E |
| polarity | F |
| dash | double-tap a movement key (W A S D or arrows) within 0.25 s; hold the second press for airborne travel, release or change direction to stop; no key of its own |
| run | hold Shift (ShiftLeft or ShiftRight) |
| crouch | C switches it |
| choose the active carried item (the next place, throw, drink or feed uses it) | mouse wheel up (previous) and down (next); the number keys 1 to 9 pick a slot; in the inventory, Enter picks the highlighted item |
| inventory | Tab or I: opens the practices tab of the screen; Tab again switches tabs or closes; arrows move the selection |
| recipe book | J (while the Book of Secrets is held): opens the Recipes tab of the screen (in play, on the pause card or on another tab); J again or Esc closes it; a click on the Recipes tab opens it too |
| star map | M: opens the star map tab of the screen (in play, on the pause card or on another tab); M again or Esc closes it; a click on the Star map tab opens it too |
| pause | Esc (the browser releases the pointer and the menu tab of the screen shows) |
| field of view (on the menu) | the left and right arrows, or the mouse on the bar or on − and + |
| mute music, mute effects (on the menu) | Tab to the switch, then Enter or Space; or click it. Each switch flips its own bus only (#217) |
| volume: general, music, effects (on the Sound page) | Tab to a bar, then the left and right arrows (a step is 10%); or drag the bar; or − and + on either side (#618) |
| restart | Hold R for 2 seconds while playing or dead. The screen darkens; releasing early or losing focus cancels. |
| book | H, on the pause card or the death screen (download the book at 100%) |
| confirm | any mouse button while captured, or Enter; Space (jump) also closes an information card or the wall panel reader (#1460); accepts a Presence offer. A mouse or pen press on a Presence offer or choice button selects it on the press (the primary button), not on the release; the click of that press does not select again (#523). On a practice card, a key pressed while the card is open closes it on its release (the move keys, W A S D and the arrows, included), and the key fires nothing else (#865); Enter still confirms on its press. While the card is open its move keys still move the player and scroll its text |
| back | Esc; declines a Presence offer |

References: Minecraft (WASD, left click to break, right click to place, Q to drop, E for the inventory), Noita (the mouse aims, Tab opens the inventory and pauses), Isaac (E drops a bomb, R restarts, Tab shows your items).

## 2. Pointer lock is the pause

A click on the game view captures the mouse (`Input.lock()`); a press inside a menu never does (the pause card, the menu panel and the screen are `data-menu`, `capturesMouse`, #356): there play starts from the Click to play button or a click on the pause card's backdrop. Esc releases it and the pause card shows. Browsers refuse a new lock for about a second after Esc: clicking again works. The emulated mouse events a phone fires after a tap are ignored for one second, so touch never asks for pointer lock.

Opening the screen releases the lock on purpose (`Input.unlockFor()`), so the cursor can click tiles and buttons while the game stays "engaged"; closing it with the keyboard captures the mouse again. Esc closes the screen when it is open.

**Esc in fullscreen (#374).** The browser takes Esc to leave fullscreen, and the game reads the same key for pause and back. An Esc that leaves fullscreen is the browser's alone: the open menu stays open and its buttons work, and the next Esc closes it as usual. Outside fullscreen Esc keeps its meaning. The rule is `FullscreenEscape` in `src/input/fullscreen.ts`, used by `Input`: an Esc that goes down while the page is fullscreen is not read, and neither is one that goes down within 500 ms after the page left fullscreen on its own (the browser may report the key after the exit). The keys themselves do not change. Tested in `tests/fullscreen.test.ts`.

## 3. Details

- Key repeat never creates a new press (`KeyboardEvent.repeat` is ignored), so holding Tab or E across a lock change does nothing twice.
- `move` and `navigate` read `MOVE_KEYS` and `NAV_KEYS` from `bindings.ts`, the same lists the table declares.
- F3 toggles the debug readout (developers only, not an action).

## The Sanctuary (context `meditation`)

The Boundary's meditation app takes the arrow keys (move between the choices), Enter or a click (choose; in a sitting, pause and resume), N (next part), M (sound on or off), C (calm visuals on or off), V (the spoken guidance on or off) and Esc (one screen back; not now on the first screen; the leave sheet in a sitting). The mouse is free while it is open and a click never captures it. Hovering a choice selects it. A press that starts on a control (a choice, the ✕, a switch) is that control's click only: it never also chooses the selected choice (#551).

The news panel ([NEWS](../../design/built/feel/NEWS.md)) takes Escape or a click outside (close), the arrows, W, S and the wheel (scroll), Tab or left and right (move between its links and buttons), and Enter or Space (press the focused one).

## Pointer lock unavailable

The play button requests pointer lock from its click. If the browser denies it, play continues with an unlocked pointer: mouse movement and buttons still work within the window, and Escape pauses. Looking is limited by the screen edges until the pointer is repositioned. Leaving the window pauses as usual. A pending denied request cannot resume a game that was paused in the meantime.

In the title and pause menus, Tab and Shift+Tab move focus. Enter or Space activates a control. Escape returns from an Options page or cancels the new-run confirmation.

## Browser close shortcut

During focused play, if the browser delivers a cancellable Ctrl+W over the playing surface, the game ignores it instead of treating it as movement or a close request. A browser can reserve this shortcut and close its tab before the game receives a key event. Menus, text fields, Shift+W, and other shortcuts are unchanged. No keyboard permission is requested.
