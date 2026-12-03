import type { RunRandom } from '../../core/rng';

// The Elder's reading (docs/design/built/presences/ELDER.md). In each encounter the Elder reads ONE random page of the book,
// block by block: one block per confirm, a block being one panel's text. Reaching the last block gives the reward; leaving
// before it gives nothing. The rules are pure here; the game drives the card, the pickups and the input.

/** The place the Elder's reading is at: a page and a block of it. Kept for the run when the player leaves in the middle of a page. */
export interface ElderPlace { readonly page: string; readonly block: number }

/** The place a visit resumes at: the place kept from an earlier leave in this run, or the start of a page drawn by `pickPage`. */
export function elderResume(kept: ElderPlace | null, pickPage: () => string): ElderPlace {
  return kept ?? { page: pickPage(), block: 0 };
}

/** One encounter's reading of a page of `blocks` blocks, from block `start`. */
export class ElderReading {
  private at: number;
  private left = false;

  constructor(readonly blocks: number, start = 0) {
    this.at = start;
  }

  /** The block the card shows now, or undefined once the reading is over (left, or every block read). */
  get now(): number | undefined {
    if (this.left || this.at >= this.blocks) return undefined;
    return this.at;
  }

  /** The block the reading is at, even after a leave: where a return resumes. */
  get position(): number {
    return this.at;
  }

  /** Whether the last block has been reached: the card shows it, or the player has read past it. The reward is due then. */
  get reached(): boolean {
    return this.at >= this.blocks - 1;
  }

  /** The player confirmed the block on the card. True once the last block is read, and the reading is over. */
  confirm(): boolean {
    if (this.left || this.at >= this.blocks) return false;
    this.at++;
    return this.at >= this.blocks;
  }

  /** Whether the player left the reading (a run save keeps it, RUN-SAVE §6.2). */
  get hasLeft(): boolean { return this.left; }

  /** Back: the reading ends. It gives nothing unless the last block was already reached (the reward was due then). */
  leave(): void {
    this.left = true;
  }
}

/** The page an encounter reads: one random page of the book, drawn from the run's root. Each encounter takes its own fork, so a
 *  run's Elder reads a different page on each encounter, the same for the same seed. */
export function elderPageOf(run: RunRandom, encounter: number, pages: readonly string[]): number {
  return run.fork('presence', 'elder', 'encounter', encounter).pick(pages.map((_, i) => i));
}
