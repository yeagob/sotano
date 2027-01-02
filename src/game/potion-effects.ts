import type { StatSheet } from '../core/stats';
import { echoStats } from '../content/echo';
import { flaskSips, POTIONS, POTION_ROOM_SECONDS, POTION_FLOOR_SECONDS, sipSeconds, type Flask, type PotionId } from '../content/potions';

export interface ActivePotion { potion: PotionId; seconds: number; totalSeconds: number; locks: number; echo?: string }
export const potionSource = (id: PotionId) => `potion:${id}`;
const flaskOf = (a: ActivePotion): Flask => (a.echo ? { potion: a.potion, echo: a.echo } : { potion: a.potion });

/** Legacy floor/room counters did not measure elapsed time: preserve their remaining value conservatively. */
export function legacyPotionSeconds(id: PotionId, rooms: number): number {
  const duration = POTIONS[id].duration;
  return duration.kind === 'rooms' ? Math.max(1, rooms) * POTION_ROOM_SECONDS : POTION_FLOOR_SECONDS;
}

export class PotionEffects {
  private live = new Map<PotionId, ActivePotion>();
  constructor(private stats: StatSheet) {}
  get active(): readonly ActivePotion[] { return [...this.live.values()]; }
  has(id: PotionId) { return this.live.has(id); }
  drink(f: Flask): boolean {
    const def = POTIONS[f.potion], held = this.live.get(f.potion);
    if (def.duration.kind === 'instant') return false;
    const kept = held && flaskSips(f.potion) > 1 && held.echo === f.echo ? held.seconds : 0;
    const seconds = sipSeconds(f) + kept;
    this.remove(f.potion);
    const mods = def.echo ? echoStats(f.echo) : def.stats ?? [];
    for (const m of mods) this.stats.add({ ...m, source: potionSource(f.potion) });
    const a: ActivePotion = { potion: f.potion, seconds, totalSeconds: seconds, locks: def.locks ?? 0 };
    if (def.echo && f.echo) a.echo = f.echo;
    this.live.set(f.potion, a);
    return true;
  }
  /** Advances only during active world simulation; no wall-clock or offline time. */
  tick(dt: number): Flask[] {
    if (!Number.isFinite(dt) || dt <= 0) return [];
    const ended: Flask[] = [];
    for (const a of this.live.values()) {
      a.seconds = Math.max(0, a.seconds - dt);
      if (a.seconds <= 0) ended.push(flaskOf(a));
    }
    for (const f of ended) this.remove(f.potion);
    return ended;
  }
  /** Kept as harmless compatibility hooks for callers: transitions do not consume effects. */
  endRooms(): Flask[] { return []; }
  endFloor(): Flask[] { return []; }
  roomCleared(): PotionId[] { return []; }
  floorEntered(): PotionId[] { return []; }
  lockDiscount(): number { for (const a of this.live.values()) if (a.locks > 0) return 1; return 0; }
  spendLock(): PotionId | null {
    for (const a of this.live.values()) {
      if (a.locks <= 0) continue;
      if (--a.locks <= 0) this.remove(a.potion);
      return a.potion;
    }
    return null;
  }
  clear() { for (const id of [...this.live.keys()]) this.remove(id); }
  private remove(id: PotionId) { this.stats.removeSource(potionSource(id)); this.live.delete(id); }
}
