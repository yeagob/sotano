---
name: sotano-realms
description: Realm discipline for The Roots. Use it EVERY time a new large zone, a dimension, a world the player passes into, or a first-start or loading screen is added or changed, and every time anything is built or released when the player changes world. One realm lives in memory at a time; entering one releases the previous before the next is built; the spinner is the only loading screen; the round-trip disposal test is mandatory. Also use sotano-art (anything visible), sotano-i18n (every word), sotano-controls (every verb in the new realm) and sotano-docs.
---

# The Roots realms skill

A **realm** is a world the player is in: the dungeon (the floors, the surface, the tree), the sky above the crown, and the dimension behind the Cartographer's secret room. The architecture is [REALMS.md](../../../docs/architecture/REALMS.md); this is the checklist.

## 1. The rules (owner, 2026-11-28)

1. **One realm in memory.** Only the live realm's geometry, textures, sound and DOM exist. The run's own state (its voxels, pickups, actors, inventory) is data the game keeps; everything the leaving realm built to show itself is released.
2. **Release before build.** Entering a realm releases the one that is live first, then builds the next. Never build the next and release the old one after.
3. **Through the loader.** Every new large zone, dimension or first-start screen goes through the realm loader (`src/realms/loader.ts`, `RealmLoader.enter`). A realm is a `LiveRealm`: its kind and one `release()` that lets go of everything it made.
4. **The spinner is the only loading screen.** `#loading` in `index.html`, shown and hidden by `pageSpinner()` (`src/realms/spinner.ts`). No words, no progress text, no art of its own; only a failure to start writes its message there (`app.failed`). A realm's own page (the dimension) uses the same ring.
5. **The run stands still** while a realm is built or while a realm of another page covers it: the game's frame returns at once (`Game.realmFrame`), and its sound is held (`suspendAudio`, `resumeAudio`).
6. **The disposal test is mandatory.** A round trip (dungeon → new realm → dungeon, ten times) must not grow the count of geometries, textures, frames (DOM), message listeners or sound contexts (`tests/realm-roundtrip.test.ts`). A new realm adds its own case to that test before it ships.

## 2. Adding a realm

1. Add its kind to `RealmKind` (`src/sky/types.ts`).
2. Write its `LiveRealm`: a build (async if it must wait to be ready, with a time limit that brings the player back) and a `release()` that disposes every geometry, material and texture it made, stops its sound and removes its DOM.
   - A realm that is a page of its own (the dimension) runs in a frame and talks to the game through `src/dimension/bridge.ts`: `ready`, and its own events. Removing the frame ends the page and all it held.
   - A voxel realm releases its chunk meshes with `ChunkRenderer.releaseMeshes()` and builds them again with `remeshAll()`; the spinner stays until `chunks.busy` is false.
3. Enter it with `loader.enter(build)` and come back with `loader.enter(() => world)`. Put the player back where they left, out of the trigger, so it does not fire again at once.
4. Add its round-trip case to `tests/realm-roundtrip.test.ts`, and check the counts in the browser (`renderer.info.memory`, `chunks.meshCount`, the number of frames and DOM nodes) before and after three round trips.
5. Its words in every catalog (`sotano-i18n`), its controls on keyboard and mouse, gamepad and touch (`sotano-controls`), its look through the art gate or a written exception in the ledger (`sotano-art`), its design document (`sotano-design`), and REALMS.md.

## 3. Never

- Never keep the leaving realm's meshes hidden "for later": release them; the voxels are enough to build them again.
- Never add a second loading screen, a text loader or a progress bar.
- Never let the game simulate under a realm that covers it.
- Never ship a realm without its round-trip case.

## 4. Known gap

The passage between the dungeon and the sky still swaps both sets of systems (`swapRealm`) and keeps the dungeon's set hidden while the player is in the sky; the loader tracks the dimension only. Moving that passage onto `releaseMeshes` / `remeshAll` is the next step (REALMS.md, Open).
