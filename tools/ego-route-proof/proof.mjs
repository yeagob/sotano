// Local browser smoke proof, never ships in the game. This positions an authorized
// test fixture at the entrance and last ledge; it does not play all nine bosses.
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
    game.player.spawnAt(0,10,1008.7);game.player.invulnT=60;game.player.yaw=Math.PI;game.player.body.onGround=true;
    return {phase:s.ego.phase,pool:game.egoEnemies.list.length,opened:game.egoGateReady};
  });
  console.log('qualified fixture →',proof);
  await page.keyboard.down('KeyW');await page.keyboard.down('Space');
  await page.waitForFunction(()=>['recoil','dialogue'].includes(window.S.game.egoEncounter?.phase),null,{timeout:20000});
  await page.keyboard.up('KeyW');await page.keyboard.up('Space');
  const dialog=page.getByRole('dialog',{name:/El ego|The ego|The Illusion|La ilusión/i});
  await dialog.waitFor({timeout:20000}); await page.screenshot({path:process.env.EGO_PROOF_IMAGE||'/tmp/ego-dialogue-game.png'});
  for(let i=0;i<5;i++)await dialog.getByRole('button').first().click();
  const checkpoint=await page.evaluate(async()=>{ const game=window.S.game;await game.runSave.flush();return game.runSave.savedRun();});
  if(checkpoint.ego.cursor.next!==5)throw Error('cursor not saved');
  await page.evaluate(s=>window.S.game.resume(s),checkpoint);
  await dialog.waitFor({timeout:20000});
  for(let i=0;i<5;i++)await dialog.getByRole('button').first().click();
  await dialog.getByRole('button').first().click();
  await page.waitForFunction(()=>window.S.game.sky?.enteredUnity,null,{timeout:40000});
  const result=await page.evaluate(()=>({wins:window.S.game.cloudWins,gifts:window.S.game.cloudGifts,route:window.S.game.sky.enteredUnity}));
  console.log(JSON.stringify({checkpoint:checkpoint.ego.phase,choice:checkpoint.ego.cursor.next,arrival:result,errors}));
}finally{await browser.close();}
