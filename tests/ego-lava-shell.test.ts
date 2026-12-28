import {describe,expect,it} from 'vitest';
import {elemDef,elemKind,EL_LAVA,fluidHeight,isFalling,isSource} from '../src/content/elements';
import {AIR,MAT} from '../src/content/materials';
import {BASE_STATS,type Stats} from '../src/core/stats';
import {EgoCaveWorld} from '../src/ego/cave-world';
import {EgoLavaFlow,egoDryStand} from '../src/ego/lava-flow';
import {createEgoSteering} from '../src/ego/native-steering';
import type {Enemy} from '../src/enemies/types';
import {Player} from '../src/entities/player';
import type {Input} from '../src/input/input';
import {meshEgoLavaChunk} from '../src/render/ego-lava-view';
import {meshEgoCaveChunk} from '../src/render/ego-cave-view';
import {CHUNK} from '../src/world/world';
import {EGO_ARENA,EGO_CAVE_LENGTH,egoCaveCell,egoCaveColumn,egoCaveLanes,egoCaveSection} from '../src/world/ego-cave';

const SEEDS=[0,23,254,777,739221,0xffffffff];
const DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]] as const;
const run=(flow:EgoLavaFlow,seconds:number)=>{for(let i=0;i<seconds*60;i++)flow.update(1/60);};
const interior=(seed:number,x:number,y:number,z:number)=>{const c=egoCaveColumn(seed,x,z);return !c.wall&&y>=c.floor&&y<c.ceiling;};

function pit(world:EgoCaveWorld,x:number,z:number,size:number):number {
  const floor=egoCaveColumn(world.seed,x,z).floor;
  for(let a=0;a<size;a++)for(let b=0;b<size;b++){
    const top=egoCaveColumn(world.seed,x+a,z+b).floor;
    for(let y=top-1;y>=floor-2;y--)world.set(x+a,y,z+b,AIR);
  }
  return floor;
}
function mediumAt(world:EgoCaveWorld,x:number,y:number,z:number) {
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),b=world.elemAt(i,j,k);
  if(!b||(!isFalling(b)&&!world.elemAt(i,j+1,k)&&y-j>fluidHeight(b)))return null;
  return elemDef(b);
}
function driver(world:EgoCaveWorld,flow:EgoLavaFlow,stats:Stats=BASE_STATS) {
  const player=new Player(), held=new Set<string>(), hit=new Set<string>();
  const input={move:{x:0,y:0},lookDX:0,lookDY:0,sensitivity:1,dashDir:null as unknown,held:(k:string)=>held.has(k),hit:(k:string)=>hit.delete(k)};
  const medium=()=>{const b=player.body;return {feet:mediumAt(world,b.x,b.y+.1,b.z),head:mediumAt(world,b.x,b.y+player.eyeHeight,b.z)};};
  let burn=0;
  return {player,held,hit,input,get burn(){return burn;},step(){
    flow.update(1/60);
    player.update(1/60,input as unknown as Input,stats,world.solid.bind(world),{jump:v=>v,land:()=>{},bump:()=>0},medium());
    const m=medium();if(m.feet||m.head)burn+=1/60;
  }};
}

describe('two solid blocks, then lava, around the whole cave',()=>{
  it('never leaves lava closer than two solid cells nor farther than the shell',()=>{
    for(const seed of SEEDS)for(const from of [-3,100,300,520,770,930,EGO_CAVE_LENGTH-29])for(let z=from;z<from+32;z++)for(let x=-52;x<=52;x++)for(let y=-5;y<=34;y++){
      const cell=egoCaveCell(seed,x,y,z);
      if(cell==='bedrock')throw Error('Bedrock beside the cave at '+[seed,x,y,z]);
      if(interior(seed,x,y,z))continue;
      let near=false;
      for(let dx=-2;dx<=2&&!near;dx++)for(let dy=-2;dy<=2&&!near;dy++)for(let dz=-2;dz<=2&&!near;dz++)
        near=Math.abs(dx)+Math.abs(dy)+Math.abs(dz)<=2&&interior(seed,x+dx,y+dy,z+dz);
      if((cell==='lava')===near)throw Error('Shell thickness at '+[seed,x,y,z,cell]);
    }
  });
  it('is dug through on the floor, the ceiling and the four walls',()=>{
    const exact=new Map<string,number>();
    for(const seed of SEEDS){
      const starts:{at:readonly [number,number,number];dir:readonly [number,number,number]}[]=[
        {at:[0,3,0],dir:[0,0,-1]},{at:[0,3,EGO_CAVE_LENGTH-1],dir:[0,0,1]},
      ];
      for(let z=40;z<1000;z+=97){
        const x=egoCaveLanes(seed,z)[1], c=egoCaveColumn(seed,x,z), {mid,radius}=egoCaveSection(seed,z);
        starts.push({at:[x,c.floor,z],dir:[0,-1,0]},{at:[x,c.ceiling-1,z],dir:[0,1,0]});
        for(const side of [-1,1]){
          const edge=mid+side*radius, e=egoCaveColumn(seed,edge,z);
          if(!e.wall)starts.push({at:[edge,Math.floor((e.floor+e.ceiling)/2),z],dir:[side,0,0]});
        }
      }
      for(const {at,dir} of starts){
        const world=new EgoCaveWorld(seed);
        let [x,y,z]=at, dug=0;
        for(;;){
          x+=dir[0];y+=dir[1];z+=dir[2];
          if(!world.solid(x,y,z))break;
          expect(world.breakable(x,y,z)).toBe(true);
          expect(world.set(x,y,z,AIR)).toBe(true);
          if(++dug>12)throw Error('No lava behind '+[seed,...at,...dir]);
        }
        expect(dug).toBeGreaterThanOrEqual(2);
        expect(world.authoredLava(x,y,z)).toBe(true);
        if(dir[2]!==0)expect(dug).toBe(2);
        if(dug===2)exact.set(dir.join(),(exact.get(dir.join())??0)+1);
      }
    }
    for(const dir of DIRS)expect(exact.get(dir.join())??0,dir.join()).toBeGreaterThan(5);
  });
  it('keeps the untouched cave still: no lava enters without digging',()=>{
    for(const seed of SEEDS){
      const world=new EgoCaveWorld(seed), flow=new EgoLavaFlow(world);
      run(flow,3);
      expect(world.flowing).toBe(0);expect(flow.pending).toBe(0);
    }
  });
});

