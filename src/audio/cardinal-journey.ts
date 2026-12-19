// A real surface departure arms at the tree and crosses the calibrated horizon cue radius.
// Seed F6AA AAAB, level view (75° vertical FOV, 520×320): first ridge traces at r=95 north/NE
// and r≈115 east. Start a few blocks before the earliest sampled trace. The renderer remains independent.
export const HORIZON_CUE_RADIUS = 88;
const TREE_DEPARTURE_RADIUS = 35;
const MAX_CONTINUOUS_STEP = 12;
/** Shared radial threshold for the surface journey and the exterior Prescience panel. */
export const reachesHorizon = (distance: number): boolean => distance >= HORIZON_CUE_RADIUS;

export type JourneyEvent = 'start' | 'stop' | null;

export class CardinalJourney {
  private last: { x: number; z: number; ms: number } | null = null;
  private armed = false;
  private claimed = false;
  private pending = false;
  private playing = false;

  reset() {
    this.last = null; this.armed = false; this.claimed = false; this.pending = false; this.playing = false;
  }

  /** A priority cue or locked context can refuse a start. Retry while this departure is still outside. */
  acceptStart() {
    this.claimed = this.playing = true;
    this.pending = false;
  }

  sample(x: number, z: number, cx: number, cz: number, eligible: boolean, ms: number): JourneyEvent {
    if (!eligible || !Number.isFinite(x + z + ms)) {
      const wasPlaying = this.playing;
      this.reset();
      return wasPlaying ? 'stop' : null;
    }
    const distance = Math.hypot(x - cx, z - cz), prev = this.last;
    this.last = { x, z, ms };
    if (distance < TREE_DEPARTURE_RADIUS) {
      this.armed = true;
      this.claimed = this.pending = false;
      // Returning within the ring never interrupts the original track.
      return null;
    }
    if (!prev || ms <= prev.ms) return null;
    if (Math.hypot(x - prev.x, z - prev.z) > MAX_CONTINUOUS_STEP) {
      this.armed = this.pending = false;
      return null;
    }
    if (!this.armed || this.claimed || !reachesHorizon(distance)) {
      this.pending = false;
      return null;
    }
    this.pending ||= !reachesHorizon(Math.hypot(prev.x - cx, prev.z - cz));
    return this.pending ? 'start' : null;
  }
}
