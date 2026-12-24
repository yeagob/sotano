import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';
const seed='S2AA-AABL', server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
await server.listen();
const url=server.resolvedUrls.local[0]+'?test&dailyRoomPreview&lang=es&seed='+seed;
let browser, rec;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']});
  rec=await startRecording(browser,{feature:'daily-reading-room',slug:'dig-and-read',issue:1261,title:'Prototype chamber: excavation and daily panel',description:'Starts a debug run, turns back, digs two soft-earth layers via the game intention handler, enters and reads a synthetic QA panel.',url,seed,designDoc:'docs/design/not-built/levels/roots/DAILY-READING-ROOM.md',viewport:{width:960,height:540},navigate:false});
  const page=rec.page,errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#loading.hide').waitFor({state:'attached',timeout:90000});
  await page.locator('#play').click({timeout:60000});
  await page.waitForFunction(()=>window.S?.game.input.playing&&S.game.floors.get(0)?.dailyReading,undefined,{timeout:60000});
  const room=await page.evaluate(()=>{const g=S.game,r=g.floors.get(0).dailyReading;return {x:r.entranceX,y:r.y0,z:r.entranceZ,back:r.z0,debug:g.runDebug};});
  assert.equal(room.debug,true);
  rec.step('Turn 180 degrees towards the clue from the actual spawn.');
  await page.evaluate(()=>{S.game.player.yaw=0;S.game.player.pitch=0;});
  await page.waitForTimeout(1000);await rec.shot('turn-and-clue');
  rec.step('Excavate two soft-earth layers in feet and head rows using the actual intention handler at mining power one.');
  const excavated=await page.evaluate(({x,y,z})=>{const g=S.game,out=[];
    for(let layer=0;layer<2;layer++)for(let dy=0;dy<2;dy++){const cz=z-layer,before=g.world.get(x,y+dy,cz);
      for(let hit=0;hit<6&&g.world.get(x,y+dy,cz)!==0;hit++)g.intentHitsBlock({x,y:y+dy,z:cz,nx:0,ny:0,nz:1,t:1},1,'negative');
      out.push([before,g.world.get(x,y+dy,cz)]);}
    return out;},room);
  assert(excavated.every(([before,after])=>before!==0&&after===0),JSON.stringify(excavated));
  await page.waitForTimeout(900);await rec.shot('two-layers-open');
  await page.evaluate(({x,y,z})=>{const p=S.game.player;p.spawnAt(x+.5,y,z+1.5);p.yaw=0;p.pitch=0;},room);
  rec.step('Walk into the chamber with W.');
  await page.keyboard.down('w');
  await page.waitForFunction(({z})=>S.game.player.body.z<z-2.1,room,{timeout:15000});
  await page.keyboard.up('w');await page.waitForTimeout(400);
  rec.element('daily-reading-room','Synthetic layout preview');await rec.shot('entering-chamber');
  rec.step('Approach the far wall and view the date and ordered pages.');
  await page.evaluate(({x,y,back})=>{const p=S.game.player;p.spawnAt(x+.5,y,back+4.4);p.yaw=0;p.pitch=.27;},room);
  await page.waitForTimeout(700);await rec.shot('date-on-far-wall');
  rec.step('Verify each visible reading panel is rendered identically after switching to English and after fresh rendering in English.');
  const languages=await page.evaluate(()=>{
    const g=S.game,v=g.dailyReadingWalls,r=g.floors.get(0).dailyReading;
    const capture=walls=>walls.slots.filter(s=>s.mesh.visible).map(s=>s.canvas.toDataURL());
    const startingLanguage=document.documentElement.lang, spanish=capture(v);
    S.lang('en');
    const switchedLanguage=document.documentElement.lang;
    v.update(true);
    const switched=capture(v);
    const fresh=new v.constructor(new v.group.constructor(),r,true);
    const english=capture(fresh);fresh.dispose();
    S.lang('es');
    const restoredLanguage=document.documentElement.lang;
    v.update(true);
    return {startingLanguage,switchedLanguage,restoredLanguage,visible:spanish.length,
      switchedEqual:JSON.stringify(spanish)===JSON.stringify(switched),
      freshEqual:JSON.stringify(spanish)===JSON.stringify(english),
      restoredEqual:JSON.stringify(spanish)===JSON.stringify(capture(v))};
  });
  assert.equal(languages.startingLanguage,'es');
  assert.equal(languages.switchedLanguage,'en');
  assert.equal(languages.restoredLanguage,'es');
  assert(languages.visible>1 && languages.switchedEqual && languages.freshEqual && languages.restoredEqual,JSON.stringify(languages));
  const panel=await page.evaluate(()=>{const g=S.game,v=g.dailyReadingWalls,slot=v.slots[0],m=slot.mount,canvas=v.hit(m.x,m.y,m.z-.025,0,1);
    if(!canvas)return null;g.readWallPanel(canvas);return{width:canvas.width,height:canvas.height,visible:v.slots.filter(s=>s.mesh.visible).length};});
  assert(panel&&panel.visible>1);await page.waitForTimeout(350);await rec.shot('full-screen-date');
  assert.equal(errors.length,0,errors.join('\n'));
  await rec.finish({result:'pass',run:{room,excavated,languages,panel}});console.log('PASS',rec.relativeDir,{room,excavated,languages,panel});
}catch(error){if(rec)await rec.finish({result:'fail',failure:error.message});console.error(error);process.exitCode=1;}
finally{await browser?.close();await server.close();}
