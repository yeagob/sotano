import * as THREE from 'three';
import { AIR, MAT } from '../content/materials';
import { isSource } from '../content/elements';
import { meshElements } from '../world/elem-mesher';
import { CHUNK } from '../world/world';
import type { EgoCaveWorld } from '../ego/cave-world';
import { paintMolten } from './ego-molten';

const CHUNKS_PER_FRAME=1;

export function meshEgoLavaChunk(world:EgoCaveWorld,cx:number,cy:number,cz:number):THREE.BufferGeometry|null {
  const blocks=world.paddedChunk(cx,cy,cz), elem=world.paddedChunk(cx,cy,cz,true);
  const size=CHUNK+2;
  let flowing=false;
  for(let i=0;i<elem.length;i++){
    if(!elem[i])continue;
    const x=i%size-1, y=Math.floor(i/size)%size-1, z=Math.floor(i/(size*size))-1;
    if(isSource(elem[i])&&world.authoredLava(cx*CHUNK+x,cy*CHUNK+y,cz*CHUNK+z)){elem[i]=0;blocks[i]=MAT.bedrock;}
    else if(blocks[i]===AIR)flowing=true;
  }
  if(!flowing)return null;
  const m=meshElements(blocks,elem,CHUNK);
  if(m.indices.length===0)return null;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(m.positions,3));
  g.setAttribute('uv',new THREE.BufferAttribute(m.uvs,2));
  g.setAttribute('color',new THREE.BufferAttribute(m.colors,3));
  g.setIndex(new THREE.BufferAttribute(m.indices,1));
  g.translate(cx*CHUNK,cy*CHUNK,cz*CHUNK);
  g.computeBoundingSphere();
  return g;
}

export class EgoLavaView {
  readonly group=new THREE.Group();
  private readonly meshes=new Map<string,THREE.Mesh>();
  private readonly texture:THREE.CanvasTexture;
  private readonly material:THREE.MeshBasicMaterial;
  constructor(private readonly world:EgoCaveWorld){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=16;
    paintMolten(canvas.getContext('2d')!,0,0);
    this.texture=new THREE.CanvasTexture(canvas);
    this.texture.magFilter=this.texture.minFilter=THREE.NearestFilter;
    this.texture.generateMipmaps=false;
    this.texture.colorSpace=THREE.SRGBColorSpace;
    this.texture.wrapS=this.texture.wrapT=THREE.RepeatWrapping;
    this.material=new THREE.MeshBasicMaterial({map:this.texture,vertexColors:true});
    this.group.name='ego-cave-flows';
  }
  update(limit=CHUNKS_PER_FRAME){
    let left=limit;
    for(const key of this.world.elemDirty){
      if(left--<=0)break;
      this.world.elemDirty.delete(key);
      const [cx,cy,cz]=key.split(',').map(Number), old=this.meshes.get(key);
      const geometry=meshEgoLavaChunk(this.world,cx,cy,cz);
      if(geometry&&old){old.geometry.dispose();old.geometry=geometry;}
      else if(geometry){
        const mesh=new THREE.Mesh(geometry,this.material);
        this.meshes.set(key,mesh);this.group.add(mesh);
      }else if(old){old.geometry.dispose();this.group.remove(old);this.meshes.delete(key);}
    }
  }
  dispose(){
    for(const mesh of this.meshes.values())mesh.geometry.dispose();
    this.meshes.clear();this.group.clear();this.material.dispose();this.texture.dispose();
  }
}
