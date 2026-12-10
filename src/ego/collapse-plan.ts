// The last room is no longer a prison: the block under your feet is the first to let go.
export interface CollapsePoint { x: number; y: number; z: number }
export interface CollapseBounds { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
export type Shell = 0 | 1 | 2;
export interface Splinter extends CollapsePoint { material: number; shell: Shell; delay: number; spin: number; width: number; life: number }
export interface CollapseRoom {
  origin: CollapsePoint; bounds: CollapseBounds; materialAt(x: number, y: number, z: number): number;
  lowDetail?: boolean; reducedMotion?: boolean;
}
/** Inclusive bounds of the floor, the visible wall lining and the roof. Never reads or edits the upper floors. */
export function collapseBounds(r: {x0:number;y0:number;z0:number;w:number;d:number;height:number}): CollapseBounds {
  return {x0:r.x0-1,x1:r.x0+r.w,y0:r.y0-1,y1:r.y0+r.height,z0:r.z0-1,z1:r.z0+r.d};
}
export const COLLAPSE_SECONDS = 10.8;
export const QUIET_SECONDS = 4.8;
export const COLLAPSE_LIMIT = 8192; // comfortably above the exposed shell of the largest actual Shadow arena
export const CUES = [[0.08,'thread'],[0.88,'stone'],[2.62,'far'],[4.18,'wall'],[6.22,'ice'],[7.06,'roof'],[9.05,'last']] as const;
export type CollapseCue = typeof CUES[number][1];
const neighbours = [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
function grain(x:number,y:number,z:number): number {
  let n = Math.imul(x+47,73856093)^Math.imul(y+11,19349663)^Math.imul(z+79,83492791);
  n = Math.imul(n^(n>>>16),0x45d9f3b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
/** Exposed *actual* cells only, including chipped walls, broken floors, openings and interior cover.
 * Mobile binds neighbouring same-material pieces into short cohorts, not missing checkerboard tiles. */
export function collectCollapse(room: CollapseRoom): Splinter[] {
  const b=room.bounds,o=room.origin, nx=b.x1-b.x0+1,ny=b.y1-b.y0+1,nz=b.z1-b.z0+1;
  if (![nx,ny,nz].every(n=>Number.isSafeInteger(n)&&n>0) || nx*ny*nz>65536) return [];
  const cells=new Uint16Array(nx*ny*nz);
  const index=(x:number,y:number,z:number)=> x+nx*(y+ny*z);
  for(let z=0;z<nz;z++) for(let y=0;y<ny;y++) for(let x=0;x<nx;x++) cells[index(x,y,z)]=room.materialAt(b.x0+x,b.y0+y,b.z0+z);
  const exposed=(x:number,y:number,z:number)=>neighbours.some(([dx,dy,dz])=>{
    const a=x+dx,c=y+dy,d=z+dz;
    return a>=0&&a<nx&&c>=0&&c<ny&&d>=0&&d<nz&&cells[index(a,c,d)]===0;
  });
  const result:Splinter[]=[];
  const maxR=Math.max(1,...[b.x0,b.x1+1].flatMap(x=>[b.z0,b.z1+1].map(z=>Math.hypot(x-o.x,z-o.z))));
  for(let z=0;z<nz;z++) for(let y=0;y<ny;y++) for(let x=0;x<nx;x++){
    const material=cells[index(x,y,z)];
    if(!material||!exposed(x,y,z)) continue;
    const shell:Shell = y===ny-1?2:y===0?0:1;
    let width=1;
    if(room.lowDetail && x+1<nx && cells[index(x+1,y,z)]===material && exposed(x+1,y,z)) width=2;
    const xx=b.x0+x+width/2,yy=b.y0+y+.5,zz=b.z0+z+.5;
    const h=grain(b.x0+x,b.y0+y,b.z0+z), r=Math.min(1,Math.hypot(xx-o.x,zz-o.z)/maxR);
    const delay=shell===0?.85+2.94*r+h*.04:shell===1?4.05+1.36*y/ny+.76*r+h*.15:7.00+1.42*(1-r)+h*.12;
    result.push({x:xx,y:yy,z:zz,material,shell,delay,spin:h,width,life:2.65});
    if(result.length>=COLLAPSE_LIMIT) return capAwake(result,room.lowDetail);
    x+=width-1;
  }
  return capAwake(result,room.lowDetail);
}
/** Only the shell is present while waiting. By the time the (cap+1)th piece drops the first
 * finishes shrinking into the void. This keeps closed surfaces intact before the wave, not checkerboard sampling. */
function capAwake(result:Splinter[], low=false){
  const cap=low?400:900;
  const order=[...result].sort((a,b)=>a.delay-b.delay);
  for(let i=0;i+cap<order.length;i++)order[i].life=Math.min(order[i].life,order[i+cap].delay-order[i].delay);
  return result;
}
/** Real time, not combat time. No cue bursts on a skipped/suspended tab; completion is idempotent and reentrant-safe. */
export class CollapseClock {
  time=0; ended=false; private next=0;
  constructor(readonly quiet:boolean, private readonly play:(cue:CollapseCue)=>void, private readonly finish:()=>void){}
  get seconds(){return this.quiet?QUIET_SECONDS:COLLAPSE_SECONDS;}
  get scoreTime(){return this.time/this.seconds*COLLAPSE_SECONDS;}
  advance(dt:number){
    if(this.ended||!Number.isFinite(dt)||dt<=0)return;
    const old=this.scoreTime; this.time=Math.min(this.seconds,this.time+dt);
    while(this.next<CUES.length&&CUES[this.next][0]<=this.scoreTime){
      const [at,cue]=CUES[this.next++];
      if(this.scoreTime-at<=.4 && at>=old && (!this.quiet||cue==='thread'||cue==='last'))this.play(cue);
    }
    if(this.time>=this.seconds)this.complete();
  }
  complete(){if(this.ended)return;this.time=this.seconds;this.ended=true;this.finish();}
  cancel(){this.ended=true;}
}
