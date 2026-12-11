// One instanced draw for the eight berths and the west dive finishes, only resident near the port.
// The underlying voxel remains the authority: when a support is mined, its fitting disappears.
import * as THREE from 'three';
import { MAT } from '../content/materials';
import { pal, type PalToken } from '../content/palette';
import { PORT_DIVE, portApneaCell } from '../world/port-apnea';
import { SKIFF_POST } from '../world/harbour-approach';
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
/** A stone anchor relief sits above head height on both faces of the existing canopy. Slim stone
 * inlays guide the dive and continue onto the old underwater arch. These are render-only: the
 * v53 Wave Gate's actual voxel/material grid and all saved checkpoint positions stay identical. */
export function westDiveFittings(): Fitting[] {
  const { u, w, mouth } = PORT_DIVE, deck = SEA + 2;
  const parts: Fitting[] = [];
  for (const face of [-1, 1]) {
    const base = [u + (face < 0 ? 0 : 1), deck + 5, w] as const;
    const expected = portApneaCell(base[0], base[1], base[2]);
    const plane = u + (face < 0 ? 0 : 2);
    let order = 0;
    const relief = (z16: number, y16: number, span16: number, high16: number, raised = false) => {
      const z = w + .5 + z16 / 16, y = deck + y16 / 16;
      const joint = ++order / 4096; // overlapping carving pieces do not share a plane
      parts.push({ base, expected, pos: [plane + face * (1/32 + joint), y, z], size: [1/16, (high16+1)/16, (span16+2)/16], colour: 'mat.slate.outline' });
      parts.push({ base, expected, pos: [plane + face * ((raised ? 3 : 2)/16 + joint), y, z], size: [2/16, high16/16, span16/16], colour: raised ? 'limestone.hi' : 'limestone.base' });
    };
    relief(0, 79, 6, 43, true); // shank
    relief(0, 84, 32, 4); // stock
    relief(0, 111, 14, 4, true); // eye lintel: leave its centre empty
    for (const side of [-1, 1]) {
      relief(side * 7, 105, 4, 10, true);
      relief(side * 6, 58, 12, 4);
      relief(side * 16, 62, 12, 7, true);
      relief(side * 26, 69, 12, 8);
      relief(side * 32, 77, 7, 12, true);
      relief(side * 28, 79, 8, 4);
    }
  }
  for (const side of [-1, 1]) {
    const a = u + side * 2;
    const d = deck;
    // Narrow, pale deck edge strips do not paint a walkable surface over the plunge opening.
    for (const j of [-1, 0, 1]) {
      const base = [a,d,w+j] as const;
      parts.push({ base, expected: portApneaCell(...base), pos: [a+.5-side*5/16,d+1+1/32,w+j+.5], size: [2/16,1/16,14/16], colour: 'limestone.hi' });
    }
    // Pale bands start low on the actual jamb; their depth is legible from outside the cave.
    for (const y of [PORT_DIVE.d, -4]) {
      const base = [a,y,mouth] as const, face = a + (side < 0 ? 1 : 0);
      parts.push({ base, expected: portApneaCell(...base), pos: [face-side/32,y+.5,mouth+.5], size: [1/16,3/16,14/16], colour: 'limestone.hi' });
    }
  }
  for (let z=w+2; z<mouth; z++) for (const x of [u-1,u,u+1]) {
    const base = [x,-3,z] as const;
    parts.push({ base, expected: portApneaCell(...base), pos: [x+.5,-3-1/64,z+.5], size: [15/16,1/32,15/16], colour: 'mat.slate.outline' });
  }
  return parts;
}

/** Render-only tender, lashed to its new post. A stepped sheer, open interior,
 * two thwarts and an ochre painter are readable from the village approach. */
export function shoreSkiff(): Fitting[] {
  const base = [SKIFF_POST, SEA+3, 2] as const;
  const parts: Fitting[] = [];
  const box = (x:number,y:number,z:number,a:number,b:number,c:number,colour:PalToken) =>
    parts.push({base,expected:MAT.log,pos:[SKIFF_POST+x, SEA+y, z],size:[a,b,c],colour});
  for(let i=-3;i<=3;i++) {
    const tip=Math.abs(i), span=1.9-tip*tip*0.16, up=tip*tip*0.041;
    box(i*0.74,0.93+up,5.3,0.75,0.31,span,'mat.crate.dark');
    for (const sign of [-1,1]) {
      box(i*0.74,1.21+up,5.3+sign*span*0.49,0.75,0.42,0.17,'mat.crate.dark');
      box(i*0.74,1.47+up,5.3+sign*span*0.5,0.75,0.12,0.19,'limestone.base');
    }
    if (i===-1||i===1) box(i*0.74,1.35,5.3,0.32,0.15,span,'mat.crate.dark');
  }
  // Painter sags from the bollard to the boat. No collision, boarding, raycast or interaction target.
  for(let j=0;j<=12;j++) {
    const t=j/12;
    box(0.5+1.65*t,3.54-1.58*t-0.44*Math.sin(Math.PI*t),2.6+2.7*t,0.22,0.19,0.29,'limestone.base');
  }
  return parts;
}

const eastParts = berthFittings(), westParts = [...eastParts, ...westDiveFittings()], modernParts = [...westParts, ...shoreSkiff()];
export class PortFittings {
  private mesh?: THREE.InstancedMesh<THREE.BoxGeometry,THREE.MeshBasicMaterial>;
  private revision = -1;
  constructor(private readonly root: THREE.Object3D, private readonly vx: number, private readonly surface: number,
    private readonly vz: number, private readonly block: (x: number,y: number,z: number)=>number,
    private readonly coastAxis: 1 | -1 = 1, private readonly modernHarbour = false) {}
  update(x:number,z:number,revision:number) {
    if (Math.abs(x-this.vx)>105 || Math.abs(z-this.vz)>88) {
      if (this.mesh) { this.dispose(); }
      return;
    }
    const parts = this.coastAxis === -1 ? (this.modernHarbour ? modernParts : westParts) : eastParts;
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
      mesh.name='port-fittings'; mesh.position.set(this.vx,this.surface,this.vz);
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
