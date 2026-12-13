# The ascent: from the Roots into the Tree

Up: [the Roots](README.md) · Status: built (issue #900). The staircase unlock itself (the first overcome of the Shadow, issue #450) and the rest of the endgame are in [not-built/levels/ENDING-AND-RETURN](../../../not-built/levels/ENDING-AND-RETURN.md).

Once the Shadow has been overcome, every later run opens a way up from the Roots to the giant tree. It is short, it stays under the tree, and it ends in the tree's own heart: you walk part of the ring of rooms, step through a wall into the hollow at the centre of the ring, climb a spiral two turns round a column of living wood, and come out on the floor of the roots hall, at the tree's centre.

## 1. The route, as the player walks it

1. **Round the ring, less than once.** The Roots are a ring of eleven rooms round an empty heart, and the giant tree stands right above that heart. The way up opens from the ring room beside the heart that is fewest rooms from the start room. With the Roots' plan as it is, that is `roots-mend`, the open room three rooms from the start going east (start, `roots-step`, `roots-dig`, `roots-mend`); `roots-crates`, the same distance going west, is the tie it beats. In both layouts of the Roots the way to it is the ring's own way.
2. **Through the wall.** A door-shaped gap opens in the room's west wall (the side that faces the heart; the room has no door there). Behind it a tunnel two wide and three high runs four blocks to the well.
3. **The spiral.** The well is the empty cell's middle, a square of five by five right under the tree's centre: a stair two wide that turns round a one-block column of living wood, one block up per step, eight steps a turn. From the floor of the Roots to the grass is sixteen blocks, two whole turns, so you leave the spiral on the side you entered it.
4. **Into the tree.** The last step is the grass of the roots hall's floor. You come out at the centre of the hall, inside the trunk, with the hall's four doors and the first stair of the trunk round you. You never walk under the open sky on the way.

From the spawn to the hall's centre the shortest walk is about 60 moves; it goes a quarter of a turn round the tree's axis on the floor of the Roots and strays at most about 23 blocks from that axis, then climbs nearly two turns round it (the corner well of the first staircase asked for about 400 moves, strayed about 140 blocks to the world's corner and walked about 150 cells under the open sky).

## 2. What changes in the tree

The roots hall keeps a small mound of grass at its centre. When the ascent is carved, the well's mouth takes its place: the hall's floor stays flat and open over a disc of four and a half blocks round the centre, and the hole of the well is open in it, ringed by the hall's grass. A fall into it drops at most one turn of the spiral (eight blocks) onto a step, and there is no fall damage. The rest of the hall (its spoke roots, its columns, its doors, its stair, its alembic) is as before. A run without the unlock keeps its mound.

## 3. Rules

- **The heart, not the margin.** The well stands in the plan's empty cell under the tree's centre and touches no room, no room's shell (the two blocks of wall round every room) but the landing room's gap, and nothing below the floor of the Roots.
- **A room that never seals.** The gap opens only into a room that can never close behind the player (no projections, no boss, no challenge, no vault) and only on a side that has no door, where the rooms' rule keeps three walkable tiles in front of every door position.
- **No randomness.** The plan decides the route. Whether it exists is the run's unlock, read at the start; no draw of the seed moves.
- **Saved runs keep their world.** A run saved before this change resumes with the staircase it was carved with: the well in the world's north-west corner, its landing tunnel round the margin and its covered walkway on the grass to the tree's east door. Every run started since carves the heart well. The run's save keeps which one it carved.
- **The Surface Draught does not move.** It still lands on the grass at the world's north-west corner, the top of the first staircase, in every run.

Code: `src/world/staircase.ts` (the well, its tunnel, which ascent a run carves), `src/world/heart-well.ts` (the open mouth the tree keeps), `src/world/tree.ts` (the hall), `src/game/game.ts` (carved at the run's start with the unlock), `src/save/run-snapshot.ts` (the run's saved ascent). Tests: `tests/heart-ascent.test.ts`.
