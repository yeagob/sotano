import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { Rng } from '../src/core/rng';
import { cellAt, ROOM_H, ROOM_TEMPLATES } from '../src/content/rooms';
import { bandRows, ceilingRise, floorY, growTreeRoots, SURFACE_Y } from '../src/world/floor';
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

// Issue #579, owner ruling: the roots break into the rooms of floors 1 to 5 and stay there, but a room stays playable.
it('grows roots into rooms of floors 1 to 5, never blocking more than half a room, a doorway or what lies on the floor', () => {
  for (const seed of [1, 42, 99, 0xbeef]) {
    const run = startRun(seed);
    for (let k = 0; k <= 5; k++) carveNext(run, k);
    for (let k = 1; k <= 5; k++) {
      const f = run.floors[k], y0 = floorY(k);
      let inside = 0;
      for (const room of f.rooms) {
        let tiles = 0, blocked = 0;
        for (let row = 0; row < room.d; row++) for (let col = 0; col < room.w; col++) {
          if (!room.open[col + row * room.w]) continue;
          tiles++;
          const x = room.x0 + col, z = room.z0 + row;
          for (let y = y0; y < y0 + room.height; y++) if (run.w.get(x, y, z) === MAT.rootbark) inside++;
          if ([0, 1, 2].some(h => run.w.get(x, y0 + h, z) === MAT.rootbark)) blocked++;
        }
        expect(blocked / tiles, `${seed} floor ${k} ${room.template}`).toBeLessThanOrEqual(0.5);
        // the home centre is open to the ceiling, and every door position keeps its approach
        const t = ROOM_TEMPLATES.find(q => q.id === room.template)!;
        const open = ROOM_H + ceilingRise(t.ceiling ?? 'flat', room.height - ROOM_H, room.hx + 6 - room.x0, room.hz + 3 - room.z0, room.w, room.d);
        for (let y = y0; y < y0 + open; y++) expect(run.w.get(room.hx + 6, y, room.hz + 3)).not.toBe(MAT.rootbark);
        for (const [x, z] of [[room.hx, room.hz + 3], [room.hx + 12, room.hz + 3], [room.hx + 6, room.hz], [room.hx + 6, room.hz + 6]])
          for (let h = 0; h < 3; h++) expect(run.w.get(x, y0 + h, z), `${seed} floor ${k} door approach`).not.toBe(MAT.rootbark);
      }
      for (const p of [...f.keys, ...f.chests, ...f.pedestals]) for (let h = 0; h < 3; h++) expect(run.w.get(p.x, y0 + h, p.z)).not.toBe(MAT.rootbark);
      expect(inside, `${seed} floor ${k} has roots inside its rooms`).toBeGreaterThan(k === 5 ? 5 : k === 4 ? 15 : 100);
    }
  }
}, 120000);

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
              // a root that blocks a tile of a room fills that tile's column to the ceiling (rootsThroughRooms)
              const t = ROOM_TEMPLATES.find(q => q.id === room.template)!, cx = bx - room.x0, cz = bz - room.z0;
              if (cx >= 0 && cz >= 0 && cx < room.w && cz < room.d && [t.rows, ...(t.layers ?? []).map(l => l.rows)].some(rows => cellAt({ ...t, rows }, cx, cz, room.flipX, room.flipZ) === 't')) continue;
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
