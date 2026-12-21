import { HEART } from '../entities/actors';

/** Fractional actual health loss accumulates across hits, independently of healing. */
export function furyCharge(remainder: number, lost: number): { count: number; remainder: number } {
  const total = remainder + Math.max(0, lost);
  const count = Math.floor((total + 1e-9) / HEART);
  return { count, remainder: Math.max(0, total - count * HEART) };
}
