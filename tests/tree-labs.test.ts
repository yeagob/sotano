import { describe, expect, it } from 'vitest';
import { MAT, AIR } from '../src/content/materials';
import { Rng } from '../src/core/rng';
import { canReplayGeneration, TREE_LABS_GENERATION, usesWestSea } from '../src/core/seed';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { GiantTree } from '../src/world/tree';
import { VoxelWorld } from '../src/world/world';
import { walkRoute } from './helpers/walker';

function reachable(w: VoxelWorld, from: [number, number], to: [number, number], y: number): boolean {
  const key = (x: number,z: number) => `${x},${z}`;
  const queue: [number,number][] = [from], seen = new Set([key(...from)]);
  for (let i=0;i<queue.length;i++) {
    const [x,z]=queue[i]; if (x===to[0] && z===to[1]) return true;
    for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx=x+dx,nz=z+dz,k=key(nx,nz);
      if (!w.inside(nx,y,nz) || seen.has(k) || !w.solid(nx,y-1,nz) || w.solid(nx,y,nz) || w.solid(nx,y+1,nz)) continue;
      seen.add(k); queue.push([nx,nz]);
    }
  }
  return false;
}

describe('tree laboratories', () => {
  it('pins exactly two accessible stations in current generation without changing legacy layout', () => {
    expect([50,51,52,53,54].every(v => canReplayGeneration(v, TREE_LABS_GENERATION))).toBe(true);
    expect(usesWestSea(TREE_LABS_GENERATION)).toBe(true);
    for (const seed of [1,42,12345]) {
      const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
      for (let z=0;z<w.sz;z++) for(let x=0;x<w.sx;x++) w.data[w.idx(x,SURFACE_Y,z)] = MAT.grass;
      const tree = new GiantTree(w, SURFACE_Y, i => new Rng(seed * 31 + i), () => false, TREE_LABS_GENERATION);
      for (const i of [0,5]) {
        tree.grow(i);
        const lab = tree.laboratory(i)!;
        expect(w.get(lab.x,lab.y,lab.z)).toBe(MAT.alembic);
        expect(w.get(lab.x+1,lab.y,lab.z)).toBe(MAT.alembic);
        expect(w.get(lab.x,lab.y,lab.z+1)).toBe(AIR);
        const start = {x:lab.x-0.5,y:lab.y,z:lab.z+1.5};
        const goal = {x:lab.x+0.5,y:lab.y,z:lab.z+1.5};
        expect(walkRoute((x,y,z)=>w.solid(x,y,z),start,[goal]).ok).toBe(true);
        const from: [number,number] = i === 0 ? [tree.cx-29,tree.cz] : [tree.leaves.x0,tree.leaves.z0+3];
        expect(reachable(w,from,[lab.x,lab.z+1],lab.y)).toBe(true);
      }
      expect(tree.laboratory(1)).toBeNull();
      const candidate = new GiantTree(w,SURFACE_Y,i=>new Rng(seed+i),()=>false,56);
      expect(candidate.laboratory(0)).not.toBeNull(); expect(candidate.laboratory(5)).not.toBeNull();
      const legacy = new GiantTree(w,SURFACE_Y,i=>new Rng(seed+i),()=>false,54);
      expect(legacy.laboratory(0)).toBeNull(); expect(legacy.laboratory(5)).toBeNull();
    }
  });
});
