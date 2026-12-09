// Developer QA against the ordinary title URL (no test-bench flag or synthetic save).
// Start Vite, then: node scripts/title-lighting-check.mjs [--desktop|--mobile]
// MENU_TEST_URL can point at a different dev port. Recordings go to .local/recordings.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startRecording} from './recording.mjs';
const seed='S2AA-AABL';
const local=process.env.MENU_TEST_URL || 'http://127.0.0.1:4211/';
const version=process.env.MENU_EXPECT || 'candidate';
const suite=process.env.MENU_TEST_PRODUCTION ? ['https://theroots.localplayer.dev/',local] : [local];
const modes=process.argv.includes('--mobile')?[true]:process.argv.includes('--desktop')?[false]:[false,true];
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ready=page=>page.waitForFunction(()=>window.S?.game?.roomLight&&!window.S.game.chunks.busy,null,{timeout:180000});
async function probe(url,mobile){
 const fixed=new URL(url);fixed.searchParams.set('seed',seed);
 const kind=url===local?'develop':'production';
 const rec=await startRecording(browser, {
  feature:'menu-lighting', slug:[version,kind,mobile?'mobile':'desktop'].join('-'), issue:680, seed,
  url:fixed.href, viewport:mobile?{width:740,height:400}:{width:1160,height:650}, navigate:false,
  title:'New Game title view versus the started view at the same camera pose',
  description:'Records the untouched loading/title screen and the real Play button. The comparison samples both rendered world frames at the same seed, position, direction and world time.',
  designDoc:'docs/art/LIGHTING.md',
 });
 const pg=rec.page;
 const errors=[];
 pg.on('pageerror', e=>errors.push(String(e)));
 try{
  if(mobile){
   const cdp=await rec.context.newCDPSession(pg);
   await cdp.send('Emulation.setDeviceMetricsOverride',{width:740,height:400,deviceScaleFactor:1,mobile:true,screenOrientation:{type:'landscapePrimary',angle:90}});
   await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  }
  rec.step('Cold-load the game from the standard entry');
  await pg.goto(fixed.href,{waitUntil:'domcontentloaded',timeout:45000});
  await ready(pg);
  const title=await pg.locator('#play').innerText({timeout:30000});
  rec.element('menu-button',title);
  rec.step('Capture the untouched title and frozen world');
  await rec.shot('title');
  const menu=await pg.evaluate(()=>{
   const g=S.game,p=g.player;
   const body=p.body, hud=g.hud.menu;
   const original=g.renderer.render.bind(g.renderer), origSim=g.simulate.bind(g);
   let awaiting=false, sample;
   const state=()=>({
    gen:g.rng.genVersion, time:g.time, firstInput:g.input.playing, started:hud.started, room:g.room,
    simFrame:g.simFrame, pose:[...g.camera.position.toArray(),...g.camera.quaternion.toArray()],feet:[body.x,body.y,body.z],cameraFov:g.camera.fov,
    ambient:g.roomLight.uMood.x,lit:g.roomLight.uOn.value,visibleSources:g.roomLight.uOn.value?g.roomLight.uSources.filter(k=>k.w>0).length:0,
    heldRooms:g.roomLight.uSpans.filter(k=>k.y>k.x).length, open:g.doors.list.filter(d=>d.open===1).map(d=>d.id),
    rightMenu:document.querySelector('.panel-menu').getBoundingClientRect().right / window.innerWidth,
   });
   g.renderer.render=(world,camera)=>{
    original(world,camera);
    if (!awaiting || world!==g.scene) return;
    awaiting=false;
    const gl=g.renderer.getContext(), w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const pixels=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    let red=0,green=0,blue=0,warm=0,n=0;
    for(let y=Math.floor(h*.12);y<h*.86;y+=4)for(let x=Math.floor(w*.12);x<w*.86;x+=4){
      const i=(y*w+x)*4,r=pixels[i],gg=pixels[i+1],b=pixels[i+2];
      red+=r;green+=gg;blue+=b; warm+=r>b+28&&r>gg+10?1:0;n++;
    }
    sample={rgb:[red/n,green/n,blue/n],warm:warm/n};
   };
   globalThis.menuLightPair={
    state,
    pick:()=>{awaiting=true; sample=null; g.drawBackdrop(); return {...state(),sample};},
    freeze:()=>{g.simulate=()=>origSim(0);},
    restore:()=>{g.simulate=origSim;g.renderer.render=original;},
   };
   return globalThis.menuLightPair.pick();
  });
  assert.equal(menu.time,0);
  assert.equal(menu.started,false);
  assert.equal(menu.simFrame,0);
  assert.ok(menu.open.length > 0);
  assert.ok(menu.rightMenu > .90);
  if (version === 'candidate') assert.equal(menu.lit,1);
  assert.equal(await pg.evaluate(async ()=>await S.game.runSave.savedRun()),null);
  await pg.evaluate(()=>globalThis.menuLightPair.freeze());
  rec.step('Press the real New Game button; hold the comparison at its first world time');
  await pg.locator('#play').click({timeout:30000});
  await pg.waitForFunction(()=>window.S?.game?.hud.menu.started,null,{timeout:60000});
  const play=await pg.evaluate(()=>globalThis.menuLightPair.pick());
  await rec.shot('same-view-play');
  await pg.evaluate(()=>globalThis.menuLightPair.restore());
  assert.equal(play.time,menu.time);
  assert.deepEqual(play.feet,menu.feet);
  assert.deepEqual(play.pose,menu.pose);
  assert.equal(menu.cameraFov,play.cameraFov);
  assert.deepEqual(menu.open,play.open);
  assert.equal(play.started,true);
  assert.ok(play.lit===1&&play.visibleSources>0);
  assert.deepEqual(errors,[]);
  if(version==='candidate'){
   assert.equal(menu.lit,play.lit);
   assert.equal(menu.heldRooms,play.heldRooms);
   assert.equal(menu.visibleSources,play.visibleSources);
   assert.equal(menu.ambient,play.ambient);
   assert.ok(menu.sample.rgb.every((v,i)=>Math.abs(v-play.sample.rgb[i])<2.8));
  } else assert.equal(menu.lit,0);
  const resume = version === 'candidate' && kind === 'develop' ? await resumeProbe(rec, errors) : null;
  console.log(JSON.stringify({kind,mobile,menu,play,resume,metadata:rec.dir}));
  await rec.finish({result:'pass',run:{menu,play,resume}});
 }catch(e){ await rec.finish({result:'fail',failure:e.stack || String(e)}); throw e; }
}

