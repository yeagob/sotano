// Chrome against the real Vite client: one regular dive, pickup/refill/exit, save and Continue.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
const seed=process.env.ROOTS_PORT_QA_SEED || 'F6AAAAAB';
const version=process.env.ROOTS_PORT_QA_VERSION;
const url=(process.env.ROOTS_PORT_QA_URL || 'http://127.0.0.1:4188/')+'?test&seed='+seed+(version?'&v='+version:'');
const shots=process.env.ROOTS_PORT_QA_SHOTS;
const artworkOnly=process.argv.includes('--artwork-only');
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const mobile=process.env.ROOTS_PORT_QA_MOBILE==='1';
const page=await browser.newPage(mobile ? {viewport:{width:740,height:400},hasTouch:true,isMobile:true} : {viewport:{width:1280,height:720}});
const errors=[];
page.on('pageerror', e=>errors.push(String(e)));
try {
  await page.goto(url);await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:180000});
  await page.locator('#play').click({timeout:30000});
  if(shots) {
    await mkdir(shots,{recursive:true});
    await page.evaluate(()=>{
      const g=window.S.game,a=g.dw.terrain.biomes.outerLandmarks.port.reward;
      const coast=g.dw.terrain.biomes.coastAxis;
      g.paused=true;g.teleport(a.x+.5+coast*10,g.dw.terrain.surfaceY+3,a.z+9.5);
      g.player.yaw=Math.atan2(coast*10,9);g.player.pitch=.095;g.hands.scene.visible=false;
    });
    const css=await page.addStyleTag({content:'body > *:not(#game){visibility:hidden!important} #corner,#corner *,#minimap{display:none!important}'});
    await page.waitForTimeout(6000);await page.screenshot({path:join(shots,'wave-gate.png')});
    await page.evaluate(()=>{
      const g=window.S.game,a=g.dw.terrain.biomes.outerLandmarks.port.reward;
      g.teleport(a.x+.5,g.dw.terrain.surfaceY-6.55,a.z+4.1);
      g.player.yaw=0;g.player.pitch=-.10;
    });
    await page.waitForTimeout(5000);await page.screenshot({path:join(shots,'freediving-cave.png')});
    await css.evaluate(s=>s.remove());
  }
  if(!artworkOnly) {
    const dive=await page.evaluate(async ()=>{
      const {PORT_DIVE}=await import('/src/world/port-apnea.ts');
      const g=window.S.game,t=g.dw.terrain,v=t.biomes.village,p=g.player;
      const r=t.biomes.outerLandmarks?.port?.reward;
      if(!r) throw Error('Run does not use Wave Gate generation');
      const source=g.pickups.list.filter(o=>o.outerRewardId===r.id&&!o.taken);
      if(source.length!==1)throw Error('Expected exactly one registered Freediving');
      const q=source[0], y0=t.surfaceY, x=q.x,z=q.z;
      const capacity=g.stats.get('breath'),delta=1/120;g.paused=true;
      if(capacity!==8 || g.inventory.has(r.item) || p.flying || p.ghost) throw Error('Not a normal first dive');
      g.teleport(x-t.biomes.coastAxis*2.1,y0+3,z);p.yaw=0;p.pitch=0;g.input.engaged=true;
      const wet=()=>g.bodyMedium(p.body,p.eyeHeight).head?.key==='water';
      const originalHeld=g.input.held.bind(g.input), mv=g.input.touchMove;
      const speed=(v)=>Math.max(-1,Math.min(1,v*3));
      const mouth=v.z+PORT_DIVE.mouth+1.45;
      let up=false,before=null,after=null,wetTime=0;
      const hp=p.hp;
      g.input.held=a=>a==='jump'?up:originalHeld(a);
      function tick(tx,tz) {
        mv.x=speed(tx-p.body.x);mv.y=-speed(tz-p.body.z);
        const air=p.breath;g.step(delta);
        if(wet())wetTime+=delta;
        if(before===null && q.taken) {before=air;after=p.breath;}
      }
      try {
        for(let i=0;i<200 && (!wet()||Math.abs(p.body.x-x)>.16);i++)tick(x,z);
        if(!wet())throw Error('Did not enter the marked water');
        g.drawWorld(0,false);const viewBefore=g.scene.fog.far;
        for(let i=0;i<650 && (p.body.z<mouth-.16||p.body.y>y0-4.9);i++)tick(x,mouth);
        if(p.body.z<mouth-.2||p.body.y>y0-4.85||q.taken)throw Error('Mouth blocked or reward reached through the roof');
        for(let i=0;i<650&&!q.taken;i++)tick(x,z);
        if(!q.taken||!g.inventory.has(r.item))throw Error('Could not reach practice from cave opening');
        if(!(before>.5&&before<1.6&&after>=31.95&&after<=32))throw Error('Bad air at pickup: '+[before,after,wetTime]);
        g.drawWorld(0,false);const viewAfter=g.scene.fog.far;
        if(g.hud.bannerOpen)g.hud.confirmBanner();
        for(let i=0;i<650 && p.body.z<mouth-.16;i++)tick(x,mouth);
        up=true;
        for(let i=0;i<800&&wet();i++)tick(x,mouth);
        if(wet()||p.hp!==hp||p.breath<=24||p.flying)throw Error('Unable to surface safely with ordinary controls');
        // Reach the dry checkpoint via the port's existing water-level mooring steps.
        const pierX=v.x+.5+t.biomes.coastAxis*51,waterSide=v.z+9.5,dock=v.z+5.5;
        for(let i=0;i<1200&&(Math.abs(p.body.x-pierX)>.18||Math.abs(p.body.z-waterSide)>.18);i++)tick(pierX,waterSide);
        for(let i=0;i<800&&(p.body.z>dock+.2||!p.body.onGround);i++)tick(pierX,dock);
        up=false;for(let i=0;i<15;i++)tick(pierX,dock);
        if(!g.runSave.saveNow(g))throw Error('Save refused: '+JSON.stringify({before,after,wetTime,body:p.body,calm:g.calmView()}));
        await g.runSave.flush();
        return {runId:g.runId,before,after,breath:p.breath,wetTime,hp:p.hp,world:g.seedLabel,capacity:g.stats.get('breath'),viewBefore,viewAfter};
      } finally {mv.x=mv.y=0;g.input.held=originalHeld;}
    });
    assert.deepEqual([dive.capacity,dive.viewBefore,dive.viewAfter],[32,10,24]);
    await page.reload();await page.locator('#continue-run').click({timeout:120000});
    await page.waitForFunction(id=>window.S?.game?.runId===id && window.S.game.inventory.has('freediving'),dive.runId,{timeout:120000});
    const continued=await page.evaluate(()=>{
      const g=window.S.game,q=g.pickups.list.filter(o=>o.outerRewardId==='port:freediving'&&!o.taken);
      return {capacity:g.stats.get('breath'),uncollected:q.length};
    });
    assert.deepEqual(continued,{capacity:32,uncollected:0});
    console.log(JSON.stringify({dive,continued}));
  }
  assert.equal(errors.length,0,errors.join('; '));
} finally {await browser.close();}
