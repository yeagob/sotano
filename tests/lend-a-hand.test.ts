// Tender la mano (Lend a Hand, issue #1076, docs/design/not-built/practices/LEND-A-HAND.md): a grappling hook on the right
// button. The rope is pure logic (src/physics/grapple.ts) driven here through the real Player and real worlds: the giant
// tree's branch story as the game grows it, and an indoor stone room. Physics: the pendulum's period against the analytic
// one, the steady reel, the swing after a release, the tap that cuts. Safety: the hook and the rope never pass through a
// block, the anchor's loss cuts the rope, and no body is left inside a block. Rules: placement still wins, branch 0's ball
// holds the practice, and Fartlek stays in the treasure pool. Climbing (cling, wall jump) still works with the hook.

import { describe, expect, it } from 'vitest';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import lendAHand from '../src/content/items/lend-a-hand';
import { SYNERGIES } from '../src/content/synergies';
import { ES } from '../src/i18n/locales/es';
import { AIR, MAT } from '../src/content/materials';
import { Rng } from '../src/core/rng';
import { BASE_STATS, type Stats } from '../src/core/stats';
import { Player, type PlayerHooks } from '../src/entities/player';
import { branchGifts, branchSwapCandidates } from '../src/game/branch-gifts';
import { rightButtonVerb, useButtonHooks } from '../src/input/context-button';
import type { Input } from '../src/input/input';
import { ItemPools, isHandedOut } from '../src/items/pool';
import { isStackable } from '../src/items/types';
import { validateCatalogue, validateItem } from '../src/items/validate';
import {
  castHook, Grapple, HOOK_RANGE, pendulumPeriod, REEL_SPEED, ROPE_MIN, ropeClear, ropeHolds, TAP_S, TIE_Y, type Rope,
} from '../src/physics/grapple';
import { GRAVITY } from '../src/physics/jump';
import { boxHits } from '../src/physics/voxel-collide';
import { BRANCH_PRACTICES } from '../src/world/branches';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { GiantTree, NEW_TREE_LAYOUT, TREE_STORIES } from '../src/world/tree';
import { VoxelWorld } from '../src/world/world';

type Solid = (x: number, y: number, z: number) => boolean;
type Mat = (x: number, y: number, z: number) => number;

/** The real Player in `solid`, with a fake input: `move` and the jump press drive it. */
function rig(solid: Solid, stats: Partial<Stats> = {}) {
  const p = new Player();
  const move = { x: 0, y: 0 };
  const pressed = new Set<string>();
  const input = { hit: (a: string) => pressed.has(a), held: () => false, move, lookDX: 0, lookDY: 0, sensitivity: 1 } as unknown as Input;
  let jumps = 0;
  const hooks: PlayerHooks = { jump: v => { jumps++; return v; }, land: () => {}, bump: v => v };
  const s = { ...BASE_STATS, grapple: 1, ...stats };
  let time = 0;
  const frame = (dt = 1 / 120, jump = false) => {
    if (jump) pressed.add('jump');
    p.update(dt, input, s, solid, hooks);
    pressed.clear();
    time += dt;
  };
  return { p, move, frame, jumps: () => jumps, now: () => time };
}

/** The distance from the rope's tie (the right hand) to its anchor. */
const reach = (p: Player, r: Rope) => Math.hypot(p.body.x - r.ax, p.body.y + TIE_Y - r.ay, p.body.z - r.az);

/** No part of the body is inside a block. */
const clear = (p: Player, solid: Solid) => !boxHits(solid, p.body.x, p.body.y, p.body.z, p.body.hw, p.body.h);

/** A rope hung from the bottom face of block (0, 60, 0), its free length `length`. */
const ceilingRope = (length: number): Rope => ({ cx: 0, cy: 60, cz: 0, mat: MAT.stone, ax: 0.5, ay: 59.98, az: 0.5, length });
const oneBlock: Solid = (x, y, z) => (x === 0 && y === 60 && z === 0) || y <= -300;

/** Hangs the player from `rope` at angle `theta` (radians, in the x-y plane), still. */
function hang(p: Player, rope: Rope, theta: number, length = rope.length) {
  p.spawnAt(rope.ax + length * Math.sin(theta), rope.ay - length * Math.cos(theta) - TIE_Y, rope.az);
  p.body.onGround = false;
  p.grapple.rope = rope;
}

