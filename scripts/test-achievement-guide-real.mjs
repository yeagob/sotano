// Production RootsKeeper → wall texture → rendered game; isolated browser profile, no normal saves touched.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
const server = await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'});
try {
  await page.addInitScript(() => localStorage.setItem('the-roots.meta', JSON.stringify({
    v:3, staircase:false, roots:{page:7}, achievements:{}, counts:{}
  })));
  await page.goto(server.resolvedUrls.local[0]+'?seed=S2AA-AABL', {waitUntil:'domcontentloaded'});
  await page.locator('#loading.hide').waitFor({state:'attached',timeout:120_000});
  await page.locator('#play').click({timeout:60_000});
  await page.waitForFunction(() => window.S?.game?.input.playing, null, {timeout:120_000});
  await page.waitForFunction(async () => {
    const { GUIDE_PRACTICES }=await import('/src/content/book/practice-guide.ts');
    return window.S?.game?.tablets?.shownAt('roots-hall','north')?.panel.id === `practice-guide-${GUIDE_PRACTICES[0].id}`;
  }, null, {timeout:120_000});
  const data = await page.evaluate(async () => {
    const g=window.S.game, slot=g.tablets.slots.get('roots-hall:north');
    const shown=g.tablets.shownAt('roots-hall','north');
    g.frame=()=>{};
    const text=slot.canvas.toDataURL('image/png');
    const book=g.roots.book;
    const past=[];
    const { GUIDE_PAGES } = await import('/src/content/book/achievement-guide.ts');
    const { PRACTICE_GUIDE_START, ACHIEVEMENT_GUIDE_START, TOTAL_GUIDE_PAGES } = await import('/src/content/book/practice-guide.ts');
    for (let n=0;n<TOTAL_GUIDE_PAGES;n++) {
      for (const room of [...book.layout.ring.slice(1),book.layout.ring[0]]) book.enterRoom(room);
      past.push(book.shown);
    }
    const restored=book.exportState();
    const { RootsBook }=await import('/src/game/roots-book.ts');
    const other=new RootsBook({pages:82,current:7,guidePages:TOTAL_GUIDE_PAGES,
      priorGuidePages:GUIDE_PAGES,practiceGuideFirst:true});
    other.importState(restored);
    return {shown, current:g.roots.current, past, resume:other.shown, text,
      practiceStart:PRACTICE_GUIDE_START, achievementsStart:ACHIEVEMENT_GUIDE_START, guidePages:TOTAL_GUIDE_PAGES};
  });
  assert.ok(data.shown.panel.id.startsWith('practice-guide-'));
  assert.equal(data.current,7);
  assert.deepEqual(data.past,Array.from({length:data.guidePages},(_,i)=>data.practiceStart+i+1));
  assert.ok(data.past.includes(data.achievementsStart));
  assert.equal(data.resume,data.practiceStart+data.guidePages);
  mkdirSync('.local/recordings/achievement-guide',{recursive:true});
  writeFileSync('.local/recordings/achievement-guide/first-practice-wall-en.png', Buffer.from(data.text.split(',')[1], 'base64'));
  // Show the actual mounted tablet in a WebGL frame, not a separately composed mock-up.
  await page.evaluate(async () => {
    const g=window.S.game, slot=g.tablets.slots.get('roots-hall:north');

    const p=slot.mesh.position.clone();
    const normal=slot.mesh.position.clone().set(0,0,1).applyQuaternion(slot.mesh.quaternion).normalize();
    g.camera.position.copy(p).addScaledVector(normal,4.7);
    g.camera.lookAt(p);
    g.camera.updateMatrixWorld(true);
    slot.mesh.material.userData.holoOpacityGain.value=1;
    g.renderer.render(g.scene,g.camera);
    const overlay=document.getElementById('overlay'); if(overlay)overlay.style.display='none';
  });
  await page.screenshot({path:'.local/recordings/achievement-guide/world-frame.png',animations:'disabled',timeout:120_000});
  console.log('PASS real wall',data.shown.panel.id,'practices then achievements; restored display',data.resume);
} finally { await browser.close(); server.httpServer.closeAllConnections(); server.httpServer.close(); }
