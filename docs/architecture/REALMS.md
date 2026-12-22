# Realms: one world in memory

Up: [architecture](README.md) · the skill: [sotano-realms](../../.claude/skills/sotano-realms/SKILL.md)

A realm is a world the player is in. Three exist: the dungeon (the floors, the surface and the tree), the sky above the crown ([SKY.md](SKY.md)), and the dimension behind the secret room ([DIMENSION](../design/built/levels/DIMENSION.md)). `RealmKind` (`src/sky/types.ts`) names them.

## The loader

`RealmLoader` (`src/realms/loader.ts`) holds the one live realm. `enter(build)` shows the spinner, releases the live realm, awaits the build of the next and hides the spinner. A realm is a `LiveRealm`: its kind and a `release()` that lets go of everything it made to show itself (geometry, textures, sound, DOM). The run's state (voxels, pickups, actors, inventory) is data and stays.

| Realm | Build | Release |
|---|---|---|
| Dungeon or sky | `restoreRealm` (`src/realms/release.ts`): `ChunkRenderer.remeshAll()` and the root shown; the realm gate (sky) or the spinner (dimension) waits until `chunks.busy` is false | `releaseRealm`: `ChunkRenderer.releaseMeshes()` (every chunk mesh destroyed, replies on their way dropped, the renderer held until `remeshAll`), then every geometry, material and texture under the realm's root disposed, which frees the GPU (three.js uploads them again when the realm is drawn) |
| Dimension | `DimensionRealm.open`: a full-screen frame with `dimension.html`, resolved when the page says `ready` (20 s limit, then the player is brought back) | the frame is removed: its page ends with its renderer, geometries, textures, sound and DOM |

## Loading overlay

`#loading` is the game’s one loading surface. The HTML has the emblem and an indeterminate bar before the entry module runs. `entry.ts` loads the game module and reports download/import failure; the four determinate steps are module loaded, terrain atlas available (or procedural fallback), world built, and the first initialized frame rendered. The progress bar is not a byte counter and imposes no minimum duration. Small curated book excerpts are bilingual and outside the run RNG. A startup error leaves the same overlay with recovery guidance and a reload button. `pageSpinner()` resets the bar to indeterminate for worlds and saves without countable work; the dimension’s own document keeps its existing ring.

The runtime atlas has the same canvas shape, filters and colour space. If the encoded asset is missing or fails to decode, it uses the procedural source. On block atlas or palette changes use `npm run atlas:bake` and `npm run atlas:check` (Playwright Chromium); the latter compares actual pixels. CI checks the source stamp so later art edits cannot silently keep using a stale asset; development paints from source. See the [loading QA gate](../testing/CRAZYGAMES-QA.md).

## The dimension's link

The dimension is a page of its own (a second Vite entry, `dimension.html`, built with the game). It talks to the game only through `src/dimension/bridge.ts`: `ready`, `complete` (its post-it of marks is complete; said when it completes and on every visit after) and `leave` (the player flew into its return portal). The game takes messages only from its own frame and its own origin.

While the dimension is open or loading, `Game.frame` returns at once (`realmFrame`): nothing simulates or draws, the input is released and the game's sound is held (`suspendAudio`). On `leave` the frame goes, the chunks mesh again behind the spinner, the sound comes back, the player stands two blocks before the frame. A complete post-it (the save's `postit`) makes the secret room place Remember Breathing in front of the portal, once per run (`Game.placeSecretGift`, picked up by the touch rules; the practice is in no pool, `pools: { secret: 1 }`).

## Checks

- `tests/realm-roundtrip.test.ts`: ten round trips dungeon → dimension → dungeon grow no geometry, texture, frame, listener or sound context; the release comes before the build; a dimension that never starts is removed and reported; only its own frame speaks for it.
- In the browser (dev server, 2026-11-28): three round trips with `S.game`, counts after each return equal: chunk meshes 656, renderer geometries 28, textures 8, DOM nodes 254, frames 0 (the first return also added the practice card and the breath, once). Inside the dimension the run's chunk meshes were 0. Each return took about 1.5 s.

## The sky passage

`passRealm` swaps the systems (`swapRealm`), then releases the set it left (`Game.releaseSet`) and restores the set it entered if it had been released (`Game.restoreSet`, a set is known by its chunk renderer). `leaveSky` restores the dungeon before it disposes the sky. So in the sky the dungeon holds no chunk mesh and none of its models' GPU resources, and the other way round; the gate keeps its fade until the entered realm is meshed. What stays is data: the voxels, the pickups and projections, the sky's deities and their state, so a won deity stays won.

In the browser (2026-11-29): three round trips dungeon → sky → dungeon: in the sky the dungeon had 0 chunk meshes; back in the dungeon the sky had 0; from the second trip on, renderer geometries were 28 in the sky and 18 in the dungeon, textures 6, after every trip. `tests/realm-roundtrip.test.ts` runs ten such trips headless.

## Travel inside a world

A travel potion (the travel seam, issue #430: `src/content/travel.ts`, `Game.travelTo`) takes the player to a named place through the same gate. When the place is in the realm the player is in (a floor of the dungeon, from anywhere in it), `passRealm` places the player with `placeWithin` and swaps nothing; the gate holds the fade until the chunks are meshed. When the place is in the other realm, the passage above runs. A travel is refused, and its flask kept, in the sandbox, during a transition, while a fight seals a room, and where the player already stands.

## Open

- **Models as data.** Pickups and projections are released as GPU resources, not rebuilt from data: their objects stay in the scene graph, hidden, and are uploaded again when their realm is drawn.
