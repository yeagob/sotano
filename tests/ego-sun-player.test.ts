import { expect, it } from 'vitest';
import { Player } from '../src/entities/player';
import { BASE_STATS } from '../src/core/stats';
import type { Input } from '../src/input/input';
import { egoLaunchVelocity, Threshold } from '../src/sky/totality/threshold';
import type { SkyHost, TotalityPlan } from '../src/sky/types';

it('reaches the real Sun threshold with a forward base-kit takeoff before the fall reset',()=>{
  const player=new Player();
  const last={id:1,kind:'ground',x:169,y:964,z:118,w:3,d:3,tag:0} as const;
  const sun={x:169.5,y:964,z:154,r:30};
  const plan={platforms:[last],sun} as unknown as TotalityPlan;
  let entered=false;
  const threshold=new Threshold({player:()=>player,enterUnity:()=>{entered=true;},cue:()=>{}} as unknown as SkyHost,plan);
  threshold.useEgoLeap();
  player.spawnAt(169.5,964,118.5);player.body.onGround=true;player.yaw=Math.PI;
  const solid=(x:number,y:number,z:number)=>Math.floor(x)>=168&&Math.floor(x)<171&&Math.floor(z)>=117&&Math.floor(z)<120&&Math.floor(y)>=962&&Math.floor(y)<964;
  let jumped=false;
  for(let i=0;i<180&&!entered;i++){
    const jump=!jumped&&player.body.onGround&&player.body.z>=119.56;
    if(jump)jumped=true;
    const input={move:{x:0,y:1},lookDX:0,lookDY:0,sensitivity:1,held:()=>false,hit:(key:string)=>jump&&key==='jump'} as unknown as Input;
    player.update(1/60,input,BASE_STATS,solid,{
      jump:(v,air)=>air===0?egoLaunchVelocity(player.body,player.forward,sun,v):v, land:()=>{}, bump:()=>0,
    });
    threshold.update(1/60);
    if(player.body.y<960)break;
  }
  expect(jumped).toBe(true);
  expect(entered).toBe(true);
  expect(egoLaunchVelocity({x:169.5,z:118.5,vx:0,vz:-4.6,onGround:true},{x:0,z:-1},sun,8.4)).toBe(8.4);
  expect(egoLaunchVelocity({x:169.5,z:118.5,vx:0,vz:4.6,onGround:false},{x:0,z:1},sun,8.4)).toBe(8.4);
});
