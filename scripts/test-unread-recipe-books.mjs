// Disposable real profile, normal New Game and the actual Practices + recipe tabs.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';
const web = await createServer({ server: { host: '127.0.0.1', port: 0, hmr:false, watch:null }, logLevel: 'error' });
await web.listen();
const url = web.resolvedUrls.local[0] + '?lang=es&seed=S2AA-AABL';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const rec = await startRecording(browser, { url, navigate:false, feature:'recipe-tabs', slug:'first-visit', title:'New recipe books', description:'Each gold tab goes quiet on its own first visit.', issue:1223, viewport:{ width:1100,height:750 } });
const p = rec.page, tab = name => p.locator('#overlay .tabs button[data-tab="' + name + '"]');
p.setDefaultTimeout(45000);
const tabs = ['recipes','nourishment'];
const unread = () => p.locator('#overlay .tabs button.new').evaluateAll(bs => bs.map(b => b.dataset.tab));
const actual = () => p.evaluate(() => JSON.parse(localStorage.getItem('the-roots.meta') || '{}').openedRecipeBooks ?? []);
async function play(reload=false) {
  if (reload) await p.reload({ waitUntil:'domcontentloaded' }); else await p.goto(url,{ waitUntil:'domcontentloaded' });
  await p.locator('#loading.hide').waitFor({state:'attached',timeout:120000});
  const news = p.locator('button[data-news="close"]'); if (await news.isVisible()) await news.click();
  await p.locator('#play').click();
  if (await p.locator('#play-new').isVisible()) await p.locator('#play-new').click();
  await p.waitForFunction(()=>window.S?.game.input.playing,null,{timeout:120000});
}
async function practices() {
  await p.bringToFront();
  await p.evaluate(()=>document.activeElement?.blur?.());
  await p.waitForFunction(()=>S.game.input.playing && !S.game.hud.bannerOpen);
  // SwiftShader may render a full dungeon frame more slowly than a quick key tap.
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await p.keyboard.down('Tab');
  try { await p.waitForFunction(()=>S.game.hud.screenOpen && S.game.hud.screenTab==='items',null,{timeout:10000}); }
  finally { await p.keyboard.up('Tab'); }
  await p.locator('#overlay[data-tab="items"] #inventory').waitFor({state:'visible'});
}
try {
  await play();
  // Both discoveries use the authentic event handlers. No seen flag is seeded or manually cleared.
  await p.evaluate(()=>{const g=S.game; g.firstTime('practices','bookofsecrets');g.firstTime('practices','art-of-nourishment');});
  await practices(); assert.deepEqual(await unread(),tabs); assert.deepEqual(await actual(),[]);
  await tab('nourishment').hover(); assert.deepEqual(await actual(),[]);
  const animation = () => tab('recipes').evaluate(b => getComputedStyle(b,'::before').animationName);
  assert.equal(await animation(),'recipe-book-glow');
  await p.emulateMedia({reducedMotion:'reduce'}); assert.equal(await animation(),'none');
  await p.emulateMedia({reducedMotion:'no-preference'}); await p.mouse.move(7,7);
  rec.step('Both new tabs'); await rec.shot('ambos-libros-nuevos'); await p.waitForTimeout(2900);
  await tab('recipes').click(); await p.locator('#recipebook > .card').waitFor({state:'visible'});
  assert.deepEqual(await actual(),['recipes']); assert.deepEqual(await unread(),['nourishment']);
  rec.step('Only Nourishment remains new'); await rec.shot('solo-nutricion'); await p.waitForTimeout(1400);
  await tab('nourishment').click(); assert.deepEqual(await actual(),tabs); assert.deepEqual(await unread(),[]);
  rec.step('Both visited'); await rec.shot('ambos-leidos'); await p.waitForTimeout(1400); rec.step('End clip');
  await play(true); await practices(); assert.deepEqual(await actual(),tabs); assert.deepEqual(await unread(),[]);
  assert.equal(await tab('recipes').isVisible(),true);assert.equal(await tab('nourishment').isVisible(),true);
  await rec.finish({result:'pass'}); console.log('PASS actual tabs, reduced motion and first-visit persistence through reload + New Game:', rec.dir);
} catch(e) { console.error(await p.evaluate(()=>({playing:S.game.input.playing,context:S.game.input.context,open:S.game.hud.screenOpen,which:S.game.hud.screenTab,banner:S.game.hud.bannerOpen,lock:!!document.pointerLockElement,paused:S.game.paused,overlay:document.getElementById('overlay').outerHTML.slice(0,240)})).catch(String)); await rec.shot('diagnostico').catch(()=>{}); await rec.finish({result:'fail',failure:String(e)}); throw e; }
finally {await browser.close(); web.httpServer.closeAllConnections(); await web.close();}
