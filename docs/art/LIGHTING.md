# Lighting

Up: [art direction](README.md) · Status: **living document, highest priority** (owner, 2026-12-06). Every lighting change updates this file in the same change: what is built, with its numbers and code, what is decided and not built, and every owner ruling with its date. The skill that applies it is [`sotano-lighting`](../../.claude/skills/sotano-lighting/SKILL.md).

Where this file and the code disagree, the code is the truth for **built** and this file must be fixed in the same change. Where this file and [DECISIONS.md](DECISIONS.md) disagree on a ruling, the ledger wins and this file follows it; the owner's dated rulings in §9 are newer than the ledger and win over it.

## 1. The idea

Vessel Light: the world is a husk, light is what it holds, and **warm light is always earned and always the player's** (ART-GUIDE §1, §5). The Roots go further (Umbral cover, [BRANDING](BRANDING.md), [ROOM-LIGHT](../design/not-built/levels/ROOM-LIGHT.md)): a room is mostly shade, one visible source lights it, the light falls off across real surfaces, and the eye is led to the next opening, the practice or the chest.

- **Shade first.** Darkness is the material the light is carved from. A lit room is a dark room with a fire in it, not a bright room with a filter.
- **Every light has a visible source.** A flame, a seed, an intention in flight, a practice. No light from nowhere: the old doorway arch glow was removed for this (§9, 2026-12-06).
- **Warm is the player's.** Fire and the player's light are `light.core`, `light.hot`, `light.gold`, `light.ember`. **Cold light belongs to the projections** (ART-GUIDE §2): a light the player owns or reads is never cold, a hologram included.
- **Gentle.** Nothing flickers or pulses faster than 3 Hz; no flash; reduced motion freezes decorative motion.
- **Cheap.** No three.js scene light touches a block. Light is baked into vertex colour, or added in the material's shader from a fixed number of uniforms, or drawn as emissive texels and additive quads. Changing how many lights are on never recompiles a shader.

## 2. The model (built)

Every cube is drawn with `MeshBasicMaterial` (unlit). Its colour is:

`atlas texel × vertex colour (AO × face shade + baked element glow)`, then any shader patches below, then fog.

