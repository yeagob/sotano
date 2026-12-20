import { describe, expect, it, vi } from 'vitest';
import { Rng, RunRandom } from '../src/core/rng';
import { POTIONS } from '../src/content/potions';
import { ROOM_CLEAR, ROOM_CLEAR_POTION_SHARE, rollRoomClearReward } from '../src/content/tables/rewards';

describe('the standard room clear pool', () => {
  it('does not open a potion roll when a cleared room rolled empty', () => {
    const ordinary = new Rng(1), potion = new Rng(2), chance = vi.spyOn(potion, 'chance');
    vi.spyOn(ordinary, 'next').mockReturnValue(.99);
    expect(rollRoomClearReward(ordinary, potion, { floor: 1, luck: 0 })).toEqual({ pickup: null, potion: null });
    expect(chance).not.toHaveBeenCalled();
  });

  it('sustains the original success frequency while replacing about 5% of successes with eligible drinks', () => {
    const rr = new RunRandom(2026), ctx = { floor: 1, luck: 0 };
    let drops = 0, potions = 0;
    for (let seed = 0; seed < 10000; seed++) {
      const expected = ROOM_CLEAR.roll(rr.fork('clear', seed), ctx);
      const r = rollRoomClearReward(rr.fork('clear', seed), rr.fork('potion', seed), ctx);
      expect(!!(r.pickup || r.potion)).toBe(!!expected);
      if (!r.potion) {
        expect(r.pickup).toBe(expected ?? null);
        if (r.pickup) drops++;
        continue;
      }
      expect(r.pickup).toBeNull();
      expect(POTIONS[r.potion].meal).toBeFalsy();
      expect(POTIONS[r.potion].tier).toBeLessThan(3);
      potions++;
    }
    expect(potions / (drops + potions)).toBeCloseTo(ROOM_CLEAR_POTION_SHARE, 1);
    expect(potions / (drops + potions)).toBeGreaterThan(.04);
    expect(potions / (drops + potions)).toBeLessThan(.06);
  });
});
