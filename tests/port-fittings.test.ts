import { Group, InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import { PortFittings } from '../src/render/port-fittings';
import { createPortVillage } from '../src/world/port-village';

describe('the harbour bedding', () => {
  it('batches all finishes; digging a supporting voxel removes its pillow, and leaving releases the mesh', () => {
    const root = new Group();
    const {structure:s}=createPortVillage(0,0);
    let dug=false, reads=0;
    const fittings=new PortFittings(root,0,0,0,(x,y,z)=>{
      reads++;
      return dug && x===-33 && z===-15 ? 0 : s.at(x,y,z,-8);
    });
    fittings.update(120,12,0); expect(reads).toBe(0);
    fittings.update(0,0,0);
    expect(root.children).toHaveLength(1);
    const mesh=root.children[0] as InstancedMesh;
    const n=mesh.count;
    expect(n).toBeGreaterThanOrEqual(64);
    const firstReads=reads;
    fittings.update(2,1,0); expect(reads).toBe(firstReads);
    dug=true; fittings.update(0,0,1); expect(mesh.count).toBe(n-3);
    fittings.update(120,10,1); expect(root.children).toHaveLength(0);
    fittings.update(0,0,1); expect(root.children).toHaveLength(1);
    fittings.dispose(); expect(root.children).toHaveLength(0);
  });
});
