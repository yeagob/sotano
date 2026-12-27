[Presences](README.md)

# The Cartographer

Built. A dweller of knowing where you stand: it waits in one quiet room of one seeded floor per run, from floor 1 down. Give it a part of the mind, of any source, and it charts the whole floor: every room is on the minimap and the star map, linked as the rooms you walked are. It stays if it still has a secret to reveal. Until then it asks a question on a card: the map of the floor, or Not now. It also keeps the pieces of a secret room (one silk and one shell). Code: `src/content/presences/cartographer.ts` (its identity), `src/content/presences/index.ts` (the floor, the placement, its key `mind`, its one choice), `src/game/game.ts` (`acceptCartographerMind`, the choice, the secret pieces), `src/game/hud.ts` (`setCharted`, the minimap), `src/game/star-map.ts` (`floorStarMap`). The floor, the wording of its card and the leaving rule are proposed, pending owner ruling (see [the not-built part](../../not-built/presences/CARTOGRAPHER.md)).

- **Pattern:** knowing where you stand.
- **Home outside the Roots (proposed):** [its history and its house](HOMES.md#the-cartographer).
- **Health:** one point, which nothing removes (as every presence).
- **Kind:** a dweller that leaves once its requests are resolved (owner, #640). On a floor with no secret, it leaves on the chart. On a floor with a secret, it leaves once both the chart and the secret's room are done.

## Where it is

- **One floor per run, from floor 1.** `dwellerFloorOf(run, 'cartographer')` draws the floor from the run's root (`fork('presence', 'cartographer')`). Never the tutorial floor.
- **The room.** A quiet normal room of that floor with no projections, not the start room, not a room that holds another presence.

## What the player meets

- **The mind part (owner, 2026-12-01).** Within about two blocks, with a part of kind mind carried (any source: `PARTS` of kind `mind`), its card asks *Give {item} to The Cartographer? With a part of the mind, it charts the whole floor.* Give takes that part and charts the floor: *The whole floor is charted. Its rooms are on your map now.* It leaves after charting only when it has no secret left to reveal. You can finish its secret after it charts the floor. Keep takes nothing; the Cartographer then opens its question card.
- **The question.** Its one choice card asks *Do you want the map of this floor?* with **The map of this floor** and **Not now**. The map takes a mind part from the hand; with none, the Cartographer says it needs one (*Bring me a part of the mind, and I will chart the whole floor.*). Not now takes nothing, and the card asks again only after the player steps away and returns.
- **The secret (issue #414).** With a silk or a shell in hand that it still lacks, it asks for that piece first, and even after a first exchange. The silk is the Lectern's silk (a mind part, so the secret asks for it before the chart does); the shells are six parts whose description says shell: Avoidance's shell, Avoidance's open shell, Alarm's cracked shell, Panic's cracked husk, Dread's hard ring and Perfectionism's plate (owner rulings, 2026-11-30 and 2026-12-02). Both can be found on whichever floor it waits on: the Lectern and Panic walk every floor (the list, the floor rule and the replaced sources are in [SECRET-ROOM](../levels/SECRET-ROOM.md)). Only the named pieces are consumed, one of each kind, and both can be offered together. After a partial delivery the Cartographer tells you what remains and lets you go. When you return without the other piece, it offers the usual map or Not now, unless it has already charted the floor. Keep and unavailable offerings close without taking anything, and you can return later. The accepted pieces and hand are kept together in the next calm autosave after the reply. With both, it says where the secret room lies, and the room shows on the map ([SECRET-ROOM](../levels/SECRET-ROOM.md)) with the brass corners of the Cartographer's mark.
- **A place outside (proposed, #1283).** With the chart of the floor it also reveals one place to go in the outer world, at no extra price. The arrow shows once the player is outside. The rule is in [Guides](HOMES.md#guides-a-way-to-somewhere-else).

## The map

The charted rooms are known on the minimap and on the star map as if they had been walked: their cells and the links between them show, and a room not yet entered is drawn as unvisited. The chart is per run and resets with the run ([STAR-MAP](../levels/giant-tree/STAR-MAP.md)).

## Owed (not checked in a browser)

- The gamepad and touch paths of the mind card and the choice card.
- The leaving of the Cartographer on the chart: its particles and sound are owed (owner: a separate pass with Opus 5.5 for every presence that leaves).

## Look

Second version (#1283), approved by the owner on 27 December 2026. The Cartographer has a compass for a head and holds a map open in both hands. The compass is a wide brass ring with a small pointer at north, a pale dial, four dark cardinal marks and a needle, blue to the north and copper to the south. The map shows a coast, a lone island, a mark, a route of dashes and one blank square where the route ends: every map leaves one blank. It wears a plain dark coat over a surveyor's tripod, with a map case on its back.

At rest the needle points at you, below the dial, then swings up and to the right, overshoots and settles, while the head turns that way and the map comes up a little. That direction is a gesture, not the bearing of a real place; the arrow of the guide shows that. A positive intention sends the needle once round the dial and lifts the map. After a negative one the map rolls shut, the head bows and looks away, and the needle turns aside; it stays so while silent. At home two legs of the tripod step as it walks. When it leaves, the map rolls up, the tripod closes and the needle spins.
