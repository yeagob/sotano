[Presences](README.md)

# The Elder

Built. A dweller of the lower floors: it waits in one quiet room of one seeded floor per run, from floor 5 down to the last floor. It is the opposite of the Listener. The Listener listens to the player; the Elder wants to be listened to. It reads one page of the book to the player as messages (3 to 7 per page), and a player who listens to the last message is rewarded. The player may stop listening at any time. Code: `src/content/presences/elder.ts` (identity), `src/content/presences/elder-story.ts` (the messages' rules, the clock, the place and the resume), `src/content/presences/index.ts` (the floor and its talk), `src/content/tables/heart-gifts.ts` (the reward), `src/content/book/index.ts` (the pages, their sentences and their messages), `src/game/game.ts` (the reading, the reward and the kept place), `src/game/hud.ts` (the listening card), `index.html` (its buttons' look).

- **Pattern:** what was taught, and what still holds.
- **Home outside the Roots (proposed):** [its history and its house](HOMES.md#the-elder).
- **Health:** one point, which nothing removes (as every presence).
- **Kind:** a dweller. It keeps its place for the floor.

## Where it is

- **One floor per run, from floor 5.** `elderFloorOf(run)` draws the floor from the run's root (`fork('presence', 'elder')`) among floor 5 (`ELDER_FIRST_FLOOR`) and the last floor. Never the tutorial floor, never the upper floors.
- **The room.** A quiet normal room of that floor with no projections, not the start room, not a room that holds another presence.

## What the player meets

- **The talk.** Within reach, the Elder speaks two lines: *Sit with me a while. I have something to read you.* and *I will read you a page of the book, one message at a time. Hear it to its last message.* The talk is a normal Presence card.
- **The page.** One random page of the book per encounter, drawn from a fork of the run's root (`fork('presence', 'elder', 'encounter', n)`, where `n` counts the run's encounters). The pool is the pages of the book's two files that are written in both languages (no `PENDING` placeholder) and give their messages (below). The pool holds 81 pages once the English of the hidden book's pages 21 to 82 is in (PR #841): the six tutorial pages and the hidden book's pages 8 to 82. Before that it held 19 (pages 8 to 20 only), because those pages were still `PENDING` in English. The title page (one sentence) is out.
- **The messages.** A page's sentences, in reading order (its panels room by room, north before south; each text field cut at . ! ? or … followed by a space), are cut into the page's messages. A page gives **3 to 7 messages**: the fewer sentences of its two languages, clamped to 3..7 (`elderMessageCount`), so the count depends on the length of the text. The sentences are cut into that many runs of consecutive sentences, as equal as possible (`bookPageMessages`). A page with fewer than 3 sentences in a language gives none and is not in the pool. Every message is the book's own text, and the two languages give the same count. Placeholders such as `{jump}` are filled with the labels of the player's device, in the player's language; the card reads again on a language change.
- **The listening card.** Each message is one card: the Elder's name, and the message revealed letter by letter at one constant speed (`ELDER_LETTER_MS`, 14 ms a letter, about 70 letters a second). Two buttons: **Stop listening** is always enabled; **Continue listening** is disabled and becomes enabled `ELDER_CONTINUE_MS` (5 s) after the message starts. Continue takes the player to the next message, which waits for the player; the timer starts again on it.
- **The reward.** Hearing the last message (continuing past it) gives the reward, once per run, and the page is finished. The Elder then says *You heard it to the end. Some of it will hold.* The encounter ends, and the Elder is silent after that.
- **Stop listening.** Stopping (the button, Escape, or the pad's B) ends the encounter. Nothing is given unless the last message was heard. The Elder stays, and asks again only after the player steps away and returns.
- **The kept place.** Stopping before the last message keeps the place for the run: the same page, at the message the player left on. A return reads on from there. The place is kept for the run only (not in the save). It is cleared when the page is finished (the reward is given), and at the start of a new run.

## Controls

The card uses the verbs of the Presence card (sotano-controls): **Continue listening** is the confirm verb (Enter or the mouse, the pad's A, a tap), once enabled; **Stop listening** is the back verb (Escape, the pad's B) and its own button for the mouse and touch. A pointer acts on its own button only, so a click on the text does nothing. No new action is added. While a card with buttons is open (this one, or a Presence's offer, choice or panel), the press on a button never fires, places, throws or jumps (`cardHasButtons` in `src/game/hud.ts`).

## The reward

Given once per run, when the last message is heard, by one draw of `ELDER_GIFT_TABLE` (one part practice, one part two special hearts, equal chance):

- **A practice (half):** one draw of `ELDER_TIER_TABLE` (tier 3 and tier 4, equal chance), then one practice of that quality from the same pool as the other gifts (no promised pieces, no unlocks).
- **Two special hearts (half):** the existing special heart draw, twice. The two may be of the same kind.

Both tables sit together in `src/content/tables/heart-gifts.ts`, and `tests/elder.test.ts` checks their weights and the split.

## The Covenant

The Elder no longer gives the Page. The Page has no source until the owner rules on it (see [COVENANT.md](COVENANT.md)). The covenant code is unchanged.

## Look and sound

- The Elder is a bent figure of bone and ledger stone, with a deep hood, white brows and no eyes. Its beard is a written page that unrolls to its knees, and it leans on a staff with two blue bands. It reads its own page line by line, and now and then the staff knocks once on the floor. A positive intention lifts its head and its brows. After a negative one it rolls the page up and bows. It has no farewell, because it keeps its place.
- No new sound. The reward uses the existing reveal cue. The letter reveal has no typing sound yet.

## Owed (not checked in a browser)

- The listening card with a gamepad and with touch: the 5-second gate, Continue after it, Stop at any time.
- The card's layout on a phone in landscape. The longest message of the pool (699 characters, the Spanish of `tutorial-meaning`) reveals in about 9.8 s at the constant speed; the card must fit it.
- The Elder's "still" request (REQUESTS.md) has no card now; its entry in `requests.ts` is unused by the game.
