import type { RunRandom } from '../core/rng';
import type { PotionId } from '../content/potions';
import { CRATE_FLASK_DRINKS } from '../content/tables/crates';
import { inRoomSpace, type FloorResult, type RoomInfo } from '../world/floor';
import type { Ground } from '../entities/eject';
import { alembicOutput } from './alembic-output';

export const LABORATORY_GIFT_CHANCE = 0.1;
export type LaboratoryStation = NonNullable<FloorResult['laboratory']>;

export function laboratoryStations(floor: FloorResult): LaboratoryStation[] {
  return [
    ...(floor.laboratory ? [floor.laboratory] : []),
    ...(floor.extra?.kind === 'laboratory' ? [floor.extra] : []),
  ];
}

export function rollLaboratoryGift(rr: RunRandom, station: LaboratoryStation, first: boolean): PotionId | null {
  const path = ['laboratory-gift', station.x, station.y, station.z] as const;
  if (!first && !rr.fork(...path, 'chance').chance(LABORATORY_GIFT_CHANCE)) return null;
  return CRATE_FLASK_DRINKS.roll(rr.fork(...path, 'potion'), { floor: 0 }) ?? null;
}

export function laboratoryGiftSpot(station: LaboratoryStation, room: RoomInfo, player: {x:number;y:number;z:number}, ground: Ground) {
  const inside = (x:number,z:number) => inRoomSpace(room,x+.5,z+.5);
  const local: Ground = {
    solid: (x,y,z) => !inside(x,z) || ground.solid(x,y,z),
    element: (x,y,z) => ground.element(x,y,z),
  };
  const output = alembicOutput(station.x,station.y,station.z,player,local);
  if (output) return output;
  const spots: {x:number;y:number;z:number}[] = [];
  for (let x=room.x0;x<room.x0+room.w;x++) for (let z=room.z0;z<room.z0+room.d;z++) {
    if (!inside(x,z)) continue;
    for (let y=room.y0-2;y<room.y0+room.height-1;y++) {
      if (!ground.solid(x,y-1,z) || ground.solid(x,y,z) || ground.solid(x,y+1,z)) continue;
      if ([y-1,y,y+1].some(py=>ground.element(x,py,z))) continue;
      spots.push({x:x+.5,y:y+.05,z:z+.5});
    }
  }
  return spots.sort((a,b)=>Math.hypot(a.x-station.x-.5,a.y-station.y,a.z-station.z-.5)
    -Math.hypot(b.x-station.x-.5,b.y-station.y,b.z-station.z-.5))[0] ?? null;
}
