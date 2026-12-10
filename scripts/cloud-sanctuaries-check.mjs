// Developer smoke for #763. Uses the real Game and SkyRealm in Chromium. To shorten the
// long positive-intention encounters it feeds counted hits through SkyCreatures.touch;
// this is not a recording of an entire human-paced playthrough. Run from the repo root:
// node scripts/cloud-sanctuaries-check.mjs (optional CHROMIUM_EXECUTABLE for a system installation).
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';
import assert from 'node:assert/strict';

const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0}});
await server.listen();
const base=server.resolvedUrls.local[0];
const br=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE, args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const rec=await startRecording(br,{feature:'cloud-sanctuaries',slug:'koala-to-flood',issue:763,title:'From the first cloud island to the Elephant tide',description:'Accelerated positive hits through the real deity system. Player breath and outer dryness are sampled at the flood.',url:base+'?test&lang=es&seed=S2AA-AABL',seed:'S2AA-AABL',designDoc:'docs/design/built/levels/CLOUD-SANCTUARIES.md',viewport:{width:800,height:450}});
const page=rec.page;let errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.text().includes('[frame] failed')){if(!errors.includes(m.text()))errors.push(m.text())}});
try{
await page.waitForFunction(()=>window.S?.game?.floors.has(0),{},{timeout:120000});
await page.locator('#play').click({timeout:30000});
rec.step('Enter the sky from the game');console.log('enter',await page.evaluate(()=>{let g=S.game;g.debugSky();return g.rng.genVersion}));
await page.waitForFunction(()=>S.game.realm==='sky'&&!S.game.gate.busy,{},{timeout:90000}); 
console.log('first',await page.evaluate(()=>{let g=S.game;return [g.sky.plans.floors.map(f=>f.animal),g.sky.creatures.all().map(a=>a.animal),g.roundMap()?.id];}));
await page.evaluate(()=>{let g=S.game,b=g.player.body,d=g.sky.creatures.all().find(a=>a.role==='deity').body;g.player.yaw=Math.atan2(-(d.x-b.x),-(d.z-b.z));g.player.pitch=Math.atan2(d.y+1-b.y-g.player.eyeHeight,Math.hypot(d.x-b.x,d.z-b.z));});await page.waitForTimeout(900);
await rec.shot('first-koala-island');
rec.step('Positive touches win Koala, then Panda');console.log('win1+2',await page.evaluate(()=>{const g=S.game,r=g.sky,ret=[];for(let i=0;i<2;i++){let f=r.plans.floors[i],a=r.creatures.all().find(a=>a.role==='deity'&&a.animal===f.animal);r.creatures.update(.01,i+1);for(let n=0;n<2000&&a.side!=='ally';n++)r.creatures.touch(a.id,'positive',true,a.body,'intent'); ret.push([a.animal,a.side,r.plans.floors.length]);}return ret}));
rec.step('Measure the dry Elephant arena');console.log('dry',await page.evaluate(()=>{const g=S.game,r=g.sky,f=r.plans.floors[2],a=r.creatures.all().find(a=>a.role==='deity'&&a.animal==='elephant');g.teleport(a.body.x,a.body.y+3,a.body.z);r.creatures.update(.01,3);return [r.frontier.flooded,r.set.world.elemAt(138,f.y0+28,128),a.body.y];}));
rec.step('Trigger phase two and submerge the player');const wet=await page.evaluate(()=>{const g=S.game,r=g.sky,a=r.creatures.all().find(a=>a.animal==='elephant');for(let n=0;n<1400&&r.creatures.deityOf('elephant').stage<1;n++)r.creatures.touch(a.id,'positive',true,a.body,'intent');r.update(.01);const f=r.plans.floors[2],b=f.y0;g.player.spawnAt(138,b+27,129);const hp=g.player.hp;g.playerElements(.5);return [a.hits,r.creatures.deityOf('elephant').stage,r.frontier.flooded,r.set.world.elemAt(138,b+28,129),r.set.world.elemAt(157,b+28,129),g.stats.get('breath'),g.player.breath,g.player.hp===hp];});
console.log('Flood state [hits, phase, flooded, inner byte, outer byte, full air, remaining air, HP intact]',wet);
assert.equal(wet[1],1);assert.equal(wet[2],true);assert.ok(wet[3]>0);assert.equal(wet[4],0);assert.ok(wet[6]<wet[5]);assert.equal(wet[7],true);
await page.evaluate(()=>{let g=S.game,b=g.player.body,d=g.sky.creatures.all().find(a=>a.role==='deity'&&a.animal==='elephant').body;g.player.yaw=Math.atan2(-(d.x-b.x),-(d.z-b.z));g.player.pitch=Math.atan2(d.y+1-b.y-g.player.eyeHeight,Math.hypot(d.x-b.x,d.z-b.z));});await page.waitForTimeout(800);
await rec.shot('submerged-elephant');
const after=await page.evaluate(()=>{const r=S.game.sky;r.leave();return r.set.world.elemAt(138,r.plans.floors[2].y0+28,129)});assert.equal(after,0);console.log('page errors',errors);assert.deepEqual(errors,[]);
await rec.finish({result:'pass'});console.log(rec.relativeDir);
}catch(error){await rec.finish({result:'fail',failure:String(error)});throw error}
finally{await br.close();await server.close()}
