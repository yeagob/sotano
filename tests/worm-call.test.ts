import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { STAT_LIMITS } from '../src/core/stats';
import { RUN_SPEED } from '../src/entities/stance';
import { SandWorm, WORM, WORM_MAX_WALK_SPEED, wormWalkRate, type WormBody } from '../src/entities/sand-worm';
import { JUMP_V, WALK } from '../src/physics/jump';
import { DUNE_PACE } from '../src/physics/sand-travel';
import { BIOME, BIOME_BLEND, BIOME_R, Biomes } from '../src/world/biomes';
import { inWormDesert, WORM_CALL_MARGIN, WORM_DESERT_DIST } from '../src/world/worm-desert';

const step = .05;
function rig(draw = 0, habitat?: (x: number, z: number) => boolean) {
  const rand = new Rng(53);
  let foot: 'sand' | 'diamond' | 'other' = 'sand';
  const worm = new SandWorm({ random: () => rand.next(), firstCallDraw: () => draw, returnDraw: () => .5,
    ground: () => 20, crack: () => {}, footing: () => foot, habitat }, 0, WORM_DESERT_DIST);
  const body: WormBody = { x: 0, y: 20, z: 2300, vx: 0, vy: 0, vz: 0, hw: .3, h: 1.8, onGround: true };
  const frames = (seconds: number, speed = 0, input = speed > 0) => {
    for (let i = 0; i < Math.round(seconds / step); i++) {
      body.x += (i % 2 ? -1 : 1) * speed * step;
      worm.update(step, body, true, input);
    }
  };
  return { worm, body, frames, foot: (material: typeof foot) => { foot = material; } };
}

