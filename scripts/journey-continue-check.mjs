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
    return {has,active};
  });
  const rebuilt = await page.evaluate(async () => {
    const { MAT, AIR } = await import('/src/content/materials.ts');
    const { ExceptionKind } = await import('/src/sky/types.ts');
    const g = S.game, t = g.dw.terrain, p = g.player;
    const pose = [137.5, 177, 1531.5], step = [140, 177, 1531], neighbor = [141, 177, 1531];
    g.teleport(...pose);
    p.yaw = 0; p.pitch = -Math.PI / 2;
    const native = () => g.desertDune(g.solid.bind(g));
    if (!native()?.dune(...step) || !native()?.dune(...neighbor)) throw Error('Expected two adjoining natural dune cells');
    if (!g.breakBlock(...step, 'intent', 'journey-qa', false) || g.dw.get(...step) !== AIR)
      throw Error('Normal Game break did not remove the front of the dune');
    // Stage a real placement ray (and its usual click edge) above the mined cell.
    p.hand = [MAT.sand]; g.camera.position.set(step[0] + .5, step[1] + 1.65, step[2] + .5);
    const input = g.input;
    g.input = { hit: action => action === 'place', hitBy: () => 'mouse' };
    try { g.tryPlace(); } finally { g.input = input; }
    p.pitch = 0;
    const [x, y, z] = step;
    const placed = t.exportEdits().some(e => e.kind === ExceptionKind.Placed && e.m === MAT.sand &&
      e.chunk.join() === [x >> 4, y >> 4, z >> 4].join() && e.li === (x & 15) + 16 * ((y & 15) + 16 * (z & 15)));
    if (p.hand.length || g.dw.get(...step) !== MAT.sand || t.base(...step) !== MAT.sand || !placed)
      throw Error('Expected a real same-material placement in the original sand cell');
    const runtime = { sand: native().sand(...step), dune: native().dune(...step), neighbor: native().dune(...neighbor) };
    for (let i = 0; i < 16; i++) g.step(1 / 120);
    if (!g.runSave.saveNow(g)) throw Error('Could not save edited dune ' + JSON.stringify(g.calmView()));
    await g.runSave.flush();
    return { pose, step, neighbor, runtime, placed };
  });
  assert.deepEqual(rebuilt.runtime, { sand: true, dune: false, neighbor: true });
  await resume(prior.header.runId);
  const restaged = await page.evaluate(({ step, neighbor }) => {
    const g = S.game, p = g.player, b = p.body;
    g.paused = true; g.frame = () => {}; g.input.engaged = true;
    const native = g.desertDune(g.solid.bind(g));
    return { pose: [b.x, b.y, b.z], sand: native.sand(...step), dune: native.dune(...step), neighbor: native.dune(...neighbor) };
  }, rebuilt);
  assert.deepEqual(restaged, { pose: rebuilt.pose, sand: true, dune: false, neighbor: true });
  await page.keyboard.down('d');
  const drive = await page.evaluate(async () => {
    const g = S.game, b = g.player.body; let top = b.y, advanced = false, didGlide = false;
    for (let i = 0; i < 140; i++) {
      g.input.poll(1 / 120); g.step(1 / 120);
      top = Math.max(top, b.y); advanced ||= b.x > 139; didGlide ||= g.player.sandGliding;
    }
    return { top, x: b.x, advanced, didGlide };
  });
  await page.keyboard.up('d');
  assert.ok(drive.advanced && drive.didGlide && drive.x < 140 && drive.top < 177.1, JSON.stringify(drive));

  await page.evaluate(async () => {
    const g = S.game;
    g.loseItem('journey'); // deliberately test a later consumed/dropped-copy state without clearing its collection record
    if(!g.runSave.saveNow(g))throw Error('Could not save after loss');
    await g.runSave.flush();
  });
  await resume(prior.header.runId);
  const consumed=await page.evaluate(()=>({owned:S.game.inventory.has('journey'),
    respawned:S.game.pickups.list.some(q=>q.outerRewardId==='desert:journey'&&!q.taken),
    award:S.game.keeper.unlocked('landmark.desert.journey')}));
  assert.deepEqual(consumed,{owned:false,respawned:false,award:true});
  console.log(JSON.stringify({oldVersion:prior.header.genVersion,restored,collected,owned,rebuilt,restaged,drive,consumed}));
}finally{await browser.close();}
