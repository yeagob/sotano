import { describe, expect, it } from 'vitest';
import { RunRandom, RUNTIME_STREAMS } from '../src/core/rng';
import { POTIONS } from '../src/content/potions';
import { laboratoryStations, laboratoryGiftSpot, rollLaboratoryGift } from '../src/game/laboratory-gift';
import { buildRun } from './helpers';
import { inRoomSpace } from '../src/world/floor';

describe('laboratory welcome gift', () => {
  it('guarantees the first and independently rolls ten percent of subsequent laboratories, without moving any stream', () => {
    const station = {room:123,x:20,y:80,z:10};
    let gifts=0;
    for (let seed=1;seed<=2000;seed++) {
      const rr=new RunRandom(seed);
      const before=RUNTIME_STREAMS.map(s=>rr.streamState(s));
      const first=rollLaboratoryGift(rr,station,true)!;
      expect(first).toBeTruthy();
      const next=rollLaboratoryGift(rr,station,false);
      expect(rollLaboratoryGift(rr,station,false)).toBe(next);
      if(next) gifts++;
      for(const potion of [first,next]) if(potion) {
        expect(POTIONS[potion].meal).toBeFalsy();
        expect(POTIONS[potion].rebirth).toBeFalsy();
        expect(POTIONS[potion].echo).toBeFalsy();
        expect(POTIONS[potion].tier).toBeLessThan(3);
      }
      expect(RUNTIME_STREAMS.map(s=>rr.streamState(s))).toEqual(before);
    }
    expect(gifts/2000).toBeGreaterThan(.08);
    expect(gifts/2000).toBeLessThan(.12);
  });

  it('finds safe dry supported space in the same room for normal and extra alembics', {timeout:120000}, () => {
    let extra=0;
    for(const seed of [1,2,3,7,42,0xBEEF]) {
      const {floors,w}=buildRun(seed,10);
      for(const f of floors) {
        if(f.extra?.kind==='laboratory') extra++;
        for(const station of laboratoryStations(f)) {
          const room=f.rooms.find(r=>r.id===station.room)!;
          const ground={solid:(x:number,y:number,z:number)=>w.solid(x,y,z), element:(x:number,y:number,z:number)=>w.elem[w.idx(x,y,z)]!==0};
          const spot=laboratoryGiftSpot(station,room,{x:room.x0+.5,y:room.y0,z:room.z0+.5},ground)!;
          expect(spot, `seed ${seed}, floor ${f.floor}`).not.toBeNull();
          const x=Math.floor(spot.x),y=Math.floor(spot.y),z=Math.floor(spot.z);
          expect(inRoomSpace(room,spot.x,spot.z)).toBe(true);
          expect(ground.solid(x,y-1,z)).toBe(true);
          expect(ground.solid(x,y,z)).toBe(false);
          expect(ground.solid(x,y+1,z)).toBe(false);
          expect([y-1,y,y+1].some(py=>ground.element(x,py,z))).toBe(false);
        }
      }
    }
    expect(extra).toBeGreaterThan(0);
  });
});
