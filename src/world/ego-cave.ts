// The last floor is a separate coordinate space, never a tenth band in World.
// All columns are addressed in global cave coordinates; borders have no dependency
// on a neighbour's generation or lifetime. No legacy RNG streams are consumed.
import { AIR, MAT } from '../content/materials';
import { hash3 } from '../core/rng';

export const EGO_CAVE_CHUNKS = 32;
export const EGO_CAVE_PITCH = 32;
export const EGO_CAVE_LENGTH = EGO_CAVE_CHUNKS * EGO_CAVE_PITCH;
export const EGO_CAVE_HALF_WIDTH = 52;
export const EGO_SHELL = 2;
export const EGO_LAVA_BOUNDS = { x0:-64, x1:64, y0:-7, y1:56, z0:-8, z1:EGO_CAVE_LENGTH+8 } as const;
export const EGO_CAVE_FOG = { near: 0.5, far: 48, token:'fog.ego' } as const;
export const EGO_CAVE_AMBIENT = { intensity: .96, token:'cold.body' } as const;
export type CavePoint = { x: number; y: number; z: number };
export const EGO_ARENA = { startZ: 974, halfWidth: 17, floorY: 1, minCeilingY: 14 } as const;
export const EGO_CAVE_LANDMARKS = {
  entry: { x: 0.5, y: 1, z: 3.5 },
  // Flat floor reference retained for the runtime and scenic proof fixtures.
  platform: { x: 0, y: EGO_ARENA.floorY, z: 1008 },
  face: { x: 0, y: 5, z: 1011 },
} as const;

