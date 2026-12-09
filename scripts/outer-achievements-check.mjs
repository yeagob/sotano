// Run against the integrated client. Teleport places the test body; the real collector, stat and meta paths run unchanged.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage();
const url=(process.env.ROOTS_OUTER_QA_URL || 'http://localhost:4192/')+'?test&seed=F6AAAAAB';
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
try{
  await page.goto(url);await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:180000});
  await page.locator('#play').click({timeout:30000});
  const result=await page.evaluate(async ()=>{
    const g=window.S.game, p=g.player; g.paused=true;
    const {ITEM_BY_ID}=await import('/src/content/items/index.ts');
    const take=q=>{g.teleport(q.x,q.y,q.z);g.touchPickups();};
    const owns=id=>Object.hasOwn(g.saveRecord.achievements,'landmark.'+id);
    const raw=g.pickups.add('item',8.5,124.25,8.5,-1,ITEM_BY_ID.get('freediving'));
    raw.outerRewardId='port:freediving';g.absorbPickup(raw);
    if(!raw.taken||owns('port'))throw Error('a copy earned the achievement');
    g.hud.confirmBanner();
    const found=[];
    for(const [region,item] of [['port','freediving'],['mountain','selfefficacy'],['ice','thoughtstopping']]){
      const q=g.pickups.list.find(q=>q.outerRewardId===region+':'+item&&!q.taken);
      if(!q)continue;
      if(owns(region))throw Error('premature '+region);
      // Negative copies while physically at the source use a different pickup instance; the live one stays unconsumed.
      g.absorbPickup({...q,obj:raw.obj});
      if(owns(region)||q.taken)throw Error('a same-location clone earned '+region);
      p.breath=.1; take(q);
      if(!owns(region)||!q.taken)throw Error('real source did not award '+region);
      if(region==='port' && p.breath!==g.stats.get('breath'))throw Error('no refill at authored source');
      g.hud.confirmBanner(); found.push(region);
    }
    const {browserStore,loadMeta}=await import('/src/game/meta.ts');
    return {found,stored:Object.keys(loadMeta(browserStore).achievements).filter(id=>id.startsWith('landmark.')).sort()};
  });
  assert.deepEqual(result.found,process.argv.includes('--without-ice')?['port','mountain']:['port','mountain','ice']);
  assert.deepEqual(result.stored,result.found.map(region=>'landmark.'+region).sort());
  assert.equal(errors.length,0,errors.join('; '));console.log(JSON.stringify(result));
}finally{await browser.close();}
