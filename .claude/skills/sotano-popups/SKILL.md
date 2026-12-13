---
name: sotano-popups
description: Pop-up discipline for The Roots. Use it EVERY time a feature or system needs a pop-up, toast, notification, banner, card, dialog, panel, overlay or any other transient window. Lists every type that exists, what each is for and how to call it. Reuse an existing type first; if a new type is truly needed, add it to this skill in the same change. Also use sotano-i18n (every word), sotano-controls (every way to dismiss or answer) and sotano-art (its look).
---

# The Roots pop-ups skill

The game has a small set of window types. Each type has **one element, one look and one set of rules**. A feature that needs to tell the player something uses one of these types. It does not add a new element, a new class or per-site colours, so that changing how a type looks means editing one place.

The code lives in [src/game/hud.ts](../../../src/game/hud.ts) (the `Hud` class), [index.html](../../../index.html) (the elements) and the stylesheet block that styles each element.

## 1. Decide before you write anything

Work through the list in order. Stop at the first answer that fits.

1. **Does an existing type fit?** Read the registry in section 2. Match on *behaviour* (does it vanish by itself? does it block the game? does it need an answer?) and on *content* (a line of text, a card with a name and lines, a choice of items).
2. **Can an existing type take a parameter instead?** Extend the type with an option (a colour, a duration, a line). Do not copy it.
3. **Only then, a new type.** Criteria: no listed type can show the content with the behaviour it needs, even with a parameter. Write the reason in the PR body.

Never:
- add an element to `index.html` for one feature, unless it is a new type (and then it goes into section 2);
- hard-code a colour, size, font or animation in a feature. Use the palette tokens (`palCss(...)`) and the type's existing classes;
- let two windows of the same type fight over one element.

## 2. Registry: every type that exists

