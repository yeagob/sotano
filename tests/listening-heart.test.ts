import { describe, expect, it, vi } from 'vitest';
import thread from '../src/content/items/menders-thread';
import { StatSheet } from '../src/core/stats';
import { Rng } from '../src/core/rng';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import { duplicateChoices, duplicatePractice, isBoundToRun, isDuplicable, isHandedOut, isRerollable } from '../src/items/pool';
import type { HostApi } from '../src/items/types';

function rig(health = 8, max = 3) {
  const stats = new StatSheet();
  if (max !== 3) stats.add({ stat: 'maxHearts', layer: 'add', value: max - 3, source: 'test' });
  const bus = createBus();
  let hp = health;
  const heal = vi.fn((halfHearts: number) => { hp = Math.min(stats.get('maxHearts') * 8, hp + halfHearts * 4); });
  const host = { bus, stats: () => stats.all, heal, rng: () => new Rng(1), message: () => {} } as unknown as HostApi;
  const inv = new Inventory(new Map([[thread.id, thread]]), [], stats, () => bus, () => host);
  return { stats, inv, heal, hp: () => hp };
}

describe('Listening to the Heart', () => {
  it('fills one gained container and heals one old heart for every Twinning copy', () => {
    const { inv, stats, heal, hp } = rig(8);
    expect(duplicatePractice(inv, thread.id)).toBeNull();
    expect(duplicateChoices(inv)).toEqual([]);
    expect(inv.gain(thread.id)).not.toBeNull();
    expect(stats.get('maxHearts')).toBe(4);
    expect(stats.get('invuln')).toBeCloseTo(1.5);
    expect(heal).toHaveBeenLastCalledWith(4, 'menders-thread');
    expect(hp()).toBe(24);
    expect(duplicateChoices(inv)).toContain(thread.id);
    expect(duplicatePractice(inv, thread.id)).not.toBeNull();
    expect(stats.get('maxHearts')).toBe(5);
    expect(stats.get('invuln')).toBeCloseTo(1.75);
    expect(hp()).toBe(40);
    expect(duplicatePractice(inv, thread.id)).not.toBeNull();
    expect(stats.get('maxHearts')).toBe(6);
    expect(stats.get('invuln')).toBeCloseTo(2);
    expect(hp()).toBe(48);
  });
  it('at the cap heals only the existing extra heart, never a nonexistent container', () => {
    const { inv, stats, heal, hp } = rig(8, 15);
    inv.gain(thread.id);
    expect(stats.get('maxHearts')).toBe(15);
    expect(heal).toHaveBeenCalledWith(2, 'menders-thread');
    expect(hp()).toBe(16);
  });
  it('restoring copies rebuilds bonuses without repeating the one-shot healing', () => {
    const { inv, stats, heal } = rig();
    inv.restore([thread.id, thread.id]);
    expect(stats.get('maxHearts')).toBe(5);
    expect(stats.get('invuln')).toBeCloseTo(1.75);
    expect(heal).not.toHaveBeenCalled();
  });
  it('remains a protected covenant gift excluded from Reflecting and rerolls', () => {
    expect(isBoundToRun(thread)).toBe(true);
    expect(isHandedOut(thread)).toBe(true);
    expect(isRerollable(thread)).toBe(false);
    expect(isDuplicable(thread)).toBe(false);
    expect(Object.keys(thread.pools)).toEqual(['covenant']);
  });
});
