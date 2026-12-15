import type { StatSheet } from '../core/stats';
import type { Enemy } from '../enemies/types';

// Each projection touches just one stat. Only these IDs participate, never guardians or wildlife.
export const COMPARISON_GROUPS = {
  damage: ['critic', 'comparison', 'tribunal', 'perfectionism', 'shoulds', 'pretence', 'second-guessing', 'cynicism', 'resentment'],
  fireRate: ['doubt', 'rumination', 'what-if', 'noise', 'distraction', 'alarm', 'panic', 'reactivity', 'spark', 'impulse'],
  moveSpeed: ['paralysis', 'undertow', 'gloom', 'avoidance', 'dread', 'isolation', 'sulk', 'burnout', 'numbness'],
  mining: ['procrastination', 'procrastination-b', 'procrastination-c', 'backlog', 'dogma', 'not-yet', 'margin', 'scarcity', 'craving', 'autopilot', 'shortcut', 'hall-of-mirrors'],
} as const;
type Stat = keyof typeof COMPARISON_GROUPS;
const stats = Object.keys(COMPARISON_GROUPS) as Stat[];
const affected = new Map<string, number>();
stats.forEach((s, index) => COMPARISON_GROUPS[s].forEach(id => affected.set(id, index)));
const source = 'burden:comparison';
type Rival = Pick<Enemy, 'room' | 'alive' | 'hidden' | 'spawning' | 'faction' | 'def'>;

// Only invalidate the stat cache when the active penalties change. Derived on Continue, not serialized.
const previous = new WeakMap<StatSheet, number[]>();
export function updateComparison(sheet: StatSheet, room: number, enemies: readonly Rival[]) {
  const counts = [0, 0, 0, 0];
  if (room >= 0) for (const e of enemies) {
    if (e.room !== room || !e.alive || e.hidden || e.spawning > 0 || e.faction !== 'projection') continue;
    const slot = affected.get(e.def);
    if (slot !== undefined) counts[slot]++;
  }
  const last = previous.get(sheet);
  if (counts.every((n, i) => n === (last?.[i] ?? 0))) return;
  previous.set(sheet, counts);
  sheet.removeSource(source);
  counts.forEach((n, i) => {
    if (n) sheet.add({ source, stat: stats[i], layer: 'mul', value: Math.max(0.8, 0.96 ** n) });
  });
}