describe('Tender la mano: the practice', () => {
  it('validates, sits in the catalogue, is a non-stackable movement Body practice handed out by id only', () => {
    expect(validateItem(lendAHand)).toEqual([]);
    expect(validateCatalogue(ITEMS, SYNERGIES)).toEqual([]);
    expect(ITEM_BY_ID.get('lend-a-hand')).toBe(lendAHand);
    expect(lendAHand.tags).toEqual(['root', 'body', 'movement']);
    expect(lendAHand.stats).toEqual([{ stat: 'grapple', layer: 'add', value: 1 }]);
    expect(isStackable(lendAHand)).toBe(false);
    expect(isHandedOut(lendAHand)).toBe(true);
    expect(lendAHand.effect).toContain(`up to ${HOOK_RANGE} blocks`);
    expect(ES.content.items['lend-a-hand']?.effect).toContain(`hasta ${HOOK_RANGE} bloques`);
    // no pool draws it: 400 runtime draws (past the pool's end, into the fallback to any item) never hand it out
    const pools = new ItemPools(ITEMS), rng = new Rng(1);
    for (let k = 0; k < 400; k++) expect(pools.drawRuntime('treasure', rng)).not.toBe('lend-a-hand');
  });

  it('replaces Fartlek in branch 0\'s ball only; Fartlek stays in the treasure pool, one copy, unchanged', () => {
    expect(BRANCH_PRACTICES[0]).toBe('lend-a-hand');
    expect(BRANCH_PRACTICES).not.toContain('fartlek');
    expect(BRANCH_PRACTICES.slice(1)).toEqual(['double-jump', 'wall-slide', 'wall-jump', 'irimi', 'ledge-grab']);
    const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
    const t = new GiantTree(w, SURFACE_Y, i => new Rng(31 + i), undefined, undefined, NEW_TREE_LAYOUT);
    const gift = branchGifts(t.branchPlans, id => ITEM_BY_ID.has(id)).find(g => g.branch === 0)!;
    expect(gift.item).toBe('lend-a-hand');
    expect(t.branchPlans[0].angle).toBe(0);
    expect(t.branchPlans[0].mechanic).toBe('slide');
    const fartlek = ITEM_BY_ID.get('fartlek')!;
    expect(fartlek.pools).toEqual({ treasure: 1 });
    expect(isHandedOut(fartlek)).toBe(false);
    expect(new ItemPools(ITEMS).drawAmong(['fartlek'], new Rng(1))).toBe('fartlek');
    // the duplicate rule: the hook is never a swap (no pool draws it); Fartlek is one again, now that no ball waits with it
    const waiting = new Set(BRANCH_PRACTICES);
    expect(branchSwapCandidates(ITEMS, () => false)).not.toContain('lend-a-hand');
    expect(branchSwapCandidates(ITEMS, id => waiting.has(id))).toContain('fartlek');
  });
});

describe('the right button: placement still wins (one rule, rightButtonVerb)', () => {
  it('a block in hand in the placement zone places; anything else with the practice is the hook; without it, place', () => {
    expect(rightButtonVerb({ hook: true, holding: true, placeZone: true })).toBe('place');
    expect(rightButtonVerb({ hook: true, roped: true, holding: true, placeZone: true })).toBe('hook');
    expect(rightButtonVerb({ hook: true, holding: true, placeZone: false })).toBe('hook');
    expect(rightButtonVerb({ hook: true, holding: false, placeZone: true })).toBe('hook');
    expect(rightButtonVerb({ hook: true, holding: false, placeZone: false })).toBe('hook');
    for (const holding of [true, false]) for (const placeZone of [true, false]) expect(rightButtonVerb({ hook: false, holding, placeZone })).toBe('place');
  });

  it('the touch use button shows the hook while a rope is out, or while it can bite and no flask is on top', () => {
    const base = { hook: true, roped: false, holding: false, placeZone: false, target: true, flask: false };
    expect(useButtonHooks(base)).toBe(true);
    expect(useButtonHooks({ ...base, target: false })).toBe(true);
    expect(useButtonHooks({ ...base, target: false, holding: true })).toBe(false);
    expect(useButtonHooks({ ...base, flask: true, holding: true })).toBe(false);
    expect(useButtonHooks({ ...base, holding: true, placeZone: true })).toBe(false);
    expect(useButtonHooks({ ...base, holding: true, placeZone: false })).toBe(true);
    expect(useButtonHooks({ ...base, roped: true, target: false, flask: true, holding: true, placeZone: true })).toBe(true);
    expect(useButtonHooks({ ...base, hook: false, roped: true })).toBe(false);
  });
});

