// Notices that practices raise during one action (an item's or synergy's `api.toast`, for example
// the stack a drink adds). The HUD has one toast slot, so an action that drinks or opens a door
// gathers its practices' notices and shows them as one line with the action's own message; without
// this, the last notice (the potion's or the lock's) overwrote the stat that was just added.
// Used by Game (practiceNotices.gather around a drink or a door), Hud.effectToast (practiceNotices.take)
// and Hud.toastWithNotices (docs/architecture/ITEMS.md, Feedback). One gatherer for the page: a gather
// is synchronous and always restored in a finally, so it never outlives the action that opened it.

export class PracticeNotices {
  private open: string[] | null = null;

  /** Runs `act` and returns what it returns, with the notices raised while it runs. None is shown here. */
  gather<T>(act: () => T): { result: T; lines: string[] } {
    const outer = this.open;
    const lines: string[] = [];
    this.open = lines;
    try {
      return { result: act(), lines };
    } finally {
      this.open = outer;
    }
  }

  /** Takes a notice into the action being gathered. False when no action gathers: the caller shows it. */
  take(text: string): boolean {
    if (!this.open) return false;
    this.open.push(text);
    return true;
  }
}

export const practiceNotices = new PracticeNotices();

/** One toast line: the lead (when there is one), then the notices, joined by ' · '. Null when there is nothing to show. */
export function noticeLine(lead: string | null, lines: readonly string[]): string | null {
  const parts = lead === null ? [...lines] : [lead, ...lines];
  return parts.length > 0 ? parts.join(' · ') : null;
}
