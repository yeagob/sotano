// Real gameplay proof of sustained airborne Irimi. Each video frame advances two fixed 1/60s ticks.
// node scripts/check-air-travel.mjs [--fast]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const place = [{at:[0,0,0,70,30,6],clear:true},{at:[0,-1,0,70,-1,6],block:'grass'}];
for(let x=5;x<70;x+=5)place.push({at:[x,-1,0,x,-1,6],block:'stone'});
const scene = {id:'irimi-air-proof',rows:Array(7).fill('.'.repeat(28)),height:8,seed:41,god:true,player:[1,0,3],items:['irimi','lionsmane','triple-jump'],place};
const url=server.resolvedUrls.local[0]+'?lang=es&sandbox='+encodeURIComponent(JSON.stringify(scene));
let rec;
try {
  rec=await startRecording(browser,{url,feature:'irimi-air',slug:'sustained-flight',seed:41,issue:1246,viewport:{width:960,height:540},title:'Irimi en el aire',description:'A real high jump, double W and release. Measure speed and emission until touchdown, verifying the strike timer ends earlier.',designDoc:'docs/design/built/practices/DASH.md'});
  const pg=rec.page;await pg.waitForFunction(()=>window.S?.game,null,{timeout:120000});
  await pg.locator('#play').click({timeout:60000});
  await pg.waitForFunction(()=>window.S.game.input.playing,null,{timeout:30000});
  await pg.evaluate(()=>{
    const g=S.game,p=g.player;S.sb.pause(true);p.yaw=-Math.PI/2;p.pitch=-0.16;
    for(let i=0;i<180;i++)g.step();
    const b=p.body;window.proof={t:0,log:[],events:{},origin:{x:b.x,y:b.y},fx:{trail:0,aura:0,streak:0,strike:0}};
    for(const [m,k] of [['dashTrail','trail'],['dashAura','aura'],['dashSpeedStreaks','streak'],['dashStrike','strike']]){const original=g[m].bind(g);g[m]=(...args)=>{window.proof.fx[k]++;return original(...args)}}
    const hud=document.createElement('div');hud.style='position:fixed;left:12px;bottom:15px;padding:8px 12px;color:white;background:#152218e8;font:600 16px system-ui;z-index:2147483647';document.body.appendChild(hud);
    const ev=(type,code,key)=>window.dispatchEvent(new KeyboardEvent(type,{code,key,bubbles:true,cancelable:true}));
    window.renderProof=()=>{
      const m=window.proof;
      for(let j=0;j<2;j++,m.t++){
        const t=m.t;
        if([30,44,58].includes(t))ev('keydown','Space',' ');
        if([31,45,59].includes(t))ev('keyup','Space',' ');
        if(t===105){
          ev('keydown','KeyW','w');g.step();ev('keyup','KeyW','w');g.step();ev('keydown','KeyW','w');
          m.events.gesture=m.t;m.events.startX=b.x;m.events.startY=b.y;
        }
        if(t===112){ev('keyup','KeyW','w');m.events.release=t;}
        g.step();
        const state={t,x:b.x,y:b.y,vx:b.vx,vz:b.vz,ground:b.onGround,active:p.airTravelActive,jump:p.airStep,combat:p.dashT,invulnerable:p.invulnT,fx:{...m.fx}};
        m.log.push(state);
      }
      const speed=Math.hypot(b.vx,b.vz);
      const label=m.t<=105?'Saltar alto':p.airTravelActive?(m.t<=112?'Doble W · Irimi':'Tecla suelta · Irimi continúa'): 'Aterrizaje · vuelve al movimiento normal';
      hud.textContent=`${label}  |  ${speed.toFixed(1)} bloques/s`;
      g.drawBackdrop();
    };
  });
  rec.step('Jump three times, double-tap W at height, release after seven ticks, record until landing.');
  const dir=join(rec.dir,'frames');mkdirSync(dir,{recursive:true});
  const frames=165;
  for(let i=0;i<frames;i++){
    await pg.evaluate(()=>window.renderProof());
    if(!process.argv.includes('--fast'))await pg.screenshot({path:join(dir,String(i).padStart(3,'0')+'.jpg'),type:'jpeg',quality:86});
  }
  const m=await pg.evaluate(()=>window.proof),air=m.log.filter(s=>s.active),landing=m.log.find(s=>s.t>m.events.release&&s.ground);
  assert(air.length>30, 'sustained flight never started');
  assert(air.every(s=>Math.abs(Math.hypot(s.vx,s.vz)-25)<1e-4),'air travel did not preserve normal Irimi speed');
  assert(air.some(s=>s.t>m.events.release&&s.combat===0&&s.fx.aura>12), 'particles did not persist after release and strike');
  assert(landing&&!landing.active&&landing.fx.strike<=12,'landing or short strike did not end');
  assert(m.log.filter(s=>s.t>landing.t).every(s=>s.fx.aura===landing.fx.aura),'new air particles after landing');
  const summary={start:m.events,airFrames:air.length,flightDistance:landing.x-m.events.startX,landing,first:air[0],last:air.at(-1),peakHeight:Math.max(...m.log.map(s=>s.y-m.origin.y))};
  console.log(JSON.stringify(summary));
  rec.element('air speed','25.0 blocks/s');rec.element('visual emission',`${landing.fx.aura} frames, strike ${landing.fx.strike} frames`);
  if(!process.argv.includes('--fast')){
    const out=join(rec.dir,'Irimi-air.mp4');
    const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','30','-i',join(dir,'%03d.jpg'),'-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{encoding:'utf8'});assert.equal(ff.status,0,ff.stderr);
    writeFileSync(join(rec.dir,'physics.json'),JSON.stringify(m,null,2));await rec.finish({result:'pass',run:summary});
    const metaPath=join(rec.dir,'metadata.json'),meta=JSON.parse(readFileSync(metaPath,'utf8'));meta.files.push('Irimi-air.mp4','physics.json');writeFileSync(metaPath,JSON.stringify(meta,null,2));console.log(out);
  }else await rec.finish({result:'pass',run:summary});
} catch(e){await rec?.finish({result:'fail',failure:e.message});throw e;}finally{await browser.close();server.httpServer.closeAllConnections();await server.close();}
