# The root pyramid: announcement proposal

A proposal for the clips that announce the extended underground (issue #457): from floor 6 down, each floor is wider than the one above it and holds it inside, a pyramid of roots under the tree. The feature is in [built/levels/floors/PYRAMID.md](../../design/built/levels/floors/PYRAMID.md). This is a proposal: no video is made yet. How a video is made is in the `sotano-promo` skill.

Part of [promotional videos](../README.md).

## The recordings to use

All from seed `0xBEEF` (code `QEAA-BRZR`), recorded with `scripts/recording.mjs` under `.local/recordings/underground-pyramid/` (never committed); the ones marked "marketing" are also in `.local/marketing/gameplay/` under the same name.

| Recording | What it shows | Use |
|---|---|---|
| `2026-12-01_214745_pyramid-plan-overview` (marketing) | The ten floors' rooms drawn in the world's grid, floors 0 to 5 in the middle, floors 6 to 9 widening ring by ring | The first five seconds |
| `2026-12-01_214850_floor-7-map-and-walk` (marketing) | Floor 7 (11 × 11, 26 rooms): its minimap, the start with four doors, a branch room and the boss room's door | Shots 2 to 4 |
| `2026-12-01_214910_floor-9-map-and-walk` (marketing) | Floor 9 (15 × 15, 40 rooms): its minimap, the start, a branch room, the boss room 10 rooms from the start | Shots 4 and 5 |
| `2026-12-01_214755_floor-1-map-and-walk` | Floor 1 (the Tree, 7 × 7, 25 rooms) for comparison | Shot 5 (the 7 × 7 side) |
| `2026-12-01_214813_floor-3-map-and-walk`, `2026-12-01_214831_floor-5-map-and-walk` | Floors 3 and 5, unchanged Tree floors | Reference only |

The overview is a review overlay drawn over the game from the carved floors (every floor's rooms in the world's grid, floor 9 at the back), not a game screen. For the published clip it is redrawn as a real capture (see "Still to make").

## Shots, in order

The first five seconds show the pyramid.

| Time | Shot | English | Spanish |
|---|---|---|---|
| 0–5 s | The ten floors seen from above, stacked: the 7 × 7 of the roots and the Tree in the middle, then floors 6 to 9 widening ring by ring | Under the tree, the roots spread. | Bajo el árbol, las raíces se extienden. |
| 5–10 s | The minimap of floor 7, every room shown (Prescience): the start in the middle, four branches leaving it | Every floor below the sixth is wider than the one above. | Cada planta bajo la sexta es más ancha que la de arriba. |
| 10–16 s | Standing in the start room of floor 7, turning to its four doors | You land in the middle. Every door is a branch. | Caes en el centro. Cada puerta es una rama. |
| 16–22 s | A branch room of floor 9, then the boss room's doors, far down another branch | Each branch ends somewhere that matters. The way down is at the end of the longest. | Cada rama termina en un lugar que importa. El camino hacia abajo, al final de la más larga. |
| 22–26 s | The minimap of floor 9 beside the minimap of floor 1: 15 × 15 against 7 × 7 | The deeper the root, the wider its reach. | Cuanto más honda la raíz, más lejos llega. |
| 26–30 s | Title card: THE ROOTS | THE ROOTS. Go deeper. | THE ROOTS. Ve más hondo. |

## Platforms

- **YouTube, 16:9** (1920 × 1080, about 30 s): the shots above in order, narration in English and Spanish (two files), captions from the lines (`.srt`).
- **YouTube Shorts** (1080 × 1920, under 30 s): the same cut, each shot framed on its subject (the overview and the maps are tall enough to fill the frame; the room shots are cropped to the centre); the first shot holds for the full five seconds.
- **X** (1920 × 1080, 15 to 20 s): shots 1, 2, 4 and the title, with burnt-in captions (most viewers watch muted). Post text, English: "The underground of THE ROOTS now grows wider with every floor you go down: a pyramid of roots under the tree. Land in the middle; every branch leads somewhere that matters." Spanish: "El subsuelo de THE ROOTS ahora se ensancha con cada planta que bajas: una pirámide de raíces bajo el árbol. Caes en el centro; cada rama lleva a un lugar que importa."

## Still to make

1. A real top-down capture of the stacked floors for the first five seconds (the review overlay is a debug drawing; the promo needs either a styled version of it in the game's palette or a cut between the in-game maps of floors 0, 6, 7, 8 and 9).
2. The narration (Chatterbox, local, English and Spanish), checked with Whisper as in the berserker video.
3. The edit (ffmpeg) into the three formats and the captions.
4. The owner's choice of seed if `0xBEEF` is not the most readable one.
5. The pause screen's star map shows only the rooms already seen (Prescience fills the minimap, not the star map), so the clip uses the minimap, enlarged, for the floor maps.
