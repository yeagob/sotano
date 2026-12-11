// Two instanced-looking strata, one mesh/draw call per chunk. Only exposed
// interior faces are emitted; changing chunk residency never opens a crack.
import * as THREE from 'three';
import { AIR, MAT } from '../content/materials';
import { ATLAS_COLS, TILE_PX, tileFor, tileUV } from '../content/tiles';
import { palCss } from '../content/palette';
import { buildAtlas } from './atlas';
import { hash3 } from '../core/rng';
import type { EgoCaveWorld } from '../ego/cave-world';
import { caveMatterAt, egoCaveProfile, egoCaveWindow, EGO_CAVE_HALF_WIDTH, type CaveMatter, type EgoCaveColumn } from '../world/ego-cave';

const LAVA_TILE=125;
const TILE:Record<CaveMatter,number>={air:0, basalt:117, ash:MAT.flagstone, slate:118, obsidian:119, ice:120,blueIce:121,lava:LAVA_TILE,ember:122,bedrock:MAT.bedrock};
const uvCache=new Map<number,number[]>();
function uvs(tile:number) {
  let a=uvCache.get(tile);
  if(!a){a=[...tileUV(tile,0,0),...tileUV(tile,1,0),...tileUV(tile,1,1),...tileUV(tile,0,1)];uvCache.set(tile,a);}
  return a;
}
function caveAtlas() {
  const tex=buildAtlas(), ctx=(tex.image as HTMLCanvasElement).getContext('2d')!;
  const x=(LAVA_TILE%ATLAS_COLS)*TILE_PX,y=Math.floor(LAVA_TILE/ATLAS_COLS)*TILE_PX;
  ctx.fillStyle=palCss('el.lava.molten');ctx.fillRect(x,y,16,16);
  // A pair of rafted, angular clinker plates; a narrow incandescent seam between them.
  for(const [color,pts] of [
    ['el.lava.crust2',[[0,0,8,2],[0,2,6,2],[10,9,6,4],[12,13,4,3]]],
    ['el.lava.hot',[[0,6,4,2],[3,5,4,2],[6,4,4,2],[9,6,3,2],[11,7,5,2]]],
    ['el.lava.vein',[[5,5,3,1],[9,6,2,1]]],
  ] as const){ctx.fillStyle=palCss(color);for(const [a,b,w,h] of pts)ctx.fillRect(x+a,y+b,w,h);}
  // Private swatches in unused atlas cells. All 16px marks stay low contrast so
  // giant shelves read before grain (especially on mobile). Never alter the world atlas.
  const swatch=(tile:number,base:Parameters<typeof palCss>[0],line:Parameters<typeof palCss>[0],hilite:Parameters<typeof palCss>[0],style:number)=>{
    const u=tile%ATLAS_COLS*TILE_PX,v=Math.floor(tile/ATLAS_COLS)*TILE_PX;
    ctx.fillStyle=palCss(base);ctx.fillRect(u,v,16,16);
    ctx.globalAlpha=.31;ctx.fillStyle=palCss(line);
    if(style===0){ctx.fillRect(u,v+11,8,1);ctx.fillRect(u+8,v+10,5,1);ctx.fillRect(u+12,v+3,4,1);}
    if(style===1){ctx.fillRect(u+3,v+12,5,1);ctx.fillRect(u+8,v+11,4,1);ctx.fillRect(u+12,v+10,1,1);}
    if(style===2){ctx.fillRect(u+7,v+1,1,3);ctx.fillRect(u+6,v+4,1,4);ctx.fillRect(u+5,v+8,1,1);}
    ctx.globalAlpha=.19;ctx.fillStyle=palCss(hilite);
    ctx.fillRect(u+2,v+2,style===2?1:6,style===2?4:1);ctx.fillRect(u+10,v+13,3,1);ctx.globalAlpha=1;
  };
  swatch(117,'mat.deepstone.base','mat.deepstone.outline','mat.deepstone.hi',0);
  swatch(118,'mat.slate.base','mat.slate.outline','mat.slate.hi',1);
  swatch(119,'mat.obsidian.base','mat.obsidian.outline','mat.obsidian.hi',1);
  swatch(120,'el.water.surface','el.water.body','el.water.foam',2);
  swatch(121,'el.water.body','el.water.fog','el.water.surface',2);
  const u=122%ATLAS_COLS*16,v=Math.floor(122/ATLAS_COLS)*16;
  ctx.fillStyle=palCss('el.lava.crust2');ctx.fillRect(u,v,16,16);
  ctx.fillStyle=palCss('el.lava.molten');ctx.fillRect(u,v+8,9,2);ctx.fillRect(u+9,v+7,7,2);
  tex.needsUpdate=true; return tex;
}
// Counter-clockwise from outside, using the direction from the solid towards the observer.
const FACES = [
  [[1,0,1],[1,0,0],[1,1,0],[1,1,1]], [[0,0,0],[0,0,1],[0,1,1],[0,1,0]],
  [[0,1,1],[1,1,1],[1,1,0],[0,1,0]], [[0,0,0],[1,0,0],[1,0,1],[0,0,1]],
  [[0,0,1],[1,0,1],[1,1,1],[0,1,1]], [[1,0,0],[0,0,0],[0,1,0],[1,1,0]]
] as const;
const NORMALS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]] as const;
const WIDTH=EGO_CAVE_HALF_WIDTH, ROW=WIDTH*2+3;
const SPILL_PAD=6, SPILL_MAX=12;
// Baked chamfer distance to real lava, padded across strip boundaries.
function* lavaDistance(cols:readonly EgoCaveColumn[]):Generator<void,Uint8Array> {
  const d=Uint8Array.from(cols,c=>c.lava ? 0 : SPILL_MAX), rows=cols.length/ROW;
  for(let z=1;z<rows-1;z++){
    if(z%10===9)yield;
    for(let i=z*ROW+1;i<(z+1)*ROW-1;i++){
      if(d[i]>0) d[i]=Math.min(d[i],d[i-1]+2,d[i-ROW]+2,d[i-ROW-1]+3,d[i-ROW+1]+3);
    }
  }
  for(let z=rows-2;z>=1;z--){
    if(z%10===9)yield;
    for(let i=(z+1)*ROW-2;i>z*ROW;i--){
      if(d[i]>0) d[i]=Math.min(d[i],d[i+1]+2,d[i+ROW]+2,d[i+ROW-1]+3,d[i+ROW+1]+3);
    }
  }
  return d;
}
function* buildCaveChunk(seed:number, chunk:number, world?:EgoCaveWorld):Generator<void,THREE.BufferGeometry> {
  if(!Number.isInteger(chunk)||chunk<0||chunk>=32)throw new RangeError('Cave mesh index');
  const start=chunk*32, cols:EgoCaveColumn[]=[];
  for(let z=start-SPILL_PAD;z<start+32+SPILL_PAD;z++){
    const row=egoCaveProfile(seed,z);
    for(let x=-WIDTH-1;x<=WIDTH+1;x++)cols.push(row(x));
    if((z-start+SPILL_PAD)%6===5)yield;
  }
  const pool=yield* lavaDistance(cols);
  const edits=world ? [...world.editsNearChunk(chunk)] : [];
  const pos:number[]=[],col:number[]=[],uv:number[]=[],idx:number[]=[];
  const emit=(x:number,y:number,z:number,dir:number,mat:CaveMatter|number,warm:number)=>{
    const p=pos.length/3, cold=mat==='ice'||mat==='blueIce'||mat===MAT.ice,lava=mat==='lava';
    const shade=[.78,.64,1,.71,.86,.72][dir]*(.91+.045*hash3(seed,x,y,z)+.12*hash3(seed,Math.floor(x/5),Math.floor(y/5),Math.floor(z/9)));
    const foundation=mat==='blueIce'?.64:1;
    const glow=Math.max(0,1-Math.max(0,y-1)*.12)*warm;
    const ambient=.79;
    const r=lava?1:(cold?.66+glow*.45:1.05+glow*2.15)*ambient*shade*foundation;
    const g=lava?1:(cold?.86+glow*.12:.98+glow*.57)*ambient*shade*foundation;
    const b=lava?1:(cold?1.07-glow*.19:.95-glow*.47)*ambient*shade*foundation;
    for(const [a,h,c] of FACES[dir]){
      const ao=dir===2||dir===3 ? 1 : .79+h*.21;
      pos.push(x+a,y+h,z+c);col.push(r*ao,g*ao,b*ao);
    }
    uv.push(...uvs(typeof mat==='number'?tileFor(mat,dir):TILE[mat]));idx.push(p,p+1,p+2,p,p+2,p+3);
  };
  // Keep the original fast column/decoration mesh. Only re-evaluate the six
  // face interfaces incident to an edited voxel (including a neighbour strip).
  const face=edits.length===0?emit:(x:number,y:number,z:number,dir:number,mat:CaveMatter,warm:number)=>{
    const [dx,dy,dz]=NORMALS[dir];
    if(world!.editedAt(x,y,z)===undefined&&world!.editedAt(x+dx,y+dy,z+dz)===undefined)emit(x,y,z,dir,mat,warm);
  };

  for(let z=start;z<start+32;z++){
    if((z-start)%4===3)yield;
    for(let x=-WIDTH;x<=WIDTH;x++){
    const i=(z-start+SPILL_PAD)*ROW+x+WIDTH+1, c=cols[i]; if(c.wall)continue;
    const reach=1-pool[i]/SPILL_MAX, glow=reach*reach;

    face(x,c.floor-1+(c.lava?1:0),z,2,caveMatterAt(c,c.floor-1+(c.lava?1:0)),glow);
    face(x,c.ceiling,z,3,caveMatterAt(c,c.ceiling),glow);
    // Stand inside air and paint the neighbouring solid's side towards the air.
    for(const [di,dx,dz,side] of [[1,1,0,1],[-1,-1,0,0],[ROW,0,1,5],[-ROW,0,-1,4]]){
      const other=cols[i+di], ox=x+dx, oz=z+dz;
      const low=c.floor+(c.lava?1:0);
      if(other.wall){
        for(let y=low;y<c.ceiling;y++)face(ox,y,oz,side,caveMatterAt(other,y),glow);
      }else {
        const roof=Math.max(low,other.ceiling);
        for(let y=low;y<Math.min(c.ceiling,other.floor+(other.lava?1:0));y++)face(ox,y,oz,side,caveMatterAt(other,y),glow);
        for(let y=roof;y<c.ceiling;y++)face(ox,y,oz,side,caveMatterAt(other,y),glow);
      }
    }
  }
  }
  if(edits.length){
    const affected=new Map<string,readonly [number,number,number]>();
    const touch=(x:number,y:number,z:number)=>affected.set(`${x}:${y}:${z}`,[x,y,z]);
    for(const [x,y,z] of edits){
      touch(x,y,z);
      for(const [dx,dy,dz] of NORMALS)touch(x+dx,y+dy,z+dz);
    }
    const matter=(x:number,y:number,z:number):CaveMatter|number=>{
      const override=world!.editedAt(x,y,z);
      if(override!==undefined)return override===AIR?'air':override;
      const i=(z-start+SPILL_PAD)*ROW+x+WIDTH+1;
      const c=x>=-WIDTH-1&&x<=WIDTH+1?cols[i]:undefined;
      return caveMatterAt(c??egoCaveProfile(seed,z)(x),y);
    };
    let done=0;
    for(const [x,y,z] of affected.values()){
      if(++done%128===0)yield;
      const m=matter(x,y,z);
      if(m==='air')continue;
      for(let dir=0;dir<NORMALS.length;dir++){
        const [dx,dy,dz]=NORMALS[dir], ax=x+dx,ay=y+dy,az=z+dz;
        if(az<start||az>=start+32||matter(ax,ay,az)!=='air')continue;
        if(world!.editedAt(x,y,z)===undefined&&world!.editedAt(ax,ay,az)===undefined)continue;
        const i=(az-start+SPILL_PAD)*ROW+ax+WIDTH+1;
        const reach=ax>=-WIDTH-1&&ax<=WIDTH+1?1-pool[i]/SPILL_MAX:0;
        emit(x,y,z,dir,m,reach*reach);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeBoundingSphere(); return g;
}

export function meshEgoCaveChunk(seed:number,chunk:number,world?:EgoCaveWorld):THREE.BufferGeometry {
  const gen=buildCaveChunk(seed,chunk,world);let result=gen.next();
  while(!result.done)result=gen.next(); return result.value;
}

/** Owns (and disposes) its atlas and material. Keep simulation outside the view.
 * Render an additional rear chunk only when needed: the camera may turn freely,
 * whereas retired projections must not survive two chunks behind the traveller. */
export class EgoCaveView {
  readonly group=new THREE.Group();
  private readonly terrain=new Map<number,THREE.Mesh>();
  private readonly texture=caveAtlas();
  private readonly material=new THREE.MeshBasicMaterial({map:this.texture,vertexColors:true});
  private prep?:{index:number; revision:number; gen:Generator<void,THREE.BufferGeometry>; ready?:THREE.BufferGeometry};
  private lastZ?:number;
  private forward=true;
  constructor(readonly seed:number,private readonly world?:EgoCaveWorld){this.group.name='ego-cave';}
  update(z:number){
    const active=egoCaveWindow(z), here=Math.min(31,Math.max(0,Math.floor(z/32)));
    if(here>=2)active.unshift(here-2);
    for(const [i,m] of this.terrain)if(!active.includes(i)){this.group.remove(m);m.geometry.dispose();this.terrain.delete(i);}
    if(this.prep&&this.prep.revision!==(this.world?.chunkVersion(this.prep.index)??0)){
      this.prep.ready?.dispose();this.prep=undefined;
    }
    for(const i of active){
      const revision=this.world?.chunkVersion(i)??0, existing=this.terrain.get(i);
      if(existing?.userData.voxelRevision===revision)continue;
      let g:THREE.BufferGeometry;
      if(this.prep?.index===i){
        if(this.prep.ready)g=this.prep.ready;
        else {let result=this.prep.gen.next();while(!result.done)result=this.prep.gen.next();g=result.value;}
        this.prep=undefined;
      }else g=meshEgoCaveChunk(this.seed,i,this.world);
      if(existing){
        existing.geometry.dispose();existing.geometry=g;existing.userData.voxelRevision=revision;
      }else{
        const m=new THREE.Mesh(g,this.material);m.name='ego-cave-chunk-'+i;m.userData.voxelRevision=revision;
        this.terrain.set(i,m);this.group.add(m);
      }
    }
    if(this.lastZ!==undefined&&Math.abs(z-this.lastZ)>.001)this.forward=z>this.lastZ;
    this.lastZ=z;
    const next=here+(this.forward?3:-3);
    if(this.prep&&this.prep.index!==next){this.prep.ready?.dispose();this.prep=undefined;}
    if(next>=0&&next<32&&!this.terrain.has(next)){
      this.prep??={index:next,revision:this.world?.chunkVersion(next)??0,gen:buildCaveChunk(this.seed,next,this.world)};
      if(!this.prep.ready){const step=this.prep.gen.next();if(step.done)this.prep.ready=step.value;}
    }
  }
  dispose(){this.prep?.ready?.dispose();this.prep=undefined;for(const m of this.terrain.values())m.geometry.dispose();this.group.clear();this.terrain.clear();this.material.dispose();this.texture.dispose();}
}
