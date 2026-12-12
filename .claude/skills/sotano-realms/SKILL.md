---
name: sotano-realms
description: Realm discipline for The Roots. Use it EVERY time a new large zone, a dimension, a world the player passes into, or a first-start or loading screen is added or changed, and every time anything is built or released when the player changes world. One realm lives in memory at a time; entering one releases the previous before the next is built; the shared loading overlay is the only loading screen; the round-trip disposal test is mandatory. Also use sotano-art (anything visible), sotano-i18n (every word), sotano-controls (every verb in the new realm) and sotano-docs.
---

# The Roots realms skill

A **realm** is a world the player is in: the dungeon (the floors, the surface, the tree), the sky above the crown, and the dimension behind the secret room. The architecture is [REALMS.md](../../../docs/architecture/REALMS.md); this is the checklist.

## 1. The rules (owner, 2026-11-28)

1. **One realm in memory.** Only the live realm's geometry, textures, sound and DOM exist. The run's own state (its voxels, pickups, actors, inventory) is data the game keeps; everything the leaving realm built to show itself is released.
2. **Release before build.** Entering a realm releases the one that is live first, then builds the next. Never build the next and release the old one after.
3. **Through the loader.** Every new large zone, dimension or first-start screen goes through the realm loader (`src/realms/loader.ts`, `RealmLoader.enter`). A realm is a `LiveRealm`: its kind and one `release()` that lets go of everything it made.
4. **One game loading overlay.** `#loading` in `index.html` shows the emblem and real completed startup milestones. Realm changes reuse it in indeterminate mode unless they have countable work. The dimension’s separate page keeps its own ring. See [REALMS](../../../docs/architecture/REALMS.md).
5. **The run stands still** while a realm is built or while a realm of another page covers it: the game's frame returns at once (`Game.realmFrame`), and its sound is held (`suspendAudio`, `resumeAudio`).
6. **The disposal test is mandatory.** A round trip (dungeon → new realm → dungeon, ten times) must not grow the count of geometries, textures, frames (DOM), message listeners or sound contexts (`tests/realm-roundtrip.test.ts`). A new realm adds its own case to that test before it ships.

## 2. Adding a realm

1. Add its kind to `RealmKind` (`src/sky/types.ts`).
2. Write its `LiveRealm`: a build (async if it must wait to be ready, with a time limit that brings the player back) and a `release()` that disposes every geometry, material and texture it made, stops its sound and removes its DOM.
   - A realm that is a page of its own (the dimension) runs in a frame and talks to the game through `src/dimension/bridge.ts`: `ready`, and its own events. Removing the frame ends the page and all it held.
   - A voxel realm is released with `releaseRealm` (its chunk meshes destroyed, every geometry, material and texture under its root disposed) and restored with `restoreRealm`; the gate or the spinner stays until `chunks.busy` is false.
3. Enter it with `loader.enter(build)` and come back with `loader.enter(() => world)`. Put the player back where they left, out of the trigger, so it does not fire again at once.
4. Add its round-trip case to `tests/realm-roundtrip.test.ts`, and check the counts in the browser (`renderer.info.memory`, `chunks.meshCount`, the number of frames and DOM nodes) before and after three round trips.
5. Its words in every catalog (`sotano-i18n`), its controls on keyboard and mouse, gamepad and touch (`sotano-controls`), its look through the art gate or a written exception in the ledger (`sotano-art`), its design document (`sotano-design`), and REALMS.md.

## 3. Never

- Never keep the leaving realm's meshes hidden "for later": release them; the voxels are enough to build them again.
- Never add a second game loading screen or fake progress with a timer.
- Never let the game simulate under a realm that covers it.
- Never ship a realm without its round-trip case.

## 4. The sky and the dungeon

The passage between them keeps its gate (`swapRealm`), and releases the realm it leaves (`releaseRealm`, `src/realms/release.ts`) and restores the one it enters (`restoreRealm`). Any new voxel realm does the same.