describe('the desert worm responds to real vibration (#895)', () => {
  it('uses the walking base and the maximum sustainable run, not the desired input', () => {
    expect(wormWalkRate(0)).toBe(0);
    expect(wormWalkRate(WALK / 2)).toBeCloseTo(.75);
    expect(wormWalkRate(WALK)).toBeCloseTo(1.5);
    expect(wormWalkRate((WALK + WORM_MAX_WALK_SPEED) / 2)).toBeCloseTo(1.75);
    expect(wormWalkRate(WORM_MAX_WALK_SPEED)).toBe(2);
    expect(wormWalkRate(WORM_MAX_WALK_SPEED * 2)).toBe(2);
  });

  it('counts the fastest valid Journey glide as real movement and caps it at double', () => {
    const cap = WALK * STAT_LIMITS.moveSpeed[1] * RUN_SPEED * DUNE_PACE;
    expect(WORM_MAX_WALK_SPEED).toBeCloseTo(cap);
    const r = rig();
    r.frames(20, cap);
    expect(r.worm.walked).toBeCloseTo(40 - step * 2);
    r.frames(10, cap * 2); // an impossible teleport-sized displacement is not a footstep
    expect(r.worm.walked).toBeCloseTo(40 - step * 2);
  });

  it('seeds the clock, preserves credit on Continue and does not count idle, walls or aimless drift', () => {
    const r = rig(.5);
    expect(r.worm.waitNeeded).toBe(150);
    expect(rig(0).worm.waitNeeded).toBe(120);
    expect(rig(1 - Number.EPSILON).worm.waitNeeded).toBeCloseTo(180);
    r.frames(180, 0, true); r.frames(15, WALK, false);
    expect(r.worm.walked).toBe(0);
    r.frames(20, WALK);
    expect(r.worm.walked).toBeCloseTo(30);
    const save = r.worm.saveState();
    const continued = rig(.5);
    continued.worm.loadState(save);
    expect(continued.worm.waitNeeded).toBe(150);
    expect(continued.worm.walked).toBeCloseTo(30);
  });

  it('calls in about 80 seconds of normal walking for a 120-second draw, beyond the old basin', () => {
    const habitat = (x: number, z: number) => new Biomes(53, 0, 0).desertInterior(x, z, WORM.radius);
    const b = new Biomes(53,0,0);
    const r = rig(0, (x,z) => b.desertInterior(x,z,WORM.radius));
    expect(habitat(r.body.x,r.body.z)).toBe(true);
    expect(inWormDesert(0,0,r.body.x,r.body.z)).toBe(false);
    r.frames(79, WALK);
    expect(r.worm.state).toBe('hidden');
    r.frames(1.1, WALK);
    expect(r.worm.state).toBe('telegraph');
    expect(Math.hypot(r.worm.emerge[0] - r.body.x, r.worm.emerge[1] - r.body.z)).toBeCloseTo(24, 0);
    r.frames(14);
    expect(r.worm.state).toBe('cruise');
    expect(r.worm.head.z).toBeGreaterThan(2130);
    expect(r.worm.segments.every(s => b.desertInterior(s.x,s.z,0))).toBe(true);
  });

  it('awards one real landing, caps falls at thirty, and waits for sand after a diamond refuge', () => {
    const r = rig();
    r.body.onGround = false;
    r.frames(20, WALK);
    expect(r.worm.walked).toBe(0);
    r.body.onGround = true;
    r.worm.landing(JUMP_V, 'sand');
    expect(r.worm.walked).toBe(10);
    r.worm.landing(JUMP_V * 4, 'sand');
    expect(r.worm.walked).toBe(40);
    r.foot('diamond'); r.frames(.05);
    r.worm.landing(JUMP_V * 4, 'other');
    expect(r.worm.walked).toBe(0);
    r.worm.landing(JUMP_V, 'sand');
    expect(r.worm.walked).toBe(10);
    r.worm.update(step, r.body, true, true, false);
    expect(r.worm.walked).toBe(0);
  });

  it('continues to require grounded walking for a killed worm to return, and keeps tame worms tame', () => {
    const r = rig();
    r.worm.loadState({ ...r.worm.saveState(), state:'dead' });
    r.body.onGround = false; r.frames(10, WALK); r.worm.landing(JUMP_V * 5, 'sand');
    r.body.onGround = true;
    r.frames(10, WALK);
    expect(r.worm.saveState().returnRemaining).toBeCloseTo(140);
    r.worm.loadState({ ...r.worm.saveState(), state:'hidden', tamed:true, rewarded:true });
    r.frames(180, WALK); r.worm.landing(JUMP_V * 5, 'sand');
    expect(r.worm.state).toBe('hidden');
  });
});

describe('the worm call margin follows the real warped desert', () => {
  for (const generation of [50, 60]) {
    it(`starts 150 blocks after the Void edge and rejects either lateral edge in generation ${generation}`, () => {
      const biomes = new Biomes(0xbeef, 30, 45, generation);
      const boundary = BIOME_R + BIOME_BLEND / 2;
      expect(biomes.kind(30, 45 + boundary + WORM_CALL_MARGIN - 1)).toBe(BIOME.desert);
      expect(biomes.desertInterior(30, 45 + boundary + WORM_CALL_MARGIN - 1, WORM_CALL_MARGIN)).toBe(false);
      expect(biomes.desertInterior(30, 45 + boundary + WORM_CALL_MARGIN, WORM_CALL_MARGIN)).toBe(true);
      expect(biomes.desertInterior(30 + 800, 45 + 2300, WORM_CALL_MARGIN)).toBe(true);
      expect(inWormDesert(30,45,830,2345)).toBe(false);
      for (const side of [-1, 1]) {
        let x = 30;
        while (Math.abs(x - 30) < 4000 && biomes.kind(x + side, 2345) === BIOME.desert) x += side;
        expect(biomes.kind(x, 2345)).toBe(BIOME.desert);
        expect(biomes.kind(x + side, 2345)).not.toBe(BIOME.desert);
        expect(biomes.desertInterior(x - side * 100, 2345, WORM_CALL_MARGIN)).toBe(false);
      }
    });
  }
});
