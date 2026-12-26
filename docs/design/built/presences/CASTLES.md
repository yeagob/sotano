[Presences](README.md)

# The Presences at home in the castles

Built ([#1283](https://github.com/yeagob/sotano/issues/1283)). The owner asked for the ten Presences to live in the four outer castles as well. **Proposed, pending the owner's review:** who lives where, and every rule below. Table: `src/content/presences/castle-homes.ts`. Life: `src/game/castle-residents.ts`.

This is in addition to their places in the dungeon, the vaults and the far forest. Those meetings, their seeds and their exchanges do not change.

## Who lives where

| Castle | Resident | Home | Why there | It says |
|---|---|---|---|---|
| Water: the [port](../levels/OUTER-LANDMARKS.md) | The Gardener | The south nursery house | Care and patience, among the young plants | Both its closing lines |
| | The Mender | The south potter's house | What breaks is repaired where clay is worked | Nothing |
| | The Child | The central pier | Room to play, with the village around | "Look, a tower! …" |
| Mountain: the summit temple | The Elder | An inner gallery below the altar | What was taught holds, close to Faith | Nothing |
| | The Cartographer | The chamber inside the entrance | You ask where you stand before you climb the maze | Its two lines about the map |
| Snow: the ice temple | The Listener | A western corridor | Silence, in the castle of Thought Stopping | Its two lines about being heard |
| | The Echo | A north-eastern corridor | The ice gives a voice back late | "A faint copy of you waits here." |
| | The Boundary | A southern corridor | A limit made of stone in a castle that has no doors | Nothing |
| Desert: the diamond castle | The Trickster | The northern middle gallery | Shortcuts, in a maze full of locked chests | "Go on. The long way …" |
| | The Wanderer | The heart of the maze, by the Journey | Wisdom on the way | Nothing |

![Port](castles/port.webp)
![Mountain](castles/mountain.webp)
![Snow](castles/ice.webp)
![Desert](castles/desert.webp)

The pictures are from the game at seed `4EAAAZGP`, with the redesigned models of the ten #1283 branches.

## What a resident does

- **It is a neighbour, not a second shop.** No trade, gift, lap, reading or Sanctuary, and no codex, bestiary, achievement or Covenant progress.
- **It greets once.** Within 2.2 blocks and in sight, it says its line from the table, once per session. The lines already existed. The Elder, the Mender, the Wanderer and the Boundary have no line that makes sense without their exchange, so they only turn to look.
- **It strolls.** It walks to a spot of its own area, rests 3 to 8 seconds looking around, and walks again, at 0.5 to 1.5 blocks a second. Its area is dry, supported floor with three free blocks above, within 6 to 12 blocks of its home. It keeps out of doorways, of passages three blocks wide or less and the cell next to them, and off the cells around chests, altars and stations. Two residents never share a cell.
- **It gives way.** With the player within 3.6 blocks it stops and looks for up to 7 seconds, then goes on. It never steps closer than 1.2 blocks. Its body is solid, as every Presence's is.
- **It is immortal and neutral.** No harm reaches it, and the Boundary never wakes here. Intentions show the usual reactions: after the first meeting, a negative one within two blocks silences it with its existing line (the Boundary has none), and a positive one within eight lifts the silence.
- **The Trickster is always visible here**, since it sells nothing.

## Coming and going

A resident appears when the player is within 64 blocks of its home and goes beyond 84, so at most three are alive. Nothing is saved: on Continue the table and the run's seed place them again. Each draws its stroll from its own fork (`fork('presence', 'castle', id)`), so no other draw of the run moves. If its floor is dug away it leaves, and it is back on the next visit.
