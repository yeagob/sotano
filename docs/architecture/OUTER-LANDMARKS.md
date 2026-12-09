# Outer landmark integration

Up: [Levels](LEVELS.md) · Player-facing design: [Outer landmarks](../design/built/levels/OUTER-LANDMARKS.md)

## Module contract

Landmark modules return `OuterLandmarkPlan` defined by `src/world/outer-landmark.ts`: one `Structure`, one entrance coordinate and a readonly sequence of 1–3-key chest anchors. World X/Z are integral block coordinates; `d` is an integer offset from `SURFACE_Y`. The entrance is the walkable foot cell. `Structure.at(x,d,z,ground)` returns a material, including deliberate AIR to carve; `-1` leaves base terrain alone. Bounds are inclusive and include every changed cell.

Chest IDs use the fixed `port:`, `desert:`, `mountain:` or `ice:` prefix. IDs and cells cannot repeat, can never be reused for a different chest within a generator, and must be within structure bounds. Units both above and below each chest need enough dry space for the lid and the character; include a fully solid supporting voxel. The plan reserves the cell without placing furniture or a duplicate chest model. The adapter writes the chest block into the same plan the chunk renderer and the terrain's base oracle use. Actor systems belong to their own modules and gate on `terrain.biomes.outerLandmarks?.port` or `?.ice` (not the current version number).

`Mountains` accepts a constructor-time factory and passes its deterministic noise seed, tree center, existing village and temple locations, and a height-only sampler in relative coordinates. It attaches plans before caching the first chunk. Port and mountain plans replace the corresponding baseline village and temple; the ice and desert plans add their own bounds. The four modules cannot overlap their claimed footprints. The baseline terrain cancels none of these features by itself: `outerLandmarkFactoryForRun` is the only composition hook and is disabled in this scaffold.

## Lifecycle and recoverability

- `Game.begin` walks the canonical IDs once. It uses the same `ChestView`, proximity check, lock event, key deduction, discount, fall/ejection and removal as a dungeon chest. An extra voxel ray prevents exterior chest hits through solid walls. Worm crack and burrow writes do not remove an unopened chest's support cell.
- Ordinary chest loot and flasks use separate chest-ID forks: `('outer','chest',id)` and `('outer','chest',id,'flask')`. Chest luck and the item's existing pool rules still apply. Opening one chest cannot advance the ordinary dungeon loot stream.
- `things.chests` stays in the original dungeon activation order. `things.openedOuterChests` is an optional sparse array of stable IDs; absence means none opened (and is the exact legacy encoding). No failed proximity check is serialized for these surface chests. Restore applies the saved voxel/terrain log, removes the visual of each opened ID, and clears any leftover formula chest, but keeps later player-placed terrain. Pending loot keeps the same original calm-save guard.
- No new global setting, metadata, on-disk schema number or production generator is added here. The final integration must activate a distinct generation with exact v50 and v51 replay and its own golden tests. Composition must prove placement and walking paths in all landmark modules; this branch exercises a synthetic, explicitly injected landmark and the unchanged legacy path.
