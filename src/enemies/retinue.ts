import type { Enemy } from './types';

export const RETINUE_MAX = 10;
export const RETINUE_FIRST = 3;

export const allyStrength = (e: Pick<Enemy, 'maxHp' | 'power'>) => e.maxHp * (e.power ?? 1);

export function retinue(allies: readonly Enemy[]): Set<Enemy> {
  let next = allies.reduce((n, e) => Math.max(n, (e.joined ?? -1) + 1), 0);
  for (const e of allies) e.joined ??= next++;
  const first = allies.filter(e => e.joined! < RETINUE_FIRST);
  const rest = allies.filter(e => e.joined! >= RETINUE_FIRST)
    .sort((a, b) => allyStrength(b) - allyStrength(a) || a.joined! - b.joined!);
  return new Set([...first, ...rest.slice(0, RETINUE_MAX - first.length)]);
}
