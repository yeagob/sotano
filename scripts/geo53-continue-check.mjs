// Store an actual v52 outing, then load the current build's default v53 URI and use its real Continue button.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const root=process.env.ROOTS_GEO_URL || 'http://127.0.0.1:4193/';
try{
  await page.goto(root+'?test&seed=F6AAAAAB&v=52');
  await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:180000});
  await page.locator('#play').click({timeout:30000});
  const old=await page.evaluate(async ()=>{
    const g=window.S.game,t=g.dw.terrain,v=t.biomes.village;
    g.paused=true;g.teleport(v.x+.5,t.surfaceY+3.01,v.z+.5);
    for(let i=0;i<80;i++)g.step(1/120);
    const {MAT}=await import('/src/content/materials.ts');
    g.world.set(v.x+2,t.surfaceY+5,v.z+2,MAT.brick);
    if(!g.runSave.saveNow(g))throw Error('Legacy checkpoint refused '+JSON.stringify(g.calmView()));
    await g.runSave.flush();const saved=await g.runSave.savedRun();
    return {id:saved.header.runId,version:saved.header.genVersion,east:v.x>t.cx};
  });
  assert.equal(old.version,52);assert.equal(old.east,true);
  await page.goto(root+'?test&seed=F6AAAAAB');
  await page.waitForFunction(()=>window.S?.game?.rng.genVersion===53,null,{timeout:120000});
  await page.locator('#continue-run').click({timeout:120000});
  await page.waitForFunction(id=>window.S?.game?.runId===id,old.id,{timeout:120000});
  const resumed=await page.evaluate(async ()=>{
    const {MAT}=await import('/src/content/materials.ts');
    const g=window.S.game,t=g.dw.terrain,v=t.biomes.village;
    const exportRecord=await g.runSave.savedRun();
    return {version:g.rng.genVersion,exportGen:exportRecord.header.genVersion,east:v.x>t.cx,
      edited:g.world.get(v.x+2,t.surfaceY+5,v.z+2)===MAT.brick, position:Math.abs(g.player.body.x-v.x-.5)<.2};
  });
  assert.deepEqual(resumed,{version:52,exportGen:52,east:true,edited:true,position:true});
  console.log(JSON.stringify({old,resumed}));
}finally{await browser.close();}
