import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const scene={id:'wall-camera-proof',rows:Array(13).fill('................'),height:8,seed:41,god:true,player:[8,0,6],items:['wall-slide'],place:[{at:[0,2,0,15,45,12],clear:true},{at:[10,0,1,10,7,11],block:'stone'},{at:[10,3,1,10,3,11],block:'grass'},{at:[10,0,4,10,7,4],block:'grass'}]};
const url=server.resolvedUrls.local[0]+'?lang=es&sandbox='+encodeURIComponent(JSON.stringify(scene));
let rec;
try {
  rec=await startRecording(browser,{url,feature:'wall-slide',slug:'camera-relative',seed:41,issue:1229,viewport:{width:832,height:468},title:'Desafiar la gravedad',description:'Walk up to the wall, attach, compare gaze and movement direction, then look upward and climb.',designDoc:'docs/design/built/practices/body/WALL-SLIDE.md'});
  const pg=rec.page;
  await pg.waitForFunction(()=>window.S?.game,null,{timeout:120000});
  await pg.locator('#play').click({timeout:60000});
  await pg.waitForFunction(()=>window.S.game.input.playing,null,{timeout:30000});
  await pg.waitForFunction(()=>document.querySelector('#overlay').classList.contains('hide') || getComputedStyle(document.querySelector('#overlay')).display==='none',null,{timeout:15000});
  await pg.evaluate(()=>{
    const g=S.game,p=g.player;S.sb.pause(true);
    // The title toast belongs to room loading, not this playtest.
    g.player.yaw=-Math.PI/2;g.player.pitch=.06;
    for(let i=0;i<180;i++)g.step();
    const r=g.floors.get(g.depth).rooms[0], ox=r.x0,oy=r.y0,oz=r.z0;
    const hud=document.createElement('div');hud.id='proof';hud.style='position:fixed;left:12px;bottom:15px;padding:8px 12px;color:white;background:#152218e8;font:600 16px system-ui;z-index:2147483647';document.body.appendChild(hud);
    const mini=document.querySelector('#minimap');if(mini){mini.style.width='92px';mini.style.height='60px';}
    window.proof={t:0,log:{},label:''};
    const ev=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
    window.renderProof=()=>{
      const m=window.proof;
      for(let j=0;j<2;j++,m.t++){
        const t=m.t;
        if(t===0){ev('keydown','KeyW');p.pitch=0;m.label='Acercarse a la pared';}
        if(t===18)ev('keydown','Space');if(t===25)ev('keyup','Space');
        if(t===57)m.label='De frente + avanzar: no se trepa';
        if(t>=95 && t<125){p.yaw+=Math.PI/60;m.label='Girar para mirar a lo largo de la pared';}
        if(t===125)m.label='Avanzar a lo largo de la pared';
        if(t===151){ev('keyup','KeyW');ev('keydown','KeyD');m.label='De lado + derecha: sin desplazamiento';}
        if(t===193){ev('keyup','KeyD');ev('keydown','KeyS');m.label='Retroceder por la misma pared';}
        if(t===224){ev('keyup','KeyS');m.label='Mirar hacia arriba';}
        if(t>=224 && t<254){p.pitch+=.035;p.yaw-=Math.PI/80;}
        if(t===254){ev('keydown','KeyW');m.label='Avanzar mirando arriba: ascender';}
        if(t===307){ev('keyup','KeyW');m.label='Soltar el control: agarrado, sin caer';}
        g.step();const b=p.body;
        if([57,94,125,150,151,192,223,254,306,330].includes(t))m.log[t]=[b.x-ox,b.y-oy,b.z-oz,p.clinging];
      }
      document.querySelector('#proof').textContent=m.label;g.drawBackdrop();
    };
  });
  const dir=join(rec.dir,'frames');mkdirSync(dir,{recursive:true});
    for(let i=0;i<168;i++){
    await pg.evaluate(()=>window.renderProof());
    if(!process.argv.includes('--fast'))await pg.screenshot({path:join(dir,String(i).padStart(3,'0')+'.jpg'),type:'jpeg',quality:86});
  }
  const m=await pg.evaluate(()=>window.proof),l=m.log;console.log(JSON.stringify(l));
  assert(Object.values(l).every(q=>q[3]),'lost wall');
  assert(Math.abs(l[94][1]-l[57][1])<.001);
  assert(l[125][2]-l[150][2]>1);
  assert(Math.abs(l[192][2]-l[151][2])<.001);
  assert(l[223][2]-l[192][2]>1);
  assert(l[306][1]-l[254][1]>1);
  if(process.argv.includes('--fast')){await rec.finish({result:'pass',run:m});}else{
  const out=join(rec.dir,'Desafiar-la-gravedad.mp4');const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','30','-i',join(dir,'%03d.jpg'),'-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out],{encoding:'utf8'});assert.equal(ff.status,0,ff.stderr);
  writeFileSync(join(rec.dir,'physics.json'),JSON.stringify(m,null,2));await rec.finish({result:'pass',run:m});console.log(out);}
} catch(e){await rec?.finish({result:'fail',failure:e.message});throw e;}finally{await browser.close();server.httpServer.closeAllConnections();await server.close();}