describe('breached lava is bounded and repeatable',()=>{
  it('falls from the ceiling, spreads three cells and settles',()=>{
    const world=new EgoCaveWorld(23), z=990, flow=new EgoLavaFlow(world), c=egoCaveColumn(23,0,z);
    world.set(0,c.ceiling,z,AIR);run(flow,2);
    expect(world.flowing).toBe(0);
    world.set(0,c.ceiling+1,z,AIR);run(flow,1);
    expect(elemKind(world.elemAt(0,c.floor,z))).toBe(0);
    run(flow,15);
    expect(flow.pending).toBe(0);
    expect(elemKind(world.elemAt(0,c.floor,z))).toBe(EL_LAVA);
    expect(elemKind(world.elemAt(3,c.floor,z))).toBe(EL_LAVA);
    expect(world.elemAt(4,c.floor,z)).toBe(0);
    expect(world.flowing).toBeLessThan(60);
    const settled=world.flowing, version=world.elemVersion;
    run(flow,5);
    expect(world.elemVersion).toBe(version);
    const resumed=new EgoCaveWorld(23,JSON.parse(JSON.stringify(world.snapshotEdits())));
    expect(new EgoLavaFlow(resumed).pending).toBe(0);
    expect(resumed.flowing).toBe(settled);
    for(let x=-5;x<=5;x++)for(let dz=-5;dz<=5;dz++)for(let y=0;y<=c.ceiling+2;y++)
      if(resumed.elemAt(x,y,z+dz)!==world.elemAt(x,y,z+dz))throw Error('Different lava after Continue at '+[x,y,z+dz]);
  });
  it('is stopped by a block placed in the breach and drains away',()=>{
    const world=new EgoCaveWorld(23), z=990, flow=new EgoLavaFlow(world), c=egoCaveColumn(23,0,z);
    world.set(0,c.ceiling,z,AIR);world.set(0,c.ceiling+1,z,AIR);run(flow,15);
    expect(world.flowing).toBeGreaterThan(0);
    expect(world.set(0,c.ceiling,z,MAT.stone)).toBe(true);run(flow,15);
    expect(world.elemAt(0,c.floor,z)).toBe(0);
    pit(world,6,z,1);run(flow,3);
    expect(isSource(world.elemAt(6,c.floor-1,z))).toBe(true);
    expect(world.elemAt(6,c.floor,z)).toBe(0);
    expect(world.set(6,c.floor-2,z,MAT.stone)).toBe(true);run(flow,3);
    expect(world.elemAt(6,c.floor-1,z)).toBe(0);
  });
  it('settles after a large part of the shell is destroyed and meshes it',()=>{
    const world=new EgoCaveWorld(739221), flow=new EgoLavaFlow(world), z0=420;
    for(let z=z0;z<z0+12;z++)for(let x=-40;x<=40;x++){
      const c=egoCaveColumn(world.seed,x,z);if(c.wall)continue;
      if((x+z)%3===0)for(let i=0;i<2;i++){world.set(x,c.ceiling+i,z,AIR);world.set(x,c.floor-1-i,z,AIR);}
    }
    run(flow,60);
    expect(flow.pending).toBe(0);
    expect(world.flowing).toBeGreaterThan(300);
    let faces=0;
    for(const key of world.elemDirty){
      const [cx,cy,cz]=key.split(',').map(Number), g=meshEgoLavaChunk(world,cx,cy,cz);
      if(g){faces+=g.index!.count/6;g.dispose();}
      expect(cz*CHUNK).toBeGreaterThan(z0-40);
    }
    expect(faces).toBeGreaterThan(300);
    meshEgoCaveChunk(world.seed,13,world).dispose();
  });
});

