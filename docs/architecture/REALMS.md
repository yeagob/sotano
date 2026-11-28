# Realms: one world in memory

Up: [architecture](README.md) · the skill: [sotano-realms](../../.claude/skills/sotano-realms/SKILL.md)

A realm is a world the player is in. Three exist: the dungeon (the floors, the surface and the tree), the sky above the crown ([SKY.md](SKY.md)), and the dimension behind the Cartographer's secret room ([DIMENSION](../design/built/levels/DIMENSION.md)). `RealmKind` (`src/sky/types.ts`) names them.

## The loader

`RealmLoader` (`src/realms/loader.ts`) holds the one live realm. `enter(build)` shows the spinner, releases the live realm, awaits the build of the next and hides the spinner. A realm is a `LiveRealm`: its kind and a `release()` that lets go of everything it made to show itself (geometry, textures, sound, DOM). The run's state (voxels, pickups, actors, inventory) is data and stays.

| Realm | Build | Release |
|---|---|---|
| Dungeon (or sky) as the run's world | `ChunkRenderer.remeshAll()`, then wait until `chunks.busy` is false (`Game.realmFrame`, ten mesh budgets a frame) | `ChunkRenderer.releaseMeshes()`: every chunk mesh disposed, replies on their way dropped, the renderer held until `remeshAll` |
| Dimension | `DimensionRealm.open`: a full-screen frame with `dimension.html`, resolved when the page says `ready` (20 s limit, then the player is brought back) | the frame is removed: its page ends with its renderer, geometries, textures, sound and DOM |

## The spinner

`#loading` in `index.html` is the only loading screen: a turning ring with no words (a hidden `app.loading` for screen readers). It covers the first start (`src/main.ts` hides it once the game runs) and every realm build (`pageSpinner()`, `src/realms/spinner.ts`). Only a failure to start writes text there (`app.failed`, class `failed`). The dimension's page has the same ring.

## The dimension's link

The dimension is a page of its own (a second Vite entry, `dimension.html`, built with the game). It talks to the game only through `src/dimension/bridge.ts`: `ready`, `complete` (its post-it of marks is complete; said when it completes and on every visit after) and `leave` (the player flew into its return portal). The game takes messages only from its own frame and its own origin.

While the dimension is open or loading, `Game.frame` returns at once (`realmFrame`): nothing simulates or draws, the input is released and the game's sound is held (`suspendAudio`). On `leave` the frame goes, the chunks mesh again behind the spinner, the sound comes back, the player stands two blocks before the frame, and a complete post-it gives Remember Breathing once per run (`Game.give('kiai')`; the practice is in no pool, `pools: { secret: 1 }`).

## Checks

- `tests/realm-roundtrip.test.ts`: ten round trips dungeon → dimension → dungeon grow no geometry, texture, frame, listener or sound context; the release comes before the build; a dimension that never starts is removed and reported; only its own frame speaks for it.
- In the browser (dev server, 2026-11-28): three round trips with `S.game`, counts after each return equal: chunk meshes 656, renderer geometries 28, textures 8, DOM nodes 254, frames 0 (the first return also added the practice card and the breath, once). Inside the dimension the run's chunk meshes were 0. Each return took about 1.5 s.

## Open

- **The sky passage.** The dungeon and the sky still swap both sets (`swapRealm`): the set that is not live keeps its meshes hidden. Moving it onto `releaseMeshes` / `remeshAll` through the loader is the next step; it changes the gate's wait (`ready()`), so its tests move with it.
- **Pickup and projection models** of the run stay in the scene graph (hidden by the frame not being drawn) while the dimension is open: they are the run's state, and few.
