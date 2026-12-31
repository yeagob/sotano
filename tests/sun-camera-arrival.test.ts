import { describe, expect, it, vi } from 'vitest';
import { Rng, hashPath } from '../src/core/rng';
import { buildTotality, footprint } from '../src/sky/totality/chain';
import { Threshold, platformArrival } from '../src/sky/totality/threshold';
import { ASCENSION, Ascension, CARD_AT, lightAt } from '../src/sky/totality/ascension';
import type { SkyHost } from '../src/sky/types';

const planFor = (seed: number) => buildTotality((...path) => new Rng(hashPath(seed, path)), {x:128,y:221,z:128});

describe('arriving on the last platform', () => {
  it.each([1, 5, 37])('recognises a true landing from above or an actual standing edge, never near or below (%s)', seed => {
    const plan = planFor(seed), last = plan.platforms.at(-1)!, f = footprint(last);
    const x = (f.x0 + f.x1) / 2, z = (f.z0 + f.z1) / 2, y = last.y;
    const b = { x, y, z, hw: .3, onGround: true };
    expect(platformArrival(last,b)).toEqual({ x,y,z });
    expect(platformArrival(last,{...b,x:f.x1+.1})).not.toBeNull();
    expect(platformArrival(last,{...b,x:f.x1+.5})).toBeNull();
    expect(platformArrival(last,{...b,y:y-.2})).toBeNull();
    expect(platformArrival(last,{...b,onGround:false,y:y+2},{x,y:y-3,z})).toBeNull();
    expect(platformArrival(last,{...b,onGround:false,y:y-3},{x,y:y+3,z})).toEqual({x,y,z});
    expect(platformArrival(last,{...b,onGround:false,x:x+12,y:y-3},{x:x-12,y:y+3,z})).toEqual({x,y,z});
    expect(platformArrival(last,{...b,onGround:false,x:x+20,y:y-3},{x:x+2,y:y+3,z})).toBeNull();
    const host = {player:()=>({body:b}),enterUnity:vi.fn(),cue:vi.fn()} as unknown as SkyHost;
    const t = new Threshold(host,plan);
    t.update(.016); t.update(.016);
    expect(host.enterUnity).toHaveBeenCalledTimes(1);
    expect(host.enterUnity).toHaveBeenCalledWith({x,y,z});
    Object.assign(b,{x:plan.sun.x,y:plan.sun.y,z:plan.sun.z,onGround:false});t.update(.016);
    expect(host.enterUnity).toHaveBeenCalledTimes(1);
  });

  it('uses the swept contact point instead of the air position; no jump toward the Sun is needed', () => {
    const plan = planFor(42), last = plan.platforms.at(-1)!, f=footprint(last);
    const x=(f.x0+f.x1)/2,z=(f.z0+f.z1)/2,y=last.y;
    const b={x:x+10,y:y-10,z,hw:.3,onGround:false,h:1.8};
    const host={player:()=>({body:b}),enterUnity:vi.fn(),cue:vi.fn()} as unknown as SkyHost;
    const t=new Threshold(host,plan);
    t.update(.016,{x:x-10,y:y+10,z});
    expect(host.enterUnity).toHaveBeenCalledWith({x,y,z});
  });
});

describe('the camera ride', () => {
  it('reaches exact centre before the white-out, keeps the timing of the final and grants it once', () => {
    const plan=planFor(9),last=plan.platforms.at(-1)!,a=new Ascension(last,plan.sun);
    const from={x:last.x,y:last.y,z:last.z},to={x:plan.sun.x,y:plan.sun.y-1.62,z:plan.sun.z};
    expect(a.tryBegin(false,true,{from,to})).toBe(false);
    expect(a.tryBegin(true,true,{from,to})).toBe(true);
    a.update(ASCENSION.CAMERA_TRAVEL_S);
    expect(a.platformAt()).toEqual(to);
    expect(a.light).toBe(0);
    expect(lightAt(ASCENSION.CAMERA_LIGHT_AT,true)).toBeGreaterThan(0);
    a.update(CARD_AT - ASCENSION.CAMERA_TRAVEL_S);
    expect(a.takeCard()).toBe(true);expect(a.takeCard()).toBe(false);expect(a.light).toBe(1);
  });
});
