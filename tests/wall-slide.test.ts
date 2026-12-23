import { BASE_STATS } from '../src/core/stats';
import { Player } from '../src/entities/player';
import type { Input } from '../src/input/input';
import { branchGifts, holdsAllBranchPractices } from '../src/game/branch-gifts';
import { branchPlans } from '../src/world/branches';
import { describe, expect, it } from 'vitest';
import { clingSide, moveAlongWall, wallWish } from '../src/physics/wall-slide';


const body = { x: 0.7, y: 1.5, z: 0.5, vx: 0, vy: -12, vz: 0, hw: .3, h: 1.8, onGround: false };
const wall = (x: number, y: number, z: number) => x === 1 && y >= 1 && z === 0;

describe('the cling (Yielding to the Wall, owner review of #891: it is glue)', () => {
  it('takes a falling body leaning into a wall, on that side only', () => {
    expect(clingSide(body, wall, 1, 0)).toEqual([1, 0]);
    expect(clingSide(body, wall, -1, 0)).toBeNull();
    expect(clingSide(body, wall, 0, 0)).toBeNull();
  });
  it('the initial catch requires falling and a wall, not ground or rising', () => {
    expect(clingSide({ ...body, onGround: true }, wall, 1, 0)).toBeNull();
    expect(clingSide({ ...body, vy: 5 }, wall, 1, 0)).toBeNull();
    expect(clingSide({ ...body, z: 1.5 }, wall, 1, 0)).toBeNull();
  });
});

describe('project the camera controls onto each wall', () => {
  const sides = [[1,0],[-1,0],[0,1],[0,-1]] as const;
  for (const side of sides) {
    it('keeps analog magnitudes and signs on wall ' + side, () => {
      const facing = Math.atan2(-side[0], -side[1]);
      for (const angle of [0, Math.asin(.1), Math.PI/4, Math.PI/2, Math.PI, -Math.PI/2]) {
        const yaw = facing + angle;
        for (const pitch of [0,.45,-.45,1.55]) {
          const wish = (f: number, s: number) => wallWish(side, f, s, yaw, pitch);
          expect(wish(1,0).tangent).toBeCloseTo(-Math.sin(angle)*Math.cos(pitch));
          expect(wish(0,1).tangent).toBeCloseTo(Math.cos(angle));
          expect(wish(-1,0).tangent).toBeCloseTo(-wish(1,0).tangent);
          expect(wish(0,-1).tangent).toBeCloseTo(-wish(0,1).tangent);
          expect(wish(.3,0).vertical).toBeCloseTo(.3*Math.sin(pitch));
          expect(wish(0,1).vertical).toBeCloseTo(0);
          const diag = wish(1,1);
          expect(Math.hypot(diag.vertical,diag.tangent)).toBeLessThanOrEqual(1 + 1e-12);
        }
      }
    });
  }
});

describe('wall-slide branch reward', () => {
  it('is the dry leaves\' branch\'s gift, at its ball\'s centre, and one of the six the moment needs (owner\'s decision on #891)', () => {
    const plans = branchPlans(128, 128, 120);
    const gift = branchGifts(plans, id => id === 'wall-slide');
    const crumble = plans.find(b => b.mechanic === 'crumble')!;
    expect(gift).toEqual([{ branch: crumble.index, item: 'wall-slide', x: crumble.ball[0] + 0.5, y: crumble.ball[1], z: crumble.ball[2] + 0.5 }]);
    expect(holdsAllBranchPractices(id => id !== 'wall-slide')).toBe(false);
  });
});


/** The real Player falling beside a wall at x 1 (every height), leaning into it: `move` and `press` drive it. */
function rig(stats: Partial<typeof BASE_STATS> = {}) {
  const p = new Player();
  p.spawnAt(.6999, 30.5, .5);
  p.yaw = -Math.PI / 2;
  p.body.vy = -9;
  const st = { press: false, fire: false };
  const move = { x: 0, y: 1 };
  const input = {
    hit: (a: string) => st.press && a === 'jump', held: (a: string) => st.fire && a === 'fire', move, lookDX: 0, lookDY: 0, sensitivity: 0,
  } as unknown as Input;
  let jumps = 0;
  const hooks = { jump: (v: number) => { jumps++; return v; }, land: () => {}, bump: (v: number) => v };
  const solid = (x: number) => x === 1;
  const all = { ...BASE_STATS, wallSlide: 1, ...stats };
  const step = (n = 1) => { for (let k = 0; k < n; k++) { p.update(1 / 60, input, all, solid, hooks); st.press = false; } };
  return { p, move, st, step, jumps: () => jumps };
}

