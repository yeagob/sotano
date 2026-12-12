import { describe, expect, it } from 'vitest';
import { Group } from 'three';
import { AIR } from '../src/content/materials';
import { PortFittings, berthFittings, westDiveFittings } from '../src/render/port-fittings';
import { PORT_DIVE, portApneaCell } from '../src/world/port-apnea';
import { createPortVillage } from '../src/world/port-village';

describe('the west harbour anchor and submerged route',()=> {
  it('keeps the existing dry checkpoint and full standing space beside the dive aperture',()=>{
    const s=createPortVillage(0,0).structure;
    const {u,w}=PORT_DIVE;
    const block=(x:number,y:number,z:number)=>s.at(x,y,z,-8);
    expect(block(u+2,2,w)).toBeGreaterThan(AIR);
    expect(block(u+2,3,w)).toBeLessThanOrEqual(AIR);
    expect(block(u+2,4,w)).toBeLessThanOrEqual(AIR);
    expect(block(u,2,w)).toBe(AIR);
    expect(block(u,3,w)).toBeLessThanOrEqual(AIR);
  });

  it('mounts the relief above walking heads, with every detail backed by its actual original voxel',()=>{
    const parts=westDiveFittings();
    const relief=parts.filter(p=>p.pos[1]>5);
    expect(relief.length).toBeGreaterThan(20);
    expect(relief.every(p=>p.pos[1]-p.size[1]/2>4.8)).toBe(true);
    expect(relief.some(p=>p.pos[0]<PORT_DIVE.u)).toBe(true);
    expect(relief.some(p=>p.pos[0]>PORT_DIVE.u+2)).toBe(true);
    for(const p of parts){
      expect(p.expected).toBe(portApneaCell(...p.base));
      expect(p.expected).toBeGreaterThan(AIR);
    }
    const opening=parts.filter(p=>p.pos[1]<0&&p.base[2]===PORT_DIVE.mouth);
    expect(opening.length).toBe(4);
  });

  it('renders only the normal berths in the old east world, and removes west relief if the backing is mined',()=>{
    const vx=-1200, sy=167, vz=-170;
    const coords = new Map(berthFittings().map(p=>[p.base.join(','),p.expected]));
    for (const p of westDiveFittings()) coords.set(p.base.join(','),p.expected);
    const attach = (axis:1|-1)=>{
      const root = new Group();
      const f = new PortFittings(root,vx,sy,vz,(x,y,z)=>coords.get([axis*(x-vx),y-sy,z-vz].join(','))??AIR,axis);
      f.update(vx,vz,1);
      const count = ()=> (root.children[0] as unknown as {count:number}).count;
      return { f,count };
    };
    const east = attach(1),west = attach(-1), B = berthFittings().length;
    expect(east.count()).toBe(B);
    expect(west.count()).toBe(B+westDiveFittings().length);
    const marker=westDiveFittings()[0].base.join(',');
    coords.set(marker,AIR);
    west.f.update(vx,vz,2);
    expect(west.count()).toBe(B+westDiveFittings().filter(p=>p.base.join(',')!==marker).length);
    east.f.dispose();west.f.dispose();
  });
});
