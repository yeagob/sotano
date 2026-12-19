/**
 * Bomb and key pickup feedback (#1083): when a corner counter's count rises (a pickup, a drop, a reward), the counter
 * grows to 1.5x, shakes once and settles, and a few small sparks in its colour leave the icon. A fall (a bomb used, a
 * key spent) does nothing, and the first value after a new run, a save load or a sandbox fill is the baseline.
 * The look lives in index.html (`.counter.pulse`, `.counter .spark`). Art: provisional until the gallery gate.
 * Pure parts here, so the rule is tested without a DOM; the HUD only adds a class on the rise and removes it on
 * animationend, never a write per frame.
 */

/** Sparks per pickup, and the cap no pickup may pass. */
export const PULSE_SPARKS = 6;
export const PULSE_SPARK_CAP = 8;
/** The class that plays the grow-and-shake. */
export const PULSE_CLASS = 'pulse';

/** Watches one counter. `epoch` changes whenever the count is set wholesale (new run, save load), so that value is a baseline. */
export class CounterRise {
  private last: number | null = null;
  private epoch: number | null = null;

  /** True only when `n` is above the previous value seen in the same epoch. */
  rose(n: number, epoch: number): boolean {
    const was = this.epoch === epoch ? this.last : null;
    this.epoch = epoch;
    this.last = n;
    return was !== null && n > was;
  }
}

/** How many sparks to spawn: none under reduced motion, never more than the cap. */
export function sparkCount(wanted: number, reducedMotion: boolean): number {
  if (reducedMotion || !(wanted > 0)) return 0;
  return Math.min(PULSE_SPARK_CAP, Math.floor(wanted));
}

/** Where each spark flies, in CSS pixels: spread round the icon with a little jitter, 10 to 18 px out. */
export function sparkPaths(n: number, rnd: () => number = Math.random): { dx: number; dy: number }[] {
  const out: { dx: number; dy: number }[] = [];
  const count = sparkCount(n, false);
  for (let i = 0; i < count; i++) {
    const a = (i + 0.2 + 0.6 * rnd()) / count * Math.PI * 2, r = 10 + 8 * rnd();
    out.push({ dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r) });
  }
  return out;
}

/** The part of an element `restartPulse` touches (a real HTMLElement, or a fake in tests). */
export interface PulseTarget {
  classList: { add(c: string): void; remove(c: string): void };
  readonly offsetWidth: number;
}

/** Plays the pulse from the start: a second rise while it runs restarts it cleanly instead of piling up. */
export function restartPulse(el: PulseTarget): void {
  el.classList.remove(PULSE_CLASS);
  void el.offsetWidth; // a reflow, so the browser sees the class leave before it comes back
  el.classList.add(PULSE_CLASS);
}
