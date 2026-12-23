import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const scene = { id:'ledge-grab-height', rows: Array(9).fill('............'), height:8, seed:41,
  player:[4,0,4], items:['double-jump','ledge-grab','balasana'], god:true,
  place:[{at:[5,0,3,7,2,5],block:'stone'},{at:[5,4,3,7,6,5],block:'stone'}] };
const url = server.resolvedUrls.local[0] + '?lang=es&sandbox=' + encodeURIComponent(JSON.stringify(scene));
let rec;
try {
  rec = await startRecording(browser, { url, title:'Find a Handhold after Double Jump', feature:'ledge-grab', slug:'three-block-crouch',
    issue:1208, seed:41, designDoc:'docs/design/built/practices/body/LEDGE-GRAB.md', viewport:{width:720,height:480},
    description:'A three-block platform with one block of headroom. Approach, ground jump, spend the air jump, see the lip, then crouch and climb.' });
  const page=rec.page;
  await page.waitForFunction(()=>window.S?.sb, null, {timeout:120000});
  await page.locator('#play').click({timeout:60000});
  await page.waitForFunction(()=>window.S.game.input.playing,null,{timeout:30000});
  await page.evaluate(()=>{ const g=window.S.game; window.S.sb.pause(true);g.player.yaw=-Math.PI/2;g.player.pitch=0; });
  // Each key goes through the game's keyboard binding. The sandbox clock advances in controlled frames.
  const keyStep=(key,frames)=>page.evaluate(([code,n])=>{
    const ev=(type,c)=>window.dispatchEvent(new KeyboardEvent(type,{code:c,bubbles:true,cancelable:true}));
    if(code){ev('keyup',code);ev('keydown',code);}
    S.sb.step(n);
    const g=S.game,p=g.player,r=g.floors.get(g.depth).rooms[0];
    return {feet:p.body.y-r.y0,eye:p.eye.y-r.y0,x:p.body.x-r.x0,crouched:p.crouching,ground:p.body.onGround,vy:p.body.vy};
  },[key,frames]);
  rec.step('Face and approach the three-block platform'); await keyStep('KeyW',14);await rec.shot('approach');
  rec.step('Ground jump, then spend the extra jump'); let state=await keyStep('Space',7);
  assert(state.feet>0.6 && state.feet<1.4,JSON.stringify(state));
  state=await keyStep('Space',1);
  for(let i=0;i<20 && state.eye<3;i++) state=await keyStep(null,1);
  assert(state.eye>=3 && state.feet<3 && state.vy>0,JSON.stringify(state));
  rec.step('Standing eye just clears the lip, but standing height will not fit');await rec.shot('eye-at-lip');
  state=await keyStep('KeyC',2);console.log('After crouch',state);
  assert(state.ground && state.crouched && state.feet===3 && state.x>=5,JSON.stringify(state));
  rec.step('Crouch and mantle onto the three-block platform');await rec.shot('crouched-on-top');
  await rec.finish({result:'pass',run:state});console.log(rec.dir);
} catch(error){await rec?.finish({result:'fail',failure:error.message});throw error;}
finally {await browser.close();server.httpServer.closeAllConnections();await server.close();}
