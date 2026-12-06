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
| Umbral room light | Shader patch: darkens the room, adds its fixtures' light by distance and facing | `src/render/umbral-light-study.ts` (§3) |
| Dynamic lights | Shader patch: up to 8 moving lights (practices, intentions, missiles) | `src/render/dynamic-lights.ts` (§5) |
| Emissive | Flame boxes, seeds, cores: the token's own colour, no shade | `Batch.box(..., lit = true)`, `src/render/room-dressing.ts` |
| Pools and halos | Additive soft quads on a wall or floor | `src/render/room-dressing.ts`, `src/render/panel-holo.ts` |

Patches compose: each keeps the material's earlier `onBeforeCompile` and `customProgramCacheKey` and adds its own. The order matters only where noted: the umbral patch rewrites `diffuseColor` after `#include <color_fragment>`; the dynamic lights add to `outgoingLight` before `#include <opaque_fragment>`, so the room's shade never swallows them.

## 3. The Umbral room light (built as a study, floor 0)

Turned on with `?lighting=umbral` (not in the sandbox). It lights the three rooms of the opening composition: the hall (`roots-hall`), the Sanctuary (`roots-gift`) and the way down (`roots-door`). Code: `UmbralLightStudy` in `src/render/umbral-light-study.ts`, the fixtures in `src/render/room-dressing.ts` (`rootsSconce`, `sanctuaryPendant`, `STUDY_ROOMS`), wired in `src/game/game.ts`. Capture: `node scripts/roots-light-study.mjs --umbral [--more] [--door]`.

**Sources.** Five slots (`vec4 position + energy`): one sconce in the hall, the Sanctuary's pendant (counted 2.6×) and two sconces, one sconce on the way down. Each room is a masked box (`studyBounds`, soft 1.2-block edge), so a room's light does not leak into the next one except through its doorway.

**Per fragment, inside a lit room:**

