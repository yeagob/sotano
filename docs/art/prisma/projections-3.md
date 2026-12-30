# Prisma · Projections lane 3

[Issue #1375](https://github.com/yeagob/sotano/issues/1375) · Sol 6.2 · `feature/1375-prisma-p3` from `d0d63dbf`

The owner selected the Sol study: light reveals a faceted, joyful version of the same being. P3 adds a second material treatment and up to five fitted opaque facets per projection. The original model remains the source of every moving pivot, face, telegraph and silhouette. There are no new scene lights, no per-species particle systems, and no gameplay, save, or generation changes. The common integration owns facial easing, the forward/reverse reveal, particle budget, and the ascent tableau.

| Stable ID | Shape and meaning | Where the crystal belongs |
| --- | --- | --- |
| `dread` | Carried dread becomes a lamp one can face. | Spine, lantern and base; the hooded face stays open. |
| `not-yet` | An unfinished work becomes enough to share. | Scaffolding, quiet seams and the trowel keep their own shapes. |
| `paralysis` | What bound the body can carry light instead. | Crystal lace at the knot and small cuts in the upright frame. |
| `tribunal` | Three judging voices become three listeners. | Separate crystal collars, supporting rail, preserved band eyes. |
| `burnout` | Work can rest without going dark. | Existing wax drops and moving arms, with their original wicks. |
| `hall-of-mirrors` | The reflections become windows rather than comparisons. | The three angled frames have individually seated trims. |
| `pretence` | Joy belongs to the being, not its borrowed mask. | The now-readable crown and cheek frame, with the original carried mask. |
| `shortcut` | A door opens honestly and remains free to swing. | Jamb, lintel and a cut on the live hinge. |
| `spark` | The jolt becomes warmth without losing its quick shape. | Ear and static joint, preserving the original warning pose. |
| `cynicism` | The smothered candle can carry a flame again. | Shoulder wax and two cuts on the moving cap; warm wick only in the positive coat. |
| `isolation` | The ice folds shelter the being without shutting it away. | Ice banks and broken edges, away from the single lens. |
| `numbness` | Sensation returns along the breaks in the frozen slab. | Thaw seams with different values, eye sleeves left intact. |
| `what-if` | A possible future can be kept as a possibility. | The near and far paper trails catch light differently. |

Run `npm run typecheck` and `npx vitest run tests/prisma-projections-3.test.ts --maxWorkers=1`. The lane test covers all IDs, existing eyes and pose anchors, palette, clear eye bounds, seated cuts, new plane clashes, geometry envelope, and Black/Yellow/Red on every model. All 40 lane tests passed, including all 39 model/tier combinations. The first checkpoint is `da4965be` (source, tests and guide); the owner's selection was applied in the integration branch, not deployed.

## In-room verification

Chromium/SwiftShader, seed `4EAAAZGP`, floor 1, same camera with the live dungeon lighting and a clear torch room. Burnout, Shortcut and Spark were staged, not played as unrestricted fights; the actual intention projectile/collision path hit each actor four times positively and four times negatively. The shared runtime reached 0, .25, .50, .75, 1, .75, .50, .25 and back to 0 for each, without assigning health, faction or shader strength. All three kept their rigs and read joyful at full crystal. This focused browser verification covers three moving samples, not all thirteen natural encounters or physical mobile framerate.

The evidence sampled core `84cba59`, under `.local/recordings/prisma-p3/2026-12-30_170605_game-intention-collisions/` (27 paired-room captures, `Prisma-P3-capturas.jpg`, recorded browser context).

The silent `Prisma-P3-room.mp4` is a continuous 6.5-second run of Burnout through the same projectile collision path (640 × 400 at 20 fps, 130 frames, 0 JS/WebGL errors). Motion and joy were inspected on the way up and back. The measured full-crystal meshes for Burnout, Shortcut and Spark were respectively 288, 238 and 300 triangles, and 12, 7 and 5 calls including the spark draw; the overlapping intermediate state also draws the uncrystallized pieces.

The 13-model review atlas (`The-Roots-Prisma-P3-13-proyecciones.jpg`) uses the integrated model builder, final coat and rig in a lightweight 3D studio, not gameplay. Its 26 rendered views against core `1e21cb0` had 0 JS/WebGL errors, at most 346 triangles and 12 calls at full Prisma, and 34 points per being. Record: `.local/recordings/prisma-p3/2026-12-30_170921_thirteen-models-atlas/`.