function colors(canvas) {
  if (canvas.id === 'game') {
    window.S.game.drawBackdrop();
    const copy=document.createElement('canvas');
    copy.width=canvas.width;copy.height=canvas.height;
    copy.getContext('2d').drawImage(canvas,0,0);
    canvas=copy;
  }
  const {width:w,height:h}=canvas;
  const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
  let r=0,g=0,b=0,n=0;
  for(let y=Math.floor(h*.12);y<h*.86;y+=4)for(let x=Math.floor(w*.12);x<w*.86;x+=4){
    const i=(y*w+x)*4;r+=pixels[i];g+=pixels[i+1];b+=pixels[i+2];n++;
  }
  return [r/n,g/n,b/n];
}

async function resumeProbe(rec, errors) {
  const page=rec.page;
  rec.step('Record an actual calm checkpoint at a different safe viewpoint; freeze the play clock for comparison');
  const saved=await page.evaluate(async ()=>{
    const g=S.game,p=g.player,b=p.body;
    g.paused=true;g.simulate=()=>{};
    // Only the test position changes: no saved flags, light source, door or outcome is fabricated.
    const options=[[2,0],[0,2],[-2,0],[0,-2],[1,1]];
    const spot=options.map(([dx,dz])=>[Math.floor(b.x)+dx,Math.floor(b.y),Math.floor(b.z)+dz])
      .find(([x,y,z])=>g.solid(x,y-1,z)&&!g.solid(x,y,z)&&!g.solid(x,y+1,z));
    if(!spot)throw Error('No safe different viewpoint in the title room');
    p.spawnAt(spot[0]+.5,spot[1],spot[2]+.5);p.yaw=Math.PI-.18;p.pitch=.02;p.body.onGround=true;
    if(!g.runSave.saveNow(g)){
      const {calmRefusal}=await import('/src/save/run-calm.ts');
      throw Error('Save refused: '+calmRefusal(g.calmView()));
    }
    await g.runSave.flush();
    const s=await g.runSave.savedRun();
    return {id:s.header.runId,player:[s.player.x,s.player.y,s.player.z,s.player.yaw,s.player.pitch],header:s.header};
  });
  const pattern=target=>target.searchParams.has('resume-backdrop');
  let release;
  const hold=new Promise(ok=>{release=ok;});
  const seen=page.waitForRequest(request=>new URL(request.url()).searchParams.has('resume-backdrop'),{timeout:120_000});
  async function delay(route) { await hold;await route.continue(); }
  await page.route(pattern,delay);
  await page.reload({waitUntil:'domcontentloaded'});
  rec.step('Hold the child preview; the initial lit frame is still usable');
  try {
    const previewUrl=(await seen).url();
    await page.locator('#continue-run').waitFor({state:'visible',timeout:90_000});
    await page.waitForFunction(()=>window.S?.game?.roomLight?.uOn.value===1);
    assert.equal(await page.locator('#resume-backdrop').count(),0);
    assert.equal(await page.evaluate(()=>S.game.hud.menu.started),false);
    assert.equal(new URL(previewUrl).searchParams.has('seed'),false);
  } finally { release(); }
  await page.locator('#resume-backdrop').waitFor({state:'visible',timeout:120_000});
  await page.unroute(pattern,delay);
  assert.equal(await page.locator('iframe.resume-backdrop-source').count(),0);
  const resumed=await page.locator('#resume-backdrop').evaluate(colors);
  const untouched=await page.evaluate(async()=> {
    const g=S.game,s=await g.runSave.savedRun();return {started:g.hud.menu.started,sim:g.simFrame,header:s.header};
  });
  assert.equal(untouched.started,false);
  assert.equal(untouched.sim,0);
  assert.deepEqual(untouched.header,saved.header);
  rec.step('Copy the authored Continue backdrop without advancing or rewriting its saved run');
  await rec.shot('same-view-continue-menu');
  async function declinePreview(route) { await route.abort(); }
  await page.route(pattern,declinePreview);
  await page.reload({waitUntil:'domcontentloaded'});
  rec.step('Force preview failure; the real Continue button still restores the original checkpoint');
  await page.locator('#continue-run').waitFor({state:'visible',timeout:120_000});
  await page.waitForFunction(()=>window.S?.game?.roomLight?.uOn.value===1);
  assert.equal(await page.locator('#resume-backdrop').count(),0);
  await page.evaluate(()=>{S.game.simulate=()=>{};});
  await page.locator('#continue-run').click({timeout:60_000});
  await page.waitForFunction(id=>S.game.runId===id&&S.game.hud.menu.started,saved.id,{timeout:120_000});
  await page.waitForFunction(()=>!S.game.chunks.busy,null,{timeout:180_000});
  const real=await page.evaluate(()=>{
    const g=S.game,p=g.player;
    return {lit:g.roomLight.uOn.value,pose:[p.body.x,p.body.y,p.body.z,p.yaw,p.pitch]};
  });
  const realRgb=await page.locator('#game').evaluate(colors);
  assert.deepEqual(real.pose,saved.player);
  assert.equal(real.lit,1);
  assert.ok(resumed[0]-resumed[2]>20,'the saved backdrop retains real warm light');
  assert.ok(resumed.every((v,i)=>Math.abs(v-realRgb[i])<15),JSON.stringify({resumed,realRgb}));
  assert.deepEqual(errors,[]);
  await rec.shot('same-view-continue-play');
  await page.unroute(pattern,declinePreview);
  return {saved,previewRgb:resumed,continuedRgb:realRgb};
}

let failed=false;
try{
 for(const url of suite)for(const mode of modes)try{await probe(url,mode);}catch(e){failed=true;console.error(url,mode,String(e));}
}finally{await browser.close();}
if(failed)process.exitCode=1;
