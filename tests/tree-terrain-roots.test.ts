import { describe, expect, it } from 'vitest';
import { AIR, isPlaceable, MAT, MATERIALS } from '../src/content/materials';
import { Rng } from '../src/core/rng';
import { bandRows, floorY, growTreeRoots, SURFACE_Y } from '../src/world/floor';
import { VoxelWorld } from '../src/world/world';
import { GiantTree } from '../src/world/tree';
import { startRun, carveNext } from './helpers/carve-run';

function roots(seed: number) {
  const w = new VoxelWorld(160, SURFACE_Y + 24, 160);
  growTreeRoots(w, new Rng(seed));
  return w;
}

describe('underground tree roots', () => {
  it('are seed-deterministic, thin out with depth and reach floor 5 but never below it', () => {
    const w = roots(42), same = roots(42), other = roots(43);
    expect(w.data).toEqual(same.data);
    expect(w.data).not.toEqual(other.data);
    const count = (y: number) => {
      let n = 0;
      for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) if (w.data[w.idx(x, y, z)] === MAT.rootbark) n++;
      return n;
    };
    const band = (k: number) => { const [y0, y1] = bandRows(k); let n = 0; for (let y = y0; y <= y1; y++) n += count(y); return n; };
    expect(count(SURFACE_Y - 2)).toBeGreaterThan(100);
    const perFloor = [1, 2, 3, 4, 5].map(band);
    for (let k = 1; k < perFloor.length; k++) expect(perFloor[k], `floor ${k + 1} has fewer roots than ${k}`).toBeLessThan(perFloor[k - 1]);
    expect(perFloor[2], 'floor 3 is still rooted').toBeGreaterThan(perFloor[0] / 4);
    expect(count(floorY(5)), 'roots reach floor 5 rooms').toBeGreaterThan(0);
    expect(count(bandRows(5)[0] - 1), 'nothing below floor 5').toBe(0);
  });

  it('joins every wooden cell to the tree foot by block faces and preserves bedrock', () => {
    const w = roots(42), queue: number[] = [], seen = new Set<number>();
    const at = (x: number, y: number, z: number) => w.idx(x, y, z);
    for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) {
      const i = at(x, SURFACE_Y - 1, z);
      if (w.data[i] === MAT.rootbark) { queue.push(i); seen.add(i); }
    }
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head], x = i % w.sx, y = Math.floor(i / w.sx) % w.sy, z = Math.floor(i / (w.sx * w.sy));
      for (const [dx, dy, dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]) {
        if (!w.inside(x + dx, y + dy, z + dz)) continue;
        const j = at(x + dx, y + dy, z + dz);
        if (w.data[j] === MAT.rootbark && !seen.has(j)) { seen.add(j); queue.push(j); }
      }
    }
    expect(seen.size).toBe(w.data.reduce((n, m) => n + (m === MAT.rootbark ? 1 : 0), 0));
    const protectedWorld = new VoxelWorld(160, SURFACE_Y + 24, 160);
    protectedWorld.data.fill(MAT.bedrock);
    growTreeRoots(protectedWorld, new Rng(42));
    expect(protectedWorld.data.every(m => m === MAT.bedrock)).toBe(true);
  });
  it('meets the actual grown trunk above ground away from its doors', () => {
    const w = roots(42), before = w.data.slice();
    const tree = new GiantTree(w, SURFACE_Y, i => new Rng(100 + i));
    tree.grow(0);
    let contacts = 0;
    for (let z = 0; z < w.sz; z++) for (let x = 0; x < w.sx; x++) {
      if (before[w.idx(x, SURFACE_Y, z)] === MAT.rootbark && w.data[w.idx(x, SURFACE_Y + 1, z)] === MAT.rootbark) contacts++;
    }
    expect(contacts).toBeGreaterThan(24);
  });

});

