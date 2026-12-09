// Run against an integrated exterior build using npm run dev -- --port 4188 (same worktree).
// The temporary fixture mode only selects the port sampler in a disposable browser; it does not pretend to test saves/locks.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startRecording } from './recording.mjs';
const version=process.env.ROOTS_PORT_QA_VERSION;
const url=(process.env.ROOTS_PORT_QA_URL || 'http://127.0.0.1:4188/')+'?test&seed=F6AAAAAB'+(version?'&v='+version:'');
const fixture=process.argv.includes('--fixture');
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const rec=await startRecording(browser,{feature:'harbour',slug:fixture?'candidate-reef':'integrated-reef',issue:665,url,navigate:false,
  title:'Eight harbour homes and a ray below the landing',description:'Verifies dry berths and chest anchors in the rendered world, then contact and retaliation under water.',
  designDoc:'docs/design/not-built/levels/extra-zones/PORT.md',seed:'F6AAAAAB'});
const errors=[];const page=rec.page;
page.on('pageerror',err=>errors.push(String(err)));
page.on('console',msg=>{if(msg.text().includes('[frame] failed'))errors.push(msg.text());});
try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:180000});
  await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:180000});
  await page.locator('#play').click({timeout:30000});
  const anchors=await page.evaluate(async fixture=>{
    const g=window.S.game,t=g.dw.terrain,b=t.biomes;
    const {createPortVillage}=await import('/src/world/port-village.ts');
    const plan=fixture ? createPortVillage(b.village.x,b.village.z) : b.outerLandmarks?.port;
    if(!plan)throw Error('Missing port plan');
    const {MAT}=await import('/src/content/materials.ts');
    if(fixture){
      b.structures[b.structures.findIndex(s=>s.key==='village')]=plan.structure;
      g.harbour=g.newHarbour(false);
    }
    if(!g.harbour || !g.debugZone('port'))throw Error('port was not activated');
    g.paused=true;g.hands.scene.visible=false;
    const top=t.surfaceY,an=plan.chests;
    const cells=an.map(c=>[c.id,t.block(c.x,top+c.d-1,c.z),t.block(c.x,top+c.d,c.z),t.block(c.x,top+c.d+1,c.z)]);
    if(!cells.every(c=>c[1]===MAT.crate && c[2]===(fixture?0:MAT.chest) && c[3]===0))throw Error(JSON.stringify(cells));
    window.qaPort={vx:b.village.x,vz:b.village.z,s:top,axis:b.coastAxis};
    g.portFittings?.update(b.village.x,b.village.z,t.editVersion);
    return cells;
  },fixture);
  rec.step('Stand on the centre of the public walkway: all eight dry house berths checked in the runtime');
  await page.addStyleTag({content:'body > :not(canvas#game) {visibility:hidden!important}'});
  async function pose(dx,dy,dz,yaw,pitch,name){
    await page.evaluate(({dx,dy,dz,yaw,pitch})=>{
      const g=window.S.game, v=window.qaPort,p=g.player;
      g.teleport(v.vx+.5+v.axis*(dx-.5),v.s+dy,v.vz+dz);
      p.yaw=v.axis*yaw;p.pitch=pitch;g.paused=true;
    },{dx,dy,dz,yaw,pitch});
    await page.waitForTimeout(800);
    await page.waitForFunction(()=>{const g=window.S.game;return g.chunks.prepareBackdrop(g.camera,80);},null,{polling:100,timeout:120000});
    await page.waitForTimeout(450);await rec.shot(name);
  }
  await pose(9,24,51,0.15,-0.44,'village');await pose(-10,3,-10,0.69,-0.27,'berth');
  const metrics=await page.evaluate(async ()=>{
    const g=window.S.game,v=window.qaPort,p=g.player,reef=g.harbour;
    const set=(x,y,z)=>{p.body.x=v.vx+.5+v.axis*(x-.5);p.body.y=v.s+y;p.body.z=v.vz+z;p.invulnT=0;};
    const ray=()=>g.enemies.list.find(e=>e.def==='harbour-ray'&&e.alive&&!e.hidden);
    set(46,3,-15); const hp=p.hp; for(let n=0;n<180;n++)reef.update(1/60,p.body,p.body.h);
    if(!ray() || hp!==p.hp)throw Error('No safe encounter on dock');
    const e=ray();set(.5+v.axis*(e.body.x-v.vx-.5),e.body.y-v.s-0.8,e.body.z-v.vz);
    const tic=performance.now();
    for(let n=0;n<80;n++)reef.update(1/60,p.body,p.body.h);
    const wetMs=(performance.now()-tic)/80;
    if(p.hp>=hp)throw Error('No underwater contact damage: '+JSON.stringify([hp,p.hp,reef.mode,e.body,p.body]));
    const {intentFromStats}=await import('/src/combat/intents.ts');
    const spec=intentFromStats(g.stats.all,'negative');
    const from=p.eye.clone().set(e.body.x,e.body.y+0.2,e.body.z+2.5);
    const dir=from.clone().set(0,0,-1), inherit=from.clone().set(0,0,0);
    for(let i=0;i<30 && e.alive && !e.hidden;i++) {
      g.intents.fire({...spec,tags:new Set(spec.tags)},from,dir,inherit);
      for(let n=0;n<40;n++) g.intents.update(1/60);
    }
    if(e.alive&&!e.hidden)throw Error('No underwater projectile resolved the encounter');
    reef.update(1/60,p.body,p.body.h); if(ray())throw Error('Ray still present');
    set(-1000,3,-150);const start=performance.now();
    for(let n=0;n<6000;n++)reef.update(1/60,p.body,p.body.h);
    return {before:hp,after:p.hp,wetMs,idleMs:(performance.now()-start)/6000};
  });
  assert.equal(errors.length,0,errors.join('; '));rec.step('Safe on dry dock; underwater contact hits player, actual negative projectiles resolve the reef encounter');
  await rec.finish({result:'pass',run:{mode:fixture?'isolated sampler; chest runtime not tested':'integrated',anchors,metrics}});console.log(JSON.stringify({dir:rec.dir,metrics}));
}catch(e){await rec.finish({result:'fail',failure:String(e)+' '+errors.join('; ')});throw e;}finally{await browser.close();}
