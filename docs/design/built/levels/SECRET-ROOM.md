Up: [Levels (built)](README.md)

# The secret room

A sealed room with its portal, on the floor where the Cartographer waits, that no door opens. The Cartographer appears as it always did; it only knows where the room is, and shows it. The room exists in every run whose Cartographer waits on a floor, from the start of the run (issue #414; owner decisions of 2026-11-28).

## Where it is

- **Always there.** The Cartographer waits on one seeded floor from 1 to 9 ([CARTOGRAPHER](../presences/CARTOGRAPHER.md)). That floor holds the secret room in the same run, whether or not the player ever meets the Cartographer.
- **Anywhere free.** It takes one empty cell of the floor's grid that no room uses, chosen by the run's seed with no pattern: next to any room, or out in the rock. A floor of a different seed puts it elsewhere.
- **Sealed.** Its walls, floor and ceiling are the floor's own ordinary blocks. Beyond them is the rock between cells. No door, corridor or passage leads to it: the player reaches it by digging.
- **Inside.** An eleven by five room, six blocks high, with a stone frame standing across its middle: four blocks wide, five high, open in its middle (two by three). The opening holds a slow, pale light: it is the portal of the room. Walking into it opens the dimension ([DIMENSION](DIMENSION.md)), and coming back from it puts the player two blocks before the frame.

## How the player finds it

- **One silk and one shell (owner, 2026-11-30).** The secret needs one silk and one shell. In Spanish the silk is *hilo de seda* and the shell is *caparazón*, everywhere; the shell is the empty shell of *Hollow Knight* (the owner's image).
  - **The silk** is the Lectern's silk (`critic.mind`): the mind part of the Inner Critic, the tall projection that shoots, whose drop is a long, winding line. The tall, long projections get the word silk (owner). With it in hand the Cartographer asks: *Give {item} to The Cartographer? A silk thread holds a way that no map has drawn yet.*
  - **The shells (owner ruling, 2026-12-02)** are the six parts whose description says shell (in Spanish every one is named *Caparazón …*, with no article): Avoidance's shell (`avoidance.flesh`), Avoidance's open shell (`avoidance.essence`), Alarm's cracked shell (`alarm.flesh`), Panic's cracked husk (`panic.flesh`), Dread's hard ring (`dread.flesh`) and Perfectionism's plate (`perfectionism.flesh`). With one in hand it asks the same way: *A shell keeps what is hidden inside it.*
  - **Not shells (owner ruling, 2026-12-02).** Perfectionism's core (`perfectionism.heart`) is a figure under the shell, not a shell; the parts that are only a ring (`rumination.essence`, `cynicism.flesh`, `dread.mind`) are not shells either.
  - **Never the Mender's Thread.** The silk is a part; the Mender's Thread is an item. Neither is ever taken for the other.
  - It asks for whichever the player carries first, then for the other: *The silk is mine now. Bring me a shell, and I will show you what this floor hides.*
  - **Replaced.** The first sources were Resentment's thread and Paralysis' thread (the silk); they are ordinary parts now (owner, 2026-11-30). The ruling of 2026-11-30 also kept only the three parts named "shell", which left floors 7 to 9 with no shell; the owner's ruling of 2026-12-02 took back Panic's cracked husk and Dread's hard ring and added Perfectionism's plate.
  - **The silk's kind (decided by agent, pending owner ruling).** The silk keeps its kind, mind. A new kind would add a drop roll and change what every seed drops, and the Mender, the Echo and the laboratory read kinds. It is not a heart, so the Listener and the Trickster never take it as a piece. As a mind part it also opens the Cartographer's chart: the secret asks for it first, and the chart takes it only when the secret is declined or the room is revealed.
- **On its own floor (owner ruling, 2026-12-02).** Both pieces can be found on the floor where the Cartographer waits, whichever floor from 1 to 9 it is. The silk comes from the Lectern, which every room's roster can draw on every floor; the shells come from six sources: Avoidance (floors 1 and 2), Alarm and Perfectionism (3 to 6), Dread (6 to 9) and Panic, which every roster can draw on every floor. The test reads the roster the rooms and the challenge waves draw from (`rosterOf` in `src/content/enemies/index.ts`) for every floor from 1 to the last and checks it holds the Lectern and at least one shell's source (and Panic). The pieces still drop by chance: a mind part 12 % per release, a flesh part 30 %, an essence part 2 %.
- **Consumed.** Each piece given leaves the hand for good, as with the Mender (owner, 2026-11-28). Keep takes nothing; the Cartographer asks again after the player steps away.
- **The reveal.** With both pieces given, the Cartographer says where the room lies from its own room (*There is a room on this floor that no door opens. It lies north of here.* and *It is on your map now. Dig, and you will reach it.*), and the room's cell shows on the minimap, framed by four brass corners, and on the star map with the Cartographer's mark, joined to no other room. The room was there before; the reveal only marks it.
- The Cartographer still asks for the pieces after a first exchange about ore or a mark, and its other requests are unchanged.

## The discovery achievement

The first genuine entry into the secret chamber earns the achievement. A shell and silk exchange only puts the hint on
the map; stepping into the room counts even if the player found it without the Cartographer, and crossing its portal is
not required. Debug runs and menu previews do not earn it.

## The seed rule

Every floor is the same block for block as before the room existed, except inside the room's own cell. The room is decided by its own fork and carved after everything else on its floor, so no other decision moves. The generation version was not raised (owner decision). A comparison of 23 seeds (twenty fixed seeds and the seeds of the sandbox scenarios) found every block and element outside the room's cell identical.

## Not built yet

- **Its look.** The room uses the floor's ordinary wall, floor and trim. Its own palette, decoration and ambience wait for the owner's choice ([not-built](../../not-built/levels/secret-rooms/README.md)).

Code: `src/world/secret-room.ts` (the cell, the carving, the pieces), `src/world/floor.ts` (`carveFloor`, step 5), `src/game/game.ts` (`secretPieceInHand`, `acceptSecretPiece`), `src/game/hud.ts` (the minimap mark), `src/game/star-map.ts` (the star). `src/content/enemies/index.ts` (`rosterOf`, the floor's roster). Tests: `tests/secret-room.test.ts`.
