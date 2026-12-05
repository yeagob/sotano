const HOLD_MS = 2000;

/** One restart per continuous key hold. Cancellation requires a fresh, non-repeated keydown. */
export class RestartHold {
  private since: number | null = null;

  press(now: number) {
    this.since ??= now;
  }

  cancel() {
    this.since = null;
  }

  progress(now: number, allowed: boolean): number {
    if (!allowed) this.cancel();
    if (this.since === null) return 0;
    const progress = Math.min(1, (now - this.since) / HOLD_MS);
    if (progress === 1) this.cancel();
    return progress;
  }
}