describe('the real Player clings', () => {
  it('climbs, descends and moves sideways while still able to shoot', () => {
    const { p, move, st, step } = rig();
    step();
    expect(p.clinging).toBe(true);
    const y = p.body.y, z = p.body.z;
    p.pitch = Math.PI / 2; // aim up to climb
    step(60); expect(p.body.y).toBeCloseTo(y + 3 * Math.sin(1.55), 5);
    move.y = -1; step(60); expect(p.body.y).toBeCloseTo(y, 5);
    move.y = 0; move.x = 1; st.fire = true; step(60);
    expect(Math.abs(p.body.z - z)).toBeCloseTo(3, 5);
    expect(p.clinging).toBe(true);
    expect([p.body.vx, p.body.vy, p.body.vz]).toEqual([0, 0, 0]);
  });

  it('a jump without the Double Jump or the Wall Jump lets go and drops straight down, with no jump and no new cling', () => {
    const { p, move, st, step, jumps } = rig();
    step();
    const { x, z, y } = p.body;
    st.press = true; step();
    expect(p.clinging).toBe(false);
    expect(jumps()).toBe(0);
    // straight down: still leaning into the wall, or away from it, the body does not move across and does not cling again
    step(20); move.y = -1; step(20);
    expect(p.body.x).toBeCloseTo(x, 6);
    expect(p.body.z).toBeCloseTo(z, 6);
    expect(p.body.y).toBeLessThan(y - 2);
    expect(p.clinging).toBe(false);
  });

  it('the Wall Jump jumps from the cling', () => {
    const { p, st, step, jumps } = rig({ airJumps: 1, wallJumps: 1 });
    step();
    expect(p.clinging).toBe(true);
    st.press = true; step();
    expect(jumps()).toBe(1);
    expect(p.body.vy).toBeGreaterThan(0);
    expect(p.clinging).toBe(false);
  });

  it('the Double Jump jumps from the cling', () => {
    const { p, st, step, jumps } = rig({ airJumps: 1 });
    step();
    st.press = true; step();
    expect(jumps()).toBe(1);
    expect(p.body.vy).toBeGreaterThan(0);
  });

  it('without the practice there is no cling: the body falls', () => {
    const { p, step } = rig({ wallSlide: 0 });
    const y = p.body.y;
    step(10);
    expect(p.clinging).toBe(false);
    expect(p.body.y).toBeLessThan(y - 1);
  });
});

describe('wall-relative movement is bounded', () => {
  const patch = (x: number, y: number, z: number) => x === 1 && y >= 0 && y <= 4 && z >= 0 && z <= 3;
  function player() { return { ...body, x: .6999, y: 1.5, z: 1.5 }; }
  it.each([[1,0],[0,1],[0,-1],[-1,0]])('does not leave the wall or skip an edge on a long frame (%i,%i)', (vertical,lateral) => {
    const b = player();
    moveAlongWall(b, patch, [1,0], vertical, lateral, 4);
    expect(clingSide({ ...b, vy: -1 }, patch, 1, 0)).toEqual([1,0]);
    expect(b.y).toBeGreaterThan(-2); expect(b.y).toBeLessThan(5);
    expect(b.z).toBeGreaterThan(-.3); expect(b.z).toBeLessThan(4.3);
  });
  it('cannot cross a full wall gap even when the frame ends on another patch', () => {
    const b = player();
    const gap = (x: number,y: number,z: number) => x === 1 && y >= 0 && y <= 4 && z !== 3;
    moveAlongWall(b, gap, [1,0], 0, 1, 4);
    expect(b.z).toBeLessThanOrEqual(2.701);
  });
  it('stops against a projecting block instead of clipping through it', () => {
    const b = player();
    const obstacle = (x: number,y: number,z: number) => patch(x,y,z) || (x === 0 && y >= 1 && y <= 4 && z === 3);
    moveAlongWall(b, obstacle, [1,0], 0, 1, 4);
    expect(b.z).toBeLessThanOrEqual(2.701);
  });
  it('normalizes diagonal input and keeps a blocked axis independent', () => {
    const b = player(); const z = b.z;
    moveAlongWall(b, patch, [1,0], Math.SQRT1_2, Math.SQRT1_2, 1);
    expect(b.y).toBeGreaterThan(1.5); expect(b.z).toBeGreaterThan(z);
    expect(Math.hypot(b.y - 1.5,b.z-z)).toBeLessThanOrEqual(3.001);
  });
});
