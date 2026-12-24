import { buildModel } from '../../src/entities/enemies';
import { before } from './before';
let game;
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
  S.sb.spawn('distraction',6,1,7);
}
export function run(){
  const e=game.enemies.list.find(e=>e.def==='distraction');
  const v=game.enemies.viewOf(e.id),r=game.renderer,gl=r.getContext(),camera=game.camera;
  const base=buildModel({...e.spec,model:before,surface:undefined},'black',true,true);
  const history=[],images={};
  const dbg=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'unreported';
  const stats={gpu,width:r.domElement.width,height:r.domElement.height};
  const frame=()=>{game.drawBackdrop();return r.domElement.toDataURL()};
  const aim=()=>{
    const from=game.player.eye,b=e.body,dx=b.x-from.x,dz=b.z-from.z;
    game.player.yaw=Math.atan2(-dx,-dz);game.player.pitch=Math.atan2(b.y+.19-from.y,Math.hypot(dx,dz));
  };
  let compared=false;
  for(let i=1;i<=360;i++){
    S.sb.step(1);
    if(!e.alive||e.armed&&e.state!=='dart'&&i>1)throw Error('Invalid encounter '+i+' '+e.state);
    if(i===1||history.at(-1)?.state!==e.state)history.push({i,state:e.state,pulse:e.pulse,armed:e.armed});
    const h=history.at(-1);
    if(i===12 || (i-h.i===(e.state==='dart'?1:8)&&!images[e.state])){
      aim();images[e.state]=frame();
      if(e.state==='windup'||e.state==='dart'){
        const pos=camera.position.clone(),rot=camera.quaternion.clone();
        camera.position.copy(v.group.position).add({x:1.95,y:.7,z:1.65});
        camera.lookAt(v.group.position);r.clear();r.render(game.scene,camera);
        images[e.state+'Side']=r.domElement.toDataURL();
        camera.position.copy(pos);camera.quaternion.copy(rot);
      }
      if(!compared&&i>=12){
        compared=true;
        const b=base.group,a=v.group;
        b.position.copy(a.position);b.quaternion.copy(a.quaternion);b.scale.copy(a.scale);
        a.parent.add(b);a.visible=false;
        images.base=frame();b.visible=false;a.visible=true;
        const eye=camera.position.clone();
        camera.position.x+=15;camera.lookAt(a.position);
        r.clear();r.render(game.scene,camera);images.far=r.domElement.toDataURL();
        camera.position.copy(eye);aim();game.drawBackdrop();
        stats.dist=camera.position.distanceTo(a.position);stats.fov=camera.fov;
        b.removeFromParent();
      }
    }
  }
  if(!['move','windup','dart','recover'].every(s=>images[s])||history.at(-1).state!=='move')throw Error(JSON.stringify(history));
  if (!history.every(h=>h.armed===(h.state==='dart')))throw Error('Unexpected armed state');
  return {images,history,stats};
}
