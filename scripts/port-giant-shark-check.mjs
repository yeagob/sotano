// Real local client: a warned bite, an actual sidestep without killing, then five ordinary negative intentions with Wu Wei.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
try{
 const url=process.env.ROOTS_SHARK_QA_URL || 'http://127.0.0.1:4232/';
 await page.goto(url+'?test&seed=F6AAAAAB');
 await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:120_000});
 await page.locator('#play').click({timeout:30000});
 const state=await page.evaluate(async ()=>{
  const {intentFromStats}=await import('/src/combat/intents.ts');
  const {MAT}=await import('/src/content/materials.ts');
  const {boxHits}=await import('/src/physics/voxel-collide.ts');
  const g=window.S.game,t=g.dw.terrain,v=t.biomes.village,p=g.player,sh=g.harbourShark;
  const live=()=>g.enemies.list.find(e=>e.def==='harbour-shark'&&e.alive);
  const pick=g.pickups.list.find(q=>q.outerRewardId==='port:freediving'&&!q.taken);
  const allDamage=[]; const originalDamage=g.damageActor.bind(g); g.damageActor=(target,amount,kind,source,...other)=>{const hp=p.hp;const result=originalDamage(target,amount,kind,source,...other);if(target===p&&p.hp<hp)allDamage.push([kind,source,hp-p.hp]);return result;};
  const dt=1/120, results=[], tail={count:0,max:0,negative:0,positive:0}, physics={}, point=b=>[+(v.x-b.x).toFixed(2),+(b.y-t.surfaceY).toFixed(2),+(b.z-v.z).toFixed(2)];
  const mq=g.input.touchMove, orig=g.input.held.bind(g.input);
  let hold=false;
  g.input.held=key=>key==='jump'?hold:orig(key);
  g.paused=true;g.input.engaged=true;p.yaw=0;p.pitch=0;
  try {
    for(const mode of ['stand','dodge','fight']){
      if(mode==='fight') {g.teleport(pick.x,pick.y,pick.z);g.touchPickups();if(g.hud.bannerOpen)g.hud.confirmBanner();}
      sh.clear();g.teleport(v.x - 39.5,t.surfaceY+3.01,v.z+10.5);
      hold=false;p.breath=g.stats.get('breath');p.invulnT=0;
      for(let f=0;f<(mode==='dodge'?930:420);f++) {
        g.step(dt);
        const liveShark=live(), fin=liveShark && g.enemies.views.get(liveShark.id)?.parts.get('shark-tail')?.[0];
        if (fin && liveShark.body.vx===0 && liveShark.body.vz===0) {
          const angle=fin.rotation.y;
          if(angle>.04) tail.positive++;
          if(angle<-.04) tail.negative++;
          tail.max=Math.max(tail.max,Math.abs(angle));tail.count++;
        }
      }
      const e=live();
      if(!e)throw Error('Missing live shark');
      if(mode==='stand'){
        // A genuine placed voxel in the live world at the exact known corner test (local to this seed).
        const X=v.x-43,Y=t.surfaceY-1,Z=v.z+14, original=g.world.get(X,Y,Z), saved={...e.body}, facing=e.face;
        if(original!==0) throw Error('Expected unedited water at the corner fixture');
        g.world.set(X,Y,Z,MAT.stone);
        const block=(x,y,z)=>g.world.solid(x,y,z), start={x:v.x-39.39,y:t.surfaceY-1.68,z:v.z+17.72};
        let rejected, adjacent, endpointsClear, middleSolid;
        try{
          if(g.world.get(X,Y,Z)!==MAT.stone)throw Error('Could not place the real terrain fixture');
          Object.assign(e.body,start);
          const end={x:v.x-39.28,y:start.y,z:v.z+17.61}, nearby={x:v.x-39.28,y:start.y,z:v.z+17.83};
          const {hw,h}=e.body;
          endpointsClear=!boxHits(block,start.x,start.y,start.z,hw,h)&&!boxHits(block,end.x,end.y,end.z,hw,h);
          middleSolid=boxHits(block,(start.x+end.x)*.5,start.y,(start.z+end.z)*.5,hw,h);
          rejected=!sh.move(e,end,6.1,.03);
          adjacent=sh.move(e,nearby,6.1,.03);
        }finally{g.world.set(X,Y,Z,original);Object.assign(e.body,saved);e.face=facing;}
        Object.assign(physics,{rejected,adjacent,endpointsClear,middleSolid});
      }
      const b=e.body, face=e.face ?? 0, target={ x:b.x+Math.sin(face)*3.95,y:t.surfaceY-2,z:b.z+Math.cos(face)*3.95 };
      g.teleport(target.x,target.y,target.z);
      let warned=false, surge=false, bitten=false, count=0; const startingHp=p.hp,start=[...point(b)], trace=[];
      let modeAt='';
      const tick=(shot=false) => {
         hold=p.body.y<target.y-.1;
         if(shot){
           const spec=intentFromStats(g.stats.all,'negative');
           const from=p.eye.clone(), aim=from.clone().set(b.x,b.y+b.h*.55,b.z).sub(from).normalize();
           g.intents.fire({...spec,tags:new Set(spec.tags)},from,aim,from.clone().set(0,0,0));
         }
         g.step(dt);
         if(e.state!==modeAt){modeAt=e.state;trace.push({state:e.state,enemy:point(b),player:point(p.body)});}
         if(e.state==='windup')warned=true;if(e.state==='charge')surge=true;
         if(p.hp<startingHp)bitten=true;
      };
      if(mode==='fight'){
        let prev=e.hp;
        for(let i=0;i<8&&e.alive;i++){
          tick(true);
          for(let f=0;f<28&&e.alive&&e.hp===prev;f++)tick();
          if(e.hp<prev){prev=e.hp;count++;}
        }
      } else {
        for(let i=0;i<200&&!warned;i++)tick();
        if(mode==='dodge'&&warned){const f=e.face??0;mq.x=-Math.cos(f);mq.y=-Math.sin(f);}
        for(let i=0;i<230&&!bitten;i++)tick();
      }
      mq.x=mq.y=0;
      results.push({mode,warning:warned,surge,bitten,pHP:p.hp,damage:startingHp-p.hp,source:point(target),start,enemyHP:e.hp,enemyAlive:e.alive,count,trace,damageLog:allDamage.splice(0)});
    }
  } finally {mq.x=mq.y=0;g.input.held=orig;g.damageActor=originalDamage;}
  return {results,physics,tail};
 });
 const [stand,dodge,fight]=state.results;
 assert.deepEqual(state.physics,{rejected:true,adjacent:true,endpointsClear:true,middleSolid:true});
 assert(state.tail.max>.12 && state.tail.positive>5 && state.tail.negative>5,JSON.stringify(state.tail));
 assert.equal(stand.warning,true);assert.equal(stand.surge,true);assert.deepEqual(stand.damageLog,[['contact','harbour-shark',6]]);
 assert.equal(dodge.warning,true);assert.equal(dodge.surge,true);assert.equal(dodge.enemyAlive,true);assert.equal(dodge.damage,0);
 assert.equal(fight.enemyAlive,false);assert.equal(fight.count,5);assert.equal(fight.damage,0);
 console.log(JSON.stringify(state));
}finally{await browser.close()}
