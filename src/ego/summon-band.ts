import { EGO_ARENA, EGO_CAVE_LENGTH } from '../world/ego-cave';

export const EGO_SUMMON_CAP = 20;
export const EGO_SUMMON_CADENCE = .14;
export const EGO_SUMMON_REFILL = 10;
export const EGO_SUMMON_TAG = 'ego-summon';
const FOOT = EGO_ARENA.floorY;
const MIN_CLEARANCE = 2.7;
const angles = [
  [-.52, .52],
  [-1.4, 1.4],
  [-2.46, 2.46],
  [-.30, 2.88],
  [.30, -2.88],
] as const;
const fallback = [0,.25,-.25,.5,-.5,.9,-.9,1.35,-1.35,1.8,-1.8,Math.PI];
type Point = { x:number; z:number };
type Floor = { solid(x:number,y:number,z:number):boolean; unsafe(x:number,z:number):boolean };
export type EgoSummonPoint = Point & { y:number };

/** Two real spawn lanes at a time; the first pair is in frame when facing into the arena.
 * The next bands make a full circle, falling inward near a wall instead of failing a whole wave. */
export function egoSummonBand(world:Floor, player:Point, forward:Point, pulse:number,
  occupied:readonly Point[], count:number):EgoSummonPoint[] {
  const aimed = Math.hypot(forward.x,forward.z)>.1 ? Math.atan2(forward.x,forward.z) : 0;
  const phase = angles[Math.floor(pulse)%angles.length] ?? angles[0];
  const seats:EgoSummonPoint[]=[];
  for(const angle of phase.slice(0,Math.max(0,Math.min(2,Math.floor(count))))){
    let chosen:EgoSummonPoint|undefined;
    for(const delta of fallback){
      const theta=aimed+angle+delta;
      for(const radius of [8.6,7.2,10.2,5.9,11.8]){
        const x=Math.floor(player.x+Math.sin(theta)*radius),z=Math.floor(player.z+Math.cos(theta)*radius);
        if(Math.abs(x)>EGO_ARENA.halfWidth-1 || z<EGO_ARENA.startZ+2 || z>=EGO_CAVE_LENGTH-2)continue;
        if(!world.solid(x,FOOT-1,z)||world.solid(x,FOOT,z)||world.solid(x,FOOT+1,z)||world.unsafe(x,z))continue;
        const p={x:x+.5,y:FOOT,z:z+.5};
        if(Math.hypot(p.x-player.x,p.z-player.z)<5.35)continue;
        if(occupied.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<MIN_CLEARANCE)||seats.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<MIN_CLEARANCE))continue;
        chosen=p;break;
      }
      if(chosen)break;
    }
    if(chosen)seats.push(chosen);
  }
  return seats;
}
