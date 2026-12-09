import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { SolidBreath } from '../src/physics/solid-breath';
import { SandFall } from '../src/world/sand-fall';
import { VoxelWorld } from '../src/world/world';

const frame=1/120;
describe('v52 gravity and solid air',()=>{
  it('lets sand move once per 20 Hz tick, keeps grain count and settles through a body without turning to loot',()=>{
    const w=new VoxelWorld(16,16,16), fall=new SandFall(), rest:number[]=[], bite:number[]=[];
    const opts={dt:frame,excavated:(_x:number,_y:number,_z:number,m:number)=>bite.push(m),settled:(_x:number,y:number)=>rest.push(y)};
    w.onChange=(x,y,z)=>fall.changed(w,x,y,z,true);
    w.set(5,2,5,MAT.stone); w.set(7,3,5,MAT.dirt); w.set(5,6,5,MAT.sand);
    w.set(5,7,5,MAT.sand);w.set(6,7,5,MAT.dirt);
    fall.remove(7,3,5);
    const step=()=>fall.step(w,48,(x,y,_z)=>x===5&&y>=3&&y<=4,true,opts);
    for(let i=0;i<5;i++)step();
    expect(w.get(5,6,5)).toBe(MAT.sand); // first fall also waits for the support tick
    step(); expect(w.get(5,5,5)).toBe(MAT.sand);
    for(let i=0;i<5;i++)step(); // no movement between support ticks
    expect(w.get(5,5,5)).toBe(MAT.sand);
    expect(w.get(5,4,5)).toBe(AIR);
    for(let i=0;i<65 && fall.pending;i++)step();
    expect(bite).toEqual([MAT.dirt]);
    expect(rest).toEqual([3,4]);
    expect(w.get(5,3,5)).toBe(MAT.sand);expect(w.get(5,4,5)).toBe(MAT.sand);
    expect(w.get(5,5,5)).toBe(AIR);expect(w.get(5,6,5)).toBe(AIR);expect(w.get(5,7,5)).toBe(AIR);
    expect(w.get(6,7,5)).toBe(MAT.dirt);
  });

  it('does not drop the same grain twice if its destination had a stale queue slot',()=>{
    const w=new VoxelWorld(16,16,16), f=new SandFall();
    w.onChange=(x,y,z)=>f.changed(w,x,y,z,true);
    w.set(5,2,5,MAT.stone);w.set(5,6,5,MAT.sand);
    w.set(5,5,5,MAT.sand);w.set(5,5,5,AIR); // empty slot remains queued behind y=6
    f.step(w,48,undefined,true,{dt:.05,excavated:()=>{},settled:()=>{}});
    expect(w.get(5,5,5)).toBe(MAT.sand);expect(w.get(5,4,5)).toBe(AIR);
    f.step(w,48,undefined,true,{dt:.05,excavated:()=>{},settled:()=>{}});
    expect(w.get(5,4,5)).toBe(MAT.sand);
  });

  it('keeps 20 support beats per second at 30 FPS without a catch-up burst',()=>{
    const w=new VoxelWorld(16,64,16), f=new SandFall();
    w.onChange=(x,y,z)=>f.changed(w,x,y,z,true);
    w.set(5,50,5,MAT.sand);
    let beats=0;
    for(let i=0;i<30;i++) {
      const n=f.step(w,48,undefined,true,{dt:1/30,excavated:()=>{},settled:()=>{}});
      expect(n).toBeLessThanOrEqual(1);beats+=n;
    }
    expect(beats).toBe(20);expect(w.get(5,30,5)).toBe(MAT.sand);
    expect(f.step(w,48,undefined,true,{dt:.25,excavated:()=>{},settled:()=>{}})).toBe(1);
    expect(w.get(5,29,5)).toBe(MAT.sand);
  });

  it('legacy sand still waits for the body, lacks timed VFX and cannot chew solid masonry',()=>{
    const w=new VoxelWorld(16,16,16), fall=new SandFall();
    w.onChange=(x,y,z)=>fall.changed(w,x,y,z);
    w.set(3,2,3,MAT.stone); w.set(3,3,3,MAT.dirt); w.set(3,4,3,MAT.sand);
    w.set(3,3,3,AIR); fall.remove(3,2,3);
    for(let i=0;i<100;i++)fall.step(w,48,(_x,y,_z)=>y===3,false);
    expect(w.get(3,2,3)).toBe(MAT.stone);expect(w.get(3,4,3)).toBe(MAT.sand);
    fall.step(w,48,undefined,false);
    expect(w.get(3,3,3)).toBe(MAT.sand);
  });

  it('leaves legacy floating placements alone but wakes a modern in-flight sand from the journal',()=>{
    const w=new VoxelWorld(16,16,16);
    const f=new SandFall();
    w.set(3,2,3,MAT.stone); w.set(3,8,3,MAT.sand);
    const entries=[{chunk:[0,0,0] as [number,number,number],li:3+16*(8+16*3),m:MAT.sand,kind:3}];
    f.wakeRestored(entries);
    f.step(w,48,undefined,false);
    expect(w.get(3,8,3)).toBe(MAT.sand);expect(f.pending).toBe(0);
    f.wakeRestored(entries);
    for(let i=0;i<120&&f.pending;i++)f.step(w,48,undefined,true,{dt:frame,excavated:()=>{},settled:()=>{}});
    expect(w.get(3,3,3)).toBe(MAT.sand);expect(w.get(3,8,3)).toBe(AIR);
  });

  it('delays the first damage, ticks repeatedly, and clears partial exposure the moment air returns',()=>{
    const timer=new SolidBreath(), events:number[]=[];
    for(let i=1;i<=360;i++)if(timer.step(frame,true,1))events.push(i);
    expect(events).toEqual([120,240,360]);
    expect(timer.step(.9,true,1)).toBe(false);
    expect(timer.step(0,false,1)).toBe(false);
    expect(timer.step(.2,true,1)).toBe(false);
    expect(timer.step(.8,true,1)).toBe(true);
    for(let i=0;i<480;i++)expect(timer.step(frame,false,1)).toBe(false);
  });
});
