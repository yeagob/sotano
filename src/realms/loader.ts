// The realm loader (docs/architecture/REALMS.md; the sotano-realms skill): one realm lives at a time. Entering a realm
// releases the one that is live before the next is built, and the spinner covers the wait. The dungeon and the sky pass
// through the realm gate (src/sky/gate.ts) and swap their systems (src/sky/realm.ts); a realm that is not a voxel world of
// this game (the dimension) is built and released here. The loader holds no world itself: each realm says how it is
// released, and the run's own state (its voxels, its pickups, its actors) is data the game keeps.

import type { RealmKind } from '../sky/types';

/** A realm that is built and live: what it is, and how everything it made is let go (geometry, textures, sound, DOM). */
export interface LiveRealm {
  readonly kind: RealmKind;
  release(): void;
}

/** The one loading screen: a spinner with no words (src/realms/spinner.ts). */
export interface Spinner {
  show(): void;
  hide(): void;
}

export class RealmLoader {
  private current: LiveRealm | null;
  private busyN = 0;

  constructor(private spinner: Spinner, initial: LiveRealm | null = null) {
    this.current = initial;
  }

  /** The kind of the realm that is live, or null between a release and a build. */
  get kind(): RealmKind | null { return this.current?.kind ?? null; }
  /** True while a realm is being built: the game freezes the world it shows. */
  get busy(): boolean { return this.busyN > 0; }

  /** Takes over a realm already built (the dungeon at the start of a run), without building it. */
  adopt(realm: LiveRealm) { this.current = realm; }

  /**
   * Releases the live realm, then builds the next behind the spinner. The spinner goes when the build is done, or when it
   * fails (the previous realm is gone either way, and the error is the caller's to answer).
   */
  async enter(build: () => LiveRealm | Promise<LiveRealm>): Promise<LiveRealm> {
    this.busyN++;
    this.spinner.show();
    try {
      const leaving = this.current;
      this.current = null;
      leaving?.release();
      const next = await build();
      this.current = next;
      return next;
    } finally {
      this.busyN--;
      if (!this.busyN) this.spinner.hide();
    }
  }
}
