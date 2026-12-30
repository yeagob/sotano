# Prisma · projections, lane 2

[Issue #1375](https://github.com/yeagob/sotano/issues/1375) · Sol 6.2 · `feature/1375-prisma-p2` · base `d0d63dbf` · 13 IDs. Art candidates for consortium review; not a merged feature.

The approved Sol studio treatment keeps the actual 01L character: a sharply cut skin, one readable material and a lifted expression as an intention reaches it. The model data here preserves all 01L part transforms, names, eyes, sockets, joint attachments and tier crowns. It chooses unique crystal colours and two to three seated non-emissive forms per projection. The common runtime owns the progressive mask, happiness, reversible particles, memory, cold/warm/frost relationships and the ascent.

| ID | The same pattern, with room for something better |
|---|---|
| `margin` | Luminous page edges mark chosen space instead of an endless rush of additions. |
| `perfectionism` | A pair of deliberately imperfect cuts in the shoulders lets the symmetry breathe; the six independent plates and the rule still move. |
| `resentment` | Patinated seams mend the old rind, leaving the pins visible as history rather than hiding them. |
| `rumination` | Successive cuts on the coil let daylight move through the loop; it remains recognizably the same coil. |
| `scarcity` | Three stones rise in the once almost-empty bowl. The gift is a fuller vessel, not a larger monster. |
| `second-guessing` | The paired signs stay visible; two different stones harmonize rather than cancel. |
| `undertow` | The powerful spill becomes a clean path for light around the porcelain bath. |
| `noise` | The two antenna tips catch distinct blue and lilac flashes; the noisy columns can still move in their own rhythm. |
| `backlog` | A pearl-blue stack joins the heap with a straight, legible edge. The shelf, chair and lantern still tell its story. |
| `dogma` | Old carved stone admits a cool vein through its raised pillar. The weight remains, but it no longer reads as immovable. |
| `reactivity` | Crystal follows the small protected sprout rather than sharpening the horns. |
| `shoulds` | Bright edges in the braces read as a frame, not another demand. The pendulum is unchanged. |
| `sulk` | Crystalline facets beside the low mouth lift its silhouette as the shared face relaxes; the mud base remains. |

The distinction is readable before colour (the one-glance pickup principle), uses visible voxel joints and seated cuts rather than a new skeleton (the grid grammar), and leaves simulation entirely alone (the shape of the world does not change). No new light, gameplay RNG, collision, form state or player-facing text is authored by this lane.

## Verification

- `npm run typecheck` and 66 focused cases in `tests/prisma-projections-2.test.ts` at this lane checkpoint.
- Tests enforce identical original rig and eyes, eye clearance with a 0.8-texel safety envelope, preserved tier crowns and floor height, no new loose cuts or plane conflicts, the same model draw calls, at most 36 added triangles per fully visible model.
- The assembled renderer and actual-game conversion/reversal/finale capture belong to the coordinator. A studio proof from the Sol prototype is visual evidence but does not exercise gameplay.
