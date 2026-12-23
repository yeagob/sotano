// Isolated browser profile, real New Game button and runtime camera. No writes to a player's save.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';
const baseline = process.env.FRIENDSHIP_BASELINE_ROOT;
const server = await createServer({ root: baseline || undefined, server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0] + '?test&lang=es&seed=S2AA-AABL';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader','--use-angle=swiftshader'] });
const rec = await startRecording(browser, { feature:'friendship-flight', slug:baseline ? 'original-shoulder' : 'upper-left', issue:994, title:'World companion at the screen edge', description:'New Game, grant Friendship, check camera space and glow before and after a turn.', designDoc:'docs/design/not-built/practices/FRIENDSHIP.md', url, viewport:{ width:960,height:540 }, navigate:false });
const page = rec.page;
let result = 'fail', failure, run;
try {
  await page.goto(url, { waitUntil:'domcontentloaded' });
  await page.locator('#loading.hide').waitFor({ state:'attached', timeout:120000 });
  await page.locator('#play').click({timeout:30000});
  await page.waitForFunction(()=>window.S?.game.input.playing && S.game.room > 0,undefined,{timeout:90000});
  rec.step('start a new game and grant Friendship in the isolated test profile');
  await page.evaluate(()=>{ S.god(); S.game.grant('friendship'); });
  const state = () => {
    const g=S.game,v=g.escortView.group,f=g.escortFlight, c=g.camera;
    const projected=v.position.clone().project(c);
    return {visible:v.visible,opacity:v.children[1].material.opacity,x:projected.x,y:projected.y,z:projected.z,halo:v.children[0].material.opacity,size:v.children[1].scale.x,spot:f.spot};
  };
  await page.waitForFunction(baseline => {
    const g=S.game,v=g.escortView.group,p=v.position.clone().project(g.camera);
    return v.visible && v.children[1].material.opacity>.98 && p.z<1 && (baseline
      ? p.x>-.6 && p.x<-.22 && p.y>-.05 && p.y<.34
      : p.x>-.82 && p.x<-.52 && p.y>.4 && p.y<.77);
  },!!baseline,{timeout:40000});
  await page.waitForTimeout(500);
  const first=await page.evaluate(state);
  await rec.shot('settled'); rec.step('turn 115 degrees and turn back while sampling the rendered companion');
  const metrics=await page.evaluate(async () => {
    const g=S.game,p=g.player,start=p.yaw;
    let visibleCentre=0,frames=0;
    for(let i=0;i<80;i++) {
      p.yaw=start+(i<40 ? i/40 : (80-i)/40)*2;
      await new Promise(requestAnimationFrame);
      const group=g.escortView.group, icon=group.children[1], v=group.position.clone().project(g.camera);
      if(group.visible && icon.material.opacity>.01 && v.z>-1 && v.z<1 && Math.abs(v.x)<.16 && Math.abs(v.y)<.16) visibleCentre++;
      frames++;
    }
    p.yaw=start;
    return {visibleCentre,frames};
  });
  if(!baseline) assert.equal(metrics.visibleCentre,0);
  assert.equal(first.size,.34); assert.equal(first.halo,baseline ? .45 : .225);
  await page.waitForTimeout(800);
  await rec.shot('after-turn');
  run={first, ...metrics}; result='pass';
} catch(e) {failure=String(e); throw e;} finally {
  await rec.finish({result,failure,run});
  console.log(rec.dir, JSON.stringify(run)); await browser.close(); await server.close();
}
