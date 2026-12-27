import { egoCaveColumn, egoCaveLanes, egoCaveSafe, EGO_ARENA } from '../world/ego-cave';
import type { Enemy } from '../enemies/types';
import { boxHits } from '../physics/voxel-collide';

export type EgoSteer = (e:Enemy,target:{x:number;y:number;z:number})=>[number,number];
type Solid=(x:number,y:number,z:number)=>boolean;
/** The authored cave links its three dry lanes at the beginning of each 32-cell span. */
export function createEgoSteering(seed:number,solid?:Solid,molten?:Solid):EgoSteer {
  const crossing=new WeakMap<Enemy,{z:number;lane:number;phase:'approach'|'cross'}>();
  const laneAt=(x:number,z:number):number=>{const lanes=egoCaveLanes(seed,z);let best=0;for(let i=1;i<3;i++)if(Math.abs(x-lanes[i])<Math.abs(x-lanes[best]))best=i;return best;};
  return (e:Enemy,target:{x:number;y:number;z:number}):[number,number]=>{
    const b=e.body, own=laneAt(b.x,b.z), dest=laneAt(target.x,target.z);
    const arena=b.z>=EGO_ARENA.startZ&&target.z>=EGO_ARENA.startZ;
    let c=arena?undefined:crossing.get(e);
    if(c && c.lane!==dest){crossing.delete(e);c=undefined;}
    if(!arena && !c && own!==dest){
      const lower=Math.max(2,Math.floor(b.z/32)*32+2), upper=Math.min(994,lower+32);
      const z=Math.abs(b.z-lower)+Math.abs(target.z-lower)<=Math.abs(b.z-upper)+Math.abs(target.z-upper)?lower:upper;
      c={z,lane:dest,phase:Math.abs(b.z-z)<2?'cross':'approach'};crossing.set(e,c);
    }
    let x=target.x,z=target.z;
    if(!arena && !c && own===dest && Math.abs(target.z-b.z)>2){z=b.z+Math.sign(target.z-b.z)*2;x=egoCaveLanes(seed,z)[own]+.5;}
    if(c){
      if(c.phase==='approach') {x=egoCaveLanes(seed,c.z)[own]+.5;z=c.z;if(Math.abs(b.z-c.z)<1.5)c.phase='cross';}
      if(c.phase==='cross') {x=egoCaveLanes(seed,c.z)[c.lane]+.5;z=c.z;if(Math.abs(b.x-x)<1.5){crossing.delete(e);z=b.z+Math.sign(target.z-b.z)*2;x=egoCaveLanes(seed,z)[c.lane]+.5;}}
    }
    if(Math.hypot(x-b.x,z-b.z)<.15)return [0,0];
    const heading=Math.atan2(z-b.z,x-b.x), bias=e.id%2===0?1:-1, feet=egoCaveColumn(seed,b.x,b.z).floor;
    for(const a of [0,.45,-.45,.95,-.95,1.52,-1.52,2.1,-2.1]){
      const ax=Math.cos(heading+a*bias),az=Math.sin(heading+a*bias),nx=b.x+ax*(b.hw+.7),nz=b.z+az*(b.hw+.7);
      if(!egoCaveSafe(seed,nx,nz))continue;
      const col=egoCaveColumn(seed,nx,nz);
      if(col.floor>feet+1 || col.floor<feet-2 || col.ceiling-col.floor<b.h+.1)continue;
      if(molten?.(Math.floor(nx),Math.floor(b.y+.1),Math.floor(nz)))continue;
      if(solid){
        const y=e.flyY>=0?b.y:col.floor;
        const blocked=boxHits(solid,nx,y,nz,b.hw,b.h);
        if(blocked&&(e.flyY>=0||boxHits(solid,nx,y+1,nz,b.hw,b.h)))continue;
        if(e.flyY<0){
          const cx=Math.floor(nx),cz=Math.floor(nz),cy=Math.floor(y-.01);
          if(!solid(cx,cy,cz)&&!solid(cx,cy-1,cz)&&!solid(cx,cy-2,cz))continue;
        }
      }
      return [ax,az];
    }
    return [0,0];
  };
}
