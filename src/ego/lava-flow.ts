import { hash3 } from '../core/rng';
import { AIR } from '../content/materials';
import { ELEMENT_TICK, ElementSim, type ElementHost } from '../world/elements';
import { egoCaveColumn, egoCaveLanes, EGO_CAVE_LENGTH } from '../world/ego-cave';
import type { EgoCaveWorld } from './cave-world';

const SETTLE_TICKS=600;
const RISE_TICKS=3;
type Cell=readonly [x:number,y:number,z:number];

export class EgoLavaFlow {
  private readonly sim:ElementSim;
  private readonly rising=new Map<number,Cell>();
  private clock=0;
  private ticks=0;
  constructor(private readonly world:EgoCaveWorld,fx:ElementHost['fx']=()=>{}){
    this.sim=new ElementSim(world,{
      seed:hash3(world.seed,0,0,1289)*0xffffffff>>>0,
      blocked:(x,y,z)=>world.solid(x,y,z),
      ignite:()=>false,burnOut:()=>false,react:()=>null,fx,
    });
    world.onChange=(x,y,z)=>this.wake(x,y,z);
    for(const [x,y,z] of world.snapshotEdits())this.wake(x,y,z);
    for(let i=0;i<SETTLE_TICKS&&this.pending>0;i++)this.step();
  }
  get pending():number{return this.sim.pending+this.rising.size;}
  update(dt:number):void {
    this.clock=Math.min(this.clock+dt,ELEMENT_TICK*3);
    while(this.clock>=ELEMENT_TICK){this.clock-=ELEMENT_TICK;this.step();}
  }
  private wake(x:number,y:number,z:number):void {
    this.sim.wakeAround(x,y,z);
    for(const h of [y,y+1])if(this.world.inside(x,h,z))this.rising.set(this.world.idx(x,h,z),[x,h,z]);
  }
  private step():void {
    if(++this.ticks%RISE_TICKS===0){
      const cells=[...this.rising.values()];
      this.rising.clear();
      for(const [x,y,z] of cells.sort((a,b)=>b[1]-a[1]))this.world.riseLava(x,y,z);
    }
    this.sim.step();
  }
}

export function egoDryStand(world:EgoCaveWorld,at:readonly [number,number,number]):[number,number,number] {
  const molten=(x:number,y:number,z:number)=>[0,1].some(h=>world.elemAt(Math.floor(x),Math.floor(y+.1)+h,Math.floor(z))!==0);
  if(!molten(...at))return [...at];
  const z0=Math.max(3,Math.min(EGO_CAVE_LENGTH-4,Math.floor(at[2])));
  for(let d=0;d<EGO_CAVE_LENGTH;d++)for(const z of d?[z0-d,z0+d]:[z0]){
    if(z<3||z>EGO_CAVE_LENGTH-4)continue;
    for(const x of egoCaveLanes(world.seed,z)){
      const y=egoCaveColumn(world.seed,x,z).floor;
      if(world.solid(x,y-1,z)&&world.get(x,y,z)===AIR&&world.get(x,y+1,z)===AIR&&!molten(x+.5,y,z+.5))return [x+.5,y,z+.5];
    }
  }
  return [...at];
}
