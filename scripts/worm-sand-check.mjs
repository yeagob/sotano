// Disposable browser, v52. Teleport only for test setup; actual worm updates, gravity,
// player damage, escape cast, and read/write through the standard Continue path.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:540}});
try{
  const url=(process.env.ROOTS_WORM_QA_URL || 'http://127.0.0.1:4218/')+'?test&seed=F6AAAAAB';
  await page.goto(url);await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:180000});
  await page.locator('#play').click({timeout:30000});
  const evidence=await page.evaluate(async ()=>{
    const {AIR,MAT}=await import('/src/content/materials.ts');
    const {wormDesertCentre}=await import('/src/world/worm-desert.ts');
    const {spatial,sfx3}=await import('/src/audio/sfx.ts');
    const g=window.S.game,t=g.dw.terrain,p=g.player,w=g.world,d=1/120;
    const run=(n)=>{for(let i=0;i<n;i++)g.step(d);};
    const expect=(condition,message,value)=>{if(!condition)throw Error(message+' '+JSON.stringify(value));};
    const hitTimes=[], cutTimes=[], settleTimes=[], dust={cut:0,rest:0,warning:0};
    g.paused=true;g.input.engaged=true;
    const cue=spatial.cue,rasp=sfx3.buried,burst=g.particles.burstRamp.bind(g.particles);
    spatial.cue=(name,...args)=>{if(name==='wormCut')cutTimes.push(g.time);if(name==='sandSettle')settleTimes.push(g.time);return cue(name,...args);};
    sfx3.buried=(...args)=>{hitTimes.push(g.time);return rasp(...args);};
    g.particles.burstRamp=(x,y,z,colors,count,speed,size)=>{if(count===10&&size===.095)dust.cut++;if(count===7&&size===.05)dust.rest++;if(count===7&&size===.055)dust.warning++;return burst(x,y,z,colors,count,speed,size);};
    const [cx,cz]=wormDesertCentre(t.cx,t.cz), y0=t.surfaceY;
    const ox=cx+5,oz=cz,ground=y0+t.height(ox,oz)+1;
    g.teleport(ox+.5,ground,oz+.5);
    for(let i=0;i<6000&&g.worm.state!=='telegraph';i++)run(1);
    expect(g.worm.state==='telegraph','No natural first telegraph',g.worm.state);
    const line=g.worm.crackLine.map(([x,z])=>[x,y0+t.height(x,z),z]);
    const old=line.map(a=>w.get(...a));
    let before=0;
    for(let i=0;i<600&&g.worm.state==='telegraph';i++){
      run(1);if(g.worm.state==='telegraph'){before++;expect(line.every((a,k)=>w.get(...a)===old[k]),'Warning excavated a terrain cell before the mouth');}
    }
    expect(before>200&&g.worm.state==='breach'&&dust.warning>0,'Missing bounded warning', {before, dust});
    const beforeX=g.worm.head.x,beforeZ=g.worm.head.z;
    for(let i=0;i<800&&g.worm.state!=='cruise';i++)run(1);
    expect(g.worm.state==='cruise','Never reached autonomous cruise after the natural breach',g.worm.state);
    run(480);
    expect(Math.hypot(g.worm.head.x-beforeX,g.worm.head.z-beforeZ)>8,'No autonomous travel');
    expect(cutTimes.length>4&&settleTimes.length>1&&dust.cut===cutTimes.length&&dust.rest===settleTimes.length,'Missing live sound calls/particle dispatch', {cut:cutTimes.length,rest:settleTimes.length,dust});
    const paced=(a,gap)=>a.every((t,i)=>!i||t-a[i-1]>=gap-1e-6);
    expect(paced(cutTimes,.22)&&paced(settleTimes,.27),'Unbounded sand feedback');

    // Isolate from the travelling worm. Build an ordinary supported 2-grain column
    // above a standing player and remove its support through the real world listener.
    const x=cx-172,z=cz-22,y=y0+20;
    g.teleport(x+.5,y,z+.5);
    for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++)w.set(x+i,y-1,z+j,MAT.stone);
    w.set(x+1,y+1,z,MAT.stone); // shoulder against a solid neighbour is not buried
    run(5); p.hp=24; p.invulnT=0;
    const initialAir=p.breath;
    run(130);
    expect(p.hp===24&&hitTimes.length===0,'Adjacent stone suffocated a player',p.hp);
    w.set(x,y+2,z,MAT.dirt);w.set(x,y+3,z,MAT.sand);w.set(x,y+4,z,MAT.sand);
    const restBefore=settleTimes.length, loot=g.pickups.list.length;
    run(130);
    expect(w.get(x,y+3,z)===MAT.sand && settleTimes.length===restBefore && hitTimes.length===0,'Supported sand fell or emitted dust');
    w.set(x,y+2,z,AIR);
    run(30);
    expect(w.get(x,y,z)===MAT.sand&&w.get(x,y+1,z)===MAT.sand&&p.hp===24,'Did not actually settle on player or hurt immediately',p.hp);
    expect(g.pickups.list.length===loot,'Gravity duplicated a pickup');
    // Normal paused frame does not call the physics step or advance exposure.
    const pausedAt=g.time;
    for(let i=0;i<4;i++)g.frame(.25);
    expect(g.time===pausedAt&&p.hp===24,'Paused time advanced burial');
    run(360);
    expect(hitTimes.length===3&&p.hp===18&&p.breath===initialAir,'Burial must tick three times without borrowing the water bar',{hits:hitTimes,p:p.hp,air:p.breath});
    expect(hitTimes.slice(1).every((v,i)=>Math.abs(v-hitTimes[i]-1)<.01),'Burial ticks were not one second apart',hitTimes);

    const held=g.input.held.bind(g.input);
    p.yaw=0;p.pitch=0;g.polarity='negative';g.input.held=(action)=>action==='cast'||held(action);
    try {for(let i=0;i<100&&w.get(x,y+1,z)!==AIR;i++)run(1);}
    finally{g.input.held=held;}
    expect(w.get(x,y+1,z)===AIR,'The normal cast did not free the eye from sand');
    const escapedHp=p.hp,escapedTicks=hitTimes.length;
    run(180);
    expect(hitTimes.length===escapedTicks&&p.hp===escapedHp,'Damage continued after getting air');
    w.set(x,y+1,z,MAT.stone); p.ghost=true;
    run(130);expect(p.hp===escapedHp,'A deliberately ghosted player suffocated');
    p.ghost=false;g.give('luciddream');g.collect('key',1);
    if(g.hud.bannerOpen)g.hud.confirmBanner();
    expect(g.phasing,'Fixture did not get Lucid Dream through a real pickup');
    run(130);expect(p.hp===escapedHp && g.phasing,'Lucid Dream caused solid suffocation');
    w.set(x,y+1,z,AIR);
    for(let i=0;i<800&&g.phasing;i++)run(1);
    expect(w.get(x,y,z)===MAT.sand,'Second grain or the world edit did not stay settled');
    // Checkpoint dry, away from combat on the already-built pad. No artificial
    // snapshot/body flags; this is the same calm save and durable browser store.
    g.teleport(x-.5,y,z+.5);
    run(20);
    for(let i=0;i<9000&&!g.worm.calm;i++)run(1); // real cooldown, not edited boss state
    if(g.hud.bannerOpen)g.hud.confirmBanner();
    const trail=t.exportEdits().flatMap(e=>{
      const [tx,ty,tz]=e.chunk, x=tx*16+(e.li&15),y=ty*16+((e.li>>4)&15),z=tz*16+(e.li>>8);
      return e.m===AIR&&t.deepAt(x,z)&&t.base(x,y,z)===MAT.sand?[[x,y,z]]:[];
    }).slice(0,20);
    expect(trail.length>=5,'No excavated worm trench saved',trail.length);
    const saved=g.runSave.saveNow(g);if(!saved)throw Error('Dry save refused '+JSON.stringify(g.calmView()));
    await g.runSave.flush();
    return {runId:g.runId, x,y,z,trail,cues:{cut:cutTimes.length,settled:settleTimes.length,rasp:hitTimes.length},dust,escapedHp};
  });
  assert.equal(evidence.cues.rasp,3);
  await page.reload();await page.locator('#continue-run').click({timeout:120000});
  await page.waitForFunction(id=>window.S?.game?.runId===id&&window.S?.game?.hud.menu.started,evidence.runId,{timeout:120000});
  const restored=await page.evaluate(async ({x,y,z,trail})=>{
    const {MAT,AIR}=await import('/src/content/materials.ts');
    const g=window.S.game,w=g.world;return w.get(x,y,z)===MAT.sand&&w.get(x,y+1,z)===AIR&&trail.every(p=>w.get(...p)===AIR);
  },evidence);
  assert.equal(restored,true);
  console.log(JSON.stringify({evidence,restored}));
}finally{await browser.close();}
