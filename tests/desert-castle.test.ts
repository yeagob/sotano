import { describe, expect, it } from 'vitest';
import { AIR, MAT, mat } from '../src/content/materials';
import { blockDamage, hitsToBreak } from '../src/core/damage';
import { captureWorld, restoreWorld } from '../src/save/run-world';
import { RunRandom } from '../src/core/rng';
import { WORM, SandWorm, type WormBody } from '../src/entities/sand-worm';
import { createDesertCastle } from '../src/world/desert-castle';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { SAND_FALL_BUDGET, SandFall } from '../src/world/sand-fall';
import { VoxelWorld } from '../src/world/world';
import { wormDesertCentre, WORM_STEER_R } from '../src/world/worm-desert';

const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;
const [BX, BZ] = wormDesertCentre(CX, CZ);

describe('the diamond castle (#661)', () => {
  for (const seed of [0, 3, 43, 0x7fffffff]) it('has a traversable maze and twelve locked caches: ' + seed, () => {
    const { structure: s, chests, entrance } = createDesertCastle(seed, CX, CZ);
    expect(chests).toHaveLength(12);
    expect(new Set(chests.map(p => p.id)).size).toBe(12);
    expect(new Set(chests.map(p => p.keys))).toEqual(new Set([1, 2, 3]));
    const cells = new Set<string>(), todo = [[entrance.x, entrance.z]];
    // Walk inside the curtain only: no route may cheat by going round the outside.
    const left = BX + 10, north = BZ + 10, right = left + 55, south = north + 55;
    while (todo.length) {
      const [x, z] = todo.pop()!, id = x + ',' + z;
      if (x < left || x > right || z < north || z > south || cells.has(id)) continue;
      if ([0, 1].some(h => s.at(x, entrance.d + h, z, 3) !== AIR)) continue;
      if (s.at(x, entrance.d - 1, z, 3) !== MAT.diamond) continue;
      cells.add(id); todo.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
    }
    const inner = chests.filter(p => p.id.includes('gallery'));
    expect(inner).toHaveLength(9);
    for (const c of inner) expect(cells.has(c.x + ',' + c.z)).toBe(true);
    for (const c of chests) {
      expect(Math.hypot(c.x - BX, c.z - BZ)).toBeLessThan(WORM_STEER_R);
      expect(s.at(c.x, c.d - 1, c.z, 3)).toBe(MAT.diamond);
    }
    for (let x = 0; x < 11; x++) for (let z = 0; z < 11; z++)
      expect(cells.has((left + 2 + x * 5) + ',' + (north + 2 + z * 5))).toBe(true);
    expect(cells.size).toBeLessThan(55 * 55 * 0.9);
  });

  it('is 4x obsidian HP with the same armour, one tier higher', () => {
    expect(mat(MAT.diamond).hp).toBe(4 * mat(MAT.obsidian).hp);
    expect(mat(MAT.diamond).armor).toBe(mat(MAT.obsidian).armor);
    expect(mat(MAT.diamond).tier).toBe(mat(MAT.obsidian).tier + 1);
    for (const amount of [1, 3.5, 12, 1000000]) {
      expect(blockDamage(amount, mat(MAT.diamond))).toBe(blockDamage(amount, mat(MAT.obsidian)));
    }
    expect(hitsToBreak(3.5, mat(MAT.diamond))).toBe(4 * hitsToBreak(3.5, mat(MAT.obsidian)));
    expect(hitsToBreak(1000000, mat(MAT.diamond))).toBe(1);
  });

  for (const mounted of [false, true]) it('physically opens diamond walls ' + (mounted ? 'while piloted' : 'when lured'), () => {
    const m = new Mountains(new RunRandom(3).fork('mountains'), CX, CZ, SURFACE_Y, WORLD_SIZE);
    const castle = createDesertCastle(3, CX, CZ);
    // Exercise the real procedural reader, chunk cache and edit journal with this structure installed.
    const structures: { at(x: number, d: number, z: number, g: number): number }[] = m.biomes.structures;
    if (!m.biomes.structures.some(s => s.x0 === castle.structure.x0 && s.z0 === castle.structure.z0)) structures.push(castle.structure);
    const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz); w.terrain = m;
    const fall = new SandFall();
    w.onChange = (x, y, z) => fall.changed(w, x, y, z);
    const ground = (x: number, z: number) => SURFACE_Y + m.height(Math.floor(x), Math.floor(z)) + 1;
    const worm = new SandWorm({ random: () => 0, crack: () => {}, ground,
      isSand: (x, y, z) => w.get(x, y, z) === MAT.sand,
      burrow: (x, y, z) => { if (m.deepAt(x, z) && w.get(x, y, z) !== AIR) fall.remove(x, y, z); },
    }, BX, BZ);
    const z = BZ + 35, bx = BX + (mounted ? -35 : 4), wx = BX + 10, y = SURFACE_Y + 6;
    const body: WormBody = { x: bx, y: ground(bx, z), z, vx: 0, vy: 0, vz: 0, h: 1.8, hw: .3, onGround: true };
    const wall = () => w.get(wx, y, z);
    expect(wall()).toBe(MAT.diamond);
    const step = () => { worm.update(1 / 60, body, true); fall.step(w); };
    for (let k = 0; k < 3600 && worm.state !== 'cruise'; k++) step();
    expect(worm.state).toBe('cruise');
    if (mounted) {
      const h = worm.segments[0]; Object.assign(body, { x: h.x, y: h.top, z: h.z, onGround: false });
      expect(worm.support(body, false)).toBe('mounted');
      for (let i = 0; i < WORM.tameHits; i++) worm.intention(h.x, h.top - 1, h.z, true);
      expect(worm.seated).toBe(true);
      for (let k = 0; k < 1800 && wall() === MAT.diamond; k++) { worm.steer(1, 0); step(); }
    }
    for (let k = 0; k < 240 && fall.pending; k++) fall.step(w);
    expect(wall()).toBe(AIR);
    expect(fall.lastMoved).toBeLessThanOrEqual(SAND_FALL_BUDGET);
  });

  it('restores settled sand as world material and resumes an interrupted collapse', () => {
    const make = () => {
      const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
      w.terrain = new Mountains(new RunRandom(3).fork('mountains'), CX, CZ, SURFACE_Y, WORLD_SIZE);
      return w;
    };
    const x = BX, z = BZ, w = make(), top = SURFACE_Y + w.terrain!.height(x, z);
    w.set(x, top - 1, z, AIR); // before the next physics step
    w.set(x + 1, top + 8, z, MAT.sand); // placed, never undermined
    const capture = (v: VoxelWorld) => captureWorld({ w: v, floors: [], stories: [], terrain: v.terrain });
    const data = capture(w), replay = make(), queue = new SandFall();
    expect(restoreWorld(replay, data).ok).toBe(true);
    queue.wakeRestored(data.terrain);
    for (let i = 0; i < 10 && queue.pending; i++) queue.step(replay);
    const settled = make();
    expect(restoreWorld(settled, capture(replay)).ok).toBe(true);
    expect(settled.get(x, top, z)).toBe(AIR);
    expect(settled.get(x, top - 1, z)).toBe(MAT.sand);
    expect(settled.get(x + 1, top + 8, z)).toBe(MAT.sand);
  });

  it('never disintegrates a closed or opened chest, but cuts every terrain tier and the sand above a destroyed support settles', () => {
    const w = new VoxelWorld(16, 16, 16), fall = new SandFall();
    const materials = [MAT.chest, MAT.chestopen, MAT.dirt, MAT.stone, MAT.deepstone, MAT.obsidian, MAT.diamond];
    w.onChange = (x,y,z) => fall.changed(w,x,y,z);
    for (const [x, material] of materials.entries()) {
      w.set(x, 2, 1, MAT.stone); w.set(x, 3, 1, material); w.set(x, 4, 1, MAT.sand);
      fall.remove(x, 3, 1);
    }
    for (let k = 0; k < 20 && fall.pending; k++) fall.step(w, 2);
    for (const [x, material] of materials.entries()) {
      expect(w.get(x, 3, 1)).toBe(x < 2 ? material : MAT.sand);
      expect(w.get(x, 4, 1)).toBe(x < 2 ? MAT.sand : AIR);
    }
  });
});
