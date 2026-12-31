# The character of each floor

Up: [not-built levels](README.md) · Status: direction for floors 1 to 9 (issue #1383). The common pieces are built ([AMBIENCES](../../built/levels/rooms/AMBIENCES.md)) and so are the rooms of each floor ([F1 to F9](../../built/levels/floors/README.md)). This page keeps the direction and the brief they were made from. Floor 0 is the model and is not touched.

Owner request (30 Dec 2026): every floor should have the charisma of floor 0, with texture combinations that make zones and moods, original and varied rooms above all at the bottom, heights, liquids, ice and their mixes, platforming, places that may hold a reward, and a story per floor. The plans stay: the Tree of Life on 1 to 5, random plans on 6 to 9.

## What was wrong (measured on 8 seeds, generation 68)

- One wall, one floor and one trim material for the whole floor. Floors 5 to 8 used two materials between them, both purple.
- The same generic rooms from floor 1 to 9 (`pier`, `ramparts`, `broken-bridge`, `dikes`, `trapdoors`, `trials`).
- Repeats inside a floor: 13 different layouts in 21 fighting rooms on floor 1, 19 in 29 on floor 8, 21 in 35 on floor 9.
- Ice only on floor 9, and never beside lava.
- Far ends that look like an altar and hold nothing (`long-gallery`, `stepped-well`, `chasm`).

## Rules for every floor

1. **One sentence of story, told by the place.** No text is needed to understand it. No figures from Dante, no punishment, no gore.
2. **Three ambiences**, each with its own colour, found as joined zones. Two neighbouring floors never share a wall colour in all three.
3. **Enough rooms of its own to fill a run without a repeat**, more the deeper it goes (owner, 31 Dec 2026): 34, 34, 38, 40, 50, 58, 70, 82 and 94 on floors 1 to 9, 500 in all. At least eight are impossible to mistake for another floor. Then the floor lists in `keeps` the few generic rooms it still wants.
4. **Every room has a verb and a height.** At least half use three levels or more (pit, floor, ledge).
5. **One mix per floor** that no other floor has as its main idea (table below).
6. **A nook in one room of three.** It is always visible from the door or from the way in, always marked by one pale stone, and it is empty four times out of ten.
7. **Half the fighting rooms need building**, as before, but there is always a way to the boss that breaks no block (owner, 31 Dec 2026): [the rule](../../built/levels/rooms/README.md#a-peaceful-way-to-the-boss).
8. **The roots reach down and fade.** The tree's roots enter from above, and each floor shows fewer than the one before (table below). None from floor 6. A floor's rooms never add roots of their own beyond its share (owner, 31 Dec 2026).
9. **Better rooms before more rooms.** Each room has one clear idea, at least two ways to cross it, something to see from the door, and a reason to climb or go down. A room that is only a box with obstacles is not done.
10. **Within the budget** of [AMBIENCES](../../built/levels/rooms/AMBIENCES.md#budget).

## The roots, floor by floor

Measured on 8 seeds, per room. `tests/floor-character.test.ts` checks that both rows fall at every floor.

| Floor | 1 | 2 | 3 | 4 | 5 | 6 to 9 |
|---|---|---|---|---|---|---|
| Visible blocks of great root | 94 | 60 | 34 | 12 | 3 | 0 |
| Thin hanging roots | 4.0 | 2.0 | 0.8 | 0.5 | 0.2 | 0 |

## The descent

| Floor | Place | Story in one sentence | Main mix |
|---|---|---|---|
| 1 Limbo | The cellar under the house | What the home keeps downstairs and nobody has opened for years | roots and shelves |
| 2 The winds | The broken tower | Every thought that would not settle knocked a wall down | open drops and rafters |
| 3 The rain | The flooded cloister | Someone cried here for so long that the house learned to live with the water | water at three levels |
| 4 The weights | The counting house | Everything carried is measured, stacked and never put down | great blocks and scales |
| 5 The marsh | The sunken garden | A garden left alone went under, and it is still alive | mud, water and first embers |
| 6 The walls | The burning city | A city built only to keep others out, with nobody left inside | streets, gates and fire |
| 7 The rivers | Where two rivers meet | Anger and grief run side by side, and where they touch they turn to stone you can walk on | water against lava |
| 8 The ditches | The ten steps down | Each step hides behind a mask, and the cold from below is already rising | deep steps and first ice |
| 9 The ice | The frozen lake | Nothing moves, yet something warm is still burning under the ice | ice over lava |

## Floor by floor

### 1. The cellar under the house
Ambiences: `cellar` (brown brick, earth ceiling), `larder` (ochre earth), `waiting-hall` (pale stone, moss).
Rooms: a larder with shelves you climb; a coal chute from the ceiling into a pit; a waiting hall with rows of benches; a wine cellar with niches; a root that broke the wall and works as a bridge; a stair that leads to a bricked-up door; a well with a dry ledge halfway down.
Nooks: top shelf, behind the coal, the end of the blocked stair.
Roots: Everywhere: they broke the walls, cross the rooms and can be walked on.

### 2. The broken tower
Ambiences: `broken-tower` (olive rubble), `bell-gallery` (grey stone, chains), `dust-loft` (wooden floor).
Rooms: a bell chamber crossed on beams; a tower with its side fallen, climbed by the broken stair; two galleries joined by a gap; a loft whose floor is half gone; a ledge walk round an open drop; a buttress to climb and jump from.
Nooks: over the beams, the last step of a stair that ends in the air.
Roots: In most rooms, through the broken walls, as one more way across.

### 3. The flooded cloister
Ambiences: `cloister` (dark teal brick, moss), `cistern` (grey-green blocks), `bathhouse` (pale stone).
Rooms: a cloister whose garth is a three-deep pool; cascading baths, one level per step; a cistern with a dry chamber below the water line; a sluice you open to fill the lower half; stepping columns that go under; a washhouse with raised channels.
Nooks: the bottom of the deep pool, inside the dry chamber.
Roots: Drinking from the water: they come through the ceiling and end in the pools.

### 4. The counting house
Ambiences: `treasury` (grey-green blocks with golden posts), `quarry` (grey stone), `scales` (violet slate on pale stone).
Rooms: a vault with towers of blocks six high; a balance, two platforms at different heights over a pit; a quarry cut in steps three deep; a corridor under a hanging mass; a strongroom you enter from the top; an archive of columns.
Nooks: the high pan of the balance, the bottom of the quarry.
Roots: In half the rooms, thin, between the great blocks.

### 5. The sunken garden
Ambiences: `bog` (olive rubble and moss), `sunken-garden` (teal brick, pale posts), `ember-bank` (purple brick, dark floor).
Rooms: terraced beds that go down into black water; an arbour on pillars over the bog; islets with a drowned fountain; a dry canal between two levels; a greenhouse with embers under the floor; a last root tip that hangs over the water.
Nooks: the fountain, under the arbour. The central temple stays as it is.
Roots: The last tips, in one room of four. It is the goodbye to the tree.

### 6. The burning city
Ambiences: `rampart` (purple brick, obsidian), `burnt-street` (grey stone, charred posts), `foundry` (dark stone, amber glass).
Rooms: a street with house fronts and one open door; a gatehouse with a walk above; a square with a burning well; a rampart walk over a fire ditch; a foundry with casting channels of lava; a back alley over the roofs; a barracks of cells.
Nooks: the roof, the house with the open door.
Roots: None.

### 7. Where two rivers meet
Ambiences: `scorched-bank` (dark stone, amber), `steam-baths` (teal brick), `glass-wood` (green glass).
Rooms: `two-waters` (built as the sample); a double canal on two levels, water above and lava below; a delta of islets; a glass wood with trunks to climb; a dam you break to cool a crossing; a ferry landing over a wide river; a bath with one hot half.
Nooks: islets on the lava side that water makes reachable.
Roots: None.

### 8. The ten steps down
Ambiences: `dry-ditch` (ochre canyon), `masks` (pale stone and obsidian), `frostline` (grey stone, first ice).
Rooms: `sinking-steps` (built as the sample); three ditches at three depths; a gallery of blind doorways, one of them true; a bridge above a bridge; a frozen fall between two levels; a hall whose floor drops from ledge to ledge; an ice slide that ends at a lava lip.
Nooks: the bottom of the ditch, behind the true doorway.
Roots: None.

### 9. The frozen lake
Ambiences: `frozen-lake` (grey-green blocks and ice), `blue-heart` (dark stone, ice columns), `buried-ember` (purple brick, amber set in the floor).
Rooms: `ember-under-ice` (built as the sample); a frozen fall you climb; a lake with one thin line of lava under the ice; an ice nave with columns; a cracked floor over deep water; a drowned stair held in ice; a warm hollow with nobody in it.
Nooks: the warm hollow, the top of the frozen fall. The Shadow's room stays as it is.
Roots: None.

## How to build a floor

One lane per floor edits only `src/content/floors/f<N>.ts` and adds `docs/design/built/levels/floors/F<N>.md` and its own changelog fragment. Generation 69 is shared: no lane raises it, and no lane records seed pins again. The integration lane does that once, at the end.
