import * as THREE from 'three';

type Material = THREE.MeshBasicMaterial | THREE.MeshLambertMaterial;
type Bucket = { mesh:THREE.InstancedMesh<THREE.BoxGeometry,Material>; glow?:THREE.InstancedBufferAttribute };

// Preserve animated cuboids, individual palette, tell flashes and status bars while
// sending a maximum of four draws per view. This batch belongs to one isolated scene.
export class EgoProjectionBatch {
  private buckets = new Map<number,Bucket>();
  private scale = new THREE.Vector3();
  private matrix = new THREE.Matrix4();

  constructor(private readonly scene:THREE.Object3D) {}

  begin() {
    for(const {mesh} of this.buckets.values()) mesh.count=0;
  }

  add(root:THREE.Object3D) {
    if(!root.visible) return;
    root.updateWorldMatrix(true,true);
    root.traverseVisible(node=>{
      if(!(node instanceof THREE.Mesh) || !(node.geometry instanceof THREE.BoxGeometry)) return;
      const material=node.material as Material;
      const lit=material instanceof THREE.MeshLambertMaterial;
      const key=(lit?1:0)+(material.polygonOffset?2:0);
      let bucket=this.buckets.get(key);
      if(!bucket) bucket=this.allocate(key,256);
      if(bucket.mesh.count>=bucket.mesh.instanceMatrix.count) bucket=this.allocate(key,bucket.mesh.count*2,bucket);
      const n=bucket.mesh.count++;
      const {width,height,depth}=node.geometry.parameters;
      this.matrix.copy(node.matrixWorld).scale(this.scale.set(width,height,depth));
      bucket.mesh.setMatrixAt(n,this.matrix);
      bucket.mesh.setColorAt(n,material.color);
      if(lit && bucket.glow){
        const {r,g,b}=material.emissive, strength=material.emissiveIntensity;
        bucket.glow.setXYZ(n,r*strength,g*strength,b*strength);
      }
    });
  }

  end() {
    for(const {mesh,glow} of this.buckets.values()){
      mesh.visible=mesh.count>0;
      if(mesh.count===0) continue;
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor,glow]){
        if(!attr) continue;
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,mesh.count*attr.itemSize);
        attr.needsUpdate=true;
      }
    }
  }

  dispose() {
    for(const bucket of this.buckets.values()) this.free(bucket);
    this.buckets.clear();
  }

  private allocate(key:number,capacity:number,old?:Bucket):Bucket {
    const geometry=new THREE.BoxGeometry(1,1,1);
    const lit=(key&1)!==0;
    const material=lit?new THREE.MeshLambertMaterial():new THREE.MeshBasicMaterial();
    if(key&2){
      material.polygonOffset=true;
      material.polygonOffsetFactor=-1;
      material.polygonOffsetUnits=-4;
    }
    const mesh=new THREE.InstancedMesh(geometry,material,capacity);
    mesh.name='ego-projection-batch';
    mesh.frustumCulled=false;
    mesh.count=0;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage);
    const glow=lit?new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage):undefined;
    if(glow){
      geometry.setAttribute('egoGlow',glow);
      material.onBeforeCompile=shader=>{
        shader.vertexShader='attribute vec3 egoGlow; varying vec3 vEgoGlow;\n'+shader.vertexShader
          .replace('#include <color_vertex>','#include <color_vertex>\n vEgoGlow = egoGlow;');
        shader.fragmentShader='varying vec3 vEgoGlow;\n'+shader.fragmentShader
          .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance += vEgoGlow;');
      };
    }
    if(old){
      mesh.count=old.mesh.count;
      mesh.instanceMatrix.array.set(old.mesh.instanceMatrix.array);
      mesh.instanceColor.array.set(old.mesh.instanceColor!.array);
      if(glow&&old.glow) glow.array.set(old.glow.array);
      this.free(old);
    }
    this.scene.add(mesh);
    const bucket={mesh,glow};
    this.buckets.set(key,bucket);
    return bucket;
  }

  private free({mesh}:Bucket) {
    this.scene.remove(mesh);
    mesh.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
}
