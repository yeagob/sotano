import {make,ids} from './actor';
let rows,game,space;
export async function setup(){
  if(!window.S?.sb)throw Error('Use /?sandbox=blank');
  game=S.game;
  const place=[];
  for(const x of [1,4,10,13]){
    place.push({at:[x,0,1,x,5,1],block:'frame'});
  }
  for(const x of [2,12])place.push({at:[x,0,3],block:'crate'},{at:[x,1,3],element:'fire'});
  for(const item of place){const [x,y,z,a,b,c]=item.at;item.at=a===undefined?[z,y,14-x]:[z,y,14-x,c,b,14-a]}
  S.sb.load({id:'prism',floor:1,seed:42,rows:Array(15).fill('.'.repeat(27)),height:6,player:[9,0,7],god:true,place});
  S.sb.pause(true);
  game.frame=()=>{};
  game.player.yaw=Math.PI/2;game.player.pitch=-.13;
  for(let i=0;i<5;i++)game.drawBackdrop();
  for(let n=0;n<250;n++){
    game.chunks.update();
    if(game.chunks.prepareBackdrop(game.camera,34) && game.chunks.meshes.blocks.size)break;
    await new Promise(resolve=>setTimeout(resolve,30));
  }
  if(!game.chunks.meshes.blocks.size)throw Error('World mesh not ready');
  space=game.player.body;
  rows=[0,1,2,3,4].map(s=>ids.map(id=>{
    const a=make(id,s);game.scene.add(a.root);a.root.visible=false;return a;
  }));
}
export function stage(s,far=false){
  const pos=[[-1.42,1.18,2.95],[0,0,5.25],[1.23,.77,2.7]];
  for(let j=0;j<rows.length;j++)for(let i=0;i<3;i++){
    const actor=rows[j][i],root=actor.root;
    root.visible=j===s;
    const [x,y,z]=pos[i];
    root.position.set(space.x-z,space.y+y,space.z-x*(far?2:1));
    root.rotation.y=Math.PI/2+[.54,.18,-.49][i];actor.pose(.35);
  }
  if(far){
    game.camera.position.x=space.x+15;
    game.camera.rotation.x=-.03;
    game.renderer.clear();game.renderer.render(game.scene,game.camera);
  }else game.drawBackdrop();
  const r=game.renderer;
  return {meta:[s,game.camera.fov,game.camera.position.toArray(),r.domElement.width,r.domElement.height,game.scene.fog.near,game.scene.fog.far],img:r.domElement.toDataURL()};
}

// Actor-only counts and render times at the same camera pose as stage(). No simulation, HUD, hands or capture.
export function samples(){
  const r=game.renderer,gl=r.getContext();
  const dbg=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'unreported';
  const probe=new Uint8Array(4),sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,probe);
  const old=game.scene.children.map(x=>[x,x.visible]);
  const turnOff=()=>{ for(const row of rows)for(const obj of row)obj.root.visible=false; };
  for(const [x] of old)if(!x.isLight)x.visible=false;
  const stats=[];
  for(const row of rows){
    const summary=[];
    for(const obj of row){
      turnOff(); obj.root.visible=true;
      r.clear();r.render(game.scene,game.camera);
      const {calls,triangles}=r.info.render;
      summary.push({calls,triangles,motes:obj.fx?.count??0});
    }
    stats.push(summary);
  }
  const timed=(label,n)=>{
    const measurements=[[],[],[]];
    function batch(s,k){
      turnOff();for(const obj of rows[s])obj.root.visible=true;
      sync();
      const start=performance.now();
      for(let f=0;f<n;f++){
        for(const actor of rows[s])actor.pose((k*n+f)/30,.15,.25);
        r.clear();r.render(game.scene,game.camera);
      }
      sync();
      return (performance.now()-start)/n;
    }
    for(let k=0;k<12;k++)for(const s of [[0,1,4],[1,4,0],[4,0,1]][k%3]){
      const ms=batch(s,k); if(k>=3)measurements[s===4?2:s].push(+ms.toFixed(3));
    }
    return {label,frames:n,measurements,median:measurements.map(a=>[...a].sort((a,b)=>a-b)[4])};
  };
  const actors=timed('isolated',4);
  for(const [o,state] of old)o.visible=state;
  const world=timed('room',3);
  turnOff();
  return {gpu,stats,actors,world,webgl:gl.getParameter(gl.VERSION),resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],aa:gl.getContextAttributes().antialias};
}
// Additional live proof. Swap only the visuals of actual sandbox spawns.
// The runtime keeps its transforms, target selection, hitboxes, health bars and timing.
export function live(){
  for(const row of rows)for(const obj of row)obj.root.visible=false;
  S.sb.spawn('distraction',6,1,9);S.sb.spawn('resistance',3,0,7);S.sb.spawn('chirper',6,1,5);
  const list=game.enemies.list.filter(e=>ids.includes(e.def));
  if(list.length!==3)throw Error('Missing sandbox actors');
  const views=list.map(e=>game.enemies.viewOf(e.id));
  const models=list.map(e=>make(e.def,1));
  function freeze(s){
    for(let k=0;k<3;k++){
      const e=list[k],v=views[k],a=models[k];
      for(const child of v.group.children)child.visible=!s;
      if(s){
        if(!a.root.parent)v.group.add(a.root);
        a.root.visible=true;
        const pulse=e.pulse;
        a.pose(game.time,pulse,Math.min(1,Math.hypot(e.body.vx,e.body.vz)/2));
        a.root.scale.set(1/(1+pulse*.35),1/(1+pulse*.2),1/(1+pulse*.35));
      }else a.root.visible=false;
    }
    game.drawBackdrop();return game.renderer.domElement.toDataURL();
  }
  S.sb.step(8);
  const states=()=>list.map(e=>[e.def,e.tier,e.state,e.pulse,e.body.x,e.body.y,e.body.z]);
  const before=states(),base=freeze(0),prism=freeze(1),after=states();
  if(JSON.stringify(before)!==JSON.stringify(after))throw Error('State changed during swap');
  const history=[];
  for(let n=0;n<40;n++){S.sb.step(6);history.push(states())}
  return {before,base,prism,history};
}