describe('the button: fire, reel, swing, cut', () => {
  const bite = (): Rope => ceilingRope(8);

  it('a press with no rope fires; the press that fired never cuts on its release, however quick', () => {
    const g = new Grapple();
    expect(g.mode).toBe('free');
    expect(g.press(0, bite)).toBe('fired');
    expect(g.mode).toBe('reel');
    expect(g.release(0.05)).toBe('swing');
    expect(g.mode).toBe('swing');
    expect(g.rope).not.toBeNull();
    // a miss does nothing
    const m = new Grapple();
    expect(m.press(0, () => null)).toBe('missed');
    expect(m.release(0.05)).toBe('none');
    expect(m.mode).toBe('free');
  });

  it('a tap (shorter than TAP_S) with a rope out cuts it; a hold reels, its release swings; repeatable', () => {
    const g = new Grapple();
    g.press(0, bite); g.release(1);
    expect(g.press(2, bite)).toBe('held');
    expect(g.mode).toBe('reel');
    expect(g.release(2 + TAP_S + 0.3)).toBe('swing');
    expect(g.press(3, bite)).toBe('held');
    expect(g.release(3 + TAP_S + 0.1)).toBe('swing');
    expect(g.rope).not.toBeNull();
    expect(g.press(4, bite)).toBe('held');
    expect(g.release(4 + TAP_S * 0.5)).toBe('cut');
    expect(g.mode).toBe('free');
    expect(g.rope).toBeNull();
    // and the next press fires a new hook
    expect(g.press(5, bite)).toBe('fired');
  });
});

describe('the rope\'s physics on the real Player', () => {
  it('swings as a pendulum: the period matches 2π√(L/g) within 3 %, for two lengths', () => {
    for (const L of [4, 9]) {
      const { p, frame } = rig(oneBlock);
      const rope = ceilingRope(L);
      hang(p, rope, 0.15);
      const dt = 1 / 120, crossings: number[] = [];
      let prev = p.body.x - rope.ax, t = 0;
      while (crossings.length < 4 && t < 20) {
        frame(dt); t += dt;
        const x = p.body.x - rope.ax;
        // a crossing of the vertical going from + to −, timed by linear interpolation inside the frame
        if (prev > 0 && x <= 0) crossings.push(t - dt * (x / (x - prev)));
        prev = x;
      }
      expect(crossings.length).toBe(4);
      const period = (crossings[3] - crossings[0]) / 3;
      expect(Math.abs(period / pendulumPeriod(L, GRAVITY) - 1), `L ${L}: ${period}`).toBeLessThan(0.03);
      // it stays on the rope the whole time (a pendulum, not a fall)
      expect(Math.abs(reach(p, rope) - L)).toBeLessThan(0.05);
    }
  });

  it('holding reels in at a steady REEL_SPEED, down to ROPE_MIN; release swings, it does not free the body', () => {
    const { p, frame, now } = rig(oneBlock);
    const rope = ceilingRope(9);
    hang(p, rope, 0);
    expect(p.grapple.press(now(), () => null)).toBe('held');
    const dt = 1 / 120;
    const samples: [number, number][] = [];
    for (let k = 0; k < 72; k++) { frame(dt); samples.push([now(), reach(p, rope)]); }
    // between 0.1 s and 0.5 s the distance falls at the reel's speed, steadily (every 0.1 s slice within 5 %)
    const at = (s: number) => samples.find(([t]) => t >= s - 1e-9)![1];
    for (let s = 0.1; s < 0.45; s += 0.1) expect(Math.abs((at(s) - at(s + 0.1)) / 0.1 / REEL_SPEED - 1), `slice ${s}`).toBeLessThan(0.05);
    for (let k = 0; k < 120; k++) frame(dt);
    expect(reach(p, rope)).toBeCloseTo(ROPE_MIN, 1);
    // let go after a long hold: the rope stays on, the body swings on its new length instead of falling
    expect(p.grapple.release(now())).toBe('swing');
    p.body.vx = 4;
    for (let k = 0; k < 240; k++) frame(dt);
    expect(p.grapple.mode).toBe('swing');
    expect(reach(p, rope)).toBeLessThan(ROPE_MIN + 0.05);
  });

  it('the swing keeps its way in the air (no walk brake) and the small push steers it', () => {
    const still = rig(oneBlock), pushed = rig(oneBlock);
    for (const r of [still, pushed]) hang(r.p, ceilingRope(6), 0.3);
    pushed.move.y = 1; pushed.p.yaw = 0; // forward is −z: a push across the swing
    let far = 0;
    for (let k = 0; k < 600; k++) { still.frame(); pushed.frame(); if (k >= 360) far = Math.max(far, Math.abs(still.p.body.x - 0.5)); }
    // the unpushed swing has kept its energy (after 3 s it still reaches 90 % of its first amplitude; the walk's pull would stop it in a second: no walk brake), stays
    // in its plane, and the pushed one has moved sideways
    expect(far).toBeGreaterThan(0.9 * 6 * Math.sin(0.3));
    expect(Math.abs(still.p.body.z - 0.5)).toBeLessThan(1e-6);
    expect(pushed.p.body.z).toBeLessThan(0.3);
  });
});

