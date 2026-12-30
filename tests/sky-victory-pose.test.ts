import { describe, expect, it } from 'vitest';
import { RunRandom } from '../src/core/rng';
import { CloudSanctuaries, CLOUD_ORDER } from '../src/sky/floors/cloud-sanctuaries';
import { SkyWorld } from '../src/sky/world/sky-world';
import { clearVictoryPose, frontalVictoryPose, settledVictoryPose } from '../src/sky/creatures/victory-pose';
import type { FloorIndex } from '../src/sky/types';

const shape={radius:2.6,bottom:-.2,top:4.2};
describe('victory presentation is placed in real voxel clearance',()=>{
  it('does not trust the small collision body when the model extends across a wall',()=>{
    const solid=(x:number,y:number,z:number)=>x===2&&y===2&&z===0;
    expect(clearVictoryPose(solid,{x:.5,y:1,z:.5},shape)).toBe(false);
    expect(clearVictoryPose(solid,{x:10,y:1,z:.5},shape)).toBe(true);
  });
  it('turns the camera to another candidate rather than presenting through a wall',()=>{
    const solid=(x:number,y:number,z:number)=>x===3&&z>=-15&&z<=15&&y<=9;
    const eye={x:.5,y:2,z:.5};
    const at=frontalVictoryPose(solid,eye,{x:1,y:0,z:0},shape);
    expect(at).not.toBeNull();
    expect(at!.x).toBeLessThan(3);
    expect(clearVictoryPose(solid,at!,shape)).toBe(true);
  });
  it('returns null safely if there is no clear view',()=>{
    expect(frontalVictoryPose(()=>true,{x:0,y:2,z:0},{x:1,y:0,z:0},shape)).toBeNull();
  });
  for (const seed of [11,29]) {
    it('settles every guardian on actual generated island clearance, seed '+seed,()=>{
      const rng=new RunRandom(seed),frontier=new CloudSanctuaries((...p)=>rng.fork(...p),CLOUD_ORDER);
      for(let floor=1;floor<=5;floor++){
        const plan=frontier.plans.floors[floor-1]!;
        const world=new SkyWorld(frontier.layout());
        const solid=(x:number,y:number,z:number)=>world.solid(x,y,z);
        const at=settledVictoryPose(solid,plan,shape,0);
        expect(at,plan.animal).not.toBeNull();
        expect(clearVictoryPose(solid,at!,shape),plan.animal).toBe(true);
        frontier.revealAfter(floor as FloorIndex);
      }
    });
  }
});
