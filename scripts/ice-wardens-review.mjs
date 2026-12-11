// Real browser/Game and geometry. Before #662 integration, --fixture-landmark explicitly enables the landmark flag ONLY
// in this disposable page: terrain, player, subsystem, renderer, animation, shots and shatter are the actual implementation.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';
const root = process.env.ROOTS_REVIEW_WORKTREE || join(dirname(fileURLToPath(import.meta.url)),'..');
const { chromium }=createRequire(import.meta.url)('playwright');
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0}});await server.listen();
const browser=await chromium.launch({args:['--enable-webgl','--ignore-gpu-blocklist']});
const seed='TMMG-Q8HF',url=server.resolvedUrls.local[0]+'?test&seed='+seed;
const fixture=process.argv.includes('--fixture-landmark'), reference=process.argv.includes('--comparison-reference');
const rec=await startRecording(browser,{feature:'ice-wardens',slug:reference?'previous-proportions':'frost-guard-patrol',issue:666,title:'Ice wardens: approaching the castle and losing a footing',
description:'In-engine review of a three-warden patrol, motion, and a single structural fall. '+(fixture?'Explicitly supplies the pending landmark flag; no castle is shown.':'Native generated ice-temple landmark.'),url,seed,designDoc:'docs/design/built/levels/ICE-WARDENS.md',viewport:{width:1280,height:720}});
const page=rec.page;
try {
  page.on('pageerror',err=>console.error('Page:',err.message));
  await page.waitForFunction(()=>window.S?.game?.dw?.terrain,null,{timeout:100000});
  await page.evaluate(fixture=>{
    const g=window.S.game;g.hud.closeScreen?.(g);g.input.engaged=true;
    if(!g.iceGuards && fixture){g.dw.terrain.biomes.outerLandmarks={ice:{}};g.iceGuards=g.newIceGuards(false);}
    if(!g.iceGuards)throw Error('Missing ice-temple landmark; do not imply this is integrated.');
    g.debugZone('ice'); const p=g.player; p.flying=true;p.ghost=true;
    // Keep an uncluttered review capture. Only the already rendered game canvas remains.
    for(const n of document.querySelectorAll('body *')) if(n!==g.canvas && !n.contains(document.querySelector('#game')) && n.tagName!=='CANVAS') n.style.visibility='hidden';
    for (const n of document.querySelectorAll('canvas')) if(n.id!=='game') n.style.visibility='hidden';
    document.querySelector('#game').style.visibility='visible';
    const squad=g.iceGuards, guards=squad.guards; const cx=squad.cx, cz=squad.cz;
    // A real player at the bench approach draws both flank patrols. Do NOT move the sentries by hand.
    const tx=cx+12,tz=cz-1559,base=squad.world.ground(tx,tz);
    const frame=()=>{
      if(window.__endWardenView)return;
      const near=guards[2]; const lock=window.__focusWarden; const hx=lock?near.x-5:tx;
      const hz=lock?near.z+18.4:Math.max(tz,near.z+16); p.body.x=hx;p.body.y=lock?near.y+2.7:base+2;p.body.z=hz;p.body.vx=p.body.vy=p.body.vz=0;
      const focus=window.__focusWarden?guards[2]:null;
      const lx=focus?focus.x:(near.x*.55+guards[1].x*.45),lz=focus?focus.z:(near.z*.55+guards[1].z*.45),ly=focus?focus.y+5.9:near.y+5.9;
      p.yaw=Math.atan2(-(lx-hx),-(lz-hz));p.pitch=Math.atan2(ly-(p.body.y+1.6),Math.hypot(lx-hx,lz-hz));
      requestAnimationFrame(frame);
    }; frame();
  },fixture);
  await page.waitForFunction(()=>window.S.game.iceGuardsView?.mesh?.count>0,null,{timeout:30000});
  const initial=await page.evaluate(()=>window.S.game.iceGuards.guards.map(g=>[g.x,g.z,g.phase]));
  rec.step('Live actors approach from their own generated sentinel positions');
  await page.waitForFunction(a=>window.S.game.iceGuards.guards.filter((g,i)=>Math.hypot(g.x-a[i][0],g.z-a[i][1])>1).length>=2,initial,{timeout:30000});
  await rec.shot('guardians-gameplay');
  await page.waitForTimeout(5900);
  rec.step('Close view of the forward warden and its stance');
  await page.evaluate(()=>{window.__focusWarden=true;});
  await page.waitForTimeout(1700);
  await rec.shot('forward-warden');
  const outcome=await page.evaluate(async()=>{
    const g=window.S.game,s=g.iceGuards,guard=s.guards[2];
    const { WARDEN_CELLS }=await import('/src/entities/ice-giants.ts');
    const { intentFromStats }=await import('/src/combat/intents.ts');
    const spec=intentFromStats(g.stats.all,'negative');
    // Fire real negative-intent projectiles at the near side of the two lower-leg cubes.
    for (const [i,c] of WARDEN_CELLS.entries()) if(c.part==='left'&&c.y===2){
      const p=guard.cell(i),v=g.camera.position.clone(),zero=v.clone().set(0,0,0);
      for (let shot=0; shot<Math.ceil(guard.legHardness/spec.mining); shot++) {
        g.intents.fire(spec,v.set(p.x,p.y,p.z),zero.clone().set(0,0,1),zero);
        g.intents.update(1/120);
      }
    }
    return guard.state;
  });
  if(outcome!=='falling')throw new Error('Shot did not bring down a leg: '+outcome);
  await page.waitForFunction(()=>window.S.game.iceGuards.guards[2].state==='shattered',null,{timeout:30000});
  await page.waitForTimeout(750);rec.step('The forward guard has shattered; the others remain active');
  const meta=await rec.finish({result:'pass'});console.log(JSON.stringify({dir:rec.dir,seconds:meta.durationSeconds}));
} catch(e){await rec.finish({result:'fail',failure:String(e)});throw e;}finally{await browser.close();await server.close();}
