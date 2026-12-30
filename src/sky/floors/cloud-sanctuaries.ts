// The open-air ascent is a frontier, not a tower with hidden rooms. Only revealed
// floor plans are generated. Its final chain keeps the legacy seed and exact origin.
import { MAT, AIR } from '../../content/materials';
import { EL_WATER, SOURCE, elemByte } from '../../content/elements';
import { SKY_AXIS, CROWN_Y } from './tree';
import { SKY_FLOORS } from './index';
import { buildTotality } from '../totality/chain';
import { buildIndex } from '../world/shape-index';
import type { Animal, Cell, FloorIndex, Fork, Place, Shape, SkyFloorPlan, SkyGate, SkyHall, SkyPlans } from '../types';

export const CLOUD_ORDER: readonly Animal[] = ['panda', 'koala', 'elephant', 'lion', 'horse'];
const KOALA_FIRST: readonly Animal[] = ['koala', 'panda', 'elephant', 'lion', 'horse'];

/** An already earned Koala-first checkpoint keeps its topology and victory prefix. */
export const cloudOrderFor = (won: readonly string[]): readonly Animal[] => won[0] === 'koala' ? KOALA_FIRST : CLOUD_ORDER;
const HEIGHT = [31, 72, 111, 152, 195, CROWN_Y];
const { x: X, z: Z } = SKY_AXIS;
const C = MAT.cloud;
const round = (r: number, y: number, top: number, inner = 0): Shape => ({ k:'ring', cx:X, cz:Z, r0:inner, r1:r, y0:y, y1:top, m:C });
const box = (x0:number, z0:number, x1:number, z1:number, y0:number, y1=y0): Shape => ({ k:'box', x0, z0, x1,z1,y0,y1,m:C });
const BOWL_R = 27;
/** Square with bevelled corners: these same runs define shell AND wet cross-section. */
function halfWidth(r:number, dx:number) { return Math.min(r, r + Math.ceil(r * .55) - Math.abs(dx)); }
const BOWL_HEIGHT = 34;
export const inBasinWater = (x:number,y:number,z:number) => y>=HEIGHT[2] && y<HEIGHT[2]+BOWL_HEIGHT-1 && Math.abs(x-X)<BOWL_R && Math.abs(z-Z)<halfWidth(BOWL_R,x-X);
export function basinFlood(base:number): Shape[] {
  const byte = elemByte(EL_WATER, SOURCE), out: Shape[] = [];
  for (let dx = -BOWL_R + 1; dx < BOWL_R; dx++) {
    const w=halfWidth(BOWL_R,dx)-1;
    out.push({ k:'elem', x0:X+dx,x1:X+dx,y0:base,y1:base+BOWL_HEIGHT-2,z0:Z-w,z1:Z+w,byte });
  }
  return out;
}
function basin(base:number): Shape[] {
  const out:Shape[]=[];
  for(let dx=-BOWL_R;dx<=BOWL_R;dx++){
    const w=halfWidth(BOWL_R,dx), x=X+dx;
    out.push(box(x,Z-w,x,Z+w,base-1));
    if(Math.abs(dx)===BOWL_R) out.push(box(x,Z-w,x,Z+w,base,base+BOWL_HEIGHT));
    else for(const sign of [-1,1]) out.push(box(x,Z+sign*w,x,Z+sign*w,base,base+BOWL_HEIGHT));
  }
  // An uninterrupted lip, four overhanging seats and a dipping board above the waterline.
  for(const s of [-1,1]) {
    out.push(box(X-4,Z+s*BOWL_R-2,X+4,Z+s*BOWL_R+2,base+BOWL_HEIGHT));
    out.push(box(X+s*BOWL_R-2,Z-4,X+s*BOWL_R+2,Z+4,base+BOWL_HEIGHT));
  }
  out.push(box(X-2,Z-BOWL_R,X+2,Z-17,base+BOWL_HEIGHT));
  return out;
}
const floorLanding = (n:number) => HEIGHT[n-1]+(n===3?BOWL_HEIGHT:0);
const pad = (n:number, order:readonly Animal[]) => n===6?0:n===3?BOWL_R:Math.max(20,SKY_FLOORS.find(f=>f.animal===order[n-1])!.radius-1);
const STAIR_LIP = 38;
const stairHalf = (n:number) => Math.floor((floorLanding(n+1)-floorLanding(n))/2);
/** Lion's eastern nerve-line pillars stay intact; its staircase departs from the western plain. */
function stairCell(n: number, u: number, v: number): [number, number] {
  switch (n) {
    case 1: case 5: return [X - v, Z + u];
    case 2: case 4: return [X - u, Z - v];
    default: return [X + v, Z - u];
  }
}

