import * as T from 'three';
import { make, ids } from './actor';
import { pal } from '../src/content/palette';
const canvas=document.querySelector('canvas'), renderer=new T.WebGLRenderer({canvas,antialias:true});
const scene=new T.Scene(), camera=new T.PerspectiveCamera(29,1,.02,100);
scene.fog=new T.Fog(pal('fog.f1'),6,34);
scene.add(new T.HemisphereLight(pal('light.core'),pal('rock.f1.outline'),2));
const sun=new T.DirectionalLight(pal('sky.albedo'),1);
sun.position.set(.4,1,.3); scene.add(sun);
const subjects=ids.map(id=>[0,1,2,3,4].map(s=>make(id,s)));
for(const row of subjects)for(const obj of row){scene.add(obj.root);obj.root.visible=false}
const mat=new T.ShaderMaterial({
  depthWrite:false,depthTest:false,
  uniforms:{hue:{value:new T.Vector3()},aspect:{value:1},height:{value:.14}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:`varying vec2 v;uniform vec3 hue;uniform float aspect,height;
  void main(){
    vec2 p=(v-.5)*vec2(aspect,1.);
    float d=length(p+vec2(.07,-.04));
    vec3 col=vec3(.039,.039,.068)+(.076+vec3(.010,.012,.02))*exp(-d*d*5.)+hue*exp(-d*d*6.)*.11;
    col+=.018*exp(-abs(v.y-height)*9.);
    vec2 q=vec2(p.x*3.6,(v.y-height)*18.);
    col*=1.-.72*exp(-dot(q,q));
    gl_FragColor=vec4(col,1.);
  }`
});
const bg=new T.Mesh(new T.PlaneGeometry(2,2),mat); bg.frustumCulled=false; bg.renderOrder=-999;scene.add(bg);
let active;
function draw({i=0,s=1,t=0,yaw=-.48,pitch=.23,pulse=0,motion=0,w=innerWidth,h=innerHeight,zoom=1,iso=false,reduced=false}={}){
  if(w!==canvas.width||h!==canvas.height)renderer.setSize(w,h,false);
  if(active)active.root.visible=false;
  active=subjects[i][s]; active.root.visible=true;active.pose(t,pulse,motion,reduced);
  const a=active.root;
  const scale=[1.29,3.55,.99][i]*zoom*Math.max(1,1.22*h/w);
  a.rotation.y=yaw;
  a.position.y= -[.185,.89,.31][i]*(1+.20*pulse) + (i===1?0:.012*Math.sin(3*t));
  a.position.x=(i===0?.025:0);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  const r=scale*.5/Math.tan(camera.fov*Math.PI/360);
  camera.position.set(0,r*Math.sin(pitch),r*Math.cos(pitch));camera.lookAt(0,0,0);
  mat.uniforms.aspect.value=w/h;mat.uniforms.height.value=[.21,.22,.17][i];
  mat.uniforms.hue.value.set(...[[.67,.24,1],[.21,.64,1],[.3,.77,.48]][i]);
  bg.visible=!iso;
  renderer.render(scene,camera);
  const {calls,triangles,points}=renderer.info.render;
  return {calls,triangles,points};
}
const manual=location.search.includes('manual');
window.lab={draw,renderer,subjects,scene,camera,canvas};
const st={i:0,s:1,t:0,yaw:.6,pitch:.25};
let pause=matchMedia('(prefers-reduced-motion: reduce)').matches, action=false, last=performance.now();
function buttons(target, labels, key){
  const el=document.getElementById(target);
  labels.forEach((text,i)=>{
    const b=document.createElement('button');b.textContent=text;el.append(b);
    b.onclick=()=>{st[key]=i;for(const x of el.children)x.classList.toggle('active',x===b)};
    if(i===st[key])b.click();
  });
}
const es=!location.search.includes('lang=en');
document.documentElement.lang=es?'es':'en';
document.querySelector('aside').textContent=es?'THE ROOTS    /    ARRASTRA PARA GIRAR':'THE ROOTS    /    DRAG TO ROTATE';
buttons('ids',es?['Distracción','Resistencia','Grillo de sótano']:['Distraction','Resistance','Chirper'],'i');
buttons('looks',es?['00  Actual','01  Prisma','02  Talla','03  Núcleo','01L  Ligero']:['00  Current','01  Prism','02  Carved','03  Core','01L  Light'],'s');
document.querySelector('#act').textContent=es?'Acción':'Action';
const stop=document.querySelector('#still');stop.textContent=pause?(es?'Reproducir':'Play'):(es?'Pausa':'Pause');
stop.onclick=()=>{pause=!pause;stop.textContent=pause?(es?'Reproducir':'Play'):(es?'Pausa':'Pause')};
document.querySelector('#act').onclick=()=>{action=!action;document.querySelector('#act').classList.toggle('active',action)};
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){st.yaw+=e.movementX*.01;st.pitch=T.MathUtils.clamp(st.pitch+e.movementY*.006,-.9,1.1)}};
function tick(now){
  if(!pause)st.t+=(now-last)*.001;last=now;
  const clearance=document.querySelector('nav').offsetHeight+Math.floor(innerHeight*.065);
  draw({...st,w:innerWidth,h:Math.max(160,innerHeight-clearance),zoom:action?1.26:1.08,yaw:st.yaw+.2*Math.sin(st.t),pulse:action?.85:0,motion:action?.9:0});
  requestAnimationFrame(tick);
}
if(!manual)requestAnimationFrame(tick);else draw();

