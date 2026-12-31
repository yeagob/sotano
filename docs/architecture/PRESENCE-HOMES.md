# The homes of the Presences in the world

Up: [Architecture](README.md) · Meaning and rules of each home: [the Presences' design](../design/built/presences/README.md)

Generation 66 ([#1283](https://github.com/yeagob/sotano/issues/1283)). **Proposed, pending the owner's review.** Each of the ten Presences has one dressed place outside the Roots.

## Data

`src/world/presence-homes.ts` is pure: it takes the finished landmark plans, the tree's axis and the height formula, and returns the homes. `HomeSite` (`homeSites(terrain)`) is the gameplay view: absolute cells, the arrival, the standing points with what each looks at, the area to roam in, the Gardener's planting cell and the Boundary's door cells. `PresenceHome` also holds the voxels and the decoration anchors.

| Home | Place | Dressing |
|---|---|---|
| Gardener | Tree, rings story | An oval of grass and moss with four beds: bare soil, sprouts, a bush and a small tree |
| Mender | Port, the south potter's house | Three crates of seamed vases and pieces of a tower, a wheel with a bowl that is mostly seam |
| Child | Port, the central pier | Three towers of blocks on one edge: one standing, one about to fall, one fallen |
| Elder | Mountain, the gallery of chest `mountain:2:4` | A bookcase and one seat with an open book, on the highest corner |
| Cartographer | Mountain, the chamber inside the entrance | A chart table, a wall chart with one framed blank, two sighting stones |
| Listener | Ice, a free western chamber | Two seats that face each other, a copper whorl on the wall between them |
| Echo | Ice, a free north-eastern chamber | One bell three times: copper, pale stone, ice |
| Boundary | Desert, a room carved off the hall behind the breakable gate | A carved door between two cup lamps, and on the back wall the outline of a door that was never cut, between two more |
| Trickster | Desert, the passages next to chest `desert:gallery-1` | Three painted doors on solid walls and a real door frame on an open passage, chosen so that one spot shows as many of the four as it can. The real way never opens on the chest's chamber |
| Wanderer | The road, 720 to 1 040 blocks from the tree | A strip of road, a fire with a pot that cooks, a bundle, a seat and a post with ten marks |

The Wanderer's way is `fork('presence', 'home', 'way')`, one of the four landmarks. The camp takes the flattest dry stretch of that way. The ice homes take the nearest chamber that has a closed wall and no chest, altar, station or entrance. If a seed had none, that home would be missing and the run would go on.

## Generation

- `HOMES_GENERATION` = 66. `outerLandmarkFactoryForRun` leaves the plans of an older generation untouched. `TreeLayout.nursery` does the same for the tree, and the run save keeps it.
- No existing stream is drawn from. Chests, rewards, stations and entrances keep their cells.
- A run saved with an older generation is rebuilt in the current world, with its ten homes ([RUN-SAVE §9.4](../design/not-built/progression/RUN-SAVE.md)). At a later generation, `extra.homeMeetings` is kept: who was met, what was given, the castles entered and the places revealed. The place is rebuilt: the camp's kitchen is whole again, and the Boundary's door is opened again if it had opened.
- The castle homes wrap their plan's `Structure.at`, so chunks, edits and distant meshes read one formula. The camp is a `Structure` of its own (`wanderer-camp`). It takes the most level spot beside its road that touches no landmark; if the best one does, it takes the next (#1415). The nursery is written when the rings story grows.
- Player edits are ordinary terrain exceptions and win over the dressing, on Continue too.

## The Boundary's door

Its nine cells are closed wood in the formula. Opening it is an ordinary logged edit of those cells to air, so the terrain log keeps it. The room behind has no chest and no route, and the hall in front keeps its width. A player can also dig through the door.

## The camp's kitchen

The fire's cell is `MAT.kitchen`, and `PresenceHome.station` (`wanderer:kitchen`) names it. `Game.registerOuterStations` gives it the same record as the kitchens of the landmarks, under its exterior coordinate key, so its cooks are in `things.kitchens`; a save without it reads as a whole kitchen. No kitchen model is added: `home-fittings.ts` draws the fire and the pot in that cell. It cannot be broken, and the worm leaves its cell and support. `Game.looksAtHomeFire` keeps the Wanderer quiet while the player looks at the fire, and a being in front of a kitchen stops the cooking ray. The outer maps show no kitchens, so this one is not marked either.

## Decoration

`src/render/home-fittings.ts` draws the small pieces: one instanced batch for a home within 72 blocks, released beyond 92. The flames, and the eye over the Boundary's door, are a second batch. `lightsInto` offers the lit flames to the dynamic lights ([LIGHTING.md](../art/LIGHTING.md) §5). There is no collision. A piece hides when the block that holds it is gone, checked every 0.4 seconds, and the door's leaves follow its cells. The largest home, the Mender's, has 61 boxes (732 triangles).

## Checks

`tests/presence-homes.test.ts`; captures with `node scripts/presence-homes-captures.mjs [id …]`, kept in `docs/design/built/presences/homes/`.
