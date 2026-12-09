# Four climates around the Tree (#677)

Up: [level proposals](README.md) · [The Outer Void](../../built/levels/OUTER-VOID.md)

**Status:** implementation in review. This is the surface outside the Tree, not the realm above its gate.

The journey is continuous. The nearby ground, Tree and climb retain their current light. A logical sun
rests overhead there without a visible disk. Heading outward changes the sea and sky through the
surrounding air before the destination is reached. The old radial relief stays legible: no hard swap
on the biome boundary, no flash at a door, and no effect on a run's movement or combat.

| Journey | Sky | Ground |
| --- | --- | --- |
| South, desert | A dry, pale cream haze under blue. One high midday disk slowly becomes visible and grows. | Warm edges show the texture of the sand without bleaching the shaded sides. |
| North, ice | A quiet blue-violet sky and softly folded, pale green/lavender aurora curtains. No solar disk of its own. | Cool sky reflection; still keep an edge between snow, ice, stone, pickups and projections. |
| East, mountain | Pale sun filtered by layers of cloud. A lower cloud deck appears beneath the climbing ridge; wood, stone and ice stay readable. | Long, thin wind strokes that recall the Sky, with faint gust sound. No push, extra friction or change to the Sky's wind. |
| West, port | A small sunset low over the coast with a softened rosy horizon and an indigo top. | A faint directional glint on surface water when you look toward the setting sun; neither glowing water everywhere nor a bright cave. |

## Constraints

- Use the run's semantic biome weights and bearings, not sign checks on world coordinates. Geography remains the
  source of truth for where the coast and mountain lie; the weather does not relocate terrain.
- Enable the look only for generation 53 onward. Generations 50–52 retain their exact appearance and layout. There
  is no extra generation or save version for the renderer. Weather neither consumes game RNG nor writes run state.
- Keep the Tree's sky, actual Sky realm, dungeon, underwater fog, lava, fires and existing torch/intent lights.
  Use conservative material multipliers for exterior blocks and water rather than new light sources or light slots.
- One background shader, no volumetrics, reflection camera, post stack or shadow map, with one optional
  instanced wind pass. The depth test shades only sky left uncovered by opaque terrain. Mountain clouds share a filtered 64 × 64 noise tile. Coarse-pointer devices use one cloud octave, a simpler aurora and half as many wind strokes, without reducing visibility. The terrain stream distances remain unchanged. Honour reduced motion by freezing
  the aurora/cloud phase and hiding the wind strokes.
- Verify the four approaches in one real streamed seed with desktop and mobile layouts, a control at the Tree
  and an unaffected old run. Compare warmed frame times using the same viewpoint and device; mobile emulation
  tests framing, not the GPU of a physical phone.

## Review measurements

On the isolated generation-53 composition, seed J9E8 XFGB, Chromium on ANGLE/D3D11 (RTX 3080),
1440 × 810. A/B/B/A toggled only the atmospheric contribution, keeping the terrain and camera.
In the steady mountain view (96 frame intervals per arm), median and p95 real frame intervals
were 16.7 and 16.8 ms respectively both before and after the final layer. Render calls went
from 746 to 748 (background + wind). The timestamped GPU p95 was 12.94 → 12.64 ms; this is
within-run evidence of no measurable regression here, not a hardware-wide target or a speedup.

At coarse-pointer 844 × 390 on the same PC, the lightweight mountain variant had 10.47 ms GPU
median versus 11.23 ms with full effects forced. CPU/frame-time tails varied under shared
load; do not infer a sustained mobile frame rate from that test. The ports and cave layouts
are separate changes. The screenshots are for visual review, not proof of a release.