import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildModel } from '../src/entities/enemies';
import { pal } from '../src/content/palette';
import distraction from '../src/content/enemies/distraction';
import resistance from '../src/content/bosses/resistance';
import chirper from '../src/content/creatures/chirper';
import { FRIENDLY_GLOW, friendlyBreath } from '../src/render/friendly-light';
import { sculpt } from './sculpt';
import { surface,lightSurface } from './surface';
import { motes } from './motes';
const specs = { distraction, resistance, chirper };
const roles = ['dark','body','high','rim','socket','eye','lit','white','accent'];
const core = new T.Color(pal('light.core'));
const hot = new T.Color(pal('cold.white'));
export const ids = Object.keys(specs);
const tx = 1/16;
const bindNames = ['fixed','left','right','antennaL','antennaR','jaw'];
const pivots = {
  distraction: { left:[-3,2.5,-1],right:[3,2.5,-1] },
  resistance: { left:[-8,7.5,0], right:[8,7.5,0] },
  chirper: { left:[-1,4.2,.65], right:[1,4.2,.65], antennaL:[-.85,5.75,2.13],antennaR:[.85,5.75,2.13],jaw:[0,4.15,2.7] },
};
function pack(boxes, id){
  const sources = boxes.map(({p,s,r=[0,0,0],m,j},i)=>{
    const g = new T.BoxGeometry(...s);
    const origin = pivots[id][j]||[0,0,0];
    const bind=[];
    const span = [], type = [], noise = [];
    const [w,h,d] = s;
    for(const dims of [[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]]){
      for(let j=0;j<4;j++){
        bind.push(...origin,bindNames.indexOf(boxes[i].j||"fixed")); span.push(...dims); type.push(roles.indexOf(m));
        noise.push((i*.618033989+p[1]*.031+10)%1);
      }
    }
    g.setAttribute('bind',new T.Float32BufferAttribute(bind,4));
    g.setAttribute('span',new T.Float32BufferAttribute(span,2));
    g.setAttribute('role',new T.Float32BufferAttribute(type,1));
    g.setAttribute('seed',new T.Float32BufferAttribute(noise,1));
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...r)).setPosition(...p));
    return g;
  });
  const result = mergeGeometries(sources,false);
  sources.forEach(g=>g.dispose());
  return result;
}
// All scales are one game block. Only the new sculpt's local coordinates are texels.
export function make(id, style){
  const root = new T.Group(), carrier = new T.Group();
  root.add(carrier);
  const friend = id==='chirper', door = id==='resistance';
  let v, material, fx;
  const joints = {};
  if(!style){
    v = buildModel(specs[id],'black',!friend,!friend&&!door);
    carrier.add(v.group);
  } else {
    const lite=style===4;
    // Indices in Prism, chosen in pairs across the silhouette. No floating ornament.
    const retain={
      distraction:[0,1,2,3,5,7,9,11,13,15,19,21],
      resistance:[0,1,4,5,8,9,12,15,16,18,21,24,25,27,28,31,32,33,34,35],
      chirper:[0,4,5,9,10,11,12,13,14,15,19,24,25,26,27,28,29,30,34],
    };
    const boxes = sculpt(id,lite?1:style).filter((b,k)=>!lite||retain[id].includes(k));
    material = lite?lightSurface(id):surface(id,style);
    const body = new T.Group();
    carrier.add(body); body.scale.setScalar(tx);
    body.add(new T.Mesh(pack(boxes,id),material));
    for(const key of bindNames){
      const o = pivots[id][key]||[0,0,0];
      const joint = new T.Object3D(); joint.position.set(...o);
      joints[key] = joint;
    }
    fx = motes(id,style,boxes);
    body.add(fx.mesh);
  }
  function pose(t,pulse=0,motion=0,reduced=false){
    if(reduced){ t=0; motion=0; }
    const walk = Math.sin(t*9)*motion*.5;
    const swell = 1+pulse*.35;
    carrier.scale.set(swell,1+pulse*.2,swell);
    if(v){
      if(friend) for(const m of v.mats)m.emissive.copy(core).multiplyScalar(FRIENDLY_GLOW*friendlyBreath(t,1));
      v.tells.forEach((m,i)=>m.color.copy(v.tellBase[i]).lerp(hot,pulse));
      if(door){
        v.parts.get('legL')[0].rotation.x=walk;
        v.parts.get('legR')[0].rotation.x=-walk;
      }
    } else {
      material.uniforms.uTime.value=t;
      material.uniforms.uPulse.value=pulse;
      if(door){
        carrier.rotation.x=-.11*pulse+.18*motion;
        if(joints.left)joints.left.rotation.x=walk;
        if(joints.right)joints.right.rotation.x=-walk;
      }else if(friend){
        const beat=.36*Math.sin(13*t)+.18*pulse;
        if(joints.jaw)joints.jaw.rotation.x=.32*pulse; if(joints.left)joints.left.rotation.z=-beat;
        if(joints.right)joints.right.rotation.z=beat;
        if(joints.antennaL)joints.antennaL.rotation.z=.12*Math.sin(4*t)+.2*pulse;
        if(joints.antennaR)joints.antennaR.rotation.z=.11*Math.sin(4*t+.7)-.2*pulse;
        carrier.rotation.x=.06*Math.sin(4*t)-.18*pulse;
      }else{
        joints.left.rotation.z=.11*Math.sin(3*t)+.21*pulse;
        joints.right.rotation.z=.12*Math.sin(3*t+.9)+.32*pulse;
        carrier.rotation.z=.08*Math.sin(t*2.7)-.17*motion;
        carrier.rotation.x=-.12*pulse+.28*motion;
      }
      for(let k=1;k<bindNames.length;k++){
        const joint=joints[bindNames[k]];
        joint.updateMatrix();
        material.uniforms.bones.value[k].setFromMatrix4(joint.matrix);
      }
      fx.update(t,pulse,motion,reduced,joints);
    }
  }
  pose(0);
  return {root,pose,fx};
}
