# The giant tree (built)

Up: [levels](../README.md) · the tree that rises above the surface, built as seven stories you climb, and the sky that opens above it.

The giant tree stands at the centre of the surface and rises through the open sky. It is made of ordinary blocks: three barks for the trunk that change with height, boughs for the limbs, old and young leaves for the canopy, and starstone pads for the stars. Its height reaches the top of the sky. It is built as seven stories, each one a hall or a level you can walk through, joined by spiral stairs of living wood; the four stairs of the trunk are a broken climb (steps to hop, plugs to dig, a waterfall to swim in the galleries, and a gap on every story that you rebuild; see [TRUNK](TRUNK.md)), and eight long branches leave the story above them, six of them with platform courses (see [BRANCHES](BRANCHES.md)). Each story is generated the first time you come near it, so the tree costs nothing until you climb. The owner's words for the tree: a real, giant tree of thousands of cubes that you climb, with a trunk you move through as a vertical map, branches as a 3D map, and leaves as a star map. The first three are built as stories; the design's upper three floors are discussed in [not-built/levels/FLOOR-KINDS](../../../not-built/levels/FLOOR-KINDS.md). Who has finished the game through the Ego starts every run in the crown ([CROWN-START](CROWN-START.md)). The crown holds the tree's one room, the Leaves (owner decision D14), and the star map belongs to it (D15).

## The seven stories

| Story | Zone on the HUD | Starts at (blocks above the base) | Height | Radius |
|---|---|---|---|---|
| roots | the trunk | 0 | 22 | 34 |
| rings | the trunk | 22 | 22 | 30 |
| galleries | the trunk | 44 | 22 | 26 |
| hollows | the trunk | 66 | 22 | 23 |
| branches | the branches | 88 | 24 | 20 |
| canopy | the leaves | 112 | 34 | the crown spreads wide |
| stars | heaven | 146 | 114 | the pads, out to the edge of the sky |

The four trunk stories are one hollow column, a wall of bark three blocks thick around each story's hall. The base is the surface; the sky above the top story is the top of the world.

## Growing and loading

