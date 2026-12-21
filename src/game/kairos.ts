// The Kairos stop (the practice Kairos, #123): a DOM-free clock and mark book. The game owns the
// world and the time stop (Game.simulate); this file owns the rules that a test can run without
// a renderer: how many marks, how they are dealt to the intentions, and when the stop ends.
// Docs: docs/design/built/practices/MIRACLES.md (Kairos).

export const KAIROS_CHARGES = 3;
export const KAIROS_MARKS = 5;
/** How far a mark reaches, in blocks. */
export const KAIROS_REACH = 40;
/** Homing strength of an intention marked on a projection (per second, see Intents.steer). */
export const KAIROS_HOMING = 6;

export interface KairosMark {
  /** A block (its cell) or a projection (its id and the position it held when marked). */
  kind: 'block' | 'projection';
  x: number;
  y: number;
  z: number;
  /** Projection marks only: the actor it sticks to. */
  actor?: number;
}

export class Kairos {
  private _stopped = false;
  private book: KairosMark[] = [];

  get readyToRelease() { return this._stopped && this.book.length === KAIROS_MARKS; }
  get stopped() { return this._stopped; }
  get marks(): readonly KairosMark[] { return this.book; }

  /** Starts the stop. Returns false when it is already running. */
  start(): boolean {
    if (this._stopped) return false;
    this._stopped = true;
    this.book = [];
    return true;
  }

  /** Adds a mark. Refused (returns 'full') after KAIROS_MARKS; 'idle' when time is not stopped. */
  mark(m: KairosMark): 'added' | 'full' | 'idle' {
    if (!this._stopped) return 'idle';
    if (this.book.length >= KAIROS_MARKS) return 'full';
    this.book.push(m);
    return 'added';
  }

  /** Ends the stop and returns the marks it had, for the intentions to be fired at. */
  end(): KairosMark[] {
    const out = this.book;
    this._stopped = false;
    this.book = [];
    return out;
  }
}
