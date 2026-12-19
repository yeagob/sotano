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

describe('Wu Wei voluntary water exit', () => {
  const surface = 5.875;
  function pool(owned: boolean, liquid = water, ceiling = Infinity, dt = 1 / 60) {
    const p = new Player();
    p.spawnAt(.5, 3.2, .5);
    let held = false;
    let pressed = false;
    const input = {
      hit: (a: string) => pressed && a === 'jump', held: (a: string) => held && a === 'jump',
      move: { x: 0, y: 0 }, lookDX: 0, lookDY: 0, sensitivity: 1,
    } as unknown as Input;
    const jumps: number[] = [];
    const hooks: PlayerHooks = { jump: (v, air) => { jumps.push(air); return v; }, land: () => {}, bump: () => 0 };
    return {
      p, jumps,
      step(next: boolean, stats = BASE_STATS) {
        pressed = next && !held;
        held = next;
        const feet = p.body.y + .1 < surface ? liquid : null;
        const head = p.body.y + p.eyeHeight < surface ? liquid : null;
        p.update(dt, input, stats, (_x, y) => y < 3 || y >= ceiling, hooks, {
          feet, head, wuWei: owned, waterSurface: owned && feet === water ? surface : undefined,
        });
        return p.body.y;
      },
    };
  }

  it.each([30, 60, 120])('reaches roughly ten blocks above free water with the real mover at %i Hz', hz => {
    const sim = pool(true, water, Infinity, 1 / hz);
    let peak = 0;
    for (let i = 0; i < hz * 4; i++) peak = Math.max(peak, sim.step(true));
    expect(peak - surface).toBeGreaterThan(9.8);
    expect(peak - surface).toBeLessThan(10.2);
    expect(sim.jumps).toEqual([]); // never consumes or pretends to be a ground/air jump
  });

  it('only takes a fresh press after re-entry; keeping jump held never causes a second breach', () => {
    const sim = pool(true);
    let crossings = 0;
    let wasHigh = false;
    for (let i = 0; i < 400; i++) {
      const high = sim.step(true) > surface + 5;
      if (high && !wasHigh) crossings++;
      wasHigh = high;
    }
    expect(crossings).toBe(1);
    for (let i = 0; i < 120 && sim.p.body.y + .2 > surface; i++) sim.step(false);
    expect(sim.p.body.y + .2).toBeLessThanOrEqual(surface);
    let peak = 0;
    for (let i = 0; i < 220; i++) peak = Math.max(peak, sim.step(true));
    expect(peak - surface).toBeCloseTo(10, 1);
  });

  it('never breaches from a splash without a press, without the practice, or from lava', () => {
    for (const [sim, held] of [[pool(true), false], [pool(false), true], [pool(true, lava), true]] as const) {
      let peak = 0;
      for (let i = 0; i < 240; i++) peak = Math.max(peak, sim.step(held));
      expect(peak - surface).toBeLessThan(2);
    }
    const entering = pool(true);
    entering.p.spawnAt(.5, surface + 3, .5);
    let maxVelocityInWater = 0;
    for (let i = 0; i < 240; i++) {
      entering.step(true);
      if (entering.p.body.y <= surface + 1) maxVelocityInWater = Math.max(maxVelocityInWater, entering.p.body.vy);
    }
    expect(maxVelocityInWater).toBeLessThan(7);
  });

  it('collides with a ceiling and does not increase later air jumps', () => {
    const capped = pool(true, water, 7);
    for (let i = 0; i < 180; i++) {
      capped.step(true);
      expect(capped.p.body.y + capped.p.body.h).toBeLessThan(7);
    }
    const airJump = { ...BASE_STATS, airJumps: 1 };
    const open = pool(true);
    for (let i = 0; i < 240 && open.p.body.y < surface + 2; i++) open.step(true, airJump);
    expect(open.p.body.y).toBeGreaterThan(surface + 2);
    open.step(false, airJump);
    open.step(true, airJump);
    expect(open.jumps).toEqual([1]);
    expect(open.p.body.vy).toBeCloseTo(8.4 * Math.SQRT2 - 28 / 60);
  });
});
