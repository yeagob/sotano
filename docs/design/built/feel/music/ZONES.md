# Music zones

Up: [music](README.md)

Every place of the game is a music zone, and every zone names three pools (exploring, fight, boss) and its chances. The table is `MUSIC_ZONES` in `src/content/music/zones.ts`: changing what plays somewhere is an edit of that table, with no code change. The ids are the code's.

## Pools

A pool is every segment of some songs, optionally only of some energies (1 quiet, 2 moving, 3 full; the script tags each segment by its mean level).

| Pool | Songs | Energy |
|---|---|---|
| `dawn` | Weightless Dawn and Between the Roots | all |
| `dawnSoft` | Weightless Dawn | 1, 2 |
| `beforeDawn` | The Quiet Before Dawn and What Faces You | all |
| `deep` | The Quiet Before Dawn and Weightless Dawn | 1, 2 |
| `weight` | The Weight of Silence | all |
| `bossFight` | The Weight of Silence and The Weight of the Threshold | all |

Ordinary fights use `beforeDawn` (80 %); boss fights choose from `bossFight` (95 %, first guaranteed). The worm desert combat override, guardian-floor ambience and the legacy exterior cue (including port dives) keep `weight` exclusively.

## Zones

| Zone id | Where | Exploring pool |
|---|---|---|
| `landing` | The main menu, before the first run's music | `dawnSoft` |
| `sanctuary` | Where the music comes back from after a sitting | `dawnSoft` |
| `roots` | Floor 0, the Roots, and its teaching rooms | `dawn` |
| `circle1` to `circle4` | The Tree-of-Life floors 1 to 4 | `dawn` |
| `circle5` to `circle8` | Floor 5 (the last Tree-of-Life floor) and the random circles 6 to 8 | `deep` |
| `circle9` | The frozen ninth circle (long silences 60 %, arrives quiet 50 %) | `dawnSoft` |
| `silence` | The chamber of silence under the ninth circle: no music | (silent) |
| `lava-below` | The rock between floors from floor 5 down, outside every room | `deep` |
| `toll` | A boss room whose boss is overcome: the way down and its toll | `dawnSoft` |
| `room.water`, `room.lava`, `room.fire` | A room whose template holds at least 8 cells of that element | `dawnSoft`, `deep`, `deep` |
| `surface` | The grass around the tree, inside the Outer Void's ring | `dawn` |
| `void` | The Outer Void's plain ground | `dawn` |
| `lakes` | Standing in the plain Void's water | `dawnSoft` |
| `lava-trap` | The lava under the Void, ten blocks under its ground | `deep` |
| `sea`, `desert`, `mountains`, `ice` | The four biomes past 1 150 blocks (`BIOME` in `src/world/biomes.ts`) | `dawn`, `deep`, `dawn`, `dawnSoft` |
| `village`, `temple` | Within 6 blocks of the stilt village or the temple | `dawnSoft` |
| `worm-desert` | The worm's deep desert | `deep` |
| `tree.roots`, `tree.rings`, `tree.galleries`, `tree.hollows`, `tree.branches` | The giant tree's trunk stories (with their bark) and its branches | `dawn` |
| `tree.canopy`, `tree.leaves`, `tree.stars` | The canopy, the Leaves, the star pads where the wind blows | `dawnSoft` |
| `sky.deck` | The sky's deck | `dawn` |
| `sky.panda`, `sky.koala`, `sky.elephant`, `sky.lion`, `sky.horse` | The five guardians' floors | `weight` |
| `sky.totality` | Totality | `dawnSoft` |

## How the game knows the zone

Four times a second `Game.tickMusic` fills a `PlaceQuery` (realm, sky floor and its guardian, depth band, the chamber of silence, the room and whether its boss is overcome, the Void's biome, structure, worm desert, lava trap and water, the tree story, the Leaves) and `musicZoneOf` (`src/content/music/place.ts`) answers in this order: the sky; the chamber of silence; underground, an element room, the toll, the rock between floors, else the floor; above ground, the Outer Void (worm desert, lava trap, village or temple, lakes, biome); the Leaves; the tree's story when the body is more than three blocks over the grass; else the surface.

## Outer encounter cue

The regular boss theme, The Weight of Silence, is guaranteed while actively fighting the hostile desert worm or Ice Giant wardens, or diving in the port. A real submerged head at a seawater port column takes 0.30 seconds to engage; resurfacing takes 0.85 seconds to clear the cue, and leaving the port clears the dive claim immediately. An additional 0.40-second cancellable audio hold bridges rapid reacquisition, and a new boss source waits for any released boss fade to finish. Dock wading, idle wardens, a distant or retreating worm, and taming/riding do not start a fight. These mutually exclusive encounters share the existing cue and mix, not a second track; they do not consume the first dungeon boss’s guaranteed opening. The Sanctuary and the ending retain priority. Entering a different realm or ending a run releases the exterior claim without stopping an active dungeon boss cue.
