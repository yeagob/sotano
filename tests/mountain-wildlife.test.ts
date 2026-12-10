import { describe, expect, it } from 'vitest';
import { AIR } from '../src/content/materials';
import { MOUNTAIN_WILDLIFE, type MountainSpecies } from '../src/content/enemies/mountain-wildlife';
import { RunRandom } from '../src/core/rng';
import { HEART, HALF_HEART } from '../src/entities/actors';
import type { Enemy } from '../src/enemies/types';
import { hurtKnock } from '../src/game/hurt-feedback';
import { MOUNTAIN_LIFE, MOUNTAIN_SLOT_COUNT, MountainWildlife, diveContact, gustSweep, mountainDrop, mountainLine,
  mountainWildlifeSlots, type MountainCue, type MountainWildlifeHost } from '../src/game/mountain-wildlife';
import { type Body, boxHits } from '../src/physics/voxel-collide';
import { parseRunSnapshot } from '../src/save/run-snapshot-parse';
import type { Vec3 } from '../src/sky/types';
import { BIOME } from '../src/world/biomes';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { sampleSnapshot } from './helpers/run-snapshot';

const body=(x:number,y:number,z:number,hw=.38,h=1.75): Body => ({x,y,z,hw,h,vx:0,vy:0,vz:0,onGround:true});
function rig(geometry: Partial<MountainWildlifeHost> = {}) {
  const tx=1477,tz=200,cx=128,x=tx-132+.5,z=tz-12+.5;
  const spawnedSlots = new Map<number, Enemy>();
  const actors: Enemy[]=[], cues: MountainCue[]=[], air:Vec3[]=[], damage:Vec3[]=[], ignored:Vec3[]=[];
  let gustTime=0; const dives:Vec3[]=[];
  let terrainReads=0;
  const host: MountainWildlifeHost = {
    solid: (_x,y,_z)=>{ terrainReads++; return y<0; }, ground:()=>0, legal:()=>true,
    spawn: (species:MountainSpecies,p:Vec3,ally:boolean,slot:number) => {
      const spec=MOUNTAIN_WILDLIFE[species];
      const e={id: actors.length+1, faction:ally?'self':'projection', alive:true, spec, def:spec.id, maxHp:spec.hp, hp:spec.hp,
        body:body(p.x,p.y,p.z,spec.size[0],spec.size[1]), frozen:0, hold:0, fear:0, fearRest:0, thaw:0, flash:0, pulse:0 } as Enemy;
      actors.push(e); spawnedSlots.set(slot,e); return e;
    },
    remove: e=>{ e.alive=false; }, tame: e=>{ e.faction='self'; }, pose:()=>{}, cue:(cue)=>{cues.push(cue);}, gustPolarity:()=>1, wind:(p)=>{air.push(p);},
    ram:(_e,d,edge)=>{ (edge?ignored:damage).push(d); return true; }, gust:(d,_edge,dt)=>{air.push(d);gustTime+=dt;}, dive:(_e,d)=>{dives.push(d);return true;},
    ...geometry,
  };
  return { system:new MountainWildlife(tx,tz,cx,host), host,actors,spawnedSlots,cues,air,damage,ignored,
    x,z,tx,tz,cx,dives, gustTime:()=>gustTime,reads:()=>terrainReads };
}
const dt=1/60;

