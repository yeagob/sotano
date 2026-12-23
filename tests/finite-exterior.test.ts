import { describe, expect, it } from 'vitest';
import { RunRandom } from '../src/core/rng';
import { AIR, MAT } from '../src/content/materials';
import { EL_LAVA, EL_WATER, elemKind, isFalling } from '../src/content/elements';
import { Mountains } from '../src/world/mountains';
import { OUTER_LANDMARK_KEYS } from '../src/world/outer-landmark';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { LAVA_TOP } from '../src/world/void';
import { WORLD_EDGE_MARGIN } from '../src/world/world-edge';

const make = (seed: number, finite: boolean) => { const r = new RunRandom(seed); return new Mountains(r.fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, SURFACE_Y, WORLD_SIZE, outerLandmarkFactoryForRun(r), finite); };

describe('finite exterior, a run-local rectangle over the same lava sea', () => {
  it.each([42, 0xBEEF, 0xDEADBEEF])('keeps the existing world and places straight lips exactly 1000 cells from the landmarks (seed %s)', seed => {
    const old = make(seed, false), t = make(seed, true), e = t.worldEdge!;
    const p = t.biomes.outerLandmarks!;
    expect(old.worldEdge).toBeUndefined();
    expect(e).toEqual({ minX: p.port!.structure.x0 - WORLD_EDGE_MARGIN, maxX: p.mountain!.structure.x1 + WORLD_EDGE_MARGIN + 1,
      minZ: p.ice!.structure.z0 - WORLD_EDGE_MARGIN, maxZ: p.desert!.structure.z1 + WORLD_EDGE_MARGIN + 1 });
    for (const k of OUTER_LANDMARK_KEYS) {
      const a = p[k]!, b = old.biomes.outerLandmarks![k]!;
      expect(a.entrance).toEqual(b.entrance); expect(a.chests).toEqual(b.chests); expect(a.reward).toEqual(b.reward);
    }
    const points = [[e.minX, t.cz], [e.maxX - 1, t.cz], [t.cx, e.minZ], [t.cx, e.maxZ - 1]];
    for (const [x, z] of points) {
      expect(t.beyondEdge(x, z)).toBe(false); expect(t.heightOf(x,z)).toBe(old.heightOf(x,z));
      const h = t.height(x,z) + SURFACE_Y;
      expect(t.block(x,h,z)).toBe(old.block(x,h,z));
      expect(t.block(x,h-1,z)).toBe(old.block(x,h-1,z));
    }
    const out = [[e.minX - 1, t.cz], [e.maxX, t.cz], [t.cx, e.minZ - 1], [t.cx, e.maxZ]];
    for (const [x,z] of out) {
      expect(t.beyondEdge(x,z)).toBe(true); expect(old.beyondEdge(x,z)).toBe(false);
      expect(t.block(x,SURFACE_Y,z)).toBe(AIR); expect(t.block(x,0,z)).toBe(MAT.bedrock);
      expect(t.block(x,80,z)).toBe(AIR); expect(t.breakable(x,80,z)).toBe(false);
      for (let y=1;y<=7;y++) expect(elemKind(t.elemAt(x,y,z))).toBe(EL_LAVA);
      expect(t.deepAt(x,z)).toBe(false); expect(t.cavernAt(x+.5,80,z+.5)).toBe(true);
    }
    const west = e.minX - 1;
    expect(t.height(e.minX,t.cz)).toBeLessThan(0);
    expect(elemKind(t.elemAt(west,SURFACE_Y,t.cz))).toBe(EL_WATER);
    expect(isFalling(t.elemAt(west,80,t.cz))).toBe(true);
    expect(t.elemAt(west-1,80,t.cz)).toBe(0);
    expect(elemKind(t.elemAt(west,SURFACE_Y+LAVA_TOP,t.cz))).toBe(EL_LAVA);
  });

  it('only streams flat lower sea far beyond the lip; no new landscape columns or chunks are cached', () => {
    const t = make(42,true), e = t.worldEdge!, x = e.maxX + 500, z = t.cz;
    const before = t.stats();
    expect(t.chunksNear(x,z,96,false)).toEqual([]);
    const sea = t.chunksNear(x,z,96,true);
    expect(sea.length).toBeGreaterThan(0); expect(sea.every(([,y]) => y===0)).toBe(true);
    for (let n=0;n<100;n++) { const xx=x+n*16; expect(t.block(xx,80,z)).toBe(AIR); expect(elemKind(t.elemAt(xx,4,z))).toBe(EL_LAVA); }
    expect(t.stats()).toEqual(before);
    const lip = t.chunksNear(e.minX-0.5,t.cz,32,true);
    expect(lip.some(([cx,cy]) => cx===Math.floor((e.minX-1)/16)&&cy===5)).toBe(true);
    expect(lip.some(([,cy])=>cy===0)).toBe(true);
  });
});
