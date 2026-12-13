// Real input and player physics in a disposable test run. ROOTS_QA_URL defaults to local Vite.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:540}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try {
  await page.goto((process.env.ROOTS_QA_URL||'http://127.0.0.1:5238/')+'?test&seed=S2AA-AABL');
  await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:180000});
  await page.locator('#play').click({timeout:30000});
  await page.waitForFunction(()=>{const h=window.S.game.hud;return h.menu.started&&!h.overlay.getClientRects().length&&!h.bannerOpen;},null,{timeout:60000});
  await page.evaluate(async()=>{
    const {sfx}=await import('/src/audio/sfx.ts');const g=window.S.game;const old=sfx.footstep;
    const pace=g.footstepPace, update=pace.update.bind(pace);window.paceLog=[];pace.update=(dt,dx,dz,enabled)=>{window.paceLog.push([dt,dx,dz,enabled]);return update(dt,dx,dz,enabled)};window.stepEvents=[];sfx.footstep=(material)=>{window.stepEvents.push(material);old(material);};
    g.player.yaw=0;g.player.pitch=0;g.input.engaged=true;
  });
  const start=await page.evaluate(()=>({x:window.S.game.player.body.x,z:window.S.game.player.body.z}));
  await page.keyboard.down('KeyW'); await page.waitForTimeout(3000); await page.keyboard.up('KeyW');
  const moving=await page.evaluate(()=>({events:window.stepEvents.slice(),paceLog:window.paceLog.slice(),body:window.S.game.player.body}));
  await page.waitForTimeout(1000); const after=await page.evaluate(()=>window.stepEvents.length);
  assert.ok(Math.hypot(moving.body.x-start.x,moving.body.z-start.z)>1,'input actually moves');
  assert.ok(moving.events.length>0, 'real walking produces footsteps');
  assert.equal(after,moving.events.length, 'idle must be silent');
  assert.ok(moving.events.every(x=>['stone','earth','vegetation','wood','ice','cloud','metal'].includes(x)));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({distance:Math.hypot(moving.body.x-start.x,moving.body.z-start.z),walkEvents:moving.events,pace: {frames:moving.paceLog.length,enabled:moving.paceLog.filter(x=>x[3]).length,passedDistance:moving.paceLog.filter(x=>x[3]).reduce((a,x)=>a+Math.hypot(x[1],x[2]),0)},idleEvents:after-moving.events.length,errors}));
} finally { await browser.close(); }
