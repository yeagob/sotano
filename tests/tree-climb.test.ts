// The climb of the giant tree (issues #317, #328 and #329; docs/design/built/levels/giant-tree/TRUNK.md and
// BRANCHES.md). The trunk: each story has its own broken stair (a gap a jump cannot cross and building can, broken treads to
// hop, plugs of earth to dig, the galleries' waterfall to swim up), and the whole climb is passable with no practice by
// digging and placing blocks; the Leaves are reached on foot after it. The branches: eight limbs about 45 degrees apart
// in every seed (issue #891), each as long as the world's box allows; six carry a platform course with its own mechanic,
// fixed, each crossed by the real body at base stats to its ball of leaves, and two are empty.
import { describe, expect, it } from 'vitest';
import { EL_WATER, elemKind, isFalling, isSource } from '../src/content/elements';
import { ITEM_BY_ID } from '../src/content/items';
import { AIR, MAT } from '../src/content/materials';
import { Rng } from '../src/core/rng';
import { BASE_STATS } from '../src/core/stats';
import { EYE } from '../src/entities/player';
import { raycastVoxels } from '../src/physics/raycast';
import { apex } from '../src/physics/jump';
import { boxHits, type Body } from '../src/physics/voxel-collide';
import {
  BALL_R, BRANCH_ANGLES, BRANCH_INNER, BRANCH_MECHANICS, COURSE_START, BRANCH_PRACTICES, BRANCH_REACH, OLD_TIP, limbLength, standOn, type BranchPlan, type CoursePiece,
} from '../src/world/branches';
import { CourseRunner, cellsAt, offsetAt, pulseOn } from '../src/world/course';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { CROWN_PLACE } from '../src/world/crown';
import {
  GiantTree, NEW_TREE_LAYOUT, PLUG, STAIR_GAPS, TREE_STORIES, junction as treeJunction, stairGap, stairSteps, stairWorks, treadMissing, type TreeLayout,
} from '../src/world/tree';
import { VoxelWorld } from '../src/world/world';
import { branchGifts, holdsAllBranchPractices, walkSlowSpot, WALK_SLOW_ITEM } from '../src/game/branch-gifts';
import { parkour, type Target } from './helpers/parkour';
import { walkRoute, type Waypoint } from './helpers/walker';

const TRUNK = TREE_STORIES.map((_, i) => i).filter(i => TREE_STORIES[i].zone === 'trunk');
const BRANCHES = TREE_STORIES.findIndex(s => s.key === 'branches');
const GALLERIES = TREE_STORIES.findIndex(s => s.key === 'galleries');

const PEACEFUL_LAYOUT: TreeLayout = { ...NEW_TREE_LAYOUT, parkourStairs: false };
const REPAIR_LAYOUT: TreeLayout = { ...PEACEFUL_LAYOUT, peacefulStairs: false };

function tree(seed: number, stories: readonly number[] = TREE_STORIES.map((_, i) => i), layout = REPAIR_LAYOUT) {
  const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
  for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) w.data[w.idx(x, SURFACE_Y, z)] = MAT.grass;
  const t = new GiantTree(w, SURFACE_Y, i => new Rng(seed * 31 + i), undefined, undefined, layout);
  for (const i of stories) t.grow(i);
  return { w, t };
}

/** Mends stair `i` by building: one block laid in every missing tread cell (the gap, the broken treads, the washed-out
 *  flight), and the plugs dug out. `only` limits it to some steps. Returns the blocks laid and dug. */
function mend(w: VoxelWorld, t: GiantTree, i: number, only?: (j: number) => boolean) {
  let laid = 0, dug = 0;
  const plugs = stairWorks(i).filter(k => k.kind === 'plug');
  for (const [x, y, z, j, f] of t.stairCells(i)) {
    if (only && !only(j)) continue;
    if (treadMissing(i, j, f) && w.get(x, y, z) === AIR) { w.data[w.idx(x, y, z)] = MAT.log; w.elem[w.idx(x, y, z)] = 0; laid++; }
    if (plugs.some(k => j >= k.from && j <= k.to)) for (let h = 1; h <= 3; h++) if (w.get(x, y + h, z) === PLUG) { w.data[w.idx(x, y + h, z)] = AIR; dug++; }
  }
  return { laid, dug };
}

/** A point on tread `k` of stair `i`, on the walking line (feet height), at share `f` along the step. */
function tread(t: GiantTree, i: number, k: number, f = 0.5) {
  const [sx, sz] = t.stairAt(i), fy = t.base + stairSteps(i).floor, a = i * 1.3 + (k - 1 + f) * (2 / 4.5);
  return { x: sx + 0.5 + Math.cos(a) * 4.6, y: fy + k, z: sz + 0.5 + Math.sin(a) * 4.6 };
}

type Cell = [number, number, number];
type Box = { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number };
const stands = (w: VoxelWorld, x: number, y: number, z: number) =>
  w.inside(x, y, z) && w.solid(x, y - 1, z) && !w.solid(x, y, z) && !w.solid(x, y + 1, z);
const ALL = (w: VoxelWorld): Box => ({ x0: 0, x1: w.sx - 1, z0: 0, z1: w.sz - 1, y0: 0, y1: w.sy - 1 });

/** A walk on foot (the world test's rule): to a side neighbour one block up with headroom, level, or down to three. */
function walk(w: VoxelWorld, from: Cell, box: Box) {
  const seen = new Set<number>(), queue: Cell[] = [from];
  seen.add(w.idx(...from));
  while (queue.length) {
    const [x, y, z] = queue.pop()!;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (nx < box.x0 || nx > box.x1 || nz < box.z0 || nz > box.z1) continue;
      for (const dy of [1, 0, -1, -2, -3]) {
        const ny = y + dy;
        if (ny < box.y0 || ny > box.y1) continue;
        if (dy === 1 && w.solid(x, y + 2, z)) continue;
        if (dy < 0 && [...Array(-dy)].some((_, k) => w.solid(nx, y - k, nz) || w.solid(nx, y - k + 1, nz))) continue;
        if (!stands(w, nx, ny, nz) || seen.has(w.idx(nx, ny, nz))) continue;
        seen.add(w.idx(nx, ny, nz));
        queue.push([nx, ny, nz]);
        break;
      }
    }
  }
  return seen;
}

/** A generous jumper, wider than any real jump: from a place you stand on, it reaches any place to stand within 3.5
 *  blocks across that is at most one block higher (a ground jump rises 1.26), or any lower, whatever lies between.
 *  It never swims. What it cannot reach, no jump without practices reaches. */
function jumper(w: VoxelWorld, from: Cell, box: Box) {
  const seen = new Set<number>(), queue: Cell[] = [from];
  seen.add(w.idx(...from));
  while (queue.length) {
    const [x, y, z] = queue.pop()!;
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
      if (Math.hypot(dx, dz) > 3.5) continue;
      const nx = x + dx, nz = z + dz;
      if (nx < box.x0 || nx > box.x1 || nz < box.z0 || nz > box.z1) continue;
      for (let ny = Math.min(box.y1, y + 1); ny >= box.y0; ny--) {
        if (!stands(w, nx, ny, nz) || seen.has(w.idx(nx, ny, nz))) continue;
        seen.add(w.idx(nx, ny, nz));
        queue.push([nx, ny, nz]);
      }
    }
  }
  return seen;
}

function courseFalls(w: VoxelWorld, b: BranchPlan): Cell[] {
  const out: Cell[] = [];
  for (const p of b.pieces) for (const [x0, y, z0] of p.cells) {
    const [lx, lz] = p.lat ?? [0, 1];
    const home: Cell[] = p.kind === 'slide'
      ? [...Array(2 * (p.range ?? 0) + 1)].map((_, k): Cell => { const d = k - (p.range ?? 0); return [x0 + d * lx, y, z0 + d * lz]; })
      : p.kind === 'lift' ? [...Array((p.range ?? 0) + 1)].map((_, k): Cell => [x0, y + k, z0]) : [[x0, y, z0]];
    for (const [x, yy, z] of home) {
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (!w.inside(nx, yy, nz) || w.solid(nx, yy, nz) || w.solid(nx, yy + 1, nz)) continue;
        out.push([nx, yy, nz]);
      }
    }
  }
  return out;
}

