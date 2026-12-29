# Loose cubes

An ordinary broken block does not vanish or drop an item: it becomes a loose cube, a physical piece of the same material, which falls, bounces, can be carried and then disappears.

Part of [blocks](README.md).

## What the player sees and feels

- An ordinary broken block turns into a cube a little smaller than a block, with the same look. It falls, bounces and rolls; there is no floating item to collect. Crates are the exception: they splinter entirely, leaving only their possible reward, never a loose crate.
- A cube pressed against a wall hops up over the obstacle, a few times at most, then gives up and stays.
- A cube that lands right beside another cube, on the edge of one, or packed tight among others in a small space comes to rest and stays still. It never keeps turning in place, and when it settles it keeps the way it was facing.
- A cube lives about ninety seconds. For the last eight seconds it shrinks smoothly to nothing.
- There is a cap on the cubes in the world: about two thousand on a keyboard and a thousand on touch. When the cap is reached, a new cube takes the slot that comes next in the ring, which is usually the oldest; bombs are not taken.
- A negative intention that hits a loose cube shatters it. A bomb is an exception: an intention only pushes it. [Rapport](../practices/emotion/RAPPORT.md) also charges ordinary cubes with negative hits instead of shattering them.
- A positive intention never breaks a loose cube. It pushes it with physics, and the cube flies off as a kick would send it; the push plays the bounce sound a loose cube makes on the ground, not the place sound. But if one of the six faces of the cell the cube is in touches a solid block (a wall or the floor), and that cell is free, the positive intention places the cube back into its cell: it is scenery again, with the same material. A mend counts as a block the player placed: it emits the same `blockPlace` and `blockPlaced` events a placed block emits, once per mend, and plays the place sound. In the sky realm a mended cube is not marked as a placed block. A cell is not free when a body stands in it, it is a doorway, or another loose cube's centre is in it; then the cube is pushed instead. A bomb is never placed, whatever the polarity: it is only pushed. A mend moves a pickup out of the cell first, as a placed block does (see [PLACING.md](PLACING.md)); only when no free cell exists anywhere in the world is the mend refused and the cube pushed.
- Enemies push the cubes they walk into, at walking pace, away from them. They never push a bomb.
- A cube that has just been kicked, thrown or launched cannot be picked up again for a moment.
- A loose cube has health, the hp of its material. A thrown or kicked cube that hits it hurts it (see [KICK-AND-THROW.md](KICK-AND-THROW.md)), and it breaks when no health is left. A bomb neither hurts a cube nor is hurt by one.
- Walking into a cube picks it up if your hand has room, and kicks it if not: see [HANDS.md](../player/HANDS.md) and [KICK-AND-THROW.md](KICK-AND-THROW.md).
- A cube in water sinks slowly, except a flammable one, which rises.

## The rule behind it

There is no floating item drop, as in Minecraft: the ordinary broken block *is* the object. It stays in the world as itself, which is why it can be picked up, kicked, thrown, pushed and placed again.

Code: `src/physics/debris.ts` (the constants: the size, the lifetime, the shrink and the hops, lines 11-18; the spawn and the cap, lines 107-137; the shatter on a negative hit, `hit`; the cell test for a placed cube, `holds`; the update of the cube, lines 216-273), `src/game/game.ts` (`cubeClash`: a flying cube hurting a loose cube; `hitCube`: the polarity split; `mendCube`: the placing back and the push; `cubeCellFree`: the cell test; the enemies shoving cubes; the walk-into rule; the water rule for debris), `src/combat/intents.ts` (`hitDebris`: the hook that hands the intention's polarity on).

## Open questions

None recorded.
