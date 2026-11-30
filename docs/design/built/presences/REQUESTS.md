[Presences](README.md)

# Requests (built)

Built, in part. Some presences ask for something in the real world, in a line on their card, and then let the player go on. The game is a game: nothing here is a therapy, a cure or a test of the player. Code: `src/content/presences/requests.ts` (the request lines), `src/game/game.ts` (the cards that show them). The rest of the design is in [the not-built part](../../not-built/presences/REQUESTS.md).

Removed by the owner, 2026-12-02: for the Gardener, its breathing line, the question "Have you done it?", the idle window of 30 to 60 seconds, the trust meter (its hidden step, its gifts and the stillness count), and the count of requests answered "yes" (the save's `requests` is still read and merged for older saves; nothing writes it now). The Gardener's card keeps its request line. The idle window and the question are not built for any other presence.

## What the player meets

- **The request line.** The Child asks to draw and the Elder to be still, each in one line on its card with an alternative (seated, quiet, or in the head). The exchange completes only on the card's own answer (Give or Keep, or the choice card's own options).
- **No follow-up.** After the exchange the presence stays where it is, and no question follows. Nothing is given later for a request.

## Checked

- Unit tests: each request has its line and its alternative in both languages, and only the Child and the Elder carry one (`tests/presences-requests.test.ts`).
- The trust and idle modules no longer exist (`tests/presences-messengers.test.ts`).
