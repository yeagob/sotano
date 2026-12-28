# Imagination beings · Prism

[Coordination #1315](https://github.com/yeagob/sotano/issues/1315) · [01L catalogue](../CATALOGUE.md) · [Reference](../reference/README.md)

One art lane owns all 13 IDs on `feature/imagination-transcendence-art-a`, based on develop `1bebbbaa71f11746674d51b002962c6d1b923f2f`. The former A and B split no longer applies. Santiago approved all 13 forms on 2026-12-28. Integration into develop still needs a separate approval, through the joint behavior PR.

## Roster

| ID | English | Spanish | 01L calls / triangles | Prism calls / triangles | Status |
|---|---|---|---:|---:|---|
| bubbler | Bubbler | Burbujeador | 8 / 212 | 2 / 734 | Approved |
| chirper | Chirper | Grillo de sótano | 9 / 242 | 2 / 472 | Approved |
| cinderwalker | Cinderwalker | Caminaceniza | 7 / 234 | 2 / 864 | Approved |
| delver | Delver | Excavador | 7 / 246 | 2 / 816 | Approved |
| drifter | Drifter | Flotador | 7 / 216 | 2 / 762 | Approved |
| ferryback | Ferryback | Llevadora | 8 / 240 | 2 / 1204 | Approved |
| huddler | Huddler | Apiñado | 7 / 214 | 2 / 876 | Approved |
| inkmite | Inkmite | Ácaro de tinta | 6 / 192 | 2 / 502 | Approved |
| leafling | Leafling | Hojita de luz | 4 / 218 | 2 / 566 | Approved |
| mossling | Mossling | Musguito | 7 / 240 | 2 / 866 | Approved |
| rootling | Rootling | Raicilla | 8 / 230 | 2 / 758 | Approved |
| star-mite | Star-mite | Ácaro estelar | 8 / 220 | 2 / 710 | Approved |
| wonder | Wonder | Maravilla | 11 / 238 | 2 / 584 | Approved |

Counts come from the paired studio. A Prism form is one opaque mesh and one additive mote mesh.

## Contract

- One factory per ID in `src/content/creatures/transcended/<id>.ts`, returning `{ group, dispose }`. Feet at the origin, front +Z, world blocks.
- Bounds stay within one texel of the 01L form on every side. The hitbox belongs to the runtime.
- Geometry and materials are private to each instance. No point lights, rigs or per-frame animation.
- Both materials are `MeshBasicMaterial` with `onBeforeCompile` and `customProgramCacheKey`. The dissolve must chain both hooks.
- The 01L assets stay untouched. The behavior lane owns progress, reward, ascent, renderer and registration.

[imagination-prism.test.ts](../../../../tests/imagination-prism.test.ts) checks the roster, bounds, connection, coplanar faces, cost and disposal.

## Review tools

- `node docs/art/light-01l/transcendence-a/study.mjs [ids] [--movie]` renders 01L and Prism side by side from seven angles.
- `node docs/art/light-01l/transcendence-a/room.mjs [ids] [--phone]` swaps the visuals of real spawns in rooms of a real run, with each floor's own light.

Set `CHROMIUM_PATH` to use an installed Chromium.
