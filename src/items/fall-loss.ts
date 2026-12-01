import type { Rng } from '../core/rng';

export const fallLoss = (total: number) => Math.ceil(total / 2);

export function pickFallLoss<T>(units: readonly T[], rng: Rng): T[] {
  const left = units.slice();
  const taken: T[] = [];
  for (let n = fallLoss(units.length); n > 0; n--) {
    const i = rng.int(0, left.length - 1);
    taken.push(left[i]);
    left.splice(i, 1);
  }
  return taken;
}
