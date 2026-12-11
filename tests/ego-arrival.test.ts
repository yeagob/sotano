import * as THREE from 'three';
import { describe,expect,it,vi } from 'vitest';
import { EgoArrival } from '../src/ego/arrival';
import { ARRIVAL,arrivalDuration,arrivalFrame,EgoArrivalClock } from '../src/ego/arrival-plan';
import { EgoCaveDissolve } from '../src/ego/cave-assembly';
import { meshEgoCaveChunk } from '../src/render/ego-cave-view';
import { EgoCaveWorld } from '../src/ego/cave-world';
import { EGO_CAVE_LANDMARKS } from '../src/world/ego-cave';

describe('the passage after the collapse',()=>{
  it('only descends once the live real substrate is fully assembled',()=>{
    for(const quiet of [false,true]) {
      const elapsed=(s:number)=>s*arrivalDuration(quiet)/arrivalDuration(false);
      expect(arrivalFrame(elapsed(ARRIVAL.drift),quiet).reveal).toBeCloseTo(0);
      expect(arrivalFrame(elapsed(4.6),quiet)).toMatchObject({reveal:1,offset:ARRIVAL.height,grounded:false});
      expect(arrivalFrame(elapsed(5.8),quiet).offset).toBeCloseTo(0);
      expect(arrivalFrame(elapsed(5.8),quiet).grounded).toBe(true);
    }
  });
  it('emits reveal then ground, once each, including after a long browser suspension',()=>{
    const order:string[]=[];
    const c=new EgoArrivalClock(false,()=>order.push('reveal'),()=>order.push('ground'),cue=>order.push('cue:'+cue),()=>order.push('end'));
    c.update(NaN);c.update(-1);c.update(.11);c.update(100);c.update(1);
    expect(order).toEqual(['cue:current','reveal','cue:ground','ground','end']);
    const abort=vi.fn();const d=new EgoArrivalClock(true,abort,abort,abort,abort);d.dispose();d.update(10);
    expect(abort).not.toHaveBeenCalled();
  });
  it('uses the original cave geometry and safely restores after each exclusive visual phase',()=>{
    const rng=951, terrain=new THREE.Group(), scene=new THREE.Scene(), g=meshEgoCaveChunk(rng,0), material=new THREE.MeshBasicMaterial(),
      mesh=new THREE.Mesh(g,material),entry=EGO_CAVE_LANDMARKS.entry,world=new EgoCaveWorld(rng);
    mesh.name='ego-cave-chunk-0';terrain.add(mesh);scene.add(terrain);
    const original=g.attributes.position.array.slice();
    const ready=vi.fn(),landed=vi.fn();
    const arrival=new EgoArrival({scene,terrain,entry,onReveal:ready,onGround:landed});
    expect(terrain.visible).toBe(false);expect(g.hasAttribute('arrivalCell')).toBe(true);
    arrival.update(2);expect(terrain.visible).toBe(true);expect(ready).toHaveBeenCalledOnce();
    expect(arrival.footY).toBeGreaterThan(entry.y);expect(landed).not.toHaveBeenCalled();
    arrival.update(20);expect(landed).toHaveBeenCalledOnce();expect(arrival.footY).toBe(entry.y);
    expect(world.solid(entry.x,entry.y-1,entry.z)).toBe(true);expect(world.solid(entry.x,entry.y,entry.z)).toBe(false);
    expect(g.hasAttribute('arrivalCell')).toBe(false);expect(mesh.material).toBe(material);
    const dissolve=new EgoCaveDissolve({terrain,origin:entry});
    dissolve.update(.45);expect(mesh.material).not.toBe(material);dissolve.dispose();dissolve.dispose();
    expect(mesh.material).toBe(material);expect(g.hasAttribute('arrivalCell')).toBe(false);
    expect(g.attributes.position.array).toEqual(original);expect(scene.children).toEqual([terrain]);
  });
});
