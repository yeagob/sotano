import {describe,expect,it} from 'vitest';
import {AIR,MAT,mat} from '../src/content/materials';
import {tileUV} from '../src/content/tiles';
import {EgoCaveWorld,validateEgoCaveEdits} from '../src/ego/cave-world';
import {meshEgoCaveChunk} from '../src/render/ego-cave-view';
import {LAVA_TILE} from '../src/render/ego-cave-view';
import {egoCaveColumn,egoCaveSection} from '../src/world/ego-cave';
import type {BufferGeometry} from 'three';

function face(g:BufferGeometry, xyz:readonly [number,number,number], axis:number, sides:readonly [number,number], tile?:number) {
  const pos=g.getAttribute('position'), uv=g.getAttribute('uv');
  for(let i=0;i<pos.count;i+=4){
    const row=(n:number)=>[pos.getX(n),pos.getY(n),pos.getZ(n)];
    const points=[row(i),row(i+1),row(i+2),row(i+3)];
    if(points.every(p=>p[axis]===xyz[axis]&&sides.every(k=>p[k]===xyz[k]||p[k]===xyz[k]+1))){
      if(tile===undefined)return true;
      const [u,v]=tileUV(tile,0,0);
      if(Math.abs(uv.getX(i)-u)<1e-6&&Math.abs(uv.getY(i)-v)<1e-6)return true;
    }
  }
  return false;
}

describe('editable floor ten terrain',()=>{
  it('lets players mine through both shell cells into fixed lava on all six sides',()=>{
    const world=new EgoCaveWorld(23), z=30;
    const c=egoCaveColumn(world.seed,0,z), {mid,radius}=egoCaveSection(world.seed,z);
    const side=egoCaveColumn(world.seed,mid+radius,z);
    for(let i=1;i<=2;i++){
      const y=c.floor-i;
      expect(world.breakable(0,y,z)).toBe(true);
      expect(world.hp(0,y,z)).toBe(mat(world.get(0,y,z)).hp);
      expect(world.set(0,y,z,AIR)).toBe(true);
      expect(world.solid(0,y,z)).toBe(false);
      expect(world.set(0,c.ceiling+i-1,z,AIR)).toBe(true);
      expect(world.set(mid+radius+i,side.floor,z,AIR)).toBe(true);
      expect(world.set(0,2,-i,AIR)).toBe(true);
      expect(world.set(0,2,1023+i,AIR)).toBe(true);
    }
    for(const [x,y,a] of [[0,c.floor-3,z],[0,c.ceiling+2,z],[0,2,-3],[0,2,1026]]){
      expect(world.authoredLava(x,y,a)).toBe(true);
      expect(world.solid(x,y,a)).toBe(false);
      expect(world.set(x,y,a,MAT.stone)).toBe(false);
    }
  });
  it('stores sparse edits, rejects corrupt or bedrock tuples and keeps lava authored',()=>{
    const world=new EgoCaveWorld(23);
    const original=world.get(0,0,3);
    const set=(x:number,y:number,z:number,m:number)=>world.set(x,y,z,m);
    const changed:number[][]=[];world.onChange=(...pos)=>changed.push(pos);
    world.damaged.set(world.idx(0,0,3),1);
    expect(set(0,0,3,AIR)).toBe(true);expect(world.damaged.size).toBe(0);
    expect(set(0,1,3,MAT.stone)).toBe(true);
    const data=JSON.parse(JSON.stringify(world.snapshotEdits()));
    expect(validateEgoCaveEdits(data)).toBe(true);
    expect(changed).toEqual([[0,0,3],[0,1,3]]);
    const resumed=new EgoCaveWorld(23,data);
    expect(resumed.get(0,0,3)).toBe(AIR);
    expect(resumed.get(0,1,3)).toBe(MAT.stone);
    expect(resumed.set(0,0,3,original)).toBe(true);
    expect(resumed.snapshotEdits()).toEqual([[0,1,3,MAT.stone]]);
    expect(new EgoCaveWorld(23,[[0,-15,3,AIR]]).get(0,-15,3)).toBe(MAT.bedrock);
    for(const bad of [[[0,1,3,65535]],[[0,1,1040,MAT.stone]],[[0,1,3,MAT.bedrock]],[[0,1,3,0],[0,1,3,0]],[[.1,1,3,0]]]){
      expect(validateEgoCaveEdits(bad)).toBe(false);
    }
    let lava=false;
    for(let z=20;z<80&&!lava;z++)for(let x=-35;x<=35&&!lava;x++){
      const c=egoCaveColumn(world.seed,x,z);
      if(!c.lava)continue;
      lava=true;
      expect(world.elemAt(x,c.floor,z)).not.toBe(0);
      expect(set(x,c.floor,z,MAT.stone)).toBe(false);
      expect(resumed.elemAt(x,c.floor,z)).toBe(world.elemAt(x,c.floor,z));
    }
    expect(lava).toBe(true);
  });
  it('regenerates mined floor faces, placed surfaces and neighbouring seam geometry',()=>{
    const world=new EgoCaveWorld(23), y=egoCaveColumn(23,0,32).floor;
    const original=meshEgoCaveChunk(world.seed,1,world);
    expect(face(original,[0,y,32],1,[0,2])).toBe(true);
    expect(world.set(0,y-1,32,AIR)).toBe(true);
    expect(world.set(0,y-2,32,AIR)).toBe(true);
    expect(world.set(0,y-3,32,AIR)).toBe(false);
    expect(world.chunkVersion(0)).toBe(2);
    expect(world.chunkVersion(1)).toBe(2);
    expect(world.chunkVersion(2)).toBe(0);
    const mined=meshEgoCaveChunk(world.seed,1,world);
    expect(face(mined,[0,y,32],1,[0,2])).toBe(false);
    expect(face(mined,[0,y-2,32],1,[0,2],LAVA_TILE)).toBe(true);
    expect(world.set(0,y,31,MAT.stone)).toBe(true);
    const placed=meshEgoCaveChunk(world.seed,1,world);
    expect(face(placed,[0,y,32],2,[0,1],MAT.stone)).toBe(true);
    expect(world.set(0,y,31,AIR)).toBe(true);
    const replaced=meshEgoCaveChunk(world.seed,1,world);
    expect(face(replaced,[0,y,32],2,[0,1],MAT.stone)).toBe(false);
    for(const g of [original,mined,placed,replaced])g.dispose();
  });
});
