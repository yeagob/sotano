// The dimension's link to the run it came from (docs/architecture/REALMS.md). The dimension runs in its own page inside a
// frame; it tells the game three things, and nothing else crosses: it is ready (the spinner can go), its post-it of marks
// is complete (the game grants Remember Breathing once per run), and the player flew into the return portal.

/** The message tag both sides check, so no other message is taken for the dimension's. */
export const DIMENSION_MESSAGE = 'sotano-dimension';
export type DimensionEvent = 'ready' | 'complete' | 'leave';
export interface DimensionMessage { type: typeof DIMENSION_MESSAGE; event: DimensionEvent }

/** Reads a message posted by the dimension; null for anything else. */
export function readDimensionMessage(data: unknown): DimensionEvent | null {
  if (!data || typeof data !== 'object') return null;
  const m = data as Partial<DimensionMessage>;
  if (m.type !== DIMENSION_MESSAGE) return null;
  return m.event === 'ready' || m.event === 'complete' || m.event === 'leave' ? m.event : null;
}

/** Inside the dimension: tells the game. A page opened on its own (no game above it) tells nobody. */
export function postToHost(event: DimensionEvent) {
  if (typeof window === 'undefined' || window.parent === window) return;
  window.parent.postMessage({ type: DIMENSION_MESSAGE, event } satisfies DimensionMessage, window.location.origin);
}