// Issues #579 and #608, owner rulings: the roots break into the rooms of floors 0 to 5 and cross their air. Floor 0
// keeps every way between its doors open; on floors 1 to 5 a root may close a way, and breaking it is the way through.
// Each room is compared with the same room carved with no roots at all (the rock's bark made stone).
const ROOT_SEEDS = [1, 42, 99, 0xbeef];
function carved(seed: number, roots = true) {
  const run = startRun(seed);
  if (!roots) for (let k = 0; k <= 5; k++) {
    const [y0, y1] = bandRows(k);
    for (let i = run.w.idx(0, y0, 0), end = run.w.idx(run.w.sx - 1, y1, run.w.sz - 1); i <= end; i++)
      if (run.w.data[i] === MAT.rootbark) run.w.data[i] = MAT.stone;
  }
  for (let k = 0; k <= 5; k++) carveNext(run, k);
  return run;
}
type Run = ReturnType<typeof carved>;
/** The walkable tiles of a room (two blocks of air over its floor; a root counts as air when `breakRoots`), by tile. */
function walkTiles(run: Run, room: Run['floors'][number]['rooms'][number], breakRoots: boolean) {
  const clear = (x: number, y: number, z: number) => run.w.get(x, y, z) === AIR || (breakRoots && run.w.get(x, y, z) === MAT.rootbark);
  const walk = new Uint8Array(room.w * room.d);
  for (let row = 0; row < room.d; row++) for (let col = 0; col < room.w; col++) {
    if (!room.open[col + row * room.w]) continue;
    const x = room.x0 + col, z = room.z0 + row;
    if (clear(x, room.y0, z) && clear(x, room.y0 + 1, z)) walk[col + row * room.w] = 1;
  }
  return walk;
}
/** The part of the room's walk each of its doors opens onto (-1: none), by door. */
function doorParts(run: Run, room: Run['floors'][number]['rooms'][number], doors: Run['floors'][number]['doors'], breakRoots = false) {
  const walk = walkTiles(run, room, breakRoots), part = new Int32Array(room.w * room.d).fill(-1);
  let n = 0;
  for (let t = 0; t < walk.length; t++) {
    if (!walk[t] || part[t] >= 0) continue;
    const queue = [t];
    part[t] = n;
    for (let h = 0; h < queue.length; h++) {
      const c = queue[h] % room.w, r = (queue[h] - c) / room.w;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr, m = nc + nr * room.w;
        if (nc < 0 || nr < 0 || nc >= room.w || nr >= room.d || !walk[m] || part[m] >= 0) continue;
        part[m] = n; queue.push(m);
      }
    }
    n++;
  }
  return doors.filter(d => d.rooms.includes(room.id)).map(d => {
    const parts = new Set<number>();
    for (let z = d.z0 - 1; z <= d.z1 + 1; z++) for (let x = d.x0 - 1; x <= d.x1 + 1; x++) {
      const c = x - room.x0, r = z - room.z0;
      if (c >= 0 && r >= 0 && c < room.w && r < room.d && part[c + r * room.w] >= 0) parts.add(part[c + r * room.w]);
    }
    return parts;
  });
}
const sharesPart = (a: Set<number>, b: Set<number>) => [...a].some(p => b.has(p));

it('roots cross the air of rooms on floors 1 to 5 in their own shape, through walls, floors and ceilings', () => {
  let body = 0, notColumn = 0, fromShell = 0;
  for (const seed of ROOT_SEEDS) {
    const run = carved(seed);
    for (let k = 1; k <= 5; k++) for (const room of run.floors[k].rooms) {
      const inside = (x: number, y: number, z: number) => {
        const c = x - room.x0, r = z - room.z0;
        return c >= 0 && r >= 0 && c < room.w && r < room.d && !!room.open[c + r * room.w] && y >= room.y0 && y < room.y0 + room.height;
      };
      for (let row = 0; row < room.d; row++) for (let col = 0; col < room.w; col++) {
        if (!room.open[col + row * room.w]) continue;
        const x = room.x0 + col, z = room.z0 + row;
        let column = true;
        for (let y = room.y0; y < room.y0 + room.height; y++) {
          if (run.w.get(x, y, z) !== MAT.rootbark) { column = false; continue; }
          if (y < room.y0 + 3) body++;
          // a root voxel against the bark kept in the shell: the root goes on through the wall, floor or ceiling
          for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]])
            if (!inside(x + dx, y + dy, z + dz) && run.w.get(x + dx, y + dy, z + dz) === MAT.rootbark) { fromShell++; break; }
        }
        if (!column) for (let y = room.y0; y < room.y0 + 3; y++) if (run.w.get(x, y, z) === MAT.rootbark) notColumn++;
      }
    }
  }
  // roots stand in the air the player crosses (body height), and most of them are not floor-to-ceiling columns
  expect(body).toBeGreaterThan(1000);
  expect(notColumn / body).toBeGreaterThan(0.5);
  expect(fromShell).toBeGreaterThan(1000);
}, 120000);

