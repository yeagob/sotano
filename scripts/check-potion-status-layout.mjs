import {chromium} from 'playwright';
import {startRecording} from './recording.mjs';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({server:{port:0,host:'127.0.0.1'},logLevel:'error'});await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const seed='F6AAAAAB',url=server.resolvedUrls.local[0]+'?test&lang=es&seed='+seed;
try {
 for(const [name,w,h,touch,insets] of [['desktop',1280,720,false,{}],['landscape',667,375,true,{left:32,right:32,top:4,bottom:15}],['compact',568,320,true,{left:32,right:32,top:4,bottom:15}],['portrait',320,640,true,{left:0,right:0,top:32,bottom:16}]]) {
  const rec=await startRecording(browser,{viewport:{width:w,height:h},feature:'combined-control-hud',slug:name,title:'Potion and impairment HUD — '+name,description:'Native drink, six and then every timed flask, four simultaneous control states and device safe area.',issue:751,seed,url,navigate:false});
  try {
   const page=rec.page,cdp=await rec.context.newCDPSession(page);
   if(touch){await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});await cdp.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:true});await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets});}
   await page.goto(url);await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:120000});
   await page.evaluate(()=>document.querySelector('#play').click());await page.waitForTimeout(500);
   const payload=await page.evaluate(async({touch})=>{
    const g=S.game,p=g.player;
    g.paused=true;g.simulateUnlocked=true;g.frame=()=>{};
    if(touch){g.input.use('touch');g.touch.update(g,'play');}
    const {POTIONS}=await import('/src/content/potions.ts');
    const ids=Object.keys(POTIONS).filter(id=>POTIONS[id].duration.kind!=='instant');
    const glass=id=>{p.hand=[];p.gain({potion:id});g.drink();};
    const six=ids.slice(0,6);for(const id of six)glass(id);
    p.slow(10);p.hold(7);p.freeze(5);g.affectActor(p,'mute',8);
    const hud=()=>g.hud.update(g,true,0);
    const pot=()=>[...document.querySelectorAll('.active-potion')].map(e=>[e.title,e.querySelector('img').style.clipPath]);
    const measured=()=>{
     const rect=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(n=>Math.round(n*10)/10)};
     const area=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
     const pots=rect(document.querySelector('#potion-effects')),neg=rect(document.querySelector('#impairments')),ctl=[...document.querySelectorAll('#touch .tb,#touch .stick,#fullscreen,#hand,#corner,#polarity,.counter')].filter(el=>el.offsetWidth&&el.offsetHeight&&getComputedStyle(el).visibility!=='hidden');
     return {pots,neg,groupOverlap:area(pots,neg),controlOverlap:ctl.filter(el=>Math.max(area(rect(el),pots),area(rect(el),neg))>0).map(el=>[el.id||el.className,rect(el)]),className:document.body.className,portraitGate:document.querySelector('#rotate').offsetHeight>0,viewport:[innerWidth,innerHeight],counts:[pot().length,document.querySelectorAll('#impairments > span:not([hidden])').length],controls:ctl.map(el=>el.id||el.className)};
    };
    hud();const before=pot();g.potions.tick(30);hud();const after=pot();
    window.qa751={g,p,glass,ids,hud,measured};
    return {six:measured(),before,after};
   },{touch});
   await page.waitForTimeout(6200); await page.evaluate(()=>window.qa751.hud()); await page.waitForTimeout(350); await rec.shot(name+'-six');console.log(name,'SIX',JSON.stringify(payload)); 
   const all=await page.evaluate(()=>{const q=window.qa751;for(const id of q.ids.slice(6))q.glass(id);q.hud();return q.measured()});
   await page.waitForTimeout(6200); await page.evaluate(()=>window.qa751.hud()); await page.waitForTimeout(350); await rec.shot(name+'-all');console.log(name,'ALL',JSON.stringify(all));for(const m of [payload.six,all]) {
    assert.equal(m.groupOverlap,0); assert.deepEqual(m.controlOverlap,[]); assert.equal(m.counts[1],4);
    assert.deepEqual(m.viewport,[w,h]); assert.ok(m.neg[0]>=(insets.left||0) && m.pots[1]>=(insets.top||0));
    assert.ok(m.neg[2]<=w-(insets.right||0) && m.neg[3]<=h-(insets.bottom||0));
    assert.equal(m.portraitGate,name==='portrait');
   }
   assert.equal(payload.six.counts[0],6);assert.ok(all.counts[0]>6);
   for(let i=0;i<6;i++) {
    const [before,full]=payload.before[i],[after,partial]=payload.after[i];
    const secs=t=>Number(t.match(/(\d+) s$/)[1]);assert.equal(secs(before)-secs(after),30);
    assert.equal(full,'inset(0% 0px 0px)');assert.notEqual(full,partial);
   }
   await rec.finish({result:'pass',run:{payload,all}});console.log(rec.relativeDir);
  }catch(e){await rec.finish({result:'fail',failure:e.message});console.error(name,e);process.exitCode=1;}
 }
}finally{await browser.close();await server.close();}
