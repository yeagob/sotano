Up: [Levels (built)](README.md)

# The dimension

The world behind the stone frame of the secret room ([SECRET-ROOM](SECRET-ROOM.md)). It is the owner's statue game, brought into the Roots as a realm of its own: a sky at dusk, a field of blocks and trees, and a giant statue the player flies round and breaks with a charged beam (owner, 2026-11-28).

## How the player meets it

- **The way in.** Inside the secret room, the opening of the stone frame holds a slow, pale light. Walking into it opens the dimension: the spinner turns while it loads, and the run waits behind it, exactly as it was left.
- **What is there.** The statue game as its owner wrote it (Joel, branch payaso-silson, commit e546ebf, the statue on its wrought-iron bench): flying with wings, charging the beam and letting it go, bombs, keys, a hidden room in the platform, the items it hides, the tower cards, the rebuilding beam and the transformation after three items. Its colours, models and sounds are its own world's, not the Roots' (art ledger §10.9).
- **The fireworks phrase.** Each new mark on the post-it, and each item taken, sets off fireworks with the phrase *Todo llega, todo pasa, todo cambia* (*Everything comes, everything passes, everything changes*), on screen and written in the sky.
- **The post-it of marks.** P or Esc (View on a pad, the note on a phone) opens the post-it. Its twelve marks are drawn as they are earned and kept between visits. With all twelve, the unlock card *Hasta el infinito y más allá* (*To infinity and beyond*) appears and the post-it is shown complete.
- **The reward.** Once the post-it is complete (kept across runs), finding the secret room places **Remember Breathing**, the dimension's only object, in front of its portal, to pick up there. It is placed once per run, never while a copy lies in the world or is held. No pool draws it and nothing else gives it ([REMEMBER-BREATHING](../practices/will/REMEMBER-BREATHING.md)). Before the post-it is complete, the room gives nothing.
- **The Roots achievement.** The first genuine dimension reward earns a Roots achievement when the player picks up Remember Breathing in the secret room, not for merely completing a post-it or already holding the practice.
- **The way back.** A frame of stone with the same pale light stands near where the player arrives. Flying into it goes back to the run: the spinner turns, and the player stands before the frame in the secret room.
- **Words.** Every word is in English and Spanish, in the language the player chose for the game.

## Controls

| Action | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Fly | WASD | left stick | the stick (left half of the screen) |
| Look | the mouse (pointer lock), or drag with the right button | right stick | drag the screen |
| Up / down | Space / Shift | A / B | ▲ / ▼ |
| Charge and fire | hold the left button, let go | hold RT, let go | hold the fire button (drag it to aim), let go |
| Bomb | Q | X | the bomb button |
| Post-it | P or Esc | View | the note |
| Start the statue again | hold R | hold Menu | none (reload the page) |

## What changed from the original game

Only what the Roots ask for: every word goes through the game's catalogs; the fireworks phrase is the owner's new one; the item names of another game were replaced by what they do (the owner may name them); the fonts are the Roots' own (no outside font service); the post-it keeps its marks under its own key; a gamepad drives it; it tells the game when it is ready, when its post-it is complete and when the player leaves; and the return portal was added.

## Open

- **The zone's name.** It has none yet.
- **Names of its items.** Five items of the original game carried the names of another game; they show what they do (owner, 2026-11-29: kept so): *99 BOMBS*, *STRONGER BOMBS*, *REBUILT IN GOLD*, *BENDING BEAM*, *BIGGER BEAM*, and the transformation (*TRANSFORMED!*). *Swift Step* and *Needle Strike* keep the original's names.
- **Its look against the Roots' red lines.** The post-it shows blood when complete and the player is a winged horned figure; the dimension keeps them as they were (art ledger §10.9), for the owner to rule.

Code: `dimension.html`, `src/dimension/` (`main.ts` the language, `game.js` the world, `bridge.ts` the link), `src/realms/dimension.ts` (the frame), `src/game/game.ts` (`enterDimension`, `leaveDimension`). Architecture: [REALMS](../../../architecture/REALMS.md).
