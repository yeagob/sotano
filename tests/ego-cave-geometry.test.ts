import { describe,it,expect } from 'vitest';
import {EGO_CAVE_LANDMARKS as L,egoCaveLanes,egoCaveProfile,egoCaveWindow,egoCaveChunk,egoCaveCell,egoCaveSafe} from '../src/world/ego-cave';
import {meshEgoCaveChunk} from '../src/render/ego-cave-view';
describe('separated cave',()=>{
  it('three connected dry traversal lanes with actor clearance across every seam',()=>{
    for(const seed of [0,739221,0xffffffff,254]) {
      let prior=egoCaveLanes(seed,0), feet=[1,1,1];
      for(let z=0;z<1009;z++){
        const lanes=egoCaveLanes(seed,z), row=egoCaveProfile(seed,z);
        for(let l=0;l<3;l++){
          if(Math.abs(lanes[l]-prior[l])>2)throw Error('lane jumps at '+z);
          for(let offset=-1;offset<=1;offset++){
            const c=row(lanes[l]+offset);
            if(c.lava || c.wall || c.ceiling-c.floor<4 || Math.abs(c.floor-feet[l])>1)throw Error('foot/head/rise at '+[seed,z,l]);
          } feet[l]=row(lanes[l]).floor;
        }
        if(z%32<=4 && z<974) for(let x=lanes[0];x<=lanes[2];x++)if(row(x).lava||row(x).wall)throw Error('cut saddle');
        prior=lanes;
      }
    }
  });
  it('caps at both ends; isolated pools, fixed launch and elbowroom',()=>{
    const s=777;
    expect(egoCaveCell(s,0,L.entry.y,-1)).not.toBe('air');
    expect(egoCaveCell(s,0,1,1024)).not.toBe('air');
    expect(egoCaveCell(s,0,L.platform.y-1,L.platform.z)).toBe('obsidian');
    for(let y=10;y<=14;y++)for(let z=1008;z<1015;z++)expect(egoCaveCell(s,0,y,z)).toBe('air');
    let pockets=0;
    for(let z=0;z<960;z+=2)for(let x=-28;x<28;x+=2){
      const c=egoCaveProfile(s,z)(x);
      if(c.lava){
        pockets++;
        for(const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){
          const n=egoCaveProfile(s,z+dz)(x+dx);
          if(!n.lava && !n.wall)expect(n.floor).toBeGreaterThan(c.floor+1);
        }
      }
    }expect(pockets).toBeGreaterThan(300);
  });
  it('keeps bounded residency; unique deterministic safe spawn anchors',()=>{
    expect(egoCaveWindow(0)).toEqual([0,1,2]);expect(egoCaveWindow(128)).toEqual([3,4,5,6]);
    expect(egoCaveWindow(1015)).toEqual([30,31]);
    for(let i=0;i<32;i++){
      const c=egoCaveChunk(923,i);expect(c.spawns).toHaveLength(20);expect(new Set(c.spawns.map(p=>p.x+':'+p.z)).size).toBe(20);
      for(const p of c.spawns)expect(egoCaveSafe(923,p.x,p.z)).toBe(true);
      expect(c).toEqual(egoCaveChunk(923,i));
    }
  });
  it('shares shell/UV grammar and stays bounded across a representative passage',()=>{
    for(const i of [0,3,12,22,31]){
      const g=meshEgoCaveChunk(739221,i),p=g.getAttribute('position');
      expect(g.index!.count/3).toBeLessThan(25000);
      expect(p.count).toBe(g.getAttribute('uv').count);expect(p.count).toBe(g.getAttribute('color').count);g.dispose();
    }
  });
});
