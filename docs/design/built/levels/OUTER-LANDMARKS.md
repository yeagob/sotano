# Outer Void landmarks and their creatures

Up: [Outer Void](OUTER-VOID.md) · Technical contract: [Outer landmark code](../../../architecture/OUTER-LANDMARKS.md)

**Status:** Five separately reviewed features. This scaffold registers authored structures and chests; it does not activate the new map in any released or currently supported generation.

| Change | Player experience and acceptance |
|---|---|
| [#661 — Desert castle and worm](https://github.com/yeagob/sotano/issues/661) | Explore a diamond-marked castle in the southern sands, with locked treasure in and around it. The worm can disturb sand and reshape the desert, not delete the authored treasure or undermine its support directly. |
| [#662 — Ice temple](https://github.com/yeagob/sotano/issues/662) | A northern, doorless labyrinth connected by walkable corridors. The detours lead to chests with visible keyholes; no key is spent through a wall. |
| [#663 — Mountain temple](https://github.com/yeagob/sotano/issues/663) | The existing summit remains the route up. The rebuilt temple opens to the sky; chambers, connecting paths and locked chests reward exploration. |
| [#665 — Coast, port and sea creature](https://github.com/yeagob/sotano/issues/665) | The port is a village reached from the coast, not a row of separate props. Houses shelter locked chests. The sea creature is an underwater threat of the port habitat, not an enemy in houses, shallow water, or legacy seas. |
| [#666 — Ice guardians](https://github.com/yeagob/sotano/issues/666) | Outside the ice temple, giant voxel guards lose mobility as their physical supports are removed. A missing support is not silently repaired on Continue, and passive shelter inside the maze stays distinct from the guard encounter. |

Every chest uses the existing 1–3-key costs, keyhole count, discount interactions and loot presentation. Opening takes place when the player approaches the chest in sight; it cannot happen through a wall. A chest that dispensed its contents will not replenish upon reload, leaving the area, or returning to it. The generator and chests are not part of the player's global achievement or photo record.

Before the new world mode ships: test every route in the real game, open chests at different prices, leave/return and Continue with one opened and one unopened, and verify legacy worlds still look and play as before. Each feature keeps its own changelog entry in the final activation PR.
