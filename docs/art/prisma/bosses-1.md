# Prisma · Bosses J1

[Issue #1375](https://github.com/yeagob/sotano/issues/1375) · `feature/1375-prisma-j1` · Develop base `d0d63dbf` · Sol finish reference `d300f28c`.

These seven 01L bosses gain a visual-only crystal finish as the player's positive intention reaches them. The front retains its eyes and silhouette. Each moving facet remains part of its original pose. The crystal form still recognises its own story: Resistance is still a door, it no longer has to keep everyone out. No behaviour, stats, telegraphs, collisions, loot, seed or save rules change. The shared renderer, owner expressions, particles and integration are outside this lane.

| ID | Crystalline treatment | Tracked rig |
|---|---|---|
| `resistance` | Owner-selected Sol aquamarine frame, layered doors, deep dark lock and small reflective steps beneath the lintel. | Lock, lintel and both legs |
| `inertia` | Jade sediment and cultivated crystal growth: calm movement is possible without losing the moss and its bud. | Cap, brows and sprout |
| `insatiable` | Violet glass and brass bowl, the stored meal faceted into sea-glass and amethyst. | Mouth and meal |
| `downpour` | Blue cloud, layered cool edges, glinting crown and rain with the same storm silhouette. | Crown, tear and bolt |
| `hoard` | Coloured glass cargo, saturated binding, and a brighter upper load without covering the face. | Crate, roll and load |
| `overwhelm` | Deep blue wave with a pale crystalline foam curl; the boat stays paper. | Crest and boat |
| `threshold-guardian` | Cut limestone columns and frost-blue cut facets with a polished grate, arch and hand. | Gate and hand |

Rendered evidence and integration state are recorded in #1375. Tests verify all seven IDs, palette, sockets and part/parent/joint presence, bounded geometry, no additional emissive model parts, and matching original joint transforms through 180 frames per boss.

## Lane verification

The 01L and Prisma rigs reproduced matching joint transforms through 180 frames per boss (15 focused tests, with typecheck). The real WebGL renderer drew 12 checkpoints per boss in a controlled studio. In forward and reverse, the stock joint animation continued, with the reveal mask and sparks on intermediate frames; three extra angles covered the full crystal state. Zero page and GL errors. At the 100% sample, model plus studio ground geometry ranged from 326 to 498 triangles, 7 to 20 WebGL draw calls. The plate is a material check, not battle footage or final expression QA. Live combat, expressions under game lighting, and the ascent are integration checks.

## Joy refinement (2026-12-30)

The owner's second review asked for clear happiness in every crystalline boss, including without sparks. The seven full finishes now use enlarged paired eye seats so the shared progressive happy arch is readable. The layered door remains a door; its raised brows and wide smiling eyes carry the expression. Inertia has open, lifted jade brows and a three-segment smile. The Insatiable's eyes sit over its bowl-mouth and the teeth recede into a satisfied upward grin; the jaw and meal still move. Downpour's brow lifts, its long tear becomes a small crystal drop, and the cloud smiles. Hoard, Overwhelm and Threshold Guardian each have a visible upturned mouth cut into their face, not a generic floating decal. All changes are confined to the Prisma variant; the original 01L is unmodified. The shared conversion controls when these facial details become visible and how the eyes ease with polarity.
