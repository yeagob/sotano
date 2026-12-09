// A single instanced draw for all eight berths, only resident in sight of the port. The underlying
// voxel is always the authority: when a bed is dug out, its pillow and quilt disappear with it.
import * as THREE from 'three';
import { MAT } from '../content/materials';
import { pal, type PalToken } from '../content/palette';
import { SEA } from '../world/void';

type V = readonly [number, number, number];
export interface Fitting { base: V; expected: number; pos: V; size: V; colour: PalToken }

/** These are texel-scale finishes on existing solid blocks, not extra loot or collision bodies. */
export function berthFittings(): Fitting[] {
  const fittings: Fitting[] = [];
  const blankets = ['moss', 'dryleaf', 'breathleaf', 'cavemoss'] as const;
  const cloth: readonly PalToken[] = ['living.base', 'cloth.base', 'cloth.cuff', 'living.dark'];
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const trade = (i + (side < 0 ? 0 : 1)) % 4;
    const x = -30 + 20 * i - 3;
    const y = SEA + 3;
    for (let j = 1; j <= 3; j++) {
      const z = side * (12 + j);
      const base = [x, y, z] as const;
      const expected = j === 3 ? MAT.palestone : MAT[blankets[trade]];
      const box = (dx: number, dz: number, lift: number, w: number, h: number, l: number, colour: PalToken) => {
        fittings.push({ base, expected, pos: [x + 0.5 + dx/16, y + 1 + (lift+h/2)/16, z + 0.5 + side*dz/16], size: [w/16,h/16,l/16], colour });
      };
      box(0,0,0,16,2,16,'limestone.base'); // narrow mattress seam, readable below the blanket
      if (j === 3) {
        box(0,1,2,13,3,9,'limestone.hi'); // rectangular pillow crosses neither walls nor the block edge
        box(0,7,0,16,6,2,'mat.crate.dark');
      } else {
        box(0,0,2,16,2,16,cloth[trade]);
        if (j === 2) { box(0,4,4,16,1,4,'cloth.hi'); }
      }
    }
  }
  return fittings;
}
const parts = berthFittings();
export class PortFittings {
  private mesh?: THREE.InstancedMesh<THREE.BoxGeometry,THREE.MeshBasicMaterial>;
  private revision = -1;
  constructor(private readonly root: THREE.Object3D, private readonly vx: number, private readonly surface: number,
    private readonly vz: number, private readonly block: (x: number,y: number,z: number)=>number,
    private readonly coastAxis: 1 | -1 = 1) {}
  update(x:number,z:number,revision:number) {
    if (Math.abs(x-this.vx)>105 || Math.abs(z-this.vz)>88) {
      if (this.mesh) { this.dispose(); }
      return;
    }
    if (!this.mesh) {
      const geometry=new THREE.BoxGeometry(1,1,1);
      const normal=geometry.attributes.normal;
      const colours:number[]=[];
      for(let i=0;i<normal.count;i++) {
        const k=normal.getY(i)>0 ? 1 : normal.getY(i)<0 ? 0.55 : normal.getX(i)!==0 ? 0.72 : 0.86;
        colours.push(k,k,k);
      }
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
      const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true}),parts.length);
      mesh.name='port-berths'; mesh.position.set(this.vx,this.surface,this.vz);
      this.root.add(mesh); this.mesh=mesh; this.revision=-1;
    }
    if (revision===this.revision) { return; }
    this.revision=revision;
    const matrix=new THREE.Matrix4(); let count=0;
    for (const p of parts) {
      if (this.block(this.vx+this.coastAxis*p.base[0],this.surface+p.base[1],this.vz+p.base[2])!==p.expected) { continue; }
      matrix.makeScale(...p.size).setPosition(0.5+this.coastAxis*(p.pos[0]-0.5),p.pos[1],p.pos[2]);
      this.mesh.setMatrixAt(count,matrix); this.mesh.setColorAt(count,new THREE.Color(pal(p.colour))); count++;
    }
    this.mesh.count=count;
    this.mesh.instanceMatrix.needsUpdate=true;
    if (this.mesh.instanceColor) { this.mesh.instanceColor.needsUpdate=true; }
    this.mesh.computeBoundingSphere();
  }
  dispose() {
    if (!this.mesh) { return; }
    this.root.remove(this.mesh);
    this.mesh.geometry.dispose();this.mesh.material.dispose();this.mesh.dispose();this.mesh=undefined;
  }
}
