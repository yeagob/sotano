// End to end against the integrated game only. Reaching the point of interest uses placement;
// no reward, damage result, snapshot, storage write, restored actor or saved flag is fabricated.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage();
const version=process.env.ROOTS_PORT_QA_VERSION;
const url=(process.env.ROOTS_PORT_QA_URL || 'http://127.0.0.1:4191/')+'?test&seed=F6AAAAAB'+(version?'&v='+version:'');
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
try{
  await page.goto(url);await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:180000});
  await page.locator('#play').click({timeout:30000});
  const evidence=await page.evaluate(async ()=>{
    const g=window.S.game,t=g.dw.terrain,b=t.biomes, v=b.village,p=g.player,reef=g.harbour;
    const sel=()=>g.enemies.list.find(e=>e.def==='harbour-ray'&&e.alive&&!e.hidden);
    if(!reef)throw Error('integrated harbour missing');
    const q=g.pickups.list.find(q=>q.item?.id==='freediving'&&!q.taken);
    if(!q)throw Error('fixed source missing');
    g.paused=true;g.teleport(q.x,q.y,q.z);g.touchPickups();
    if(!q.taken||!g.inventory.has('freediving'))throw Error('pickup failed');
    g.teleport(v.x+.5+t.biomes.coastAxis*45,t.surfaceY-3.1,v.z-14.5);
    for(let i=0;i<60;i++)reef.update(1/60,p.body,p.body.h);
    const e=sel();if(!e)throw Error('ray did not spawn');
    const {intentFromStats}=await import('/src/combat/intents.ts');
    const spec=intentFromStats(g.stats.all,'negative');
    const from=p.eye.clone().set(e.body.x,e.body.y+.2,e.body.z+1.25);
    g.teleport(e.body.x,e.body.y-.8,e.body.z+1.25);
    for(let i=0;i<35&&e.alive&&!e.hidden;i++){
      g.intents.fire({...spec,tags:new Set(spec.tags)},from,from.clone().set(0,0,-1),from.clone().set(0,0,0));
      for(let f=0;f<80;f++)g.intents.update(1/60);
    }
    if(e.alive&&!e.hidden)throw Error('combat did not resolve: '+JSON.stringify({hp:e.hp,alive:e.alive,from:[from.x,from.y,from.z],pos:[e.body.x,e.body.y,e.body.z]}));
    reef.clear(); // direct realm-exit path, with no simulation tick between the final hit and clear
    if(JSON.stringify(reef.snapshot())!=='[0]')throw Error('missing spent after actual fight');
    g.teleport(v.x+.5,t.surfaceY+3.01,v.z+.5);
    for(let n=0;n<150;n++)g.simulate(1/60);
    if(g.hud.bannerOpen)g.hud.confirmBanner(); // acknowledge the practice just picked up, as on a click
    if(!g.runSave.saveNow(g)){
      const {calmRefusal}=await import('/src/save/run-calm.ts');throw Error('save refused: '+calmRefusal(g.calmView()));
    }
    await g.runSave.flush(); const stored=await g.runSave.savedRun();
    if(!stored)throw Error('checkpoint not durable');
    return {extra:stored.extra.harbourSpent,version:stored.header.genVersion,runId:stored.header.runId};
  });
  assert.deepEqual(evidence.extra,[0]);
  await page.reload();await page.locator('#continue-run').click({timeout:120000});
  await page.waitForFunction(id=>{const g=window.S?.game;return g?.runId===id && g.inventory.has('freediving');},evidence.runId,{timeout:120000});
  const resumed=await page.evaluate(()=>{
    const g=window.S.game,t=g.dw.terrain,v=t.biomes.village,r=g.harbour;
    if(!r)throw Error('no restored reef');
    const ids=r.snapshot();g.paused=true;const p=g.player,live=()=>g.enemies.list.some(e=>e.def==='harbour-ray'&&e.alive&&!e.hidden);
    const q=g.pickups.list.filter(q=>q.item?.id==='freediving'&&!q.taken).length;
    g.teleport(v.x+.5+t.biomes.coastAxis*45,t.surfaceY-3.1,v.z-14.5);
    for(let n=0;n<120;n++)r.update(1/60,p.body,p.body.h);
    const north=live();
    g.teleport(v.x+.5+t.biomes.coastAxis*45,t.surfaceY-3.1,v.z+15.5);
    for(let n=0;n<120;n++)r.update(1/60,p.body,p.body.h);
    return {spent:ids,north,south:live(),uncollected:q,breath:g.stats.get('breath')};
  });
  assert.deepEqual(resumed,{spent:[0],north:false,south:true,uncollected:0,breath:32});
  assert.equal(errors.length,0,errors.join('; '));console.log(JSON.stringify({version:evidence.version,...resumed}));
}finally{await browser.close();}