export type CaveMatter = 'air'|'basalt'|'ash'|'slate'|'obsidian'|'ice'|'blueIce'|'lava'|'ember'|'bedrock';
export interface EgoCaveColumn {
  floor: number; // top surface, also feet height (not last solid cell)
  ceiling: number; // first solid roof cell
  lava: boolean; wall: boolean; iceDepth: number; rim: boolean;
  surface: CaveMatter; fissure: boolean;
}
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a,n));
// Integer lattice, smooth interpolation using polynomial arithmetic (no trig seams).
function wave(seed: number, z: number, scale: number, key: number): number {
  const i = Math.floor(z/scale);
  let t = z/scale-i; t=t*t*(3-2*t);
  const a=hash3(seed,i,key,0), b=hash3(seed,i+1,key,0);
  return a+(b-a)*t;
}
function rise(z:number, a:number, b:number) { return clamp((z-a)/(b-a),0,1); }
function tent(n:number, period:number) { const p=((n%period)+period)%period; return Math.abs(2*p/period-1); }
// A meandering broad ribbon, then two quiet, symmetrical level approaches to the face.
export function egoCaveSection(seed:number, z:number) {
  z=Math.floor(z);
  const still = rise(z,8,66)*(1-rise(z,865,954));
  const mid = Math.round(((wave(seed,z,70,2)-.5)*22+(wave(seed,z,135,3)-.5)*12)*still);
  const vault=rise(z,100,170)*(1-rise(z,280,355))+rise(z,760,835)*(1-rise(z,895,960));
  const terminal=rise(z,905,968);
  const radius = Math.round(24+wave(seed,z,61,6)*7+vault*6+terminal*9);
  return { mid,radius,terminal,vault };
}
// The three routes have exact seam coordinates. Every 32 blocks includes a wide,
// dry transverse saddle linking all three; players and AI need not vault a pool.
export function egoCaveLanes(seed:number,z:number): [number,number,number] {
  const {mid,radius}=egoCaveSection(seed,z);
  const side=Math.floor(radius*.59);
  return [mid-side,mid,mid+side];
}
export function egoCaveWindow(z:number): number[] {
  const here=clamp(Math.floor(z/EGO_CAVE_PITCH),0,EGO_CAVE_CHUNKS-1);
  return Array.from({length:Math.min(31,here+2)-Math.max(0,here-1)+1},(_,i)=>Math.max(0,here-1)+i);
}
// Call once per z row when meshing; point queries are also available for runtime.
export function egoCaveProfile(seed:number,z:number) {
  z=Math.floor(z);
  const {mid,radius,terminal,vault}=egoCaveSection(seed,z);
  const side=Math.floor(radius*.59), slice=Math.floor(z/32), local=z-slice*32;
  const cut=z<0 || z>=EGO_CAVE_LENGTH;
  // Each pair of chimneys rises on the islands BETWEEN routes, never in the route.
  // Unequal neighbourhoods, not consecutive arena gates. Both pairs finally lean in
  // toward a wide, unobstructed cradle for the final encounter.
  const markers=[80,147,274,431,595,716,851,945,988];
  let monument=0, beat=0; for(let j=0;j<markers.length;j++){
    if(Math.abs(z-markers[j])<14){monument=markers[j];beat=j+1;break;}
  }
  const tide=wave(seed,z,27,17);
  const high = 17 + Math.floor(4*wave(seed,z,84,20)+10*vault+9*terminal);
  const bay=wave(seed,z,12,25);
  // Transverse ice curtains hang lower at a few strong folds, stone feet never seal off a lane.
  const glacier=clamp(1-Math.abs((z+7)%96-45)/13,0,1);
  const crest=tent(z,24);
  const ditchAt=side*.51+Math.floor((bay-.5)*3);
  const lensRadius=Math.max(0,(1-Math.abs(local-17)/12))*(2.3+2*tide);
  return (worldX:number):EgoCaveColumn=>{
    const x=Math.floor(worldX), d=x-mid, ax=Math.abs(d);
    const wall=cut || ax>radius;
    const edge=ax/radius;
    const fall=clamp((edge-.53)/.54,0,1);
    const iceRib = Math.max(0,1-Math.abs(((x+2*z+600)%23)-11)/7);
    const edgeTooth=Math.floor(3*wave(seed,z+x,8,28));
    // The ceiling has five glacial tongues per long bay, not one uniform noisy shell.
    // Two meandering columns of hanging prisms stop well above the gameplay envelope.
    const facet=(dx:number,dz:number,span:number)=>Math.max(0,1-(Math.abs(dx)+.7*Math.abs(dz))/span);
    const group=Math.floor(z/51);
    const keelA=facet(d+(6+hash3(seed,group,5,51)*9),z%51-18,8);
    const keelB=facet(d-(5+hash3(seed,group,6,51)*11),z%51-32,6);
    const culm=facet(ax-.86*radius, ((z+(d>0?5:21))%47)-21,8);
    const flutes=Math.max(keelA,keelB);
    const crown=flutes*(8+9*vault)+culm*7;
    const arena=z>=EGO_ARENA.startZ && !cut && ax<=EGO_ARENA.halfWidth;
    const ceiling=Math.max(arena?EGO_ARENA.minCeilingY:8,Math.floor(high - crown - 13*fall*fall - glacier*(2+6*fall)
      - iceRib*(1+4*glacier) - Math.max(0,edge-.64)*edgeTooth*3));
    const feet=1+Math.max(0,Math.floor((ax-side-3)/3));
    const laneDistance=Math.min(ax,Math.abs(ax-side));
    const margin=laneDistance>=4 && local>=6 && z>12 && z<943;
    const basin=margin && lensRadius>0.6 && Math.abs(ax-ditchAt)<lensRadius &&
      (d<0 || (slice%3!==1 && local<25)) && (d>0 || slice%5!==3);
    const rim=margin && !basin && Math.abs(ax-ditchAt)<lensRadius+1.6 && local>5 && local<31;
    const terrace= Math.max(0,Math.floor((edge-.84)*15+(crest-.6)*2));
    const spur=ax>side+3?Math.max(0,Math.floor(culm*(5+terminal*9))):0;
    const plinth=monument?Math.abs(z-monument-(d<0?4:-3)):99;
    // Keep the terminal pair framing the arena, outside the charge and dodge routes.
    const location= (beat===9?EGO_ARENA.halfWidth+5.5:.51*side) + (d<0?-.3:.7);
    const distance=Math.abs(ax-location)*1.12+plinth*.78;
    const landmark=!!monument && local>4 && distance<5.2 && laneDistance>=4;
    const stack=landmark ? Math.floor(Math.max(0,5.2-distance)*(beat===9?3.5:1.75+beat%3*.65)) : 0;
    const hot=!arena && basin && stack===0;
    const floor=arena?EGO_ARENA.floorY:feet+(hot?-2:terrace+spur+stack);
    // Flush fractured obsidian bands catch the lava glow without making a step.
    const arenaSuture=arena && (Math.abs(ax-4)>1) && ((ax+2*z)%17<2);
    // Dry basalt bands crop through blue ice. Their interruption gives the vault a silhouette.
    const icy=flutes>.05 || glacier>.4 || (iceRib>.21 && Math.abs(z%83-40)>7);
    const fissure=(edge>.79 && (culm>.4 || Math.abs((z+14)%68-32)<4)) || stack>1;

    return { floor,ceiling,wall:wall || ceiling<=floor,lava:hot,rim,fissure,iceDepth:icy?2+Math.floor(3*iceRib+3*glacier+crest*2):0,
      surface: arenaSuture || hot||rim ? 'obsidian' : stack>0 || ax>=radius-4?'basalt':
        (laneDistance<2 && (slice%8===0 || terminal>.3))?'ash':
        ((Math.floor(x/4)+Math.floor(z/11))%7===0?'slate':'basalt') };
  };
}
// Fixed-size direct cache for repeated actor-foot and camera queries. It never
// grows while backtracking and does not participate in generation or saved state.
const footCache: ({seed:number;x:number;z:number;column:EgoCaveColumn}|undefined)[] = new Array(4096);
export function egoCaveColumn(seed:number,x:number,z:number) {
  x=Math.floor(x);z=Math.floor(z);
  const slot=(Math.imul(x,131)^Math.imul(z,997)^seed)&4095;
  const hit=footCache[slot];
  if(hit && hit.seed===seed && hit.x===x && hit.z===z)return hit.column;
  const column=egoCaveProfile(seed,z)(x);
  footCache[slot]={seed,x,z,column};return column;
}
export function caveMatterAt(c:EgoCaveColumn,y:number):CaveMatter {
  if(c.wall) return y===c.floor+2 && c.fissure ? 'ember': y>=c.ceiling-3 && c.iceDepth>0?'blueIce':y>=c.ceiling-6 && c.iceDepth>2?'ice':'basalt';
  if(y<c.floor) return y===c.floor-1 ? c.surface : c.fissure && (y===2 || (c.floor>9&&y===6)) ? 'ember':'obsidian';
  if(c.lava && y===c.floor) return 'lava';
  if(y>=c.ceiling) return c.iceDepth===0?'basalt':y<c.ceiling+c.iceDepth ? 'ice':'blueIce';
  return 'air';
}
const shellCache: ({seed:number;x:number;z:number;spans:readonly number[]}|undefined)[] = new Array(4096);
export function egoCaveShell(seed:number,x:number,z:number):readonly number[] {
  const slot=(Math.imul(x,131)^Math.imul(z,997)^seed)&4095;
  const hit=shellCache[slot];
  if(hit && hit.seed===seed && hit.x===x && hit.z===z)return hit.spans;
  const found:[number,number][]=[];
  for(let dx=-EGO_SHELL;dx<=EGO_SHELL;dx++)for(let dz=Math.abs(dx)-EGO_SHELL;dz<=EGO_SHELL-Math.abs(dx);dz++){
    const c=egoCaveColumn(seed,x+dx,z+dz), reach=EGO_SHELL-Math.abs(dx)-Math.abs(dz);
    if(!c.wall)found.push([c.floor-reach,c.ceiling+reach]);
  }
  found.sort((a,b)=>a[0]-b[0]);
  const spans:number[]=[];
  for(const [low,high] of found){
    if(spans.length && low<=spans[spans.length-1])spans[spans.length-1]=Math.max(high,spans[spans.length-1]);
    else spans.push(low,high);
  }
  shellCache[slot]={seed,x,z,spans};return spans;
}
export function egoCaveCell(seed:number,x:number,y:number,z:number):CaveMatter {
  x=Math.floor(x);y=Math.floor(y);z=Math.floor(z);
  const b=EGO_LAVA_BOUNDS;
  if(!(x>=b.x0 && x<b.x1 && y>=b.y0 && y<b.y1 && z>=b.z0 && z<b.z1)) return 'bedrock';
  const c=egoCaveColumn(seed,x,z);
  if(!c.wall && y>=c.floor && y<c.ceiling)return caveMatterAt(c,y);
  const spans=egoCaveShell(seed,x,z);
  for(let i=0;i<spans.length;i+=2)if(y>=spans[i] && y<spans[i+1])return caveMatterAt(c,y);
  return 'lava';
}
// Common physical mapper. Decorative skinned rock retains its collision material.
export function egoCaveMaterial(seed:number,x:number,y:number,z:number):number {
  const m=egoCaveCell(seed,x,y,z);
  if(m==='bedrock')return MAT.bedrock;
  if(m==='air'||m==='lava')return AIR;
  if(m==='ice'||m==='blueIce')return MAT.ice;
  if(m==='ash')return MAT.flagstone;
  if(m==='slate')return MAT.slate;
  return m==='basalt'?MAT.deepstone:MAT.obsidian;
}
export function egoCaveSafe(seed:number,x:number,z:number):boolean {
  const c=egoCaveColumn(seed,x,z);
  return !c.wall&&!c.lava&&!c.rim && c.ceiling-c.floor>=4;
}
export function egoCaveChunk(seed:number,index:number) {
  if(!Number.isInteger(index)||index<0||index>=32) throw new RangeError('Cave chunk outside isolated realm');
  const spawns:CavePoint[]=[];
  for(let n=0;n<20;n++){
    const row=Math.floor(n/3), lane=n%3;
    const z=index*32+4+row*4+Math.floor(2*hash3(seed,index,n,51));
    const x=egoCaveLanes(seed,z)[lane] + (hash3(seed,index,n,52)>.5?1:-1);
    const c=egoCaveColumn(seed,x,z);
    spawns.push({x:x+.5,y:c.floor,z:z+.5});
  }
  return {index,spawns};
}