function trunkBox(t: GiantTree, i: number): Box {
  const r = TREE_STORIES[i].r + 1;
  return { x0: t.cx - r, x1: t.cx + r, z0: t.cz - r, z1: t.cz + r, y0: t.range(i)[0], y1: t.range(i + 1)[1] };
}
const cellOf = (p: { x: number; y: number; z: number }): Cell => [Math.floor(p.x), p.y, Math.floor(p.z)];

describe('the trunk stairs have gaps you rebuild (issue #317)', () => {
  it('teaches jumps, then a double jump or one block, then longer repairs, with intact landings', () => {
    expect(stairGap(0)).toBeNull();
    expect(stairWorks(0).every(k => k.kind === 'treads')).toBe(true);
    expect(stairWorks(1).length).toBeGreaterThanOrEqual(2);
    expect(stairWorks(1).every(k => k.kind !== 'plug')).toBe(true);
    expect(stairWorks(2).some(k => k.kind === 'falls')).toBe(true);
    expect(stairWorks(3).some(k => k.kind === 'plug')).toBe(true);
    expect(TRUNK.map(i => STAIR_GAPS[TREE_STORIES[i].key]?.len ?? 0)).toEqual([0, 1, 2, 2]);
    for (const i of TREE_STORIES.keys()) {
      const g = stairGap(i);
      if (!TRUNK.includes(i)) { expect(g).toBeNull(); expect(stairWorks(i)).toEqual([]); continue; }
      const works = [...stairWorks(i), ...(g ? [g] : [])].sort((a, b) => a.from - b.from);
      for (let k = 1; k < works.length; k++) expect(works[k].from - works[k - 1].to).toBeGreaterThanOrEqual(i === 3 ? 2 : 3);
      if (!g) continue;
      const height = g.to - g.from + 2;
      expect(height).toBeGreaterThan(apex(0));
      if (i === 1) expect(height).toBeLessThan(apex(0) + apex(1));
      expect(g.to).toBeLessThan(stairSteps(i).steps - 1);
    }
  });

  it('climbs the first two flights end to end with ordinary jumps and a single air jump in Rings', () => {
    for (const i of [0, 1]) {
      const { w, t } = tree(42, [i, i + 1]);
      const solid = (x: number, y: number, z: number) => w.solid(x, y, z);
      const route: Target[] = [];
      const gap = stairGap(i);
      const from = tread(t, i, 1);
      for (let j = 2; j <= stairSteps(i).steps; j++) {
        if (j === gap?.from) continue;
        route.push({ at: tread(t, i, j, treadMissing(i, j, 0) ? 0.85 : 0.5), doubleJump: !!gap && j === gap.to + 1 });
      }
      const result = parkour(solid, from, route, { airJumps: i });
      expect(result, TREE_STORIES[i].key).toMatchObject({ ok: true });
      if (!gap) continue;
      expect(parkour(solid, from, route).ok).toBe(false);
      const step = tread(t, i, gap.from);
      w.set(Math.floor(step.x), step.y - 1, Math.floor(step.z), MAT.log);
      route.splice(gap.from - 2, 0, { at: step });
      expect(parkour(solid, from, route)).toMatchObject({ ok: true });
    }
  });

  it('can place every repair against an exposed face within base reach, then climb to the next floor', () => {
    for (const i of [1, 2, 3]) {
      const { w, t } = tree(42, [i, i + 1]);
      const solid = (x: number, y: number, z: number) => w.solid(x, y, z);
      const [sx, sz] = t.stairAt(i), gap = stairGap(i)!;
      const from = tread(t, i, gap.from - 2);
      const route: Target[] = [{ at: tread(t, i, gap.from - 1) }];
      // Nearest reachable faces in Play. A block at the mathematical centre
      // of the missing tread can be out of reach, or have no support.
      const offsets = i === 1 ? [[3, -2]] : [[-5, 1], [-3, 0]];
      let placed = 0;
      for (let j = gap.from; j <= gap.to; j++) {
        const [dx, dz] = offsets[j - gap.from];
        const x = sx + dx, z = sz + dz, y = t.base + stairSteps(i).floor + j - 1;
        route.push({ at: { x: x + 0.5, y: y + 1, z: z + 0.5 }, ready: (_, b) => {
          if (solid(x, y, z)) return true;
          const faces = [[0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0], [0, 0, 1], [0, 0, -1]];
          const canPlace = faces.some(([a, h, c]) => {
            if (!solid(x + a, y + h, z + c)) return false;
            const hit = raycastVoxels(solid, b.x, b.y + EYE, b.z, x + 0.5 + a * 0.505 - b.x,
              y + 0.5 + h * 0.505 - b.y - EYE, z + 0.5 + c * 0.505 - b.z, BASE_STATS.reach);
            return hit && hit.x + hit.nx === x && hit.y + hit.ny === y && hit.z + hit.nz === z;
          });
          if (!canPlace) return false;
          w.set(x, y, z, MAT.dirt);
          placed++;
          return true;
        } });
      }
      for (let j = gap.to + 1; j <= stairSteps(i).steps; j++)
        route.push({ at: tread(t, i, j, treadMissing(i, j, 0) ? 0.85 : 0.5) });
      expect(parkour(solid, from, route), TREE_STORIES[i].key).toMatchObject({ ok: true });
      expect(placed).toBe(offsets.length);
    }
  });

  it('keeps pre-prototype gaps and plugs when a save has no layout, and changes only the first four flights', () => {
    const { w, t } = tree(42);
    const { w: original, t: old } = tree(42, undefined, { ...t.layout, stagedStairs: false });
    const affected = new Set<number>();
    for (const i of TRUNK) {
      expect(stairGap(i, 'original')).toEqual({ from: 13, to: 17 + i });
      const plugs = stairWorks(i, 'original').filter(k => k.kind === 'plug');
      for (const [x, y, z, j, f] of old.stairCells(i)) {
        expect(original.get(x, y, z)).toBe(treadMissing(i, j, f, 'original') ? AIR : MAT.log);
        if (plugs.some(k => k.from <= j && j <= k.to)) expect(original.get(x, y + 1, z)).toBe(PLUG);
        for (let h = 0; h <= 3; h++) affected.add(w.idx(x, y + h, z));
      }
    }
    let changed = 0;
    for (let k = 0; k < w.data.length; k++) {
      if (w.data[k] === original.data[k]) continue;
      expect(affected.has(k), String(w.coords(k))).toBe(true);
      changed++;
    }
    expect(changed).toBeGreaterThan(0);
    expect(Buffer.from(w.elem.buffer).equals(Buffer.from(original.elem.buffer))).toBe(true);
  });

  it('the missing steps are air, the steps either side are whole', () => {
    const { w, t } = tree(3, TRUNK.flatMap(i => [i, i + 1]));
    for (const i of TRUNK) {
      const g = stairGap(i);
      if (!g) continue;
      for (const [x, y, z, j] of t.stairCells(i)) {
        if (j >= g.from && j <= g.to) expect(w.get(x, y, z), `${TREE_STORIES[i].key} step ${j}`).toBe(AIR);
        else if (j === g.from - 1 || j === g.to + 1) expect(w.get(x, y, z), `${TREE_STORIES[i].key} step ${j}`).toBe(MAT.log);
      }
    }
  });

  it('no jump without practices passes a gap: nothing past it is reached from its story, the rest of the stair mended', () => {
    for (const seed of [1, 7, 42]) {
      const { w, t } = tree(seed, TRUNK.flatMap(i => [i, i + 1]));
      for (const i of TRUNK) {
        const g = stairGap(i);
      if (!g) continue;
        mend(w, t, i, j => j < g.from);
        const s = tread(t, i, 1);
        const seen = jumper(w, cellOf(s), trunkBox(t, i));
        const far = t.stairCells(i).filter(c => c[3] > g.to);
        const reached = far.filter(([x, y, z]) => seen.has(w.idx(x, y + 1, z)));
        expect(reached, `seed ${seed} ${TREE_STORIES[i].key}`).toEqual([]);
        const above = t.range(i + 1)[0] + 2;
        expect([...seen].some(k => w.coords(k)[1] >= above), `seed ${seed} ${TREE_STORIES[i].key}`).toBe(false);
        // the jumper does reach the step under the gap, so the test asks the right question
        expect(seen.has(w.idx(...cellOf(tread(t, i, g.from - 1)))), `${TREE_STORIES[i].key} near`).toBe(true);
      }
    }
  });

  it('the real body cannot cross a gap, and crosses it with one block laid per missing step', () => {
    for (const seed of [1, 42]) for (const i of TRUNK) {
      const { w, t } = tree(seed, [i, i + 1]);
      const g = stairGap(i);
      if (!g) continue;
      mend(w, t, i, j => j < g.from);
      const route: Waypoint[] = [];
      for (let k = g.from - 1; k <= g.to + 2; k++) route.push(tread(t, i, k));
      const from = tread(t, i, g.from - 2), solid = (x: number, y: number, z: number) => w.solid(x, y, z);
      expect(walkRoute(solid, from, route).ok, `seed ${seed} ${TREE_STORIES[i].key} unmended`).toBe(false);
      let laid = 0;
      for (let k = g.from; k <= g.to; k++) {
        const p = tread(t, i, k);
        w.data[w.idx(Math.floor(p.x), p.y - 1, Math.floor(p.z))] = MAT.log;
        laid++;
      }
      expect(laid).toBe(STAIR_GAPS[TREE_STORIES[i].key]!.len);
      expect(walkRoute(solid, from, route), `seed ${seed} ${TREE_STORIES[i].key} mended`).toMatchObject({ ok: true });
    }
  });
});

