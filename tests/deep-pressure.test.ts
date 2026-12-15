import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ENEMY_BY_ID, ENEMY_BUDGET } from '../src/content/enemies';
import { Rng } from '../src/core/rng';
import { Hazards, type Strike } from '../src/enemies/attacks';
import type { Actor } from '../src/entities/actors';
import type { Enemy, EnemyCtx } from '../src/enemies/types';

describe('deep projection pressure', () => {
  it('draws the stockpiler and the climber in real seeded normal-room rosters, not just the catalogue', () => {
    const rows = [];
    for (let floor = 1; floor <= 9; floor++) {
      const sets = Array.from({length: 256}, (_, seed) => ENEMY_BUDGET.pick(new Rng(seed), floor));
      const backlog = sets.filter(row => row.includes('backlog')).length;
      const shortcut = sets.filter(row => row.includes('shortcut')).length;
      expect(backlog > 0).toBe(floor >= 5);
      expect(shortcut > 0).toBe(floor === 7 || floor === 8);
      rows.push({floor,backlog,shortcut});
    }
    console.info('Normal rooms per 256 seeds:', JSON.stringify(rows));
  });
  it('warns, throws twice with a bounded lead, then resets; cannot fire at a missing target', () => {
    const shots:number[] = [];
    const e={clock:0,timer:2,state:'move',body:{x:0,y:0,z:0}} as Enemy;
    const ctx={dt:1/60,target:()=>({x:4,y:0,z:0,vx:50,vz:0}),dist:()=>4,toward:()=>[1,0],
      shootAt:(_e:Enemy,x:number)=>shots.push(x)} as unknown as EnemyCtx;
    const step = (frames:number) => {for(let i=0;i<frames;i++) ENEMY_BY_ID.get('backlog')!.behaviour.update(e,ctx);};
    step(175); expect(e.pulse).toBeGreaterThan(.7); expect(shots).toEqual([]);
    step(8); expect(shots).toEqual([4]);
    step(33); expect(shots).toEqual([4,5.4]);
    ctx.target=()=>null; step(360); expect(shots.length).toBe(2);
  });
  it('Paralysis warns, holds once per cast without slowing, and misses targets which escape the inner field', () => {
    const who=(id:number,x:number)=>({id,room:7,faction:'self',alive:true,spawning:0,body:{x,y:0,z:0,hw:.3,h:1.75}} as Actor);
    const caught=who(1,3.4), escaped=who(2,3.4);
    const marks: [number,string,number][]=[];
    const h=new Hazards(new THREE.Scene(),{actors:()=>[caught,escaped],hurt:()=>{},push:()=>{},particles:()=>{},live:()=>{},
      affect:(a,e,t)=>{marks.push([a.id,e,t]);}});
    const ctx={dt:1/60,target:()=>caught,dist:()=>3.4,strike:(_e:Enemy,s:Strike)=>h.add(22,'projection','paralysis',s,7)} as unknown as EnemyCtx;
    const e={id:22,body:{x:0,y:0,z:0},clock:8,timer:0} as Enemy;
    ENEMY_BY_ID.get('paralysis')!.behaviour.update(e,ctx);
    h.update(.58,7);expect(marks).toEqual([]);escaped.body.x=5;
    for(let i=0;i<180;i++)h.update(1/60,7);
    expect(marks).toEqual([[1,'hold',.9]]);h.dispose();
  });
  it('the climber telegraphs then reaches a grounded pursuer at 5 blocks, but not a jumper, ally or adjacent room', () => {
    const who=(id:number,y=0,room=12,faction='self')=>({id,room,faction,alive:true,spawning:0,body:{x:5,y,z:0,hw:.3,h:1.75}} as Actor);
    const actors=[who(1),who(2,1.1),who(3,0,13),who(4,0,12,'projection')];
    const hit:number[]=[];
    const hazards=new Hazards(new THREE.Scene(),{actors:()=>actors,hurt:a=>{hit.push(a.id);},affect:()=>{},push:()=>{},particles:()=>{},live:()=>{}});
    const e={clock:4,timer:1,speed:1,state:'move',faction:'projection',body:{x:0,y:0,z:0,onGround:true},id:12} as Enemy;
    const t={x:5,y:0,z:0}; const ctx={dt:1/60,near:()=>t,target:()=>t,dist:()=>5,strike:(_e:Enemy,s:Strike)=>hazards.add(12,'projection','shortcut',s,12)} as unknown as EnemyCtx;
    ENEMY_BY_ID.get('shortcut')!.behaviour.update(e,ctx);
    hazards.update(.73,12);expect(hit).toEqual([]);
    for(let i=0;i<70;i++)hazards.update(1/60,12);
    expect(hit).toEqual([1]);hazards.dispose();
  });
});
