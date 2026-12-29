import type { SkyFloorPlan, Vec3 } from '../types';
import { lineClear } from './front';

export interface VictoryEnvelope { radius: number; bottom: number; top: number }
type Solid = (x: number, y: number, z: number) => boolean;
const GAP = 0.12;

export function clearVictoryPose(solid: Solid, at: Vec3, shape: VictoryEnvelope): boolean {
  const r = shape.radius + GAP;
  for (let x = Math.floor(at.x-r); x <= Math.floor(at.x+r); x++)
    for (let z = Math.floor(at.z-r); z <= Math.floor(at.z+r); z++)
      for (let y = Math.floor(at.y+shape.bottom); y <= Math.floor(at.y+shape.top+GAP); y++)
        if (solid(x,y,z)) return false;
  return true;
}

export function frontalVictoryPose(solid: Solid, eye: Vec3, aim: Vec3, shape: VictoryEnvelope): Vec3 | null {
  const yaw = Math.atan2(aim.z, aim.x);
  const mid = (shape.bottom + shape.top) / 2;
  const start = Math.max(5, shape.radius * 2.1, (shape.top-shape.bottom)*1.7);
  for (const turn of [0,.45,-.45,.9,-.9,1.5,-1.5,2.2,-2.2,Math.PI]) {
    const a = yaw+turn;
    for (const d of [start,start+2,start+5,start+8]) {
      for (const rise of [0,1.5,-1.5,3,5,-3]) {
        const at = { x:eye.x+Math.cos(a)*d, y:eye.y-mid+rise, z:eye.z+Math.sin(a)*d };
        if (!clearVictoryPose(solid,at,shape)) continue;
        const to = {x:at.x,y:at.y+mid,z:at.z};
        const horizontal=shape.radius*.65, vertical=(shape.top-shape.bottom)*.35;
        const samples=[to,
          {x:to.x-Math.sin(a)*horizontal,y:to.y,z:to.z+Math.cos(a)*horizontal},
          {x:to.x+Math.sin(a)*horizontal,y:to.y,z:to.z-Math.cos(a)*horizontal},
          {...to,y:to.y+vertical},{...to,y:to.y-vertical},
        ];
        if (samples.some(p=>!lineClear({solid} as Parameters<typeof lineClear>[0],eye,p,0))) continue;
        return at;
      }
    }
  }
  return null;
}

export function settledVictoryPose(solid: Solid, plan: SkyFloorPlan, shape: VictoryEnvelope, hover: number, eye?: Vec3): Vec3 | null {
  const seat = plan.seat;
  const places = [seat,...plan.graph.places.filter(p=>p!==seat).sort((a,b)=>
    Math.hypot(a.x-seat.x,a.y-seat.y,a.z-seat.z)-Math.hypot(b.x-seat.x,b.y-seat.y,b.z-seat.z))];
  for (const p of places) {
    for (const rise of [0,1,2,4,6,9,13,18]) {
      const at = {x:p.x+.5,y:p.y+Math.max(hover,-shape.bottom+GAP)+rise,z:p.z+.5};
      if (eye && Math.hypot(eye.x-at.x,eye.y-(at.y+shape.top/2),eye.z-at.z)<shape.radius+2) continue;
      if (at.y+shape.top>=plan.y1 || !clearVictoryPose(solid,at,shape)) continue;
      return at;
    }
  }
  return null;
}