- **Grown once.** A story is built the first time you come within reach of it, from its own seeded stream, and it stays built for the run. Growing happens in the same run every time, because the stream belongs to the run's seed.
- **Loaded near you.** Inside the tree and below ground, the existing nearby-story window stays unchanged. From open air within 132 blocks of its axis, one extra story above you streams at block resolution, and terrain streams a little farther out. No projections live in the tree yet; friendly creatures live in every story, by the dozen ([HABITATS](../../creatures/HABITATS.md)). The one element is the galleries' waterfall.
- **The distant landmark (#826).** From open air the roots, limbs and canopy remain visible without building every story into the playable world. A worker runs the same seeded tree builder in a throwaway world, then meshes its shape at two-block and four-block resolution. From 100 through 500 blocks the coarse landmark keeps the same broad contour. Between 100 and 90 the near bark replaces it in opaque rows with a short overlapping skirt, so the first ready voxel slabs join the shell without a translucent double edge. Below 90 the ready playable chunks take over their pixels, even chunks made empty by mining. The remaining preview for unbuilt chunks switches to its finer resolution below that band. If the player edited the visible tree, its live geometry takes priority throughout the nearby streaming area. The distant landmark and exterior blocks filter minified texels to keep the silhouette calm in motion. A cheap continuation of the seeded exterior relief draws the land beneath its roots after exact ground meshes give way to haze. It blends with the actual voxel ground in the overlap, while the distant tree gradually dissolves into the current sky and weather. At middle distance the fine mesh preserves the thin tips of the real roots and shades the existing grass from the seeded root and crown silhouette; this disappears in the native or far views. The exterior contour keeps the established 500-block width from 100 to 500, with the original farther falloff and a smooth return to its true dimensions on close approach. At 620 blocks the crown still reaches close to three times its old breadth. The lower shaft does not stretch: only its upper branches spread, and the crown gains depth. This is vertex shading on both draw passes, not a rescaled playable tree or an extra mesh. Hills, walls and buildings still occlude it; the new atmosphere never runs underground or underwater. Distant edits are not part of the approximate silhouette; close up the actual world always wins. The star pads are separate from the canopy and retain their existing streaming rules. The landmark never participates in collision, world edits, RNG streams, or saving.
- **Zones.** The HUD names the zone you stand in: the trunk, the branches, the leaves or heaven. Below the surface a floor's name is shown instead.
- **The round map.** Each story has its own round map in the HUD's corner (inside the trunk at its foot, anywhere above it): the hall and its wall, the stairs up and down, the branches and their balls, the crown and the Leaves, the star pads, and where you are. See [HUD](../../feel/HUD.md#the-round-map).

## What the tree is made of

- **Bark** is the trunk: its walls, floors, pillars, ramps and decks. It changes with height: **root bark** at the foot, **living wood** (the log) in the middle, **old bark** high up (see [BARK](BARK.md)). The spiral stairs are living wood; the stars' disc is bough. Every bark burns, like every wood-like block (see [ICE-AND-WOOD](../../elements/ICE-AND-WOOD.md)).
- **Course blocks** are the branch courses' pieces: raft wood (moving), dry leaves (giving way), pale and shade bough (alternating), breath leaves (pulsing) ([DECISIONS](../../../../art/DECISIONS.md) §14.8).
- **Boughs** are the limbs of the branch story and the crown, and come through the old bark of the crown's deck: a paler, smooth bark of their own. They burn too.
- **Leaves** are the canopy, the hanging strands of the galleries and the balls at the tips of the branches; **young leaves** grow in patches through the crown. They burn too.
- **Starstone** is the pad you climb from one star to the next (see [STARS](STARS.md)). It is tier 3 with 60 points of hardness, a fixed point to steer by.
- **Dirt and grass** lie on the floor of the first story's centre, a small clearing.

## The sky above it

Above the surface, the open sky is 260 blocks high, up to the top of the world. The sky turns to night from the branches up, and the stars come out in it. From the crown up the wind always blows, and it pushes you whenever you are in the air (see [WIND](WIND.md)). Silence and heaven loop around the top of the sky (see [SILENCE](../floors/SILENCE.md)).

## Documents

| Document | Contents |
|---|---|
| [TRUNK.md](TRUNK.md) | The four trunk stories: the roots, the rings, the galleries and the hollows; the broken climb of their stairs (issue #328): broken treads, leaps, plugs, the waterfall, and the gaps you rebuild (issue #317) |
| [BRANCHES.md](BRANCHES.md) | The branch story: eight limbs about 45 degrees apart and as long as the world allows (#891), two bare and six main branches, each a platform course with its own mechanic, to a ball of leaves holding a mobility practice; all six in one run (issue #329) |
| [CANOPY.md](CANOPY.md) | The leaves: the crown, its limbs and the floor under it |
| [LEAVES.md](LEAVES.md) | The Leaves: the room of the crown, by the last stair, its band and the crown's place |
| [STAR-MAP.md](STAR-MAP.md) | The star map: the menu's map tab, the floor as a constellation and the crown from above |
| [STARS.md](STARS.md) | Heaven: the disc, the pads and the constellations, and the night |
| [WIND.md](WIND.md) | The wind above the crown: from 146 blocks over the base it pushes you in the air with 1.1 times your own air control, turning every 3 seconds; white streaks (issue #373) |
| [BARK.md](BARK.md) | The bark by height, the boughs and the old and young leaves: what the tree is made of, story by story |

Code: `src/world/tree.ts` (the stories, their growth, the stairs, the pads, the Leaves), `src/world/branches.ts` and `src/world/course.ts` (the branch courses), `src/world/crown.ts` (the crown's place), `src/game/star-map.ts` (the star map), `src/game/game.ts` (growing and loading the stories near you, the zones, the star pads, the night sky), `src/content/materials.ts` (the barks, boughs, leaves, starstone).

Exterior rendering: `src/world/tree-landmark.ts`, `src/world/tree-landmark.worker.ts` and `src/render/tree-landmark.ts`.
