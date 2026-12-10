// A separate immutable VoxelSpace for the cave. It never writes to the former
// dungeon's edit log or exposes the upper floors through overlapping coordinates.
import { AIR } from '../content/materials';
import { EL_LAVA, SOURCE, elemByte } from '../content/elements';
import { egoCaveCell, egoCaveMaterial, EGO_CAVE_CHUNKS, EGO_CAVE_LENGTH } from '../world/ego-cave';
import type { VoxelSpace } from '../world/space';
import { CHUNK } from '../world/world';
const X0=-64, X1=63, Y0=-32, HEIGHT=128;
export class EgoCaveWorld implements VoxelSpace {
  readonly sx=128; readonly sy=HEIGHT; readonly sz=EGO_CAVE_LENGTH;
  readonly ncx=this.sx/CHUNK; readonly ncy=this.sy/CHUNK; readonly ncz=this.sz/CHUNK;
  readonly damaged=new Map<number,number>(); readonly dirty=new Set<string>(); readonly elemDirty=new Set<string>();
  version=0;elemVersion=0;onChange:((x:number,y:number,z:number)=>void)|null=null;
  constructor(readonly seed:number) {}
  inside(x:number,y:number,z:number):boolean{return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(z)&&x>=X0&&x<=X1&&y>=Y0&&y<Y0+HEIGHT&&z>=0&&z<EGO_CAVE_LENGTH;}
  idx(x:number,y:number,z:number):number{return x-X0+this.sx*(y-Y0+this.sy*z);}
  coords(i:number):[number,number,number]{const x=(i%this.sx)+X0, n=Math.floor(i/this.sx);return [x,(n%this.sy)+Y0,Math.floor(n/this.sy)];}
  /** Unlike the finite dungeon, the cave's exterior samples as solid bedrock.
   * inside() still describes the addressable chunk range, not a way out. */
  get(x:number,y:number,z:number):number {return egoCaveMaterial(this.seed,x,y,z);}
  getAt(i:number):number {return this.get(...this.coords(i));}
  solid(x:number,y:number,z:number):boolean {return this.get(x,y,z)!==AIR;}
  /** This place is isolated; attacks and placements never mutate its terrain. */
  set(_x:number,_y:number,_z:number,_m:number):void{}
  elemAt(x:number,y:number,z:number):number {
    return egoCaveCell(this.seed,x,y,z)==='lava'?elemByte(EL_LAVA,SOURCE):0;
  }
  elemAtIndex(i:number):number{return this.elemAt(...this.coords(i));}
  setElem(_x:number,_y:number,_z:number,_kind:number,_level:number,_falling?:boolean):void{}
  setElemByte(_x:number,_y:number,_z:number,_v:number):void{}
  markDirty(_x:number,_y:number,_z:number):void{}
  markElemDirty(_x:number,_y:number,_z:number):void{}
  hp(_x:number,_y:number,_z:number):number{return Infinity;}
  breakable(_x:number,_y:number,_z:number):boolean{return false;}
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
