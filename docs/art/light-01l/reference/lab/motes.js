import * as T from 'three';
// One additive instanced quad pass, bounded per subject. Every sprite has a visible source.
// type 0 is diffuse light, type 1 is an angular flake with a tight glowing centre.
export function motes(id,style,boxes){
  const door=id==='resistance', friend=id==='chirper';
  const sources=boxes.filter(b=>friend?b.m==='lit':b.m==='eye');
  const lamps=sources.slice(0,friend?4:2);
  const count=style===4?2:style===2?0:door?8:friend?6:10;
  const n=lamps.length+count;
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  g.instanceCount=n;
  const places=new T.InstancedBufferAttribute(new Float32Array(4*n),4).setUsage(T.DynamicDrawUsage);
  const params=new T.InstancedBufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('place',places); g.setAttribute('shape',params);
  const color=friend?[.66,1,.26]:door?[.18,.72,1]:[.56,.13,1];
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:true,toneMapped:false,
    uniforms:{tint:{value:new T.Vector3(...color)}},
    vertexShader:`
    attribute vec4 place;
    attribute vec3 shape;
    varying vec2 uv0; varying vec2 attr;
    void main(){
      vec4 c=modelViewMatrix*vec4(place.xyz,1.);
      float a=shape.y;
      c.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*place.w*length(modelViewMatrix[0].xyz);
      uv0=uv*2.-1.; attr=vec2(shape.x*(1.-smoothstep(6.,28.,-c.z)),shape.z);
      gl_Position=projectionMatrix*c;
    }`,
    fragmentShader:`
    varying vec2 uv0; varying vec2 attr; uniform vec3 tint;
    void main(){
      float r=max(0.,1.-length(uv0));
      float a=r*r*r;
      float sq=max(abs(uv0.x),abs(uv0.y));
      float f=(1.-smoothstep(.24,.29,sq))*attr.y;
      float edge=(1.-smoothstep(.036,.09,min(abs(uv0.x),abs(uv0.y))))*r*r*step(1.5,attr.y);
      gl_FragColor=vec4(mix(tint,vec3(1.),.26*f+.44*edge),attr.x*min(1.,a+f*.7+edge));
    }`
  });
  const mesh=new T.Mesh(g,mat); mesh.frustumCulled=false;
  const pt=new T.Vector3();
  function update(t,pulse,motion,reduced,joints){
    let k=0;
    for(const b of lamps){
      pt.fromArray(b.p); pt.z+=b.s[2]/2+(friend?.54:.24);
      const j=joints[b.j];
      if(j)pt.sub(j.position).applyQuaternion(j.quaternion).add(j.position);
      places.setXYZW(k,pt.x,pt.y,pt.z,(friend?6.6:door?15:9)*(1+pulse*.35));
      params.setXYZ(k++,(style===2?.18:.49)+pulse*.21,0,0);
    }
    for(let i=0;i<count;i++){
      const a=i*2.39996, u=(i*.618+t*(friend?.32:door?.23:.39))%1;
      const life=Math.sin(Math.PI*u);
      const side=i%2===0?1:-1;
      let x,y,z;
      if(door){
        x=side*(15+1.8*Math.sin(a)+u*2); y=3+u*24; z=3+5*Math.sin(a);
      }else if(friend){
        x=side*(3+u*3)+Math.sin(a+t); y=2+u*7; z=-2+3*Math.sin(a);
      }else{
        x=side*(4+4*u)+Math.sin(a+t);
        y=2.7+3.6*Math.cos(a+t*.8)+u*2;
        z=-1-u*(7+motion*6);
      }
      const w=(friend?1.5:door?4.7:2.9)*(.5+.5*life)*(1+.4*pulse);
      places.setXYZW(k,x,y,z,w);
      params.setXYZ(k++,reduced?0:life*(.56+.35*Math.cos(a)+.21*pulse),a+t*.6,i%4===0?2:1);
    }
    places.needsUpdate=params.needsUpdate=true;
    mesh.visible=!reduced||lamps.length>0;
    g.instanceCount=reduced?lamps.length:n;
  }
  return {mesh,update,count};
}
