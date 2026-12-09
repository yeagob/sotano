# Outer Void landmarks and their creatures

Up: [Outer Void](OUTER-VOID.md) · Technical contract: [Outer landmark code](../../../architecture/OUTER-LANDMARKS.md)

**Generation 52:** The four landmark plans and both encounters are selected together for new runs. Original generation-50/51 layouts, loot pools, worm behaviour and Koala gift stay intact on Continue, import and old versioned seed links.

| Change | Player experience and acceptance |
|---|---|
| [#661 — Desert castle and worm](https://github.com/yeagob/sotano/issues/661) | Explore a walled diamond castle in the southern sands; breach the portcullis with the worm or by mining. Find locked treasure in and around its towers. The worm's moving mouth cuts, sounds and sheds fragments; falling sand settles as real voxels and can bury the player, but neither deletes the authored treasure nor removes its support directly. |
| [#662 — Ice temple](https://github.com/yeagob/sotano/issues/662) | A northern, doorless labyrinth connected by walkable corridors. The detours lead to chests with visible keyholes and a fixed altar for Thought Stopping. It freezes the projection hit by an intention for two seconds and is not an aura. This is the only source in v52; the Koala still gives Guarding the Centre. No key is spent through a wall. |
| [#663 — Mountain temple](https://github.com/yeagob/sotano/issues/663) | The existing summit remains the route up. The rebuilt temple opens to the sky; chambers, connecting paths and locked chests reward exploration. The summit altar is the only v52 source of Self-Efficacy. |
| [#665 — Coast, port and sea creature](https://github.com/yeagob/sotano/issues/665) | The port is a village reached from the coast, not a row of separate props. Houses shelter locked chests. The sea creature is an underwater threat of the port habitat, not an enemy in houses, shallow water, or legacy seas. Freediving is a unique practice at the end of the flood cave beside the boardwalk. The Wave Gate and underwater lanterns mark the way, without putting the practice inside a chest. The first dive fits normal breath; learning it refills the new 32-second supply to leave. |
| [#666 — Ice guardians](https://github.com/yeagob/sotano/issues/666) | Seven to twenty-one seeded giants actively defend both approaches outside the ice temple. Draw a guard aside or damage its physical supports to get past. A floor warning locks before an ice-eye sweep; move off its line, or use cover. Their body damage persists on Continue, and the maze interior remains separate from the fight. |

Every chest uses the existing 1–3-key costs, keyhole count, discount interactions and loot presentation. Opening takes place when the player approaches the chest in sight; it cannot happen through a wall. A chest that dispensed its contents will not replenish upon reload, leaving the area, or returning to it. Opening chests and world generation do not change the player's global achievement or photo record. Discovering any of the three named landmark practices from its original pickup earns its dedicated achievement.

Before the new world mode ships: test every route in the real game, open chests at different prices, leave/return and Continue with one opened and one unopened, and verify legacy worlds still look and play as before. Each feature keeps its own changelog entry in the final activation PR.
