import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { raycastVoxels } from '../src/physics/raycast';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { OUTER_LANDMARK_KEYS, stationWidth, type LandmarkPoint, type OuterLandmarkPlan } from '../src/world/outer-landmark';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { SandFall } from '../src/world/sand-fall';
import { VoxelWorld } from '../src/world/world';

const y0 = SURFACE_Y;
const around = [[1,0],[-1,0],[0,1],[0,-1]];

function world(seed: number, version: number) {
  const r = new RunRandom(seed, version);
  const t = new Mountains(r.fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, y0, WORLD_SIZE, outerLandmarkFactoryForRun(r), r.genVersion);
  const w = new VoxelWorld(16, WORLD_SIZE.sy, 16);
  w.terrain = t;
  return [w,t] as const;
}

function approaches(w: VoxelWorld, plan: OuterLandmarkPlan): Set<string> {
  const { x, z, d } = plan.entrance, s = plan.structure;
  const clear = (x: number,y: number,z: number) => !w.solid(x,y,z) && !w.solid(x,y+1,z) &&
    w.solid(x,y-1,z) && !w.elemAt(x,y,z) && !w.elemAt(x,y+1,z);
  const key = (x:number,y:number,z:number) => `${x},${y},${z}`;
  const start = [x,y0+d,z];
  const visited = new Set<string>(), waiting = [start];
  while (waiting.length) {
    const [x,y,z] = waiting.pop()!;
    const k = key(x,y,z);
    if (visited.has(k) || x < s.x0-1 || x > s.x1+1 || z < s.z0-1 || z > s.z1+1 ||
        y < y0+s.d0-1 || y > y0+s.d1+1 || !clear(x,y,z)) continue;
    visited.add(k);
    for (const [dx,dz] of around) {
      for (const dy of [0,-1,1]) {
        if (dy === 1 && w.solid(x,y+2,z)) continue;
        waiting.push([x+dx,y+dy,z+dz]);
      }
    }
  }
  return visited;
}

function canSeeCell(w: VoxelWorld, a:LandmarkPoint, visits:Set<string>) {
  const {x,d,z}=a, y=y0+d;
  for (const [dx,dz] of around) {
    for (const dy of [0,-1,1]) {
      if (!visits.has(`${x+dx},${y+dy},${z+dz}`)) continue;
      const eye = [x+dx+.5,y+dy+1.6,z+dz+.5] as const;
      const ray = raycastVoxels((x,y,z)=>w.solid(x,y,z),...eye,-dx,-dy-1.1,-dz,Math.hypot(dx,dy+1.1,dz));
      if (ray?.x===x && ray.y===y && ray.z===z) return true;
    }
  }
  return false;
}

describe('full streamed world and authored chest approach', () => {
  for (const version of [52,53,54]) for (const seed of [0,42,0xBEEF]) it('each chest really exists and can be approached without touching it through a wall (v'+version+', seed '+seed+')', {timeout: 75000}, () => {
    const [w,t] = world(seed,version);
    const inaccessible: string[] = [];
    for (const zone of OUTER_LANDMARK_KEYS) {
      const plan=t.biomes.outerLandmarks?.[zone];
      if (!plan) throw new Error('Missing v'+version+' plan: '+zone);
      if (plan.gate) {
        const {x,z,d}=plan.gate;
        expect(w.get(x,y0+d,z),zone+' sealed threshold').toBe(MAT.diamond);
        expect(w.get(x,y0+d+1,z)).toBe(MAT.diamond);
        const fall = new SandFall();
        fall.remove(x,y0+d,z); fall.remove(x,y0+d+1,z);
        expect(fall.step(w)).toBe(2); // same physical opening a v52 worm leaves, no mocked AIR ray
        expect(w.get(x,y0+d,z)).toBe(AIR);
      }
      const visited=approaches(w,plan);
      expect(visited.size,zone+' entrance').toBeGreaterThan(0);
      if (plan.reward && zone !== 'port') {
        const {x,z,d}=plan.reward;
        expect(visited.has(`${x},${y0+d},${z}`) || around.some(([dx,dz])=>visited.has(`${x+dx},${y0+d-1},${z+dz}`)),plan.reward.id).toBe(true);
      }
      for (const a of plan.stations ?? []) {
        const y = y0 + a.d, kind = a.kind === 'laboratory' ? MAT.alembic : MAT.kitchen;
        for (let dx = 0; dx < stationWidth(a.kind); ++dx) {
          expect(w.get(a.x + dx,y,a.z),a.id).toBe(kind);
          expect(w.get(a.x + dx,y + 1,a.z),a.id).toBe(AIR);
          expect(w.solid(a.x + dx,y - 1,a.z),a.id).toBe(true);
          expect(w.elemAt(a.x + dx,y + 1,a.z),a.id).toBe(0);
          expect(canSeeCell(w,{ ...a, x:a.x+dx },visited),a.id + ' half ' + dx).toBe(true);
        }
      }
      for (const a of plan.chests) {
        expect(w.get(a.x,y0+a.d,a.z),a.id).toBe(MAT.chest);
        expect(t.base(a.x,y0+a.d,a.z),a.id).toBe(MAT.chest);
        expect(w.get(a.x,y0+a.d+1,a.z),a.id).toBe(AIR);
        expect(w.solid(a.x,y0+a.d-1,a.z),a.id).toBe(true);
        expect(w.breakable(a.x,y0+a.d,a.z),a.id).toBe(true);
        expect(t.elemAt(a.x,y0+a.d+1,a.z),a.id).toBe(0);
        if (!canSeeCell(w,a,visited)) inaccessible.push(a.id);
      }
    }
    expect(inaccessible).toEqual([]);
  });
  it('legacy terrain stays stone-for-stone identical between versions 50 and 51', () => {
    const [a,t]=world(42,50), [b,u]=world(42,51);
    expect(t.biomes.outerLandmarks).toBeUndefined();
    expect(u.biomes.outerLandmarks).toBeUndefined();
    for (const [x,z] of [[t.biomes.village.x,t.biomes.village.z],[t.biomes.temple.x,t.biomes.temple.z],[t.cx,t.cz+1550],[t.cx,t.cz-1550]]) {
      for(let dx=-8;dx<=8;dx+=4)for(let dz=-8;dz<=8;dz+=4)for(let dy=0;dy<10;dy++){
        const y=t.groundAt(x+dx,z+dz)+dy;
        expect(a.get(x+dx,y,z+dz)).toBe(b.get(x+dx,y,z+dz));
      }
    }
  });
});
