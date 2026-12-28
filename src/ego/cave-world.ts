// The cave's separate VoxelSpace owns sparse exceptions to its authored shape.
// It never writes to the former dungeon's edit log or exposes the upper floors.
import { AIR, MAT, MATERIALS, mat } from '../content/materials';
import { EL_LAVA, SOURCE, elemByte, elemKind, isSource } from '../content/elements';
import { egoCaveCell, egoCaveMaterial, EGO_CAVE_CHUNKS, EGO_CAVE_LENGTH, EGO_CAVE_PITCH } from '../world/ego-cave';
import type { VoxelSpace } from '../world/space';
import { CHUNK } from '../world/world';

const X0=-64, X1=63, Y0=-32, HEIGHT=128, WIDTH=X1-X0+1, Z0=-CHUNK, DEPTH=EGO_CAVE_LENGTH+2*CHUNK;
const stripOf=(z:number)=>Math.max(0,Math.min(EGO_CAVE_CHUNKS-1,Math.floor(z/EGO_CAVE_PITCH)));
export const MAX_EGO_CAVE_EDITS=32768;
export type EgoCaveEdit = readonly [x:number,y:number,z:number,material:number];
export type EgoCaveEdits = readonly EgoCaveEdit[];

function addressable(x:number,y:number,z:number):boolean {
  return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(z)&&x>=X0&&x<=X1&&y>=Y0&&y<Y0+HEIGHT&&z>=Z0&&z<Z0+DEPTH;
}
const index=(x:number,y:number,z:number)=>x-X0+WIDTH*(y-Y0+HEIGHT*(z-Z0));
const editableMaterial=(id:number)=>id===AIR||(Number.isInteger(id)&&id>0&&Number.isFinite(MATERIALS[id]?.tier));

/** Structural save validation is seed-independent. Replay additionally refuses authored bedrock or lava. */
export function validateEgoCaveEdits(value:unknown):value is EgoCaveEdits {
  if(!Array.isArray(value)||value.length>MAX_EGO_CAVE_EDITS)return false;
  const seen=new Set<number>();
  for(const entry of value){
    if(!Array.isArray(entry)||entry.length!==4||!entry.every(n=>typeof n==='number'&&Number.isSafeInteger(n)))return false;
    const [x,y,z,m]=entry;
    if(!addressable(x,y,z)||!editableMaterial(m))return false;
    const key=index(x,y,z);
    if(seen.has(key))return false;
    seen.add(key);
  }
  return true;
}

