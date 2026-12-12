// Browser regression for the active Game: actual SkyWorld changes must not feed
// the dungeon queue, and water displaced by sand must not be treated as air.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:540}});
try{
  const url=(process.env.ROOTS_WORM_QA_URL || 'http://127.0.0.1:4218/')+'?test&seed=F6AAAAAB';
  await page.goto(url);await page.locator('#play').click({timeout:120000});
  const proof=await page.evaluate(async ()=>{
    const {AIR,MAT}=await import('/src/content/materials.ts');
    const {EL_WATER,SOURCE}=await import('/src/content/elements.ts');
    const g=window.S.game,p=g.player,w=g.dw,t=w.terrain,d=1/120;
    const run=n=>{for(let i=0;i<n;i++)g.step(d);};
    const check=(c,msg,extra)=>{if(!c)throw Error(msg+' '+JSON.stringify(extra));};
    g.paused=true;g.input.engaged=true;
    const x=22,z=22,y=t.surfaceY+8;
    const q0=g.sandFall.pending;
    const deck=g.skyRealm().plans.tree.deck;
    g.passRealm({to:'sky',at:[deck.x,deck.y,deck.z],float:false});
    const sky=g.world;
    let placed=0;
    for(let i=0;i<72;i++) for(let j=0;j<72;j++){
      const tx=2+i,tz=2+j;
      if(sky.get(tx,y,tz)!==AIR||sky.get(tx,y-1,tz)!==AIR)continue;
      sky.set(tx,y,tz,MAT.sand);if(sky.get(tx,y,tz)===MAT.sand)placed++;
    }
    check(placed>4096,'Sky fixture did not exceed the former queue cap',placed);
    check(g.sandFall.pending===q0,'SkyWorld changes polluted the Dungeon queue',g.sandFall.pending);
    g.passRealm({to:'dungeon',at:[x,y,z],float:false});
    check(g.world===w&&g.sandFall.pending===q0,'Wrong realm or cross-world leftovers');

    // Real Dungeon elements and sand share a narrow, supported test shaft.
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      w.set(x+i,y-1,z+j,MAT.stone);
      for(let h=0;h<=4;h++)w.set(x+i,y+h,z+j,(i||j)?MAT.stone:AIR);
    }
    p.spawnAt(x+.5,y,z+.5);p.breath=8;
    w.set(x,y+2,z,MAT.dirt);w.set(x,y+3,z,MAT.sand);w.set(x,y+4,z,MAT.sand);
    w.setElem(x,y,z,EL_WATER,SOURCE);w.setElem(x,y+1,z,EL_WATER,SOURCE);
    g.drownT=.37;run(150);
    check(g.bodyMedium(p.body,p.eyeHeight).head?.key==='water'&&p.breath<7.2,'Aquatic drain missing before burial',p.breath);
    const hp=p.hp;
    w.set(x,y+2,z,AIR);
    // Wait for the stacked resting state, not the first grain passing the head on its way down.
    for(let i=0;i<90&&(w.get(x,y,z)!==MAT.sand||w.get(x,y+1,z)!==MAT.sand);i++)run(1);
    check(w.get(x,y+1,z)===MAT.sand&&!w.elemAt(x,y+1,z)&&g.playerHeadBuried(),'True wet-to-solid overlap was not reached');
    g.drownT=.37; // preserve a partially elapsed aquatic cooldown as well as a partly spent reserve
    const held=p.breath,cool=g.drownT;
    const gaps=[];
    for(let i=0;i<130;i++){run(1);if(!g.playerHeadBuried()&&gaps.length<8)gaps.push([i,p.body.y,g.bodyMedium(p.body,p.eyeHeight).head?.key]);}
    check(p.hp===hp-2&&p.breath===held&&g.drownT===cool,'Solid burial restored/drained the water reserve or changed its cooldown',{hp,actualHp:p.hp,before:held,after:p.breath,cool,afterCool:g.drownT,feet:p.body.y,cell:y,gaps});
    w.set(x,y+1,z,AIR);w.setElem(x,y+1,z,EL_WATER,SOURCE);
    run(30);
    check(p.breath<held&&p.hp===hp-2,'Water drain did not resume after digging free',p.breath);
    const exposed=p.breath;
    w.set(x,y+3,z,AIR);w.set(x,y+4,z,AIR);
    p.spawnAt(x+.5,y+5,z+.5);
    // Evaluate the native element handler at a truly airy point before gravity
    // returns the body to the pool. Dry air clears the old drowning cooldown.
    g.playerElements(d);
    check(p.breath>exposed&&g.drownT===0,'Dry air did not refill/reset the aquatic timer');
    return {placed,held,cool,hits:hp-p.hp};
  });
  assert.equal(proof.hits,2);console.log(JSON.stringify(proof));
}finally{await browser.close();}
