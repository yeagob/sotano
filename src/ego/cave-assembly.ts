import * as THREE from 'three';
import { pal } from '../content/palette';
import type { CollapsePoint } from './collapse-plan';

interface Patch { mesh:THREE.Mesh; original:THREE.Material; material:THREE.Material; attributes:boolean }
const geometryName='arrivalCell';
const voidColor=new THREE.Color(pal('ink.void'));

/** Binds existing 4-vertex surfaced quads to the center of their actual solid voxel. Not a second cave. */
function bindArrivalCells(mesh:THREE.Mesh) {
  const pos=mesh.geometry.getAttribute('position');
  if(!pos||pos.itemSize!==3||pos.count%4!==0||mesh.geometry.hasAttribute(geometryName))return false;
  const cells=new Float32Array(pos.count*3);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),d=new THREE.Vector3(),n=new THREE.Vector3();
  for(let i=0;i<pos.count;i+=4){
    a.fromBufferAttribute(pos,i);b.fromBufferAttribute(pos,i+1);c.fromBufferAttribute(pos,i+2);d.fromBufferAttribute(pos,i+3);
    n.subVectors(b,a).cross(c.sub(a)).normalize();
    c.fromBufferAttribute(pos,i+2);
    a.add(b).add(c).add(d).multiplyScalar(.25).addScaledVector(n,-.5);
    for(let k=0;k<4;k++){cells[(i+k)*3]=a.x;cells[(i+k)*3+1]=a.y;cells[(i+k)*3+2]=a.z;}
  }
  mesh.geometry.setAttribute(geometryName,new THREE.BufferAttribute(cells,3));
  return true;
}


/** A temporary material effect on the existing cave. No collision or ownership transfer. */
export class EgoCaveAssembly {
  private readonly exit:{value:THREE.Vector3};
  private readonly patches:Patch[]=[];
  constructor(terrain:THREE.Object3D,origin:CollapsePoint,private readonly time:{value:number},
    private readonly reduced:{value:number},private readonly low:boolean,private readonly depart=false){
    this.exit={value:new THREE.Vector3(origin.x,origin.y,origin.z)};this.bind(terrain);
  }
  private bind(terrain:THREE.Object3D){
    // All chunks share the atlas; clones reference it without claiming/disposal. Only chunk zero gets centers,
    // a bounded (104×32) quad scan. More distant real terrain simply comes out of the folds as a silhouette.
    const add=(mesh:THREE.Mesh)=>{
      if(!mesh.isMesh||Array.isArray(mesh.material))return;
      const near=new Set([0,1,-1].map(offset=>'ego-cave-chunk-'+(Math.floor(this.exit.value.z/32)+offset))).has(mesh.name)||!mesh.name;
      const attrs=near&&bindArrivalCells(mesh), original=mesh.material, material=original.clone();
      const uniforms={arrivalClock:this.time,arrivalExit:this.exit,quietArrival:this.reduced,arrivalVoid:{value:voidColor},arrivalRadius:{value:this.low?11.2:14.4}};
      material.customProgramCacheKey=()=>this.depart?'ego-depart-'+attrs:'ego-arrive-'+attrs;
      material.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,uniforms);
        shader.vertexShader=`
          uniform float arrivalClock,quietArrival,arrivalRadius;uniform vec3 arrivalExit;
          varying float vAssembly;
          ${attrs?'attribute vec3 arrivalCell;':''}
        `+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vec3 center=${attrs?'arrivalCell':'position'};
          vec3 delta=center-arrivalExit;
          float d=length(vec3(delta.x,delta.y*.68,delta.z*.72));
          float edge=clamp(d/30.0,0.0,1.0);
          float onset=${this.depart?'0.0+edge*.51':'1.65+edge*1.35'};
          float pace=${this.depart?'1.0-smoothstep(onset,onset+.48,arrivalClock)':'smoothstep(onset,onset+1.6,arrivalClock)'};
          vAssembly=pace;
          ${attrs?`
            vec3 cell=floor(center);
            float hash=fract(sin(dot(cell,vec3(19.73,61.37,27.23)))*4975.8153);
            // Settle individual cells within the shot; nothing outside the local radius moves.
            float detail=step(d,arrivalRadius)*(1.0-quietArrival);
            float s=${this.depart?'1.0-smoothstep(onset+hash*.16,onset+.4+hash*.09,arrivalClock)':'smoothstep(onset+hash*.36,onset+1.36+hash*.26,arrivalClock)'};
            vec3 off=vec3((hash-.5)*3.2,${this.depart?'1.7+hash*4.2':'delta.y>6.0?3.7:-3.6'},(.21-hash)*4.8);
            transformed += detail*((center-position)*(1.0-s)+off*(1.0-s));
            vAssembly=mix(pace,s,detail);
          `:''}
        `);
        shader.fragmentShader='uniform vec3 arrivalVoid; varying float vAssembly;\n'+shader.fragmentShader
          .replace('#include <opaque_fragment>',`
            if(vAssembly<0.003) discard;
            outgoingLight=mix(arrivalVoid,outgoingLight,smoothstep(0.0,.94,vAssembly));
            #include <opaque_fragment>
          `);
      };
      this.patches.push({mesh,original,material,attributes:attrs});mesh.material=material;
    };
    terrain.traverse(o=>add(o as THREE.Mesh));
  }
  dispose(){
    for(const {mesh,original,material,attributes} of this.patches){
      if(mesh.material===material)mesh.material=original;
      if(attributes)mesh.geometry.deleteAttribute(geometryName);
      material.dispose();
    }
    this.patches.length=0;
  }
}

/** Separate ending visual: physical, local ascent of faces towards release; farther away, the still cave recedes.
 * Pass the encounter's actual 0..1 release phase. The live game owns light and destination. */
export class EgoCaveDissolve {
  private readonly time={value:0};
  private readonly assembly:EgoCaveAssembly;
  constructor(o:{terrain:THREE.Object3D;origin:CollapsePoint;reducedMotion?:boolean;lowDetail?:boolean}){
    this.assembly=new EgoCaveAssembly(o.terrain,o.origin,this.time,{value:o.reducedMotion?1:0},!!o.lowDetail,true);
  }
  update(progress:number){if(Number.isFinite(progress))this.time.value=Math.max(0,Math.min(1,progress));}
  dispose(){this.assembly.dispose();}
}
