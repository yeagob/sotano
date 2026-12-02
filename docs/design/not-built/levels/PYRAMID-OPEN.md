# The root pyramid: what is still open

Up: [levels (not built)](README.md) · Status: open. The built part is [built/levels/floors/PYRAMID](../../built/levels/floors/PYRAMID.md) (issue #457).

The pyramid is built; these are the points the build could not settle alone. Each has the build's recommendation.

## Open questions

1. **The memory ceiling.** The one voxel array must hold floor 9's 15 × 15 cells, so it grew from 119 × 428 × 77 (7.5 MB) to 239 × 428 × 149 (29.1 MB); with the surface's capped caches the voxels hold 35 866 100 bytes (34.2 MiB, measured by `tests/mountains.test.ts` with the whole surface walked), over the 16 MiB ceiling of [WORLD-STORAGE](WORLD-STORAGE.md) decision 7, and `tests/mountains.test.ts` fails on it. No pyramid of four growing floors fits 16 MB with one flat array (the largest floor that fits is 9 × 9). Recommendation: raise the ceiling to 40 MiB for the voxels (the surface's own share, the formula and its caches, does not change); the alternative is to store the floors apart from the sky (WORLD-STORAGE's floor formula), a larger change that needs its own review.
2. **Where the staircase comes out.** The staircase to the surface climbs in the world's north-west corner, in the rock outside every floor. The world is wider, so it now comes out on the plain 60 blocks further west and 36 further north of the trunk than before. Keeping its old spot would cut through floors 6 to 9. Recommendation: keep it in the corner.
3. **The far zones' fine relief.** Everything within 600 blocks of the trunk is the same as before for a seed. Beyond it (the Outer Void's sea, ice, desert and mountains) the zones stand in the same directions and distances, but the fine relief, the snow line and the patches of their ground are drawn from the world's coordinates, which moved, so for the same seed they differ in detail. Recommendation: accept it (a seed already builds a different underground); making those formulas follow the trunk instead of the world's corner is a separate change.
4. **The length of the deep floors.** The deep floors are two to four times longer (floor 9: about 38 rooms and 124 projections, it had about 9 rooms and 19). Each fight is as hard as before. Recommendation: play them and lower the room counts in `src/content/levels.ts` if a floor drags.
5. **The minimap.** The minimap keeps its width on screen, so on floor 9 a room's cell is drawn at about half the size it has on the roots. Recommendation: keep it until a playtest says otherwise.
6. **The test suite's time.** The world holds about four times the voxels; with the faster rock fill the full suite took 315 to 370 s against 311 s before the change (same machine, depending on load).
