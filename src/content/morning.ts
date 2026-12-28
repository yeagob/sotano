import { ease, type DreamFrame } from './dream-intro';

export const MORNING = {
  open: [0.5, 2.6],
  blink: [3.5, 3.8, 3.9, 4.4],
  window: [4.6, 7],
  apart: 6.4,
  rise: [8.6, 19],
  light: [16.4, 18.4],
  room: [18.8, 20.4],
  end: 20.4,
  hint: [1.8, 4.8],
} as const;

const LAST_SEEN = 1;
const TO_WINDOW = -1.05;

export interface MorningFrame extends DreamFrame { apart: number; rise: number }

export function morningLids(t: number): number {
  const [b1, b2, b3, b4] = MORNING.blink;
  if (t < b1) return ease(MORNING.open[0], MORNING.open[1], t);
  if (t < b2) return 1 - ease(b1, b2, t);
  return t < MORNING.light[0] ? ease(b3, b4, t) : 0;
}

export function morningFrame(t: number, still = false): MorningFrame {
  const look = still ? Number(t >= MORNING.window[0]) : ease(MORNING.window[0], MORNING.window[1], t);
  const gone = t >= MORNING.light[0], bedroom = t < MORNING.light[1];
  const opened = ease(MORNING.open[0], MORNING.open[1], t), swap = 1 - Math.abs(2 * ease(MORNING.apart, MORNING.apart + 3, t) - 1);
  const veil = !bedroom ? 1 - ease(MORNING.room[0], MORNING.room[1], t) : gone ? ease(MORNING.light[0], MORNING.light[1], t) : still ? Math.max(1 - opened, swap) : 1;
  return {
    lids: still ? 0 : morningLids(t),
    door: 0,
    turn: LAST_SEEN + (TO_WINDOW - LAST_SEEN) * look,
    bedroom,
    veil,
    glow: Number(still || t < MORNING.blink[0] || gone),
    apart: still ? (t < MORNING.apart + 1.5 ? 0 : Infinity) : Math.max(0, t - MORNING.apart),
    rise: still ? 0 : Math.min(1, Math.max(0, (t - MORNING.rise[0]) / (MORNING.rise[1] - MORNING.rise[0]))) ** 2,
    flame: 0,
    drift: 0,
    flare: 0,
    face: 0,
    land: 0,
    wake: 0,
    mother: false,
    hint: t >= MORNING.hint[0] && t < MORNING.hint[1],
  };
}
