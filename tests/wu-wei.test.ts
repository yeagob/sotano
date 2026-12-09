import { describe, expect, it } from 'vitest';
import { EL_LAVA, EL_WATER, elemDef, elemByte } from '../src/content/elements';
import practice, { FREEDIVING_ID, divingVisibility } from '../src/content/items/freediving';
import { BASE_STATS } from '../src/core/stats';
import { Player, type PlayerHooks, type PlayerMedium } from '../src/entities/player';
import type { Input } from '../src/input/input';
import { WU_WEI_ASCENT, WU_WEI_SWIM, wuWeiAttackKind, wuWeiDamage } from '../src/physics/wu-wei';

const water = elemDef(elemByte(EL_WATER, 8))!;
const lava = elemDef(elemByte(EL_LAVA, 8))!;
function pace(feet: PlayerMedium['feet'], head: PlayerMedium['head'], wuWei: boolean, up = false) {
  const p = new Player();
  p.spawnAt(.5, 5, .5);
  const input = {
    hit: () => false, held: (a: string) => up && a === 'jump', move: { x: 1, y: 0 },
    lookDX: 0, lookDY: 0, sensitivity: 1,
  } as unknown as Input;
  const hooks: PlayerHooks = { jump: v => v, land: () => {}, bump: v => v };
  for (let i = 0; i < 80; i++) p.update(1 / 120, input, BASE_STATS,
    (_x, y) => y <= 0, hooks, { feet, head, wuWei });
  return { x: p.body.x, y: p.body.y, z: p.body.z, vx: p.body.vx, vy: p.body.vy, swimming: p.swimming };
}

describe('Wu Wei, the existing port practice', () => {
  it('keeps the fixed former Freediving ID, secret-only pool, fourfold air and existing water view', () => {
    expect(practice.id).toBe(FREEDIVING_ID);
    expect(FREEDIVING_ID).toBe('freediving');
    expect(practice.name).toBe('Wu Wei');
    expect(practice.pools).toEqual({ secret: 1 });
    expect(practice.stats).toEqual([{ stat: 'breath', layer: 'mul', value: 4 }]);
    expect(divingVisibility('water', 10, true)).toBe(24);
    expect(divingVisibility('water', 10, false)).toBe(10);
    expect(divingVisibility('lava', 10, true)).toBe(10);
  });

  it('uses the real movement integrator for underwater horizontal speed and controlled ascent', () => {
    const native = pace(water, water, false, true), owned = pace(water, water, true, true);
    expect(owned.swimming).toBe(true);
    expect(owned.vx).toBeCloseTo(native.vx * WU_WEI_SWIM, 8);
    expect(owned.y).toBeGreaterThan(native.y + .75);
    // With equal sinking gravity, the asymptotic speed is more than x1.6 of the gravity-reduced ascent.
    expect(owned.vy).toBeGreaterThan(native.vy * WU_WEI_ASCENT);
    expect(pace(water, water, true).vy).toEqual(pace(water, water, false).vy);
  });

  it('leaves dry walking, wading, waterline exits and lava identical', () => {
    for (const [feet, head] of [[null, null], [water, null], [lava, lava]] as const) {
      expect(pace(feet, head, true, true)).toEqual(pace(feet, head, false, true));
    }
  });

  it('adds at most six points and never boosts a zero, drowning, environmental harm or feedback', () => {
    expect(wuWeiDamage(4)).toBeCloseTo(5.4);
    expect(wuWeiDamage(1000)).toEqual(1006);
    expect(wuWeiDamage(0)).toEqual(0);
    expect(wuWeiDamage(-1)).toEqual(-1);
    for (const kind of ['intent', 'beam', 'kick', 'explosion'] as const) expect(wuWeiAttackKind(kind)).toBe(true);
    for (const kind of ['fire', 'contact', 'drown', 'toll', 'suffocate'] as const) expect(wuWeiAttackKind(kind)).toBe(false);
  });
});
