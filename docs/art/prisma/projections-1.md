# Prisma · projections, rooms 1–4 (lane P1)

[Issue #1375](https://github.com/yeagob/sotano/issues/1375) · `feature/1375-prisma-p1` · base `d0d63dbf` · Sol 6.2

The existing form opens to a different way of being. It is the same creature at every step: the 01L roles, silhouettes, eyes and joint intent remain. The original Sol Distracción geometry is this lane's texture and shape reference. The shared renderer supplies facets, progressive joy, visible particles, a reversible mask and the fully crystalline finale; this lane owns the compatible art data only.

| ID | Crystallization read |
| --- | --- |
| distraction | The original dark mask remains. Amethyst spark banks resolve out of the scatter; the fine smile and eyes reveal interest, not agitation. |
| autopilot | A glass dial replaces a dull rim; amber key tips remain bound to the wind-up. The machine is awake, not discarded. |
| avoidance | Facets cross the lid, not the eyes. The blue hatch becomes a shelter one can leave. |
| craving | A green chalice with a clear rim, not a dripping mouth. The moving jaw keeps the contour; the arm holds a cool drop. |
| critic | The folios read as glass leaves. The quill gains one clear tip and the eyebrows relax rather than glower. |
| doubt | The question hook becomes a clear, articulated curve; its gem at the hinge reads as curiosity. |
| impulse | A frosted circuit keeps the spring, coil and charge, and throws readable glints from its edges. |
| panic | Warm copper survives inside a cool lantern: its pressure still moves the half-shell and pulse remains visible. |
| procrastination | Parcel seams turn into a violet ribbon; the lifted eyelid leaves room for a brighter look without losing the pose. |
| procrastination-b | A smaller amber clasp confirms the same language of parcels. The animated pile does not detach. |
| procrastination-c | The final small excuse becomes an opened seal with a light crystal notch; the brass feet still walk. |
| alarm | A ringing copper bell with a fine blue rim. The alert is still readable without depending on its color. |
| comparison | A blue glass frame unites the two faces; both may smile without covering the real figure. |
| gloom | Slate cloud shapes stay recognizable; the water is clear, and relaxed brows leave space for the eyes. |

## Ownership and checks

- Scope: `src/content/prisma/projections-1.ts` exports fourteen independent model/tint pairs, and `tests/prisma-projections-1.test.ts` checks IDs, original rig slots, eyes, existing emitters and bounds.
- No changes to factions, health, loot, move timing, world generation, saves, finale or runtime lighting from this lane. No merge or deploy.
- The moving pass must retain the valves, pivots, foot cycle and moving tells at 0/25/50/75/100% and on reverse. Use the actual 01L renderer and room lighting; the dress rehearsal does not assert live conversion or the finale.
- QA for particle cost, fog, frost, Shadow and the finale belongs to the integrated #1375 branch. Lighting ledger and changelog accompany that change, not the independent art patch.
