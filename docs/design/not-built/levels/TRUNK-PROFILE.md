# Continuous trunk and root shoulders

[Levels under review](README.md)

Status — approved trunk geometry, awaiting integration. The separate distant-tree detail change is not included.

## Arrival

Keep the original four doorways and diameter at the grass. Run a single profile from the lintel to the first row of the branch hall. The radius curves from 34.5 to 20.5 blocks including the half-cell voxel boundary. Seeded ribs fade into the neck. The shell has a radial depth of three to four blocks. Counting along an oblique line on the voxel lattice can give a different number.

The new envelope closes the old through-knots in the trunk and the gaps above floor slabs. It preserves the openings around the spiral stairs. Vertical fibres mix root bark, living wood and old bark over 24 rows at each of the two changes. The original knot draws remain in the same stream. The grain and ribs read the existing salt without taking further draws.

Four broad shoulders run down to turf level on the long sides of the clearing, disappear and briefly rise again. They add solid, editable root bark above the original ground. Their underground continuation is implied. Original seeded roots still grow, the approaches stay open, and the ground plane, lower rooms, biomes and terrain formulas are untouched. Extra vegetation would add obstacles near the doors and was left out.

## Boundaries and persistence

- The old radii still anchor stairs, habitat discs and authored features. The round map uses a representative walking section. The game and distant worker use the same layout, including on Continue. Fog, distance thresholds and render shaders are unchanged.
- New runs record `inputs.treeLayout.taperedTrunk`. An absent flag preserves the original shell during both current and future growth. The run saves generation inputs, floor fingerprints, the order of grown stories, edits and player state. It reconstructs the base before replaying edits. Switching an existing run in place can bury a previously valid position.
- No global generation or save version changes. Opening prototype saves in a build that ignores the new flag is unsupported. Review downgrade handling before release. A conversion of existing games would need a separate decision about position, edits and unvisited stories.

## Review

Use Play with `S2AA-AABL`. Compare horizontal distances 50, 100, 250 and 500 from the trunk axis, entries, adjacent floors and the join at height 88. Approach through 328–280, 172 and 132. Reopen a run made on the base build with edits inside and across the shell and compare blocks before and after growing the remaining stories. The profile tests cover the sealed annulus, authored routes, root footprint, upper voxels and distant worker parity.
