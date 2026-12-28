---
name: sotano-lighting
description: How light works in The Roots and how to change it. Use it EVERY time anything touches light - room light and shade on any floor, the mood of a floor, fires, torches, lamps, flames, light pools, halos, glows, emissive texels, the light of practices or intentions, dynamic lights, holograms and self-lit panels, darkness levels, face shade, ambient occlusion, corners and seams of light, graphics options for light, or the frame cost of any of these. Keeps docs/art/LIGHTING.md (the living lighting document, highest priority) true in the same change. Also use sotano-art (anything visible), sotano-feature (quality bar), sotano-docs and sotano-recordings (captures).
---

# The Roots lighting skill

The record of what exists, with every number and file, is [docs/art/LIGHTING.md](../../../docs/art/LIGHTING.md). Read it before you touch light. **Every lighting change updates that file in the same change** (owner, 2026-12-06: highest priority): the built section with its numbers and code, the decided section, and the owner's dated ruling in §9. If the file and the code disagree, fix the wrong one and say so.

## 1. Rules (binding)

1. **No scene lights on blocks.** Blocks, doors and dressing are `MeshBasicMaterial`. A `PointLight` lights nothing on them. Light is baked (vertex colour), added in a shader patch from a fixed number of uniforms, emissive texels, or additive quads (pools, halos, beams).
2. **Every light has a visible source** in the world: a flame, a seed, an intention, a practice. No glow from nowhere (that is why the doorway arch glow was removed).
3. **Warm is the player's, cold is the projections'.** Use `light.core`, `light.hot`, `light.gold`, `light.ember` for any light the player owns or reads, holograms included. Colours only from `src/content/palette.ts` tokens.
4. **Shade first, then light.** A lit room is dark with a source in it. The owner tunes darkness in small steps: change a floor's `ambient` in `FLOOR_MOODS` by hundredths, not tenths.
5. **Continuity.** Two faces meeting at a seam must take the same light on both sides. In a room, use the bent normal and soft shade of `src/render/room-light.ts`; never light by the raw face normal near a room's surfaces. A cube in the open keeps its own face normal and its form.
6. **Gentle.** No flicker, pulse or sweep faster than 3 Hz; no flash; decorative motion stops under reduced motion (`prefersReducedMotion`).
7. **Compose.** A shader patch keeps the material's earlier `onBeforeCompile` and `customProgramCacheKey` (see `RoomLight.attach`). Add light that must survive the room's shade after `color_fragment` processing, at `opaque_fragment` (see `dynamic-lights.ts`).
8. **Cheap and optional.** Fixed slot counts (no recompile when a light turns on), no per-frame allocation. A light layer that costs frame time gets a graphics option (keyboard, pad, touch: sotano-controls; both languages: sotano-i18n; saved: sotano-persistence) and is measured off and on; write the numbers in LIGHTING.md §10.
9. **Light never changes the world.** No block written, no collision, no seed stream read: placement by a hash of the room's id, so no seed pin moves.

## 2. Where things are

| Thing | Code | Test |
|---|---|---|
| Baked face shade, AO, element glow | `src/world/mesher.ts` | mesher tests |
| Room light (every floor), moods, bent normal, soft shade | `src/render/room-light.ts` | `tests/room-light.test.ts` |
| Lamps, sconces, pendant, pools, soot | `src/render/room-dressing.ts`, `src/render/dressing-plan.ts` | `tests/room-dressing.test.ts` |
| Flame motion and gusts | `src/render/torch-motion.ts` | `tests/torch-motion.test.ts` |
| Dynamic lights (practices, intentions) | `src/render/dynamic-lights.ts`, `Game.updateDynamicLights` | `tests/dynamic-lights.test.ts` |
| Light options | `src/game/settings.ts`, `src/game/hud.ts` | `tests/settings.test.ts` |
| Tutorial holograms | `src/render/panel-holo.ts`, `Tablets.makeSlot` | `tests/room-light.test.ts` |

## 3. How to check a change

