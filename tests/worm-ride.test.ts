import { describe, expect, it } from 'vitest';
import { SandWorm, WORM } from '../src/entities/sand-worm';
import { RIDE, clearHeight, heldByStep, plateLocal, plateWorld, rampOver, spotFrom, spotHolds, type RidePlate } from '../src/entities/worm-ride';
import { boxHits } from '../src/physics/voxel-collide';
import { desertRig, ride, type RideMode } from './helpers/worm-rider';

const RATES = [60, 30, 20];

function ready(seed: number, dt: number) {
  const r = desertRig(SandWorm, seed);
  r.surface(dt);
  const clear = () => [4, 5, 6].every(k => { const s = r.worm.segments[k]; return s.top > r.ground(s.x, s.z) + 2; });
  const board = (k: number, w = 0, over = .3) => {
    r.worm.rider = null;
    for (let i = 0; i < 4000 && !clear(); i++) r.worm.update(dt, null, true);
    expect(clear()).toBe(true);
    r.board(k, w, over);
  };
  return { ...r, board, b: r.player.body };
}

describe('riding the worm over the real dunes', () => {
  for (const hz of RATES) for (const mode of ['still', 'walk', 'jump', 'walk-jump', 'flank'] as RideMode[])
    it(`${mode} at ${hz} frames a second never drops the rider nor puts them in the sand`, () => {
      for (const seed of [7920, 15838]) {
        const r = ride(SandWorm, seed, 1 / hz, mode, 40);
        expect(r.causes).toEqual([]);
        expect(r.falls).toBe(0);
        expect(r.buried).toBe(0);
        expect(r.mounted / r.seconds).toBeGreaterThan(mode.includes('jump') ? .42 : .99);
        if (mode.startsWith('walk')) expect(r.crossings).toBeGreaterThan(15);
      }
    });

  for (const hz of RATES) {
    const dt = 1 / hz;
    it(`a fall from any height lands on the plate and stays on it at ${hz} frames a second`, () => {
      const { worm, step, board, b } = ready(11, dt);
      for (const over of [1, 3, 8, 15, 25]) for (const w of [0, 5, -7]) {
        board(5, w, over);
        for (let t = 0; t < 2; t += dt) {
          const s = worm.segments[5];
          if (!worm.rider) [b.x, b.z] = plateWorld(s, 0, w);
          step(dt);
        }
        expect(worm.rider, `${over} over, ${w} across`).not.toBeNull();
      }
    });

    it(`walking off the flank is one clean dismount onto the sand at ${hz} frames a second`, () => {
      const { worm, player, step, board, solid, b } = ready(12, dt);
      board(5);
      for (let t = 0; t < 1; t += dt) step(dt);
      const s = worm.segments[5];
      player.yaw = Math.atan2(s.hz, -s.hx);
      let left = -1, caught = 0, grounded = -1;
      for (let t = 0; t < 4; t += dt) {
        step(dt, left < 0 || t - left < .6 ? 1 : 0);
        if (left < 0 && !worm.rider) left = t;
        if (left >= 0 && worm.rider) caught++;
        if (left >= 0 && grounded < 0 && b.onGround) grounded = t;
        expect(boxHits(solid, b.x, b.y, b.z, b.hw, b.h)).toBe(false);
      }
      expect(left).toBeGreaterThan(1);
      expect(grounded - left).toBeLessThan(1);
      expect(caught).toBe(0);
    });

    it(`the dive sets the rider down on the sand once and does not take them again at ${hz} frames a second`, () => {
      const { worm, step, board, ground, b } = ready(11, dt);
      board(5);
      for (let t = 0; t < 1; t += dt) step(dt);
      worm.window = 0;
      let released = 0, height = NaN;
      for (let was = true; worm.state === 'cruise' || worm.state === 'dive';) {
        step(dt);
        const now = !!worm.rider;
        if (was && !now) { released++; height = b.y - ground(b.x, b.z); }
        was = now;
      }
      expect(released).toBe(1);
      expect(Math.abs(height)).toBeLessThan(1);
      expect(worm.rider).toBeNull();
    });

    it(`a tame head steered in tight circles keeps its rider seated at ${hz} frames a second`, () => {
      const { worm, player, step, b } = ready(13, dt);
      worm.tamed = true;
      for (let t = 0; t < 12; t += dt) worm.update(dt, null, true);
      player.spawnAt(worm.segments[0].x, worm.segments[0].top + .3, worm.segments[0].z);
      const yaw = player.yaw;
      for (let t = 0; t < 25; t += dt) {
        worm.steer(Math.cos(t * 1.3), Math.sin(t * 1.3));
        step(dt);
        if (t < .5) continue;
        expect(worm.seated).toBe(true);
        expect(b.y).toBeGreaterThanOrEqual(worm.segments[0].top - 1e-6);
      }
      expect(player.yaw).toBe(yaw);
    });
  }

  it('a jump keeps the place over the plate and adds the rise of the plate, never a fall', () => {
    const { worm, step, board, b } = ready(12, 1 / 60);
    board(5, 3);
    for (let t = 0; t < 1; t += 1 / 60) step(1 / 60);
    const before = { ...worm.rider! };
    step(1 / 60, 0, true);
    expect(worm.rider).toBeNull();
    expect(b.vy).toBeGreaterThan(7.5);
    let frames = 0;
    for (; frames < 90 && !worm.rider; frames++) step(1 / 60);
    expect(frames).toBeGreaterThan(15);
    expect(worm.rider!.seg).toBe(before.seg);
    expect(worm.rider!.u).toBeCloseTo(before.u, 1);
    expect(worm.rider!.w).toBeCloseTo(before.w, 1);
  });

  it('a player thrown by the worm who comes down on its back lands there instead of falling through it', () => {
    for (const hz of RATES) {
      const { worm, step, board, b } = ready(12, 1 / hz);
      board(5, 0, 6);
      worm.releasePlayer();
      expect(worm.releasingPlayer).toBe(true);
      let lowest = Infinity;
      for (let t = 0; t < 1.5; t += 1 / hz) {
        const s = worm.segments[5];
        if (!worm.rider) { b.x = s.x; b.z = s.z; }
        step(1 / hz);
        lowest = Math.min(lowest, b.y - worm.segments[5].top);
      }
      expect(worm.rider).not.toBeNull();
      expect(lowest).toBeGreaterThanOrEqual(-1e-6);
    }
  });

  it('a body moved away by something else is not pulled back, and a loaded worm has no rider', () => {
    const { worm, step, board, b } = ready(12, 1 / 60);
    board(5);
    for (let i = 0; i < 30; i++) step(1 / 60);
    expect(worm.rider).not.toBeNull();
    b.x += 40; b.y += 30;
    const x = b.x;
    step(1 / 60);
    expect(worm.rider).toBeNull();
    expect(Math.abs(b.x - x)).toBeLessThan(.2);
    board(5);
    for (let i = 0; i < 30; i++) step(1 / 60);
    const saved = worm.saveState();
    expect(worm.calm).toBe(false);
    worm.loadState({ ...saved, state: 'hidden' });
    expect(worm.rider).toBeNull();
    expect(worm.calm).toBe(true);
  });
});

