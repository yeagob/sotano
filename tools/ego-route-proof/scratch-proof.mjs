import { chromium } from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});
const base=new URL(process.env.EGO_LOCAL_URL||'http://127.0.0.1:4210/');
base.searchParams.set('test','1');
const errors=[];
try {
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  await context.addInitScript(()=>{
    if(new URLSearchParams(location.search).get('test')!=='ego')return;
    window.egoIndexedDbOpens=0;
    const open=IDBFactory.prototype.open;
    IDBFactory.prototype.open=function(...args){window.egoIndexedDbOpens++;return open.apply(this,args);};
  });
  const page=await context.newPage();
  await page.goto(base.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.S?.game?.runSave?.writable);
  const old=await page.evaluate(async()=>{
    const g=window.S.game;g.player.body.onGround=true;
    const s=g.snapshot();if(!s)throw Error('real fixture not calm');
    g.runSave.adopt(s);await g.runSave.flush();localStorage.setItem('sotano.ego.run-journal.enabled','yes');
    return await g.runSave.savedRun();
  });
  await page.locator('#testbench-tab').tap();
  const scratchPromise=context.waitForEvent('page');
  await page.locator('#test-ego-start').tap();
  const scratch=await scratchPromise;
  scratch.on('pageerror',e=>errors.push(String(e)));
  await scratch.waitForFunction(()=>window.S?.game?.egoEncounter?.phase==='approach');
  const first=await scratch.evaluate(()=>{
    const g=window.S.game;return {position:[g.player.body.x,g.player.body.y,g.player.body.z],debug:g.keeper.debugRun,
      gate:g.egoGateReady,save:g.snapshot(),slot:g.runSave,history:g.egoJournal.handle,opens:window.egoIndexedDbOpens};
  });
  if(JSON.stringify(first)!==JSON.stringify({position:[.5,1,3.5],debug:true,gate:false,save:null,slot:null,history:null,opens:0}))
    throw Error(JSON.stringify(first));
  await scratch.locator('#play').tap();
  const session=await context.newCDPSession(scratch);
  const touch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  await touch('touchStart',[{x:125,y:267,id:3}]);
  await touch('touchMove',[{x:125,y:191,id:3}]);
  await scratch.waitForFunction(()=>window.S.game.player.body.z>4,null,{timeout:10000});
  await touch('touchEnd',[]);
  await scratch.locator('#test-ego-exit').tap();
  await scratch.waitForFunction(()=>window.S?.game?.runSave?.writable);
  const after=await scratch.evaluate(()=>window.S.game.runSave.savedRun());
  if(JSON.stringify(after)!==JSON.stringify(old))throw Error('scratch test overwrote real checkpoint');
  console.log(JSON.stringify({openedInSeparateTab:true,movedWithNativeTouch:true,sameSavedRun:true,first,errors}));
} finally { await browser.close(); }
