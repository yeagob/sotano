[Bestiary](README.md)

# The bestiary inside the game

Built (issue #1283). The player opens it from the menu, on the title or paused, and reads the beings they have met in any run.

![A bestiary with a few beings, in Spanish](ui/partial-desktop-es.webp)

## Decision

The bestiary is a page of the shared menu, beside Achievements, and each being is a page under it. The recipe books open only with a practice in hand and are about potions, and the codex lists one run in words, so neither can hold a permanent catalogue. The menu already pauses the game, works on the title, and answers the keyboard, the mouse, the gamepad and touch, so nothing new is bound and no new window type exists. The families are tabs, one family at a time, as a grid of pictures and names. There is no search: a phone and a gamepad cannot type with comfort, and no family is longer than forty beings.

## Audit

- `firsts.bestiary` in the save is the one record of encounters. It holds a projection's variations (three tiers, hostile and ally) and the ids of bosses, creatures, presences, sky guardians and herds. The completion percentage and Know Thyself read it.
- The Book of Secrets already lists some met beings by family with the parts they give (`recipe-book.ts`). It stays as it is.
- The codex lists the presences whose exchange was completed in this run. It stays as it is.
- The outer wildlife is recorded only in part, see [Gaps](#gaps).

## What it shows

- **Families:** Projections, Bosses, Beings of Imagination, Presences, Beings of the sky, Outer wildlife. The list is built from the content registries (`src/game/bestiary.ts`), so a new being appears by itself; a test asks for its text in both languages.
- **Hidden beings.** Every being not met yet keeps its own locked slot, with a question mark, in its place in the family (owner, 27 Dec 2026). A family with nobody met is a locked tab without a name. No name, place, picture or id of a hidden being is written in the page.
- **A being:** its picture, its name, its identity line, one or two sentences on what it does, where it lives and how it responds. Floors are read from the roster, the creature table, the boss zones and the presence rules.
- **Forms.** A projection shows its six variations. A seen one can be chosen and changes the picture; the others are blanks.

![An entry](ui/doubt-desktop-es.webp)

| Portrait phone | Landscape phone |
|---|---|
| ![Portrait](ui/partial-portrait-es.webp) | ![Landscape](ui/entry-landscape-es.webp) |

| | |
|---|---|
| ![A boss](ui/boss-desktop-es.webp) | ![A being of imagination](ui/creature-desktop-es.webp) |
| ![The ten Presences, in English](ui/presences-desktop-en.webp) | ![A sky guardian](ui/sky-desktop-es.webp) |
| ![A being of the outer wildlife](ui/exterior-desktop-es.webp) | ![Nobody met yet](ui/empty-desktop-es.webp) |

## Pictures

`src/render/bestiary-portrait.ts` builds the current model with the game's own builder and draws it with the game's own renderer into a small target, only for the cards in view and one per frame. No second WebGL context is opened and no image file is shipped, so a redesigned being changes here by itself. The pictures are kept while the player reads and released on leaving. Measured in headless Chromium with a software renderer: about 12 ms each at 192 pixels, with a first one near 300 ms while its program compiles, and the same number of geometries and programs after leaving as before opening. It has not been measured on a phone.

## Controls

The keys, sticks and buttons of the menu. Up and down move by rows inside a grid (`gridTarget` in `landing-menu.ts`); Back returns from a being to its card, and from the list to the menu.

## Gaps

- **Outer wildlife has no full record.** A ray, a shark, a goat or an eagle stays in the save only when it becomes an ally. One released, or an ice giant, appears only during the run in which it left a part. The worm appears once ridden or slain (its two achievements). The bestiary itself unlocks the ice giant and the worm at first sight (see below).
- **Seen for real.** A being unlocks when it is in the player's view, near enough and with a clear line to it (owner, 27 Dec 2026): `src/game/true-sight.ts`, five times a second, up to 48 blocks, or 96 for the sky, the ice giants and the worm. It is kept in the optional save field `seen`, apart from `firsts.bestiary`, which still counts when a floor wakes and still feeds the percentage and the achievements. A save from before the field keeps everything it had discovered.
- **The Ego** is not in the bestiary's record and is not listed.
- **The home of a presence** is not shown: only the run remembers that it was found.

## Checked

`tests/bestiary.test.ts` (registries, both languages, hidden beings, record unchanged, menu) and `scripts/bestiary-menu-check.mjs` (`npm run bestiary:menu`), which opens the page in Chromium with a prepared record, walks it, and records the run. A simulated gamepad opened it in a paused run, walked it, went back and resumed the run.