describe('the deck between two plates', () => {
  const plate = (x: number, top: number): RidePlate => ({ x, y: top - WORM.radius, z: 0, hx: -1, hz: 0, top });
  const half = WORM.plate / 2;

  it('climbs from the lower plate to the higher one before the seam, never inside it', () => {
    const plates = [plate(0, 13), plate(9, 10)];
    let last = 0;
    for (let x = 9; x >= 4.5; x -= .05) {
      const at = spotFrom(plates, 1, x, 0);
      expect(at.seg).toBe(1);
      const rise = rampOver(plates, at, half, .3);
      expect(rise).toBeGreaterThanOrEqual(last);
      expect(rise - last).toBeLessThan(.12);
      last = rise;
    }
    expect(last).toBeCloseTo(3);
    expect(rampOver(plates, spotFrom(plates, 1, 4.4, 0), half, .3)).toBe(0);
  });

  it('keeps the wedge on the outside of a bend, and only the two ends and the flanks let go', () => {
    const a: RidePlate = { x: 0, y: 0, z: 0, hx: 1, hz: 0, top: 8 }, c = Math.cos(.5), s = Math.sin(.5);
    const plates = [a, { x: -4.5 - 4.5 * c, y: 0, z: -4.5 * s, hx: c, hz: s, top: 8 }];
    for (let w = -8; w <= 8; w += .5) for (let u = -4; u >= -7; u -= .25) {
      const [x, z] = plateWorld(a, u, w), at = spotFrom(plates, 0, x, z);
      expect(plateLocal(plates[at.seg], x, z)[0]).toBeCloseTo(at.u);
      if (Math.abs(at.w) <= WORM.radius) expect(spotHolds(plates, at, half, WORM.radius, .3)).toBe(true);
    }
    expect(spotHolds(plates, { seg: 0, u: 4.9, w: 0 }, half, WORM.radius, .3)).toBe(false);
    expect(spotHolds(plates, { seg: 1, u: -4.9, w: 0 }, half, WORM.radius, .3)).toBe(false);
    expect(spotHolds(plates, { seg: 1, u: 0, w: 8.4 }, half, WORM.radius, .3)).toBe(false);
  });

  it('a neighbour over the climb is a wall, and terrain is stepped over one block at a time', () => {
    const plates = [plate(0, 10 + RIDE.climb + 1), plate(9, 10)];
    expect(rampOver(plates, { seg: 1, u: 4.4, w: 0 }, half, .3)).toBe(0);
    expect(heldByStep(plates, { seg: 1, u: 4.4, w: 0 }, half, .3).u).toBeCloseTo(4.2);
    const body = { x: .5, y: 10, z: .5, vx: 0, vy: 0, vz: 0, hw: .3, h: 1.8, onGround: true };
    const step = (x: number, y: number) => x >= 1 && y <= 10;
    expect(clearHeight(step, body, 1.5, 10, .5, 11.05)).toBe(11);
    expect(clearHeight((x, y) => x >= 1 && y <= 11, body, 1.5, 10, .5, 11.05)).toBeNull();
    expect(clearHeight((x, y) => step(x, y) || y >= 12, body, 1.5, 10, .5, 11.05)).toBeNull();
  });
});