export class EgoCaveWorld implements VoxelSpace {
  readonly sx=WIDTH; readonly sy=HEIGHT; readonly sz=DEPTH;
  readonly ncx=this.sx/CHUNK; readonly ncy=this.sy/CHUNK; readonly ncz=this.sz/CHUNK;
  readonly damaged=new Map<number,number>(); readonly dirty=new Set<string>(); readonly elemDirty=new Set<string>();
  private readonly edits=new Map<number,EgoCaveEdit>();
  private readonly strips=Array.from({length:EGO_CAVE_CHUNKS},()=>new Map<number,EgoCaveEdit>());
  private readonly flows=new Map<number,number>();
  private readonly stripVersions=new Uint32Array(EGO_CAVE_CHUNKS);
  version=0;elemVersion=0;onChange:((x:number,y:number,z:number)=>void)|null=null;
  constructor(readonly seed:number, saved?:EgoCaveEdits) {
    if(validateEgoCaveEdits(saved)) for(const [x,y,z,m] of saved)this.set(x,y,z,m);
  }
  inside(x:number,y:number,z:number):boolean{return addressable(x,y,z);}
  idx(x:number,y:number,z:number):number{return index(x,y,z);}
  damageKey(x:number,y:number,z:number):number{return this.idx(x,y,z);}
  coords(i:number):[number,number,number]{const x=(i%this.sx)+X0, n=Math.floor(i/this.sx);return [x,(n%this.sy)+Y0,Math.floor(n/this.sy)+Z0];}
  /** Unlike the finite dungeon, the cave's exterior samples as solid bedrock. */
  get(x:number,y:number,z:number):number {
    x=Math.floor(x);y=Math.floor(y);z=Math.floor(z);
    return this.editedAt(x,y,z)??egoCaveMaterial(this.seed,x,y,z);
  }
  getAt(i:number):number {return this.get(...this.coords(i));}
  solid(x:number,y:number,z:number):boolean {return this.get(x,y,z)!==AIR;}
  editedAt(x:number,y:number,z:number):number|undefined {
    return this.inside(x,y,z)?this.edits.get(this.idx(x,y,z))?.[3]:undefined;
  }
  set(x:number,y:number,z:number,m:number):boolean{
    if(!this.inside(x,y,z)||!editableMaterial(m))return false;
    const base=egoCaveMaterial(this.seed,x,y,z), key=this.idx(x,y,z), previous=this.edits.get(key);
    if(base===MAT.bedrock||this.authoredLava(x,y,z)||m===(previous?.[3]??base))return false;
    if(m===base){
      this.edits.delete(key);this.strips[stripOf(z)].delete(key);
    }else{
      if(!previous&&this.edits.size>=MAX_EGO_CAVE_EDITS)return false;
      const edit:EgoCaveEdit=[x,y,z,m];
      this.edits.set(key,edit);this.strips[stripOf(z)].set(key,edit);
    }
    if(m!==AIR)this.flows.delete(key);
    if(this.flows.size)this.markElemDirty(x,y,z);
    this.version++;this.damaged.delete(key);this.markDirty(x,y,z);this.onChange?.(x,y,z);
    return true;
  }
  snapshotEdits():EgoCaveEdits {
    return [...this.edits.values()].map(e=>[...e] as EgoCaveEdit);
  }
  chunkVersion(chunk:number):number {return this.stripVersions[chunk]??0;}
  /** Mesh ownership is the exposed air cell, so seam edits reach the next mesh. */
  *editsNearChunk(chunk:number):Iterable<EgoCaveEdit> {
    const low=chunk===0?-Infinity:chunk*EGO_CAVE_PITCH-1,high=chunk===EGO_CAVE_CHUNKS-1?Infinity:(chunk+1)*EGO_CAVE_PITCH;
    for(let i=Math.max(0,chunk-1);i<=Math.min(EGO_CAVE_CHUNKS-1,chunk+1);i++){
      for(const entry of this.strips[i].values())if(entry[2]>=low&&entry[2]<=high)yield entry;
    }
  }
  elemAt(x:number,y:number,z:number):number {
    if(this.authoredLava(x,y,z))return elemByte(EL_LAVA,SOURCE);
    return this.flows.size&&this.inside(x,y,z)?this.flows.get(this.idx(x,y,z))??0:0;
  }
  authoredLava(x:number,y:number,z:number):boolean{return egoCaveCell(this.seed,x,y,z)==='lava';}
  get flowing():number{return this.flows.size;}
  elemAtIndex(i:number):number{return this.elemAt(...this.coords(i));}
  setElem(_x:number,_y:number,_z:number,_kind:number,_level:number,_falling?:boolean):void{}
  setElemByte(x:number,y:number,z:number,v:number):void{
    if(!this.inside(x,y,z)||this.authoredLava(x,y,z))return;
    const key=this.idx(x,y,z), now=this.flows.get(key)??0;
    if(v===now||isSource(now))return;
    if(v===0)this.flows.delete(key);
    else if(elemKind(v)===EL_LAVA&&!isSource(v)&&!this.solid(x,y,z))this.flows.set(key,v);
    else return;
    this.elemVersion++;this.markElemDirty(x,y,z);this.onChange?.(x,y,z);
  }
  private molten(x:number,y:number,z:number):boolean{const b=this.elemAt(x,y,z);return elemKind(b)===EL_LAVA&&isSource(b);}
  riseLava(x:number,y:number,z:number):boolean {
    if(!this.inside(x,y,z)||this.editedAt(x,y,z)!==AIR||egoCaveMaterial(this.seed,x,y,z)===AIR)return false;
    const key=this.idx(x,y,z), full=isSource(this.flows.get(key)??0), fed=this.molten(x,y-1,z);
    if(full===fed)return false;
    if(fed)this.flows.set(key,elemByte(EL_LAVA,SOURCE));
    else this.flows.delete(key);
    this.elemVersion++;this.markElemDirty(x,y,z);this.onChange?.(x,y,z);
    return true;
  }
  markDirty(_x:number,_y:number,z:number):void{
    if(!Number.isInteger(z)||z<Z0||z>=Z0+DEPTH)return;
    const chunk=stripOf(z);
    this.stripVersions[chunk]++;
    if(z===chunk*EGO_CAVE_PITCH&&chunk>0)this.stripVersions[chunk-1]++;
    if(z===(chunk+1)*EGO_CAVE_PITCH-1&&chunk<EGO_CAVE_CHUNKS-1)this.stripVersions[chunk+1]++;
  }
  markElemDirty(x:number,y:number,z:number):void{
    for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)
      this.elemDirty.add(`${Math.floor((x+dx)/CHUNK)},${Math.floor((y+dy)/CHUNK)},${Math.floor((z+dz)/CHUNK)}`);
  }
  hp(x:number,y:number,z:number):number{return (this.inside(x,y,z)?this.damaged.get(this.idx(x,y,z)):undefined)??mat(this.get(x,y,z)).hp;}
  breakable(x:number,y:number,z:number):boolean {
    if(!this.inside(x,y,z))return false;
    const m=this.get(x,y,z);
    return m!==AIR&&editableMaterial(m);
  }
  /** Coordinates are physical chunk coordinates; no special rendering origin. */
  paddedChunk(cx:number,cy:number,cz:number,element=false):Uint8Array {
    const size=CHUNK+2, out=new Uint8Array(size*size*size);let i=0;
    for(let z=-1;z<=CHUNK;z++)for(let y=-1;y<=CHUNK;y++)for(let x=-1;x<=CHUNK;x++){
      const a=cx*CHUNK+x,b=cy*CHUNK+y,c=cz*CHUNK+z;out[i++]=element?this.elemAt(a,b,c):this.get(a,b,c);
    }
    return out;
  }
}
/** Entity streaming only uses these 32 prescribed 32-block spans. */
export const EGO_WORLD_CHUNKS=EGO_CAVE_CHUNKS;