describe('the broken climb (issue #328): treads to hop, plugs to dig, a waterfall to swim', () => {
  it('every broken tread and every leap is crossed by the real body with one ground jump, no block laid', () => {
    for (const seed of [2, 9]) for (const i of TRUNK) for (const k of stairWorks(i)) {
      if (k.kind !== 'treads' && k.kind !== 'leap') continue;
      const { w, t } = tree(seed, [i, i + 1]);
      mend(w, t, i, j => j < k.from || j > k.to);
      const solid = (x: number, y: number, z: number) => w.solid(x, y, z);
      const route: Target[] = [];
      for (let j = k.from; j <= k.to; j++) route.push({ at: tread(t, i, j, 0.85) });
      route.push({ at: tread(t, i, k.to + 1) }, { at: tread(t, i, k.to + 2) });
      const res = parkour(solid, tread(t, i, k.from - 1, 0.5), route);
      expect(res, `seed ${seed} ${TREE_STORIES[i].key} ${k.kind} ${k.from}`).toMatchObject({ ok: true });
    }
  });

  it('a plug of earth stops the walk up the stair until it is dug', () => {
    for (const i of TRUNK) for (const k of stairWorks(i)) {
      if (k.kind !== 'plug') continue;
      const { w, t } = tree(4, [i, i + 1]);
      mend(w, t, i, j => j < k.from || j > k.to);
      const box = trunkBox(t, i), from = cellOf(tread(t, i, k.from - 1)), past = cellOf(tread(t, i, k.to + 1));
      expect(walk(w, from, box).has(w.idx(...past)), `${TREE_STORIES[i].key} plugged`).toBe(false);
      const { dug } = mend(w, t, i, j => j >= k.from && j <= k.to);
      expect(dug, TREE_STORIES[i].key).toBeGreaterThan(0);
      expect(walk(w, from, box).has(w.idx(...past)), `${TREE_STORIES[i].key} dug`).toBe(true);
    }
  });

  it('the galleries hold a waterfall beside the washed-out flight: a source under the ceiling, falling water to the floor', () => {
    const falls = stairWorks(GALLERIES).filter(k => k.kind === 'falls');
    expect(falls).toHaveLength(1);
    expect(TRUNK.filter(i => i !== GALLERIES).every(i => stairWorks(i).every(k => k.kind !== 'falls'))).toBe(true);
    const { w, t } = tree(5, [GALLERIES, GALLERIES + 1]);
    const cols = t.fallsCells(GALLERIES, falls[0].to + 1);
    expect(cols.length).toBeGreaterThanOrEqual(2);
    const fy = t.base + stairSteps(GALLERIES).floor, top = t.range(GALLERIES)[1];
    for (const [x, z] of cols) {
      expect(isSource(w.elemAt(x, top, z)), 'source on top').toBe(true);
      for (let y = fy; y < top; y++) {
        expect(w.get(x, y, z), `air ${y}`).toBe(AIR);
        expect(elemKind(w.elemAt(x, y, z)), `water ${y}`).toBe(EL_WATER);
        expect(isFalling(w.elemAt(x, y, z)), `falling ${y}`).toBe(true);
      }
    }
    expect(t.waters).toHaveLength(1);
  });

  it('no jump climbs past the washed-out flight; the real body swims up the waterfall and steps out onto the stair', () => {
    for (const seed of [1, 33]) {
      const { w, t } = tree(seed, [GALLERIES, GALLERIES + 1]);
      const k = stairWorks(GALLERIES).find(q => q.kind === 'falls')!, out = k.to + 1;
      mend(w, t, GALLERIES, j => j > out);
      const seen = jumper(w, cellOf(tread(t, GALLERIES, 1)), trunkBox(t, GALLERIES));
      expect(seen.has(w.idx(...cellOf(tread(t, GALLERIES, out)))), `seed ${seed} jumper`).toBe(false);
      const cols = t.fallsCells(GALLERIES, out), fy = t.base + stairSteps(GALLERIES).floor;
      const foot = { x: cols.reduce((a, c) => a + c[0], 0) / cols.length + 0.5, y: fy, z: cols.reduce((a, c) => a + c[1], 0) / cols.length + 0.5 };
      // start on the floor a few blocks out from the waterfall's foot
      const [sx, sz] = t.stairAt(GALLERIES), ox = foot.x - (sx + 0.5), oz = foot.z - (sz + 0.5), od = Math.hypot(ox, oz);
      const from = { x: foot.x + ox / od * 1.5, y: fy, z: foot.z + oz / od * 1.5 };
      const solid = (x: number, y: number, z: number) => w.solid(x, y, z);
      const res = parkour(solid, from, [{ at: foot }, { at: tread(t, GALLERIES, out), swim: true }, { at: tread(t, GALLERIES, out + 1) }],
        { elem: (x, y, z) => w.elemAt(x, y, z) });
      expect(res, `seed ${seed} swim`).toMatchObject({ ok: true });
    }
  });

  it('with no practice, the whole climb is passable by building: from the grass to every story and the Leaves', () => {
    const { w, t } = tree(77);
    const stories = (seen: Set<number>) => new Set([...seen].map(k => t.storyAt(w.coords(k)[1])));
    const before = stories(walk(w, [2, SURFACE_Y + 1, 2], ALL(w)));
    expect(before.has(0)).toBe(true);
    expect(before.has(2)).toBe(false);
    let laid = 0, dug = 0;
    for (const i of TRUNK) { const m = mend(w, t, i); laid += m.laid; dug += m.dug; }
    const missing = TRUNK.flatMap(i => t.stairCells(i).filter(([, , , j, f]) => treadMissing(i, j, f)));
    expect(laid).toBe(missing.length);
    const seen = walk(w, [2, SURFACE_Y + 1, 2], ALL(w));
    const after = stories(seen);
    for (let i = 0; i < TREE_STORIES.length; i++) expect(after.has(i), TREE_STORIES[i].key).toBe(true);
    expect(seen.has(w.idx(Math.floor(CROWN_PLACE.x), CROWN_PLACE.y, Math.floor(CROWN_PLACE.z)))).toBe(true);
    expect(dug).toBeGreaterThan(0);
  });

  it('after the trunk, the Leaves are reached on foot from the branch story\'s floor, for every seed tried', () => {
    for (const seed of [1, 7, 42, 99]) {
      const { w, t } = tree(seed, TREE_STORIES.map((_, i) => i).filter(i => i >= BRANCHES - 1));
      const land = tread(t, BRANCHES - 1, stairSteps(BRANCHES - 1).steps);
      const box = { x0: 0, x1: w.sx - 1, z0: 0, z1: w.sz - 1, y0: t.range(BRANCHES)[0], y1: w.sy - 1 };
      const seen = walk(w, cellOf(land), box);
      expect(seen.has(w.idx(Math.floor(CROWN_PLACE.x), CROWN_PLACE.y, Math.floor(CROWN_PLACE.z))), `seed ${seed}`).toBe(true);
    }
  });
});

