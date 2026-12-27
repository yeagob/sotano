import type { Rig } from './rig';

export function memory<T extends object>(rest: T) {
  const kept = new WeakMap<Rig, T>();
  return (rig: Rig) => {
    let own = kept.get(rig);
    if (!own) kept.set(rig, own = { ...rest });
    return own;
  };
}

export const toward = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);
