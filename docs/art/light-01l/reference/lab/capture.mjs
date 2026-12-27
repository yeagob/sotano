import { chromium } from 'playwright';
import fs from 'node:fs';
import { startRecording } from '../scripts/recording.mjs';
const mode=process.argv[2]||'proof';
import { createServer } from 'vite';
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}}); await server.listen();
const host='http://127.0.0.1:'+server.httpServer.address().port;
const url=host+(mode==='room'?'/?sandbox=blank&lang=es':'/lab/?manual');
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});
const rec=await startRecording(browser,{feature:'prism-lab',slug:mode,title:'Creature materials · '+mode,description:'Isolated floor-one actor studies in WebGL. Check the game renderer and visual cues against the current models.',url,navigate:false,designDoc:'docs/design/built/projections/README.md',viewport:{width:1280,height:720}});
const p=rec.page;
const errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-800))});
fs.mkdirSync('../shots',{recursive:true});fs.mkdirSync('../frames',{recursive:true});
const save=(name,data)=>fs.writeFileSync('../'+name,Buffer.from(data.split(',')[1],'base64'));
const snap=async(name,o)=>save(name,await p.evaluate(o=>{lab.draw(o);return lab.canvas.toDataURL()},o));
try{
  rec.step('Open '+url);await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  if(mode==='room'){
    await p.waitForFunction(()=>window.S?.sb,null,{timeout:60000});
    rec.element('sandbox');
    await p.evaluate(async()=>{window.room=await import('/lab/room.js');await room.setup()});
    for(const s of [0,1,2,3,4]){
      const info=await p.evaluate(s=>room.stage(s),s);
      console.log(info.meta);
      save('shots/room'+s+'.png',info.img);rec.element('floor 1 · '+s);
      if(s<2||s===4)save('shots/far'+s+'.png',(await p.evaluate(s=>room.stage(s,true),s)).img);
    }
    const report=await p.evaluate(()=>{room.stage(0);return room.samples()});
    console.log(report);
    fs.writeFileSync('../shots/bench.json',JSON.stringify(report,null,2));
    const {base,prism,before,history}=await p.evaluate(()=>room.live());
    save('shots/live0.png',base);save('shots/live1.png',prism);
    fs.writeFileSync('../shots/live.json',JSON.stringify({before,history}));
    rec.element('sandbox spawn swap');
  }else{
    await p.waitForFunction(()=>window.lab,null,{timeout:30000});
    const {run}=await import(mode==='movie'?'./movie.mjs':mode==='review'?'./review.mjs':'./proof.mjs');
    await run({p,rec,snap,mode,save});
  }
  if(errors.length)throw Error(errors.join(', '));
  await rec.finish({result:'pass'});
}catch(e){console.error(e);await rec.finish({result:'fail',failure:e.message});process.exitCode=1}
finally{await browser.close();await server.close()}