| Layer | What | Where |
|---|---|---|
| Face shade | Baked per face: top 1.0, ±X 0.8, ±Z 0.65, bottom 0.5 (the ledger's steeper 1.0/0.78/0.62/0.42 is not built) | `FACES` in `src/world/mesher.ts` |
| Ambient occlusion | Per vertex, 4 levels | `AO_CURVE`, `src/world/mesher.ts` |
| Element glow | Lava and fire light the faces in front of them, warm, at mesh time | `lit()` and `GLOW`, `src/world/mesher.ts` |
| Room light | Shader patch: darkens every room below the surface, adds its fixtures' light by distance and facing | `src/render/room-light.ts` (§3) |
| Dynamic lights | Shader patch: up to 8 moving lights (practices, intentions, missiles, the player's near light) | `src/render/dynamic-lights.ts` (§5) |
| Emissive | Flame boxes, seeds, cores: the token's own colour, no shade | `Batch.box(..., lit = true)`, `src/render/room-dressing.ts` |
| Pools and halos | Additive soft quads on a wall or floor | `src/render/room-dressing.ts`, `src/render/panel-holo.ts` |

Patches compose: each keeps the material's earlier `onBeforeCompile` and `customProgramCacheKey` and adds its own. The order matters only where noted: the room light patch rewrites `diffuseColor` after `#include <color_fragment>`; the dynamic lights add to `outgoingLight` before `#include <opaque_fragment>`, so the room's shade never swallows them.

## 3. The room light (built, every floor)

The Umbral study of floor 0 made general on 2026-12-06 (owner: "extend it to every floor now"): **every room of every floor is a dark room lit by its own fires.** Code: `RoomLight` in `src/render/room-light.ts`; fixtures in `src/render/room-dressing.ts`; wired in `src/game/game.ts` (chunk material with `attach(material, true)`, doors with `attach(material)`). Not built in the sandbox. `?lighting=classic` shows the light as it was before (no shade, the old additive pools), for comparison. Capture: `node scripts/room-light-captures.mjs` (floors, held and cleared rooms, classic) and `node scripts/roots-light-study.mjs [--more] [--door] [--classic]` (the Roots).

**No jumps.** The shader holds the 8 nearest rooms; a ninth is found too, and every held room's light is weighted by `roomWeight(d, out) = clamp((out − d) / ROOM_FADE, 0, 1)` with `ROOM_FADE` = 8 blocks, `out` the ninth room's distance. A room entering or leaving the set does so at weight 0, so a far lit room fades in as the eye comes near instead of popping (owner, 2026-12-06: a sudden jump of light far away, seen from the meditation room). The floor's mood eases toward the new floor's (`MOOD_EASE` = 0.05 of the gap a frame), so a stair never snaps the light. Test: `tests/room-light.test.ts` walks a row of twenty rooms.

**Rooms and sources.** Each floor's rooms are registered when the floor is dressed (`setFloor`) and dropped when it is released (`removeFloor`). Each frame `update(eye)` picks the `MAX_ROOMS` = 8 rooms nearest the eye (`nearestRooms`, no allocation) and up to `SOURCES_PER_ROOM` = 4 fires of each, nearest first, into that room's own fixed uniform slots (`vec4 position + energy`, 32 in all). A fragment finds the room that holds it most (for the bent normal), then evaluates only the fires of the rooms whose box reaches it: one room's fires inside a room, two rooms' in a doorway. No local array, no dynamic index (both were the cost of the first version, §10). A room is a masked box (soft 1.2-block edge), so its light does not leak into the next room except through the doorway. Darkness applies only below the surface (`y < SURFACE_Y − 0.5`); outside the eight rooms, shade is the floor's ambient. Turning the light off sets one uniform (`rlOn`), no recompile.

**Per fragment, inside a room:**

1. `surfaceNormal` from the screen derivatives of the world position (a flat face's true normal).
2. **Bent normal**: the face's normal plus the normal of every other surface of its room (four walls, floor, ceiling), each weighted `1 − smoothstep(0, ROOM_BEND, |distance to that plane|)`, `ROOM_BEND` = 1.6 blocks. Two faces meeting at a seam get the same bent normal on the seam, so **corners, wall–floor and wall–ceiling joins take the same light on both sides**. A face more than 1.6 blocks from every room surface (a cube in the open) keeps its own normal and its form.
3. **Soft shade**: the mesher's per-face shade is divided out and replaced by `softShade(bent) = 0.8·x² + 0.65·z² + (y > 0 ? 1.0 : 0.5)·y²`. On a cardinal normal it equals the baked value; across a seam it blends. AO stays. Chunk material only (define `ROOM_LIGHT_BAKED`).
4. **Shade:** the room's colour × the floor's ambient (table below).
5. **Each fire's pool:** `energy × (0.25 + 1.35 × facing) × (1 − smoothstep(13, 57, d²)) / (1 + 0.22 d²)`, with `d²` divided by the floor's reach², facing from the bent normal. The added colour is `pool × (albedo × 2.3 + √albedo × 0.54)` tinted 87 % toward the floor's fire token.

**Mood by zone** (`FLOOR_MOODS`, `moodOf(floor)`, zones of `zoneOf` in `src/content/levels.ts`): darker and tighter as the floors go down, the fire's colour changes, always warm.

| Zone | Floors | Ambient | Fire | Reach | Energy |
|---|---|---|---|---|---|
| 0 | the Roots | 0.098 | `light.ember` | 1.0 | 1.0 |
| 1 | Limbo, Winds | 0.083 | `light.hot` | 1.1 | 0.95 |
| 2 | Rain, Weights | 0.075 | `light.gold` | 0.92 | 1.0 |
| 3 | Marsh, Walls | 0.068 | `light.ember` | 0.86 | 1.05 |
| 4 | Rivers, Ditches | 0.06 | `light.hot` | 0.8 | 1.1 |
| 5 | Ice | 0.075 | `light.core` | 1.0 | 0.9 |

The Roots' ambient went 0.18 → 0.15 (owner, 2026-12-06: "a little more darkness, but little") → 0.13, and every floor two hundredths darker the same day (owner: "the darkest samples are the ones I like most; better to go toward dark than toward light"), then every floor a quarter less (owner: "I see everything very bright, over-lit; lower the ambient light 25 to 30 %"): the Roots 0.098. Tune it by hundredths.

**Fires burn low until the room is cleared.** A fire's energy is `TORCH_LOW + (1 − TORCH_LOW) × lit`, `TORCH_LOW` = 0.5, `lit` ramping to 1 over 0.7 s when the room is cleared: a room with projections is dim but readable for a fight, and its light is earned. The flame's size follows (`0.7 + 0.3 × strength`). In classic mode a lamp is dark until cleared, as before.

**Fixtures.** The Roots: a root-bark sconce holding a fired-earth oil cup (texel steps) in the hall (one), the Sanctuary (two, plus a pendant cup hung on two roots, counted 2.6×, and one short `PointLight` for the chest and its keeper, which are Lambert) and the way down (one). Every other room: wall lamps (§4). Flames move with `TorchMotion` (`src/render/torch-motion.ts`): a breath under 3 Hz, and a gust when the player runs past (direction kept as it dies). The pool's energy follows the flame.

**Light on objects** (owner, 2026-12-06: "dynamic light on the cubes, no shadows"). Moving things — projections, the chest, pickups, loose cubes, the hands, the doors — are lit materials (Lambert), which the scene's fixed hemisphere and sun would keep bright in a dark room. `RoomLight.lightObjects(root)` patches every lit material under the scene a few times a second (`attachObject`, a `WeakSet` and a mark so nothing is patched twice; `userData.roomLight = false` opts out): below the surface its light becomes `albedo × ambient × softShade(normal) + pools × (albedo × 2.3 + √albedo × 0.54) × fire`, the same rule as the blocks, from the object's own smooth normal, plus its emissive. No shadows. The dynamic lights are chained on after it. The hands are drawn in their own scene at the origin: a matrix (`handsFrame`, the eye's world matrix × the hands camera's inverse) maps them onto the eye. Instanced meshes (loose cubes) take `instanceMatrix` into their world position. The uniforms and the patched set are one per page (`SHARED`), since shared materials outlive a run; `roomLightOff()` turns them off in a world with no room light. Capture: `node scripts/object-light-captures.mjs`.

**Cracks.** A block that starts to break shows its crack overlay (`CrackView`, `src/render/debris-view.ts`: one instanced layer per stage, an unlit texture with alpha a hair in front of the face). The layers' materials take the room light (`attach`, as a block: the crack darkens with the face under it) and the dynamic lights, so a crack never glows in a dark room (owner, 2026-12-06: "the cube-breaking effect must be affected by the light"). The crack view lives across runs and the room light is rebuilt each run: `attach` returns at once for a material it has already patched, and the shared uniforms keep the old patch live. The crack layers draw first among the see-through things (`CRACK_RENDER_ORDER` −2, below the holograms' −1 and their sheets' 0): a crack lies on a block's face, so a hologram in front of it blends over it. Sorted by distance, the instanced layers (their origin at the world's) drew over the panels of the Roots (owner, 2026-12-06).

**Graphics options:** **Light on objects** / *Luz sobre los objetos* (saved as `objectLight`, on by default): off, moving things keep the scene's fixed light. **Torch light** / *Luz de las antorchas* (Graphics page, saved in `the-roots.settings` as `torchLight`, on by default). Off, the rooms are drawn without shade and without pools.

**First frame and Continue preview** (#680). The very first world draw of the title uses the same camera-sampled room and object lights as play. The renderer submits room bounds, mood and nearby flames after setting its real view, before the translucent and opaque world is drawn. The original starting camera, doors and menu layout are unchanged. The saved-run preview reuses the same lighting path from its restored camera, room states and support voxels. Its fixtures start at their saved room's light level, with no simulation or flame time elapsed; a missing support does not light the saved scene. If the saved scene isn't available, the title's ordinary lit start view stays visible. Both views respect graphics options and the classic comparison.

## 4. Fixtures and their light (built, DECISIONS §15)

Wall fire lamps on an iron bracket, in **every room, dry or damp**: `lampCount(tiles) = clamp(round(floor tiles / 45), 1, 4)` (`TILES_PER_LAMP` 45, `MAX_LAMPS` 4), at least `LAMP_SPACING` = 6 blocks apart, a new wall preferred for each, at row `min(2, height − 2)`. Each lamp is one source of the room light (0.5 blocks in front of the wall). Soot above: a film `ink.ash` 0.01 proud of the wall and a darker blot `ink.void` 0.016 proud that stops 0.02 under the film's top, so no two soot faces share a plane (in one plane they flickered at the top of the fixture, owner 2026-12-06). No dirt on the joins: its stains read as a cut skirting in the Roots and as odd things by the doors of floor 2, so it was removed (owner, 2026-12-06). Moss in damp corners, shaded by the room light like the floor under it. `tests/lamp-faces.test.ts` checks the iron lamp and the Roots' sconce for coplanar faces of different colours. Placement is a hash of the room's id; it never moves a seed pin. Lamps keep clear of every wall panel and its reading margin (`clearsWallPanels`). Code: `src/render/dressing-plan.ts`, `src/render/room-dressing.ts`.

**A torch hangs on a block** (issue #621: a torch and its light stayed after the block under it was destroyed). Each torch records the block it is fixed to when it is placed: a wall lamp the wall block behind its bracket, in its row (`lampSupport`, `src/render/dressing-plan.ts`); a Roots' sconce the wall block behind its cup; the Sanctuary's pendant the vault block its two roots grow from. Every frame `RoomDressing.update` checks that block (`unhang`). When it is gone, by any means (broken, burnt, moved), the torch's model leaves the scene and its source leaves the room light (`RoomLight.removeSource`), so the shader no longer holds it; the light goes at once, not when the room is next lit. A torch does not come back when the block is replaced. Test: `tests/torch-support.test.ts` (the model and the light go; a torch on a block that survives keeps both; the light count drops). Cost: a few lookups a frame, not measured. The pendant's point light leaves the scene, so three.js may compile one shader variant for the new point-light count.

## 5. Dynamic lights: practices and intentions (built, DECISIONS §15.1)

`src/render/dynamic-lights.ts`: eight uniform slots, chosen each frame from every candidate by energy over distance (`selectLights`, preallocated, no per-frame allocation). Practices light in their own colour (radius 3, energy 0.55, a 0.5 Hz breath); positive intentions in their shell colour (radius 3.5, fade in 0.4 s, out over their last second); positive Dr. Launcher missiles in gold; a white bomb while its fuse burns (`light.hot`, radius 2.5, energy 0.4); and a love explosion as a **burst of light** (`light.core`, the blast's radius + 2 blocks, energy 1, a smooth swell over 0.15 s that dies away by 1.1 s, `burstEnvelope`). **The dark side gives no light** (owner, 2026-12-06, also for the frame cost): a negative intention, a negative missile, a dark bomb and its blast add nothing. Added late to the outgoing colour, faces turned away at 35 %, no shadows. On the chunk material of every realm and on lit objects.

**Eyes and friends' light** (2026-12-06; owner: "make the enemies' eyes glow a little so they can be spotted, and friendly entities give light too. Slight, but they give some light"). A hostile projection's cold eye (any cold light part named `eye`, `tell` or `core`) carries one faint additive halo, 0.6 blocks across at opacity 0.13 of `cold.white` (first 0.7 at 0.2: "a little strong"), shown only while the projection is hostile: it makes the projection findable in a dark room and lights no block (`src/render/eye-glow.ts`, DECISIONS §8.3). The allies (faction `self`), the presences and the peaceful creatures give a slight warm light in `light.core` from their whole body: radius 2.8 blocks, energy 0.3, from the middle of the body, and every part of the body glows a little in it (emissive 0.12 of `light.core`, `FRIENDLY_GLOW`), breathing at about 0.19 Hz between 0.85 and 1 of that energy, under the **Practice light** switch (`src/render/friendly-light.ts`, DECISIONS §15.1). A projection, the Boundary and a body that is dead, hidden or materialising give none. An ally's eye stays near black (DECISIONS §14.6, confirmed by the owner): the ally is found by its own light. The friends' light stays under Practice light (owner).

**Graphics options** (Graphics page, saved in `the-roots.settings`): **Practice light** / *Luz de las prácticas* and **Intention light** / *Luz de las intenciones*, both on by default. A switched-off kind adds no candidates. Performance measurements: [§10](#10-performance).

**The player's near light** (built, issue #619; `src/render/player-light.ts`). In the dark below ground the player carries a faint warm light, so the blocks and objects within about one block of the player are visible, and nothing farther. It is one candidate of the eight slots above, from **the player's body** (`PLAYER_LIGHT_HEIGHT` = 1.0 block above the feet, about the chest), in `light.hot` (the player's own warm light). Numbers: **radius** `PLAYER_LIGHT_RADIUS` = 2.5 blocks (the shader's falloff `(1 − d²/R²)²`: about 0.7 of full at one block, under 0.2 at two, gone at 2.5); **energy** `PLAYER_LIGHT_ENERGY` = 0.3 at full darkness (a friend's light, under a practice's 0.55). It fades out where the rooms' own fires already light the spot: `RoomLight.firelight(x, y, z)` sums each held torch's energy over (1 + d²), and `playerLightEnergy` goes smoothly from full at 0 to nothing at `FIRE_SHADE` = 0.25 (a spot one block from a lamp gets none, a spot four blocks from one keeps most of it). A lit spot adds no candidate at all. It is on only below ground, and only while **Torch light** is on (it is the rooms' darkness that it answers: no room light, no near light); the sandbox and the classic light have none, and the sky has none. It has no switch of its own. Added after the room light, so the room's shade does not darken it (the same rule as the practices). Each frame it is one candidate and one loop over the held sources: no allocation, no uniform. **No drawn source:** the light comes from the player, as the owner asked ("centred on the player"); the hands are not lit by it and no glow is drawn in the hand. A visible hand-held source would be a new art element (sotano-art, Opus) and is not built. Test: `tests/player-light.test.ts`.

## 6. The tutorial panels: holograms on the wall (built, first pass)

Owner, 2026-12-06: the panels are **elegant holographic sheets projected onto the wall**, a technology where the natural and the made meet; first asked as a self-lit edge (an LED border, soft, elegant, subtle) and a less game-like look, then as holograms. Code: `src/render/panel-holo.ts`. One builder, `holoSheet(map, pxW, pxH, w, h, phase)`, makes the sheet (its material, its halo and its emitter, all sized in blocks), and `disposeHoloSheet` frees it. It is used by `Tablets.makeSlot` (the tutorial panels), by `ChakraWall` (the map on the start room's back wall) and by `PhotoBoard` (the photo wall on the south wall), so the three share one look (owner, 2026-12-08, issue #601). The canvas is the same limestone slab and layouts (PANELS §1–4): only how it is lit and shown changed.

- **The emitter:** a short root grows out of the wall `SEED_DROP` = 0.55 blocks under the sheet, comes forward `SEED_OUT` = 0.14 and splits into two tips that cup a **seed of light** (`light.core` in `light.hot`, emissive). The seed throws a faint warm **beam** (an additive fan on the wall, `BEAM` = 0.1 at the seed, nothing at the sheet's edge). The glow round the seed stands 0.2 texel proud of the root's faces: sharing their planes, the two fought (the owner saw it, 2026-12-06).
- **The sheet:** the canvas tinted 55 % toward `light.core`, lit from its rim: `HOLO_FACE` 0.6 at the centre + `HOLO_RIM` 0.3 at the edge, falling off over `HOLO_REACH` = 90 px (`holoLight`). Its opacity follows its own light, as a projection does: the pale page at `HOLO_ALPHA` 0.8, the ink at `HOLO_INK_ALPHA` 0.5, so the wall shows through where no light falls.
- **The rim:** a thin line of `light.core` on the inner edge of the slab's border, and short corner brackets just outside it. This is the "LED border" of the first request.
- **Motion:** fine scan lines (period 6 px, depth 5 %) and one slow warm sweep down the sheet every `SWEEP_PERIOD` = 7 s (0.14 Hz). Under reduced motion the sweep stands still.
- **Its small life** (owner, 2026-12-06: flicker a little now and then, a little noise, maybe a faint line; very soft and subtle): once per `FLICKER_PERIOD` = 9 s, at a moment hashed from the cycle and the sheet (each sheet has its own phase from its position), the sheet dips once by `FLICKER_DEPTH` = 12 % over `FLICKER_LENGTH` = 0.35 s (one smooth hump, never a flash) while a faint line (`FLICKER_LINE` 0.12) crosses it at a hashed height and nudges the canvas `FLICKER_SHIFT` = 3 px sideways round it. A fine grain of `GRAIN_DEPTH` = 3 % (2 × 2 canvas pixels) changes `GRAIN_RATE` = 2 times a second. `holoFlicker(t, phase)` is the same curve as the shader; the test checks one hump per cycle, under 3 Hz. Under reduced motion all of it stands still.
- **Halo:** an additive soft rectangle of `light.hot` at `HALO_OPACITY` 0.1 spilling 0.42 blocks round the sheet onto the wall.
- **Warm, not cold.** The usual hologram is cyan; here it would be a projection's colour. The sheet is the player's light.
- **Superseded the same day:** a wooden frame with pegs and a weathered stone face (a "board someone placed there"). Kept here as the alternative if the holograms are dropped.

- **The map and the photo wall (2026-12-08, issue #601, owner: "the same projected treatment as the tutorial panels").** The chakra map (`ChakraWall`) and the photo wall (`PhotoBoard`) are the same sheet: the same material, the same halo (`HALO_SPILL`, `HALO_OPACITY`), the same emitter root and seed under their lower edges, the same beam, and the same rim on the slab's 16 px border (the shader measures the rim on the canvas, so each canvas's pixel size is passed in). Each has its own flicker phase (`MAP_PHASE` 0.3, `PHOTO_PHASE` 0.7), so the three sheets of the start room never dip together. Their content and interactions are unchanged: the map's marks and reveal, and the prints' tilt and hit test read the canvas and the mount, not the mesh. The mesh is no longer scaled; its size is in blocks, so the halo and the seed keep their size. Test: `tests/holo-sheets.test.ts`.

**Open:** the page stone and the mastery stone still use the plain slab; the hologram on the panels' second layout (`easy`) was not captured; legibility on a phone not checked. The map and the photo wall were checked by eye in the running game at a desktop size (2026-12-08, issue #601): the map's labels read clearly, and the photo prints stay recognisable but dimmer than on the old slab, because the sheet darkens its face (`HOLO_FACE` 0.6). Not measured with a contrast meter; if the owner finds the prints too dim, the lever is the sheet's face or its ink alpha for these two sheets, not the carving.

## 7. Removed

- **Doorway arch glow** (`src/render/arch-light.ts`, a warm gradient on the `frame` and `goldframe` tiles round the threshold): removed 2026-12-06 at the owner's request. It was light with no source, and the room light now does its job.

## 8. Decided or proposed, not built

- **Fixtures by depth** (floor 0 root sconce, floor 1 iron staple, … floor 9 lead socket) and **boss traces in the architecture**: [ROOM-LIGHT.md](../design/not-built/levels/ROOM-LIGHT.md).
- **Fixtures by depth** in place of the iron bracket below the Roots (above). The Roots' rooms other than the three of the opening still use the iron bracket.
- **Block light flood fill, lantern, flash lights, the clear wave** (DECISIONS §5.1–5.2): decided, not built as written.
- **Owner to confirm** (DECISIONS §15): fires burning at half until their room is cleared (§3); "damp" rooms; soot strength on the lightest walls; each dynamic light's strength.
- **Owner to confirm** (issue #619): the player's near light's radius (2.5), energy (0.3), colour (`light.hot`) and its fade by fire (`FIRE_SHADE` 0.25); and whether it wants a visible hand-held source (§5, not built).

## 9. Owner rulings on light (newest last)

| Date | Ruling |
|---|---|
| 2026-12-06 | The Umbral lighting and torch placement are liked. A little more darkness, but only a little (ambient 0.18 → 0.15). |
| 2026-12-06 | Remove the doorway arch light: too intense, a light that should not be there. |
| 2026-12-06 | Floor cubes must take the light like the walls (same gradient); every corner must keep the light continuous (the left corner of the treasure turn cut, the right one did not). Built: bent normal and soft shade (§3). |
| 2026-12-06 | Practices give light and intentions light dynamically, if the cost is low; both can be turned off in the graphics options; measure performance. |
| 2026-12-06 | Tutorial panels: a soft, elegant, subtle light border that lights what is inside; then: elegant holographic panels projected on the wall, natural and technological at once (§6). |
| 2026-12-06 | This document and the `sotano-lighting` skill exist and are kept up to date with every lighting detail, at the highest priority. |
| 2026-12-06 | Extend the room light to every floor now: torches in every room as the main light, general darkness, a mood per floor (§3, §4). |
| 2026-12-06 | The holograms: flicker a little now and then, a little noise, a faint line, all very soft (§6). The emitter's clipping under the seed is fixed. Chest hinges clip too (not fixed yet). |
| 2026-12-06 | Of every sample, the darkest are liked best; a little more darkness still; lean dark rather than light. Every floor's ambient −0.02 (Roots 0.13, deepest 0.08). |
| 2026-12-06 | Make the enemies' eyes glow a little so they can be spotted; friendly entities (allies, presences, creatures) give a slight light (§5; DECISIONS §8.3, §15.1). |
| 2026-12-06 | The friends' light stays under Practice light; allies' black eyes are right; allies give light with their whole body. The eye halo is a little strong: lower it. Everything looks over-lit: ambient light a quarter lower on every floor. The Roots keep the iron brackets. No clipping anywhere: the chests' fixed. The art gate is the owner's, by hand. |
| 2026-12-06 | A sudden jump of light far away when walking toward a lit room: fixed (rooms fade at the edge of the held set, moods ease). The water was bright in the dark: it takes the room light now. Negative intentions, negative missiles and dark bombs give no light (also for performance); the white bomb is a light and its explosion a burst of light (§5). |
| 2026-12-06 | Moving things must take the light: dynamic light on the cubes, no shadows, as a graphics option (§3, Light on objects). |
| 2026-12-06 | Clean the cut "skirting" at the wall–floor joins of the Roots (the dirt strips): no dirt in the Roots; elsewhere dirt is flat, irregular stains (§4). |
| 2026-12-06 | Clipping at the top of the wall lamp's fixture, behind the flame (the soot blot and film in one plane): fixed. The odd things on the floor by a door of floor 2 (the dirt stains): dirt removed everywhere (§4). A block that starts to crack must take the light: the crack overlay takes the room light and the dynamic lights (§3). |
| 2026-12-06 | The cracks of a block behind a panel's hologram drew in front of it: they draw behind it now (§3, Cracks). |
| 2026-12-08 | The photo wall and the chakra map take the tutorial panels' projected look: one sheet builder for the three (§6, issue #601). |
| 2026-12-08 | Issue #619 (a request, not yet an owner ruling): in completely dark areas the player gives a subtle, warm, player-centred light that shows the blocks and objects within about one block, and nothing far away; the dark atmosphere stays. Built as the player's near light (§5) with the numbers above, for the owner to confirm. |

| 2026-12-09 | The main menu's actual starting room should retain the warm lighting seen in play; don't substitute a color filter or a different shot (#680). |

## 10. Performance

Rules: no scene lights on blocks; a fixed number of uniform slots per patch; no shader recompile when a light turns on or off; no per-frame allocation. Each new light layer is measured with its option off and on (`scripts/` capture with `?test`, software rendering is CPU-bound: report the relative cost) and the numbers are written here.

- **Dynamic lights** (2026-12-06, `scripts/dynamic-light-perf.mjs`, swiftshader on a loaded shared machine, 16 interleaved segments of 40 frames, off/on/off/on): base game, median frame 49.9 ms off, 50.0 ms on (+0.2 %; mean +2.7 %); with the Umbral study (now the room light), 66.7 ms off and on (0.0 %; mean +2.2 %). Inside the noise and under the 10 % limit. CPU per frame: `updateDynamicLights` 0.005 ms; 200 candidates through `selectLights` plus the uniform upload 0.03 ms. Not measured: the GPU cost of the 8-slot loop on real hardware, a phone above all. Recordings: `.local/recordings/dynamic-lights/`.
- **Room light** (2026-12-06, `TORCH=1 node scripts/dynamic-light-perf.mjs`, swiftshader, 16 interleaved segments): the first version (16 torches in one list, a local array indexed by room) doubled the software frame (+100 % in the Roots, +118 % on floor 5). Rewritten so a fragment evaluates only its own room's torches (4 slots per room, no dynamic index): still +78 % and +88 % in software, which renders every pixel on the CPU and makes any per-pixel work look huge. **On a real GPU** (the app's browser, RTX 3080, ANGLE D3D11, `renderer.render` + `readPixels` timed with the switch off and on, alternating): no difference at 777 × 995 (1.61 ms both); at 2331 × 2985 (7 Mpx) about +0.7 ms, so about +0.2 ms per 1080p frame. Not measured: a phone, where this could be several ms; the switch turns it off. Recordings: `.local/recordings/dynamic-lights/` (`perf-torch-f0`, `perf-torch-f5`).
- **Player's near light** (issue #619): one candidate, one loop over the held sources (at most a few hundred) a frame, no allocation, no uniform, no recompile. Not measured on a GPU; its cost is the same per-pixel loop the eight slots already run, with the light off in a lit spot (no candidate).
- **Eyes and friends' light:** one sprite per cold eye on one shared material; the friends add candidates to the dynamic lights' selection. Not measured.
- **Light on objects:** the same per-room loop on the few pixels objects cover. Not measured separately.
- **Holograms:** not measured. One textured quad and two additive quads per panel.


### Projected book panels and intentions (#213)

A negative intention makes the individual sheet less transparent in two increments, without darkening its ink. This is a shader alpha change, not a scene light. A positive intention opens the panel on an opaque background for reading; it does not change room illumination. The opacity is local to the mounted sheet and is reset when the displayed page changes or the sheet is remounted.

**2026-12-10, #718 — the western harbour's horizon.** For new G56 coastal journeys the full-coast sun elevation is 0.002 radians (formerly 0.090); its angular radius stays 0.074. The existing dome clips the disc across the horizon (0.004-wide soft band) and adds a warm, directionally weighted afterglow. The existing water reflection follows the same direction. No lights, passes, textures or per-frame allocations were added. Hardware frame time has not been measured. The westbound arc starts at a projected distance of 360 blocks from the tree axis (zenith fade-in), descends with smooth interpolation from 430 blocks, and meets the horizon 76 blocks before the village. A tapered west corridor and the existing exposure gate preserve the separate skies, terrain shading and fog.

### Isolated cave below the Shadow

Only the new realm uses the cave atlas, baked wall facets and black distance fog (`fog.ego`, 2–50 blocks). The two nearest blocks stay clear, nearby molten banks remain readable, and the longer tunnel disappears into black before the end of the minimum 64-block render window. Cave terrain has a .79 ambient multiplier; model-only cave scene ambient intensity is .96. Lava surfaces stay luminous and warm the surrounding surfaces with quadratic falloff over roughly six blocks, baked over a padded seam-independent field, fading vertically. It does not brighten the ice high overhead or add draw calls. No scene lights on terrain, bloom or flashing. Each visible 32-block strip draws one opaque mesh. See [the cave](../design/built/levels/EGO-CAVE.md).