/** The giant tree's branch story, grown as the game grows it. */
function branchWorld() {
  const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
  for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) w.data[w.idx(x, SURFACE_Y, z)] = MAT.grass;
  const t = new GiantTree(w, SURFACE_Y, i => new Rng(31 + i), undefined, undefined, NEW_TREE_LAYOUT);
  t.grow(TREE_STORIES.findIndex(s => s.key === 'branches'));
  return { w, t };
}

/** An indoor stone room, 16 × 10 × 16, floor at y 0, ceiling at y 9, a pillar of two by two in the middle. */
function room() {
  const w = new VoxelWorld(16, 12, 16);
  for (let z = 0; z < 16; z++) for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) {
    const shell = y === 0 || y === 9 || x === 0 || x === 15 || z === 0 || z === 15;
    const pillar = (x === 7 || x === 8) && (z === 7 || z === 8);
    if (shell || pillar) w.data[w.idx(x, y, z)] = MAT.stone;
  }
  return w;
}

/** Every point of the straight line from (o) to the hit point, but its last hair, is in air. */
function lineInAir(solid: Solid, o: [number, number, number], q: [number, number, number]) {
  const d = Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]), n = Math.ceil(d / 0.01);
  for (let i = 0; i < n - 3; i++) {
    const k = i / n, x = o[0] + (q[0] - o[0]) * k, y = o[1] + (q[1] - o[1]) * k, z = o[2] + (q[2] - o[2]) * k;
    if (solid(Math.floor(x), Math.floor(y), Math.floor(z))) return false;
  }
  return true;
}

/** Runs the body for `seconds`, checking after every frame that it is in no block and the rope (if any) crosses none. */
function watch(r: ReturnType<typeof rig>, solid: Solid, seconds: number, each?: (k: number) => void) {
  let snapped = 0;
  for (let k = 0; k < seconds * 120; k++) {
    each?.(k);
    r.frame();
    if (r.p.ropeSnapped) snapped++;
    expect(clear(r.p, solid), `frame ${k}: the body is in a block`).toBe(true);
    const rope = r.p.grapple.rope;
    if (rope) expect(ropeClear(rope, r.p.body.x, r.p.body.y + TIE_Y, r.p.body.z, solid), `frame ${k}: the rope crosses a block`).toBe(true);
  }
  return snapped;
}

