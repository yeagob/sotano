// Fixed-timestep checks in the playable build; ?test disables production autosaving.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startRecording } from './recording.mjs';
const seed = 'F6AAAAAB', url = (process.env.ROOTS_URL ?? 'http://127.0.0.1:4251/') + '?test&lang=es&seed=' + seed;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const rec = await startRecording(browser, {feature:'deep-projection-pressure',slug:'control-feedback',issue:751,title:'Deep projection reach and four control states',description:'Checks the live game actor, enemy fields, movement, HUD and expiry.',seed,url,designDoc:'docs/design/built/projections/README.md',viewport:{width:844,height:390}});
try {
  const page = rec.page;
  await page.waitForFunction(() => window.S?.game?.floors.has(0), null, {timeout:120000});
  await page.locator('#play').click({force:true});
  const result = await page.evaluate(() => {
    const g=S.game,p=g.player,dt=1/60;
    g.paused=true; g.frame=()=>{}; g.simulateUnlocked=true;
    const r=g.rooms.get(p.room) ?? g.floors.get(g.depth).rooms[0];
    const pos={x:p.body.x,y:p.body.y,z:p.body.z};
    const labels=()=>Array.from(document.querySelectorAll('#impairments > span:not([hidden])'),el=>el.id);
    // Each run spawns the real projection, expires only its initial clock, and takes one AI step;
    // subsequent hazard ticks cover the telegraph, reach, player host and room gate.
    const probes={};
    for (const [id,dist,lead] of [['sulk',4,0.65],['burnout',2.4,0.35],['numbness',4.4,0.8],['paralysis',3.4,0.6]]) {
      p.spawnAt(pos.x,pos.y,pos.z); p.slowT=0; p.room=r.id;
      const e=g.spawnEnemy(id,r,0,pos.x+dist,pos.y,pos.z);
      e.spawning=0;e.clock=8;e.timer=0;
      g.enemies.update(dt);
      const hazards=g.enemies.hazards;
      hazards.update(lead-2*dt,r.id);
      const timer=()=>id==='paralysis'?p.holdT:p.slowT; const before=timer();hazards.update(3*dt,r.id);
      const applied=timer();
      if(id==='paralysis'){
        const step=()=>p.update(dt,g.input,g.stats.all,(_x,y,_z)=>y<pos.y,{land:()=>{},bump:()=>0,jump:v=>v});
        p.body.onGround=true;p.body.vx=p.body.vz=p.pushX=p.pushZ=0;
        const x=p.body.x, z=p.body.z, yaw=p.yaw, shots=g.intents.count;
        g.input.keys.add('KeyD');g.input.lookDX=5;step();g.input.lookDX=0;g.input.mouse.add(0);p.fireCooldown=0;g.fire();g.input.mouse.delete(0);
        g.hud.update(g,true,0);
        const first={slow:p.slowT,labels:labels(),still:Math.hypot(p.body.x-x,p.body.z-z),look:p.yaw!==yaw,cast:g.intents.count===shots+1};
        g.input.keys.delete('KeyD');
        for(let i=0;i<60;i++){step();hazards.update(dt,r.id);}
        const expired=timer(); const rx=p.body.x,rz=p.body.z;
        g.input.keys.add('KeyD');for(let i=0;i<12;i++)step();g.input.keys.delete('KeyD');
        window.holdProof={...first,expired,after:Math.hypot(p.body.x-rx,p.body.z-rz)};
      }
      p.room=r.id+100000; p.clearStates();hazards.update(dt,p.room);
      probes[id]={before,applied,otherRoom:timer()};
      g.enemies.kill(e);p.room=r.id;
    }
    // Same motion on the same level runway with and without a live slow.
    const movement=slow=>{
      p.spawnAt(0,0,0);p.slowT=slow;p.body.onGround=true;p.yaw=0;
      g.input.keys.add('KeyD');
      for(let i=0;i<30;i++)p.update(dt,g.input,g.stats.all,(_x,y,_z)=>y<0,{land:()=>{},bump:()=>0,jump:v=>v});
      g.input.keys.delete('KeyD');return Math.abs(p.body.x);
    };
    const normal=movement(0),slow=movement(2);
    p.spawnAt(pos.x,pos.y,pos.z);p.clearStates();
    const hud=run=>{g.hud.update(g,run,0);return labels();};
    p.freeze(0.5); const freezeOnly=hud(true);
    p.hold(0.8);p.slow(1.2);g.affectActor(p,'mute',1.6);
    const all=hud(true), paused=hud(false), resumed=hud(true);
    window.test751={p,g,hud,pos};
    return {probes,normal,slow,freezeOnly,all,paused,resumed,holdProof:window.holdProof};
  });
  console.log(JSON.stringify(result));
  for (const p of Object.values(result.probes)){assert.equal(p.before,0);assert.ok(p.applied>0);assert.equal(p.otherRoom,0);}
  assert.deepEqual(result.holdProof.labels,['impair-hold']);assert.equal(result.holdProof.slow,0);assert.equal(result.holdProof.still,0);
  assert.ok(result.holdProof.look && result.holdProof.cast);assert.equal(result.holdProof.expired,0);assert.ok(result.holdProof.after>.1);
  assert.ok(result.normal>0 && Math.abs(result.slow/result.normal-.5)<.02);
  assert.deepEqual(result.freezeOnly,['impair-freeze']);assert.equal(result.all.length,4);assert.deepEqual(result.paused,[]);assert.deepEqual(result.resumed,result.all);
  rec.element('status',await page.locator('#impairments').innerText());await rec.shot('all-four');
  const expiry=await page.evaluate(()=>{
    const {p,g,hud}=window.test751, results=[];
    for(const n of [31,19,24,24]){
      for(let i=0;i<n;i++)p.update(1/60,g.input,g.stats.all,(_x,y,_z)=>y<0,{land:()=>{},bump:()=>0,jump:v=>v});
      results.push(hud(true));
    } return results;
  });
  assert.deepEqual(expiry,[['impair-slow','impair-mute','impair-hold'],['impair-slow','impair-mute'],['impair-mute'],[]]);
  await rec.finish({result:'pass',run:{...result,expiry}});console.log(rec.relativeDir);
} catch(error){await rec.finish({result:'fail',failure:error.message});throw error;} finally {await browser.close();}