describe('a peaceful way up the trunk: no block broken, none placed, no practice', () => {
  const outer = (t: GiantTree, i: number, j: number, f: number) => {
    const [sx, sz] = t.stairAt(i), a = i * 1.3 + (j - 1 + f) * (2 / 4.5);
    return { x: sx + 0.5 + Math.cos(a) * 5.6, y: t.base + stairSteps(i).floor + j, z: sz + 0.5 + Math.sin(a) * 5.6 };
  };

  it('the real body climbs every flight from its floor to the next story', () => {
    for (const seed of [1, 7, 42, 77]) {
      const { w, t } = tree(seed, undefined, PEACEFUL_LAYOUT);
      const before = w.data.slice();
      const solid = (x: number, y: number, z: number) => w.solid(x, y, z);
      for (const i of TRUNK) {
        const gap = stairGap(i), held = new Map(t.footholds(i).map((c, k) => [gap!.from + k, c]));
        const plug = stairWorks(i).find(k => k.kind === 'plug'), falls = stairWorks(i).find(k => k.kind === 'falls');
        const route: Target[] = [];
        let from = tread(t, i, 1), first = 2;
        if (falls) {
          const cols = t.fallsCells(i, falls.to + 1), [sx, sz] = t.stairAt(i), y = t.base + stairSteps(i).floor;
          const x = cols.reduce((a, c) => a + c[0], 0) / cols.length + 0.5, z = cols.reduce((a, c) => a + c[1], 0) / cols.length + 0.5;
          const d = Math.hypot(x - sx - 0.5, z - sz - 0.5);
          from = { x: x + (x - sx - 0.5) / d * 1.5, y, z: z + (z - sz - 0.5) / d * 1.5 };
          route.push({ at: { x, y, z } }, { at: tread(t, i, falls.to + 1), swim: true });
          first = falls.to + 2;
        }
        for (let j = first; j <= stairSteps(i).steps; j++) {
          const cell = held.get(j);
          if (cell) route.push({ at: { x: cell[0] + 0.5, y: cell[1] + 1, z: cell[2] + 0.5 } });
          else if (plug && j >= plug.from - 1 && j <= plug.to + 1) route.push({ at: outer(t, i, j, 0.5) });
          else route.push({ at: tread(t, i, j, treadMissing(i, j, 0) ? 0.85 : 0.5) });
        }
        expect(parkour(solid, from, route, { elem: (x, y, z) => w.elemAt(x, y, z) }), `seed ${seed} ${TREE_STORIES[i].key}`).toMatchObject({ ok: true });
      }
      expect(Buffer.from(w.data.buffer).equals(Buffer.from(before.buffer))).toBe(true);
    }
  });

  it('keeps the repair to do: one foothold per missing step, and earth left to dig beside the way through', () => {
    const { w, t } = tree(42, undefined, PEACEFUL_LAYOUT);
    for (const i of TRUNK) {
      const gap = stairGap(i);
      expect(t.footholds(i)).toHaveLength(gap ? gap.to - gap.from + 1 : 0);
      if (gap) expect(t.stairCells(i).filter(([x, y, z, j]) => j >= gap.from && j <= gap.to && w.solid(x, y, z))).toHaveLength(gap.to - gap.from + 1);
      for (const k of stairWorks(i)) if (k.kind === 'plug')
        expect(t.stairCells(i).filter(([x, y, z, j]) => j >= k.from && j <= k.to && w.get(x, y + 1, z) === PLUG).length).toBeGreaterThan(1);
    }
  });

  it('changes nothing outside the four flights, and nothing at all in a run saved without it', () => {
    const next = tree(42, undefined, PEACEFUL_LAYOUT), old = tree(42), { peacefulStairs: _, ...saved } = PEACEFUL_LAYOUT;
    const flights = new Set<number>();
    for (const i of TRUNK) for (const [x, y, z] of old.t.stairCells(i)) for (let h = 0; h <= 3; h++) flights.add(old.w.idx(x, y + h, z));
    let outside = 0, inside = 0;
    for (let k = 0; k < next.w.data.length; k++) if (next.w.data[k] !== old.w.data[k]) { if (flights.has(k)) inside++; else outside++; }
    expect(outside).toBe(0);
    expect(inside).toBeGreaterThan(0);
    expect(Buffer.from(tree(42, undefined, saved).w.data.buffer).equals(Buffer.from(old.w.data.buffer))).toBe(true);
  });
});

