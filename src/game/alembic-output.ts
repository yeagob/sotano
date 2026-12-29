import type { Ground } from '../entities/eject';

export interface FlaskSpot {
  x: number; y: number; z: number; vx: number; vz: number;
}

export function alembicOutput(x: number, y: number, z: number, player: {x:number;y:number;z:number}, ground: Ground): FlaskSpot | null {
  const sides: readonly [number,number,number,number][] = [
    [-1,0,-1,0],[2,0,1,0],[0,-1,0,-1],[1,-1,0,-1],[0,1,0,1],[1,1,0,1],
  ];
  const candidates: FlaskSpot[]=[];
  for(const [dx,dz,vx,vz] of sides) {
    for(const dy of [0,-1]) {
      const px=x+dx, py=y+dy, pz=z+dz;
      if(!ground.solid(px,py-1,pz) || ground.solid(px,py,pz) || ground.solid(px,py+1,pz)) continue;
      if(ground.element(px,py-1,pz) || ground.element(px,py,pz) || ground.element(px,py+1,pz)) continue;
      candidates.push({x:px+.5,y:py+.05,z:pz+.5,vx:vx*.38,vz:vz*.38});
    }
  }
  return candidates.sort((a,b)=>
    Math.hypot(a.x-player.x,a.y-player.y,a.z-player.z)-Math.hypot(b.x-player.x,b.y-player.y,b.z-player.z))[0]??null;
}
