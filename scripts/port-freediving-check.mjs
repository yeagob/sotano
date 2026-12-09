// Exercise a normal swim in the actual game. --fixture supplies only the not-yet-integrated port plan/source;
// neither the swim, pickup, item stats, drain, fog nor drowning damage is faked.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const fixture=process.argv.includes('--fixture');
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage();
const errors=[];
page.on('pageerror', e=>errors.push(String(e)));
try {
  await page.goto((process.env.ROOTS_PORT_QA_URL || 'http://127.0.0.1:4188/')+'?test&seed=F6AAAAAB');
  await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:180000});
  await page.locator('#play').click({timeout:30000});
  const result=await page.evaluate(async fixture=>{
    const g=window.S.game,t=g.dw.terrain,b=t.biomes, p=g.player;
    const {createPortVillage}=await import('/src/world/port-village.ts');
    const {ITEM_BY_ID}=await import('/src/content/items/index.ts');
    const plan=createPortVillage(b.village.x,b.village.z), r=plan.reward;
    if(fixture) { b.structures[b.structures.findIndex(s=>s.key==='village')]=plan.structure; }
    if(!g.debugZone('port'))throw Error('port zone unavailable');
    g.paused=true; const y=t.surfaceY+r.d+.25, x=r.x+.5,z=r.z+.5;
    if(fixture) { g.pickups.add('item',x,y,z,-1,ITEM_BY_ID.get(r.item)); }
    const source=g.pickups.list.filter(o=>o.item?.id===r.item&&!o.taken);
    if(source.length!==1)throw Error('Expected exactly one Freediving ('+source.length+')');
    const at=(x,y,z)=>{g.teleport(x,y,z);p.body.vx=0;p.body.vy=0;p.body.vz=0;};
    const capacity=g.stats.get('breath'),delta=1/60;
    const fog=()=>{g.drawWorld(0,false);return g.scene.fog.far;};
    const drown=(seconds)=>{
      at(x,y,z); g.drownT=0;p.breath=g.stats.get('breath');p.invulnT=0;
      const before=p.hp;
      for(let i=0;i<seconds*60-1;i++){g.playerElements(delta);}
      if(p.hp!==before||p.breath<=0)throw Error('early drowning: '+[seconds,p.hp,p.breath]);
      for(let i=0;i<3;i++){g.playerElements(delta);}
      if(p.hp>=before)throw Error('missing drowning: '+[seconds,p.hp,p.breath]);
      p.hp=before;p.invulnT=0;
    };
    const surface=t.surfaceY+1;
    at(x,surface,z);const airBefore=fog();
    at(x,y,z);const wetBefore=fog();drown(8);
    at(x,surface,z);p.breath=capacity;g.playerElements(0);
    const hp=p.hp;let goingUp=false,metAt=0,wetTime=0;
    const original=g.input.held.bind(g.input);
    g.input.held=a=>a==='jump'?goingUp:original(a);
    try {
      for(let i=1;i<=480;i++){
        g.simulate(delta);
        const wet=g.bodyMedium(p.body,p.eyeHeight).head?.key==='water';
        if(wet)wetTime+=delta;
        if(!goingUp && g.inventory.has(r.item)){
          metAt=i*delta;goingUp=true;
          if(!source[0].taken)throw Error('item in inventory but source not consumed');
        }
        if(goingUp&&!wet && p.body.y>surface-p.eyeHeight+.05)break;
      }
    } finally {g.input.held=original;}
    if(!metAt || wetTime>=capacity || p.breath<=0 || p.hp!==hp || g.bodyMedium(p.body,p.eyeHeight).head?.key==='water') {
      throw Error('failed unmodified first swim: '+JSON.stringify({metAt,wetTime,hp:p.hp,breath:p.breath,feet:p.body.y,relative:p.body.y-t.surfaceY,head:g.bodyMedium(p.body,p.eyeHeight).head?.key,source:source[0].taken}));
    }
    const after=g.stats.get('breath');
    at(x,surface,z); const airAfter=fog();
    at(x,y,z);const wetAfter=fog();drown(32);
    return {mode:fixture?'candidate (source placed from exact plan)':'integrated',metAt,wetTime,capacity,after,wetBefore,wetAfter,airBefore,airAfter};
  },fixture);
  assert.deepEqual([result.capacity,result.after,result.wetBefore,result.wetAfter],[8,32,10,24]);
  assert.equal(result.airBefore,result.airAfter);
  assert.equal(errors.length,0,errors.join('; '));
  console.log(JSON.stringify(result));
} finally {await browser.close();}