describe('the trunk climbed by jumps: more broken, no block broken, none placed, no practice', () => {
  const polar = (t: GiantTree, i: number, j: number, f: number, r: number) => {
    const [sx, sz] = t.stairAt(i), a = i * 1.3 + (j - 1 + f) * (2 / 4.5);
    return { x: sx + 0.5 + Math.cos(a) * r, y: t.base + stairSteps(i).floor + j, z: sz + 0.5 + Math.sin(a) * r };
  };
  const climb = (t: GiantTree, i: number) => {
    const works = stairWorks(i, 'parkour'), falls = works.find(k => k.kind === 'falls'), plug = works.find(k => k.kind === 'plug');
    const held = new Map(t.footholds(i).map(c => [c[1] - t.base - stairSteps(i).floor + 1, c]));
    const route: Target[] = [];
    let from = tread(t, i, 1), first = 2;
    if (falls) {
      const cols = t.fallsCells(i, falls.to + 1), [sx, sz] = t.stairAt(i), y = t.base + stairSteps(i).floor;
      const x = cols.reduce((a, c) => a + c[0], 0) / cols.length + 0.5, z = cols.reduce((a, c) => a + c[1], 0) / cols.length + 0.5;
      const d = Math.hypot(x - sx - 0.5, z - sz - 0.5);
      from = { x: x + (x - sx - 0.5) / d * 1.5, y, z: z + (z - sz - 0.5) / d * 1.5 };
      route.push({ at: { x, y, z } }, { at: tread(t, i, falls.to + 1), swim: true });
      first = falls.to + 2;
    }
    for (let j = first; j <= stairSteps(i).steps; j++) {
      const cell = held.get(j);
      if (cell) route.push({ at: { x: cell[0] + 0.5, y: cell[1] + 1, z: cell[2] + 0.5 } });
      else if (plug && j >= plug.from - 1 && j <= plug.to + 1) route.push({ at: polar(t, i, j, 0.5, 5.6) });
      else route.push({ at: tread(t, i, j, treadMissing(i, j, 0, 'parkour') ? 0.85 : 0.5) });
    }
    return { from, route };
  };

  it('the real body climbs every flight, also with a loose thumb: a softer stick and an early or a late jump', () => {
    for (const seed of [1, 7, 42, 77]) {
      const { w, t } = tree(seed, undefined, NEW_TREE_LAYOUT);
      const before = w.data.slice(), solid = (x: number, y: number, z: number) => w.solid(x, y, z);
      for (const i of TRUNK) for (const hand of [{}, { stick: 0.75 }, { edge: 0.45 }, { edge: 0.2 }]) {
        const { from, route } = climb(t, i);
        expect(parkour(solid, from, route, { ...hand, elem: (x, y, z) => w.elemAt(x, y, z) }), `seed ${seed} ${TREE_STORIES[i].key} ${JSON.stringify(hand)}`).toMatchObject({ ok: true });
      }
      expect(Buffer.from(w.data.buffer).equals(Buffer.from(before.buffer))).toBe(true);
    }
  });

  it('is more broken than before in every flight, with a whole step to rest between works and at both ends', () => {
    const broken = (i: number, style: 'staged' | 'parkour') => {
      const steps = new Set<number>(), gap = stairGap(i, style);
      for (const k of [...stairWorks(i, style), ...(gap ? [gap] : [])]) for (let j = k.from; j <= k.to; j++) steps.add(j);
      return steps.size;
    };
    for (const i of TRUNK) {
      expect(broken(i, 'parkour'), TREE_STORIES[i].key).toBeGreaterThan(broken(i, 'staged'));
      const works = stairWorks(i, 'parkour');
      for (let k = 1; k < works.length; k++) expect(works[k].from - works[k - 1].to, TREE_STORIES[i].key).toBeGreaterThanOrEqual(2);
      expect(works[0].from).toBeGreaterThan(1);
      expect(works[works.length - 1].to).toBeLessThan(stairSteps(i).steps);
    }
  });

  it('whoever falls from any foothold lands on the stair or the floor of the same hall, from where it climbs again', () => {
    const { w, t } = tree(42, undefined, NEW_TREE_LAYOUT);
    for (const i of TRUNK) {
      const floor = t.base + stairSteps(i).floor, box = trunkBox(t, i), start = cellOf(climb(t, i).from);
      for (const [x, y, z] of t.footholds(i)) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let fy = y + 1;
        while (!w.solid(x + dx, fy - 1, z + dz)) fy--;
        expect(fy).toBeGreaterThanOrEqual(floor);
        if (!stands(w, x + dx, fy, z + dz)) continue;
        expect(jumper(w, [x + dx, fy, z + dz], box).has(w.idx(...start)), `${TREE_STORIES[i].key} (${x}, ${y}, ${z})`).toBe(true);
      }
    }
  });

  it('changes nothing outside the four flights, and nothing in a run saved without it', () => {
    const next = tree(42, undefined, NEW_TREE_LAYOUT), old = tree(42, undefined, PEACEFUL_LAYOUT), { parkourStairs: _, ...saved } = NEW_TREE_LAYOUT;
    const flights = new Set<number>();
    for (const i of TRUNK) for (const [x, y, z] of old.t.stairCells(i)) for (let h = 0; h <= 3; h++) flights.add(old.w.idx(x, y + h, z));
    let outside = 0;
    for (let k = 0; k < next.w.data.length; k++) if (next.w.data[k] !== old.w.data[k] && !flights.has(k)) outside++;
    expect(outside).toBe(0);
    expect(Buffer.from(tree(42, undefined, saved).w.data.buffer).equals(Buffer.from(old.w.data.buffer))).toBe(true);
  });
});

/** Runs a branch's course for `secs` seconds with nobody on it (so every piece has been written once). */
function settle(w: VoxelWorld, r: CourseRunner, secs = 0.1) {
  for (let t = 0; t < secs; t += 1 / 60) r.update(t, 1 / 60, w, null);
}

/** The ready test before hopping onto piece `k` (BRANCHES.md): a mover in line and staying so, a pulse that is on long
 *  enough, nothing to wait for otherwise. */
function readyFor(b: BranchPlan, k: number) {
  const p = b.pieces[k], prev = b.pieces[k - 1];
  const ahead = [0.1, 0.3, 0.5, 0.7];
  if (p.kind === 'slide') {
    // in line: the body and the piece share a sideways line (the slide's step, `lat`). From a slide onto a slide, a player
    // waits until the two are side by side and stay so (the body is carried with the one under it until it jumps)
    const [lx, lz] = p.lat ?? [0, 1], side = (x: number, z: number) => x * lx + z * lz;
    const lane = (body: Body) => side(Math.floor(body.x), Math.floor(body.z));
    const carried = (t: number, s: number) => (prev.kind === 'slide' ? offsetAt(prev, t + s) - offsetAt(prev, t) : 0);
    const when = prev.kind === 'slide' ? [0, 0.2, 0.4, 0.6] : ahead;
    return (t: number, body: Body) => when.every(s => cellsAt(p, offsetAt(p, t + s)).some(c => side(c[0], c[2]) === lane(body) + carried(t, s)));
  }
  if (p.kind === 'lift' || prev.kind === 'lift') {
    const top = (q: CoursePiece, t: number) => q.cells[0][1] + (q.kind === 'lift' ? offsetAt(q, t) : 0);
    // the air between the two pieces along the branch (on any axis)
    const gap = Math.min(...p.cells.flatMap(c => prev.cells.map(q => Math.abs((c[0] - q[0]) * b.dir[0] + (c[2] - q[2]) * b.dir[1])))) - 1;
    return (t: number, body: Body) => {
      const mine = Math.round(body.y) - 1;
      return ahead.every(s => {
        const tp = top(p, t + s), tm = top(prev, t + s);
        return tm === mine && (gap >= 2 ? tp === tm : tp - tm <= 1 && tp - tm >= -1);
      });
    };
  }
  if (p.kind === 'pulse') return (t: number) => [0, 0.2, 0.4, 0.6, 0.8, 1.0].every(s => pulseOn(p, t + s))
    && (prev.kind !== 'pulse' || pulseOn(prev, t + 0.35));
  return undefined;
}

function crossBranch(w: VoxelWorld, b: BranchPlan) {
  const r = new CourseRunner(b.pieces);
  settle(w, r);
  const solid = (x: number, y: number, z: number) => w.solid(x, y, z);
  const live = (k: number) => (t: number) => {
    void t;
    const cells = r.current(k);
    return standOn(cells.length ? { ...b.pieces[k], cells } as CoursePiece : b.pieces[k]);
  };
  const route: Target[] = b.pieces.slice(1).map((_, n) => ({ at: live(n + 1), ready: readyFor(b, n + 1) }));
  // to the practice, at the ball's centre
  route.push({ at: { x: b.ball[0] + 0.5, y: b.ball[1], z: b.ball[2] + 0.5 } });
  return parkour(solid, standOn(b.pieces[0]), route, { tick: (t, dt, body) => r.update(t + 0.1, dt, w, body) });
}

