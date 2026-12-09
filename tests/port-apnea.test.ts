import { describe, expect, it } from 'vitest';
import { Player } from '../src/entities/player';
import { reachesItem } from '../src/entities/pickups';
import { EL_WATER, ELEMENTS, elemKind } from '../src/content/elements';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { BASE_STATS } from '../src/core/stats';
import type { Input } from '../src/input/input';
import { raycastVoxels } from '../src/physics/raycast';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { PORT_DIVE } from '../src/world/port-apnea';
import { VoxelWorld } from '../src/world/world';

const y0=SURFACE_Y;
function fixture(seed:number, version:number) {
  const r=new RunRandom(seed,version);
  const t=new Mountains(r.fork('mountains'),WORLD_SIZE.sx>>1,WORLD_SIZE.sz>>1,y0,WORLD_SIZE,outerLandmarkFactoryForRun(r));
  const w=new VoxelWorld(16,WORLD_SIZE.sy,16);w.terrain=t;
  return {w,t};
}

describe('the Wave Gate and Freediving cave',()=>{
  it('does not retrofit the marker, cave or reward into legacy maps',()=>{
    for(const version of [50,51]) {
      const {t,w}=fixture(42,version), port=t.biomes.village;
      expect(t.biomes.outerLandmarks?.port?.reward).toBeUndefined();
      expect(w.get(port.x+PORT_DIVE.u,y0+9,port.z+PORT_DIVE.w)).toBe(AIR);
    }
  });

  for(const seed of [0,42,0xbeef,0x7fffffff]) it('makes a single-breath dive and climb without extraordinary movement: '+seed,()=>{
    const {w,t}=fixture(seed,52), port=t.biomes.village, a=t.biomes.outerLandmarks!.port!.reward!;
    expect(a.id).toBe('port:freediving');
    expect(w.get(a.x,y0+9,a.z)).toBe(MAT.palestone);
    expect(w.get(a.x,y0+2,a.z)).toBe(AIR);
    expect(w.get(a.x,y0+a.d-1,a.z)).toBe(MAT.flagstone);
    expect(w.get(a.x,y0-3,a.z)).toBe(MAT.wetbrick);
    for(let d=-7;d<=-4;d++) expect(elemKind(w.elemAt(a.x,y0+d,a.z))).toBe(EL_WATER);

    const pickup={x:a.x+.5,y:y0+a.d+.25,z:a.z+.5};
    const p=new Player(), move={x:0,y:0};
    const dt=1/120, solid=(x:number,y:number,z:number)=>w.solid(x,y,z);
    let breatheUp=false, breath=8, lowest=8, wet=0, deepest=Infinity;
    const input={hit:()=>false,held:(s:string)=>s==='jump'&&breatheUp,move,lookDX:0,lookDY:0,sensitivity:1} as unknown as Input;
    const speed=(v:number)=>Math.max(-1,Math.min(1,v*3));
    const set=(x:number,z:number)=>{move.x=speed(x-p.body.x);move.y=-speed(z-p.body.z);};
    const water=ELEMENTS[EL_WATER]!;
    const medium=(y:number)=>elemKind(w.elemAt(Math.floor(p.body.x),Math.floor(y),Math.floor(p.body.z)))===EL_WATER ? water : null;
    const tick=(maxBreath:number)=>{
      p.update(dt,input,BASE_STATS,solid,{jump:v=>v,land:()=>{},bump:()=>0},{
        feet:medium(p.body.y+.1),head:medium(p.body.y+p.eyeHeight),
      });
      if(medium(p.body.y+p.eyeHeight)) {wet+=dt;breath-=dt;lowest=Math.min(breath,lowest);deepest=Math.min(p.body.y,deepest);}
      else breath=Math.min(maxBreath,breath+6*dt);
    };
    p.spawnAt(a.x-1.6,y0+3,a.z+.5);
    // Walk off the normal deck through the open plunge well. Move forward
    // above the rock roof, descend around the pale arch, then turn back.
    const mouth=port.z+PORT_DIVE.mouth+1.45;
    for(let k=0;k<200 && (!medium(p.body.y+p.eyeHeight)||Math.abs(p.body.x-pickup.x)>.16);k++){set(pickup.x,pickup.z);tick(8);}
    expect(medium(p.body.y+p.eyeHeight)).toBe(water);
    for(let k=0;k<650 && (p.body.z<mouth-.16||p.body.y>y0-4.9);k++){set(pickup.x,mouth);tick(8);}
    expect(p.body.z,JSON.stringify({breath,body:p.body,wet})).toBeGreaterThan(mouth-.2);
    expect(p.body.y).toBeLessThan(y0-4.85);
    for(let k=0;k<650 && !reachesItem(pickup,p.body.x,p.body.y,p.body.z);k++){set(pickup.x,pickup.z);tick(8);}
    expect(reachesItem(pickup,p.body.x,p.body.y,p.body.z),JSON.stringify({breath,body:p.body,wet})).toBe(true);
    const eye=p.eye;
    expect(raycastVoxels(solid,eye.x,eye.y,eye.z,pickup.x-eye.x,pickup.y-eye.y,pickup.z-eye.z,Math.hypot(pickup.x-eye.x,pickup.y-eye.y,pickup.z-eye.z))).toBeNull();
    expect(breath,JSON.stringify({seed,breath,wet,deepest})).toBeGreaterThan(.5);
    expect(breath,JSON.stringify({seed,breath,wet,deepest})).toBeLessThan(1.5);
    // Game applies the qualifying refill on pickup (runtime tested separately);
    // the same real collision/medium carry you back to open air without damage.
    breath=32;
    for(let k=0;k<650 && p.body.z<mouth-.16;k++){set(pickup.x,mouth);tick(32);}
    breatheUp=true;
    for(let k=0;k<800 && !!medium(p.body.y+p.eyeHeight);k++){set(pickup.x,mouth);tick(32);}
    expect(medium(p.body.y+p.eyeHeight)).toBeNull();
    expect(breath).toBeGreaterThan(24);
    expect(lowest).toBeGreaterThan(.5);
    expect(p.flying||p.crouching).toBe(false);
  });
});
