import * as T from 'three';
import { make, ids } from '../../.local/viewer-lab/actor';
import version from '../../.local/viewer-lab/version.json';
import { buildModel, paintAllied } from '../../src/entities/enemies';
import { ENEMIES } from '../../src/content/enemies';
import { BOSSES } from '../../src/content/bosses';
import { CREATURES } from '../../src/content/creatures';
import { PRESENCES } from '../../src/content/presences';
import boundary from '../../src/content/presences/boundary';
import { ES } from '../../src/i18n/locales/es';
import { FROST_GLOW } from '../../src/render/frost-tint';
import catalogue from '../../docs/art/light-01l/CATALOGUE.md?raw';
import { pal } from '../../src/content/palette';
import { allyColor } from '../../src/enemies/tiers';
import { Particles } from '../../src/render/particles';
const canvas=document.querySelector('canvas'), renderer=new T.WebGLRenderer({canvas,antialias:false});
const scene=new T.Scene(), camera=new T.PerspectiveCamera(29,1,.02,100);
scene.fog=new T.Fog(pal('fog.f1'),6,34);
scene.add(new T.HemisphereLight(pal('light.core'),pal('rock.f1.outline'),2));
const sun=new T.DirectionalLight(pal('sky.albedo'),1);
sun.position.set(.4,1,.3); scene.add(sun);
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
const sparks=new Particles(scene,200),floor=new T.Plane(new T.Vector3(0,1,0));
renderer.localClippingEnabled=true;sparks.mesh.material.clippingPlanes=[floor];
const entries = Object.values(import.meta.glob('./entries/*/*.ts', { eager:true })).map(m => m.default);
const families = [ENEMIES, BOSSES, CREATURES, [...PRESENCES, boundary]];
const PRESENCE = 3, CYCLE = 2.4, FAREWELL = 1.4;
const names = new Map(catalogue.split('\n').filter(line => line.startsWith('| [')).map(line => {
  const cells=line.split('|').map(x=>x.trim());
  return [cells[3].slice(1,-1),cells[4]];
}));
for(const d of families[PRESENCE])names.set(d.id,ES.messages['presence.'+d.id+'.name']);
const es=!location.search.includes('lang=en'), tr=(a,b)=>es?a:b;
const $=id=>document.getElementById(id);
const status = {Pending:tr('Pendiente','Pending'),Reserved:tr('Reservada','Reserved'),'In progress':tr('En proceso','In progress'),'Proposed (WIP)':tr('Propuesta','Proposal'),QA:'QA',
  'Awaiting owner':tr('Esperando tu aprobación','Awaiting your approval'),Approved:tr('Aprobada','Approved'),Integrated:tr('Integrada','Integrated')};