describe('the eight branches (issue #329; eight about 45 degrees apart and as long as the box allows, issue #891)', () => {
  const SEEDS = Array.from({ length: 12 }, (_, k) => k * 13 + 1);
  /** A plan without its functions, so two growths compare as data. */
  const plain = (bs: readonly BranchPlan[]) => bs.map(({ at: _at, onCourse: _on, courseCells: _cc, ...rest }) => rest);
  /** How far a cell lies along a branch from a point (positive is outward). */
  const along = (b: BranchPlan, c: readonly number[], from: readonly number[]) => (c[0] - from[0]) * b.dir[0] + (c[2] - from[2]) * b.dir[1];
  const courses = (t: GiantTree) => t.branchPlans.filter(b => b.course);
  /** The least distance, in blocks, from a column to the world's box edges (0 is an edge column). */
  const margin = (x: number, z: number) => Math.min(x, z, WORLD_SIZE.sx - 1 - x, WORLD_SIZE.sz - 1 - z);
  /** The tip platform reaches three blocks round its centre; a course's ball BALL_R round the same column. */
  const reachOf = (b: BranchPlan) => (b.course ? BALL_R : 3);

  it('every seed grows the same eight branches: six courses, each with its own mechanic, and two empty limbs', () => {
    expect(new Set(BRANCH_MECHANICS).size).toBe(6);
    const first = plain(tree(SEEDS[0], [BRANCHES]).t.branchPlans);
    expect(first.map(b => b.angle)).toEqual([0, 90, 135, 180, 315, 270, 45, 225]);
    expect(first.map(b => b.mechanic)).toEqual([...BRANCH_MECHANICS, null, null]);
    expect(first.filter(b => !b.course).map(b => b.pieces)).toEqual([[], []]);
    // eight directions about 45 degrees apart
    expect([...BRANCH_ANGLES].sort((a, c) => a - c)).toEqual([0, 45, 90, 135, 180, 225, 270, 315]);
    for (const seed of SEEDS) {
      const { w, t } = tree(seed, [BRANCHES]);
      expect(plain(t.branchPlans)).toEqual(first);
      for (const b of t.branchPlans) {
        // it starts inside the trunk's wall, on the hall's floor, and its tip is a bough block
        expect(Math.hypot(b.root[0] - t.cx, b.root[1] - t.cz), `${seed} ${b.angle}`).toBeLessThanOrEqual(TREE_STORIES[BRANCHES].r - 3);
        expect(b.limb).toBe(t.base + TREE_STORIES[BRANCHES].y0 + 1);
        // an empty limb's tip is bough; a course has nothing under its ball (owner review of #891)
        expect(w.get(b.tip[0], b.tip[1], b.tip[2]), `${seed} ${b.angle} tip`).toBe(b.course ? AIR : MAT.bough);
        for (const p of b.pieces) if (p.kind === 'static') for (const [x, y, z] of p.cells) expect(w.get(x, y, z), `${seed} ${b.mechanic} still`).toBe(p.mat);
      }
      for (const b of courses(t)) {
        const kinds = new Set(b.pieces.map(p => p.kind));
        const want = { slide: 'slide', lift: 'lift', crumble: 'crumble', switch: 'switch', pulse: 'pulse', beams: 'static' }[b.mechanic!];
        expect(kinds.has(want as CoursePiece['kind']), `${b.mechanic}`).toBe(true);
      }
    }
    // the seed changes nothing outside the trunk: no loose cubes, nothing that could read as a reward mid-course
    const a = tree(1, [BRANCHES]), c = tree(14, [BRANCHES]);
    let diff = 0;
    // (the trunk's wall has its own seeded knots, as every story's does: only what lies outside the trunk is compared)
    const r = TREE_STORIES[BRANCHES].r + 1;
    for (let k = 0; k < a.w.data.length; k++) {
      if (a.w.data[k] === c.w.data[k]) continue;
      const [x, , z] = a.w.coords(k);
      if (Math.hypot(x - a.t.cx, z - a.t.cz) <= r) continue;
      diff++;
    }
    expect(diff).toBe(0);
  }, 120000);

  it('each limb is as long as the world\'s box allows, at most five times its old length, two blocks inside every edge', () => {
    // the world's box is not changed by #891: 239 by 149, the trunk at its centre
    expect([WORLD_SIZE.sx, WORLD_SIZE.sz]).toEqual([239, 149]);
    const { w, t } = tree(4, [BRANCHES]);
    expect([t.cx, t.cz]).toEqual([119, 74]);
    for (const b of t.branchPlans) {
      expect(b.tipR, `${b.angle}`).toBe(BRANCH_REACH[b.angle]);
      // everything built at the tip, and every piece of the course, keeps two blocks from every edge
      const m = margin(b.tip[0], b.tip[2]) - reachOf(b);
      expect(m, `${b.angle} tip margin`).toBeGreaterThanOrEqual(2);
      for (const p of b.pieces) for (const [x, , z] of p.cells) expect(margin(x, z), `${b.angle} piece`).toBeGreaterThanOrEqual(2);
      // nothing is cut: an empty limb's whole tip platform stands (a course has none: owner review of #891)
      if (!b.course) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++)
        if (dx * dx + dz * dz <= 10) expect(w.get(b.tip[0] + dx, b.limb, b.tip[2] + dz), `${b.angle} platform`).toBe(MAT.bough);
      // and the box is the limit: one block further out, the tip would come within two blocks of an edge
      const [dx, dz] = b.dir, nx = Math.round(t.cx + (b.tipR + 1) * dx), nz = Math.round(t.cz + (b.tipR + 1) * dz);
      expect(margin(nx, nz) - reachOf(b), `${b.angle} longest`).toBeLessThan(2);
      // at most five times the old limb (a tip 50 blocks out, 30 of them past the trunk's face)
      expect(limbLength(b.tipR), `${b.angle}`).toBeLessThanOrEqual(5 * limbLength(OLD_TIP));
    }
    // three times the old length or more where the box allows it: east and west
    for (const b of t.branchPlans.filter(q => q.angle % 180 === 0)) expect(limbLength(b.tipR) / limbLength(OLD_TIP)).toBeGreaterThanOrEqual(3);
  });

  it('each course is one challenge the length of its limb: its mechanic from just outside the trunk to the ball', () => {
    const { t } = tree(1, [BRANCHES]);
    for (const b of t.branchPlans.filter(p => p.course)) {
      const out = (c: readonly number[]) => Math.hypot(c[0] - t.cx, c[2] - t.cz);
      // the mechanic's pieces (the beams' are still, one block wide: one sideways line)
      const narrow = (p: CoursePiece) => new Set(p.cells.map(c => c[0] * b.lat[0] + c[2] * b.lat[1])).size === 1;
      const movers = b.pieces.filter(p => (b.mechanic === 'beams' ? narrow(p) : p.kind === b.mechanic));
      expect(movers.length, `${b.mechanic}`).toBeGreaterThan(0);
      // the course starts just outside the trunk (its stair's foot, 23 to 27 out) and ends under the ball, at the tip
      expect(b.stairR).toBeGreaterThanOrEqual(COURSE_START - 0.5);
      expect(b.stairR).toBeLessThanOrEqual(COURSE_START + 4);
      expect(out(b.onCourse(b.tipU, 0))).toBeCloseTo(out(b.tip), 0);
      // the mechanic's pieces run from the first stretch of the limb to its last: none of it a bare corridor
      const first = Math.min(...movers.flatMap(p => p.cells.map(out))), last = Math.max(...movers.flatMap(p => p.cells.map(out)));
      expect(first - b.stairR, `${b.mechanic} starts`).toBeLessThanOrEqual(8);
      expect(b.tipR - last, `${b.mechanic} ends`).toBeLessThanOrEqual(BALL_R + 12);
      // no stretch of the course longer than one round's rest between two of its mechanic's pieces
      const along = movers.map(p => Math.min(...p.cells.map(out))).sort((a, c) => a - c);
      for (let k = 1; k < along.length; k++) expect(along[k] - along[k - 1], `${b.mechanic} gap`).toBeLessThanOrEqual(10);
      // the crumble keeps its approved delays (LAYOUTS: 1.2, 1.2, 1.0, 0.9, 0.8, 0.7, back in 3 s)
      if (b.mechanic === 'crumble') for (const p of movers) { expect([1.2, 1.0, 0.9, 0.8, 0.7]).toContain(p.delay); expect(p.back).toBe(3); }
    }
  });

  it('the new blocks build in every seed: each mechanic\'s block stands in the world once its course runs', () => {
    for (const seed of SEEDS) {
      const { w, t } = tree(seed, [BRANCHES]);
      for (const b of courses(t)) settle(w, new CourseRunner(b.pieces));
      const seen = new Set<number>(w.data);
      for (const k of ['raftwood', 'dryleaf', 'palebough', 'breathleaf', 'bough']) expect(seen.has(MAT[k]), `${seed} ${k}`).toBe(true);
      // the shade bough is the pairs' second group: it comes when you stand on the first
      const sw = courses(t).find(b => b.mechanic === 'switch')!;
      expect(sw.pieces.some(p => p.mat === MAT.shadebough)).toBe(true);
    }
  });

  it('each course\'s ball of leaves holds a hollow at its centre for its practice, reached through a hole in its side', () => {
    for (const seed of [3, 8]) {
      const { w, t } = tree(seed, [BRANCHES]);
      for (const b of courses(t)) {
        const [bx, by, bz] = b.ball;
        let leaves = 0;
        for (let dy = -4; dy <= 4; dy++) for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++)
          if (w.get(bx + dx, by + dy, bz + dz) === MAT.leaves) leaves++;
        expect(leaves, `${b.mechanic} ball`).toBeGreaterThan(120);
        expect(stands(w, bx, by, bz), `${b.mechanic} centre`).toBe(true);
        // the perch runs from outside the ball to its centre, open over it all the way: the hole
        const perch = b.pieces[b.pieces.length - 1];
        const start = standOn({ ...perch, cells: perch.cells.filter(c => Math.abs(Math.abs(along(b, c, b.ball)) - BALL_R) <= 0.8) });
        const seen = walk(w, cellOf(start), ALL(w));
        expect(seen.has(w.idx(bx, by, bz)), `${b.mechanic} hole`).toBe(true);
      }
      // an empty limb has no ball: nothing but air over its tip platform
      for (const b of t.branchPlans.filter(q => !q.course)) for (let y = b.limb + 1; y <= b.limb + 14; y++) expect(w.get(b.tip[0], y, b.tip[2]), `${b.angle}`).toBe(AIR);
    }
  });

  it('the six practices are all different, and the built ones exist (double jump and wall jump are their own issues)', () => {
    expect(BRANCH_PRACTICES).toHaveLength(6);
    expect(new Set(BRANCH_PRACTICES).size).toBe(6);
    for (const id of ['fartlek', 'flow', 'irimi', 'balasana']) expect(ITEM_BY_ID.has(id), id).toBe(true);
    for (const id of ['double-jump', 'wall-jump']) if (ITEM_BY_ID.has(id)) expect(ITEM_BY_ID.get(id)!.id).toBe(id);
  });

  it('every course is crossed by the real body at base stats, one ground jump and no block, to its ball\'s centre', () => {
    for (const seed of [1, 27]) {
      const { w, t } = tree(seed, [BRANCHES]);
      for (const b of courses(t)) {
        const res = crossBranch(w, b);
        expect(res, `seed ${seed} ${b.mechanic}`).toMatchObject({ ok: true });
      }
    }
  });

  it('no limb runs under a course: past its stair, a fall from any piece lands on nothing of the tree (owner review of #891)', () => {
    for (const seed of [6, 27]) {
      const { w, t } = tree(seed, [BRANCHES]);
      for (const b of courses(t)) {
        const [, j1] = treeJunction(b);
        // from the junction's end to the ball, the course's band (three lanes either side) holds nothing from the
        // ground up to two blocks over the old limb: the lowest piece stands three over it
        for (const [x, z] of b.courseCells(j1 + 1, b.tipU, -3, 3)) for (let y = t.base; y <= b.limb + 2; y++)
          expect(w.solid(x, y, z), `seed ${seed} ${b.mechanic} under the course at (${x}, ${y}, ${z})`).toBe(false);
        // and every way off a piece falls past the branch story's floor, beyond the junction
        let falls = 0;
        const out = (x: number, z: number) => Math.hypot(x - t.cx, z - t.cz);
        const pastJunction = out(...(([x, , z]) => [x, z] as const)(b.onCourse(j1 + 2, 0)));
        for (const [x, y, z] of courseFalls(w, b)) {
          if (out(x, z) < pastJunction) continue;
          let yy = y - 1;
          while (yy > 0 && !w.solid(x, yy, z)) yy--;
          // (a fall onto a lower piece of the same course is still the course)
          if (yy > b.limb) continue;
          falls++;
          expect(yy, `seed ${seed} ${b.mechanic} fall at (${x}, ${y}, ${z})`).toBeLessThan(t.base + TREE_STORIES[BRANCHES].y0);
        }
        expect(falls, `seed ${seed} ${b.mechanic}`).toBeGreaterThan(0);
      }
    }
  });

  it('no reward is reached on foot: a walk from the hall never reaches a perch or a ball\'s hollow, the stub and stair only', () => {
    const { w, t } = tree(6, [BRANCHES]);
    for (const b of courses(t)) {
      const [x, , z] = b.at(BRANCH_INNER + 1, 0);
      const seen = walk(w, [x, b.limb + 1, z], ALL(w));
      // the walk climbs the stair to the start ledge, and goes no further: not to the perch, not into the ball
      expect(seen.has(w.idx(...cellOf(standOn(b.pieces[0])))), `${b.mechanic} start ledge`).toBe(true);
      const perch = b.pieces[b.pieces.length - 1];
      for (const [px, py, pz] of perch.cells) expect(seen.has(w.idx(px, py + 1, pz)), `${b.mechanic} perch`).toBe(false);
      expect(seen.has(w.idx(b.ball[0], b.ball[1], b.ball[2])), `${b.mechanic} ball`).toBe(false);
      // and nothing walked is past the junction with the stair
      const [, j1] = treeJunction(b), far = Math.hypot(b.onCourse(j1 + 1, 0)[0] - t.cx, b.onCourse(j1 + 1, 0)[2] - t.cz);
      for (const k of seen) {
        const [cx, , cz] = w.coords(k);
        if (Math.abs(Math.atan2(cz - t.cz, cx - t.cx) - Math.atan2(b.dir[1], b.dir[0])) > 0.3) continue;
        expect(Math.hypot(cx - t.cx, cz - t.cz), `${b.mechanic} walked out`).toBeLessThanOrEqual(far + 1);
      }
    }
  });

  it('the solid limb is one block wide (with its corner blocks on a diagonal), five wide only at a course\'s junction with its stair, where a course\'s stops', () => {
    const { w, t } = tree(6, [BRANCHES]);
    for (const b of t.branchPlans) {
      const key = (x: number, z: number) => `${x},${z}`;
      // the spine, and on a diagonal the corner block between two of its steps
      const limb = new Set<string>();
      // (a course's stops at its junction with the stair: owner review of #891)
      const [j0] = treeJunction(b);
      const end = b.course ? Math.ceil(Math.hypot(b.onCourse(j0, 0)[0] - t.cx, b.onCourse(j0, 0)[2] - t.cz)) : b.tipR;
      for (let k = 16; k <= end; k++) {
        const [xa, , za] = b.at(k - 1, 0), [xb, , zb] = b.at(k, 0);
        limb.add(key(xb, zb));
        if (xa !== xb && za !== zb) limb.add(key(xa, zb));
      }
      for (const c of limb) { const [x, z] = c.split(',').map(Number); if (Math.hypot(x - t.cx, z - t.cz) > 22) expect(w.get(x, b.limb, z), `${b.angle} limb ${c}`).toBe(MAT.bough); }
      // the junction: on an axis one block before the stair's foot to four past it (u -1 to 4), five lanes wide (v -2
      // to 2); on a diagonal u -2 to 5, seven lanes wide
      const [, j1, jv] = treeJunction(b);
      expect([j0, j1, jv]).toEqual(b.dir[0] !== 0 && b.dir[1] !== 0 ? [-2, 5, 3] : [-1, 4, 2]);
      const junction = new Set(b.course ? b.courseCells(j0, j1, -jv, jv).map(([x, z]) => key(x, z)) : []);
      for (const c of junction) { const [x, z] = c.split(',').map(Number); expect(w.get(x, b.limb, z), `${b.angle} junction ${c}`).toBe(MAT.bough); }
      // past the trunk and short of the tip platform, beside the limb is air, but at the junction
      for (let k = 23; k <= b.tipR - 4; k++) {
        for (const v of [-2, -1, 1, 2]) {
          const [x, , z] = b.at(k, v);
          if (limb.has(key(x, z)) || junction.has(key(x, z))) continue;
          expect(w.get(x, b.limb, z), `${b.angle} beside r${k} v${v}`).not.toBe(MAT.bough);
        }
      }
    }
  });
});

