import {describe,expect,it} from 'vitest';
import {BASE_STATS} from '../src/core/stats';
import {launchEgoCharge} from '../src/ego/separation-encounter';
import {Player} from '../src/entities/player';
import type {Input} from '../src/input/input';

const neutral={move:{x:0,y:0},lookDX:0,lookDY:0,sensitivity:1,held:()=>false,hit:()=>false} as unknown as Input;
const hooks={jump:(v:number)=>v,land:()=>{},bump:()=>0};

describe('Ego impact uses native player collision and inertia',()=>{
  it.each([30,60,120])('throws an unbuffed player about twenty blocks at %d Hz on open ground',hz=>{
    const p=new Player();p.spawnAt(0,1,1006);p.body.onGround=true;
    launchEgoCharge(p,{x:0,z:-1});
    let apex=p.body.y;
    for(let i=0;i<2*hz;i++){
      p.update(1/hz,neutral,BASE_STATS,(_x,y,_z)=>y<1,hooks);
      apex=Math.max(apex,p.body.y);
    }
    const distance=1006-p.body.z;
    expect(distance).toBeGreaterThanOrEqual(18);
    expect(distance).toBeLessThanOrEqual(22);
    expect(apex).toBeGreaterThan(1.7);
    expect(p.body.onGround).toBe(true);
  });
  it('does not throw through a solid wall',()=>{
    const p=new Player();p.spawnAt(0,1,1006);p.body.onGround=true;
    launchEgoCharge(p,{x:0,z:-1});
    for(let i=0;i<120;i++)p.update(1/60,neutral,BASE_STATS,(_x,y,z)=>y<1||z===997,hooks);
    expect(p.body.z).toBeGreaterThanOrEqual(998);
    expect(p.body.z).toBeLessThan(999);
  });
});
