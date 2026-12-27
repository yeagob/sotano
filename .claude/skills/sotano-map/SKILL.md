---
name: sotano-map
description: Route changes to places, castle approaches, Tree stories, Sky halls or dungeon rooms through the corner and expanded maps. Covers coordinates, legend, performance, discovery and Continue.
---

# World maps

Design: [HUD](../../../docs/design/built/feel/HUD.md); [Star Map](../../../docs/design/built/levels/giant-tree/STAR-MAP.md). Make one routing decision and reuse it for both sizes. Rendering a new map must never change gameplay, save data or seeded draws.

| Place | Source of truth | Checks |
|---|---|---|
| Port/ice/mountain/desert, inside and outside structures | `Game.exteriorMapZone`, `outer-local-map.ts`; the saved world's authored bounds and semantic biome | Approach on foot, cross the doorway, walk upstairs or below the pier, break or place a wall and Continue. No compass sign guesses. |
| Giant Tree | `Game.roundMap`; actual story and tree plans | Every story including foot, branches, leaves and stars; upward and downward transitions. |
| Sky | Sky deck and guardian halls 1–5 via round map; no chart at Totality | Cross each boundary both ways. Expand the map at the summit; do not show Crown. |
| Dungeon | Existing floor grid and constellation | Seen rooms only, secrets only when revealed; preserve cartographer, fog, tunnels, portals and crown discovery. |

Outer maps sample body height (+Z south, +X east). Bright tiles are supported, walkable squares; faint tiles obstruct movement; dark tiles lack support. Do not query reward/creature registries to paint the map. In-place turning must not resample collision; remap immediately on zone change. Refresh dig/build changes, including old-world Continue, without permanently caching procedural terrain. Keep the expanded map legible in phone landscape and the same orientation as the corner map. The places a guide revealed (`Game.outerMarks`, `guides.ts`, #1283) are static marks: a square for a castle, a small house for a home, held at the edge when far.

Run `npx vitest run tests/{minimap,outer-local-map,round-map,star-map}.test.ts`; compare the corner and expanded UI at real authored points and old-generation seeds rather than relying only on mocks.

Issue #759: the corner map size setting and the expanded map's zoom are separate. The corner map has no new loot layer. At close zoom, the dungeon's expanded map groups uncollected, actually spawned ground pickups by type and visited room using current floor coordinates. Never query closed chest contents, renderer visibility or hidden room rewards; scope to the current floor and use the persisted visited-room records. Keep previously visited rooms reachable from the close-up inspector and preserve the desktop and touch size defaults independently.