/** The middle of the turning landing, at pickup/feet height. Share the geometry with stairAfter. */
export function cloudPracticeLanding(n: FloorIndex) {
  const half = stairHalf(n), [x,z] = stairCell(n,STAIR_LIP+2*half+2,0);
  return {x:x+.5,y:floorLanding(n)+half+1,z:z+.5};
}

/** Two parallel flights, seven cells wide with a generous turning landing.
 * Each tread is 2 deep; the flights lie outside the play space and never pierce
 * a later floor. The departing treads face away from the arena landmarks. */
export function stairAfter(n:number, order = CLOUD_ORDER): Shape[] {
  const out:Shape[]=[]; const from=floorLanding(n),to=floorLanding(n+1),rise=to-from, half=stairHalf(n);
  const tread=(u0:number,v0:number,u1:number,v1:number,y:number)=>{
    const [a,b]=stairCell(n,u0,v0),[c,d]=stairCell(n,u1,v1);
    out.push(box(Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d),y-1,y));
  };
  const lip=STAIR_LIP;
  tread(pad(n,order)-2,-7,lip,-1,from);
  for(let i=1;i<=half;i++) tread(lip+2*i-1,-7,lip+2*i,-1,from+i);
  tread(lip+half*2-1,-7,lip+half*2+5,7,from+half);
  for(let i=1;i<=rise-half;i++){
    const u=lip+2*half-2*i;tread(u,1,u+1,7,from+half+i);
  }
  // End exactly beside the final tread. Extending the high landing backwards over
  // either preceding tread would create a two-block wall on an odd-height climb.
  const finalTread = lip + 2 * (2 * half - rise);
  tread(pad(n + 1,order) - 2, 1, finalTread - 1, 7, to);
  return out;
}

function elephantExitRamp(base: number): Shape[] {
  const approach = base + 25;
  const landing = floorLanding(3);
  const out: Shape[] = [];
  const tread = (x0: number, z0: number, x1: number, z1: number, floor: number) => {
    out.push(box(x0, z0, x1, z1, floor - 1, floor));
    out.push({k:'box', x0, z0, x1, z1, y0:floor + 1, y1:floor + 3, m:AIR});
  };
  tread(X - 7, Z - 5, X - 2, Z - 3, approach);
  for (let i = 1; i <= landing - approach; i++) {
    const near = 5 + 2 * i - 1;
    tread(X - 7, Z - near - 1, X - 3, Z - near, approach + i);
  }
  tread(X - 7, Z - 26, X - 1, Z - 24, landing);
  return out;
}

/** Preserve the authored routes, perch/attack graph, perch tags and nests. Shapes
 * become cloud architecture, with a different signature in each silhouette. */
export function sanctuary(fork:Fork,n:FloorIndex,order = CLOUD_ORDER):SkyFloorPlan {
  const gen=SKY_FLOORS.find(f=>f.animal===order[n-1])!, y=HEIGHT[n-1],r=gen.radius;
  const f=gen.generate(fork('sky','floor',gen.index),{x:X,y,z:Z});
  const shapes:Shape[] = [round(r,y-2,y-1),round(Math.max(8,r-4),y-4,y-3),round(Math.max(5,r-10),y-5,y-5)];
  for(let i=0;i<8;i++){
    const angle=Math.PI*i/4+.13*n;
    shapes.push({k:'blob',cx:X+Math.round((r-5)*Math.cos(angle)),cy:y-3,cz:Z+Math.round((r-5)*Math.sin(angle)),rx:7,ry:3+(i%3),rz:7,seed:173*n+i,m:C});
  }
  for(const s of f.shapes) {
    if(s.k==='elem') continue; // dry before the Elephant's encounter changes phase
    const accent = s.m===AIR || s.m===MAT.fencewood || (gen.animal==='panda' && s.m===MAT.bamboo && (s.k==='ledges'||s.k==='box'&&s.tag===1)) ||
      (gen.animal==='koala' && s.k==='box' && s.m===MAT.skywood && s.y1-s.y0>=30) ||
      (gen.animal==='lion' && s.k==='helix') || (gen.animal==='elephant' && s.k==='ledges');
    shapes.push({...s,m:accent?s.m:C});
  }
  if(n===1 && gen.animal==='koala') {
    // A small cloud porch framed by the four trunks: a clear sightline to the Fork, not a trunk at eye level.
    shapes.push(box(X+5,Z+13,X+14,Z+21,y+12),box(X+7,Z+15,X+12,Z+20,y+10,y+11));
  }
  if(n===3) shapes.push(...basin(y));
  return {...f,index:n,shapes};
}

