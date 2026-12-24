import { chromium } from 'playwright';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { startRecording } from '../../scripts/recording.mjs';
import { createServer } from 'vite';
import './prepare.mjs';
const mode=process.argv[2]||'viewer';
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}});await server.listen();
const host='http://127.0.0.1:'+server.httpServer.address().port;
const url=mode==='offline'?pathToFileURL('.local/Visor-01L.html').href:host+(mode==='room'?'/?sandbox=blank&lang=es':'/tools/creature-viewer/'+(mode==='viewer'?'':'?manual'));
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});
const rec=await startRecording(browser,{feature:'light-01l',slug:mode,title:'Distraction · '+mode,description:'Mask and tell clearance, actor budget and inspection controls',url,navigate:false,designDoc:'docs/art/light-01l/README.md',viewport:{width:1280,height:720}});
const p=rec.page,errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,400))});
p.on('response',r=>{if(r.status()>=400)console.log(r.status(),new URL(r.url()).pathname)});
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-400))});
const dir='.local/proof/';
fs.mkdirSync(dir,{recursive:true});
const save=(name,data)=>fs.writeFileSync(dir+name,Buffer.from(data.split(',')[1],'base64'));
const snap=async(name,o)=>save(name+'.png',await p.evaluate(o=>{lab.draw(o);return lab.canvas.toDataURL()},o));
try{
  if(mode==='offline')await p.context().setOffline(true);
  rec.step('Open '+url);await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  if(mode==='room'){
    await p.waitForFunction(()=>window.S?.sb,null,{timeout:60000});
    rec.element('sandbox');
    await p.evaluate(async()=>{window.qa=await import('/tools/creature-viewer/room.js');await qa.setup()});
    const {images,...report}=await p.evaluate(()=>qa.run());
    for(const [name,data] of Object.entries(images))save(name+'.png',data);
    fs.writeFileSync(dir+'room.json',JSON.stringify(report,null,2));
    console.log(JSON.stringify(report).slice(0,1300));rec.element('Live level 1, fixed steps');
  }else{
    await p.waitForFunction(()=>window.lab,null,{timeout:25000});
    if(mode==='offline'||mode==='viewer'){
      rec.element('Distraction');await p.screenshot({path:dir+mode+'.png'});
      for(const family of ['1','2','0']){
        await p.selectOption('#family',family);
        if(await p.isVisible('#past'))throw Error('previous models open by default');
        await p.selectOption('#pick',['distraction','resistance','chirper'][family]);
        await p.click('#older');await p.click('#past button:nth-child(2)');
        await p.click('#act');await p.click('#still');await p.click('#older');
        if(!(await p.textContent('#status')).startsWith('01L'))throw Error('01L is not the default');
      }
      await p.click('#older');await p.selectOption('#family','0');
      if(await p.locator('#pick option').count()!==40)throw Error('missing previous models');
      await p.selectOption('#pick','distraction');
      await p.click('#older');await p.selectOption('#finish','2');
      await p.click('#orbit');await p.mouse.move(555,261);await p.mouse.down();await p.mouse.move(699,370);await p.mouse.up();
      await p.reload();await p.waitForFunction(()=>window.lab);
      if(await p.inputValue('#finish')!=='2'||await p.inputValue('#pick')!=='distraction')throw Error('lost selection');
      await p.setViewportSize({width:390,height:844});await p.selectOption('#finish','0');await p.click('#act');await p.waitForTimeout(300);
      await p.screenshot({path:dir+mode+'-phone.png'});
      await p.click('#older');await p.waitForTimeout(200);await p.screenshot({path:dir+mode+'-older.png'});rec.element('Reload, phone and drag');
    }else if(mode==='movie'){
      for(let i=0;i<240;i++){
        const o={w:1152,h:648,s:5,yaw:Math.PI*2*i/240,pitch:.36*Math.sin(i*Math.PI/60),t:i/30,motion:1,zoom:1.04};
        save('f'+String(i).padStart(4,'0')+'.jpg',await p.evaluate(o=>{lab.draw(o);return lab.canvas.toDataURL('image/jpeg',.96)},o));
      }
    }else{
      const report=await p.evaluate(()=>{
        const sweep=[];
        for(const s of [0,4,5]){
          const counts=lab.draw({s,w:480,h:320,iso:true});sweep.push(counts);
          for(const pitch of [-.76,0,.76])for(let i=0;i<48;i++)
            lab.draw({s,t:i/16,motion:1,yaw:i*Math.PI/24,pitch,w:240,h:160});
        }
        if(lab.renderer.getContext().getError())throw Error('GL error');
        return sweep;
      });
      console.log(report);
      for(const s of [0,4,5])for(const [side,yaw] of Object.entries({L:1.22,R:-1.22,front:.48}))
        await snap(s+side,{s,yaw,w:960,h:760,pitch:.085,t:.27,zoom:side==='front'?.88:.74});
      for(let i=0;i<12;i++)await snap('pose'+i,{s:5,w:640,h:480,yaw:i*Math.PI/6,pitch:i<4?.34:i<8?-.35:.08,t:[.4,1.35,1.87,2.5][i%4],motion:1,zoom:1.04});
      for(let finish=0;finish<6;finish++)await snap('coat'+finish,{s:5,w:640,h:480,yaw:.52,pitch:.18,t:.3,finish,zoom:1.09});
      rec.element('Three elevation sweeps and close-ups');
    }
  }
  if(errors.length)throw Error(errors.join(', '));
  await rec.finish({result:'pass'});
}catch(e){console.error(e);await rec.finish({result:'fail',failure:e.message});process.exitCode=1}
finally{await browser.close();await server.close()}