describe('no tunnelling: the hook and the rope never pass through a block', () => {
  it('on the giant tree\'s first branch: 400 casts from its tip bite the first block on their line, never one behind', () => {
    const { w, t } = branchWorld();
    const solid: Solid = (x, y, z) => w.solid(x, y, z), mat: Mat = (x, y, z) => w.get(x, y, z);
    const tip = t.branchPlans[0].tip;
    const eye: [number, number, number] = [tip[0] + 0.5, tip[1] + 1 + 1.62, tip[2] + 0.5];
    const rng = new Rng(5);
    let bites = 0;
    for (let k = 0; k < 400; k++) {
      const u = rng.next() * 2 - 1, a = rng.next() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      const d: [number, number, number] = [Math.cos(a) * s, u, Math.sin(a) * s];
      const rope = castHook(solid, mat, ...eye, ...d, { x: eye[0], y: eye[1] - 0.3, z: eye[2] });
      if (!rope) continue;
      bites++;
      expect(solid(rope.cx, rope.cy, rope.cz)).toBe(true);
      expect(Math.hypot(rope.ax - eye[0], rope.ay - eye[1], rope.az - eye[2])).toBeLessThanOrEqual(HOOK_RANGE + 0.05);
      expect(lineInAir(solid, eye, [rope.ax, rope.ay, rope.az]), `cast ${k}`).toBe(true);
    }
    // the ball of leaves over the tip, the platform and the limb are all in range: many casts bite
    expect(bites).toBeGreaterThan(40);
  });

  it('on the giant tree\'s first branch: swinging off the tip under the ball, reeling and letting go, nothing crosses a block', () => {
    const { w, t } = branchWorld();
    const solid: Solid = (x, y, z) => w.solid(x, y, z), mat: Mat = (x, y, z) => w.get(x, y, z);
    const b = t.branchPlans[0];
    const r = rig(solid);
    r.p.spawnAt(b.tip[0] + 0.5, b.tip[1] + 1, b.tip[2] + 0.5);
    const e = r.p.body;
    // straight up from the tip: the ball of leaves
    const rope = castHook(solid, mat, e.x, e.y + 1.62, e.z, 0.05, 1, 0, { x: e.x, y: e.y + TIE_Y, z: e.z })!;
    expect(rope).not.toBeNull();
    expect(rope.cy).toBeGreaterThan(b.tip[1]);
    r.p.grapple.rope = rope;
    r.p.body.vx = 7; r.p.body.vy = 6; r.move.y = 1; r.p.yaw = -Math.PI / 2;
    watch(r, solid, 6, k => {
      if (k === 120) r.p.grapple.press(r.now(), () => null);
      if (k === 300) r.p.grapple.release(r.now());
    });
  });

  it('in an indoor room: the hook bites the pillar in its way, never the ceiling behind it', () => {
    const w = room(), solid: Solid = (x, y, z) => w.solid(x, y, z), mat: Mat = (x, y, z) => w.get(x, y, z);
    const eye: [number, number, number] = [3.5, 2.62, 7.5];
    const to = [12, 8.9, 7.6];
    const d = [to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]] as const;
    const rope = castHook(solid, mat, ...eye, ...d, { x: 3.5, y: 2.3, z: 7.5 })!;
    expect([7, 8]).toContain(rope.cx);
    expect(rope.cy).toBeLessThan(9);
    expect(lineInAir(solid, eye, [rope.ax, rope.ay, rope.az])).toBe(true);
  });

  it('in an indoor room: a rope whose line comes to cross the pillar snaps; the body is never in a block', () => {
    const w = room(), solid: Solid = (x, y, z) => w.solid(x, y, z), mat: Mat = (x, y, z) => w.get(x, y, z);
    const r = rig(solid);
    r.p.spawnAt(3.5, 1, 7.5);
    // hook the ceiling just this side of the pillar, then swing round the pillar's far side
    const e = r.p.body;
    const rope = castHook(solid, mat, e.x, e.y + 1.62, e.z, 2.5, 6, 0.3, { x: e.x, y: e.y + TIE_Y, z: e.z })!;
    expect(rope.cy).toBe(9);
    r.p.grapple.rope = rope;
    r.p.body.vx = 9; r.p.body.vy = 7; r.p.body.vz = 3;
    r.p.grapple.press(r.now(), () => null);
    const snapped = watch(r, solid, 4, k => { if (k === 30) r.p.grapple.release(r.now()); });
    // a rope laid straight across the pillar is refused at once
    const across: Rope = { cx: 12, cy: 9, cz: 7, mat: MAT.stone, ax: 12.5, ay: 8.98, az: 7.5, length: 12 };
    const s = rig(solid);
    s.p.spawnAt(3.5, 1, 7.5);
    s.p.grapple.rope = across;
    s.frame();
    expect(s.p.grapple.rope).toBeNull();
    expect(s.p.ropeSnapped).toBe(true);
    expect(clear(s.p, solid)).toBe(true);
    expect(snapped).toBeGreaterThanOrEqual(0);
  });

  it('reeling toward a wall stops the body at the wall: the collision moves it, never the rope', () => {
    const w = room(), solid: Solid = (x, y, z) => w.solid(x, y, z), mat: Mat = (x, y, z) => w.get(x, y, z);
    const r = rig(solid);
    r.p.spawnAt(4.5, 1, 4.5);
    const e = r.p.body;
    // the wall at x 15, aimed slightly up
    const rope = castHook(solid, mat, e.x, e.y + 1.62, e.z, 1, 0.25, 0, { x: e.x, y: e.y + TIE_Y, z: e.z })!;
    expect(rope.cx).toBe(15);
    r.p.grapple.rope = rope;
    r.p.grapple.press(r.now(), () => null);
    watch(r, solid, 3);
    expect(r.p.body.x).toBeLessThanOrEqual(15 - r.p.body.hw + 1e-6);
    expect(r.p.body.x).toBeGreaterThan(14);
    // cut: the body stays clear of every block
    r.p.grapple.cut();
    watch(r, solid, 1);
  });

  it('never bites what is out of reach: a block past HOOK_RANGE is a miss', () => {
    const far: Solid = (x, y, z) => x === Math.floor(0.5 + HOOK_RANGE + 1) && y === 0 && z === 0;
    const near: Solid = (x, y, z) => x === Math.floor(0.5 + HOOK_RANGE - 2) && y === 0 && z === 0;
    const at = { x: 0.5, y: 0.5, z: 0.5 };
    expect(castHook(far, () => MAT.stone, 0.5, 0.5, 0.5, 1, 0, 0, at)).toBeNull();
    expect(castHook(near, () => MAT.stone, 0.5, 0.5, 0.5, 1, 0, 0, at)).not.toBeNull();
  });
});

