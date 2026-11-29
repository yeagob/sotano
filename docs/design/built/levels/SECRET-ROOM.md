Up: [Levels (built)](README.md)

# The secret room

A sealed room with its portal, on the floor where the Cartographer waits, that no door opens. The Cartographer appears as it always did; it only knows where the room is, and shows it. The room exists in every run whose Cartographer waits on a floor, from the start of the run (issue #414; owner decisions of 2026-11-28).

## Where it is

- **Always there.** The Cartographer waits on one seeded floor from 1 to 9 ([CARTOGRAPHER](../presences/CARTOGRAPHER.md)). That floor holds the secret room in the same run, whether or not the player ever meets the Cartographer.
- **Anywhere free.** It takes one empty cell of the floor's grid that no room uses, chosen by the run's seed with no pattern: next to any room, or out in the rock. A floor of a different seed puts it elsewhere.
- **Sealed.** Its walls, floor and ceiling are the floor's own ordinary blocks. Beyond them is the rock between cells. No door, corridor or passage leads to it: the player reaches it by digging.
- **Inside.** An eleven by five room, six blocks high, with a stone frame standing across its middle: four blocks wide, five high, open in its middle (two by three). The opening holds a slow, pale light: it is the portal of the room. Walking into it opens the dimension ([DIMENSION](DIMENSION.md)), and coming back from it puts the player two blocks before the frame.

## How the player finds it

- **The thread and the shell.** With a thread in hand (Resentment's thread or Paralysis' thread) the Cartographer asks for it: *Give {item} to The Cartographer? A thread holds a way that no map has drawn yet.* With a shell (Panic's cracked husk, Avoidance's shell, Alarm's cracked shell, Dread's hard ring or Avoidance's open shell) it asks the same way: *A shell keeps what is hidden inside it.* It asks for whichever the player carries first, then for the other: *The thread is mine now. Bring me a shell, and I will show you what this floor hides.*
- **Consumed.** Each piece given leaves the hand for good, as with the Mender (owner, 2026-11-28). Keep takes nothing; the Cartographer asks again after the player steps away.
- **The reveal.** With both pieces given, the Cartographer says where the room lies from its own room (*There is a room on this floor that no door opens. It lies north of here.* and *It is on your map now. Dig, and you will reach it.*), and the room's cell shows on the minimap, framed by four brass corners, and on the star map with the Cartographer's mark, joined to no other room. The room was there before; the reveal only marks it.
- The Cartographer still asks for the pieces after a first exchange about ore or a mark, and its other requests are unchanged.

## The seed rule

Every floor is the same block for block as before the room existed, except inside the room's own cell. The room is decided by its own fork and carved after everything else on its floor, so no other decision moves. The generation version was not raised (owner decision). A comparison of 23 seeds (twenty fixed seeds and the seeds of the sandbox scenarios) found every block and element outside the room's cell identical.

## Not built yet

- **Its look.** The room uses the floor's ordinary wall, floor and trim. Its own palette, decoration and ambience wait for the owner's choice ([not-built](../../not-built/levels/secret-rooms/README.md)).

Code: `src/world/secret-room.ts` (the cell, the carving, the pieces), `src/world/floor.ts` (`carveFloor`, step 5), `src/game/game.ts` (`secretPieceInHand`, `acceptSecretPiece`), `src/game/hud.ts` (the minimap mark), `src/game/star-map.ts` (the star). Tests: `tests/secret-room.test.ts`.