| Type | Element | Calls (on `Hud` unless noted) | Behaviour | Use it for |
|---|---|---|---|---|
| **Toast** | `#toast` | `toast(key, params)`, `toastDrinkHint(key, params)`, `effectToast(owner, id, params)` (from items and synergies), `polarityHint(params, marked)`, `practiceNotices.gather(act)` + `toastWithNotices(key, lines, params)` (one line for an action that raises several practice notices, #524) | Short line, vanishes after about 2.5 s. Only one at a time: a new toast replaces the current one. No buttons. | Feedback that needs no answer: a pickup need, "seed copied", a potion made, a hint about a key, the active item when the choice moves to a meal or a potion (`hand.active`, its name only, #550). |
| **Achievement notice** | `#achievement` (its own element, top-right corner) | `achievementNotice(keys, level, ms, onDone)`, `achievementOpen` (getter). Cut off by `dismissBanner` and by the other windows. | **Not blocking, no input.** A slate strip in the top-right corner: a kicker, the achievement's name, what it does, and the mastery count. It leaves by itself after 5 s, or 7 s when the description is long (`noticeMillis`, over 70 characters). A window that arrives first cuts it off, and the notice stays queued. One at a time. | An achievement the player has earned. Never what the achievement gives in the Roots (issue #191). |
| **Item banner** (the practice card) | `#banner` with `data-practice="true"` | `itemBanner(def, changes, synergies)`, `dismissBanner()` | **Blocking.** Shows the item, its stat changes and its synergies. Its markup, and the inventory detail's, is `src/game/practice-card.ts`, shared with the practices editor (`tools/book-editor`): change it there. Closes on any tap or after 3–5 seconds based on text length; scrolling cancels the timer. Gameplay input is blocked while it is open. Close rule (`practiceReleaseCloses` in `src/input/gestures.ts`): a press closes it only when it is a tap (travel within `TAP_SLOP`). A drag never closes it. The travel is the farthest the press got from its start, or, under a locked pointer, the net movement (`PressTravel`, #552: a click's jitter is not a drag). The release that closes the card consumes its press's actions (`takePracticeClosedByPress`, #552). The card's text scrolls (touch pans it, the wheel, the stick and the move keys scroll it, `scrollPractice`, `Input.cardScroll`). On a practice card any key (the move keys included) closes it on its release, once it was pressed while the card is open, and any pad button on its press; the press fires nothing else, and while the card is open the move keys move the player nothing (#865). | Telling the player what an item they just took does. |
| **Book panel** | `#banner` with `data-book-panel="true"` | `bookPanel(canvas)` | **Blocking.** Current carved panel fitted to the screen on an opaque backdrop; the usual device-specific confirm dismisses it. | Reading a wall panel struck by a positive intention (#213). |
| **Presence card** | `#banner` | `presenceCard(nameKey, lineKeys, params, kicker?)`, `presenceListen(nameKey, text)` (the listening option, #470: `listenOpen`, `listenReady`) | **Blocking.** Read-only card: a name and a few lines spoken by a presence. Stays until the player confirms it; gameplay input is blocked while it is open. Option `kicker` (a message key): a short line above the name, with a gold diamond. A param may be a function, called on each redraw, so the card follows a language change. Redrawn on a language change. Listening option (`presenceListen`, issue #470): the text is revealed letter by letter on the game's clock (`tickListen`, one constant speed, `ELDER_LETTER_MS`), with two buttons: **Stop listening** (always enabled, `data-act="elder-stop"`) and **Continue listening** (`data-act="elder-continue"`, disabled until `ELDER_CONTINUE_MS` after the card opens). Confirm (keyboard or pad) continues once enabled; back stops; a pointer acts on its own button only. The card is redrawn in place, never as a whole, while its clock runs. | A presence speaking (the Listener, the Gardener and others), and a verdict the player must read once, with a kicker (the genocide route's curse, `guilt.*`, HABITATS.md). The chakra reveal ceremony's words (`chakra.rite.kicker`, the path's name and its meaning line, CEREMONY.md) use it too. A sky deity's words at its defeat use it too (`host.card`, the guardians' README, issue #359). A line may be a function that gives its text on each redraw. The Elder's messages use the listening option (`presenceListen`, ELDER.md). Achievement notices no longer use this card: they have their own type, the Achievement notice above. |
| **Presence offer** | `#banner` with `data-offer="true"`, `role="dialog"`, `aria-modal` | `presenceOfferCard(nameKey, carried, questionKey?, gift?, request?, answers?, params?)` (`answers`: the accept, decline and controls keys of a non-presence question, used by the Rebirth Draught's confirm and the Reconsidering Tincture's; `params`: extra values for the question's placeholders, such as `{practice}`, #345), `closePresenceOffer()` | **Blocking.** Asks yes or no, with accept and decline buttons, and focuses accept. Closes only by answer. An option (offer or choice button) is selected on the pointerdown with the primary button (mouse and pen); a touch selects it on its release, cancelled by a move past 10 px; the click of the same press is consumed (#523, `OptionPress` in `src/game/menu-pointer.ts`). | A question the player must answer before the game goes on, such as an offering. |
| **Presence choice** | `#banner` (the presence offer's element, `data-offer="true"`) | `presenceChoiceCard(nameKey, questionKey, options, request?, list?)` (`options`: message keys or functions that give the text on each redraw, such as a practice's name; `list`: any number of answers in one scrolling column, the held-practice chooser of the Discernment Elixir, #346; the Twinning Draught, #311, reuses it), `moveChoice(dx)`, `choiceSelected`, `presenceChoiceOpen` | **Blocking.** A question with up to four answers and a decline. Navigate moves the selected answer (wrapping), confirm picks it, a tap picks an answer, back or Not now answers nothing. Focuses the selected answer. | A presence that asks a question with a few answers (the Cartographer's marks); a potion that picks a held practice (the Discernment Elixir's chooser, `Game.askHeldPractice`, #346, and the Twinning Draught's, #311: the flask waits in hand, closing the card keeps it). |
| **Toll window** | `#toll` | `openToll(g, k)`, `closeToll(g)`, `confirmToll(g)` | **Blocking** grid of tiles to pick what to pay, with a cost line. | Paying a descent toll. |
| **Menu and inventory screen** | `#overlay` (a `.card.slate` with tabs) | `openScreen(g, tab)`, `closeScreen(g)`, `screenKey(g, device)`, `recipesKey(g)` | **Blocking** full card with tabs (menu, items, map, recipes while the Book of Secrets is held, and photos while the Roots' wall holds a photo). Keyboard, gamepad and touch move through it. `mapKey(g)` opens it on the star map tab or closes it (M, View). The photos tab (`openPhoto(id)`, `closePhoto()`, `movePhoto(dx, dy)`, `photoSelected`, `photoEnlarged`; markup in `src/game/photos-view.ts`) enlarges a photo to a full-screen mode (class `viewer` on `#photos` while `photoBig`: the photo is a window that zooms and pans, the X and Back close it, a bottom bar holds Share, Download, Delete for ever and Back; `stepPhotoZoom`, `togglePhotoZoom`, `panPhoto`, the wheel and pointer listeners on `#photos`, `src/game/photo-viewer.ts`, `src/game/photo-share.ts` for the share, issue #529) and deletes one for ever; a shot on the wall opens the grid with the nearest photo selected (`openWallGrid`); the menu tab shows the strip of photos and the Take this floor's photo button (`setPhotoButton`). | The pause menu, the graphics settings, the inventory, the star map (a tab, not a new type: D15 of #149), the Recipe Book (a tab too) and the photos of the Roots' wall (a tab too, issue #355), and the Achievements section of the menu (a menu page, `menu.whenShown('achievements', …)`, markup in `src/game/achievements-view.ts`, issue #503). |
| **Death screen** | `#death` | `showDeath(depth, items, source)` | Blocking end-of-run card. | Death. |
| **Boss bar** | `#boss` | `bossBar({ name, ratio, turn?, caption?, bare? } \| null)` | Persistent HUD status, not a message. Shows only during a boss fight, or for a worm readout. Option `bare` shows the name alone, no bar (a status line in the boss slot). | The health of the boss in the room; the great worm's readouts, `bare` (#648: *Worm · it obeys you* while the rider steers a tame worm; *Worm · blasts swallowed n/3* once a wild worm has swallowed one). The worm's calm is never a bar: it is the colour of its joints. |
| **Polarity indicator** | `#polarity` | `setPolarity(p)` | Persistent HUD status with a colour per polarity. | The current polarity. |
| **Status timer** | `#phase` | `setPhase(left, def)` | Persistent HUD status: a practice's icon and the seconds left, with a soft screen tint, shown while a player status runs (Lucid Dream). Not a message: no input. | A timed player status the player must see running. |
| **Inline hint** | `#fov-hint` and similar `.hint` text | set the element's text | A line of text beside a control. Not a window. | Explaining one control in a menu. |
| **Meditation app** | `src/game/meditation-app.ts`, `meditation-view.ts` | its own screen | A full screen of its own, not a pop-up. Listed so nobody builds a second one. | The Sanctuary. |
| **Developer panels** | `src/debug/test-panel.ts`, `src/debug/test-bench.ts` | developer only | Never shown to players. Their text is English on purpose (see the comment at the top of `hud.ts`). | Testing and debugging only. |
| **Fade** | `#fade` | `fadeOut(seconds)`, `fadeIn()`, `fadeLevel(k)` (the realm gate), `lightLevel(k, easeS)` (its light tone) | Full-screen transition that is not a message. Each call restarts it. The light tone whitens the screen in `light.core` with no ensō, each change easing in over `easeS`; a banner card opened over it stays on top (`#banner.over-light`); `fadeIn` comes back from the light and `lightLevel(0)` gives the dark tone back. | Changing floor or room; the ending of illumination's light (ILLUMINATION.md), whose card is a Presence card. |
| **Flash and hurt** | `#flash`, `#hurt` | `flash(color)`, `hurt()` | Screen effects, not messages. The flash has a 333 ms budget (`FLASH_BUDGET_MS`). | Damage and bright moments. |
| **Viewfinder** | `#viewfinder` (with `body.photo-mode`) | `viewfinder(on)` | **Not a window, no buttons of its own.** A square frame of `min(100vw, 100vh)` in the middle of the screen, the rest masked dark, with corner marks and a one-line hint for the device. While it shows, the hand, the crosshair, the status and the corner HUD are hidden; the cast action is the shutter. Opened by a toll paid below the Roots or by the photo key, closed by the shutter or the photo key (issue #355). | The Instant Camera's photo mode: framing the one photo a floor gives. |
| **Rotate prompt** | `#rotate` | shown by the device check | Blocks a phone in portrait until the player turns it. | Portrait phones only. |
| **Loading** (the spinner) | `#loading` | `pageSpinner()` (`src/realms/spinner.ts`), and the realm loader's `enter` | Full-screen turning ring, no words (a hidden `app.loading` for screen readers). Only a failure to start writes text there (`app.failed`). The only loading screen (the `sotano-realms` skill). | The first start, and every realm being built (the dimension, the way back). |
| **Sanctuary view** | `hud.sanctuary`, `hud.sanctuaryOpen` (`src/game/meditation-view.ts`) | opened from the Boundary; sets the input context to meditation | The meditation screen of the Sanctuary, drawn by its own view. | Sanctuary sittings. |

If a type you need is missing from this table, it is not a type yet. Read section 1 again before you add one.

## 3. Rules every type follows

**Text.** Every word the player can read is a message key, present in English and Spanish (`sotano-i18n`). Use `t(key, params)` through the type's method; never pass an English literal. Escape values put into `innerHTML`.

**Control.** Every window that waits for the player is dismissed or answered on **keyboard, mouse, gamepad and touch** (`sotano-controls`). Each such window needs a confirm action and a back action. A **timed** window (the toast, the achievement notice) needs no answer: it leaves by itself, and takes no input. The code paths differ (the presence offer, the toll, the screen and the death screen each wire their own), so check the path for the window you touch. A window the player cannot close is a bug.

**The mouse in a window (#356).** A window with clickable controls that shows while the pointer is free must not capture the mouse on a press: put it inside `#overlay` or mark its element `data-menu` (`capturesMouse` in `src/input/input.ts`). Never redraw a control under the pointer on hover or on every frame: a redraw between the press and the release loses the click (`hoverRedraws` in `src/game/menu-pointer.ts`).

**Focus and accessibility.** Only the presence offer sets `role="dialog"`, `aria-modal`, `aria-labelledby` and `aria-describedby`, and it moves focus to its accept action. Two gaps exist today: focus is not given back when a window closes, and the toast has no `aria-live` region. When you touch either one, close the gap: restore focus on close, and add `aria-live="polite"` to the toast. A toast is never a focus target.

**Single slot.** Each element holds one window at a time. A toast replaces the previous toast; a banner replaces the previous banner. Do not stack them and do not queue silently. When two things must be seen, use a blocking type and let the player answer one before the next.

**Look.** The look of a type lives in its one element's styles and the shared `.slate` surface. To change how a type looks, change it there, and only there. A new feature does not get its own styles.

**Blocking input.** While the item banner, a presence card, a presence offer, the toll, a screen or the death screen is open, gameplay input is blocked (movement, fire, drink): the game is in the prompt context. Only the presence offer is a question with accept and decline. The window owns the keys it uses. Test this path.

**Persistence.** Toasts and banners are not saved. Anything the player must not lose (an answer, a purchase) is stored in the game state, and the window only shows it.

## 4. Adding a new type

Only when section 1 says so. In the same change:

1. Add a row to the table in section 2: the type, its element, its calls, its behaviour and what it is for.
2. Add the element to `index.html` (if it is a new element) with a `data-i18n` or message-key text path, and its styles beside the others.
3. Add one method on `Hud` as the only way to open it. Feature code calls the method, never the element.
4. Follow sections 3 (rules) and the `sotano-i18n`, `sotano-controls` and `sotano-art` skills.
5. Add a test that opens, closes and replaces the window, and that its text exists in both languages.
6. Update the docs (`sotano-docs`) and say in the PR body why no existing type fitted.

## 5. Checklist for every feature that shows a window

- [ ] I read section 2 and used an existing type, or I wrote why none fit.
- [ ] The text is in every shipped language.
- [ ] It can be dismissed or answered with keyboard, mouse, gamepad and touch.
- [ ] I did not add an element, class or colour for this feature alone.
- [ ] If I added a type, it is in section 2 of this skill.
- [ ] The PR body names the type I used.