const WAKE_VIEWS: Readonly<Record<Animal, { at: Cell; pitch: number }>> = {
  panda: { at: [12, 16, 15], pitch: 0.08 },
  koala: { at: [-15, 33, -1], pitch: -0.05 },
  elephant: { at: [-1, 33, -18], pitch: -0.35 },
  lion: { at: [5, 0, -37], pitch: 0.4 },
  horse: { at: [0, 2, -25], pitch: 0.1 },
};
const HORSE_SOUTH: Cell = [1, 1, 28];

export function cloudWakeView(floor: SkyFloorPlan): { at: Cell; pitch: number } {
  const { at, pitch } = WAKE_VIEWS[floor.animal];
  const [x, y, z] = floor.animal === 'horse' && floor.seat.z > Z ? HORSE_SOUTH : at;
  return { at: [X + x, floor.route[0].y + y, Z + z], pitch };
}

export class CloudSanctuaries {
  readonly floors:SkyFloorPlan[]=[];
  readonly halls:SkyHall[]=[];
  readonly gates:SkyGate[]=[];
  readonly shapes:Shape[]=[];
  readonly plans:SkyPlans;
  flooded=false; private ended=false;
  constructor(private fork:Fork, readonly order = CLOUD_ORDER) {
    const first = sanctuary(fork,1,order);
    const deck:Place = first.animal === 'koala'
      ? {id:0,kind:'ground',x:X+9,y:HEIGHT[0]+13,z:Z+17,w:5,d:5,tag:0}
      : first.route[0];
    const tree={shapes:[],climbs:[],halls:this.halls,gates:this.gates,deck,door:deck,trunkRadius:(y:number)=>this.halls.find(h => y >= h.y0 && y < h.y1 + 1)?.radius ?? 0};
    const totality=buildTotality(fork,{x:X,y:CROWN_Y,z:Z});
    this.plans={floors:this.floors,tree,layout:buildIndex([]),totality};
    this.append(1,first);
    this.plans.layout=buildIndex(this.shapes);
  }
  private append(n:FloorIndex,f=sanctuary(this.fork,n,this.order)) {
    this.floors.push(f);this.shapes.push(...f.shapes);
    this.halls.push({floor:n,y0:HEIGHT[n-1],y1:HEIGHT[n]-1,radius:SKY_FLOORS.find(g=>g.animal===f.animal)!.radius+3});
    const [x,z]=stairCell(n,pad(n,this.order),-4);
    this.gates.push({x,z,y:floorLanding(n),r:3});
    return f;
  }
  get complete(){return this.ended;}
  /** Returns newly introduced shapes only, allowing precise remesh invalidation. */
  revealAfter(n:FloorIndex):Shape[] {
    if(n!==this.floors.length || this.ended) return [];
    const start=this.shapes.length;
    if (n === 3) {
      // The old tusk climb ends above the arena centre, not at the new rim.
      // Reveal a runway to the north balcony with the exit, never over the live fight.
      const top = this.floors[2].route.at(-1)!;
      this.shapes.push(box(top.x - 2, Z - BOWL_R + 1, top.x + 2, top.z, top.y - 1));
    }
    this.shapes.push(...stairAfter(n,this.order));
    if(n===5){
      this.ended=true;
      const p=this.plans.totality.platforms[0];
      this.shapes.push(box(X-8,Z-4,p.x,p.z+4,p.y-2,p.y-1),...this.plans.totality.shapes);
    }
    else this.append((n+1) as FloorIndex);
    if (n === 3) this.shapes.push(...elephantExitRamp(this.floors[2].y0));
    return this.shapes.slice(start);
  }
  layout(){return buildIndex(this.flooded?[...this.shapes,...basinFlood(HEIGHT[2])]:this.shapes.slice());}
  waterShapes(){return basinFlood(HEIGHT[2]);}
}
