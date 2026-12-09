// True IndexedDB autosave on a pre-Journey v53 build -> real Continue in the Journey build.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:540}});
const old=(process.env.ROOTS_PRE_JOURNEY_URL||'http://127.0.0.1:4223/');
const next=(process.env.ROOTS_JOURNEY_URL||'http://127.0.0.1:4224/');
const seed='?test&seed=F6AAAAAB&v=53';
async function open(url){await page.goto(url+seed);await page.waitForFunction(()=>S?.game?.floors.has(0),null,{timeout:150000});}
async function resume(id){
  await page.reload();await page.locator('#continue-run').click({timeout:90000});await page.waitForFunction(id=>S.game.runId===id,id,{timeout:90000});
}
try{
  await open(old);await page.locator('#play').click();
  const prior=await page.evaluate(async ()=>{
    const {IndexedDbRunStore}=await import('/src/save/run-store.ts');
    const g=S.game,t=g.dw.terrain,d=t.biomes.outerLandmarks.desert;
    if(d.reward||g.rng.genVersion!==53)throw Error('Expected old unmodified castle');
    const c=g.chests.find(c=>c.spec.outerId==='desert:outer-0');
    g.paused=true;g.frame=()=>{};g.openChest(c,c.spec.keys);
    const anchor=d.chests.find(p=>p.id==='desert:gallery-4');
    const pose=[anchor.x-2+0.5,t.surfaceY+anchor.d,anchor.z+1+0.5];
    g.teleport(...pose);
    for(let i=0;i<110;i++)g.step(1/120);
    if(g.hud.bannerOpen)g.hud.confirmBanner();
    if(!g.runSave.saveNow(g))throw Error('Old save refused '+JSON.stringify(g.calmView()));
    await g.runSave.flush();
    const raw=await new IndexedDbRunStore().read();
    return {header:raw.header,bytes:[...raw.bytes],pose};
  });
  await open(next);
  await page.evaluate(async ({header,bytes})=>{
    const {IndexedDbRunStore}=await import('/src/save/run-store.ts');
    if(!await new IndexedDbRunStore().write({header,bytes:new Uint8Array(bytes)}))throw Error('Could not write old native slot');
  },prior);
  await resume(prior.header.runId);
  const restored=await page.evaluate(async ()=>{
    const {boxHits}=await import('/src/physics/voxel-collide.ts');
    const g=S.game,b=g.player.body;
    g.paused=true;g.frame=()=>{};
    const pending=g.pickups.list.filter(q=>q.outerRewardId==='desert:journey'&&!q.taken);
    return {pose:[b.x,b.y,b.z],solid:boxHits(g.solid.bind(g),b.x,b.y,b.z,b.hw,b.h),chest:g.chests.find(c=>c.spec.outerId==='desert:outer-0').opened,
      pending:pending.length,item:g.inventory.has('journey'),award:g.keeper.unlocked('landmark.desert.journey')};
  });
  assert.deepEqual(restored,{pose:prior.pose,solid:false,chest:true,pending:1,item:false,award:false});
  const collected=await page.evaluate(async ()=>{
    const g=S.game,q=g.pickups.list.find(q=>q.outerRewardId==='desert:journey'&&!q.taken);
    const events=[];
    g.bus.on('outerPracticeCollected',{priority:350,source:'journey-qa',fn:({source,item})=>events.push({source,item})});
    if(!g.journeyNeedsClear)throw Error('The saved pose really should overlap the new reward');
    for(let i=0;i<60;i++)g.step(1/120);
    if(g.inventory.has('journey')||events.length)throw Error('A restored overlap should remain unclaimed');
    g.teleport(q.x-2.7,q.y,q.z);
    for(let i=0;i<5;i++)g.step(1/120);
    if(g.journeyNeedsClear)throw Error('Leaving the touch radius must disarm restore protection');
    g.teleport(q.x,q.y,q.z);
    for(let i=0;i<25;i++)g.step(1/120);
    if(g.hud.bannerOpen)g.hud.confirmBanner();
    const count=g.inventory.items.filter(i=>i.def.id==='journey').length;
    const award=g.keeper.unlocked('landmark.desert.journey');
    const snapped=g.snapshot();
    if(!snapped?.story.flags.journeyTaken || !g.runSave.saveNow(g))throw Error('Journey state not saveable '+JSON.stringify(g.calmView()));
    await g.runSave.flush();
    return {count,award,events};
  });
  assert.deepEqual(collected,{count:1,award:true,events:[{source:'desert:journey',item:'journey'}]});
  await resume(prior.header.runId);
  const owned=await page.evaluate(async ()=>{
    const g=S.game;g.paused=true;g.frame=()=>{};
    const has=g.inventory.has('journey'), active=g.stats.get('sandTravel');
    if(!has||g.pickups.list.some(q=>q.outerRewardId==='desert:journey'&&!q.taken))throw Error('Ownership did not survive Continue');
    g.loseItem('journey'); // deliberately test a later consumed/dropped-copy state without clearing its collection record
    if(!g.runSave.saveNow(g))throw Error('Could not save after loss');
    await g.runSave.flush();
    return {has,active};
  });
  await resume(prior.header.runId);
  const consumed=await page.evaluate(()=>({owned:S.game.inventory.has('journey'),
    respawned:S.game.pickups.list.some(q=>q.outerRewardId==='desert:journey'&&!q.taken),
    award:S.game.keeper.unlocked('landmark.desert.journey')}));
  assert.deepEqual(consumed,{owned:false,respawned:false,award:true});
  console.log(JSON.stringify({oldVersion:prior.header.genVersion,restored,collected,owned,consumed}));
}finally{await browser.close();}
