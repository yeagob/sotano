// Local browser smoke proof, never ships in the game. This positions an authorized
// test fixture at the entrance and the flat arena; it does not play all nine bosses.
import { chromium } from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage({viewport:{width:1024,height:640},reducedMotion:'reduce'});
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
try{
  await page.goto(process.env.EGO_LOCAL_URL||'http://127.0.0.1:4210/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.S?.game,{timeout:60000});
  const proof=await page.evaluate(async()=>{
    const game=window.S.game;
    const {RunAutosave}=await import('/src/save/run-autosave.ts');
    const {MemoryRunStore}=await import('/src/save/run-store.ts');
    const saver=new RunAutosave(new MemoryRunStore());await saver.open();game.attachRunSave(saver);
    for(let i=1;i<=9;i++){
      game.carve(i);game.activate(i);
      const slot=game.floors.get(i).rooms.find(r=>r.type==='boss');game.enterBossRoom(slot);
      if(i<9)game.creditBossAlly(i);
    }
    game.maxDepth=game.depth=9;
    const room=game.rooms.get(game.bossRooms.get(9).room);game.room=room.id;
    game.player.spawnAt(room.x0+4,room.y0+1,room.z0+4);game.player.body.onGround=true;
    for(const s of game.roomState.values()){s.started=false;s.cleared=true;s.sealed=false;}
    for(const s of game.bossRooms.values()){s.spawned=false;s.defeated=true;}
    game.creditBossAlly(9);game.prepareEgo();
    await saver.flush();await new Promise(r=>setTimeout(r,150));
    if(!game.egoCollapse) throw Error('collapse missing '+JSON.stringify(game.calmView()));
    game.egoCollapse.skip();
    game.simulateUnlocked=true;
    const s=game.snapshot();if(s?.ego?.phase!=='cave')throw Error('cave checkpoint absent');
    return {phase:s.ego.phase,arrival:!!game.egoArrival,opened:game.egoGateReady};
  });
  console.log('qualified fixture →',proof);
  await page.waitForFunction(()=>window.S.game.egoArrival===null,null,{timeout:25000});
  await page.evaluate(()=>{
    const g=window.S.game;
    g.player.spawnAt(0,1,1000);g.player.yaw=Math.PI;g.player.body.onGround=true;
    g.polarity='negative';g.hud.setPolarity('negative');
  });
  await page.waitForFunction(()=>window.S.game.egoEncounter?.attack==='voice' && window.S.game.player.holdT>.4,null,{timeout:20000});
  if(await page.evaluate(()=>window.S.game.keeper.unlocked('ego.only-love-is-real')))throw Error('Ego puzzle awarded before the positive brake');
  await page.keyboard.press('KeyF'); // the loaded intention, not a fired shot
  await page.waitForFunction(()=>['recoil','dialogue'].includes(window.S.game.egoEncounter?.phase),null,{timeout:20000});
  if(!await page.evaluate(()=>window.S.game.keeper.unlocked('ego.only-love-is-real')))throw Error('Ego puzzle was not awarded at the positive brake');
  console.log('Only Love Is Real awarded at the positive brake');
  const dialog=page.getByRole('dialog',{name:/El ego|The ego|The Illusion|La ilusión/i});
  await dialog.waitFor({timeout:20000}); await page.screenshot({path:process.env.EGO_PROOF_IMAGE||'/tmp/ego-dialogue-game.png'});
  for(let i=0;i<5;i++)await dialog.getByRole('button').first().click();
  const checkpoint=await page.evaluate(async()=>{ const game=window.S.game;await game.runSave.flush();return game.runSave.savedRun();});
  if(checkpoint.ego.cursor.next!==5)throw Error('cursor not saved');
  await page.evaluate(s=>window.S.game.resume(s),checkpoint);
  await dialog.waitFor({timeout:20000});
  for(let i=0;i<5;i++)await dialog.getByRole('button').first().click();
  await dialog.getByRole('button').first().click();
  await page.waitForFunction(()=>{const g=window.S.game;return g.inSky&&g.sky&&!g.gate.busy&&!g.egoSunPending&&g.player.body.onGround;},null,{timeout:40000});
  const sunSave=await page.evaluate(async()=>{ const svc=window.S.game.runSave;await svc.flush();return svc.savedRun();});
  if(sunSave?.ego?.phase!=='sun')throw Error('safe last-platform checkpoint missing');
  await page.evaluate(s=>window.S.game.resume(s),sunSave);
  await page.waitForFunction(()=>{const g=window.S.game;return g.inSky&&g.sky&&!g.gate.busy&&!g.egoSunPending&&g.player.body.onGround;},null,{timeout:40000});
  await page.waitForTimeout(2100);
  const landing=await page.evaluate(()=>{
    const g=window.S.game,p=g.sky.plans.totality.platforms.at(-1),s=g.sky.plans.totality.sun,b=g.player.body;
    const dx=s.x-b.x,dz=s.z-b.z;
    return {waiting:!g.sky.enteredUnity,routeAward:g.keeper.unlocked('ego.only-love-is-real'),grounded:b.onGround,orbit:g.companions?.companions.length??0,body:[b.x,b.y,b.z],last:[p.x,p.y,p.z],facing:(g.player.forward.x*dx+g.player.forward.z*dz)/Math.hypot(dx,dz)};
  });
  if(!landing.waiting || !landing.routeAward || !landing.grounded || landing.orbit<5 || landing.facing<.95 || Math.abs(landing.body[1]-landing.last[1])>.1)throw Error('not facing Sun on the last platform without winning '+JSON.stringify(landing));
  if(process.env.EGO_PLATFORM_IMAGE)await page.screenshot({path:process.env.EGO_PLATFORM_IMAGE});
  const beforeFalls=await page.evaluate(()=>{const p=window.S.game.player;p.invulnT=0;return JSON.stringify([p.hp,p.layers]);});
  for(let n=0;n<2;n++){
    await page.evaluate(()=>{
      const g=window.S.game,p=g.sky.plans.totality.platforms.at(-1);window.egoFallReturned=false;
      let fell=false;
      const watch=()=>{const b=g.player.body;if(b.y<p.y-.4)fell=true;
        if(fell&&Math.abs(b.y-p.y)<.2&&Math.hypot(b.x-p.x,b.z-p.z)<1.6){window.egoFallReturned=true;return;}
        requestAnimationFrame(watch);
      };requestAnimationFrame(watch);
    });
    await page.keyboard.down('KeyS');
    await page.waitForFunction(()=>window.egoFallReturned,null,{timeout:18000});
    await page.keyboard.up('KeyS');
    if(await page.evaluate(()=>window.S.game.sky.enteredUnity))throw Error('fall incorrectly completed Unity');
    if(await page.evaluate(()=>JSON.stringify([window.S.game.player.hp,window.S.game.player.layers]))!==beforeFalls)throw Error('fall spent health');
  }
  await page.keyboard.down('KeyW');
  await page.waitForFunction(()=>{const g=window.S.game,s=g.sky.plans.totality.sun,b=g.player.body;return b.onGround&&Math.hypot(s.x-b.x,s.z-b.z)-s.r<4.42;},null,{timeout:18000});
  await page.keyboard.down('Space');
  await page.waitForFunction(()=>window.S.game.sky?.enteredUnity,null,{timeout:18000});
  await page.keyboard.up('Space');await page.keyboard.up('KeyW');
  await page.waitForFunction(()=>window.S.game.keeper.unlocked('sun.illumination'),null,{timeout:45000});
  const result=await page.evaluate(()=>({wins:window.S.game.cloudWins,gifts:window.S.game.cloudGifts,route:window.S.game.sky.enteredUnity,
    loveIsReal:window.S.game.keeper.unlocked('ego.only-love-is-real'),light:window.S.game.keeper.unlocked('sun.illumination')}));
  console.log(JSON.stringify({checkpoint:checkpoint.ego.phase,choice:checkpoint.ego.cursor.next,landing,recoveredFalls:2,finalCheckpoint:sunSave.ego.phase,afterIntentionalJump:result,errors}));
}finally{await browser.close();}