describe('a mistake burns but never traps',()=>{
  it('lets the bare player swim out of a floor breach anywhere on the route',()=>{
    for(const seed of SEEDS)for(const size of [1,2,4])for(let z=40;z<1000;z+=137){
      const world=new EgoCaveWorld(seed), flow=new EgoLavaFlow(world), x=egoCaveLanes(seed,z)[1];
      const floor=pit(world,x,z,size), d=driver(world,flow);
      d.player.spawnAt(x+size/2,floor+2,z+size/2);d.player.yaw=Math.PI;
      let out=false;
      for(let i=0;i<60*12&&!out;i++){
        const b=d.player.body;
        if(i>90){d.held.add('jump');d.input.move.y=b.y>floor-1?1:0;}
        d.step();
        out=i>90&&b.onGround&&b.y>=floor-.01&&!mediumAt(world,b.x,b.y+.1,b.z);
      }
      if(!out||d.burn>4)throw Error('Trapped at '+[seed,size,z,d.player.body.y,d.burn]);
    }
  },60000);
  it('is crossed on foot by going round, and by mobility in one leap',()=>{
    const z=990, world=new EgoCaveWorld(23), flow=new EgoLavaFlow(world);
    for(let x=-12;x<=12;x++)pit(world,x,z,1),pit(world,x,z+1,1),pit(world,x,z+2,1),pit(world,x,z+3,1),pit(world,x,z+4,1),pit(world,x,z+5,1);
    run(flow,3);
    const walk=driver(world,flow);
    walk.player.spawnAt(14.5,1,z-6);walk.player.yaw=Math.PI;walk.player.body.onGround=true;walk.input.move.y=1;
    for(let i=0;i<60*6&&walk.player.body.z<z+8;i++)walk.step();
    expect(walk.player.body.z).toBeGreaterThan(z+7);expect(walk.burn).toBe(0);
    const leap=driver(world,flow,{...BASE_STATS,airJumps:2});
    leap.player.spawnAt(.5,1,z-6);leap.player.yaw=Math.PI;leap.player.body.onGround=true;leap.input.move.y=1;
    let jumps=0;
    for(let i=0;i<60*6&&leap.player.body.z<z+8;i++){
      const b=leap.player.body;
      if((jumps===0&&b.z>z-.6)||(jumps>0&&jumps<3&&b.vy<-3)){leap.hit.add('jump');jumps++;}
      leap.step();
    }
    expect(leap.player.body.z).toBeGreaterThan(z+7);expect(leap.burn).toBe(0);
  });
  it('resumes a checkpoint on dry ground',()=>{
    const world=new EgoCaveWorld(23), z=300, x=egoCaveLanes(23,z)[1], floor=pit(world,x,z,1);
    new EgoLavaFlow(world);
    expect(egoDryStand(world,[.5,1,3.5])).toEqual([.5,1,3.5]);
    const [a,b,c]=egoDryStand(world,[x+.5,floor-2,z+.5]);
    expect(mediumAt(world,a,b+.1,c)).toBeNull();
    expect(world.solid(a,b-1,c)).toBe(true);expect(Math.abs(c-z)).toBeLessThan(6);
  });
  it('steers projections around spilled lava',()=>{
    const world=new EgoCaveWorld(23), flow=new EgoLavaFlow(world), z=990, c=egoCaveColumn(23,0,z);
    world.set(0,c.ceiling,z,AIR);world.set(0,c.ceiling+1,z,AIR);run(flow,15);
    const molten=(x:number,y:number,k:number)=>elemKind(world.elemAt(x,y,k))===EL_LAVA;
    const steer=createEgoSteering(23,world.solid.bind(world),molten);
    const enemy={id:2,flyY:-1,body:{x:.5,y:1,z:z-3.4,hw:.35,h:1.4}} as unknown as Enemy;
    const [dx,dz]=steer(enemy,{x:.5,y:1,z:z+8});
    expect(Math.hypot(dx,dz)).toBeGreaterThan(.9);
    expect(molten(Math.floor(.5+dx*1.05),1,Math.floor(z-3.4+dz*1.05))).toBe(false);
  });
  it('touches every shell direction with a solid neighbour first',()=>{
    for(const seed of SEEDS)for(let z=0;z<EGO_ARENA.startZ;z+=61){
      const x=egoCaveLanes(seed,z)[1], y=egoCaveColumn(seed,x,z).floor;
      for(const [dx,dy,dz] of DIRS)expect(egoCaveCell(seed,x+dx,y+dy,z+dz)).not.toBe('lava');
    }
  });
});