1. `surfaceNormal` from the screen derivatives of the world position (a flat face's true normal).
2. **Bent normal** (2026-12-06): the face's normal plus the normal of every other surface of its room (four walls, floor, ceiling), each weighted `1 − smoothstep(0, UMBRAL_BEND, |distance to that plane|)`, `UMBRAL_BEND` = 1.6 blocks. Two faces meeting at a seam get the same bent normal on the seam, so **corners, wall–floor and wall–ceiling joins take the same light on both sides**. A face more than 1.6 blocks from every room surface (a cube in the open) keeps its own normal and its form.
3. **Soft shade** (2026-12-06): the mesher's per-face shade is divided out and replaced by `softShade(bent) = 0.8·x² + 0.65·z² + (y > 0 ? 1.0 : 0.5)·y²`. On a cardinal normal it equals the baked value; across a seam it blends. AO stays. Applied only to the chunk material (`attach(material, baked = true)`, define `STUDY_BAKED`).
4. **Shade:** the room's colour × `UMBRAL_AMBIENT` = **0.15** (was 0.18; owner 2026-12-06: "a little more darkness, but little").
5. **Each flame's pool:** `energy × (0.25 + 1.35 × facing) × (1 − smoothstep(13, 57, d²)) / (1 + 0.22 d²)`, facing from the bent normal. The added colour is `pool × (albedo × 2.3 + √albedo × 0.54)` tinted 87 % toward `light.ember`.

**Fixtures.** A root-bark sconce holding a fired-earth oil cup (texel steps), a pendant cup hung on two roots in the Sanctuary (plus one short `PointLight` for the chest and its keeper, which are Lambert), wall lamps elsewhere (DECISIONS §15). Flames move with `TorchMotion` (`src/render/torch-motion.ts`): a breath under 3 Hz, and a gust when the player runs past (direction kept as it dies). The pool's energy follows the flame.

**Not yet:** the study is hard-wired to three rooms and five sources on floor 0. Making it general (any room, any floor, a light per fixture) is §8.

## 4. Fixtures and their light (built, DECISIONS §15)

Wall fire lamps in dry rooms: dark until the room is cleared, then a 0.7 s ramp (warm light is earned). Light pool: two additive discs of `light.ember` (wall, floor). Soot above, dirt along joins, moss in damp corners. Placement is a hash of the room's id; it never moves a seed pin. Lamps keep clear of every wall panel and its reading margin (`clearsWallPanels`).

## 5. Dynamic lights: practices and intentions (built, DECISIONS §15.1)

`src/render/dynamic-lights.ts`: eight uniform slots, chosen each frame from every candidate by energy over distance (`selectLights`, preallocated, no per-frame allocation). Practices light in their own colour (radius 3, energy 0.55, a 0.5 Hz breath); intentions in their shell colour (radius 3.5, fade in 0.4 s, out over their last second); Dr. Launcher missiles in gold or ember. Added late to the outgoing colour, faces turned away at 35 %, no shadows. On the chunk material of every realm and on doors.

**Graphics options** (Graphics page, saved in `the-roots.settings`): **Practice light** / *Luz de las prácticas* and **Intention light** / *Luz de las intenciones*, both on by default. A switched-off kind adds no candidates. Performance measurements: [§10](#10-performance).

## 6. The tutorial panels: holograms on the wall (built, first pass)

Owner, 2026-12-06: the panels are **elegant holographic sheets projected onto the wall**, a technology where the natural and the made meet; first asked as a self-lit edge (an LED border, soft, elegant, subtle) and a less game-like look, then as holograms. Code: `src/render/panel-holo.ts`, used by `Tablets.makeSlot` in `src/render/tablets.ts`. The canvas is the same limestone slab and layouts (PANELS §1–4): only how it is lit and shown changed.

- **The emitter:** a short root grows out of the wall `SEED_DROP` = 0.55 blocks under the sheet, comes forward `SEED_OUT` = 0.14 and splits into two tips that cup a **seed of light** (`light.core` in `light.hot`, emissive). The seed throws a faint warm **beam** (an additive fan on the wall, `BEAM` = 0.1 at the seed, nothing at the sheet's edge).
- **The sheet:** the canvas tinted 55 % toward `light.core`, lit from its rim: `HOLO_FACE` 0.6 at the centre + `HOLO_RIM` 0.3 at the edge, falling off over `HOLO_REACH` = 90 px (`holoLight`). Its opacity follows its own light, as a projection does: the pale page at `HOLO_ALPHA` 0.8, the ink at `HOLO_INK_ALPHA` 0.5, so the wall shows through where no light falls.
- **The rim:** a thin line of `light.core` on the inner edge of the slab's border, and short corner brackets just outside it. This is the "LED border" of the first request.
- **Motion:** fine scan lines (period 6 px, depth 5 %) and one slow warm sweep down the sheet every `SWEEP_PERIOD` = 7 s (0.14 Hz). Under reduced motion the sweep stands still.
- **Halo:** an additive soft rectangle of `light.hot` at `HALO_OPACITY` 0.1 spilling 0.42 blocks round the sheet onto the wall.
- **Warm, not cold.** The usual hologram is cyan; here it would be a projection's colour. The sheet is the player's light.
- **Superseded the same day:** a wooden frame with pegs and a weathered stone face (a "board someone placed there"). Kept here as the alternative if the holograms are dropped.

**Open:** the page stone, chakra wall, mastery stone and photo board still use the plain slab; the hologram on the panels' second layout (`easy`) was not captured; legibility on a phone not checked.

## 7. Removed

- **Doorway arch glow** (`src/render/arch-light.ts`, a warm gradient on the `frame` and `goldframe` tiles round the threshold): removed 2026-12-06 at the owner's request. It was light with no source, and the room light now does its job.

## 8. Decided or proposed, not built

- **Fixtures by depth** (floor 0 root sconce, floor 1 iron staple, … floor 9 lead socket) and **boss traces in the architecture**: [ROOM-LIGHT.md](../design/not-built/levels/ROOM-LIGHT.md).
- **General room light:** the Umbral model for every room of every floor, one source per fixture, the shade level per floor (`FloorLook`), as a graphics option with a fallback to today's light. Needs: a per-room light table in uniforms or a texture, the bent normal from each room's own box, and a frame-time budget on phones.
- **Block light flood fill, lantern, flash lights, the clear wave** (DECISIONS §5.1–5.2): decided, not built as written.
- **Owner to confirm** (DECISIONS §15): every lamp unlit until its room is cleared on every floor; "damp" rooms; soot strength on the lightest walls; each dynamic light's strength.

## 9. Owner rulings on light (newest last)

| Date | Ruling |
|---|---|
| 2026-12-06 | The Umbral lighting and torch placement are liked. A little more darkness, but only a little (ambient 0.18 → 0.15). |
| 2026-12-06 | Remove the doorway arch light: too intense, a light that should not be there. |
| 2026-12-06 | Floor cubes must take the light like the walls (same gradient); every corner must keep the light continuous (the left corner of the treasure turn cut, the right one did not). Built: bent normal and soft shade (§3). |
| 2026-12-06 | Practices give light and intentions light dynamically, if the cost is low; both can be turned off in the graphics options; measure performance. |
| 2026-12-06 | Tutorial panels: a soft, elegant, subtle light border that lights what is inside; then: elegant holographic panels projected on the wall, natural and technological at once (§6). |
| 2026-12-06 | This document and the `sotano-lighting` skill exist and are kept up to date with every lighting detail, at the highest priority. |

## 10. Performance

Rules: no scene lights on blocks; a fixed number of uniform slots per patch; no shader recompile when a light turns on or off; no per-frame allocation. Each new light layer is measured with its option off and on (`scripts/` capture with `?test`, software rendering is CPU-bound: report the relative cost) and the numbers are written here.

- **Dynamic lights** (2026-12-06, `scripts/dynamic-light-perf.mjs`, swiftshader on a loaded shared machine, 16 interleaved segments of 40 frames, off/on/off/on): base game, median frame 49.9 ms off, 50.0 ms on (+0.2 %; mean +2.7 %); with `?lighting=umbral`, 66.7 ms off and on (0.0 %; mean +2.2 %). Inside the noise and under the 10 % limit. CPU per frame: `updateDynamicLights` 0.005 ms; 200 candidates through `selectLights` plus the uniform upload 0.03 ms. Not measured: the GPU cost of the 8-slot loop on real hardware, a phone above all. Recordings: `.local/recordings/dynamic-lights/`.
- **Umbral study and holograms:** not measured yet. The study adds one face-normal derivative, a six-plane bend and five pools per fragment in three masked rooms; the hologram one textured quad and two additive quads per panel.