describe('the course pieces at run time (src/world/course.ts)', () => {
  const body = (x: number, y: number, z: number): Body => ({ x, y, z, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true });

  it('a slide carries the body standing on it, a block at a time', () => {
    const { w, t } = tree(1, [BRANCHES]);
    const b = t.branchPlans.find(q => q.mechanic === 'slide')!, k = b.pieces.findIndex(p => p.kind === 'slide');
    const r = new CourseRunner(b.pieces);
    settle(w, r);
    const s = standOn({ ...b.pieces[k], cells: r.current(k) });
    const me = body(s.x, s.y, s.z);
    let moved = 0;
    for (let tt = 0.1; tt < 6; tt += 1 / 60) {
      const z0 = me.z;
      r.update(tt, 1 / 60, w, me);
      if (me.z !== z0) { moved++; expect(Math.abs(me.z - z0)).toBe(1); }
      expect(r.standsOn(k, me), `still on at ${tt}`).toBe(true);
    }
    expect(moved).toBeGreaterThan(2);
  });

  it('a crumble goes a while after it is stood on and comes back; a block never appears inside a body', () => {
    const { w, t } = tree(1, [BRANCHES]);
    const b = t.branchPlans.find(q => q.mechanic === 'crumble')!, k = 1, p = b.pieces[k];
    const r = new CourseRunner(b.pieces);
    settle(w, r);
    const s = standOn(p), me = body(s.x, s.y, s.z);
    r.update(1, 1 / 60, w, me);
    r.update(1 + p.delay! - 0.05, 1 / 60, w, me);
    expect(r.current(k).length).toBeGreaterThan(0);
    r.update(1 + p.delay! + 0.01, 1 / 60, w, me);
    expect(r.current(k)).toEqual([]);
    for (const [x, y, z] of p.cells) expect(w.get(x, y, z)).toBe(AIR);
    // the body falls into the piece's cells: it may not come back while the body is there
    const inside = body(s.x, s.y - 1, s.z);
    inside.onGround = false;
    r.update(1 + p.delay! + p.back! + 0.1, 1 / 60, w, inside);
    expect(boxHits((x, y, z) => w.solid(x, y, z), inside.x, inside.y, inside.z, inside.hw, inside.h)).toBe(false);
    r.update(1 + p.delay! + p.back! + 0.2, 1 / 60, w, null);
    expect(r.current(k).length).toBe(p.cells.length);
  });

  it('the pairs alternate: landing on one brings the other, leaving it takes it away, and they reset on still ground', () => {
    const { w, t } = tree(1, [BRANCHES]);
    const b = t.branchPlans.find(q => q.mechanic === 'switch')!;
    const r = new CourseRunner(b.pieces);
    settle(w, r);
    const a = 1, c = 2;
    expect(r.current(a).length).toBeGreaterThan(0);
    expect(r.current(c)).toEqual([]);
    const sa = standOn(b.pieces[a]), me = body(sa.x, sa.y, sa.z);
    r.update(1, 1 / 60, w, me);
    expect(r.current(c).length).toBeGreaterThan(0);
    me.onGround = false;
    r.update(1.1, 1 / 60, w, me);
    expect(r.current(a)).toEqual([]);
    const sc = standOn(b.pieces[c]);
    Object.assign(me, { x: sc.x, y: sc.y, z: sc.z, onGround: true });
    r.update(1.2, 1 / 60, w, me);
    expect(r.current(a).length).toBeGreaterThan(0);
    // back on the start ledge, still: the pairs return to their start
    const sl = standOn(b.pieces[0]);
    Object.assign(me, { x: sl.x, y: sl.y, z: sl.z, onGround: true });
    for (let tt = 1.3; tt < 3; tt += 1 / 60) r.update(tt, 1 / 60, w, me);
    expect(r.current(a).length).toBeGreaterThan(0);
    expect(r.current(c)).toEqual([]);
  });
});

