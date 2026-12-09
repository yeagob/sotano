// Native browser Game and real voxels/body/callbacks. No test stub for sand or breath.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const root=process.env.ROOTS_GEO_URL || 'http://127.0.0.1:4193/';
try{
  for(const version of [51,52,53]){
    const page=await browser.newPage();
    try{
      await page.goto(root+'?test&seed=F6AAAAAB&v='+version);
      await page.waitForFunction(()=>window.S?.game?.floors.has(0),null,{timeout:180000});
      await page.locator('#play').click({timeout:30000});
      const result=await page.evaluate(async ()=>{
        const g=window.S.game,t=g.dw.terrain,p=g.player,w=g.world;
        const {AIR,MAT}=await import('/src/content/materials.ts');
        const {sfxWorld}=await import('/src/audio/sfx.ts');
        g.paused=true;g.sandFall.clear();
        // Clear of the castle, using the real streamed voxel store and its world.onChange hook.
        const x=t.cx+120,y=t.surfaceY+40,z=t.cz+1530;
        w.set(x,y,z,MAT.stone); w.set(x+2,y+2,z,MAT.dirt);
        g.teleport(x+.5,y+1.01,z+.5); p.invulnT=0;
        let settle=0,cut=0,particles=0;
        const s=sfxWorld.sandSettle,c=sfxWorld.wormCut,burst=g.particles.burstRamp.bind(g.particles);
        sfxWorld.sandSettle=(...args)=>{settle++;return s(...args);};
        sfxWorld.wormCut=(...args)=>{cut++;return c(...args);};
        g.particles.burstRamp=(...args)=>{particles++;return burst(...args);};
        try{
          w.set(x,y+5,z,MAT.sand);w.set(x,y+6,z,MAT.sand);
          const queued=g.sandFall.pending;
          g.sandFall.remove(x+2,y+2,z);
          const dt=1/120,tick=()=>{g.time+=dt;g.updateSand(dt);};
          for(let i=0;i<5;i++)tick();
          const beforeBeat=w.get(x,y+5,z)===MAT.sand && w.get(x,y+4,z)===AIR;
          tick();
          const firstBeat=w.get(x,y+4,z)===MAT.sand;
          for(let i=0;i<60;i++)tick();
          const settled=w.get(x,y+1,z)===MAT.sand&&w.get(x,y+2,z)===MAT.sand;
          const dug=w.get(x+2,y+2,z)===AIR;
          const hp=p.hp,bodyAir=p.breath;
          for(let i=0;i<119;i++)g.playerSolidBreath(dt);
          const harmBefore=p.hp<hp;
          for(let i=0;i<3;i++)g.playerSolidBreath(dt);
          const solidDamage=hp-p.hp;
          if(p.breath!==bodyAir)throw Error('solid exposure changed the water-breath reserve');
          const a=t.biomes.outerLandmarks?.port?.reward;
          const wet=a?{x:a.x+.5,y:t.surfaceY+a.d+.25,z:a.z+.5}:
            {x:t.biomes.village.x+.5,y:t.surfaceY-3.5,z:t.biomes.village.z+.5};
          g.teleport(wet.x,wet.y,wet.z);p.breath=g.stats.get('breath');p.invulnT=0;
          const wetHp=p.hp;
          for(let i=0;i<119;i++)g.playerSolidBreath(dt);
          if(p.hp!==wetHp)throw Error('water was mistaken for a solid');
          for(let i=0;i<948;i++)g.playerElements(dt);
          const waterBefore=p.hp===wetHp && p.breath>0;
          for(let i=0;i<30;i++)g.playerElements(dt);
          const waterDamage=wetHp-p.hp;
          return {queued,beforeBeat,firstBeat,settled,dug,settle,cut,particles,harmBefore,solidDamage,waterBefore,waterDamage};
        }finally{sfxWorld.sandSettle=s;sfxWorld.wormCut=c;g.particles.burstRamp=burst;}
      });
      const modern=version!==51;
      assert.equal(result.queued>0,modern);assert.equal(result.beforeBeat,true);assert.equal(result.firstBeat,modern);
      assert.equal(result.settled,modern);assert.equal(result.dug,modern);
      assert.equal(result.settle>0,modern);assert.equal(result.cut>0,modern);assert.equal(result.particles>0,modern);
      assert.equal(result.harmBefore,false);assert.equal(result.solidDamage>0,modern);
      assert.equal(result.waterBefore,true);assert.equal(result.waterDamage>0,true);
      console.log(JSON.stringify({version,...result}));
    }finally{await page.close();}
  }
}finally{await browser.close();}
