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
  await page.waitForFunction(()=>window.S?.game?.runSave?.writable,null,{timeout:35000});
  console.log('normal run ready');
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
  console.log('scratch tab opened');
  scratch.on('pageerror',e=>errors.push(String(e)));
  await scratch.waitForFunction(()=>window.S?.game?.egoEncounter?.phase==='approach');
  console.log('scratch cave ready');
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
  await scratch.locator('#testbench-tab').tap();
  const bench=scratch.locator('#testbench');
  await bench.waitFor({state:'visible'});
  await bench.getByRole('button',{name:/God mode: off|Modo dios: desactivado/i}).tap();
  const search=bench.getByRole('searchbox');
  await search.fill('fartlek');
  await bench.locator('.items button').first().tap();
  const tools=await scratch.evaluate(()=>{const g=window.S.game;return {
    invuln:g.player.invulnT,practice:g.inventory.has('fartlek'),paused:g.egoTestPanelOpen,
    opens:window.egoIndexedDbOpens,save:g.snapshot(),slot:g.runSave,
  };});
  if(tools.invuln<1e8||!tools.practice||!tools.paused||tools.opens||tools.save||tools.slot)throw Error('Ego bench not isolated: '+JSON.stringify(tools));
  await bench.getByRole('button',{name:/Go to the Ego encounter|Ir al encuentro con el Ego/i}).tap();
  const atFight=await scratch.evaluate(()=>{const g=window.S.game;
    // Keep the fight running through successive waves in this fixture, not through the dialogue gate.
    g.polarity='negative';g.hud.setPolarity('negative');
    return {
    z:g.player.body.z,paused:g.egoTestPanelOpen,invuln:g.player.invulnT,phase:g.egoEncounter?.phase,
  };});
  if(atFight.z<994||atFight.paused||atFight.invuln<1e8||atFight.phase!=='approach')throw Error('bad jump to arena '+JSON.stringify(atFight));
  await scratch.waitForFunction(()=>window.S.game.egoMinions.filter(e=>e.alive).length===20,null,{timeout:25000});
  const initial=await scratch.evaluate(()=>{
    const g=window.S.game,living=g.egoMinions.filter(e=>e.alive);
    const hp=g.player.hp;
    const godBlocksHit=!g.damageActor(g.player,100,'contact','ego-charge','world')&&g.player.hp===hp;
    for(const e of living.slice(0,9))g.egoEnemies.kill(e);
    return {count:living.length,kinds:new Set(living.map(e=>e.def)).size,godBlocksHit,time:g.time,spawned:g.egoSummonMade};
  });
  await scratch.waitForFunction(t=>window.S.game.time>=t+.7,initial.time,{timeout:12000});
  const stillEleven=await scratch.evaluate(initial=>{
    const g=window.S.game,living=g.egoMinions.filter(e=>e.alive);
    if(living.length!==11||g.egoSummonMade!==initial.spawned)throw Error('refill happened at eleven');
    g.egoEnemies.kill(living[0]);return living.length;
  },initial);
  try{
    await scratch.waitForFunction(()=>window.S.game.egoMinions.filter(e=>e.alive).length===20,null,{timeout:22000});
  }catch(e){
    console.error(await scratch.evaluate(()=>{const g=window.S.game;return {
      count:g.egoMinions.filter(e=>e.alive).length,spawned:g.egoSummonMade,phase:g.egoEncounter?.phase,z:g.player.body.z,
    };}));
    throw e;
  }
  const newSpawns=await scratch.evaluate(n=>window.S.game.egoSummonMade-n,initial.spawned);
  if(newSpawns!==10||initial.kinds!==8||!initial.godBlocksHit)throw Error('unexpected arena count '+JSON.stringify({initial,newSpawns}));
  await scratch.locator('#test-ego-exit').tap();
  await scratch.waitForFunction(()=>window.S?.game?.runSave?.writable);
  const after=await scratch.evaluate(()=>window.S.game.runSave.savedRun());
  if(JSON.stringify(after)!==JSON.stringify(old))throw Error('scratch test overwrote real checkpoint');
  console.log(JSON.stringify({openedInSeparateTab:true,movedWithNativeTouch:true,sameSavedRun:true,first,tools,atFight,waves:{initial,stillEleven,newSpawns},errors}));
} finally { await browser.close(); }
