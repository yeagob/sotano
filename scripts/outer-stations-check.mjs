// Run against an ordinary development URL. Spawn only shortcuts the long hike; it never creates stations or changes terrain.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { startRecording } from './recording.mjs';

const root=process.env.ROOTS_STATION_URL || 'http://127.0.0.1:4215/';
const seed='S2AA-AABL';
const address=(g)=>root+'?seed='+seed+(g?('&v='+g):'');
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const boot=(p)=>p.waitForFunction(()=>window.S?.game?.hud && !document.getElementById('loading')?.classList.contains('loading'),null,{timeout:120_000});

async function aim(page, a, half, kind, stocking, press = null) {
  return page.evaluate(async ({a,half,kind,stocking,press})=>{
    const g=S.game,p=g.player,Y=g.dw.terrain.surfaceY+a.d;
    const {raycastVoxels}=await import('/src/physics/raycast.ts');
    const {PARTS}=await import('/src/content/parts.ts');
    const {MAT}=await import('/src/content/materials.ts');
    const tx=a.x+half,tz=a.z,tY=Y+0.58,material=a.kind==='laboratory'?MAT.alembic:MAT.kitchen;
    const ray=(x,y,z,look)=>{
      const dx=tx+.5-x,dy=tY-y-p.eyeHeight,dz=tz+.5-z;
      const hit=raycastVoxels((a,b,c)=>g.solid(a,b,c),x,y+p.eyeHeight,z,dx,dy,dz,g.stats.get('reach'));
      return look?{yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))}:hit?.x===tx&&hit.y===Y&&hit.z===tz;
    };
    const vecs=kind==='show'?[[0,2.25],[0,2],[0,1.6],[0,1.25],[0,1],[-1.45,1.7],[1.45,1.7],[0,-1.25],[0,-1],[-1.25,0],[1.25,0],[-1,0],[1,0]]:
      [[0,1.65],[0,1.25],[0,1],[0,1.95],[0,-1.6],[-1.6,0],[1.6,0],[0,-1],[-1,0],[1,0],[-1.2,1.2],[1.2,1.2]];
    const choices=[];
    for(const [dx,dz] of vecs)for(const y of [Y,Y-1,Y+1]){
      const x=tx+.5+dx,z=tz+.5+dz,xi=Math.floor(x),zi=Math.floor(z);
      if(g.solid(xi,y-1,zi)&&!g.solid(xi,y,zi)&&!g.solid(xi,y+1,zi)&&!g.world.elemAt(xi,y,zi)&&ray(x,y,z,false))choices.push([x,y,z]);
    }
    const selected=choices[0]; if(!selected)throw Error('No near standing sight line '+a.id+':'+half);
    const [x,y,z]=selected;
    p.spawnAt(x,y,z);p.body.onGround=true;
    const look=ray(x,y,z,true);
    p.yaw=look.yaw;p.pitch=look.pitch;g.polarity='positive';g.hud.setPolarity('positive');
    p.fireCooldown=0;
    if(stocking){p.hand=[];p.gain(PARTS[0]); }
    const got=g.world.get(tx,Y,tz); if (got!==material) throw Error('Wrong physical material '+a.id+':'+got);
    g.drawBackdrop();
    // Give the native input one frame at the verified pose; no restored save or collision is simulated.
    if (press === 'place') {
      g.input.mousePressed.add(2);
      try { g.tryPlace(); }
      finally { g.input.mousePressed.delete(2); }
    } else if (press === 'cast') {
      g.input.mouse.add(0);
      try { g.fire(); }
      finally { g.input.mouse.delete(0); }
      for (let n=0;n<45;n++)g.intents.update(1/120);
    }
    return {from:selected,to:[tx,Y,tz],material};
  }, {a,half,kind,stocking,press});
}

async function worldShot(rec, name) {
  // Ensure the near masonry has arrived after the long test-only move. Then record the real world pass before the HUD/hands.
  await rec.page.waitForFunction(()=>S.game.chunks.prepareBackdrop(S.game.camera,20),null,{timeout:60_000});
  const data=await rec.page.evaluate(()=>{
    const g=S.game,r=g.renderer,render=r.render.bind(r);
    let frame;
    r.render=(scene,camera)=>{
      render(scene,camera);
      if(scene===g.scene) frame=r.domElement.toDataURL('image/png').split(',')[1];
    };
    try { g.drawBackdrop(); return frame; }
    finally { r.render=render; }
  });
  const dir=join(rec.dir,'world');
  await mkdir(dir,{recursive:true});
  await writeFile(join(dir,name+'.png'),Buffer.from(data,'base64'));
}

