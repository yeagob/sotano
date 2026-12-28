export const ease = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export const DREAM = {
  open: [0.15, 1.67],
  mother: 3.33,
  door: [5, 6.67],
  turn: [7.6, 9.6],
  blink1: [8.5, 8.8, 8.92, 9.45],
  blink2: [10, 10.45, 10.75, 11.55],
  close: [11.67, 12.6],
  keep: [11.9, 12.5],
  drift: [12.6, 13.33],
  hit: 13.33,
  room: [13.33, 16],
  face: [14.9, 16.9],
  land: [14.9, 16.7],
  wake: [16.5, 18.1],
  flameOut: [16.6, 17.2],
  walk: 18.3,
  song: 66,
} as const;

export const DREAM_SUBTITLE_S = 1.9;
export const DREAM_HINTS = [[0.5, 3.5], [18.5, 21.5]] as const;
const AWAKE = 0.86;
const DROWSY = 0.58;

export interface DreamFrame {
  lids: number;
  door: number;
  turn: number;
  bedroom: boolean;
  veil: number;
  glow: number;
  flame: number;
  drift: number;
  flare: number;
  face: number;
  land: number;
  wake: number;
  mother: boolean;
  hint: boolean;
}

export function dreamLids(t: number): number {
  const [a1, a2, a3, a4] = DREAM.blink1, [b1, b2, b3, b4] = DREAM.blink2;
  if (t < a1) return ease(DREAM.open[0], DREAM.open[1], t);
  if (t < a2) return 1 - ease(a1, a2, t);
  if (t < b1) return AWAKE * ease(a3, a4, t);
  if (t < b2) return AWAKE * (1 - ease(b1, b2, t));
  if (t < DREAM.close[0]) return DROWSY * ease(b3, b4, t);
  return DROWSY * (1 - ease(DREAM.close[0], DREAM.close[1], t));
}

export function dreamFrame(t: number, still = false): DreamFrame {
  const w = Math.min(1, Math.max(0, (t - DREAM.wake[0]) / (DREAM.wake[1] - DREAM.wake[0])));
  return {
    lids: dreamLids(t),
    door: 1 - ease(DREAM.door[0], DREAM.door[1], t),
    turn: still ? 0 : ease(DREAM.turn[0], DREAM.turn[1], t),
    bedroom: t < DREAM.close[1],
    veil: 1 - ease(DREAM.room[0], DREAM.room[1], t),
    glow: 0,
    flame: ease(DREAM.keep[0], DREAM.keep[1], t) * (1 - ease(DREAM.flameOut[0], DREAM.flameOut[1], t)),
    drift: ease(DREAM.drift[0], DREAM.drift[1], t),
    flare: still || t < DREAM.hit ? 0 : Math.exp((DREAM.hit - t) * 2.2),
    face: still ? Number(t >= DREAM.hit) : ease(DREAM.face[0], DREAM.face[1], t),
    land: ease(DREAM.land[0], DREAM.land[1], t),
    wake: still ? ease(0, 1, w) : 1 + 2.7 * (w - 1) ** 3 + 1.7 * (w - 1) ** 2,
    mother: t >= DREAM.mother && t < DREAM.mother + DREAM_SUBTITLE_S,
    hint: DREAM_HINTS.some(([from, to]) => t >= from && t < to),
  };
}

const MAX_STEP = 0.25;
const HOLD_MAX = 6;

export class DreamClock {
  t = 0;
  private held = 0;

  step(dt: number, ready: boolean): number {
    const was = this.t;
    const d = Math.min(MAX_STEP, Math.max(0, dt));
    const next = this.t + d;
    if (!ready && this.t <= DREAM.hit && next > DREAM.hit && this.held < HOLD_MAX) {
      this.held += d;
      this.t = DREAM.hit;
      return this.t - was;
    }
    this.t = next;
    return d;
  }
}

const ASK_AFTER = 0.5;
const LOAD_MAX = 2;

export class DreamStart {
  armed = false;
  running = false;
  private waited = 0;
  private waiting = false;
  private loading = 0;

  press() { this.armed = true; }
  wait() { this.waiting = true; }

  step(dt: number, sound: boolean, loaded: boolean) {
    if (this.running) return;
    this.waited += dt;
    if (sound && !this.waiting) this.armed = true;
    if (!this.armed) return;
    this.loading += dt;
    this.running = (sound && loaded) || this.loading >= LOAD_MAX;
  }

  get asking() { return !this.armed && this.waited >= ASK_AFTER; }
}