describe('the rope ends by itself', () => {
  it('when the anchor block is broken or replaced', () => {
    const w = room(), solid: Solid = (x, y, z) => w.solid(x, y, z), mat: Mat = (x, y, z) => w.get(x, y, z);
    const rope = castHook(solid, mat, 4.5, 2.62, 4.5, 0, 1, 0, { x: 4.5, y: 2.3, z: 4.5 })!;
    expect(ropeHolds(rope, solid, mat)).toBe(true);
    w.set(rope.cx, rope.cy, rope.cz, MAT.dirt);
    expect(ropeHolds(rope, solid, mat)).toBe(false);
    w.set(rope.cx, rope.cy, rope.cz, AIR);
    expect(ropeHolds(rope, solid, mat)).toBe(false);
    w.set(rope.cx, rope.cy, rope.cz, MAT.stone);
    expect(ropeHolds(rope, solid, mat)).toBe(true);
  });

  it('on a floor change, a respawn or travel (spawnAt): no rope, no held button, the body clear', () => {
    const w = room(), solid: Solid = (x, y, z) => w.solid(x, y, z);
    const r = rig(solid);
    hang(r.p, { cx: 5, cy: 9, cz: 5, mat: MAT.stone, ax: 5.5, ay: 8.98, az: 5.5, length: 5 }, 0.4);
    r.p.grapple.press(r.now(), () => null);
    r.frame();
    r.p.spawnAt(10.5, 1, 10.5);
    expect(r.p.grapple.rope).toBeNull();
    expect(r.p.grapple.mode).toBe('free');
    expect(r.p.grapple.held).toBe(false);
    watch(r, solid, 1);
  });
});

describe('climbing still works with the hook', () => {
  /** A wall whose face is at x 1, every height; the floor far below. */
  const wall: Solid = (x, y) => x >= 1 || y <= -300;
  const climb = { wallSlide: 1, airJumps: 1, wallJumps: 1 };

  function atWall() {
    const r = rig(wall, climb);
    r.p.spawnAt(0.6999, 30.5, 0.5);
    r.p.yaw = -Math.PI / 2; // forward is +x, into the wall
    r.p.body.vy = -9;
    r.move.y = 1;
    return r;
  }

  it('with the practice held and no rope: the cling takes, and the wall jump jumps from it', () => {
    const r = atWall();
    r.frame();
    expect(r.p.clinging).toBe(true);
    r.frame(1 / 120, true);
    expect(r.jumps()).toBe(1);
    expect(r.p.clinging).toBe(false);
  });

  it('with a rope out and swinging: the cling still takes and the wall jump still jumps; reeling pulls off the wall', () => {
    const r = atWall();
    r.p.grapple.rope = { cx: 1, cy: 40, cz: 0, mat: MAT.stone, ax: 0.98, ay: 40.5, az: 0.5, length: 12 };
    r.frame();
    expect(r.p.clinging).toBe(true);
    r.frame(1 / 120, true);
    expect(r.jumps()).toBe(1);
    // cling again, then reel: the rope lets go of the wall and draws the body up
    const s = atWall();
    s.p.grapple.rope = { cx: 1, cy: 40, cz: 0, mat: MAT.stone, ax: 0.98, ay: 40.5, az: 0.5, length: 12 };
    s.frame();
    expect(s.p.clinging).toBe(true);
    const y0 = s.p.body.y;
    s.p.grapple.press(s.now(), () => null);
    for (let k = 0; k < 30; k++) s.frame();
    expect(s.p.clinging).toBe(false);
    expect(s.p.body.y).toBeGreaterThan(y0 + 1);
    expect(clear(s.p, wall)).toBe(true);
  });
});
