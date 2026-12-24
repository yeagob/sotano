# 01L · active catalogue

[Issue 1259](https://github.com/yeagob/sotano/issues/1259) · [Working branch](https://github.com/yeagob/sotano/tree/feature/1259-light-distraction) · [Draft 1260](https://github.com/yeagob/sotano/pull/1260) · [Frozen references](reference/README.md)

**67 IDs** from the three [bestiary](../../design/built/bestiary/README.md) families. 40 projections, 14 bosses, 13 Beings of Imagination. **49 pending, 9 reserved, 9 awaiting owner, 0 visually approved, 0 integrated.** The owner asked on 2026-12-24 to keep each lane moving to its next IDs without waiting for the previous approval. Approval still precedes integration.

Work down this list in parallel by family. The canonical branch and this catalogue are the shared record. The first three are the original studies. Then sort by first floor and stable ID. Shared states: Pending → Reserved → Proposed (WIP) → QA → Awaiting owner → Approved → Integrated. Tick the box only after integration. Each completed row must link its branch, commit, PR and evidence. The reference column is the original bestiary plate, which can predate the current model. Source code controls.

Locations reflect normal descent rosters, boss zones and creature life ranges, including the floor-zero roots. Procrastination children are actual split forms, never floor 99 encounters. The table excludes presences, exterior fauna, sky herds and guardians, which have separate registries. Shared art variants are tested per ID, not counted as additional encounters. Names below follow the Spanish game catalogue.

## Active records

One record per reserved ID. Only the integrator writes this table. An ID is free for another environment only when it is absent here.

| ID | Family | Owner | State | Base SHA | Checkpoint SHA | Paths | Viewer revision | Clipping QA | Tests | Approval | Next action |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `distraction` | Projection | Projections lane | Awaiting owner | `9542f595` | `d3d52e3d` + integration | `src/content/enemies/distraction-light.ts`, `tests/light-01l.test.ts`, `tools/creature-viewer/qa/distraction.mjs` | V2 built, not on the Site | Six faces, seams, turns, poses, tiers and coats reviewed. Shell steps and the eye halo no longer cut either eye side | Focused green. 5 calls, 168 triangles (base 5, 98) | None | Owner review |
| `resistance` | Boss | Bosses lane | Awaiting owner | `9542f595` | `2665d7e3` + integration | `src/content/bosses/resistance-light.ts`, `tests/resistance-light.test.ts`, `tools/creature-viewer/qa/resistance.mjs` | V2 built, not on the Site | Six faces, sockets, lock, feet, stride and states reviewed. Feet rebuilt | Focused green. 13 calls, 226 triangles (base 10, 100) | None | Owner review. Phase 2 moves not observed |
| `chirper` | Imagination | Beings lane | Awaiting owner | `9542f595` | `0fa5f279` + integration | `src/content/creatures/chirper-light.ts`, `tests/chirper-light.test.ts`, `tools/creature-viewer/qa/chirper.mjs` | V2 built, not on the Site | Six faces, sockets, wings, knees and states reviewed. The game never moves wings or jaw, so the viewer no longer does | Focused green. 7 calls, 222 triangles (base 6, 72) | None | Owner review |
| `autopilot` | Projection | Projections lane | Awaiting owner | `96ccb983` | `35915fdb` | `src/content/enemies/autopilot-light.ts`, `tests/autopilot-light.test.ts` | V2 built, not on the Site | Six faces, turns, eyes, walk, charge, tiers, ally, frost and hit reviewed | Focused green. 7 calls, 244 triangles (base 5, 142) | None | Owner review. Legs now follow the existing walk cycle |
| `avoidance` | Projection | Projections lane | Awaiting owner | `96ccb983` | `a304f692` | `src/content/enemies/avoidance-light.ts`, `tests/avoidance-light.test.ts` | V2 built, not on the Site | Six faces, turns, eyes, emerge, aim, peek, tiers and coats reviewed | Focused green. 5 calls, 174 triangles (base 5, 94) | None | Owner review |
| `craving` | Projection | Projections lane | Awaiting owner | `96ccb983` | `4b1eab3d` | `src/content/enemies/craving-light.ts`, `tests/craving-light.test.ts` | V2 built, not on the Site | Six faces, turns, eyes, inhale, tiers and coats reviewed | Focused green. 8 calls, 248 triangles (base 8, 144) | None | Owner review. Ask whether it reads as a cup or as a troll |
| `inertia` | Boss | Bosses lane | Reserved | `96ccb983` | None | `src/content/bosses/inertia-light.ts`, `tests/inertia-light.test.ts` | None | Pending | Pending | None | Design proposal |
| `insatiable` | Boss | Bosses lane | Reserved | `96ccb983` | None | `src/content/bosses/insatiable-light.ts`, `tests/insatiable-light.test.ts` | None | Pending | Pending | None | Design proposal |
| `downpour` | Boss | Bosses lane | Reserved | `96ccb983` | None | `src/content/bosses/downpour-light.ts`, `tests/downpour-light.test.ts` | None | Pending | Pending | None | Design proposal |
| `mossling` | Imagination | Beings lane | Awaiting owner | `96ccb983` | `d449fa67` | `src/content/creatures/mossling-light.ts`, `tests/mossling-light.test.ts` | V2 built, not on the Site | Six faces, turns, eyes, rest, frost and hit reviewed in the viewer and the sandbox | Focused green. 6 calls, 214 triangles (base 5, 60) | None | Owner review |
| `rootling` | Imagination | Beings lane | Awaiting owner | `96ccb983` | `6c9d229d` | `src/content/creatures/rootling-light.ts`, `tests/rootling-light.test.ts` | V2 built, not on the Site | Six faces, turns, eyes, stride, frost and hit reviewed. Feet no longer cut the floor | Focused green. 7 calls, 212 triangles (base 6, 72) | None | Owner review. Ask whether the front root reads as a trunk |
| `wonder` | Imagination | Beings lane | Awaiting owner | `96ccb983` | `977e9119` | `src/content/creatures/wonder-light.ts`, `tests/wonder-light.test.ts` | V2 built, not on the Site | Six faces, turns, eyes, wingbeat, frost and hit reviewed in the viewer and the sandbox | Focused green. 8 calls, 222 triangles (base 8, 96) | None | Owner review |
| `leafling` | Imagination | Beings lane | Reserved | `136240cf` | None | `src/content/creatures/leafling-light.ts`, `tests/leafling-light.test.ts` | None | Pending | Pending | None | Design proposal |
| `star-mite` | Imagination | Beings lane | Reserved | `136240cf` | None | `src/content/creatures/star-mite-light.ts`, `tests/star-mite-light.test.ts` | None | Pending | Pending | None | Design proposal |
| `bubbler` | Imagination | Beings lane | Reserved | `136240cf` | None | `src/content/creatures/bubbler-light.ts`, `tests/bubbler-light.test.ts` | None | Pending | Pending | None | Design proposal |
| `doubt` | Projection | Projections lane | Reserved | `b6ed77ba` | None | `src/content/enemies/doubt-light.ts`, `tests/doubt-light.test.ts` | None | Pending | Pending | None | Design proposal |
| `impulse` | Projection | Projections lane | Reserved | `b6ed77ba` | None | `src/content/enemies/impulse-light.ts`, `tests/impulse-light.test.ts` | None | Pending | Pending | None | Design proposal |
| `panic` | Projection | Projections lane | Reserved | `b6ed77ba` | None | `src/content/enemies/panic-light.ts`, `tests/panic-light.test.ts` | None | Pending | Pending | None | Design proposal |

## Inventory

| Order | Family | ID | Name | Floor | Source | Reference | Target | Status and evidence |
|---|---|---|---|---|---|---|---|---|
| [ ] 01 | Projection | `distraction` | Distracción | 1–5 | [distraction.ts](../../../src/content/enemies/distraction.ts) | [Plate](../../../docs/design/built/bestiary/img/distraction.png) | 01L | Awaiting owner · see [record](#active-records) |
| [ ] 02 | Boss | `resistance` | Resistencia | 1–2 | [resistance.ts](../../../src/content/bosses/resistance.ts) | [Plate](../../../docs/design/built/bestiary/img/resistance.png) | 01L | Awaiting owner · see [record](#active-records) |
| [ ] 03 | Imagination | `chirper` | Grillo de sótano | 1–2 | [chirper.ts](../../../src/content/creatures/chirper.ts) | [Plate](../../../docs/design/built/bestiary/img/chirper.png) | 01L | Awaiting owner · see [record](#active-records) |
| [ ] 04 | Imagination | `mossling` | Musguito | 0 | [mossling.ts](../../../src/content/creatures/mossling.ts) | [Plate](../../../docs/design/built/bestiary/img/mossling.png) | 01L | Awaiting owner · see [record](#active-records) |
| [ ] 05 | Imagination | `rootling` | Raicilla | 0 | [rootling.ts](../../../src/content/creatures/rootling.ts) | [Plate](../../../docs/design/built/bestiary/img/rootling.png) | 01L | Awaiting owner · see [record](#active-records) |
| [ ] 06 | Imagination | `wonder` | Maravilla | 0 | [wonder.ts](../../../src/content/creatures/wonder.ts) | [Plate](../../../docs/design/built/bestiary/img/wonder.png) | 01L | Awaiting owner · see [record](#active-records) |
| [ ] 07 | Projection | `autopilot` | Piloto automático | 1–2 | [autopilot.ts](../../../src/content/enemies/autopilot.ts) | [Plate](../../../docs/design/built/bestiary/img/autopilot.png) | 01L | Awaiting owner · see [record](#active-records) |
| [ ] 08 | Projection | `avoidance` | Evitación | 1–2 | [avoidance.ts](../../../src/content/enemies/avoidance.ts) | [Plate](../../../docs/design/built/bestiary/img/avoidance.png) | 01L | Awaiting owner · see [record](#active-records) |
| [ ] 09 | Projection | `craving` | Ansia | 1–2 | [craving.ts](../../../src/content/enemies/craving.ts) | [Plate](../../../docs/design/built/bestiary/img/craving.png) | 01L | Awaiting owner · see [record](#active-records) |
| [ ] 10 | Projection | `critic` | Crítico interior | 1–9 | [critic.ts](../../../src/content/enemies/critic.ts) | [Plate](../../../docs/design/built/bestiary/img/critic.png) | 01L | Pending |
| [ ] 11 | Imagination | `delver` | Excavador | 1–3 | [delver.ts](../../../src/content/creatures/delver.ts) | [Plate](../../../docs/design/built/bestiary/img/delver.png) | 01L | Pending |
| [ ] 12 | Projection | `doubt` | Duda | 1–9 | [doubt.ts](../../../src/content/enemies/doubt.ts) | [Plate](../../../docs/design/built/bestiary/img/doubt.png) | 01L | Reserved · see [record](#active-records) |
| [ ] 13 | Projection | `impulse` | Impulso | 1–2 | [impulse.ts](../../../src/content/enemies/impulse.ts) | [Plate](../../../docs/design/built/bestiary/img/impulse.png) | 01L | Reserved · see [record](#active-records) |
| [ ] 14 | Boss | `inertia` | Inercia | 1–2 | [inertia.ts](../../../src/content/bosses/inertia.ts) | [Plate](../../../docs/design/built/bestiary/img/inertia.png) | 01L | Reserved · see [record](#active-records) |
| [ ] 15 | Boss | `insatiable` | El Insaciable | 1–2 | [insatiable.ts](../../../src/content/bosses/insatiable.ts) | [Plate](../../../docs/design/built/bestiary/img/insatiable.png) | 01L | Reserved · see [record](#active-records) |
| [ ] 16 | Imagination | `leafling` | Hojita de luz | 1–5 | [leafling.ts](../../../src/content/creatures/leafling.ts) | [Plate](../../../docs/design/built/bestiary/img/leafling.png) | 01L | Reserved · see [record](#active-records) |
| [ ] 17 | Projection | `panic` | Pánico | 1–9 | [panic.ts](../../../src/content/enemies/panic.ts) | [Plate](../../../docs/design/built/bestiary/img/panic.png) | 01L | Reserved · see [record](#active-records) |
| [ ] 18 | Imagination | `star-mite` | Ácaro estelar | 1–5 | [star-mite.ts](../../../src/content/creatures/star-mite.ts) | [Plate](../../../docs/design/built/bestiary/img/star-mite.png) | 01L | Reserved · see [record](#active-records) |
| [ ] 19 | Projection | `procrastination` | Procrastinación | 2–5 | [procrastination.ts](../../../src/content/enemies/procrastination.ts) | [Plate](../../../docs/design/built/bestiary/img/procrastination.png) | 01L | Pending |
| [ ] 20 | Projection | `procrastination-b` | Excusa | 2–5 (split) | [procrastination.ts](../../../src/content/enemies/procrastination.ts) | [Plate](../../../docs/design/built/bestiary/img/procrastination-b.png) | 01L | Pending |
| [ ] 21 | Projection | `procrastination-c` | Excusa menor | 2–5 (split) | [procrastination.ts](../../../src/content/enemies/procrastination.ts) | [Plate](../../../docs/design/built/bestiary/img/procrastination-c.png) | 01L | Pending |
| [ ] 22 | Projection | `alarm` | Alarma | 3–6 | [alarm.ts](../../../src/content/enemies/alarm.ts) | [Plate](../../../docs/design/built/bestiary/img/alarm.png) | 01L | Pending |
| [ ] 23 | Imagination | `bubbler` | Burbujeador | 3–4 | [bubbler.ts](../../../src/content/creatures/bubbler.ts) | [Plate](../../../docs/design/built/bestiary/img/bubbler.png) | 01L | Reserved · see [record](#active-records) |
| [ ] 24 | Projection | `comparison` | Comparación | 3–6 | [comparison.ts](../../../src/content/enemies/comparison.ts) | [Plate](../../../docs/design/built/bestiary/img/comparison.png) | 01L | Pending |
| [ ] 25 | Boss | `downpour` | El Aguacero | 3–4 | [downpour.ts](../../../src/content/bosses/downpour.ts) | [Plate](../../../docs/design/built/bestiary/img/downpour.png) | 01L | Reserved · see [record](#active-records) |
| [ ] 26 | Imagination | `ferryback` | Llevadora | 3–4 | [ferryback.ts](../../../src/content/creatures/ferryback.ts) | [Plate](../../../docs/design/built/bestiary/img/ferryback.png) | 01L | Pending |
| [ ] 27 | Projection | `gloom` | Desánimo | 3–4 | [gloom.ts](../../../src/content/enemies/gloom.ts) | [Plate](../../../docs/design/built/bestiary/img/gloom.png) | 01L | Pending |
| [ ] 28 | Boss | `hoard` | El Acaparador | 3–4 | [hoard.ts](../../../src/content/bosses/hoard.ts) | [Plate](../../../docs/design/built/bestiary/img/hoard.png) | 01L | Pending |
| [ ] 29 | Projection | `margin` | El margen | 3–6 | [margin.ts](../../../src/content/enemies/margin.ts) | [Plate](../../../docs/design/built/bestiary/img/margin.png) | 01L | Pending |
| [ ] 30 | Boss | `overwhelm` | Desbordar | 3–4 | [overwhelm.ts](../../../src/content/bosses/overwhelm.ts) | [Plate](../../../docs/design/built/bestiary/img/overwhelm.png) | 01L | Pending |
| [ ] 31 | Projection | `perfectionism` | Perfeccionismo | 3–6 | [perfectionism.ts](../../../src/content/enemies/perfectionism.ts) | [Plate](../../../docs/design/built/bestiary/img/perfectionism.png) | 01L | Pending |
| [ ] 32 | Projection | `resentment` | Resentimiento | 3–4 | [resentment.ts](../../../src/content/enemies/resentment.ts) | [Plate](../../../docs/design/built/bestiary/img/resentment.png) | 01L | Pending |
| [ ] 33 | Projection | `rumination` | Rumiación | 3–4 | [rumination.ts](../../../src/content/enemies/rumination.ts) | [Plate](../../../docs/design/built/bestiary/img/rumination.png) | 01L | Pending |
| [ ] 34 | Projection | `scarcity` | Escasez | 3–4 | [scarcity.ts](../../../src/content/enemies/scarcity.ts) | [Plate](../../../docs/design/built/bestiary/img/scarcity.png) | 01L | Pending |
| [ ] 35 | Projection | `second-guessing` | Inseguridad | 3–7 | [second-guessing.ts](../../../src/content/enemies/second-guessing.ts) | [Plate](../../../docs/design/built/bestiary/img/second-guessing.png) | 01L | Pending |
| [ ] 36 | Projection | `undertow` | Agobio | 3–4 | [undertow.ts](../../../src/content/enemies/undertow.ts) | [Plate](../../../docs/design/built/bestiary/img/undertow.png) | 01L | Pending |
| [ ] 37 | Projection | `noise` | Ruido | 4–9 | [noise.ts](../../../src/content/enemies/noise.ts) | [Plate](../../../docs/design/built/bestiary/img/noise.png) | 01L | Pending |
| [ ] 38 | Projection | `backlog` | Diógenes | 5–9 | [backlog.ts](../../../src/content/enemies/backlog.ts) | [Plate](../../../docs/design/built/bestiary/img/backlog.png) | 01L | Pending |
| [ ] 39 | Projection | `dogma` | Dogma | 5–6 | [dogma.ts](../../../src/content/enemies/dogma.ts) | [Plate](../../../docs/design/built/bestiary/img/dogma.png) | 01L | Pending |
| [ ] 40 | Imagination | `drifter` | Flotador | 5–6 | [drifter.ts](../../../src/content/creatures/drifter.ts) | [Plate](../../../docs/design/built/bestiary/img/drifter.png) | 01L | Pending |
| [ ] 41 | Imagination | `inkmite` | Ácaro de tinta | 5–6 | [inkmite.ts](../../../src/content/creatures/inkmite.ts) | [Plate](../../../docs/design/built/bestiary/img/inkmite.png) | 01L | Pending |
| [ ] 42 | Projection | `reactivity` | Reactividad | 5–6 | [reactivity.ts](../../../src/content/enemies/reactivity.ts) | [Plate](../../../docs/design/built/bestiary/img/reactivity.png) | 01L | Pending |
| [ ] 43 | Projection | `shoulds` | Los debería | 5–6 | [shoulds.ts](../../../src/content/enemies/shoulds.ts) | [Plate](../../../docs/design/built/bestiary/img/shoulds.png) | 01L | Pending |
| [ ] 44 | Projection | `sulk` | Enfurruñamiento | 5–6 | [sulk.ts](../../../src/content/enemies/sulk.ts) | [Plate](../../../docs/design/built/bestiary/img/sulk.png) | 01L | Pending |
| [ ] 45 | Boss | `threshold-guardian` | El Guardián del Umbral | 5 (Shadow route) | [threshold-guardian.ts](../../../src/content/bosses/threshold-guardian.ts) | [Plate](../../../docs/design/built/bestiary/img/threshold-guardian.png) | 01L | Pending |
| [ ] 46 | Projection | `dread` | Pavor | 6–9 | [dread.ts](../../../src/content/enemies/dread.ts) | [Plate](../../../docs/design/built/bestiary/img/dread.png) | 01L | Pending |
| [ ] 47 | Boss | `grudge` | El Rencor | 6 | [grudge.ts](../../../src/content/bosses/grudge.ts) | [Plate](../../../docs/design/built/bestiary/img/grudge.png) | 01L | Pending |
| [ ] 48 | Projection | `not-yet` | Nunca es suficiente | 6–9 | [not-yet.ts](../../../src/content/enemies/not-yet.ts) | [Plate](../../../docs/design/built/bestiary/img/not-yet.png) | 01L | Pending |
| [ ] 49 | Boss | `old-rule` | La Vieja Regla | 6 | [old-rule.ts](../../../src/content/bosses/old-rule.ts) | [Plate](../../../docs/design/built/bestiary/img/old-rule.png) | 01L | Pending |
| [ ] 50 | Projection | `paralysis` | Parálisis | 6–9 | [paralysis.ts](../../../src/content/enemies/paralysis.ts) | [Plate](../../../docs/design/built/bestiary/img/paralysis.png) | 01L | Pending |
| [ ] 51 | Projection | `tribunal` | El tribunal | 6–9 | [tribunal.ts](../../../src/content/enemies/tribunal.ts) | [Plate](../../../docs/design/built/bestiary/img/tribunal.png) | 01L | Pending |
| [ ] 52 | Boss | `verdict` | El Veredicto | 6 | [verdict.ts](../../../src/content/bosses/verdict.ts) | [Plate](../../../docs/design/built/bestiary/img/verdict.png) | 01L | Pending |
| [ ] 53 | Projection | `burnout` | Agotamiento | 7–8 | [burnout.ts](../../../src/content/enemies/burnout.ts) | [Plate](../../../docs/design/built/bestiary/img/burnout.png) | 01L | Pending |
| [ ] 54 | Imagination | `cinderwalker` | Caminaceniza | 7–8 | [cinderwalker.ts](../../../src/content/creatures/cinderwalker.ts) | [Plate](../../../docs/design/built/bestiary/img/cinderwalker.png) | 01L | Pending |
| [ ] 55 | Boss | `furnace` | El Horno | 7–8 | [furnace.ts](../../../src/content/bosses/furnace.ts) | [Plate](../../../docs/design/built/bestiary/img/furnace.png) | 01L | Pending |
| [ ] 56 | Projection | `hall-of-mirrors` | La sala de los espejos | 7–9 | [hall-of-mirrors.ts](../../../src/content/enemies/hall-of-mirrors.ts) | [Plate](../../../docs/design/built/bestiary/img/hall-of-mirrors.png) | 01L | Pending |
| [ ] 57 | Boss | `impostor` | El Impostor | 7–8 | [impostor.ts](../../../src/content/bosses/impostor.ts) | [Plate](../../../docs/design/built/bestiary/img/impostor.png) | 01L | Pending |
| [ ] 58 | Boss | `many-faces` | Muchas Caras | 7–8 | [many-faces.ts](../../../src/content/bosses/many-faces.ts) | [Plate](../../../docs/design/built/bestiary/img/many-faces.png) | 01L | Pending |
| [ ] 59 | Projection | `pretence` | Fingimiento | 7–8 | [pretence.ts](../../../src/content/enemies/pretence.ts) | [Plate](../../../docs/design/built/bestiary/img/pretence.png) | 01L | Pending |
| [ ] 60 | Projection | `shortcut` | La salida fácil | 7–8 | [shortcut.ts](../../../src/content/enemies/shortcut.ts) | [Plate](../../../docs/design/built/bestiary/img/shortcut.png) | 01L | Pending |
| [ ] 61 | Projection | `spark` | Sobresalto | 7–8 | [spark.ts](../../../src/content/enemies/spark.ts) | [Plate](../../../docs/design/built/bestiary/img/spark.png) | 01L | Pending |
| [ ] 62 | Projection | `cynicism` | Cinismo | 9 | [cynicism.ts](../../../src/content/enemies/cynicism.ts) | [Plate](../../../docs/design/built/bestiary/img/cynicism.png) | 01L | Pending |
| [ ] 63 | Imagination | `huddler` | Apiñado | 9 | [huddler.ts](../../../src/content/creatures/huddler.ts) | [Plate](../../../docs/design/built/bestiary/img/huddler.png) | 01L | Pending |
| [ ] 64 | Projection | `isolation` | Aislamiento | 9 | [isolation.ts](../../../src/content/enemies/isolation.ts) | [Plate](../../../docs/design/built/bestiary/img/isolation.png) | 01L | Pending |
| [ ] 65 | Projection | `numbness` | Apatía | 9 | [numbness.ts](../../../src/content/enemies/numbness.ts) | [Plate](../../../docs/design/built/bestiary/img/numbness.png) | 01L | Pending |
| [ ] 66 | Boss | `shadow` | La Sombra | 9 | [shadow.ts](../../../src/content/bosses/shadow.ts) | [Plate](../../../docs/design/built/bestiary/img/shadow.png) | 01L | Pending |
| [ ] 67 | Projection | `what-if` | ¿Y si sale mal? | 9 | [what-if.ts](../../../src/content/enemies/what-if.ts) | [Plate](../../../docs/design/built/bestiary/img/what-if.png) | 01L | Pending |
