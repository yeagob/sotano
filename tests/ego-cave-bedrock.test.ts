import { describe, expect, it } from 'vitest';
import { AIR, MAT, MATERIALS } from '../src/content/materials';
import { EgoCaveWorld } from '../src/ego/cave-world';
import { EGO_CAVE_LANDMARKS as L, EGO_CAVE_LENGTH, EGO_LAVA_BOUNDS as B } from '../src/world/ego-cave';

describe('the cave is a closed voxel shell',()=>{
  it('seals the lava behind complete bedrock planes at every chunk seam',()=>{
    for(const seed of [0,254,739221,0xffffffff]){
      const world=new EgoCaveWorld(seed);
      for(const z of [B.z0-2,B.z0-1,B.z1,B.z1+1])for(let x=B.x0;x<B.x1;x++)for(let y=B.y0;y<B.y1;y++){
        if(world.get(x,y,z)!==MAT.bedrock)throw Error('End-cap gap at '+[seed,x,y,z]);
      }
      for(let seam=0;seam<=EGO_CAVE_LENGTH;seam+=32)for(let z=seam-1;z<=seam+1;z++){
        for(let y=B.y0;y<B.y1;y++)for(const x of [B.x0-1,B.x1]){
          if(world.get(x,y,z)!==MAT.bedrock)throw Error('Side voxel gap at '+[seed,x,y,z]);
        }
        for(let x=B.x0;x<B.x1;x++)for(const y of [B.y0-1,B.y1]){
          if(world.get(x,y,z)!==MAT.bedrock)throw Error('Vertical voxel gap at '+[seed,x,y,z]);
        }
      }
      expect(world.get(L.entry.x,L.entry.y,L.entry.z)).toBe(AIR);
      expect(world.solid(L.entry.x,L.entry.y-1,L.entry.z)).toBe(true);
      expect(world.breakable(L.platform.x,L.platform.y-1,L.platform.z)).toBe(true);
      expect(world.solid(L.face.x,L.face.y,L.face.z)).toBe(false);
    }
  });
  it('keeps the outer bedrock unbreakable',()=>{
    const world=new EgoCaveWorld(739221);
    expect(MATERIALS[MAT.bedrock]).toMatchObject({key:'bedrock',hp:Infinity,tier:Infinity});
    expect(world.set(0,1,B.z0-1,AIR)).toBe(false);
    expect(world.hp(0,1,B.z0-1)).toBe(Infinity);
    expect(world.breakable(0,1,B.z0-1)).toBe(false);
  });
});