it('roots never take more than half of a room\'s air, keep the ways between the doors of floor 0, and leave what lies on the floor free', () => {
  let cut = 0;
  for (const seed of ROOT_SEEDS) {
    const run = carved(seed), bareRun = carved(seed, false);
    for (let k = 0; k <= 5; k++) {
      const f = run.floors[k], g = bareRun.floors[k], y0 = floorY(k);
      let inside = 0;
      f.rooms.forEach((room, n) => {
        const label = `${seed} floor ${k} ${room.template}`;
        // the same room without roots: what is air there and bark here is root; the rest is identical
        let air = 0, roots = 0;
        for (let row = 0; row < room.d; row++) for (let col = 0; col < room.w; col++) {
          if (!room.open[col + row * room.w]) continue;
          const x = room.x0 + col, z = room.z0 + row;
          for (let y = y0 - 2; y < y0 + room.height; y++) {
            const i = run.w.idx(x, y, z), was = bareRun.w.data[i];
            if (was !== AIR || bareRun.w.elem[i]) {
              // the shell (floor, low ceilings) keeps the bark the rock held (fillShell); nothing else changes
              if (run.w.data[i] !== MAT.rootbark) expect(run.w.data[i], `${label} only air turns to root`).toBe(was);
              continue;
            }
            air++;
            if (run.w.data[i] === MAT.rootbark) roots++;
            else expect(run.w.data[i], `${label} only air turns to root`).toBe(AIR);
          }
        }
        inside += roots;
        expect(roots, `${label} roots take at most half its air`).toBeLessThanOrEqual(air * 0.5);
        // floor 0: every two doors joined by a walk two blocks high and one wide stay joined. Floors 1 to 5: a root
        // may cut that walk, but with the roots broken (bark breaks like brick) the doors are joined again
        const before = doorParts(bareRun, g.rooms[n], g.doors), after = doorParts(run, room, f.doors), broken = doorParts(run, room, f.doors, true);
        for (let a = 0; a < before.length; a++) for (let b = a + 1; b < before.length; b++) if (sharesPart(before[a], before[b])) {
          if (k === 0) expect(sharesPart(after[a], after[b]), `${label} doors ${a} and ${b}`).toBe(true);
          else if (!sharesPart(after[a], after[b])) cut++;
          expect(sharesPart(broken[a], broken[b]), `${label} doors ${a} and ${b} once the roots are broken`).toBe(true);
        }
        if (k === 0) {
          // floor 0: the cross between the four doors keeps three blocks of air over its floor, and the book's walls
          // (the home cell's north and south rows) stay clear to the ceiling
          for (let r = 0; r < 7; r++) for (let c = 0; c < 13; c++) {
            const onCross = (r >= 2 && r <= 4) || (c >= 5 && c <= 7), wall = r === 0 || r === 6;
            for (let h = 0; h < (wall ? room.height : onCross ? 3 : 0); h++) if (bareRun.w.get(room.hx + c, y0 + h, room.hz + r) === AIR)
              expect(run.w.get(room.hx + c, y0 + h, room.hz + r), `${label} floor 0 cross or wall`).not.toBe(MAT.rootbark);
          }
        }
        // the home centre is open to the ceiling, and the three tiles in front of every door position stay clear
        for (let y = y0; y < y0 + room.height; y++) expect(run.w.get(room.hx + 6, y, room.hz + 3)).not.toBe(MAT.rootbark);
        const approaches: [number, number][] = [];
        for (let d = 0; d < 3; d++) for (let s = 2; s <= 4; s++) approaches.push([room.hx + d, room.hz + s], [room.hx + 12 - d, room.hz + s]);
        for (let d = 0; d < 3; d++) for (let s = 5; s <= 7; s++) approaches.push([room.hx + s, room.hz + d], [room.hx + s, room.hz + 6 - d]);
        for (const [x, z] of approaches) for (let h = 0; h < 3; h++) expect(run.w.get(x, y0 + h, z), `${label} door approach`).not.toBe(MAT.rootbark);
      });
      // chests, keys, pedestals (and their practice's headroom), the spawn, the station and the hole stay free
      const free = [...f.keys, ...f.bombs, ...f.chests, ...f.pedestals, ...f.hearts, ...f.practices, ...(f.altar ? [f.altar] : []),
        ...(f.laboratory ? [f.laboratory] : []), ...(f.kitchen ? [f.kitchen] : []), { x: Math.floor(f.spawn[0]), z: Math.floor(f.spawn[2]) }];
      if (f.hole) for (let dz = 0; dz < f.hole.size; dz++) for (let dx = 0; dx < f.hole.size; dx++) free.push({ x: f.hole.x + dx, z: f.hole.z + dz });
      for (const p of free) for (let h = 0; h < 5; h++) expect(run.w.get(p.x, y0 + h, p.z), `${seed} floor ${k} free tile`).not.toBe(MAT.rootbark);
      expect(inside, `${seed} floor ${k} has roots inside its rooms`).toBeGreaterThan(k === 5 ? 5 : k === 0 ? 20 : 100);
    }
  }
  // on floors 1 to 5 roots do close ways between doors somewhere (owner ruling, #608): breaking them is the way through
  expect(cut).toBeGreaterThan(0);
}, 240000);

