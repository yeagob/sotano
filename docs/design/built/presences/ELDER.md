[Presences](README.md)

# The Elder

Built. A dweller of the lower floors: it waits in one quiet room of one seeded floor per run, from floor 5 down to the last floor. It is the opposite of the Listener. The Listener listens to the player; the Elder wants to be listened to. It reads one page of the book to the player, block by block, and a player who reads it to its last block is rewarded. Code: `src/content/presences/elder.ts` (identity), `src/content/presences/elder-story.ts` (the page's place and the resume), `src/content/presences/index.ts` (the floor and its talk), `src/content/tables/heart-gifts.ts` (the reward), `src/content/book/index.ts` (the pages and their blocks), `src/game/game.ts` (the reading, the reward and the kept place), `src/game/hud.ts` (the card).

- **Pattern:** what was taught, and what still holds.
- **Health:** one point, which nothing removes (as every presence).
- **Kind:** a dweller. It keeps its place for the floor.

## Where it is

- **One floor per run, from floor 5.** `elderFloorOf(run)` draws the floor from the run's root (`fork('presence', 'elder')`) among floor 5 (`ELDER_FIRST_FLOOR`) and the last floor. Never the tutorial floor, never the upper floors.
- **The room.** A quiet normal room of that floor with no projections, not the start room, not a room that holds another presence.

## What the player meets

- **The talk.** Within reach, the Elder speaks two lines: *Sit with me a while. I have something to read you.* and *I will read you a page of the book, block by block. Hear it to its last block.*
- **The page.** One random page of the book per encounter, drawn from a fork of the run's root (`fork('presence', 'elder', 'encounter', n)`, where `n` counts the run's encounters). The pool is every page of the book's two files that has text: the tutorial pages and the hidden book's pages. A page is in the pool only when its text is written in both languages (no `PENDING` placeholder) and both files have the same number of blocks for it. Today the pool holds 20 pages.
- **The blocks.** A block is one panel of the page, room by room, north before south. Its text fields (title, subtitle, text, note, caption) are read together on one card. The Elder reads one block per confirm. Placeholders such as `{jump}` are filled with the labels of the player's device, in the player's language; the card reads again on a language change.
- **The reward.** Reaching the last block gives the reward, once per run, and the page is finished. The Elder then says *You heard it to the end. Some of it will hold.* The encounter ends, and the Elder is silent after that.
- **Back.** Back on a block leaves the encounter. Nothing is given before the last block. The Elder stays, and asks again only after the player steps away and returns.
- **The kept place.** Leaving in the middle of a page keeps its place for the run: the same page, at the block the player left on. A return reads on from there. The place is kept for the run only (not in the save). It is cleared when the page is finished (the reward is given), and at the start of a new run.

## The reward

Given once per run, at the last block, by one draw of `ELDER_GIFT_TABLE` (one part practice, one part two special hearts, equal chance):

- **A practice (half):** one draw of `ELDER_TIER_TABLE` (tier 3 and tier 4, equal chance), then one practice of that quality from the same pool as the other gifts (no promised pieces, no unlocks).
- **Two special hearts (half):** the existing special heart draw, twice. The two may be of the same kind.

Both tables sit together in `src/content/tables/heart-gifts.ts`, and `tests/elder.test.ts` checks their weights and the split.

## The Covenant

The Elder no longer gives the Page. The Page has no source until the owner rules on it (see [COVENANT.md](COVENANT.md)). The covenant code is unchanged.

## Look and sound

- The Elder uses the Listener's body until it has its own art (the art agent's follow-up): a tall light of ledger stone, faceless until the player comes close.
- No new sound. The reward uses the existing reveal cue.

## Owed (not checked in a browser)

- The reading card with a gamepad and with touch: confirm advances a block, Back leaves.
- The card's layout on a phone in landscape, and a block with a long text.
- Back has no on-screen hint: the card shows only its continue line.
- The Elder's "still" request (REQUESTS.md) has no card now; its entry in `requests.ts` is unused by the game.