describe('the branches\' gifts and what the six open (src/game/branch-gifts.ts)', () => {
  it('each branch lays its own practice at its ball\'s centre, and none that this build does not have', () => {
    const { t } = tree(1, []);
    const gifts = branchGifts(t.branchPlans, id => ITEM_BY_ID.has(id)).filter(g => BRANCH_PRACTICES.some(item => item === g.item));
    for (const g of gifts) {
      const b = t.branchPlans[g.branch];
      expect(g.item).toBe(BRANCH_PRACTICES[b.index]);
      expect([g.x, g.y, g.z]).toEqual([b.ball[0] + 0.5, b.ball[1], b.ball[2] + 0.5]);
    }
    expect(gifts.map(g => g.item).sort()).toEqual(BRANCH_PRACTICES.filter(id => ITEM_BY_ID.has(id)).sort());
    expect(branchGifts(t.branchPlans, id => BRANCH_PRACTICES.some(item => item === id))).toHaveLength(6);
  });

  it('one object per branch, at its end: six in all, each at its ball\'s centre, nothing mid-branch (owner review of #891)', () => {
    const { t } = tree(2, [BRANCHES]);
    // every practice there is, offered: still only the six, one per course, at the end of each
    const gifts = branchGifts(t.branchPlans, () => true);
    expect(gifts).toHaveLength(6);
    expect(gifts.map(g => g.item)).toEqual([...BRANCH_PRACTICES]);
    for (const g of gifts) {
      const b = t.branchPlans[g.branch];
      expect(b.course).toBe(true);
      expect([g.x, g.y, g.z]).toEqual([b.ball[0] + 0.5, b.ball[1], b.ball[2] + 0.5]);
    }
    // the owner's six (#891; Tender la mano in Fartlek's place, #1076): Lend a Hand, Double Jump, Yielding to the Wall, Wall Jump, Irimi, Ledge Grab
    expect(gifts.map(g => g.item)).toEqual(['lend-a-hand', 'double-jump', 'wall-slide', 'wall-jump', 'irimi', 'ledge-grab']);
  });

  it('the moment comes only when all six are held; the "Andar despacio" hook names the walk-slow practice and the hall\'s centre', () => {
    const held = new Set(BRANCH_PRACTICES.slice(0, 5));
    expect(holdsAllBranchPractices(id => held.has(id))).toBe(false);
    held.add(BRANCH_PRACTICES[5]);
    expect(holdsAllBranchPractices(id => held.has(id))).toBe(true);
    expect(WALK_SLOW_ITEM).toBe('walk-slow');
    const { w, t } = tree(2, [BRANCHES]);
    const at = walkSlowSpot(t.cx, t.cz, t.base + TREE_STORIES[BRANCHES].y0 + 2);
    // the hall's centre is open floor: room for the pedestal and the practice over it
    expect(stands(w, at.x, at.y, at.z)).toBe(true);
    expect(w.get(at.x, at.y + 2, at.z)).toBe(AIR);
  });
});
