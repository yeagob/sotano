import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { createPortVillage } from '../src/world/port-village';
import { DECK, DOCK } from '../src/world/biomes';

describe('the furnished east port', () => {
  for (const [vx,vz] of [[1351,-112], [1284,179], [-38,2]]) {
    it('can walk from the old bench anchor to all eight beds and all eight keyed chests at '+vx, () => {
      const { structure:s, chests, entrance } = createPortVillage(vx,vz);
      const cell = (x:number,d:number,z:number) => s.at(x,d,z,-8);
      const key = (x:number,z:number) => x+','+z;
      const seen = new Set([key(vx,vz)]), queue = [[vx,vz]];
      for(let i=0;i<queue.length;i++) {
        const [x,z]=queue[i];
        for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const xx=x+a, zz=z+b, k=key(xx,zz);
          if (seen.has(k)||xx<s.x0||zz<s.z0||xx>s.x1||zz>s.z1) { continue; }
          if (cell(xx,DECK,zz)<=AIR || cell(xx,DECK+1,zz)>AIR || cell(xx,DECK+2,zz)>AIR) { continue; }
          seen.add(k); queue.push([xx,zz]);
        }
      }
      expect(entrance).toEqual({x:vx,z:vz,d:DECK+1});
      expect(chests).toHaveLength(8);
      expect(new Set(chests.map(c=>c.id)).size).toBe(8);
      expect(new Set(chests.map(c=>c.keys))).toEqual(new Set([1,2,3]));
      let painted=0;
      for(let z=s.z0;z<=s.z1;z++) for(let x=s.x0;x<=s.x1;x++) {
        if(cell(x,DECK+1,z)===MAT.chest) { painted++; }
      }
      expect(painted).toBe(0); // no extra decorative or free chests; common layer owns all eight
      for(const c of chests) {
        expect(cell(c.x,c.d,c.z)).toBe(AIR); // reserved for the shared keyed chest layer
        expect(seen.has(key(c.x-1,c.z))).toBe(true);
        expect(cell(c.x-5,c.d,c.z)).toBe(MAT.palestone); // pillow
        expect(seen.has(key(c.x-4,c.z))).toBe(true);
        expect(cell(c.x,c.d+1,c.z)).toBe(AIR);
      }
      expect(cell(vx+50,DOCK,vz+5)).toBe(MAT.crate);
      expect(cell(vx+42,DOCK,vz+5)).toBe(MAT.raftwood);
    });
  }
});
