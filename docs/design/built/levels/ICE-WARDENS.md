# Ice wardens · The Roots

**Scope:** these mechanics run only when the generator supplies the northern ice-temple landmark. A legacy ice biome, a sandbox, and the rest of the world do not gain defenders. The doorless castle and its loot are independent: defeating its guards is not a switch that opens the entrance.

Three stationary sentries become slow pursuers within roughly 58 blocks of their posts. Two flank the approach; the third starts farther south. Their homes keep the centre landing and the castle facade clear. Their shoulder plates grow outward into split fans of individually destructible ice spikes. Two crown horns frame the eye band; a rune and eyes distinguish the three guards. An outstretched fist grips a dark-handled, double-headed glacier maul; break the handle or wrist and its remaining cubes drop away. The whole figure, including the weapon, is original voxel art. No armour cube or prop contributes to the leg support test.

## Read the body, not a health bar

- The body is a set of destructible ice cubes, not a projection with hit points. A negative intention excavates the struck cube; a positive one is absorbed without healing, charming or damaging it. Impacts cannot knock the giant back.
- Each leg has two adjacent columns. Surviving cubes must connect its hip to a sole through face neighbours. A hole in one column may leave a path through the other. The body rests between both feet; when the connected soles no longer span it laterally, the warden tips sideways and shatters after 0.85 s. It does not award a normal projection kill.
- Head, arms and torso can be chipped away, but are never substitute leg contacts and never a lethal health pool. A wall, the castle, another giant or a new ice pad cannot prop up a severed leg. Removing the striking arm prevents its hand attack.
- Stance alternates; the pelvis shifts toward the planted foot and legs flex with the height of the terrain. Each landing can crack existing ice behind the foot and freeze an empty cell at the footprint. The game never replaces a non-ice tile or writes into the player. A pad is at most one block above the original grade. These effects change the ground, not the body. Overlapping standing giants push one another apart geometrically, independently of weapon knockback.
- A raised foot or hand telegraphs the attack for 0.55 s. A stomp reaches 4.6 blocks horizontally and 2.8 vertically (8 damage points); a hand reaches 5.6 and 5.5 (6 points). Leaving its reach or elevation before impact avoids the blow. Solid cover blocks both attacks. The patrol checks both footholds, the width and height of the body and available headroom; one-block ramps are walkable, taller walls and unsupported ledges are not. Neither the stomp's erosion nor its ice pad modifies the bench landing or entrance lane. The gap between attacks is at least 2.65 s. The squad sleeps far away.

## Persistence and cost

Home indices 0, 1 and 2 and the canonical body-cube order are stable identifiers. The optional run extra records the position and heading, missing indices, gait and topple/defeat state. Continue restores these values without restamping the environment; footprints are ordinary terrain edits. No active run, achievement, generation version or export schema is reset by this feature. Old snapshots have no wardens field. Never reorder the existing cube catalogue without a migration.

All three wardens use one instanced draw, share geometry/material, and have no allocated mesh while the player is away on a fresh run. The controller does not draw from generation or loot RNG. See `tests/ice-giants.test.ts` and the real Game save/Continue case in `tests/save-game-roundtrip.test.ts`.
