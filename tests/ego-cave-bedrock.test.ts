import { describe, expect, it } from 'vitest';
import { AIR, MAT, MATERIALS } from '../src/content/materials';
import { tileUV } from '../src/content/tiles';
import { EgoCaveWorld } from '../src/ego/cave-world';
import { meshEgoCaveChunk } from '../src/render/ego-cave-view';
import { EGO_CAVE_LANDMARKS as L, EGO_CAVE_LENGTH, EGO_BEDROCK_SKIN, caveMatterAt, egoCaveLanes, egoCaveProfile, egoCaveSection } from '../src/world/ego-cave';

describe('the cave is a closed voxel shell',()=>{
  it('backs sidewalls, glacial ceilings and basin bottoms on every row on three seeds',()=>{
    for(const seed of [0,739221,0xffffffff]) for(let z=0;z<EGO_CAVE_LENGTH;z++){
      const row=egoCaveProfile(seed,z), {mid,radius}=egoCaveSection(seed,z), lanes=egoCaveLanes(seed,z);
      for(const x of [mid-radius-4,mid+radius+4,-52,52]){
        if(caveMatterAt(row(x),8)!=='bedrock')throw Error('Missing flank backing at '+[seed,x,8,z]);
      }
      for(const x of [...lanes,Math.floor((lanes[0]+mid)/2),Math.floor((lanes[2]+mid)/2),mid-radius,mid+radius]){
        const c=row(x), base=c.floor-EGO_BEDROCK_SKIN-1, cap=c.ceiling+EGO_BEDROCK_SKIN;
        if(caveMatterAt(c,base)!=='bedrock'||caveMatterAt(c,cap)!=='bedrock')throw Error('Missing backing at '+[seed,x,z]);
        if(!c.wall && caveMatterAt(c,c.ceiling-1)!=='air')throw Error('Backing changed the playable floor at '+[seed,x,z]);
      }
    }
  });
  it('seals exterior voxel planes including diagonals at every chunk seam',()=>{
    // Even if all decoration is removed, an orthogonal or 26-neighbour
    // diagonal move out of the volume must cross these complete voxel planes.
    for(const seed of [0,254,739221,0xffffffff]){
      const world=new EgoCaveWorld(seed);
      for(const z of [-2,-1,EGO_CAVE_LENGTH,EGO_CAVE_LENGTH+1])for(let x=-54;x<=54;x++)for(let y=-6;y<=42;y++){
        if(world.get(x,y,z)!==MAT.bedrock)throw Error('End-cap gap at '+[seed,x,y,z]);
      }
      for(let seam=0;seam<=EGO_CAVE_LENGTH;seam+=32)for(let z=seam-1;z<=seam+1;z++){
        for(let y=-6;y<=42;y++)for(const x of [-53,-52,52,53]){
          if(world.get(x,y,z)!==MAT.bedrock)throw Error('Side voxel gap at '+[seed,x,y,z]);
        }
        for(let x=-53;x<=53;x++)for(const y of [-7,-6,42,43]){
          if(world.get(x,y,z)!==MAT.bedrock)throw Error('Vertical voxel gap at '+[seed,x,y,z]);
        }
      }
      expect(world.get(L.entry.x,L.entry.y,L.entry.z)).toBe(AIR);
      expect(world.solid(L.entry.x,L.entry.y-1,L.entry.z)).toBe(true);
      expect(world.breakable(L.platform.x,L.platform.y-1,L.platform.z)).toBe(true);
      expect(world.solid(L.face.x,L.face.y,L.face.z)).toBe(false);
    }
  });
  it('samples the real unbreakable material and emits its atlas coordinates on both caps',()=>{
    const world=new EgoCaveWorld(739221), y=1;
    expect(MATERIALS[MAT.bedrock]).toMatchObject({key:'bedrock',hp:Infinity,tier:Infinity});
    expect(world.get(0,y,-.1)).toBe(MAT.bedrock);
    expect(world.get(0,y,1024)).toBe(MAT.bedrock);
    world.set(0,y,-1,AIR); world.set(0,0,3,AIR);
    expect(world.get(0,y,-1)).toBe(MAT.bedrock);
    expect(world.get(0,0,3)).toBe(AIR);
    expect(world.hp(0,y,-1)).toBe(Infinity);
    expect(world.breakable(0,y,-1)).toBe(false);
    const [u,v]=tileUV(MAT.bedrock,0,0);
    for(const [chunk,plane] of [[0,0],[31,EGO_CAVE_LENGTH]]){
      const g=meshEgoCaveChunk(world.seed,chunk), p=g.getAttribute('position'), uv=g.getAttribute('uv');
      let n=0;
      for(let i=0;i<p.count;i++) if(p.getZ(i)===plane && Math.abs(uv.getX(i)-u)<1e-6 && Math.abs(uv.getY(i)-v)<1e-6) n++;
      expect(n).toBeGreaterThan(300);
      g.dispose();
    }
  });
});