describe('mountain territorial projections (#697)',()=>{
  it('only checks nearby homes and never streams an encounter into another realm or far away',()=>{
    const r=rig();
    for(let i=0;i<600;i++) r.system.update(dt,body(128,0,128),true,true);
    expect(r.actors).toHaveLength(0);
    expect(r.reads()).toBe(0);
    for(let i=0;i<600;i++) r.system.update(dt,body(r.x+5,0,r.z),false,true);
    expect(r.actors).toHaveLength(0);
    expect(r.reads()).toBe(0);
  });

  it('telegraphs then charges at about half a heart; one impact and no chain before recovery',()=>{
    const r=rig(), p=body(r.x+5,0,r.z);
    const step=(seconds:number)=>{for(let i=0;i<seconds/dt;i++)r.system.update(dt,p,true,true);};
    step(.65);
    expect(r.cues).toContain('goat-scrape');
    expect(r.cues).not.toContain('goat-charge');
    expect(r.damage).toHaveLength(0);
    step(1.0);
    expect(r.cues.indexOf('goat-charge')).toBeGreaterThan(r.cues.indexOf('goat-scrape'));
    expect(r.cues).toContain('goat-impact');
    expect(r.damage).toHaveLength(1);
    expect(r.damage[0].x).toBeCloseTo(1);
    step(2);
    expect(r.damage).toHaveLength(1);
    expect(HALF_HEART).toBe(HEART/2);
    const lift=hurtKnock(p,{x:p.x-1,z:p.z,launch:{vx:MOUNTAIN_LIFE.goatPush,vy:MOUNTAIN_LIFE.goatLift,vz:0}},0,0);
    expect(lift.vy).toBeGreaterThan(7);
    expect(lift.vx).toBeGreaterThan(30);
    expect(hurtKnock(p,{x:p.x-1,z:p.z,launch:lift},0,0,0)).toEqual({vx:0,vy:0,vz:0});
  });

  it('makes space instead of arming a charge inside the safe pocket',()=>{
    const r=rig(), p=body(r.x+6,0,r.z);
    r.system.update(dt,p,true,false); // stream the goat without aggro
    const goat=r.actors.find(e=>e.def==='mountain-goat')!;
    p.x=goat.body.x+1.6;p.z=goat.body.z;
    const start=goat.body.x;
    for(let i=0;i<30;i++)r.system.update(dt,p,true,true);
    expect(r.cues).not.toContain('goat-scrape');
    expect(goat.body.x).toBeLessThan(start-.3);
  });

  it('banks toward early movement but a late sidestep cannot steer the committed pass',()=>{
    const run=(offset:number)=>{
      const r=rig(), home=mountainWildlifeSlots(r.tx,r.tz,r.cx)[1];
      r.system.restore(Array.from({length:MOUNTAIN_SLOT_COUNT},(_,i)=>i).filter(i=>i!==home.id).map(i=>[i,'released']));
      const p=body(home.x+11,0,home.z);
      let last:Vec3|undefined;
      const trace:Array<{turn:number;locked:boolean}>=[];
      for(let i=0;i<1800;i++){
        r.system.update(dt,p,true,true);
        const live=[...(r.system as unknown as {live:Map<number,{stage:string;sight?:Vec3;aim:Vec3}>}).live.values()][0];
        if(live?.stage!=='dive'){if(last)break;continue;}
        if(!last)p.z+=offset;
        else {
          const a=live.aim;
          trace.push({turn:Math.acos(Math.min(1,Math.max(-1,a.x*last.x+a.y*last.y+a.z*last.z))),locked:!live.sight});
        }
        last={...live.aim};
      }
      return trace;
    };
    const trace=run(4);
    expect(trace.some(s=>!s.locked && s.turn>.001)).toBe(true);
    expect(Math.max(...trace.map(s=>s.turn))).toBeLessThanOrEqual(MOUNTAIN_LIFE.diveTurnRate*dt+.00001);
    expect(trace.filter(s=>s.locked).length).toBeGreaterThan(3);
    expect(trace.filter(s=>s.locked).every(s=>s.turn<.00001)).toBe(true);
  });

  it('follows a moving target during wind, lags instead of snapping, and climbs high before the next attack',()=>{
    for (const sign of [-1,1]) {
      const r=rig(), h=mountainWildlifeSlots(r.tx,r.tz,r.cx)[1], p=body(h.x+9,0,h.z);
      r.system.restore(Array.from({length:MOUNTAIN_SLOT_COUNT},(_,i)=>i).filter(i=>i!==h.id).map(i=>[i,'released']));
      let first:number|undefined, prev:number|undefined, peak=0, moved=0,top=0,altitude=0,started=false;
      const turn=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
      for(let i=0;i<1800;i++){
        r.system.update(dt,p,true,true);
        const m=[...(r.system as unknown as {live:Map<number,{stage:string; aim:Vec3;enemy:Enemy}>}).live.values()][0];
        if(!m)continue;
        if(m.stage==='gust'){
          const a=Math.atan2(m.aim.z,m.aim.x);
          if(first===undefined){first=a;altitude=m.enemy.body.y;started=true;}
          if(prev!==undefined)peak=Math.max(peak,Math.abs(turn(a,prev)));
          if(i%2===0)p.z+=.072*sign; // sustained strafe, not a teleported target
          moved=turn(a,first);prev=a;
        }else if(started && m.stage==='recover')top=Math.max(top,m.enemy.body.y-altitude);
        else if(started && m.stage==='diveTell')break;
      }
      expect(peak).toBeGreaterThan(.001);
      expect(peak).toBeLessThanOrEqual(MOUNTAIN_LIFE.gustTurnRate*dt+.00001);
      expect(sign*moved).toBeGreaterThan(.21);
      expect(Math.abs(moved)).toBeLessThanOrEqual(MOUNTAIN_LIFE.gustTurnLimit+.0001);
      expect(top).toBeGreaterThan(4);
      expect(r.cues).toContain('eagle-dive-tell');
    }
  });

  it('draws one direction per gust, telegraphs it through channel end and accelerates along its correct radial sign',()=>{
    for(const sign of [-1,1] as const)for(const bearing of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
      let draws=0; const visuals:number[]=[], dots:number[]=[];
      const r=rig({gustPolarity:()=>{draws++;return sign;},wind:(_p,_d,_reach,polarity)=>visuals.push(polarity)});
      const h=mountainWildlifeSlots(r.tx,r.tz,r.cx)[1];
      r.system.restore(Array.from({length:MOUNTAIN_SLOT_COUNT},(_,i)=>i).filter(i=>i!==h.id).map(i=>[i,'released']));
      const p=body(h.x+9*Math.cos(bearing),0,h.z+9*Math.sin(bearing));
      r.host.gust=d=>{
        const bird=r.spawnedSlots.get(h.id)!.body, dx=p.x-bird.x,dz=p.z-bird.z;
        dots.push((d.x*dx+d.z*dz)/Math.hypot(dx,dz));
      };
      let warningVisible=false;
      for(let f=0;f<500;f++){
        r.system.update(dt,p,true,true);
        if(visuals.length && !dots.length && !r.cues.includes('eagle-gust'))warningVisible=true;
        if(dots.length && r.cues.filter(v=>v==='eagle-gust').length>=5)break;
      }
      expect(draws).toBe(1);expect(warningVisible).toBe(true);
      expect(visuals.length).toBeGreaterThan(6);expect(visuals.every(v=>v===sign)).toBe(true);
      expect(dots.length).toBeGreaterThan(60);expect(dots.every(d=>sign*d>.999)).toBe(true);
    }
  });

  it('does not charge around a corner, or push through rock with a gust',()=>{
    const input=rig(), wall=Math.floor(input.x)+2;
    const solid=(x:number,y:number,_z:number)=>y<0 || (x===wall && y<12);
    const r=rig({solid});
    for(let i=0;i<230;i++)r.system.update(dt,body(r.x+5,0,r.z),true,true);
    expect(r.cues).not.toContain('goat-charge');
    expect(r.damage).toHaveLength(0);
    const a={x:input.x,y:3,z:input.z}, p={x:a.x+5,y:1,z:a.z}, dir={x:1,y:0,z:0};
    expect(mountainLine(solid,a,p)).toBe(false);
    expect(diveContact({x:a.x,y:1,z:a.z},{x:p.x+2,y:1,z:a.z},body(p.x,0,a.z))).toBe(true);
    expect(diveContact({x:a.x,y:1,z:a.z},{x:p.x+2,y:1,z:a.z},body(p.x,0,a.z+1.6))).toBe(false);
    expect(gustSweep({...p,y:3},a,dir,4.2,5.1,.68)).toBe(true);
    expect(gustSweep({x:p.x,y:3,z:p.z+6},a,dir,4.2,5.1,.68)).toBe(false);
    expect(mountainDrop((x,y,_z)=>x<wall&&y<0,body(wall-1.6,0,r.z),dir)).toBe(true);
  });

  it('blocks a folded downward diagonal clipping a rock even when both endpoint boxes are clear',()=>{
    const r=rig({solid:(x,y,z)=>x===0 && y===0 && z===0});
    const from={x:1.48,y:1.04,z:1.62}, into={x:1.63,y:.85,z:1.49}, clear={x:1.64,y:1.04,z:1.62};
    const enemy=r.host.spawn('golden-eagle',from,false,0);
    const span=MOUNTAIN_LIFE.diveWidth, h=enemy.body.h;
    const flight=r.system as unknown as { glide(state:{enemy:Enemy;home:Vec3},pos:Vec3,width:number):boolean };
    const state={enemy,home:from};
    expect(h).toBe(.8);
    for(const p of [from,into]) expect(boxHits(r.host.solid,p.x,p.y,p.z,span,h)).toBe(false);
    expect(flight.glide(state,into,span)).toBe(false);
    expect(enemy.body).toMatchObject(from);
    expect(flight.glide(state,clear,span)).toBe(true);
    expect(enemy.body).toMatchObject(clear);
  });

  it('uses gradual local materialisation and does not pop in against the player',()=>{
    const r=rig(), p=body(r.x+2,0,r.z);
    r.system.update(.05,p,true,true);
    expect(r.spawnedSlots.has(0)).toBe(false);
    for (const e of r.actors) expect(Math.hypot(e.body.x-p.x,e.body.z-p.z)).toBeGreaterThanOrEqual(MOUNTAIN_LIFE.minSpawn);
    p.x=r.x+6; r.system.update(.058,p,true,true);
    for(let i=0;i<42;i++)r.system.update(dt,p,true,true);
    const goat=r.spawnedSlots.get(0);
    expect(goat).toBeDefined();
    expect(goat!.body.x).toBeLessThan(p.x-.8);
  });

  it('joins the goat torso, belly and saddle without a shared exposed side plane',()=>{
    const art=MOUNTAIN_WILDLIFE['mountain-goat'].model;
    const t=art.find(p=>p.name==='goat-torso')!, b=art.find(p=>p.name==='goat-belly')!, s=art.find(p=>p.name==='goat-saddle')!;
    expect(t.size[0]-b.size[0]).toBeGreaterThan(.01);
    expect(t.size[0]-s.size[0]).toBeGreaterThan(.03);
    expect(b.pos[1]+b.size[1]/2).toBeGreaterThan(t.pos[1]-t.size[1]/2);
    expect(s.pos[1]-s.size[1]/2).toBeLessThan(t.pos[1]+t.size[1]/2);
  });

  for(const dodge of [false,true]) it('approaches, streams for 2.5 sec, then locks a flying dive: dodge '+dodge,()=>{
    const r=rig(), h=mountainWildlifeSlots(r.tx,r.tz,r.cx)[1];
    r.host.legal=(x,z)=>Math.hypot(x-h.x,z-h.z)<31;
    r.system.restore(Array.from({length:MOUNTAIN_SLOT_COUNT},(_,i)=>i).filter(i=>i!==h.id).map(i=>[i,'released']));
    const p=body(h.x+11,0,h.z);
    let dodgeDone=false, doveY=100, remounted=false, yAtDive=0, window=0, windStart=Infinity, windStop=Infinity;
    for(let i=0;i<1600;i++){
      const e=r.actors.find(x=>x.spec.id==='golden-eagle');
      r.system.update(dt,p,true,true);
      if (r.cues.includes('eagle-gust') && windStart===Infinity) windStart=i*dt;
      if (r.cues.includes('eagle-dive') && e) {
        if(!dodgeDone){
          dodgeDone=true;yAtDive=e.body.y;window=i;windStop=window*dt;
          if(dodge)p.z+=6.5;
        }
        doveY=Math.min(doveY,e.body.y);
        if(i>window+72 && e.body.y>doveY+1.15) {remounted=true;break;}
      }
    }
    expect(r.cues.indexOf('eagle-gust')).toBeGreaterThan(r.cues.indexOf('eagle-windup'));
    expect(r.cues.filter(c=>c==='eagle-gust')).toHaveLength(5);
    expect(r.gustTime()).toBeGreaterThan(1.7);
    expect(r.gustTime()).toBeLessThanOrEqual(MOUNTAIN_LIFE.eagleHold+dt);
    expect(windStop-windStart).toBeGreaterThan(3);
    expect(r.cues.indexOf('eagle-dive')).toBeGreaterThan(r.cues.indexOf('eagle-dive-tell'));
    expect(r.dives).toHaveLength(dodge?0:1);
    expect(yAtDive-doveY).toBeGreaterThan(1.25);
    expect(remounted).toBe(true);
    expect(MOUNTAIN_LIFE.divePush).toBe(7.25);
  });

  it('remembers a converted returnee and a released home without saved actor IDs or positions',()=>{
    const r=rig(), p=body(r.x+5,0,r.z);
    r.system.update(.05,p,true,true);
    expect(r.actors[0].spec.id).toBe('mountain-goat');
    r.actors[0].faction='self';
    expect(r.system.snapshot()).toContainEqual([0,'ally']);
    const copy=rig();
    copy.system.restore(r.system.snapshot());
    copy.system.update(.05,p,true,true);
    expect(copy.actors[0].faction).toBe('self');
    for(let i=0;i<160;i++)copy.system.update(dt,p,true,true);
    expect(copy.damage).toHaveLength(0);
    copy.actors[0].alive=false; // generic world cleanup parks an ally without harming it
    expect(copy.system.snapshot()).toContainEqual([0,'ally']);
    copy.actors[0].faction='projection';
    expect(copy.system.snapshot()).not.toContainEqual([0,'released']);
    copy.actors[0].hp=0;
    const removed=copy.system.snapshot();
    expect(removed).toContainEqual([0,'released']);
    const restored=rig(); restored.system.restore(removed); restored.system.update(.05,p,true,true);
    expect(restored.spawnedSlots.has(0)).toBe(false);
    const old=sampleSnapshot();
    expect(parseRunSnapshot(old)).toEqual(old);
    expect(parseRunSnapshot({...old,extra:{...old.extra,mountainWildlife:removed}})?.extra.mountainWildlife).toEqual(removed);
    for(const rows of [[[MOUNTAIN_SLOT_COUNT,'ally']],[[0,'wrong']],[[0,'ally'],[0,'released']]]) {
      expect(parseRunSnapshot({...old,extra:{...old.extra,mountainWildlife:rows}})).toBeNull();
    }
  });

  it('befriends present and future wildlife with Faith and preserves released slots on reload',()=>{
    const r=rig(), p=body(r.x+5,0,r.z);
    r.system.update(.05,p,true,true);
    expect(r.actors[0].faction).toBe('projection');
    r.system.setFaith(true);
    expect(r.actors[0].faction).toBe('self');
    expect(r.system.snapshot()).toHaveLength(MOUNTAIN_SLOT_COUNT);
    const copy=rig(); copy.system.restore(r.system.snapshot());
    copy.system.setFaith(true); copy.system.update(.05,p,true,true);
    expect(copy.actors[0].faction).toBe('self');
    expect(copy.damage).toHaveLength(0);
    const released=rig(); released.system.restore([[0,'released']]); released.system.setFaith(true);
    expect(released.system.snapshot()).toContainEqual([0,'released']);
  });

  it('finds supported mirrored territories from foot to summit outside paths across twelve real worlds, never moves a voxel',()=>{
    for (const version of [50,51,52,53,54]) for (const seed of [0,7,42,0xbeef,0xf00d,0xffffffff]) {
      const run=new RunRandom(seed,version), cx=WORLD_SIZE.sx>>1,cz=WORLD_SIZE.sz>>1;
      const t=new Mountains(run.fork('mountains'),cx,cz,SURFACE_Y,WORLD_SIZE,outerLandmarkFactoryForRun(run),version);
      const {x,z}=t.biomes.temple, plan=t.biomes.outerLandmarks?.mountain?.structure;
      const slots=mountainWildlifeSlots(x,z,cx), base=t.editVersion, spawnAt:Vec3[]=[];
      const h=rig({
        solid: (xx,yy,zz)=>t.block(xx,yy,zz)!==AIR,
        ground:(xx,zz)=>SURFACE_Y+t.height(xx,zz)+1,
        legal:(xx,zz)=>{
          const a=Math.floor(xx),b=Math.floor(zz);
          return t.biomeAt(a,b)===BIOME.mountains
            && (!plan||a<plan.x0-3||a>plan.x1+3||b<plan.z0-3||b>plan.z1+3);
        },
      }).host;
      const spawn=h.spawn;
      h.spawn=(kind,at,ally,slot)=>{ spawnAt.push(at); return spawn(kind,at,ally,slot); };
      expect(new Set(slots.map(s=>s.id)).size).toBe(MOUNTAIN_SLOT_COUNT);
      const elevations=[];
      for(const s of slots) {
        const trial=new MountainWildlife(x,z,cx,h), y=h.ground(Math.floor(s.x),Math.floor(s.z));
        spawnAt.length=0;
        trial.restore(slots.filter(o=>o.id!==s.id).map(o=>[o.id,'released']));
        trial.update(.05,body(s.x-8.5,y,s.z+.53),true,false);
        const first=spawnAt[0];
        expect(first,JSON.stringify({seed,version,s,plan})).toBeDefined();
        expect(Math.hypot(first!.x-s.x,first!.z-s.z)).toBeLessThan(4);
        expect(boxHits(h.solid,first!.x,first!.y,first!.z,.43,.75)).toBe(false);
        elevations.push(first!.y);
        expect(spawnAt.length).toBeLessThanOrEqual(MOUNTAIN_LIFE.maxActive);
        trial.clear();
      }
      expect(Math.max(...elevations)-Math.min(...elevations)).toBeGreaterThan(35);
      expect(t.editVersion).toBe(base);
    }
  });
});