const states = new Map(catalogue.split('\n').filter(line => line.startsWith('| `')).map(line => {
  const cells=line.split('|').map(x=>x.trim());
  return [cells[1].slice(1,-1),cells[4]];
}));
const label = id => status[states.get(id) || (families[PRESENCE].some(d=>d.id===id) ? 'Proposed (WIP)' : 'Pending')];
const alive = id => families.some(row=>row.some(d=>d.id===id&&d.motion));
const redone = id => entries.some(x=>x.id===id);
const st={id:'distraction',s:5,older:false,t:0,yaw:.6,pitch:.25,finish:0,action:false,orbit:false,mood:0};
try { Object.assign(st,JSON.parse(localStorage.getItem('01l-v2')||'{}')); } catch {}
const save=()=>{try{localStorage.setItem('01l-v2',JSON.stringify({...st,t:0,orbit:false}))}catch{}};
const ground=new T.Vector3();
let pool=[], current, active;
function select(id,finish) {
  const f=families.findIndex(family=>family.some(x=>x.id===id));
  const def=families[f].find(x=>x.id===id), entry=entries.find(e=>e.id===id);
  const old=ids.indexOf(id), ally=finish===3, tier=['black','yellow','red'][finish]||'black';
  // Drop the previous actor. The archive has four unique studies per original subject.
  const disposed=new Set();
  for(const obj of pool)if(obj){
    scene.remove(obj.root);
    obj.root.traverse(o=>{
      if(o.isSprite)return; // cached shared eye material and plane
      for(const resource of [o.geometry,o.material])if(resource&&!disposed.has(resource)){
        resource.dispose();disposed.add(resource);
      }
    });
  }
  pool=[];active=null;sparks.clear();
  function runtime(spec) {
    const root=new T.Group();
    const view=buildModel(spec,f===0?tier:'black',f<2&&!ally,spec.surface==='01L'||f===0);
    root.add(view.group);
    paintAllied(view,ally,finish===4);
    for(const m of view.mats){
      if(finish===4&&view.coat.has(m))m.emissive.copy(FROST_GLOW);
      if(finish===5)m.emissive.setHex(pal('cold.dim')).multiplyScalar(.5);
    }
    const life=view.rig&&((t,pulse,given,mood)=>{
      const extra=typeof given==='object'&&given||{state:given||''};
      const dt=t>=last&&t-last<.25?t-last:0;last=t;
      sparks.update(dt);
      if(finish===4)return;
      if(f===PRESENCE){
        const at=t%CYCLE, began=dt>0&&at<dt||t===0, leaving=mood===6?Math.min(1,at/FAREWELL):0;
        if((mood===1||mood===4)&&began)view.rig.reactToIntention(mood===4);
        view.group.scale.setScalar(mood===6?Math.max(.001,Math.min(1,(1-leaving)*FAREWELL/.35)):1);
        const awake=spec.kind==='projection'&&mood===7;
        view.rig.play(spec.motion,{imagination:true,dt,stage:0,move:-1,act:0,speed:extra.state==='walk'?spec.speed:0,health:.5,flash:0,warm:false,kin:awake?'hostile':'peace',allied:false,...extra,
          pulse:awake?Math.max(0,Math.min(1,(at-1.6)/.8)):extra.pulse??0,signs:{silent:mood===5||mood===1&&at>.45?1:0,met:1,leaving,...extra.signs}},m=>sparks.mote(m));
        return;
      }
      const blow=mood===1||mood===4?Math.max(0,.16-t%1.8):0;
      const imagination=f===2&&spec.surface==='01L';
      if(imagination&&(mood===1||mood===4))view.rig.reactToIntention(mood===4);
      view.rig.play(spec.motion,{imagination,dt,stage:0,move:-1,act:0,speed:/^(move|run|walk|charge)/.test(extra.state)?1.5:0,health:[.5,.5,.12,.88,.6][mood]??.5,flash:blow,warm:mood===4,kin:ally?'friend':f===2?'peace':'hostile',allied:ally,...extra,pulse:pulse||f===2?extra.pulse??pulse:0},
        m=>sparks.mote(ally?{...m,color:allyColor(m.color)}:m));
    });
    let last=0;
    return {root,view,life,pose:(t,pulse,motion)=>entry?.pose?.(view,t,!!motion)};
  }
  pool[0]=!entry&&old>=0&&!finish?make(id,0):runtime(entry?{...def,model:entry.before,surface:undefined,joints:undefined,motion:undefined}:def);
  if(old>=0)for(let s=1;s<=4;s++)pool[s]=make(id,s);
  if(entry)pool[5]=runtime(def);
  if(entry?.v1)pool[6]=runtime({...def,...entry.v1});
  for(const obj of pool)if(obj){scene.add(obj.root);obj.root.visible=false}
  const bounds=new T.Box3().setFromObject(pool[0].root), size=bounds.getSize(new T.Vector3());
  current={id,f,finish,entry,span:entry?.span || [1.29,3.55,.99][old] || size.length()*1.34,
    center:entry?.center ?? [.185,.89,.31][old] ?? bounds.getCenter(new T.Vector3()).y};
}
function draw({id=st.id,s=st.s,t=0,yaw=-.48,pitch=.23,pulse=0,motion=0,w=innerWidth,h=innerHeight,zoom=1,iso=false,reduced=false,finish=st.finish,mood=st.mood}={}){
  if(current?.id!==id||current.finish!==finish)select(id,finish);
  if(w!==canvas.width||h!==canvas.height)renderer.setSize(w,h,false);
  if(active)active.root.visible=false;
  active=pool[s]||pool[0];active.root.visible=true;
  const state=active.pose(t,pulse,motion,reduced);
  if(s>=5)active.view.group.scale.setScalar(1);
  const {span,center,f}=current;
  const a=active.root,scale=span*zoom*Math.max(1,1.22*h/w);
  a.rotation.y=yaw;
  a.position.y=f===PRESENCE?-center:-center*(active.view?.group.scale.y??(1+.2*pulse))+(f===1?0:.012*Math.sin(3*t));
  a.position.x=id==='distraction'?.025:0;
  floor.constant=-(f===0?Math.min(-center,-.29*span):a.position.y);
  active.life?.(t,pulse,state,mood);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  const r=scale*.5/Math.tan(camera.fov*Math.PI/360);
  camera.position.set(0,r*Math.sin(pitch),r*Math.cos(pitch));camera.lookAt(0,0,0);
  mat.uniforms.aspect.value=w/h;mat.uniforms.height.value=.5+.5*ground.set(0,f===0?Math.min(-center,-.29*span):a.position.y,0).project(camera).y;
  mat.uniforms.hue.value.set(...[[.67,.24,1],[.21,.64,1],[.3,.77,.48],[.86,.72,.45]][f]);
  bg.visible=!iso;renderer.render(scene,camera);
  const {calls,triangles,points}=renderer.info.render;
  return {calls,triangles,points,state};
}
const manual=location.search.includes('manual');
window.lab={draw,renderer,scene,camera,canvas,get pool(){return pool}};
let pause=matchMedia('(prefers-reduced-motion: reduce)').matches,last=performance.now();
document.documentElement.lang=es?'es':'en';
document.querySelector('aside').textContent='THE ROOTS    /    '+tr('ARRASTRA PARA GIRAR','DRAG TO ROTATE');
const options=(el,values)=>el.replaceChildren(...values.map(([value,text])=>new Option(text,value)));
const family=$('family'),pick=$('pick'),finish=$('finish'),feeling=$('mood');
const looks=tr(['00  Base','01  Prisma','02  Talla','03  Núcleo','01L  Laboratorio V1','01L  Ligero'],['00  Base','01  Prism','02  Carved','03  Core','01L  Lab V1','01L  Light']);
const listed=i=>families[i].filter(d=>st.older||redone(d.id));
function buttons(target,labels,run,selected) {
  $(target).replaceChildren();
  labels.forEach(([value,text])=>{
    const b=document.createElement('button');b.textContent=text;b.classList.toggle('active',selected===value);
    b.onclick=()=>{run(value);refresh()};$(target).append(b);
  });
}
function choose(id){st.id=id;st.s=redone(id)?5:0;st.finish=0;st.mood=0;st.t=0;}
function refresh(){
  if(!st.older&&(st.s!==5||!redone(st.id))){
    const own=families.find(row=>row.some(d=>d.id===st.id));
    choose(redone(st.id)?st.id:own?.find(d=>redone(d.id))?.id||'distraction');
  }
  const f=families.findIndex(row=>row.some(d=>d.id===st.id));
  options(family,tr(['Proyecciones','Jefes','Imaginación','Presencias'],['Projections','Bosses','Imagination','Presences'])
    .map((v,i)=>[i,v+' · '+listed(i).length]).filter(([i])=>listed(i).length));
  family.value=f;
  const name=d=>es?names.get(d.id):d.name;
  options(pick,listed(f).map(d=>[d.id,name(d)+' · '+label(d.id)]));pick.value=st.id;
  buttons('ids',families[f].filter(d=>redone(d.id)).map(d=>[d.id,name(d)]),choose,st.id);
  $('ids').querySelector('.active')?.scrollIntoView({block:'nearest',inline:'center'});
  const choices=looks.map((v,i)=>[i,v]).filter(([i])=>i===0||(i===5?redone(st.id):ids.includes(st.id)));
  if(!choices.some(([i])=>i===st.s))st.s=0;
  buttons('looks',choices.filter(([i])=>i===5),i=>{st.s=i},st.s);
  buttons('past',choices.filter(([i])=>i!==5),i=>{st.s=i},st.s);
  $('past').hidden=!st.older;
  $('older').textContent=tr('Anteriores','Previous')+(st.older?' ▴':' ▾');
  $('older').setAttribute('aria-expanded',st.older);
  const archived=st.s>0&&st.s<5;
  const finishes=tr(['Normal','Amarilla','Roja','Aliada','Hielo','Impacto'],['Normal','Yellow','Red','Ally','Frost','Hit']);
  options(finish,finishes.map((v,i)=>[i,v]).filter(([i])=>f===0||i===0||f<PRESENCE&&(i>=4||f===1&&i===3)));
  finish.value=st.finish;finish.hidden=archived;
  options(feeling,f===PRESENCE?[[0,tr('Tranquila','Calm')],[4,tr('Intención positiva','Positive intention')],[1,tr('Intención negativa','Negative intention')],[5,tr('En silencio','Silenced')],[6,tr('Despedida','Farewell')],...(st.id==='boundary'?[[7,tr('Despierto','Awake')]]:[])]:f===2?[[0,tr('Tranquila','Calm')],[1,tr('Recibe una intención negativa','Takes a negative intention')],[2,tr('Asustada','Scared')],[4,tr('Contenta','Happy')]]:tr(['Tranquila','Recibe daño','Furiosa','Casi amiga','Recibe amor'],['Calm','Takes harm','Furious','Almost a friend','Takes love']).map((v,i)=>[i,v]));
  feeling.value=st.mood;feeling.hidden=archived;
  $('status').textContent=[st.s===5?'01L':tr('Anterior','Previous')+' · '+looks[st.s],label(st.id),alive(st.id)?'':tr('Animación pendiente','Motion pending'),version.revision].filter(Boolean).join('  ·  ');
  $('act').textContent=tr('Acción','Action');$('act').classList.toggle('active',st.action);
  $('act').disabled=st.s===5?!alive(st.id)&&entries.find(x=>x.id===st.id).action===false:!ids.includes(st.id)&&!redone(st.id);
  $('still').textContent=pause?tr('Reproducir','Play'):tr('Pausa','Pause');
  $('orbit').classList.toggle('active',st.orbit);save();
}
family.onchange=()=>{choose(listed(family.value).find(d=>redone(d.id))?.id||listed(family.value)[0].id);refresh()};
pick.onchange=()=>{choose(pick.value);refresh()};finish.onchange=()=>{st.finish=Number(finish.value);refresh()};
feeling.onchange=()=>{st.mood=Number(feeling.value);refresh()};
$('older').onclick=()=>{st.older=!st.older;refresh()};
$('still').onclick=()=>{pause=!pause;refresh()};
$('act').onclick=()=>{st.t=0;st.action=!st.action;pause=false;refresh()};
$('orbit').onclick=()=>{st.orbit=!st.orbit;pause=false;refresh()};
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){st.yaw+=e.movementX*.01;st.pitch=T.MathUtils.clamp(st.pitch+e.movementY*.006,-1.55,1.55)}};
canvas.onpointerup=save;
refresh();
function tick(now){
  const dt=Math.min(.08,(now-last)*.001);last=now;
  if(!pause){st.t+=dt;if(st.orbit)st.yaw+=.6*dt}
  const top=document.querySelector('header').getBoundingClientRect().bottom;
  const h=Math.max(96,Math.floor(document.querySelector('nav').getBoundingClientRect().top-top));
  canvas.style.marginTop=top+'px';
  draw({...st,w:innerWidth*2,h:h*2,zoom:1.2,yaw:st.yaw+(st.orbit?0:.2*Math.sin(st.t)),pulse:st.action?.85:0,motion:st.action?.9:0});
  requestAnimationFrame(tick);
}
if(!manual)requestAnimationFrame(tick);else draw();