async function checkpoint(page, expectedGen) {
  const s=await page.evaluate(async ()=>{
    const g=S.game;
    if(!g.runSave.saveNow(g)){
      const {calmRefusal}=await import('/src/save/run-calm.ts');
      throw Error('Save refused: '+calmRefusal(g.calmView()));
    }
    await g.runSave.flush();
    const s=await g.runSave.savedRun();
    return {id:s.header.runId,gen:s.header.genVersion,player:s.player,labs:s.things.labs,kitchens:s.things.kitchens,terrain:s.world.terrain};
  });
  assert.equal(s.gen,expectedGen);
  return s;
}

async function continueGame(p, saved) {
  await p.reload({waitUntil:'domcontentloaded'});
  await boot(p);
  await p.evaluate(()=>{ S.game.simulate=()=>{}; });
  await p.locator('#continue-run').click({timeout:90_000});
  await p.waitForFunction(id=>S.game.runId===id && S.game.hud.menu.started,saved.id,{timeout:120_000});
}
async function exportSave(p) {
 const file=p.waitForEvent('download',{timeout:45_000});
 await p.locator('#save-export').evaluate(b=>b.click());
 return readFile(await (await file).path());
}

try {
 const rec=await startRecording(browser, {feature:'outer-stations',slug:'native-eight-g54',issue:699,seed,url:address(),navigate:false,
   title:'The eight native outer landmark stations in G54',description:'Hands use the stock cookfire and laboratory mechanics. Spawn shortcuts only the long walks.'});
 const pg=rec.page,errors=[];
 pg.on('pageerror',e=>errors.push(String(e)));
 let plans, saved;
 const evidence=[];
 try {
  await pg.goto(address(),{waitUntil:'domcontentloaded'});
  await boot(pg);
  await pg.locator('#play').click({timeout:90_000});
  await pg.waitForFunction(()=>S.game.hud.menu.started);
  plans=await pg.evaluate(()=>{
    const g=S.game;return Object.values(g.dw.terrain.biomes.outerLandmarks).flatMap(plan=>plan.stations);
  });
  assert.equal(plans.length,8);
  for(const a of plans){
   rec.step('Visit '+a.id+' and interact with its real voxel');
   await aim(pg,a,a.kind==='laboratory'?1:0,'show',false);
   if (evidence.length === 0) await pg.waitForTimeout(1800); // settle the normal first-surface arrival effects
   await worldShot(rec,a.id.replace(':','-'));
   await rec.shot(a.id.replace(':','-'));
   const prep=await aim(pg,a,a.kind==='laboratory'?1:0,'show',true,'place');
   const y=prep.to[1];
   const status=async () => pg.evaluate(({a,y})=>{
     const g=S.game,key=g.world.damageKey(a.x,y,a.z), kitchen=g.kitchens.get(key), lab=g.labs.get(key);
     const potion=g.pickups.list.find(q=>q.type==='flask'&&q.x===a.x+1.5&&q.z===a.z+.5)?.carried?.potion;
     return {kitchen:kitchen?.cooks??null,brews:lab?.brews??null,bulb:lab?.bulb.map(p=>p.id)??null,key,active:g.player.active?.potion??null,potion:potion??null};
   },{a,y});
   const first=await status();
   if(a.kind==='kitchen'){
     assert.equal(first.kitchen,2,a.id+JSON.stringify(first));
     assert.equal(first.active,'meal-small',a.id);
     evidence.push({id:a.id,prep,...first});
   }else{
     assert.deepEqual(first.bulb,['doubt.flesh'],a.id+JSON.stringify(first));
     await pg.waitForFunction(()=>!S.game.hands.holding,null,{timeout:12_000});
     const shot=await aim(pg,a,0,'action',false,'cast');
     const after=await status();
     assert.equal(after.brews,2,a.id);
     assert.deepEqual(after.bulb,[],a.id);
     assert.ok(after.potion,a.id+' flask on the right half');
     evidence.push({id:a.id,prep,shot,...after});
   }
   console.log(JSON.stringify(evidence.at(-1)));
  }
  const portLab=plans.find(a=>a.id==='port:laboratory');
  await aim(pg,portLab,1,'action',true,'place');
  await pg.waitForTimeout(650);
  saved=await checkpoint(pg,54);
  const aLabs=saved.labs.filter(l=>l.at<0), aKits=saved.kitchens.filter(k=>k.at<0);
  assert.equal(aLabs.length,4); assert.equal(aKits.length,4);
  assert.equal(aLabs.filter(l=>l.brews===2).length,4);
  assert.equal(aKits.filter(k=>k.cooks===2).length,4);
  assert.deepEqual(aLabs.flatMap(l=>l.bulb),[{part:'doubt.flesh'}]);
  rec.step('Reload and use the real Continue button; every station persists its own charges and ingredients');
  await continueGame(pg,saved);
  const retained=await pg.evaluate(()=>{
    const g=S.game;return {labs:[...g.labs].filter(([key])=>key<0).map(([at,l])=>({at,brews:l.brews,bulb:l.bulb.map(p=>({part:p.id}))})),kitchens:[...g.kitchens].filter(([key])=>key<0).map(([at,k])=>({at,cooks:k.cooks}))};
  });
  assert.deepEqual(retained.labs,aLabs);
  assert.deepEqual(retained.kitchens,aKits);
  assert.deepEqual(errors,[]);
  await rec.finish({result:'pass',run:{gen:54,evidence,retained}});
 } catch(e){await rec.finish({result:'fail',failure:e.stack || String(e),run:{evidence}});throw e;}
 const legacy=await startRecording(browser, {feature:'outer-stations',slug:'g53-same-pose',issue:699,seed,url:address(53),navigate:false,
   title:'G53 retains an old pose at the future station cell',description:'An actual saved game on the old pier sees the old terrain; Continue and transfer do not promote it to G54.'});
 try{
   const p=legacy.page, a=plans.find(a=>a.id==='port:kitchen');
   await p.goto(address(53),{waitUntil:'domcontentloaded'});
   await boot(p);
   await p.locator('#play').click({timeout:90_000});
   await p.waitForFunction(()=>S.game.hud.menu.started);
   const before=await p.evaluate(a=>{
     const g=S.game,Y=g.dw.terrain.surfaceY+a.d;
     if(g.solid(a.x,Y,a.z)||g.solid(a.x,Y+1,a.z)||!g.solid(a.x,Y-1,a.z))throw Error('old pose not available');
     g.player.spawnAt(a.x+.5,Y,a.z+.5);g.player.body.onGround=true;g.player.yaw=.4;
     return {gen:g.rng.genVersion,cell:g.world.get(a.x,Y,a.z),west:g.dw.terrain.biomes.coastAxis};
   },a);
   assert.deepEqual(before,{gen:53,cell:0,west:-1});
   await p.waitForTimeout(350);
   const old=await checkpoint(p,53), raw=await exportSave(p);
   assert.equal(old.labs.filter(s=>s.at<0).length+old.kitchens.filter(s=>s.at<0).length,0);
   legacy.step('Continue in the latest build at the prospective kitchen position, with no change of pose');
   await continueGame(p,old);
   const resumed=await p.evaluate(a=>{
     const g=S.game,b=g.player.body,Y=g.dw.terrain.surfaceY+a.d;
     return {gen:g.rng.genVersion,pose:[b.x,b.y,b.z,g.player.yaw],cell:g.world.get(a.x,Y,a.z),west:g.dw.terrain.biomes.coastAxis};
   },a);
   const goal={...before,pose:[old.player.x,old.player.y,old.player.z,old.player.yaw]};
   assert.deepEqual(resumed,goal);
   await legacy.shot('historical-continue');
   const check=await browser.newContext({viewport:{width:980,height:600}});
   try{
     const q=await check.newPage();
     await q.goto(address(),{waitUntil:'domcontentloaded'});
     await boot(q);
     await q.locator('input[accept*="rootsave"]').setInputFiles({name:'g53-exact-pose.rootsave',mimeType:'application/octet-stream',buffer:raw});
     await q.evaluate(()=>{ S.game.simulate=()=>{}; });
     await q.waitForFunction(id=>S.game.runId===id && S.game.hud.menu.started,old.id,{timeout:120_000});
     const imported=await q.evaluate(a=>{
       const g=S.game,b=g.player.body,Y=g.dw.terrain.surfaceY+a.d;
       return {gen:g.rng.genVersion,pose:[b.x,b.y,b.z,g.player.yaw],cell:g.world.get(a.x,Y,a.z),west:g.dw.terrain.biomes.coastAxis};
     },a);
     assert.deepEqual(imported,goal);
   }finally{ await check.close(); }
   await legacy.finish({result:'pass',run:resumed});
   console.log(JSON.stringify({g54:evidence.length,persistedLab:4,persistedKitchen:4,legacy:resumed,recordings:[rec.dir,legacy.dir]}));
 } catch(e){await legacy.finish({result:'fail',failure:e.stack||String(e)});throw e;}
}finally{await browser.close();}