it('root bark breaks like any wall: finite health, breakable by an intention, placeable once carried', () => {
  const bark = MATERIALS[MAT.rootbark];
  expect(Number.isFinite(bark.hp) && Number.isFinite(bark.tier)).toBe(true);
  expect(bark.hp).toBeLessThanOrEqual(MATERIALS[MAT.stone].hp * 2);
  expect(bark.model).toBeFalsy();
  expect(isPlaceable(MAT.rootbark)).toBe(true);
});

// Each exposed root is an intersection with terrain generated before any room was carved.
it('exposes genuine roots in walls, ceilings and floors without adding decorative wood', () => {
  let floorFaces = 0, ceilingFaces = 0, wallFaces = 0, crossings = 0;
  for (const seed of [1, 42, 99, 0xbeef]) {
    const run = startRun(seed);
    const terrain = run.w.data.slice();
    for (let k = 0; k <= 5; k++) carveNext(run, k);
    const faces = run.floors.map(floor => {
      let count = 0;
      for (const room of floor.rooms) {
        for (let row = 0; row < room.d; row++) for (let col = 0; col < room.w; col++) {
          if (!room.open[col + row * room.w]) continue;
          const x = room.x0 + col, z = room.z0 + row;
          for (let y = room.y0; y < room.y0 + room.height; y++) {
            if (run.w.get(x, y, z) !== AIR) continue;
            const neighbours = [[1, 0, 0, 'east'], [-1, 0, 0, 'west'], [0, 0, 1, 'south'], [0, 0, -1, 'north'], [0, 1, 0, 'ceiling'], [0, -1, 0, 'floor']] as const;
            for (const [dx, dy, dz, side] of neighbours) {
              const bx = x + dx, by = y + dy, bz = z + dz;
              if (run.w.get(bx, by, bz) !== MAT.rootbark) continue;
              // a root grows back into a room only where the rock held it (rootsThroughRooms)
              let original = false;
              for (let y = room.y0 - 2; y <= room.y0 + room.height + 1 && !original; y++) original = terrain[run.w.idx(bx, y, bz)] === MAT.rootbark;
              expect(original, 'exposed voxel belongs to an original root column').toBe(true);
              if (side === 'floor') floorFaces++;
              else if (side === 'ceiling') ceilingFaces++;
              else wallFaces++;
              count++;
            }
          }
          // A single real root crossed this room from floor to ceiling before carving.
          let top = room.y0;
          while (top < room.y0 + room.height + 2 && run.w.get(x, top, z) === AIR) top++;
          if (top <= room.y0 + 2 || run.w.get(x, top, z) !== MAT.rootbark || run.w.get(x, room.y0 - 1, z) !== MAT.rootbark) continue;
          let continuous = true;
          for (let y = room.y0 - 1; y <= top; y++) if (terrain[run.w.idx(x, y, z)] !== MAT.rootbark) continuous = false;
          if (continuous) crossings++;
        }
      }
      return count;
    });
    // Issue #579: dense on floor 1, still plenty on 2 and 3, fewer on 4 and 5, and every seed cuts roots on floor 5.
    expect(faces[1]).toBeGreaterThan(1000);
    expect(faces[2]).toBeGreaterThan(600);
    expect(faces[3]).toBeGreaterThan(300);
    for (let k = 2; k <= 5; k++) expect(faces[k]).toBeLessThan(faces[k - 1]);
    expect(faces[5]).toBeGreaterThan(10);
  }
  expect(floorFaces).toBeGreaterThan(0);
  expect(ceilingFaces).toBeGreaterThan(0);
  expect(wallFaces).toBeGreaterThan(0);
  expect(crossings).toBeGreaterThan(0);
}, 120000);