1. `npm run typecheck` and the tests above.
2. Capture: `node scripts/roots-light-study.mjs --more --door` (the Roots) and `node scripts/room-light-captures.mjs` (other floors, held and cleared rooms, `?lighting=classic`); fixed seed `4EAAAZGP`, recorded under `.local/recordings/` per sotano-recordings. Add `--classic` or `?lighting=classic` for the old light. Compare with the previous capture side by side, the same views.
3. Look at: the corners of each room (left and right of the treasure turn), cubes standing on the floor, the doorway's jambs and lintel, the panels, the flame and its pool. Check greyscale for the chest and the practice (they must still be found).
4. If the change has a cost, measure off and on and write it in LIGHTING.md §10.
5. Show the owner the captures; append their ruling to LIGHTING.md §9 and the lesson to the feedback log below.
6. For title light, run `node scripts/title-lighting-check.mjs` against Vite (default port 4211, `MENU_TEST_URL` overrides). Compare the same seed, view and zero world time with the real New Game button; also test a real saved run with the preview delayed or unavailable.

## 4. Feedback log (append, newest last)

- **2026-12-06** — The Umbral light is close to what the owner wants: change darkness in small steps. Corners must not cut (fixed by the bent normal). Cubes on the floor must take light like the walls. Remove light without a source (the arch glow). Practices and intentions give light, optional. Panels: first an LED-like rim light, then elegant warm holograms projected from a root's seed. Keep a lighting document and this skill current with every detail.
- **2026-12-06** — "Extend it to every floor now": the room light is general (`room-light.ts`), torches in every room are the main light, darkness everywhere below the surface, a mood per zone. Fires burn at half in a held room so a fight stays readable. Enemies' eyes glow a little so they can be found in the dark; friendly beings give a slight light. Show captures of several floors, not only the Roots.
- **2026-12-06** — The darkest samples are liked best: lean dark rather than light (every floor −0.02). Holograms get a small life: a rare soft dip, a faint grain and line, nothing fast. Moving things must take the room's light (no shadows), behind a graphics switch; a light that stops at the blocks makes every object look pasted on. Watch for coplanar faces in fixtures (the emitter's glow fought the root) and for decorations that read as a cut object (dirt strips with square ends looked like a broken skirting). Software rendering exaggerates per-pixel cost: measure on the real GPU too.
- **2026-12-06** — Still over-lit after −0.02: the owner asked for −25 % ambient. Lean dark in bigger steps when the owner says "over-lit". Halos that read as strong are cut by a third. A friend gives light with its whole body (a soft emissive over every part), not only a point light. No clipping anywhere: check fixtures and props for coplanar faces of different materials (`tests/chest-faces.test.ts` is the model).
- **2026-12-06** — Every overlay drawn on a lit thing must take the same light: the crack overlay of a breaking block glowed in the dark until it was attached to the room light. When a new mesh or material appears in the world, ask whether it is lit; persistent materials (built once per page) are attached once, since `attach` skips what it has patched. Thin decals against a wall need a clear gap from each other, not only from the wall (the soot film and blot in one plane flickered). Decorations that read as foreign objects (dirt strips) are removed rather than tuned.
- **2026-12-06** — See-through layers need a fixed order, not distance sorting, when one mesh holds many far-apart instances (its origin is the world's): the crack overlay drew over the Roots' holograms until it was given `renderOrder` −2. When adding a transparent layer, place it in the order: cracks −2, holograms −1, sheets 0, water 2.
- **2026-12-09** - The real starting room behind the menu must have the same warm light as play. Camera-dependent lighting belongs to drawing: prepare the old authored fixtures at zero elapsed time for New Game and the saved Continue still; no colour filter or gameplay tick (#680).
- **2026-12-26** — #1281: check creature brightness in a seeded run through Play, with natural spawns, growth, the player's camera and all live light slots. Detached material studies alone missed the in-play brightness complaint.
- **2026-12-27** — #1299: a phone has no quality for shade and torch light. On touch devices give one even, comfortable ambient (`RoomLight.even`) and keep the dark for PC. Check every light change inside a pit on a phone, not only across a room.
