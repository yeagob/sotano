import type { RunRandom } from '../../core/rng';

// The Elder's reading (docs/design/built/presences/ELDER.md, issue #470). In each encounter the Elder reads ONE random page of
// the book as a row of messages: the page's sentences, cut into 3 to 7 messages. Each message is one card: its text is revealed
// letter by letter, "Continue listening" is enabled after ELDER_CONTINUE_MS, and "Stop listening" is always there. Hearing the
// last message gives the reward. The rules are pure here; the game drives the card, the timers and the input.

/** The fewest messages a page gives, and the most (issue #470: 3 to 7). */
export const ELDER_MIN_MESSAGES = 3;
export const ELDER_MAX_MESSAGES = 7;
/** Milliseconds from the start of a message until "Continue listening" is enabled. */
export const ELDER_CONTINUE_MS = 5000;
/** Milliseconds per letter of the reveal: one constant for every message. */
export const ELDER_LETTER_MS = 14;

/** The messages a page gives, from its sentence counts in each language (the same count must hold in both): the fewest of
 *  the counts, at most ELDER_MAX_MESSAGES. Undefined when a language has fewer than ELDER_MIN_MESSAGES sentences: such a page
 *  cannot give its messages, so it is not in the pool. */
export function elderMessageCount(sentenceCounts: readonly number[]): number | undefined {
  const fewest = Math.min(...sentenceCounts);
  return fewest < ELDER_MIN_MESSAGES ? undefined : Math.min(fewest, ELDER_MAX_MESSAGES);
}

/** How many letters of a message of `length` letters the reveal shows `ms` milliseconds after the message starts. */
export function elderRevealed(ms: number, length: number): number {
  return Math.min(length, Math.floor(ms / ELDER_LETTER_MS));
}

/** Whether "Continue listening" is enabled `ms` milliseconds after the message starts. */
export function elderCanContinue(ms: number): boolean {
  return ms >= ELDER_CONTINUE_MS;
}

/** The place the Elder's reading is at: a page and a message index of it. Kept for the run when the player leaves in the middle
 *  of a page (the field keeps the name `block` from the build that read blocks; it is the message index now). */
export interface ElderPlace { readonly page: string; readonly block: number }

/** The place a visit resumes at: the place kept from an earlier leave in this run, or the start of a page drawn by `pickPage`. */
export function elderResume(kept: ElderPlace | null, pickPage: () => string): ElderPlace {
  return kept ?? { page: pickPage(), block: 0 };
}

/** One encounter's reading of a page of `messages` messages, from message `start`. */
export class ElderReading {
  private at: number;
  private left = false;

  constructor(readonly messages: number, start = 0) {
    this.at = start;
  }

  /** The message the card shows now, or undefined once the reading is over (left, or every message heard). */
  get now(): number | undefined {
    if (this.left || this.at >= this.messages) return undefined;
    return this.at;
  }

  /** The message the reading is at, even after a leave: where a return resumes. */
  get position(): number {
    return this.at;
  }

  /** Every message has been heard (continued past). The reward is due then, once per run. */
  get done(): boolean {
    return this.at >= this.messages;
  }

  /** The player continued past the message on the card. True once the last message is heard: the reading is over. */
  confirm(): boolean {
    if (this.left || this.at >= this.messages) return false;
    this.at++;
    return this.at >= this.messages;
  }

  /** Whether the player left the reading (a run save keeps it, RUN-SAVE §6.2). */
  get hasLeft(): boolean { return this.left; }

  /** "Stop listening": the reading ends. It gives nothing unless every message was heard (the reward was due then). */
  leave(): void {
    this.left = true;
  }
}

/** The page an encounter reads: one random page of the pool, drawn from the run's root. Each encounter takes its own fork, so a
 *  run's Elder reads a different page on each encounter, the same for the same seed. */
export function elderPageOf(run: RunRandom, encounter: number, pages: readonly string[]): number {
  return run.fork('presence', 'elder', 'encounter', encounter).pick(pages.map((_, i) => i));
}
